-- CRM discovery (Spanish "Diagnóstico CRM" form at /diagnostico-crm).
-- Additive only: one new table in CRM_DB (potentia-crm), no existing table touched.
-- The Worker also runs the same CREATE ... IF NOT EXISTS lazily, so applying this
-- by hand is safe to repeat.

CREATE TABLE IF NOT EXISTS crm_discovery_submissions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  business_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  location TEXT,
  office_timezone TEXT,
  payload TEXT NOT NULL,          -- every answer, as JSON
  status TEXT NOT NULL DEFAULT 'new',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_crm_discovery_created ON crm_discovery_submissions (created_at);
