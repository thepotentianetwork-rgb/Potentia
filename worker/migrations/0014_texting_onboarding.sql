-- Texting onboarding (Twilio sole-proprietor A2P registration intake).
-- Additive only: two new tables in CRM_DB (potentia-crm), no existing table touched.
-- The Worker also runs the same CREATE ... IF NOT EXISTS lazily, so applying this
-- by hand is safe to repeat.

-- One row per business a link was issued for. The token is the whole link, so it
-- is random (not a guessable slug) and can be revoked by setting revoked_at.
CREATE TABLE IF NOT EXISTS texting_links (
  token TEXT PRIMARY KEY,
  slug TEXT NOT NULL,
  business_name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  revoked_at TEXT
);

-- What an owner filled in. Never holds an SSN, password or card number.
CREATE TABLE IF NOT EXISTS texting_onboarding (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  link_token TEXT NOT NULL,
  business_slug TEXT NOT NULL,
  business_name TEXT NOT NULL,
  owner_first TEXT NOT NULL,
  owner_last TEXT NOT NULL,
  entity_type TEXT NOT NULL,            -- 'sole_prop' | 'ein_llc'
  legal_name TEXT,                      -- only for 'ein_llc'
  ein TEXT,                             -- only for 'ein_llc'
  address_street TEXT NOT NULL,
  address_city TEXT NOT NULL,
  address_state TEXT NOT NULL,
  address_zip TEXT NOT NULL,
  email TEXT NOT NULL,
  contact_phone TEXT NOT NULL,
  mobile_phone TEXT NOT NULL,           -- the owner's mobile that gets Twilio's code
  website TEXT NOT NULL,
  opt_in_note TEXT,
  message_types TEXT NOT NULL,          -- JSON array of keys
  message_types_other TEXT,
  billing_name TEXT NOT NULL,
  billing_email TEXT NOT NULL,
  authorized INTEGER NOT NULL,
  authorized_at TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new',   -- new | in_progress | submitted | done | needs_info
  staff_notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_texting_onboarding_created ON texting_onboarding (created_at);
