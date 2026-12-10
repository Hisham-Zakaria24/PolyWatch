# PolyWatch: Polyglot Uptime & Performance Monitor

Ek real-time monitoring platform jisme har service apni best language me likhi gayi hai.

| Layer | Language / Tech | Kaam |
|---|---|---|
| Dashboard | **Next.js 14 + TypeScript + React** | Live UI, SVG charts, SSE feed |
| API Gateway | **Node.js (Express)** | REST API, SSE stream, orchestration |
| Prober | **Go** | Concurrent HTTP checks (worker pool) |
| Anomaly detection | **Python** | Z-score + EWMA anomaly detection |
| Stats engine | **Rust** | p50/p90/p95/p99, stddev (zero-dependency CLI) |
| Database | **SQL (SQLite)** | Schema, hourly rollup view, recursive-CTE demo data |
| Public status page | **HTML + CSS + vanilla JS** | `/status` page |
| Automation | **Bash** | `dev.sh`, `build.sh`, `load_demo_data.sh` |

## Architecture

```
 Go checker ──POST /api/ingest──▶ Node gateway ──▶ SQLite (SQL)
     ▲                              │   │
     └── GET /api/checker/targets ──┘   ├──spawn──▶ Rust polystats  (percentiles)
                                        ├──HTTP───▶ Python anomaly  (z-score/EWMA)
                                        ├──SSE────▶ Next.js LiveFeed
                                        └──static─▶ /status (HTML+CSS)
 Next.js dashboard ──/api/* rewrite──▶ gateway
```

Fallbacks: Rust binary na ho to JS stats, Python service down ho to JS z-score, Go na ho to demo data.

## Requirements
- Node.js 18+ (required)
- Python 3.9+ (optional), Go 1.21+ (optional), Rust/Cargo (optional)

## Quick start
```bash
chmod +x scripts/*.sh
./scripts/dev.sh                 # sab services start
# Dusre terminal me (instant charts ke liye):
./scripts/load_demo_data.sh
```
- Dashboard: http://localhost:3000
- Public status page: http://localhost:4000/status

## Manual start
```bash
(cd services/stats    && cargo build --release)
(cd services/anomaly  && python3 server.py)
(cd services/gateway  && npm install && npm start)
(cd services/checker  && go run .)
(cd dashboard         && npm install && npm run dev)
```

## API
| Method | Path | Notes |
|---|---|---|
| GET | `/api/targets` | list + latest status + 24h uptime |
| POST | `/api/targets` | `{name, url}` |
| DELETE | `/api/targets/:id` | |
| GET | `/api/overview` | 1h summary |
| GET | `/api/targets/:id/stats?minutes=60` | Rust stats + Python anomalies + series |
| GET | `/api/stream` | Server-Sent Events |
| POST | `/api/ingest` | checker only (`x-api-key`) |

## Security notes
- `API_KEY` production me zaroor change karo (`.env.example` dekho).
- Sirf `http/https` URLs allowed hain; timeout 200ms–30s clamp hota hai.
- Retention job 7 din se purana data delete karta hai.

## Next ideas
Alerts (email/Slack), auth, multi-region checkers, Docker Compose, Postgres.
