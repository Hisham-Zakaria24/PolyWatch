import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { config } from './config.js';

fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });

export const db = new Database(config.dbPath);
db.exec(fs.readFileSync(config.schemaPath, 'utf8'));

const count = db.prepare('SELECT COUNT(*) AS c FROM targets').get().c;
if (count === 0) db.exec(fs.readFileSync(config.seedPath, 'utf8'));

export const queries = {
  listTargets: db.prepare(`
    SELECT t.id, t.name, t.url, t.timeout_ms, t.created_at,
      (SELECT ok         FROM checks c WHERE c.target_id = t.id ORDER BY ts DESC LIMIT 1) AS last_ok,
      (SELECT latency_ms FROM checks c WHERE c.target_id = t.id ORDER BY ts DESC LIMIT 1) AS last_latency,
      (SELECT ts         FROM checks c WHERE c.target_id = t.id ORDER BY ts DESC LIMIT 1) AS last_ts,
      (SELECT ROUND(100.0 * AVG(ok), 2) FROM checks c WHERE c.target_id = t.id AND c.ts >= @since) AS uptime_24h
    FROM targets t
    ORDER BY t.id`),
  getTarget: db.prepare('SELECT * FROM targets WHERE id = ?'),
  insertTarget: db.prepare('INSERT INTO targets (name, url, timeout_ms) VALUES (@name, @url, @timeout_ms)'),
  deleteTarget: db.prepare('DELETE FROM targets WHERE id = ?'),
  insertCheck: db.prepare(`
    INSERT INTO checks (target_id, ts, ok, status_code, latency_ms, error)
    VALUES (@target_id, @ts, @ok, @status_code, @latency_ms, @error)`),
  series: db.prepare(`
    SELECT ts, ok, latency_ms FROM checks
    WHERE target_id = @id AND ts >= @since
    ORDER BY ts ASC`),
  overview: db.prepare(`
    SELECT
      (SELECT COUNT(*) FROM targets) AS targets,
      COUNT(*) AS checks_1h,
      ROUND(100.0 * AVG(ok), 2) AS uptime_1h,
      ROUND(AVG(CASE WHEN ok = 1 THEN latency_ms END), 2) AS avg_latency_1h
    FROM checks WHERE ts >= @since`),
  downNow: db.prepare(`
    SELECT COUNT(*) AS c FROM targets t
    WHERE (SELECT ok FROM checks c WHERE c.target_id = t.id ORDER BY ts DESC LIMIT 1) = 0`),
  hourly: db.prepare('SELECT * FROM v_hourly WHERE target_id = ? ORDER BY hour_ts DESC LIMIT 48'),
  prune: db.prepare('DELETE FROM checks WHERE ts < ?'),
};

export const insertManyChecks = db.transaction((rows) => {
  for (const r of rows) queries.insertCheck.run(r);
});
