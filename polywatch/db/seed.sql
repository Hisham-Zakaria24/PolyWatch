INSERT OR IGNORE INTO targets (name, url, timeout_ms) VALUES
  ('Example',        'https://example.com',                 5000),
  ('Wikipedia',      'https://www.wikipedia.org',           5000),
  ('GitHub',         'https://github.com',                  5000),
  ('Broken (404)',   'https://example.com/this-is-missing', 5000);
