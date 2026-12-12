/* Texting onboarding: the intake form a business owner fills in so Potentia can
   register their business for text messaging (Twilio sole-proprietor A2P 10DLC)
   on their behalf.

   Pure functions only — no imports, no env — so build-bundle.mjs can inline this
   file and a test can run it without a Worker. The handlers that touch D1 live in
   index.js.

   WHAT THIS FORM MUST NEVER COLLECT: an SSN, a password, or a card number. The
   form does not ask for them, and the server refuses a submission that has one
   typed into a free-text field anyway. An EIN is collected only when the owner
   says they have one (that owner is routed to a different Twilio registration). */

export const TEXTING_MESSAGE_TYPES = {
  confirmations: "Appointment or order confirmations",
  reminders: "Appointment reminders",
  followups: "Quote and estimate follow-ups",
  status: "Job or order status updates",
  reviews: "Review requests",
  marketing: "Promotions and offers (marketing)"
};
export const TEXTING_ENTITY_TYPES = ["sole_prop", "ein_llc"];
export const TEXTING_STATUSES = ["new", "needs_info", "in_progress", "submitted", "done"];
export const TEXTING_STATES = ["AL","AK","AZ","AR","CA","CO","CT","DE","DC","FL","GA","HI","ID","IL","IN","IA","KS","KY","LA","ME","MD","MA","MI","MN","MS","MO","MT","NE","NV","NH","NJ","NM","NY","NC","ND","OH","OK","OR","PA","RI","SC","SD","TN","TX","UT","VT","VA","WA","WV","WI","WY"];

export function textingClean(v, max) {
  if (v == null) return "";
  return String(v).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
}

/* 10-digit US/Canada number in NANP shape -> +1XXXXXXXXXX, else null. */
export function textingPhone(v) {
  let d = String(v == null ? "" : v).replace(/\D/g, "");
  if (d.length === 11 && d[0] === "1") d = d.slice(1);
  if (!/^[2-9]\d{2}[2-9]\d{6}$/.test(d)) return null;
  return "+1" + d;
}

export function textingEmail(v) {
  const s = textingClean(v, 200).toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) ? s : null;
}

export function textingUrl(v) {
  let s = textingClean(v, 300);
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = "https://" + s;
  try {
    const u = new URL(s);
    if (!/^https?:$/.test(u.protocol) || !/\.[a-z]{2,}$/i.test(u.hostname)) return null;
    return u.toString().slice(0, 300);
  } catch (e) { return null; }
}

/* 123-45-6789 (or nine digits split the SSN way) typed anywhere free-text. */
export function textingLooksLikeSensitive(s) {
  const t = String(s || "");
  if (/\b\d{3}[- ]\d{2}[- ]\d{4}\b/.test(t)) return "ssn";
  if (/\b(?:\d[ -]?){13,19}\b/.test(t)) return "card";
  if (/\b(password|passcode|ssn|social security|card number|cvv)\b/i.test(t)) return "word";
  return null;
}

export function textingEin(v) {
  const d = String(v == null ? "" : v).replace(/\D/g, "");
  if (d.length !== 9) return null;
  return d.slice(0, 2) + "-" + d.slice(2);
}

/* Validates a submission body against the link's business. Returns
   { ok:true, value } or { ok:false, errors:{field:message} }. The business name
   is NEVER taken from the body: it comes from the link. */
export function validateTextingSubmission(body, link) {
  const b = (body && typeof body === "object") ? body : {};
  const errors = {};
  const v = {};

  v.owner_first = textingClean(b.owner_first, 60);
  v.owner_last = textingClean(b.owner_last, 60);
  if (v.owner_first.length < 1) errors.owner_first = "Enter your legal first name.";
  if (v.owner_last.length < 1) errors.owner_last = "Enter your legal last name.";

  v.entity_type = textingClean(b.entity_type, 20);
  if (TEXTING_ENTITY_TYPES.indexOf(v.entity_type) === -1) {
    errors.entity_type = "Choose one of the two options.";
  }
  v.legal_name = ""; v.ein = "";
  if (v.entity_type === "ein_llc") {
    v.legal_name = textingClean(b.legal_name, 120);
    if (v.legal_name.length < 2) errors.legal_name = "Enter the exact legal business name.";
    v.ein = textingEin(b.ein) || "";
    if (!v.ein) errors.ein = "Enter your 9-digit EIN, like 12-3456789.";
  }

  v.address_street = textingClean(b.address_street, 120);
  v.address_city = textingClean(b.address_city, 80);
  v.address_state = textingClean(b.address_state, 2).toUpperCase();
  v.address_zip = textingClean(b.address_zip, 10);
  if (v.address_street.length < 3) errors.address_street = "Enter the street address.";
  if (v.address_city.length < 2) errors.address_city = "Enter the city.";
  if (TEXTING_STATES.indexOf(v.address_state) === -1) errors.address_state = "Choose a state.";
  if (!/^\d{5}(-\d{4})?$/.test(v.address_zip)) errors.address_zip = "Enter a 5-digit ZIP code.";

  v.email = textingEmail(b.email) || "";
  if (!v.email) errors.email = "Enter a valid email address.";
  v.contact_phone = textingPhone(b.contact_phone) || "";
  if (!v.contact_phone) errors.contact_phone = "Enter a 10-digit US phone number.";
  v.mobile_phone = textingPhone(b.mobile_phone) || "";
  if (!v.mobile_phone) errors.mobile_phone = "Enter your 10-digit mobile number.";

  v.website = textingUrl(b.website) || "";
  if (!v.website) errors.website = "Enter your website or booking page.";

  v.opt_in_note = textingClean(b.opt_in_note, 400);

  const picked = [].concat(b.message_types || []).map((x) => String(x));
  v.message_types = [];
  Object.keys(TEXTING_MESSAGE_TYPES).forEach((k) => {
    if (picked.indexOf(k) !== -1) v.message_types.push(k);
  });
  v.message_types_other = textingClean(b.message_types_other, 200);
  if (!v.message_types.length && !v.message_types_other) {
    errors.message_types = "Pick at least one kind of text.";
  }

  v.billing_name = textingClean(b.billing_name, 100);
  v.billing_email = textingEmail(b.billing_email) || "";
  if (v.billing_name.length < 2) errors.billing_name = "Enter the billing contact's name.";
  if (!v.billing_email) errors.billing_email = "Enter the billing contact's email.";

  if (b.authorized !== true && b.authorized !== "true" && b.authorized !== "on" && b.authorized !== 1) {
    errors.authorized = "Please check the authorization box to continue.";
  }
  v.authorized = 1;

  const freeText = [v.owner_first, v.owner_last, v.legal_name, v.address_street, v.address_city,
    v.opt_in_note, v.message_types_other, v.billing_name];
  for (let i = 0; i < freeText.length; i++) {
    if (textingLooksLikeSensitive(freeText[i])) {
      errors._sensitive = "Please remove any Social Security number, password or card number. We never need them.";
      break;
    }
  }

  v.business_name = link && link.business_name ? String(link.business_name) : "";
  if (!v.business_name) errors._link = "This link is not valid.";

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: v };
}

export function textingToken() {
  const bytes = new Uint8Array(18);
  crypto.getRandomValues(bytes);
  let s = "";
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/* A token the form will even look up: shape check before touching D1. */
export function textingTokenShape(t) {
  return typeof t === "string" && /^[A-Za-z0-9_-]{16,64}$/.test(t);
}

export const TEXTING_SCHEMA_SQL = [
  "CREATE TABLE IF NOT EXISTS texting_links (token TEXT PRIMARY KEY, slug TEXT NOT NULL, business_name TEXT NOT NULL, created_at TEXT NOT NULL, revoked_at TEXT)",
  "CREATE TABLE IF NOT EXISTS texting_onboarding (id INTEGER PRIMARY KEY AUTOINCREMENT, link_token TEXT NOT NULL, business_slug TEXT NOT NULL, business_name TEXT NOT NULL, owner_first TEXT NOT NULL, owner_last TEXT NOT NULL, entity_type TEXT NOT NULL, legal_name TEXT, ein TEXT, address_street TEXT NOT NULL, address_city TEXT NOT NULL, address_state TEXT NOT NULL, address_zip TEXT NOT NULL, email TEXT NOT NULL, contact_phone TEXT NOT NULL, mobile_phone TEXT NOT NULL, website TEXT NOT NULL, opt_in_note TEXT, message_types TEXT NOT NULL, message_types_other TEXT, billing_name TEXT NOT NULL, billing_email TEXT NOT NULL, authorized INTEGER NOT NULL, authorized_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', staff_notes TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS idx_texting_onboarding_created ON texting_onboarding (created_at)"
];
