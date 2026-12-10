export type Target = {
  id: number;
  name: string;
  url: string;
  timeout_ms: number;
  last_ok: 0 | 1 | null;
  last_latency: number | null;
  last_ts: number | null;
  uptime_24h: number | null;
};

export type Overview = {
  targets: number;
  checks_1h: number;
  uptime_1h: number | null;
  avg_latency_1h: number | null;
  down_now: number;
};

export type Stats = {
  count: number; min: number; max: number; mean: number; stddev: number;
  p50: number; p90: number; p95: number; p99: number; engine: string;
};

export type Point = { ts: number; ok: boolean; latency_ms: number | null };
export type Anomaly = { index: number; value: number; score: number; method: string; ts: number };

export type TargetStats = {
  target: { id: number; name: string; url: string };
  window_minutes: number;
  uptime_pct: number | null;
  stats: Stats;
  anomaly_engine: string;
  anomalies: Anomaly[];
  series: Point[];
  hourly: { hour_ts: number; total_checks: number; uptime_pct: number; avg_latency_ms: number | null }[];
};

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, { ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers || {}) } });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error || `Request failed (${res.status})`);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const api = {
  overview: () => request<Overview>('/api/overview'),
  targets: () => request<Target[]>('/api/targets'),
  stats: (id: number, minutes = 60) => request<TargetStats>(`/api/targets/${id}/stats?minutes=${minutes}`),
  addTarget: (name: string, url: string) =>
    request<Target>('/api/targets', { method: 'POST', body: JSON.stringify({ name, url }) }),
  removeTarget: (id: number) => request<void>(`/api/targets/${id}`, { method: 'DELETE' }),
};
