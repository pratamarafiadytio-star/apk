CREATE TABLE IF NOT EXISTS releases (
  channel TEXT NOT NULL CHECK (channel IN ('stable','beta')),
  build INTEGER NOT NULL CHECK (build > 0 AND build <= 2100000000),
  version TEXT NOT NULL,
  min_supported_build INTEGER NOT NULL CHECK (min_supported_build >= 0 AND min_supported_build <= build),
  sha256 TEXT NOT NULL CHECK (length(sha256) = 64),
  size_bytes INTEGER NOT NULL CHECK (size_bytes > 0),
  object_key TEXT NOT NULL UNIQUE,
  changelog TEXT NOT NULL,
  published_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  notification_sent_at TEXT,
  PRIMARY KEY (channel, build)
);
CREATE INDEX IF NOT EXISTS releases_channel_build ON releases(channel, build DESC);
