/* ROLE PORTALS — sales, builder, customer on the live ShedPro CRM data.
 *
 * Owner/admin is untouched: the ADMIN_PASSWORD login still mints an "admin"
 * session that sees everything. These add one more session area, "portal",
 * whose signed payload carries the role and user id. Accounts live in D1
 * (portal_users) with PBKDF2-hashed passwords; no plaintext is stored, and a
 * password is shown exactly once, to the owner, when the account is made.
 *
 *  sales    -> may use an ALLOW-LIST of /admin/* routes (leads, calls, notes,
 *              status, designs, shop/install dates) plus assign-builder. Money
 *              routes (pricing, dashboard, void/refund, adjustments) answer 403.
 *              Invoice create and payment recording are allowed. Sales may
 *              apply the same limited partner incentives (free allow-listed
 *              items up to $250 and up to 5% off) and may choose cash/check
 *              2.9% on an invoice or payment; other discount overrides stay
 *              403. Owner/admin is unchanged.
 *  builder  -> /portal/builder/*: only jobs assigned to them; clock in/out,
 *              expense photos, notes, install-date changes / delays.
 *  build_partner -> same portal, but only jobs assigned to their crew, and
 *              only on-site stages (prep/pour/gravel/install). No shop or
 *              materials, no prices or payments, no other crews' jobs.
 *  customer -> /portal/customer/*: only their own won order, and only once a
 *              deposit is on it. Agreement, progress, warranties. Nothing else.
 */

import { fullAddress } from "./address.js";
import { listAllConsults } from "./scheduling.js";
import { shedStyleName } from "./quotelines.js";
import { handlePartnerBilling } from "./partnerbilling.js";
import { handlePartnerCrm } from "./partnercrm.js";

import { ensureCrewTables, listCrews, assignmentOf, setJobCrew, partnerSiteInstalls, shopOrderWithoutPrices, isBuilderLikeRole, isSiteItem } from "./crews.js";

export const PORTAL_ROLES = ["sales", "builder", "customer", "partner", "build_partner"];

/* PARTNER SALES TEAMS — outside companies that help sell sheds.
 *
 * A "partner" login belongs to exactly one team (portal_users.sales_team).
 * It may NOT use any /admin/* route (index.js only lets role "sales" through)
 * and sees only /portal/partner/*:
 *   GET /portal/partner/leads — customers the owner has shared with that team
 *     (customers.shared_team = team). Contact, status, latest note, design
 *     summary, temperature and follow-up date; no prices or payments.
 *   GET /portal/partner/leads/:id — full contact, notes, calls, builds (style/
 *     size/3D), installs, temperature and follow-up date; no prices, payments,
 *     invoices, or other customers.
 *   POST /portal/partner/leads/:id/followup — pin Hot/Warm/Cold/Dormant and/or
 *     set a revisit date (same body as the sales follow-up control).
 *   POST /portal/partner/leads/:id/notes — add a note.
 *   POST /portal/partner/leads/:id/calls — log a call.
 *   POST /portal/partner/leads/:id/status — set the latest (or named) submission
 *     status (new/contacted/quoted/dormant/won/lost). No lost-reason admin
 *     settings; optional lost_reason is stored when provided.
 *   Every write re-checks that the lead is still shared with this partner's
 *   team. Unshared leads return 403 and change nothing.
 *   GET  /portal/partner/leads/:id/billing — this lead's quote totals, invoices
 *     (void/refund hidden by default) and payment status only. No other
 *     customers, no pricing admin, no discounts to edit.
 *   POST /portal/partner/leads/:id/quote/preview|send — official quote email
 *     from info@shedpro-utah.com, signed PARTNER_EMAIL_SIGNATORY (Kayden,
 *     ShedPro). Confirm required before send. Successful send marks 'quoted'.
 *   POST /portal/partner/leads/:id/invoices/preview|POST invoices — collect
 *     payment with the same Stripe invoice flow as admin (preview, then confirm
 *     to create+send). No void/refund, no price edits, no leftover drafts.
 *   POST /portal/partner/leads/:id/invoices/:invId/sync
 *   POST /portal/partner/leads/:id/payments — record a payment (confirm required).
 *   GET  /portal/partner/quotes/:submissionId — native quote payload for
 *     quote.html?portal=partner, share-checked.
 *   GET  /portal/quote-doc?doc=TOKEN — public, tokenized native quote for the
 *     customer (the email link). Expired or forged tokens 404.
 *   GET /portal/partner/schedule — won-order installs. Shared (own) customers
 *     get full contact plus what is being built (style, size, 3D preview).
 *     Every other ShedPro job is a preview only: first name or "Job", style,
 *     size, date, and 3D preview. No prices, payments, phone, email, address,
 *     or notes on those jobs. Money is omitted for own jobs too.
 * A new partner login has zero shared leads; other ShedPro jobs still show
 * as previews on the schedule. More rep logins under the same team share
 * the same list.
 *
 * `internal` is owner-only context (GET /portal/teams) — never sent to a
 * partner session. */
export const SALES_TEAMS = {
  absolute_built: {
    label: "Absolute Built",
    internal: "Build team is backed up until about February. The sales team can keep filling the schedule and taking deposits, but work will not start until roughly February."
  }
};

// ---- password hashing (PBKDF2-SHA256, 100k) ----
const ITER = 100000;
const b64 = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf)));
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function pbkdf2(password, salt, iter) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt, iterations: iter }, key, 256);
}
export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return `pbkdf2$${ITER}$${b64(salt)}$${b64(await pbkdf2(password, salt, ITER))}`;
}
export async function checkPassword(password, stored) {
  const [k, it, s, h] = String(stored || "").split("$");
  if (k !== "pbkdf2" || !h) return false;
  const got = b64(await pbkdf2(password, unb64(s), Number(it)));
  let d = got.length ^ h.length;
  for (let i = 0; i < Math.min(got.length, h.length); i++) d |= got.charCodeAt(i) ^ h.charCodeAt(i);
  return d === 0;
}
export function generatePassword() {
  const a = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  const b = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(b, (x) => a[x % a.length]).join("");
}

/* Customer portal passwords are the street line of customers.address only
   (never city/state/zip): lowercase, punctuation stripped, spaces collapsed.
   "123 N Main St." -> "123 n main st". Under 4 chars -> null (use random). */
export function addressPassword(address) {
  const v = String(address || "").toLowerCase().replace(/[^a-z0-9\s]+/g, " ").replace(/\s+/g, " ").trim();
  return v.length >= 4 ? v : null;
}
export async function customerPassword(env, customerId) {
  let c = null;
  try { c = customerId && await env.DB.prepare("SELECT address FROM customers WHERE id = ?").bind(Number(customerId)).first(); } catch (e) {}
  const a = addressPassword(c && c.address);
  return a ? { password: a, password_source: "address" } : { password: generatePassword(), password_source: "random" };
}

// ---- tables (lazy, additive only) ----
const ensured = new WeakSet();
export async function ensurePortalTables(env) {
  if (ensured.has(env.DB)) return;
  const stmts = [
    `CREATE TABLE IF NOT EXISTS portal_users (id INTEGER PRIMARY KEY AUTOINCREMENT, role TEXT NOT NULL,
       login TEXT NOT NULL UNIQUE, name TEXT, pass_hash TEXT NOT NULL, customer_id INTEGER,
       disabled_at TEXT, created_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS job_assignments (submission_id INTEGER PRIMARY KEY, builder_id INTEGER NOT NULL,
       assigned_at TEXT NOT NULL, assigned_by TEXT)`,
    `CREATE TABLE IF NOT EXISTS time_entries (id INTEGER PRIMARY KEY AUTOINCREMENT, submission_id INTEGER NOT NULL,
       builder_id INTEGER NOT NULL, clock_in TEXT NOT NULL, clock_out TEXT)`,
    `CREATE TABLE IF NOT EXISTS job_expenses (id INTEGER PRIMARY KEY AUTOINCREMENT, submission_id INTEGER NOT NULL,
       builder_id INTEGER NOT NULL, amount REAL, note TEXT, photo TEXT, created_at TEXT NOT NULL)`,
    `CREATE TABLE IF NOT EXISTS job_notes (id INTEGER PRIMARY KEY AUTOINCREMENT, submission_id INTEGER NOT NULL,
       author TEXT, role TEXT, text TEXT NOT NULL, created_at TEXT NOT NULL)`
  ];
  for (const s of stmts) await env.DB.prepare(s).run();
  /* Additive: auto-created customer logins. needs_password=1 means nobody has
     seen this account's password yet — the owner presses Reset in Team logins
     to get one (shown once). No plaintext password is ever stored. */
  for (const c of ["needs_password INTEGER", "auto_created_at TEXT", "sales_team TEXT"]) {
    try { await env.DB.prepare("ALTER TABLE portal_users ADD COLUMN " + c).run(); } catch (e) {}
  }
  /* Partner sharing: NULL = not shared (the default for every customer). */
  for (const c of ["shared_team TEXT", "shared_at TEXT", "temp_override TEXT", "follow_up_at TEXT"]) {
    try { await env.DB.prepare("ALTER TABLE customers ADD COLUMN " + c).run(); } catch (e) {}
  }
  await ensureCrewTables(env);
  ensured.add(env.DB);
}

// ---- what sales may touch on /admin/* ----
const N = "\\d+";
const SALES_ALLOW = [
  ["GET", `^/admin/customers$`], ["GET", `^/admin/customers/${N}$`], ["GET", `^/admin/customers/${N}/note-edits$`],
  ["GET", `^/admin/submissions/${N}$`], ["GET", `^/admin/submissions/${N}/design-status$`],
  ["GET", `^/admin/submissions/${N}/closer$`], ["POST", `^/admin/submissions/${N}/closer$`],
  ["GET", `^/admin/schedule$`], ["GET", `^/admin/consultations$`], ["GET", `^/admin/production$`], ["GET", `^/admin/activity$`],
  ["POST", `^/admin/customers/${N}/(notes|followup|calls)$`], ["POST", `^/admin/notes/${N}$`],
  ["POST", `^/admin/submissions/${N}/(customer-notes|design|colors|choose|track-link|installs|plan|schedule-message)$`],
  ["POST", `^/admin/submissions/(status|lost-reason)$`], ["POST", `^/admin/installs/${N}/(done|edit)$`],
  ["GET", `^/admin/submissions/${N}/schedule-view$`], ["POST", `^/admin/submissions/${N}/undelay$`],
  ["DELETE", `^/admin/installs/${N}$`],
  ["GET", `^/admin/customers/${N}/(invoices|balances)$`],
  ["POST", `^/admin/invoices$`], ["POST", `^/admin/invoices/${N}/sync$`],
  ["POST", `^/admin/customers/${N}/payments$`],
  ["GET", `^/admin/customers/${N}/incentives$`],
  ["GET", `^/admin/customers/${N}/scheduling$`], ["POST", `^/admin/customers/${N}/consults$`],
  ["POST", `^/admin/consults/${N}/cancel$`], ["GET", `^/admin/crew-slots$`],
  ["POST", `^/admin/customers/${N}/incentives/(preview|apply|request)$`],
  /* SP-51: sales may draft/edit/cancel pending line items, not apply them. */
  ["GET", `^/admin/submissions/${N}/line-items$`],
  ["POST", `^/admin/submissions/${N}/line-items$`],
  ["PATCH", `^/admin/line-items/${N}$`],
  ["POST", `^/admin/line-items/${N}/cancel$`],
  ["POST", `^/admin/line-items/${N}/apply$`],
  ["GET", `^/admin/line-items/${N}/events$`]
].map(([m, r]) => [m, new RegExp(r)]);
export function salesMayUse(method, path) {
  return SALES_ALLOW.some(([m, r]) => m === method && r.test(path));
}


/* Partner schedule names: own jobs keep the full name; everyone else is
   first name only, or "Job" when there is no name to show. */
export function firstNameOrJob(name) {
  const t = String(name == null ? "" : name).trim();
  if (!t) return "Job";
  return t.split(/\s+/)[0] || "Job";
}

/* What is being built — size, style, siding, roof, colour names.
   Never redline, prices, notes, or the rest of config. */
function cleanLabel(s, max) {
  const t = String(s == null ? "" : s).trim();
  if (!t) return "";
  return t.length <= (max || 80) ? t : t.slice(0, max || 80);
}
function roofLabel(t) {
  const v = cleanLabel(t, 40);
  if (!v) return "";
  if (/^shingle/i.test(v)) return "Shingle";
  if (/^metal/i.test(v)) return "Metal";
  return v.charAt(0).toUpperCase() + v.slice(1);
}
export function partnerBuildPreview(config) {
  if (!config || typeof config !== "object") return null;
  const q = {};
  if (config.w != null && config.w !== "") q.w = config.w;
  if (config.l != null && config.l !== "") q.l = config.l;
  if (config.style) {
    q.style = config.style;
    q.style_label = shedStyleName(config.style);
  }
  if (config.siding) q.siding = cleanLabel(config.siding);
  if (config.roofType) q.roof = roofLabel(config.roofType);
  const names = config.colorNames || {};
  const colors = {};
  if (names.siding) colors.siding = cleanLabel(names.siding);
  if (names.trim) colors.trim = cleanLabel(names.trim);
  if (names.roof) colors.roof = cleanLabel(names.roof);
  if (Object.keys(colors).length) q.colors = colors;
  return Object.keys(q).length ? q : null;
}

/* Shape one install for a partner. `team` is portal_users.sales_team.
   Own = customers.shared_team matches that team. */
export function partnerScheduleItem(r, team, deps) {
  const own = !!(team && r.shared_team && r.shared_team === team);
  let details = {};
  try { details = JSON.parse(r.details) || {}; } catch (e) { details = {}; }
  const summary = (deps && deps.configSummary) ? (deps.configSummary(details.config) || "") : "";
  let design_url = null;
  if (deps && deps.designLinkFor) {
    const u = deps.designLinkFor(details);
    if (u) design_url = u;
  }
  const item = {
    id: r.id,
    item: r.item,
    install_date: r.install_date,
    days: r.days == null || r.days === "" ? null : Number(r.days),
    done_at: r.done_at || null,
    own,
    customer_name: own ? (r.customer_name || "Job") : firstNameOrJob(r.customer_name),
    summary,
    design_url,
    build: partnerBuildPreview(details.config)
  };
  if (own) {
    item.customer_id = r.customer_id;
    item.submission_id = r.submission_id;
    item.customer_phone = r.customer_phone || null;
    item.customer_email = r.customer_email || null;
    item.address = fullAddress(r) || null;
    item.note = r.note || null;
  }
  return item;
}


const PARTNER_MONEY_KEY = /^(quoted_price|quotedPrice|latest_quoted_price|latest_consult_estimate|estimateAtRequest|estimate_at_request|price|effective_price|redline|payments|payment|invoice|invoices|amount|total|balance|deposit|calendar_url)$/i;

/* True when an object (recursively) carries a money or billing key.
   Used by the partner lead/schedule payloads and their tests. */
export function hasMoneyFields(value) {
  let hit = false;
  try {
    JSON.stringify(value, (k, v) => { if (k && PARTNER_MONEY_KEY.test(k)) hit = true; return v; });
  } catch (e) {}
  return hit;
}

function parsePortalDetails(raw) {
  try { return JSON.parse(raw || "{}") || {}; } catch (e) { return {}; }
}


/* Non-money fields from a consult / call-back request. Admin shows these on
   the customer card; the partner must too. Never includes estimateAtRequest. */
export function partnerConsultPreview(details) {
  if (!details || details.consult !== true) return null;
  const q = { consult: true };
  if (details.question) q.question = String(details.question);
  if (details.bestTime) q.best_time = String(details.bestTime);
  if (details.step) q.step = String(details.step);
  if (details.trigger) q.trigger = String(details.trigger);
  if (details.heardAbout) q.heard_about = String(details.heardAbout);
  if (details.heardAboutOther) q.heard_about_other = String(details.heardAboutOther);
  return q;
}


/** https-only render URLs from a saved design, for the partner payload.
 *  Same preference/keys as the admin/dashboard thumb. Never includes data
 *  URLs, http, or the rest of details (prices, redlines, etc.). */
export function partnerSafeRenders(details) {
  const r = details && details.renders;
  if (!r || typeof r !== "object") return null;
  const out = {};
  for (const key of ["perspective", "front", "left", "right", "back"]) {
    const url = r[key];
    if (typeof url === "string" && /^https:\/\//i.test(url)) out[key] = url;
  }
  return Object.keys(out).length ? out : null;
}
export function partnerLeadListItem(row, deps) {
  const details = parsePortalDetails(row.latest_details);
  const config = details.config || null;
  const summary = (deps && deps.configSummary && config) ? (deps.configSummary(config) || "") : "";
  let design_url = null;
  if (deps && deps.designLinkFor) {
    const u = deps.designLinkFor(details);
    if (u) design_url = u;
  }
  return {
    id: row.id,
    name: row.name || "",
    email: row.email || null,
    phone: row.phone || null,
    address: row.address || null,
    city: row.city || null,
    state: row.state || null,
    zip: row.zip || null,
    created_at: row.created_at || null,
    shared_at: row.shared_at || null,
    latest_status: row.latest_status || "new",
    latest_submission_at: row.latest_submission_at || null,
    latest_submission_id: row.latest_submission_id || null,
    submission_count: Number(row.submission_count) || 0,
    latest_note: row.latest_note || null,
    latest_note_at: row.latest_note_at || null,
    latest_call_at: row.latest_call_at || null,
    temp_override: row.temp_override || null,
    follow_up_at: row.follow_up_at || null,
    latest_is_consult: !!(details && details.consult === true),
    latest_summary: summary,
    latest_build: partnerBuildPreview(config),
    design_url
  };
}

export function partnerLeadSubmission(s, deps) {
  const details = parsePortalDetails(s.details);
  const config = details.config || null;
  const summary = (deps && deps.configSummary && config) ? (deps.configSummary(config) || "") : "";
  let design_url = null;
  if (deps && deps.designLinkFor) {
    const u = deps.designLinkFor(details);
    if (u) design_url = u;
  }
  const consult = partnerConsultPreview(details);
  const item = {
    id: s.id,
    status: s.status || "new",
    created_at: s.created_at || null,
    chosen_at: s.chosen_at || null,
    lost_reason: s.lost_reason || null,
    lost_note: s.lost_note || null,
    lost_competitor: s.lost_competitor || null,
    summary,
    design_url,
    build: partnerBuildPreview(config),
    customer_notes: details.notes || "",
    customer_notes_edited_at: details.notesEditedAt || null,
    customer_notes_edited_by: details.notesEditedBy || null,
    heard_about: details.heardAbout || (consult && consult.heard_about) || null,
    heard_about_other: details.heardAboutOther || (consult && consult.heard_about_other) || null
  };
  if (consult) Object.assign(item, consult);
  const renders = partnerSafeRenders(details);
  if (renders) item.renders = renders;
  return item;
}

/* deps: { json, issueSession, verifySession, revokeSession, bearerToken, requireAdmin, orderHasDeposit, trackPayload } */
export async function handlePortal(request, env, origin, path, deps) {
  const { json } = deps;
  const method = request.method;
  const now = () => new Date().toISOString();
  const body = async () => { try { return await request.json(); } catch (e) { return {}; } };
  await ensurePortalTables(env);

  // ---------- login / logout / me ----------
  if (path === "/portal/login" && method === "POST") {
    const b = await body();
    const login = String(b.login || "").trim().toLowerCase();
    const u = login && await env.DB.prepare("SELECT * FROM portal_users WHERE login = ? AND disabled_at IS NULL").bind(login).first();
    if (!u || !(await checkPassword(String(b.password || ""), u.pass_hash))) return json({ error: "Invalid credentials" }, 401, origin);
    /* Customers and the team sign in on separate pages. "team" (portal-login)
       refuses customer accounts; "customer" (portal-customer-login) refuses
       everyone else. Same 401 so the page reveals nothing about the account. */
    const page = String(b.portal || "");
    if (page === "team" && u.role === "customer") return json({ error: "Invalid credentials" }, 401, origin);
    if (page === "customer" && u.role !== "customer") return json({ error: "Invalid credentials" }, 401, origin);
    if (u.role === "customer" && !(await customerSub(env, u, deps))) return json({ error: "Your portal opens once your deposit is in." }, 403, origin);
    const token = await deps.issueSession(env, "portal", { role: u.role, uid: u.id, name: u.name || "" });
    if (!token) return json({ error: "Server not configured" }, 500, origin);
    return json({ token, role: u.role, name: u.name || "" }, 200, origin);
  }
  if (path === "/portal/logout" && method === "POST") {
    return json({ ok: true, revoked: await deps.revokeSession(env, "portal", deps.bearerToken(request)) }, 200, origin);
  }

  // ---------- owner: manage accounts ----------
  if (path === "/portal/users") {
    if (!(await deps.requireAdmin(request, env))) return json({ error: "Unauthorized" }, 401, origin);
    if (method === "GET") {
      const { results } = await env.DB.prepare("SELECT id, role, login, name, customer_id, disabled_at, created_at, needs_password, auto_created_at, sales_team, crew_id FROM portal_users ORDER BY id").all();
      return json({ users: results || [] }, 200, origin);
    }
    if (method === "POST") {
      const b = await body();
      const role = String(b.role || "");
      const login = String(b.login || "").trim().toLowerCase();
      if (!PORTAL_ROLES.includes(role) || !/^[a-z0-9._@+-]{3,80}$/.test(login)) return json({ error: "role and login required" }, 400, origin);
      let customerId = null;
      const team = role === "partner" ? String(b.sales_team || "") : null;
      if (role === "partner" && !SALES_TEAMS[team]) return json({ error: "sales_team required" }, 400, origin);
      let crewId = null;
      if (role === "build_partner") {
        await ensureCrewTables(env);
        const crews = await listCrews(env);
        const partner = crews.find((c) => c.kind === "partner");
        if (!partner) return json({ error: "No build partner crew is set up" }, 500, origin);
        crewId = partner.id;
      }
      if (role === "customer") {
        customerId = Number(b.customer_id) || null;
        const c = customerId && await env.DB.prepare("SELECT id FROM customers WHERE id = ?").bind(customerId).first();
        if (!c) return json({ error: "customer_id required" }, 400, origin);
        const u = { customer_id: customerId };
        if (!(await customerSub(env, u, deps))) return json({ error: "No won order with a deposit yet" }, 409, origin);
      }
      const { password, password_source } = role === "customer" ? await customerPassword(env, customerId) : { password: generatePassword(), password_source: "random" };
      try {
        await env.DB.prepare("INSERT INTO portal_users (role, login, name, pass_hash, customer_id, created_at, sales_team, crew_id) VALUES (?,?,?,?,?,?,?,?)")
          .bind(role, login, String(b.name || "").slice(0, 80), await hashPassword(password), customerId, now(), team, crewId).run();
      } catch (e) { return json({ error: "Login already exists" }, 409, origin); }
      /* The ONLY time the password exists in the clear. */
      return json({ ok: true, role, login, password, password_source }, 200, origin);
    }
  }
  if (path === "/portal/users/auto-sweep" && method === "POST") {
    if (!(await deps.requireAdmin(request, env))) return json({ error: "Unauthorized" }, 401, origin);
    return json({ ok: true, ...(await autoCustomerLoginSweep(env, deps)) }, 200, origin);
  }
  const um = path.match(/^\/portal\/users\/(\d+)\/(reset|disable|password)$/);
  if (um && method === "POST") {
    if (!(await deps.requireAdmin(request, env))) return json({ error: "Unauthorized" }, 401, origin);
    if (um[2] === "disable") {
      await env.DB.prepare("UPDATE portal_users SET disabled_at = ? WHERE id = ?").bind(now(), Number(um[1])).run();
      return json({ ok: true }, 200, origin);
    }
    const pu = await env.DB.prepare("SELECT role, customer_id FROM portal_users WHERE id = ?").bind(Number(um[1])).first();
    if (!pu) return json({ error: "Not found" }, 404, origin);
    /* Owner-chosen password for advisors/builders (Team logins Set password).
       Customers stay on street-address / Reset — do not override that convention. */
    if (um[2] === "password") {
      if (pu.role === "customer") return json({ error: "Customer passwords use street address — use Get password / Reset" }, 400, origin);
      const b = await body();
      const password = String(b.password || "");
      if (password.length < 6 || password.length > 128) return json({ error: "Password must be 6–128 characters" }, 400, origin);
      await env.DB.prepare("UPDATE portal_users SET pass_hash = ?, disabled_at = NULL, needs_password = NULL WHERE id = ?").bind(await hashPassword(password), Number(um[1])).run();
      return json({ ok: true, password, password_source: "owner" }, 200, origin);
    }
    const { password, password_source } = pu.role === "customer" ? await customerPassword(env, pu.customer_id) : { password: generatePassword(), password_source: "random" };
    await env.DB.prepare("UPDATE portal_users SET pass_hash = ?, disabled_at = NULL, needs_password = NULL WHERE id = ?").bind(await hashPassword(password), Number(um[1])).run();
    return json({ ok: true, password, password_source }, 200, origin);
  }

  // ---------- owner: partner teams + per-customer sharing ----------
  if (path === "/portal/teams" && method === "GET") {
    if (!(await deps.requireAdmin(request, env))) return json({ error: "Unauthorized" }, 401, origin);
    const counts = {};
    try {
      const { results } = await env.DB.prepare("SELECT shared_team, COUNT(*) AS n FROM customers WHERE shared_team IS NOT NULL GROUP BY shared_team").all();
      for (const r of results || []) counts[r.shared_team] = Number(r.n);
    } catch (e) {}
    return json({ teams: Object.entries(SALES_TEAMS).map(([id, t]) => ({ id, label: t.label, internal: t.internal, shared: counts[id] || 0 })) }, 200, origin);
  }
  const shm = path.match(/^\/portal\/share\/(\d+)$/);
  if (shm) {
    if (!(await deps.requireAdmin(request, env))) return json({ error: "Unauthorized" }, 401, origin);
    const cid = Number(shm[1]);
    const c = await env.DB.prepare("SELECT id, shared_team, shared_at FROM customers WHERE id = ?").bind(cid).first();
    if (!c) return json({ error: "Not found" }, 404, origin);
    if (method === "GET") return json({ customer_id: cid, shared_team: c.shared_team || null, shared_at: c.shared_at || null, teams: Object.entries(SALES_TEAMS).map(([id, t]) => ({ id, label: t.label })) }, 200, origin);
    if (method === "POST") {
      const b = await body();
      const team = b.team == null || b.team === "" ? null : String(b.team);
      if (team && !SALES_TEAMS[team]) return json({ error: "Unknown team" }, 400, origin);
      await env.DB.prepare("UPDATE customers SET shared_team = ?, shared_at = ? WHERE id = ?").bind(team, team ? now() : null, cid).run();
      return json({ ok: true, customer_id: cid, shared_team: team }, 200, origin);
    }
  }

  /* Customer-facing tokenized quote (no login). Only the signed submission. */
  if (path === "/portal/quote-doc") {
    const out = await handlePartnerBilling(request, env, origin, path, method, { json, deps });
    if (out) return out;
  }

  // everything below needs a portal session (or admin for assign/builders)
  const sess = await deps.verifySession(env, "portal", deps.bearerToken(request));
  const isAdmin = !sess && await deps.requireAdmin(request, env);
  if (!sess && !isAdmin) return json({ error: "Unauthorized" }, 401, origin);
  const role = sess ? sess.role : "admin";

  if (path === "/portal/me" && method === "GET") return json({ role, name: sess ? sess.name : "Owner" }, 200, origin);

  // ---------- sales/admin: builders list + assign ----------
  if (path === "/portal/builders" && method === "GET" && (role === "sales" || isAdmin)) {
    const { results } = await env.DB.prepare("SELECT id, name, login FROM portal_users WHERE role='builder' AND disabled_at IS NULL ORDER BY name").all();
    return json({ builders: results || [] }, 200, origin);
  }
  const am = path.match(/^\/portal\/jobs\/(\d+)\/assign$/);
  if (am && (role === "sales" || isAdmin)) {
    const sid = Number(am[1]);
    if (method === "GET") {
      const a = await env.DB.prepare("SELECT j.builder_id, u.name FROM job_assignments j LEFT JOIN portal_users u ON u.id=j.builder_id WHERE submission_id=?").bind(sid).first();
      return json({ assignment: a || null }, 200, origin);
    }
    if (method === "POST") {
      const b = await body();
      const sub = await env.DB.prepare("SELECT status FROM submissions WHERE id = ?").bind(sid).first();
      if (!sub || sub.status !== "won") return json({ error: "Mark the order Won first" }, 409, origin);
      if (b.builder_id == null) { await env.DB.prepare("DELETE FROM job_assignments WHERE submission_id=?").bind(sid).run(); return json({ ok: true }, 200, origin); }
      const bu = await env.DB.prepare("SELECT id FROM portal_users WHERE id=? AND role='builder' AND disabled_at IS NULL").bind(Number(b.builder_id)).first();
      if (!bu) return json({ error: "Unknown builder" }, 400, origin);
      await env.DB.prepare("INSERT INTO job_assignments (submission_id, builder_id, assigned_at, assigned_by) VALUES (?,?,?,?) ON CONFLICT(submission_id) DO UPDATE SET builder_id=excluded.builder_id, assigned_at=excluded.assigned_at, assigned_by=excluded.assigned_by")
        .bind(sid, bu.id, now(), sess ? sess.name || "sales" : "owner").run();
      return json({ ok: true }, 200, origin);
    }
  }

  // ---------- sales/admin: build partner crew assignment (won orders only) ----------
  if (path === "/portal/crews" && method === "GET" && (role === "sales" || isAdmin)) {
    return json({ crews: await listCrews(env) }, 200, origin);
  }
  const cm = path.match(/^\/portal\/jobs\/(\d+)\/crew$/);
  if (cm && (role === "sales" || isAdmin)) {
    const sid = Number(cm[1]);
    if (method === "GET") {
      const a = await assignmentOf(env, sid);
      return json({ submission_id: sid, crew_id: a.crew_id, crew: a.crew, defaulted: a.defaulted }, 200, origin);
    }
    if (method === "POST") {
      const b = await body();
      const crewId = b.crew_id == null || b.crew_id === "" ? null : Number(b.crew_id);
      const out = await setJobCrew(env, sid, crewId, sess ? sess.name || "sales" : "owner");
      return json(out.error ? out : out, out.error ? (out.status || 400) : 200, origin);
    }
  }

  // ---------- partner sales team ----------
  /* Team is read from portal_users on every call (not the token), so
     disabling the login or changing its team takes effect at once. Leads
     are only customers with shared_team = that team. The schedule lists
     every won-order install, but non-shared jobs are redacted to a preview
     (no prices, payments, contact, or notes). */
  if (path.startsWith("/portal/partner/")) {
    if (role !== "partner") return json({ error: "Forbidden" }, 403, origin);
    const u = await env.DB.prepare("SELECT id, name, sales_team FROM portal_users WHERE id=? AND role='partner' AND disabled_at IS NULL").bind(sess.uid).first();
    const team = u && SALES_TEAMS[u.sales_team] ? u.sales_team : null;
    if (!team) return json({ error: "Forbidden" }, 403, origin);
    if (path === "/portal/partner/leads" && method === "GET") {
      const { results } = await env.DB.prepare(
        `SELECT c.id, c.name, c.email, c.phone, c.address, c.city, c.state, c.zip, c.created_at, c.shared_at,
                c.temp_override, c.follow_up_at,
                (SELECT s.id FROM submissions s WHERE s.customer_id = c.id ORDER BY s.created_at DESC, s.id DESC LIMIT 1) AS latest_submission_id,
                (SELECT s.details FROM submissions s WHERE s.customer_id = c.id ORDER BY s.created_at DESC, s.id DESC LIMIT 1) AS latest_details,
                (SELECT s.status FROM submissions s WHERE s.customer_id = c.id ORDER BY s.created_at DESC, s.id DESC LIMIT 1) AS latest_status,
                (SELECT s.created_at FROM submissions s WHERE s.customer_id = c.id ORDER BY s.created_at DESC, s.id DESC LIMIT 1) AS latest_submission_at,
                (SELECT COUNT(*) FROM submissions s WHERE s.customer_id = c.id AND s.status != 'superseded') AS submission_count,
                (SELECT n.text FROM notes n WHERE n.customer_id = c.id ORDER BY n.created_at DESC LIMIT 1) AS latest_note,
                (SELECT n.created_at FROM notes n WHERE n.customer_id = c.id ORDER BY n.created_at DESC LIMIT 1) AS latest_note_at,
                (SELECT cl.called_at FROM calls cl WHERE cl.customer_id = c.id ORDER BY cl.called_at DESC LIMIT 1) AS latest_call_at
         FROM customers c
         WHERE c.shared_team = ? AND c.shared_team IS NOT NULL
         ORDER BY c.shared_at DESC, c.id DESC`
      ).bind(team).all();
      const leads = (results || []).map((row) => partnerLeadListItem(row, deps));
      return json({ team: SALES_TEAMS[team].label, leads }, 200, origin);
    }
    /* SP-44: a partner upsells an order on a lead shared with their team.
       Same handler as the CRM's; it re-checks the team and records the
       partner as the commission earner. */
    const upM = path.match(/^\/portal\/partner\/submissions\/(\d+)\/addon$/);
    if (upM && method === "POST" && deps.addonQuote) {
      return deps.addonQuote(request, env, origin, Number(upM[1]), { role: "partner", uid: u.id, name: u.name || "Partner", team });
    }
    const leadM = path.match(/^\/portal\/partner\/leads\/(\d+)$/);
    if (leadM && method === "GET") {
      const cid = Number(leadM[1]);
      const c = await env.DB.prepare(
        "SELECT id, name, email, phone, address, city, state, zip, created_at, shared_at, shared_team, temp_override, follow_up_at FROM customers WHERE id = ? AND shared_team = ? AND shared_team IS NOT NULL"
      ).bind(cid, team).first();
      if (!c) return json({ error: "Not found" }, 404, origin);
      let subs = [];
      try {
        subs = (await env.DB.prepare(
          "SELECT id, status, created_at, details, chosen_at, lost_reason, lost_note, lost_competitor FROM submissions WHERE customer_id = ? ORDER BY created_at DESC, id DESC"
        ).bind(cid).all()).results || [];
      } catch (e) {
        subs = (await env.DB.prepare(
          "SELECT id, status, created_at, details FROM submissions WHERE customer_id = ? ORDER BY created_at DESC, id DESC"
        ).bind(cid).all()).results || [];
      }
      const submissions = (subs || []).map((s) => partnerLeadSubmission(s, deps));
      let notes = [], calls = [], installs = [];
      try {
        notes = (await env.DB.prepare(
          "SELECT id, text, created_at, edited_at, edited_by FROM notes WHERE customer_id = ? ORDER BY created_at DESC, id DESC"
        ).bind(cid).all()).results || [];
      } catch (e) {
        try {
          notes = (await env.DB.prepare(
            "SELECT id, text, created_at FROM notes WHERE customer_id = ? ORDER BY created_at DESC, id DESC"
          ).bind(cid).all()).results || [];
        } catch (e2) { notes = []; }
      }
      try {
        calls = (await env.DB.prepare(
          "SELECT id, direction, outcome, duration_min, notes, called_at FROM calls WHERE customer_id = ? ORDER BY called_at DESC, id DESC"
        ).bind(cid).all()).results || [];
      } catch (e) { calls = []; }
      try {
        installs = (await env.DB.prepare(
          `SELECT i.id, i.submission_id, i.item, i.install_date, i.days, i.note, i.done_at, i.created_at
           FROM installs i JOIN submissions s ON i.submission_id = s.id
           WHERE s.customer_id = ? ORDER BY i.install_date DESC, i.id DESC`
        ).bind(cid).all()).results || [];
      } catch (e) { installs = []; }
      const customer = {
        id: c.id, name: c.name || "", email: c.email || null, phone: c.phone || null,
        address: c.address || null, city: c.city || null, state: c.state || null, zip: c.zip || null,
        created_at: c.created_at || null, shared_at: c.shared_at || null,
        temp_override: c.temp_override || null, follow_up_at: c.follow_up_at || null
      };
      return json({ team: SALES_TEAMS[team].label, customer, submissions, notes, calls, installs }, 200, origin);
    }
    /* SP-61: consultation schedule for a partner — only consults for customers
       shared with this partner's team. Other teams' and unshared (admin-only)
       customers' bookings are never returned. Read-only. */
    if (path === "/portal/partner/consultations" && method === "GET") {
      const out = await listAllConsults(env, { team });
      return json(Object.assign({ team: SALES_TEAMS[team].label }, out), 200, origin);
    }
    if (path === "/portal/partner/schedule" && method === "GET") {
      /* Same won-order filter as /admin/schedule: an install row can outlive
         a lost or replaced quote, and those must not appear here either. */
      const url = new URL(request.url);
      const day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : null);
      const from = day(url.searchParams.get("from"));
      const to = day(url.searchParams.get("to"));
      const where = ["s.status = 'won'"];
      const args = [];
      if (from) { where.push("i.install_date >= ?"); args.push(from); }
      if (to) { where.push("i.install_date <= ?"); args.push(to); }
      const sql =
        `SELECT i.id, i.submission_id, i.item, i.install_date, i.days, i.note, i.created_at, i.done_at,
                c.id AS customer_id, c.name AS customer_name, c.email AS customer_email,
                c.phone AS customer_phone, c.address, c.city, c.state, c.zip, c.shared_team,
                s.details
         FROM installs i
         JOIN submissions s ON i.submission_id = s.id
         JOIN customers c ON s.customer_id = c.id` +
        " WHERE " + where.join(" AND ") +
        " ORDER BY i.install_date ASC, i.id ASC";
      const { results } = await env.DB.prepare(sql).bind(...args).all();
      const installs = (results || []).map((r) => partnerScheduleItem(r, team, deps));
      return json({ team: SALES_TEAMS[team].label, installs }, 200, origin);
    }

    /* Sales-side writes: same tools as /admin/customers/:id/(followup|notes|calls)
       and status, but only for a lead still shared with this team. Unshared
       ids return 403 and change nothing — the UI stays silent. */
    const writeM = path.match(/^\/portal\/partner\/leads\/(\d+)\/(followup|notes|calls|status)$/);
    if (writeM) {
      if (method !== "POST") return json({ error: "Method not allowed" }, 405, origin);
      const cid = Number(writeM[1]);
      const action = writeM[2];
      const owned = await env.DB.prepare(
        "SELECT id FROM customers WHERE id = ? AND shared_team = ? AND shared_team IS NOT NULL"
      ).bind(cid, team).first();
      if (!owned) return json({ error: "Forbidden" }, 403, origin);
      const b = await body();

      if (action === "followup") {
        const LEAD_TEMPS = ["hot", "warm", "cold", "dormant"];
        let temperature = null;
        if (b.temperature !== null && b.temperature !== undefined && b.temperature !== "") {
          const tmp = String(b.temperature).toLowerCase().trim();
          if (LEAD_TEMPS.indexOf(tmp) === -1) return json({ error: "Invalid temperature" }, 400, origin);
          temperature = tmp;
        }
        let followUpAt = null;
        if (b.follow_up_at) {
          const d = String(b.follow_up_at).trim().slice(0, 10);
          if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return json({ error: "Invalid date" }, 400, origin);
          followUpAt = d;
        }
        await env.DB.prepare("UPDATE customers SET temp_override = ?, follow_up_at = ?, updated_at = ? WHERE id = ? AND shared_team = ?")
          .bind(temperature, followUpAt, now(), cid, team).run();
        return json({ ok: true, temperature, follow_up_at: followUpAt }, 200, origin);
      }

      if (action === "notes") {
        const text = String(b.text || "").trim().slice(0, 2000);
        if (!text) return json({ error: "text required" }, 400, origin);
        const created = now();
        const res = await env.DB.prepare("INSERT INTO notes (customer_id, text, created_at) VALUES (?,?,?)")
          .bind(cid, text, created).run();
        return json({ ok: true, id: res.meta.last_row_id, created_at: created }, 200, origin);
      }

      if (action === "calls") {
        try {
          await env.DB.prepare(
            `CREATE TABLE IF NOT EXISTS calls (
              id INTEGER PRIMARY KEY AUTOINCREMENT,
              customer_id INTEGER NOT NULL,
              direction TEXT NOT NULL,
              outcome TEXT NOT NULL,
              duration_min REAL,
              notes TEXT,
              called_at TEXT NOT NULL,
              created_at TEXT NOT NULL
            )`
          ).run();
        } catch (e) {}
        const DIRECTIONS = ["outbound", "inbound"];
        const OUTCOMES = ["connected", "voicemail", "no-answer", "callback", "wrong-number"];
        const direction = String(b.direction || "").toLowerCase().trim();
        const outcome = String(b.outcome || "").toLowerCase().trim();
        if (DIRECTIONS.indexOf(direction) === -1) return json({ error: "valid direction required" }, 400, origin);
        if (OUTCOMES.indexOf(outcome) === -1) return json({ error: "valid outcome required" }, 400, origin);
        const durationRaw = Number(b.duration_min);
        const duration = Number.isFinite(durationRaw) && durationRaw > 0 ? Math.min(durationRaw, 600) : null;
        const notes = String(b.notes || "").trim().slice(0, 2000) || null;
        const calledAt = b.called_at ? String(b.called_at).slice(0, 40) : now();
        const created = now();
        const res = await env.DB.prepare(
          "INSERT INTO calls (customer_id, direction, outcome, duration_min, notes, called_at, created_at) VALUES (?,?,?,?,?,?,?)"
        ).bind(cid, direction, outcome, duration, notes, calledAt, created).run();
        return json({ ok: true, id: res.meta.last_row_id }, 200, origin);
      }

      if (action === "status") {
        const PARTNER_STATUSES = ["new", "contacted", "quoted", "scheduled", "dormant", "won", "lost"];
        const status = String(b.status || "").toLowerCase().trim();
        if (PARTNER_STATUSES.indexOf(status) === -1) return json({ error: "Invalid status" }, 400, origin);
        let sid = Number(b.submission_id || b.id);
        if (!sid) {
          const latest = await env.DB.prepare(
            "SELECT id FROM submissions WHERE customer_id = ? ORDER BY created_at DESC, id DESC LIMIT 1"
          ).bind(cid).first();
          sid = latest && latest.id;
        }
        if (!sid) return json({ error: "No submission to update" }, 400, origin);
        const sub = await env.DB.prepare("SELECT id, customer_id FROM submissions WHERE id = ?").bind(sid).first();
        if (!sub || Number(sub.customer_id) !== cid) return json({ error: "Forbidden" }, 403, origin);
        const LOST_REASONS = ["money", "competitor", "timing", "scope", "other"];
        let lostReason = null, lostNote = null, lostCompetitor = null;
        if (status === "lost") {
          const raw = b.lost_reason != null && b.lost_reason !== "" ? String(b.lost_reason).toLowerCase().trim() : null;
          if (raw && LOST_REASONS.indexOf(raw) === -1) return json({ error: "Invalid lost_reason" }, 400, origin);
          lostReason = raw;
          const clip = (v, n) => (v == null || String(v).trim() === "" ? null : String(v).trim().slice(0, n));
          lostNote = clip(b.lost_note, 1000);
          lostCompetitor = clip(b.lost_competitor, 120);
        }
        const stamped = now();
        await env.DB.prepare("UPDATE submissions SET status = ? WHERE id = ? AND customer_id = ?")
          .bind(status, sid, cid).run();
        try {
          if (status === "won") {
            await env.DB.prepare("UPDATE submissions SET won_at = COALESCE(won_at, ?) WHERE id = ?").bind(stamped, sid).run();
          } else {
            await env.DB.prepare("UPDATE submissions SET won_at = NULL WHERE id = ?").bind(sid).run();
          }
        } catch (e) {}
        try {
          if (status === "lost") {
            await env.DB.prepare(
              "UPDATE submissions SET lost_at = COALESCE(lost_at, ?), lost_reason = COALESCE(?, lost_reason), lost_note = COALESCE(?, lost_note), lost_competitor = COALESCE(?, lost_competitor) WHERE id = ?"
            ).bind(stamped, lostReason, lostNote, lostCompetitor, sid).run();
          } else {
            await env.DB.prepare("UPDATE submissions SET lost_at = NULL WHERE id = ?").bind(sid).run();
          }
        } catch (e) {}
        return json({ ok: true, status, submission_id: sid }, 200, origin);
      }
    }

    const billed = await handlePartnerBilling(request, env, origin, path, method, {
      team, sess, json, deps
    });
    if (billed) return billed;
    const crm = await handlePartnerCrm(request, env, origin, path, method, {
      team, sess, json, deps
    });
    if (crm) return crm;

    return json({ error: "Not found" }, 404, origin);
  }

  // ---------- builder / build partner ----------
  if (path.startsWith("/portal/builder/")) {
    if (!isBuilderLikeRole(role)) return json({ error: "Forbidden" }, 403, origin);
    const uid = sess.uid;
    const pu = await env.DB.prepare("SELECT id, role, crew_id FROM portal_users WHERE id=? AND disabled_at IS NULL").bind(uid).first();
    const partnerCrew = role === "build_partner" || (pu && pu.role === "build_partner");
    const crewId = pu && pu.crew_id != null ? Number(pu.crew_id) : null;
    const jobMineSql = partnerCrew
      ? "SELECT 1 AS ok FROM job_crew_assignments a JOIN submissions s ON s.id=a.submission_id WHERE a.submission_id=? AND a.crew_id=? AND s.status='won'"
      : "SELECT 1 AS ok FROM job_assignments j JOIN submissions s ON s.id=j.submission_id WHERE j.submission_id=? AND j.builder_id=? AND s.status='won'";
    const jobMineArg = partnerCrew ? crewId : uid;
    async function isMine(sid) {
      if (partnerCrew && !crewId) return null;
      return env.DB.prepare(jobMineSql).bind(sid, jobMineArg).first();
    }
    if (path === "/portal/builder/jobs" && method === "GET") {
      let results;
      if (partnerCrew) {
        if (!crewId) return json({ jobs: [], crew: "Build partner" }, 200, origin);
        results = (await env.DB.prepare(
          `SELECT s.id, s.details, c.name AS customer_name, c.address, c.city, c.phone, c.email
           FROM job_crew_assignments a JOIN submissions s ON s.id=a.submission_id JOIN customers c ON c.id=s.customer_id
           WHERE a.crew_id=? AND s.status='won' ORDER BY s.id DESC`).bind(crewId).all()).results;
      } else {
        results = (await env.DB.prepare(
          `SELECT s.id, s.details, c.name AS customer_name, c.address, c.city, c.phone
           FROM job_assignments j JOIN submissions s ON s.id=j.submission_id JOIN customers c ON c.id=s.customer_id
           WHERE j.builder_id=? AND s.status='won' ORDER BY s.id DESC`).bind(uid).all()).results;
      }
      const jobs = [];
      for (const r of results || []) {
        let d = {}; try { d = JSON.parse(r.details) || {}; } catch (e) {}
        let inst = (await env.DB.prepare("SELECT id, item, install_date, days, note, done_at FROM installs WHERE submission_id=? ORDER BY install_date").bind(r.id).all()).results || [];
        if (partnerCrew) inst = partnerSiteInstalls(inst);
        const open = await env.DB.prepare("SELECT id, clock_in FROM time_entries WHERE submission_id=? AND builder_id=? AND clock_out IS NULL").bind(r.id, uid).first();
        const notes = (await env.DB.prepare("SELECT id, author, role, text, created_at FROM job_notes WHERE submission_id=? ORDER BY id DESC LIMIT 20").bind(r.id).all()).results || [];
        const exps = partnerCrew ? [] : ((await env.DB.prepare("SELECT id, amount, note, created_at, photo IS NOT NULL AS has_photo FROM job_expenses WHERE submission_id=? AND builder_id=? ORDER BY id DESC").bind(r.id, uid).all()).results || []);
        /* Build info only: NO price, redline cost, payments or pipeline. */
        jobs.push({ id: r.id, customer: r.customer_name, address: [r.address, r.city].filter(Boolean).join(", "), phone: r.phone,
          email: partnerCrew ? (r.email || null) : undefined,
          summary: deps.configSummary ? deps.configSummary(d.config) : "", spec: deps.buildSpecLines ? deps.buildSpecLines(d.config) : [],
          design_url: deps.designLinkFor ? deps.designLinkFor(d) : null, installs: inst, clocked_in: open || null, notes, expenses: exps,
          /* Quote Customer Notes (details.notes) and consult questions — no prices. */
          customer_notes: typeof d.notes === "string" ? d.notes : "",
          consult_question: (d.consult && d.question) ? String(d.question) : "",
          on_site_only: !!partnerCrew });
      }
      return json({ jobs, on_site_only: !!partnerCrew }, 200, origin);
    }
    /* The quote / shop order the CRM opens (quote.html), for an assigned won job only.
       Money is stripped here — this used to return the full admin submission. */
    const qm = path.match(/^\/portal\/builder\/jobs\/(\d+)\/quote$/);
    if (qm && method === "GET") {
      const sid = Number(qm[1]);
      const mine = await isMine(sid);
      if (!mine) return json({ error: "Not your job" }, 403, origin);
      if (!deps.getSubmission) return json({ error: "Not available" }, 501, origin);
      const raw = await deps.getSubmission(request, env, origin, sid);
      if (!raw || !raw.ok) return raw;
      const data = await raw.json();
      return json(shopOrderWithoutPrices(data), 200, origin);
    }
    const jm = path.match(/^\/portal\/builder\/jobs\/(\d+)\/(clock|expenses|notes|dates|undelay)$/);
    if (jm && method === "POST") {
      const sid = Number(jm[1]);
      const mine = await isMine(sid);
      if (!mine) return json({ error: "Not your job" }, 403, origin);
      if (partnerCrew && jm[2] === "expenses") return json({ error: "Forbidden" }, 403, origin);
      const b = await body();
      if (jm[2] === "clock") {
        const open = await env.DB.prepare("SELECT id FROM time_entries WHERE builder_id=? AND clock_out IS NULL").bind(uid).first();
        if (open) { await env.DB.prepare("UPDATE time_entries SET clock_out=? WHERE id=?").bind(now(), open.id).run(); return json({ ok: true, clocked: "out" }, 200, origin); }
        await env.DB.prepare("INSERT INTO time_entries (submission_id, builder_id, clock_in) VALUES (?,?,?)").bind(sid, uid, now()).run();
        return json({ ok: true, clocked: "in" }, 200, origin);
      }
      if (jm[2] === "expenses") {
        const photo = typeof b.photo === "string" && /^data:image\/(jpeg|png|webp|heic);base64,/.test(b.photo) && b.photo.length < 1500000 ? b.photo : null;
        if (!photo && !(Number(b.amount) > 0)) return json({ error: "Photo or amount required" }, 400, origin);
        await env.DB.prepare("INSERT INTO job_expenses (submission_id, builder_id, amount, note, photo, created_at) VALUES (?,?,?,?,?,?)")
          .bind(sid, uid, Number(b.amount) || null, String(b.note || "").slice(0, 500), photo, now()).run();
        return json({ ok: true }, 200, origin);
      }
      if (jm[2] === "notes") {
        const t = String(b.text || "").trim().slice(0, 2000);
        if (!t) return json({ error: "Empty note" }, 400, origin);
        await env.DB.prepare("INSERT INTO job_notes (submission_id, author, role, text, created_at) VALUES (?,?,?,?,?)").bind(sid, sess.name || "builder", "builder", t, now()).run();
        return json({ ok: true }, 200, origin);
      }
      if (jm[2] === "undelay") {
        const out = await clearDelay(env, sid, Number(b.note_id), sess.name || "builder", "builder");
        return json(out.error ? out : { ok: true }, out.error ? 400 : 200, origin);
      }
      if (jm[2] === "dates") {
        if (partnerCrew) {
          const inst = await env.DB.prepare("SELECT item FROM installs WHERE id=? AND submission_id=?").bind(Number(b.install_id), sid).first();
          if (!inst || !isSiteItem(inst.item)) return json({ error: "Shop and materials dates stay with ShedPro" }, 403, origin);
        }
        const out = await editInstall(env, { sid, installId: Number(b.install_id), date: b.date, days: b.days, reason: b.reason, delay: b.delay, author: sess.name || "builder", role: partnerCrew ? "build_partner" : "builder" });
        return json(out.error ? out : { ok: true, ...out }, out.error ? 400 : 200, origin);
      }
    }
    return json({ error: "Not found" }, 404, origin);
  }

  // ---------- customer ----------
  if (path === "/portal/customer/order" && method === "GET") {
    if (role !== "customer") return json({ error: "Forbidden" }, 403, origin);
    const u = await env.DB.prepare("SELECT * FROM portal_users WHERE id=? AND disabled_at IS NULL").bind(sess.uid).first();
    const sub = u && await customerSub(env, u, deps);
    if (!sub) return json({ error: "Your portal opens once your deposit is in." }, 403, origin);
    const data = await deps.trackPayload(env, sub.id);
    const sched = await customerSchedule(env, sub.id);
    let my_notes = [];
    try { my_notes = (await env.DB.prepare("SELECT id, text, created_at FROM job_notes WHERE submission_id=? AND role='customer' ORDER BY id DESC LIMIT 20").bind(sub.id).all()).results || []; } catch (e) {}
    my_notes = my_notes.map((n) => ({ id: n.id, text: String(n.text || "").replace(/^Customer note \u2014 /, ""), at: n.created_at }));
    const PH = { materials: "Material Day", shop: "Shop Day", install: "Install Day" };
    if (Array.isArray(data.phases)) data.phases = data.phases.filter((p) => PH[p.key]).map((p) => ({ ...p, label: PH[p.key] }));
    return json({ ...data, ...sched, warranties: WARRANTIES, warranty_note: WARRANTY_NOTE, my_notes }, 200, origin);
  }
  /* Customer leaves a note for the team. Lands in job_notes (role=customer), the
     same per-order notes the builder portal and owner already read. */
  if (path === "/portal/customer/note" && method === "POST") {
    if (role !== "customer") return json({ error: "Forbidden" }, 403, origin);
    const u = await env.DB.prepare("SELECT * FROM portal_users WHERE id=? AND disabled_at IS NULL").bind(sess.uid).first();
    const sub = u && await customerSub(env, u, deps);
    if (!sub) return json({ error: "Your portal opens once your deposit is in." }, 403, origin);
    let b = {}; try { b = await request.json(); } catch (e) {}
    const t = String(b.text || "").trim().slice(0, 2000);
    if (!t) return json({ error: "Write a note first." }, 400, origin);
    const c = await env.DB.prepare("SELECT COUNT(*) AS n FROM job_notes WHERE submission_id=? AND role='customer' AND created_at > ?").bind(sub.id, new Date(Date.now() - 864e5).toISOString()).first();
    if (c && Number(c.n) >= 20) return json({ error: "That's a lot of notes today \u2014 please call us instead." }, 429, origin);
    const at = now();
    await env.DB.prepare("INSERT INTO job_notes (submission_id, author, role, text, created_at) VALUES (?,?,?,?,?)").bind(sub.id, (u.name || sess.name || "customer"), "customer", "Customer note \u2014 " + t, at).run();
    return json({ ok: true, note: { text: t, at } }, 200, origin);
  }

  return json({ error: "Not found" }, 404, origin);
}

/* The customer's newest won order that has a deposit, or null. */
/* AUTO CUSTOMER LOGIN — once a customer has a Won order with a deposit on it,
   make their portal login (email = username, linked to customer_id) so the
   owner does not have to. Idempotent: an existing login for this customer or
   this email is left alone. The password is random and never revealed here;
   the account is flagged needs_password and Team logins shows "Reset to get
   password" — Reset is the one place a password is shown, once.
   Returns { created, id, reason }. Never throws. */
export async function autoCustomerLogin(env, customerId, deps, opts = {}) {
  try {
    customerId = Number(customerId);
    if (!customerId || !env.DB) return { created: false, reason: "no customer" };
    await ensurePortalTables(env);
    const c = await env.DB.prepare("SELECT id, name, email FROM customers WHERE id = ?").bind(customerId).first();
    if (!c) return { created: false, reason: "no such customer" };
    const login = String(c.email || "").trim().toLowerCase();
    if (!/^[a-z0-9._@+-]{3,80}$/.test(login) || login.indexOf("@") < 1) return { created: false, reason: "no usable email" };
    const have = await env.DB.prepare("SELECT id, role, customer_id FROM portal_users WHERE customer_id = ? OR login = ?").bind(customerId, login).first();
    if (have) return { created: false, id: have.id, reason: have.customer_id === customerId ? "exists" : "login taken" };
    if (!opts.force && !(await customerSub(env, { customer_id: customerId }, deps))) return { created: false, reason: "no won order with a deposit" };
    const now = new Date().toISOString();
    try {
      const r = await env.DB.prepare("INSERT INTO portal_users (role, login, name, pass_hash, customer_id, created_at, needs_password, auto_created_at) VALUES ('customer',?,?,?,?,?,1,?)")
        .bind(login, String(c.name || "").slice(0, 80), await hashPassword((await customerPassword(env, customerId)).password), customerId, now, now).run();
      return { created: true, id: r.meta && r.meta.last_row_id, login };
    } catch (e) { return { created: false, reason: "exists" }; }
  } catch (e) { return { created: false, reason: "error: " + (e && e.message) }; }
}
/* Safety net for missed events (hourly cron + Team logins button): every
   customer with a Won order and no portal login yet. */
export async function autoCustomerLoginSweep(env, deps) {
  await ensurePortalTables(env);
  const { results } = await env.DB.prepare(
    "SELECT DISTINCT s.customer_id AS cid FROM submissions s WHERE s.status='won' AND s.customer_id IS NOT NULL AND s.customer_id NOT IN (SELECT customer_id FROM portal_users WHERE customer_id IS NOT NULL)"
  ).all();
  const created = [];
  for (const r of results || []) {
    const out = await autoCustomerLogin(env, r.cid, deps);
    if (out.created) created.push({ customer_id: r.cid, login: out.login });
  }
  return { checked: (results || []).length, created };
}

async function customerSub(env, u, deps) {
  const { results } = await env.DB.prepare("SELECT id, customer_id FROM submissions WHERE customer_id=? AND status='won' ORDER BY id DESC").bind(u.customer_id).all();
  for (const s of results || []) if (await deps.orderHasDeposit(env, s)) return s;
  return null;
}

/* Customer-facing warranty copy, verbatim from ShedPro's master warranty text
   (scratch/warranty/ShedPro-Warranty-Master.md, same as shedpro-utah.com). The
   concrete section is internal-only there, so it is not listed here. */
export const WARRANTIES = [
  { item: "Workmanship / Structure", term: "3-Year Workmanship Warranty", detail: "If anything we built fails due to our workmanship \u2014 framing, doors, trim, installation \u2014 we come back and fix it. No questions asked." },
  { item: "Siding", term: "50-Year LP SmartSide Warranty", detail: "LP SmartSide engineered wood siding is backed by a 50-year manufacturer warranty against defects. It's why we choose it on every build." },
  { item: "Paint", term: "Sherwin-Williams Paint Warranty", detail: "Sherwin-Williams exterior paint is rated for long-term durability against UV, moisture, and temperature extremes. Their warranty backs the finish." },
  { item: "Roofing", term: "30-Year Asphalt Shingle Warranty", detail: "Our asphalt shingles are backed by a 30-year manufacturer warranty \u2014 so your roof stays protected long after the build is done." }
];
export const WARRANTY_NOTE = "Warranty covers defects in materials and workmanship under normal use. It does not cover damage from extreme weather events, accidents, neglect, or unauthorized modifications. Full warranty terms are provided at time of purchase.";

/* A delay logged by the builder portal's "dates" action with no new date. */
export function isDelayNote(text) { return /^[\w ]+: delay( — |$)/.test(String(text || "")); }

/* DELAY NOTES NEVER CARRY DATES (Nov 2026, Dillon #81): a delay reason typed
   as "Rain pushed us 1 day. Shop day Mon Nov 10, install Tue Nov 11." went
   stale the moment the stage rows moved again, so the customer saw one set of
   dates in the delay box and another on the timeline. The reason now keeps
   only the "why"; any sentence naming a calendar date is stripped on save, on
   every later date edit, and again at render time (legacy rows). The customer
   portal shows the live stage dates right under the delay instead. */
const MON = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?";
const DATE_RE = new RegExp("\\b(?:" + MON + "\\s*\\d{1,2}(?:st|nd|rd|th)?\\b|\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?" + MON + "|\\d{4}-\\d{2}-\\d{2}|\\d{1,2}/\\d{1,2}(?:/\\d{2,4})?)", "i");
export function stripDelayDates(reason) {
  const parts = String(reason || "").split(/(?<=[.!?;\n])\s+|\s+[\u2014\u2013]\s+|\n+/);
  return parts.filter((p) => p.trim() && !DATE_RE.test(p)).join(" ").replace(/\s+/g, " ").trim();
}
/* Rewrite every open delay note on the job so its text is date-free. Called
   on each schedule edit (CRM, advisor, builder) — idempotent. */
export async function syncDelayNotes(env, sid) {
  let fixed = 0;
  try {
    const rows = (await env.DB.prepare("SELECT id, text FROM job_notes WHERE submission_id=?").bind(sid).all()).results || [];
    for (const n of rows) {
      if (!isDelayNote(n.text)) continue;
      const m = String(n.text).match(/^([\w ]+): delay(?: \u2014 (.*))?$/s);
      if (!m) continue;
      const r = stripDelayDates(m[2] || "");
      const next = `${m[1]}: delay${r ? " \u2014 " + r : ""}`;
      if (next !== n.text) { await env.DB.prepare("UPDATE job_notes SET text=? WHERE id=?").bind(next, n.id).run(); fixed++; }
    }
  } catch (e) {}
  return fixed;
}

/* CUSTOMER SCHEDULE — the shop/build days we are aiming for, any delays and
   customer-safe notes, for the customer portal timeline. Built from the same
   installs rows the builder calendar uses. Never returns install.note (crew
   notes), expenses, costs, or general builder/admin notes: only schedule
   lines (delays / moves / cleared) and the order notes the customer gave us. */
/* Customer-facing timeline is exactly three stages (Nov 2026): Material Day,
   Shop Day, Install Day. Site prep / concrete / gravel rows stay internal and
   are not shown to the customer. */
const CUST_STAGE = { materials: "Material Day", shop: "Shop Day", shed: "Install Day", install: "Install Day", build: "Install Day" };
export function stageKind(item) {
  const k = String(item || "").toLowerCase();
  if (k === "shop") return "shop";
  if (k === "materials") return "materials";
  if (k === "prep" || k === "pour" || k === "concrete" || k === "gravel") return "site";
  return "build";
}
function addDaysISO(d, n) {
  const t = Date.parse(String(d).slice(0, 10) + "T00:00:00Z");
  if (!isFinite(t)) return null;
  return new Date(t + Math.max(0, n - 1) * 86400000).toISOString().slice(0, 10);
}
export function scheduleNoteKind(text) {
  const t = String(text || "");
  if (isDelayNote(t)) return "delay";
  if (/^Delay cleared: /.test(t)) return "cleared";
  if (/^[\w ]+: moved \S+ \u2192 \S+/.test(t)) return "moved";
  return null;
}
function prettyItem(t) {
  return String(t || "").replace(/^([\w ]+?):/, (m, k) => (CUST_STAGE[k.trim().toLowerCase()] || "Schedule") + ":");
}
export async function customerSchedule(env, sid) {
  let inst = [], notes = [], details = {};
  try { inst = (await env.DB.prepare("SELECT id, item, install_date, days, done_at FROM installs WHERE submission_id=? ORDER BY install_date, id").bind(sid).all()).results || []; } catch (e) {}
  try { notes = (await env.DB.prepare("SELECT id, text, created_at FROM job_notes WHERE submission_id=? ORDER BY id DESC LIMIT 60").bind(sid).all()).results || []; } catch (e) {}
  try { const r = await env.DB.prepare("SELECT details FROM submissions WHERE id=?").bind(sid).first(); details = JSON.parse(r && r.details) || {}; } catch (e) {}
  const days = inst.filter((r) => r.install_date && stageKind(r.item) !== "site").map((r) => {
    const n = Math.max(1, Number(r.days) || 1);
    return { item: String(r.item || ""), label: CUST_STAGE[String(r.item || "").toLowerCase()] || "Install Day",
      kind: stageKind(r.item), start: String(r.install_date).slice(0, 10), end: addDaysISO(r.install_date, n), days: n, done: !!r.done_at };
  });
  const delays = [], updates = [];
  const cleared = new Set();
  for (const n of notes) {
    const k = scheduleNoteKind(n.text);
    if (k === "cleared") { cleared.add(String(n.text).replace(/^Delay cleared: /, "")); updates.push({ kind: "cleared", text: prettyItem(String(n.text).replace(/^Delay cleared: /, "")) + " (resolved)", at: n.created_at }); }
  }
  for (const n of notes) {
    const k = scheduleNoteKind(n.text);
    if (k === "delay") {
      const m = String(n.text).match(/^([\w ]+): delay(?: \u2014 (.*))?$/s);
      const item = m ? m[1] : "";
      delays.push({ stage: CUST_STAGE[item.trim().toLowerCase()] || "", reason: stripDelayDates((m && m[2]) || ""), at: n.created_at, active: true });
    } else if (k === "moved") {
      // Newest first (ORDER BY id DESC): only the most recent date change shows.
      if (updates.some((u) => u.kind === "moved")) continue;
      updates.push({ kind: "moved", text: prettyItem(n.text), at: n.created_at });
    }
  }
  const cust = [];
  if (typeof details.notes === "string" && details.notes.trim()) cust.push({ kind: "order", title: "Notes on your order", text: details.notes.trim().slice(0, 2000), at: details.notesEditedAt || null });
  for (const u of updates) cust.push({ kind: "schedule", title: u.kind === "moved" ? "Schedule update" : "Delay resolved", text: u.text, at: u.at });
  const first = (k) => days.filter((d) => d.kind === k).sort((a, b) => a.start < b.start ? -1 : 1);
  const shop = first("shop"), build = first("build");
  // Live dates the portal renders under each delay (never from the note text).
  const current = days.filter((d) => !d.done && d.kind !== "materials").map((d) => ({ label: d.label, kind: d.kind, start: d.start, end: d.end, days: d.days }));
  for (const d of delays) d.current = current;
  return {
    schedule: days,
    shop_dates: shop.map((d) => ({ start: d.start, end: d.end, days: d.days, done: d.done, label: d.label })),
    build_dates: build.map((d) => ({ start: d.start, end: d.end, days: d.days, done: d.done, label: d.label })),
    delays, notes: cust
  };
}

/* ONE SCHEDULE EDIT, SHARED BY THE CRM (owner + advisors) AND THE BUILDER
   PORTAL. Moves a stage's date and/or days on the installs row — the same row
   the customer portal reads — and writes the matching job note so the move or
   delay shows up for the customer and the team. No date + delay => a delay. */
export async function editInstall(env, o) {
  const inst = await env.DB.prepare("SELECT id, submission_id, item, install_date, days FROM installs WHERE id=?" + (o.sid ? " AND submission_id=?" : ""))
    .bind(...(o.sid ? [o.installId, o.sid] : [o.installId])).first();
  if (!inst) return { error: "Unknown schedule stage" };
  const date = o.date ? String(o.date).slice(0, 10) : null;
  if (date && !/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: "Bad date" };
  let days = o.days === "" || o.days == null ? null : Number(o.days);
  if (days != null && !(days > 0 && days <= 30)) return { error: "Days must be 1–30" };
  const moved = date && date !== String(inst.install_date || "").slice(0, 10);
  const reDays = days != null && Number(inst.days) !== days;
  if (!moved && !reDays && !o.delay) return { error: "Nothing changed" };
  if (moved || reDays) await env.DB.prepare("UPDATE installs SET install_date=?, days=? WHERE id=?")
    .bind(moved ? date : inst.install_date, reDays ? days : inst.days, inst.id).run();
  const why = o.reason ? " \u2014 " + String(o.reason).trim().slice(0, 300) : "";
  const msgs = [];
  if (moved) msgs.push(`${inst.item}: moved ${inst.install_date} \u2192 ${date}${why}`);
  if (o.delay && !moved) { const r = stripDelayDates(String(o.reason || "").slice(0, 300)); msgs.push(`${inst.item}: delay${r ? " \u2014 " + r : ""}`); }
  /* ONE DATE-CHANGE NOTE PER JOB (Nov 2026): editing dates several times
     used to stack a "moved" note per tweak on the customer's Notes & updates.
     A new move replaces every older moved note on the job, so only the most
     recent date change remains. Delay notes are untouched. */
  if (moved) {
    try {
      const old = (await env.DB.prepare("SELECT id, text FROM job_notes WHERE submission_id=?").bind(inst.submission_id).all()).results || [];
      for (const n of old) if (scheduleNoteKind(n.text) === "moved") await env.DB.prepare("DELETE FROM job_notes WHERE id=?").bind(n.id).run();
    } catch (e) {}
  }
  for (const m of msgs) await env.DB.prepare("INSERT INTO job_notes (submission_id, author, role, text, created_at) VALUES (?,?,?,?,?)")
    .bind(inst.submission_id, o.author || "team", o.role || "admin", m, new Date().toISOString()).run();
  const delaysSynced = await syncDelayNotes(env, inst.submission_id);
  return { ok: true, submission_id: inst.submission_id, notes: msgs, delays_synced: delaysSynced };
}
export async function clearDelay(env, sid, noteId, author, role) {
  const n = await env.DB.prepare("SELECT id, text FROM job_notes WHERE id=? AND submission_id=?").bind(noteId, sid).first();
  if (!n || !isDelayNote(n.text)) return { error: "Not a delay on this job" };
  await env.DB.prepare("DELETE FROM job_notes WHERE id=?").bind(n.id).run();
  await env.DB.prepare("INSERT INTO job_notes (submission_id, author, role, text, created_at) VALUES (?,?,?,?,?)").bind(sid, author || "team", role || "admin", "Delay cleared: " + String(n.text).slice(0, 300), new Date().toISOString()).run();
  return { ok: true };
}
/* Open (un-cleared) delay notes with ids, for the team's editors. */
export async function openDelays(env, sid) {
  const { results } = await env.DB.prepare("SELECT id, author, text, created_at FROM job_notes WHERE submission_id=? ORDER BY id").bind(sid).all();
  return (results || []).filter((n) => isDelayNote(n.text));
}
