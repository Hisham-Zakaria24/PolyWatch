'use client';
import { useState } from 'react';
import { api } from '@/lib/api';

export default function AddTargetForm({ onAdded }: { onAdded: () => void }) {
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await api.addTarget(name, url);
      setName('');
      setUrl('');
      onAdded();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h3>Add a service to monitor</h3>
      <div className="form-row">
        <input placeholder="Name (e.g. My API)" value={name} onChange={(e) => setName(e.target.value)} />
        <input placeholder="https://example.com/health" value={url} onChange={(e) => setUrl(e.target.value)} />
        <button onClick={submit} disabled={busy || !name || !url}>{busy ? 'Adding…' : 'Add'}</button>
      </div>
      {error && <p className="error">{error}</p>}
    </div>
  );
}
