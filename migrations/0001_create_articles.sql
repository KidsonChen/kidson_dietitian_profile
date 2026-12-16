CREATE TABLE IF NOT EXISTS articles (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  category TEXT NOT NULL,
  cover_image TEXT NOT NULL,
  body_html TEXT NOT NULL,
  extra_css TEXT NOT NULL DEFAULT '',
  extra_js TEXT NOT NULL DEFAULT '',
  published_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  reading_minutes INTEGER NOT NULL,
  keywords TEXT NOT NULL DEFAULT '',
  is_published INTEGER NOT NULL DEFAULT 1 CHECK (is_published IN (0, 1)),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS articles_published_order
  ON articles (is_published, sort_order, published_at DESC);
