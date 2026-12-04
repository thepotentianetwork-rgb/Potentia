-- Who worked with the customer (the closer) on each quote. Additive only.
-- closer         stable id from worker/closers.js (kayden, cameron, jonathon, fernando)
-- closer_name    full name at the time it was chosen, for commission reports
-- closer_set_at  ISO timestamp of the last choice
-- closer_set_by  who chose: admin, sales, or team:<team>
-- NULL = nobody chosen (every quote from before this change).
-- The worker also adds these lazily (ensureCloserColumns), so this file is
-- the by-hand version of the same thing. ALTER fails if a column already
-- exists; skip any line that does. Back up D1 first. Do not run against live
-- D1 until approved.

ALTER TABLE submissions ADD COLUMN closer TEXT;
ALTER TABLE submissions ADD COLUMN closer_name TEXT;
ALTER TABLE submissions ADD COLUMN closer_set_at TEXT;
ALTER TABLE submissions ADD COLUMN closer_set_by TEXT;
