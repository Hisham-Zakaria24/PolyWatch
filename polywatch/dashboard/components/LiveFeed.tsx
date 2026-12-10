'use client';
import { useEffect, useState } from 'react';

type Event = { target_id: number; ts: number; ok: number; status_code: number | null; latency_ms: number | null; error: string | null };

const STREAM_URL = process.env.NEXT_PUBLIC_GATEWAY_URL || 'http://localhost:4000';

export default function LiveFeed() {
  const [events, setEvents] = useState<Event[]>([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const es = new EventSource(`${STREAM_URL}/api/stream`);
    es.onopen = () => setConnected(true);
    es.onerror = () => setConnected(false);
    es.onmessage = (m) => setEvents((prev) => [JSON.parse(m.data) as Event, ...prev].slice(0, 12));
    return () => es.close();
  }, []);

  return (
    <div className="card">
      <h3>
        Live feed <span className={`pill ${connected ? 'up' : 'down'}`}>{connected ? 'connected' : 'offline'}</span>
      </h3>
      {events.length === 0 && <p className="muted">Waiting for the Go checker to report…</p>}
      <ul className="feed">
        {events.map((e, i) => (
          <li key={`${e.ts}-${e.target_id}-${i}`}>
            <span className={`dot ${e.ok ? 'up' : 'down'}`} />
            <span>target #{e.target_id}</span>
            <span className="muted">{e.latency_ms != null ? `${Math.round(e.latency_ms)} ms` : e.error ?? 'failed'}</span>
            <span className="muted">{new Date(e.ts).toLocaleTimeString()}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
