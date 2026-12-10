'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, TargetStats } from '@/lib/api';
import StatCard from '@/components/StatCard';
import LatencyChart from '@/components/LatencyChart';

const WINDOWS = [
  { label: '15m', minutes: 15 },
  { label: '1h', minutes: 60 },
  { label: '3h', minutes: 180 },
  { label: '24h', minutes: 1440 },
];

export default function TargetPage({ params }: { params: { id: string } }) {
  const id = Number(params.id);
  const [minutes, setMinutes] = useState(60);
  const [data, setData] = useState<TargetStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      api.stats(id, minutes)
        .then((d) => alive && (setData(d), setError(null)))
        .catch((e: Error) => alive && setError(e.message));
    load();
    const t = setInterval(load, 10000);
    return () => { alive = false; clearInterval(t); };
  }, [id, minutes]);

  if (error) return <div className="card error">{error}</div>;
  if (!data) return <p className="muted">Loading…</p>;

  const s = data.stats;
  return (
    <>
      <Link href="/" className="muted">← Back</Link>
      <h1>{data.target.name}</h1>
      <p className="muted">{data.target.url}</p>

      <div className="tabs">
        {WINDOWS.map((w) => (
          <button key={w.label} className={w.minutes === minutes ? 'active' : 'ghost'} onClick={() => setMinutes(w.minutes)}>
            {w.label}
          </button>
        ))}
      </div>

      <section className="grid-4">
        <StatCard label="Uptime" value={data.uptime_pct != null ? `${data.uptime_pct}%` : '–'} />
        <StatCard label="p50" value={`${Math.round(s.p50)} ms`} />
        <StatCard label="p95" value={`${Math.round(s.p95)} ms`} />
        <StatCard label="p99" value={`${Math.round(s.p99)} ms`} />
      </section>

      <section className="card">
        <h3>Latency <span className="muted small">· red dots = anomalies · red lines = failed checks</span></h3>
        <LatencyChart series={data.series} anomalies={data.anomalies} />
        <p className="muted small">
          Stats engine: <b>{s.engine}</b> · Anomaly engine: <b>{data.anomaly_engine}</b> · {s.count} samples ·
          mean {Math.round(s.mean)} ms · σ {Math.round(s.stddev)} ms
        </p>
      </section>

      <section className="card">
        <h3>Anomalies ({data.anomalies.length})</h3>
        {data.anomalies.length === 0 ? (
          <p className="muted">Nothing unusual detected in this window.</p>
        ) : (
          <table>
            <thead><tr><th>Time</th><th>Latency</th><th>Score</th><th>Method</th></tr></thead>
            <tbody>
              {data.anomalies.map((a, i) => (
                <tr key={i}>
                  <td>{new Date(a.ts).toLocaleTimeString()}</td>
                  <td>{Math.round(a.value)} ms</td>
                  <td>{a.score}</td>
                  <td><span className="pill">{a.method}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card">
        <h3>Hourly rollup <span className="muted small">· SQL view</span></h3>
        <table>
          <thead><tr><th>Hour</th><th>Checks</th><th>Uptime</th><th>Avg latency</th></tr></thead>
          <tbody>
            {data.hourly.slice(0, 8).map((h) => (
              <tr key={h.hour_ts}>
                <td>{new Date(h.hour_ts).toLocaleString([], { hour: '2-digit', minute: '2-digit', month: 'short', day: 'numeric' })}</td>
                <td>{h.total_checks}</td>
                <td>{h.uptime_pct}%</td>
                <td>{h.avg_latency_ms != null ? `${Math.round(h.avg_latency_ms)} ms` : '–'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
