#!/usr/bin/env bash
# Fills the database with 3 hours of fake history (pure SQL).
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT/services/gateway" && npm run demo
