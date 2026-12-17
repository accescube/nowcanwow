CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT,
  pin TEXT,
  cat TEXT,
  note TEXT,
  created_at INTEGER NOT NULL,
  ip_hash TEXT,
  now_img TEXT NOT NULL,
  now_at INTEGER,
  can_img TEXT,
  can_at INTEGER,
  wow_img TEXT,
  wow_at INTEGER,
  hidden INTEGER DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_posts_created ON posts(created_at DESC);
