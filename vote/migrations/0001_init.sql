-- 只存邀请码的 SHA-256，不存明文
CREATE TABLE codes (
  hash TEXT PRIMARY KEY,
  role TEXT NOT NULL DEFAULT 'voter' CHECK (role IN ('voter', 'admin'))
) WITHOUT ROWID;

-- 一个邀请码一行，改票就是覆盖
CREATE TABLE votes (
  hash TEXT PRIMARY KEY REFERENCES codes (hash) ON DELETE CASCADE,
  picks TEXT NOT NULL CHECK (json_valid(picks)),
  note TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL
) WITHOUT ROWID;

CREATE TABLE settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  closes_at INTEGER
);
INSERT INTO settings (id, closes_at) VALUES (1, NULL);
