-- Generates 3 hours of fake history (1 check/min) for every target,
-- using a recursive CTE. Useful when you are offline or want charts instantly.
WITH RECURSIVE n(i) AS (
  SELECT 0 UNION ALL SELECT i + 1 FROM n WHERE i < 179
)
INSERT INTO checks (target_id, ts, ok, status_code, latency_ms, error)
SELECT
  t.id,
  CAST(strftime('%s','now') AS INTEGER) * 1000 - n.i * 60000,
  CASE WHEN abs(random()) % 100 < 3 THEN 0 ELSE 1 END,
  CASE WHEN abs(random()) % 100 < 3 THEN 503 ELSE 200 END,
  80 + (abs(random()) % 60)
     + CASE WHEN (n.i + t.id) % 47 = 0 THEN 900 ELSE 0 END,  -- periodic latency spikes
  NULL
FROM targets t, n;
