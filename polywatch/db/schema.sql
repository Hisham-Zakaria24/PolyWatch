-- PolyWatch schema (SQLite)
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS targets (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  name        TEXT    NOT NULL,
  url         TEXT    NOT NULL UNIQUE,
  timeout_ms  INTEGER NOT NULL DEFAULT 5000 CHECK (timeout_ms BETWEEN 200 AND 30000),
  created_at  INTEGER NOT NULL DEFAULT (CAST(strftime('%s','now') AS INTEGER) * 1000)
);

CREATE TABLE IF NOT EXISTS checks (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  target_id   INTEGER NOT NULL REFERENCES targets(id) ON DELETE CASCADE,
  ts          INTEGER NOT NULL,              -- epoch milliseconds
  ok          INTEGER NOT NULL CHECK (ok IN (0,1)),
  status_code INTEGER,
  latency_ms  REAL,
  error       TEXT
);

CREATE INDEX IF NOT EXISTS idx_checks_target_ts ON checks(target_id, ts DESC);
CREATE INDEX IF NOT EXISTS idx_checks_ts ON checks(ts);

-- Hourly rollup view: uptime % and average latency per target per hour
CREATE VIEW IF NOT EXISTS v_hourly AS
SELECT
  target_id,
  (ts / 3600000) * 3600000            AS hour_ts,
  COUNT(*)                            AS total_checks,
  ROUND(100.0 * AVG(ok), 2)           AS uptime_pct,
  ROUND(AVG(CASE WHEN ok = 1 THEN latency_ms END), 2) AS avg_latency_ms
FROM checks
GROUP BY target_id, hour_ts;
