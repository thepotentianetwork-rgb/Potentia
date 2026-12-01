-- Two-crew scheduling, phase 1. Additive only.
-- NULL / missing job_crew_assignments row = ShedPro (Nando's crew).
-- Does not rewrite quotes, prices, dates, or existing install rows.
-- Apply to a local/test copy first. Do not run against live D1 until approved.

CREATE TABLE IF NOT EXISTS build_crews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL UNIQUE,
  label TEXT NOT NULL,
  kind TEXT NOT NULL,
  color TEXT,
  created_at TEXT NOT NULL
);

INSERT OR IGNORE INTO build_crews (id, key, label, kind, color, created_at) VALUES
  (1, 'shedpro', 'ShedPro', 'shedpro', '#2cc0fd', '2026-11-30T00:00:00Z'),
  (2, 'build_partner', 'Build partner', 'partner', '#7dce82', '2026-11-30T00:00:00Z');

-- One crew per won order. No row means ShedPro. Deleting the row assigns ShedPro.
CREATE TABLE IF NOT EXISTS job_crew_assignments (
  submission_id INTEGER PRIMARY KEY,
  crew_id INTEGER NOT NULL,
  assigned_at TEXT NOT NULL,
  assigned_by TEXT
);

-- Partner logins are tied to a crew. ShedPro / in-house builder logins stay NULL.
-- ALTER is skipped if the column already exists (worker ensureCrewTables also
-- adds it lazily).
ALTER TABLE portal_users ADD COLUMN crew_id INTEGER;

-- Kept for the older per-person builder assignment; unused by the crew picker.
ALTER TABLE job_assignments ADD COLUMN crew_id INTEGER;
