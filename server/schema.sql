PRAGMA foreign_keys = ON;
CREATE TABLE IF NOT EXISTS riders (
  id TEXT PRIMARY KEY,
  nickname TEXT NOT NULL,
  paint INTEGER NOT NULL,
  changed INTEGER NOT NULL
);
-- Only three records per normal track and one for each daily challenge.
CREATE TABLE IF NOT EXISTS best (
  rider TEXT NOT NULL REFERENCES riders(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('score','fast','full','daily')),
  track TEXT NOT NULL,
  score INTEGER NOT NULL,
  ticks INTEGER NOT NULL,
  mask INTEGER NOT NULL,
  fish INTEGER NOT NULL,
  trace TEXT NOT NULL,
  stamp INTEGER NOT NULL,
  PRIMARY KEY (rider,category,track)
);
CREATE INDEX IF NOT EXISTS best_speed ON best(category,track,ticks ASC,score DESC,rider);
CREATE INDEX IF NOT EXISTS best_points ON best(category,track,score DESC,ticks ASC,rider);
CREATE INDEX IF NOT EXISTS daily_expiry ON best(category,stamp);
CREATE TABLE IF NOT EXISTS totals (
  rider TEXT PRIMARY KEY REFERENCES riders(id) ON DELETE CASCADE,
  score INTEGER NOT NULL,
  tracks INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS career ON totals(score DESC,rider);
