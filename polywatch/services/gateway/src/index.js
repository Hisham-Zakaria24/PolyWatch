import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { db, queries, insertManyChecks } from './db.js';
import { bus } from './bus.js';
import { computeStats } from './stats.js';
import { detectAnomalies } from './anomaly.js';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const requireKey = (req, res, next) =>
  req.get('x-api-key') === config.apiKey ? next() : res.status(401).json({ error: 'invalid api key' });

const DAY = 24 * 60 * 60 * 1000;

// ---------- Targets ----------
app.get('/api/targets', (_req, res) => {
  res.json(queries.listTargets.all({ since: Date.now() - DAY }));
});

app.post('/api/targets', (req, res) => {
  const { name, url, timeout_ms = 5000 } = req.body ?? {};
  if (!name || typeof name !== 'string' || name.length > 80) return res.status(400).json({ error: 'name is required (max 80 chars)' });
  let parsed;
  try { parsed = new URL(url); } catch { return res.status(400).json({ error: 'url is invalid' }); }
  if (!['http:', 'https:'].includes(parsed.protocol)) return res.status(400).json({ error: 'only http/https urls allowed' });
  const timeout = Math.min(Math.max(Number(timeout_ms) || 5000, 200), 30000);
  try {
    const info = queries.insertTarget.run({ name: name.trim(), url: parsed.href, timeout_ms: timeout });
    res.status(201).json(queries.getTarget.get(info.lastInsertRowid));
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) return res.status(409).json({ error: 'url already monitored' });
    throw e;
  }
});

app.delete('/api/targets/:id', (req, res) => {
  const info = queries.deleteTarget.run(Number(req.params.id));
  res.status(info.changes ? 204 : 404).end();
});

// ---------- Overview ----------
app.get('/api/overview', (_req, res) => {
  const o = queries.overview.get({ since: Date.now() - 60 * 60 * 1000 });
  res.json({ ...o, down_now: queries.downNow.get().c });
});

// ---------- Per-target analytics (Rust stats + Python anomalies) ----------
app.get('/api/targets/:id/stats', async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const target = queries.getTarget.get(id);
    if (!target) return res.status(404).json({ error: 'not found' });

    const minutes = Math.min(Math.max(Number(req.query.minutes) || 60, 5), 1440);
    const rows = queries.series.all({ id, since: Date.now() - minutes * 60 * 1000 });
    const okRows = rows.filter((r) => r.ok === 1 && r.latency_ms != null);
    const latencies = okRows.map((r) => r.latency_ms);

    const [stats, anomalyResult] = await Promise.all([computeStats(latencies), detectAnomalies(latencies)]);
    const anomalies = anomalyResult.anomalies.map((a) => ({ ...a, ts: okRows[a.index].ts }));

    res.json({
      target,
      window_minutes: minutes,
      uptime_pct: rows.length ? Math.round((10000 * rows.filter((r) => r.ok).length) / rows.length) / 100 : null,
      stats,
      anomaly_engine: anomalyResult.engine,
      anomalies,
      series: rows.map((r) => ({ ts: r.ts, ok: !!r.ok, latency_ms: r.latency_ms })),
      hourly: queries.hourly.all(id),
    });
  } catch (e) { next(e); }
});

// ---------- Checker (Go) endpoints ----------
app.get('/api/checker/targets', requireKey, (_req, res) => {
  res.json(db.prepare('SELECT id, url, timeout_ms FROM targets').all());
});

app.post('/api/ingest', requireKey, (req, res) => {
  const results = Array.isArray(req.body?.results) ? req.body.results : null;
  if (!results) return res.status(400).json({ error: 'results array required' });
  const rows = results
    .filter((r) => Number.isInteger(r.target_id) && Number.isFinite(r.ts))
    .map((r) => ({
      target_id: r.target_id,
      ts: r.ts,
      ok: r.ok ? 1 : 0,
      status_code: r.status_code ?? null,
      latency_ms: Number.isFinite(r.latency_ms) ? r.latency_ms : null,
      error: r.error ? String(r.error).slice(0, 300) : null,
    }));
  try {
    insertManyChecks(rows);
  } catch (e) {
    return res.status(400).json({ error: e.message });
  }
  rows.forEach((r) => bus.emit('check', r));
  res.status(202).json({ accepted: rows.length });
});

// ---------- Live stream (SSE) ----------
app.get('/api/stream', (req, res) => {
  res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
  res.flushHeaders();
  const send = (event) => res.write(`data: ${JSON.stringify(event)}\n\n`);
  bus.on('check', send);
  const heartbeat = setInterval(() => res.write(': hb\n\n'), 15000);
  req.on('close', () => { bus.off('check', send); clearInterval(heartbeat); });
});

app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'gateway' }));

// ---------- Public status page (plain HTML + CSS) ----------
app.use('/status-assets', express.static(config.publicDir));
app.get('/status', (_req, res) => res.sendFile(path.join(config.publicDir, 'status.html')));

// ---------- Errors ----------
app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'internal server error' });
});

// Retention job
setInterval(() => queries.prune.run(Date.now() - config.retentionDays * DAY), 60 * 60 * 1000).unref();

app.listen(config.port, () => {
  console.log(`[gateway] http://localhost:${config.port}  (status page: /status)`);
});
