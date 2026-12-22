CREATE TABLE IF NOT EXISTS station_requests (
  receipt TEXT PRIMARY KEY,
  station INTEGER NOT NULL CHECK (station = 5),
  handle TEXT NOT NULL,
  duo TEXT NOT NULL CHECK(duo IN ('paired','solo')),
  email TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
