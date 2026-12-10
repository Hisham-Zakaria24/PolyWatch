#!/usr/bin/env bash
# Starts every PolyWatch service. Ctrl+C stops them all.
set -uo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
export API_KEY="${API_KEY:-dev-secret-key}"
PIDS=()

cleanup() { echo; echo "Stopping services…"; for p in "${PIDS[@]}"; do kill "$p" 2>/dev/null; done; exit 0; }
trap cleanup INT TERM

# 1) Rust stats binary (optional – gateway falls back to JS)
if command -v cargo >/dev/null; then
  echo "▶ building Rust stats binary"; (cd "$ROOT/services/stats" && cargo build --release -q)
else echo "⚠ cargo not found – using JS stats fallback"; fi

# 2) Python anomaly service
if command -v python3 >/dev/null; then
  (cd "$ROOT/services/anomaly" && python3 server.py) & PIDS+=($!)
else echo "⚠ python3 not found – using JS anomaly fallback"; fi

# 3) Node.js gateway
[ -d "$ROOT/services/gateway/node_modules" ] || (cd "$ROOT/services/gateway" && npm install)
(cd "$ROOT/services/gateway" && npm start) & PIDS+=($!)
sleep 2

# 4) Go checker
if command -v go >/dev/null; then
  (cd "$ROOT/services/checker" && go run .) & PIDS+=($!)
else echo "⚠ go not found – no live probing (run 'npm run demo' in services/gateway for sample data)"; fi

# 5) Next.js dashboard
[ -d "$ROOT/dashboard/node_modules" ] || (cd "$ROOT/dashboard" && npm install)
(cd "$ROOT/dashboard" && npm run dev) & PIDS+=($!)

echo "──────────────────────────────────────────────"
echo " Dashboard  : http://localhost:3000"
echo " Status page: http://localhost:4000/status"
echo "──────────────────────────────────────────────"
wait
