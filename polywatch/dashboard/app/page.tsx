'use client';
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { api, Overview, Target } from '@/lib/api';
import StatCard from '@/components/StatCard';
import AddTargetForm from '@/components/AddTargetForm';
import LiveFeed from '@/components/LiveFeed';

export default function Home() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [targets, setTargets] = useState<Target[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [o, t] = await Promise.all([api.overview(), api.targets()]);
      setOverview(o);
      setTargets(t);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
  }, []);

  useEffect(() => {
    load();
    const id = setInterval(load, 5000);
    return () => clearInterval(id);
  }, [load]);

  async function remove(id: number) {
    if (!confirm('Stop monitoring this service?')) return;
    await api.removeTarget(id);
    load();
  }

  return (
    <>
      {error && <div className="card error">Cannot reach gateway: {error}. Is it running on :4000?</div>}

      <section className="grid-4">
        <StatCard label="Services" value={String(overview?.targets ?? '–')} />
        <StatCard label="Down now" value={String(overview?.down_now ?? '–')} tone={overview?.down_now ? 'bad' : 'good'} />
        <StatCard label="Uptime (1h)" value={overview?.uptime_1h != null ? `${overview.uptime_1h}%` : '–'} />
        <StatCard label="Avg latency (1h)" value={overview?.avg_latency_1h != null ? `${Math.round(overview.avg_latency_1h)} ms` : '–'} />
      </section>

      <section className="card">
        <h3>Services</h3>
        <table>
          <thead>
            <tr><th>Status</th><th>Name</th><th>Latency</th><th>Uptime 24h</th><th /></tr>
          </thead>
          <tbody>
            {targets.map((t) => (
              <tr key={t.id}>
                <td><span className={`dot ${t.last_ok === null ? '' : t.last_ok ? 'up' : 'down'}`} /></td>
                <td>
                  <Link href={`/targets/${t.id}`}><strong>{t.name}</strong></Link>
                  <div className="muted small">{t.url}</div>
                </td>
                <td>{t.last_latency != null ? `${Math.round(t.last_latency)} ms` : '–'}</td>
                <td>{t.uptime_24h != null ? `${t.uptime_24h}%` : '–'}</td>
                <td><button className="ghost" onClick={() => remove(t.id)}>Remove</button></td>
              </tr>
            ))}
            {targets.length === 0 && <tr><td colSpan={5} className="muted">No services yet.</td></tr>}
          </tbody>
        </table>
      </section>

      <section className="grid-2">
        <AddTargetForm onAdded={load} />
        <LiveFeed />
      </section>
    </>
  );
}
