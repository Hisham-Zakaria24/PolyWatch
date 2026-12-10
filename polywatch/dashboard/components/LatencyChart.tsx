import type { Anomaly, Point } from '@/lib/api';

const W = 800, H = 240, PAD = { l: 44, r: 12, t: 12, b: 26 };

export default function LatencyChart({ series, anomalies }: { series: Point[]; anomalies: Anomaly[] }) {
  const pts = series.filter((p) => p.latency_ms != null) as (Point & { latency_ms: number })[];
  if (pts.length < 2) return <p className="muted">Not enough data yet.</p>;

  const t0 = pts[0].ts, t1 = pts[pts.length - 1].ts;
  const maxY = Math.max(...pts.map((p) => p.latency_ms)) * 1.1 || 1;
  const x = (ts: number) => PAD.l + ((ts - t0) / Math.max(t1 - t0, 1)) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - v / maxY) * (H - PAD.t - PAD.b);

  const line = pts.map((p, i) => `${i ? 'L' : 'M'}${x(p.ts).toFixed(1)},${y(p.latency_ms).toFixed(1)}`).join(' ');
  const area = `${line} L${x(t1)},${H - PAD.b} L${x(t0)},${H - PAD.b} Z`;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * maxY);
  const failures = series.filter((p) => !p.ok);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="Latency over time">
      {ticks.map((v) => (
        <g key={v}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="grid" />
          <text x={PAD.l - 6} y={y(v) + 4} textAnchor="end" className="axis">{Math.round(v)}</text>
        </g>
      ))}
      <path d={area} className="area" />
      <path d={line} className="line" />
      {failures.map((f) => (
        <line key={f.ts} x1={x(f.ts)} x2={x(f.ts)} y1={PAD.t} y2={H - PAD.b} className="fail" />
      ))}
      {anomalies.map((a) => (
        <circle key={a.ts + a.method} cx={x(a.ts)} cy={y(a.value)} r={5} className="anomaly">
          <title>{`${a.method}: ${Math.round(a.value)} ms (score ${a.score})`}</title>
        </circle>
      ))}
      <text x={PAD.l} y={H - 6} className="axis">{new Date(t0).toLocaleTimeString()}</text>
      <text x={W - PAD.r} y={H - 6} textAnchor="end" className="axis">{new Date(t1).toLocaleTimeString()}</text>
    </svg>
  );
}
