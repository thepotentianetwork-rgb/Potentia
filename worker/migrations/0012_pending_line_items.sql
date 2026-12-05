-- Pending job line items (SP-51). Additive only; the worker also
-- creates these lazily (lineitems.js ensureJobLineItemTables).
-- A row stays pending until an admin applies it, at which point it is
-- appended to submissions.adjustments as a kind:'amount' charge and
-- the job total, quote and balances update. Cancelled rows are kept
-- for the audit trail.
CREATE TABLE IF NOT EXISTS job_line_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  submission_id INTEGER NOT NULL,
  customer_id INTEGER NOT NULL,
  description TEXT NOT NULL,
  amount REAL NOT NULL,
  taxable INTEGER NOT NULL DEFAULT 1,
  note TEXT,
  status TEXT NOT NULL,
  created_by TEXT,
  created_role TEXT,
  created_at TEXT NOT NULL,
  updated_by TEXT,
  updated_at TEXT,
  applied_by TEXT,
  applied_at TEXT,
  cancelled_by TEXT,
  cancelled_at TEXT,
  applied_adjustment TEXT
);
CREATE INDEX IF NOT EXISTS idx_job_line_items_sub ON job_line_items(submission_id, status);
CREATE INDEX IF NOT EXISTS idx_job_line_items_cust ON job_line_items(customer_id);

CREATE TABLE IF NOT EXISTS job_line_item_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  line_item_id INTEGER NOT NULL,
  action TEXT NOT NULL,
  actor TEXT,
  actor_role TEXT,
  at TEXT NOT NULL,
  details TEXT
);
CREATE INDEX IF NOT EXISTS idx_job_line_item_events_item ON job_line_item_events(line_item_id);
