-- 改为开放投票：不再需要成员邀请码，votes.hash 变成设备随机编号的 SHA-256
CREATE TABLE votes_new (
  hash TEXT PRIMARY KEY,
  picks TEXT NOT NULL CHECK (json_valid(picks)),
  note TEXT NOT NULL DEFAULT '',
  updated_at INTEGER NOT NULL
) WITHOUT ROWID;
INSERT INTO votes_new SELECT hash, picks, note, updated_at FROM votes;
DROP TABLE votes;
ALTER TABLE votes_new RENAME TO votes;
DELETE FROM codes WHERE role = 'voter';
