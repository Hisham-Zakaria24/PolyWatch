// Descriptive statistics. Uses the Rust binary (polystats) when it has been
// built, otherwise falls back to an identical JavaScript implementation.
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { config } from './config.js';

const r3 = (x) => Math.round(x * 1000) / 1000;

function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const rank = Math.ceil((p / 100) * sorted.length);
  return sorted[Math.min(Math.max(rank, 1) - 1, sorted.length - 1)];
}

export function statsJs(values) {
  const v = values.filter(Number.isFinite).sort((a, b) => a - b);
  const n = v.length;
  if (!n) return { count: 0, min: 0, max: 0, mean: 0, stddev: 0, p50: 0, p90: 0, p95: 0, p99: 0 };
  const mean = v.reduce((a, b) => a + b, 0) / n;
  const variance = v.reduce((a, b) => a + (b - mean) ** 2, 0) / n;
  return {
    count: n, min: r3(v[0]), max: r3(v[n - 1]), mean: r3(mean), stddev: r3(Math.sqrt(variance)),
    p50: r3(percentile(v, 50)), p90: r3(percentile(v, 90)), p95: r3(percentile(v, 95)), p99: r3(percentile(v, 99)),
  };
}

function statsRust(values) {
  return new Promise((resolve, reject) => {
    const child = spawn(config.statsBin, [], { stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '';
    child.stdout.on('data', (d) => (out += d));
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) return reject(new Error(`polystats exited with ${code}`));
      try { resolve(JSON.parse(out)); } catch (e) { reject(e); }
    });
    child.stdin.end(values.join('\n'));
  });
}

export async function computeStats(values) {
  if (fs.existsSync(config.statsBin)) {
    try {
      return { ...(await statsRust(values)), engine: 'rust' };
    } catch (e) {
      console.warn('[stats] rust failed, using JS fallback:', e.message);
    }
  }
  return { ...statsJs(values), engine: 'js-fallback' };
}
