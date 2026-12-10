#!/usr/bin/env bash
# Production build of everything that needs building.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
command -v cargo >/dev/null && (cd "$ROOT/services/stats" && cargo build --release)
command -v go    >/dev/null && (cd "$ROOT/services/checker" && go build -o checker .)
(cd "$ROOT/services/gateway" && npm install --omit=dev)
(cd "$ROOT/dashboard" && npm install && npm run build)
echo "Build complete."
