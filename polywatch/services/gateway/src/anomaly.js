// Talks to the Python anomaly service; falls back to a simple z-score in JS.
import { config } from './config.js';

function zscoreFallback(values, threshold = 3) {
  const n = values.length;
  if (n < 5) return [];
  const mean = values.reduce((a, b) => a + b, 0) / n;
  const std = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / n);
  if (!std) return [];
  const out = [];
  values.forEach((value, index) => {
    const z = (value - mean) / std;
    if (Math.abs(z) > threshold) out.push({ index, value, score: Math.round(z * 1000) / 1000, method: 'zscore' });
  });
  return out;
}

export async function detectAnomalies(values, method = 'both') {
  try {
    const res = await fetch(`${config.anomalyUrl}/detect`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ values, method }),
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) throw new Error(`anomaly service ${res.status}`);
    const data = await res.json();
    return { engine: 'python', anomalies: data.anomalies };
  } catch (e) {
    console.warn('[anomaly] python service unavailable, using JS fallback:', e.message);
    return { engine: 'js-fallback', anomalies: zscoreFallback(values) };
  }
}
