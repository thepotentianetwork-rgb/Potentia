-- SP-44 upsell / add-on quotes: link an add-on quote to the order it adds to.
-- Optional for correctness (the worker also keeps the link in details.addon
-- and checks for this column before writing it), but it makes the link
-- queryable. Additive only; no existing row changes.
ALTER TABLE submissions ADD COLUMN parent_submission_id INTEGER;
CREATE INDEX IF NOT EXISTS idx_submissions_parent ON submissions(parent_submission_id);
