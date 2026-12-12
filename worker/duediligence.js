/* DUE DILIGENCE: what a lead's city will ask for before a shed goes up.
 *
 * GET  /admin/submissions/:id/due-diligence        rules + flags for one lead
 * POST /admin/submissions/:id/due-diligence/notes  { note, field?, promote? }
 *
 * Rules come from the dd_jurisdictions table when it exists (migration 0014),
 * else from the sourced seed in duediligence-data.js, so this works before
 * and after the migration. The flags are computed from the quote's own size
 * (config.w x config.l) and roof, never from a guess.
 */
import { DD_JURISDICTIONS, DD_ZIPS, UTAH_DEFAULTS, UNVERIFIED, DD_VERIFIED } from "./duediligence-data.js";

/* ShedPro's own rule (Nando, 12 Dec 2026): over 200 sq ft gets engineer-
   stamped structural plans, and the engineer is baked into the price. */
export const ENGINEER_SQFT = 200;

function norm(s) { return String(s == null ? "" : s).toUpperCase().replace(/[^A-Z0-9 ]/g, " ").replace(/\s+/g, " ").trim(); }

/* City first (aliases included), then ZIP. A ZIP hit is a guess because ZIPs
   cross city lines: mailing city is not always the city that issues permits. */
export function matchJurisdiction(addr, list) {
  list = list || DD_JURISDICTIONS;
  addr = addr || {};
  const st = norm(addr.state || "UT");
  const city = norm(addr.city);
  if (city) {
    const hit = list.find(j => norm(j.state) === st && (norm(j.city) === city || (j.aliases || []).some(a => norm(a) === city)));
    if (hit) return { jurisdiction: hit, matchedBy: "city" };
  }
  const zip = String(addr.zip || "").slice(0, 5);
  if (zip && DD_ZIPS[zip]) {
    const hit = list.find(j => norm(j.city) === norm(DD_ZIPS[zip]));
    if (hit) return { jurisdiction: hit, matchedBy: "zip" };
  }
  return { jurisdiction: null, matchedBy: null };
}

/* The building as quoted. Peak is wall height plus the gable rise; it is an
   estimate (no floor framing or foundation height) and labelled as one. */
export function buildSize(details) {
  const c = (details && details.config) || {};
  const w = Number(c.w) || 0, l = Number(c.l) || 0, h = Number(c.h) || 0, pitch = Number(c.pitch) || 0;
  if (!w || !l) return null;
  const style = String(c.style || "gable");
  const rise = style === "gable" ? (w / 2) * (pitch / 12) : style === "lean-to" || style === "leanto" ? w * (pitch / 12) : (w / 2) * (pitch / 12);
  const porch = Number(c.porchDepth) > 0 && c.porchLoc && c.porchLoc !== "none" ? Number(c.porchDepth) : 0;
  return {
    w, l, sqft: w * l, wall_ft: h || null,
    peak_est_ft: h ? Math.round((h + rise) * 10) / 10 : null,
    porch_depth_ft: porch || 0,
    electrical: c.elec && c.elec !== "none" ? String(c.elec) : null,
    plumbing: !!(c.addons && c.addons.plumbing),
  };
}

function src(f) { return f && f.src ? f.src : null; }

export function buildFlags(size, j) {
  const flags = [];
  const add = (level, code, text, source) => flags.push({ level, code, text, src: source || null });
  if (!j) add("warn", "no_rules", "No rules on file for this city yet. Look it up and add it so the next lead here is instant.");
  if (!size) { add("info", "no_size", "No size on the quote yet; flags will fill in once the design is saved."); }
  if (size) {
    const sq = size.sqft;
    if (sq > ENGINEER_SQFT) add("alert", "engineer", sq + " sq ft is over " + ENGINEER_SQFT + " sq ft, so engineer-stamped structural plans are required (ShedPro rule; engineer is in the price).");
    const p = j && j.permit;
    if (p && p.exempt_max_sqft) {
      const exempt = p.exempt_rule === "lt" ? sq < p.exempt_max_sqft : sq <= p.exempt_max_sqft;
      const tooTall = p.exempt_max_height_ft && size.peak_est_ft && size.peak_est_ft > p.exempt_max_height_ft;
      if (!exempt || tooTall) add("alert", "permit", "Building permit likely required (" + j.city + ": " + (p.exempt_rule === "lt" ? "under " : "up to ") + p.exempt_max_sqft + " sq ft" + (p.exempt_max_height_ft ? " and " + p.exempt_max_height_ft + " ft tall" : "") + " is exempt)." + (p.unverified ? " Threshold " + UNVERIFIED + "." : ""), src(p));
      else add("ok", "permit", "Under " + j.city + "'s building-permit size threshold. Zoning setbacks still apply." + (p.unverified ? " Threshold " + UNVERIFIED + "." : ""), src(p));
      if (sq === p.exempt_max_sqft) add("warn", "threshold_edge", "Exactly " + sq + " sq ft sits on the permit line; confirm how the city measures (walls vs. roof overhang).", src(p));
    } else {
      add(sq > 200 ? "alert" : "warn", "permit", "Permit threshold " + UNVERIFIED + (sq > 200 ? ". Over 200 sq ft almost always needs a building permit in Utah." : "."), src(p));
    }
    if (size.porch_depth_ft) add("info", "porch", "Quote has a " + size.porch_depth_ft + " ft porch; ask the city whether a covered porch counts toward the footprint.");
    if (size.electrical) add("warn", "electrical", "Electrical package (" + size.electrical + "): electrical permit required regardless of size" + (j && j.utilities && !j.utilities.unverified ? "." : " (" + UNVERIFIED + ")."), j && j.utilities && !j.utilities.unverified ? src(j.utilities) : null);
    if (j && j.height && j.height.max_ft && size.peak_est_ft) {
      if (size.peak_est_ft > j.height.max_ft) add("alert", "height", "Estimated peak " + size.peak_est_ft + " ft is over " + j.city + "'s " + j.height.max_ft + " ft max. Check how height is measured.", src(j.height));
      else if (size.peak_est_ft > j.height.max_ft - 2) add("warn", "height", "Estimated peak " + size.peak_est_ft + " ft is within 2 ft of the " + j.height.max_ft + " ft max.", src(j.height));
    }
    const sb = j && j.setbacks;
    if (sb && sb.small && sq <= sb.small.max_sqft && (!size.peak_est_ft || size.peak_est_ft <= sb.small.max_peak_ft)) {
      add("warn", "setback", "Setback check: small-shed rule applies (" + sb.small.side_ft + " ft side / " + sb.small.rear_ft + " ft rear" + (sb.house_ft ? ", " + sb.house_ft + " ft from house" : "") + ").", src(sb));
    } else if (sb && (sb.side_ft || sb.rear_ft || sb.house_ft)) {
      const bits = [];
      if (sb.side_ft) bits.push(sb.side_ft + " ft side"); if (sb.rear_ft) bits.push(sb.rear_ft + " ft rear"); if (sb.house_ft) bits.push(sb.house_ft + " ft from house");
      add("warn", "setback", "Setback check needed: " + bits.join(" / ") + " minimum. Confirm placement on the site plan.", src(sb));
    } else add("warn", "setback", "Setback check needed: numbers " + UNVERIFIED + ".", src(sb));
  }
  if (j) for (const s of j.special || []) if (s.level === "warn") add("warn", "special", s.text, s.src);
  add("info", "hoa", UTAH_DEFAULTS.hoa.text);
  return flags;
}

/* Load rules: table rows (JSON in rules_json) override seed by key. */
export async function loadJurisdictions(env) {
  const list = DD_JURISDICTIONS.map(j => Object.assign({ source: "seed", last_verified: DD_VERIFIED }, j));
  try {
    const rows = (await env.DB.prepare("SELECT key, state, county, city, aliases_json, rules_json, last_verified, verified_by FROM dd_jurisdictions").all()).results || [];
    for (const r of rows) {
      let rules = {}; try { rules = JSON.parse(r.rules_json || "{}"); } catch (e) {}
      let aliases = []; try { aliases = JSON.parse(r.aliases_json || "[]"); } catch (e) {}
      const j = Object.assign({}, rules, { key: r.key, state: r.state, county: r.county, city: r.city, aliases, last_verified: r.last_verified, verified_by: r.verified_by, source: "table" });
      const i = list.findIndex(x => x.key === r.key);
      if (i >= 0) list[i] = j; else list.push(j);
    }
  } catch (e) { /* table not migrated yet: seed only */ }
  return list;
}

async function loadNotes(env, sid, jkey) {
  try {
    const lead = (await env.DB.prepare("SELECT id, submission_id, jurisdiction_key, field, note, promote, author, created_at FROM dd_lead_notes WHERE submission_id = ? ORDER BY id DESC").bind(sid).all()).results || [];
    const learned = jkey ? (await env.DB.prepare("SELECT id, submission_id, jurisdiction_key, field, note, promote, author, created_at FROM dd_lead_notes WHERE jurisdiction_key = ? AND promote = 1 AND submission_id <> ? ORDER BY id DESC LIMIT 20").bind(jkey, sid).all()).results || [] : [];
    return { lead, learned, enabled: true };
  } catch (e) { return { lead: [], learned: [], enabled: false }; }
}

export function dueDiligenceFor(submission, customer, list) {
  let details = {}; try { details = JSON.parse(submission.details || "{}"); } catch (e) {}
  customer = customer || {};
  const addr = {
    address: details.address || customer.address || "",
    city: details.city || customer.city || "",
    state: details.state || customer.state || "UT",
    zip: details.zip || customer.zip || "",
  };
  const m = matchJurisdiction(addr, list);
  const size = buildSize(details);
  return {
    submission_id: submission.id, address: addr, matched_by: m.matchedBy,
    jurisdiction: m.jurisdiction, size, flags: buildFlags(size, m.jurisdiction),
    defaults: UTAH_DEFAULTS, engineer_sqft: ENGINEER_SQFT,
    caveat: m.matchedBy === "zip" ? "Matched by ZIP only; confirm the parcel's city on the county parcel viewer." : "Mailing city is not always the permitting city (unincorporated areas). Confirm on the county parcel viewer.",
  };
}

export async function handleDueDiligence(env, id) {
  const s = await env.DB.prepare("SELECT id, customer_id, details, status FROM submissions WHERE id = ?").bind(id).first();
  if (!s) return { status: 404, body: { error: "Not found" } };
  const c = await env.DB.prepare("SELECT id, address, city, state, zip FROM customers WHERE id = ?").bind(s.customer_id).first();
  const out = dueDiligenceFor(s, c, await loadJurisdictions(env));
  out.notes = await loadNotes(env, id, out.jurisdiction && out.jurisdiction.key);
  return { status: 200, body: out };
}

export async function addDueDiligenceNote(env, id, body, author) {
  const note = String((body && body.note) || "").trim().slice(0, 2000);
  if (!note) return { status: 400, body: { error: "Note is required" } };
  const r = await handleDueDiligence(env, id);
  if (r.status !== 200) return r;
  if (!r.body.notes.enabled) return { status: 409, body: { error: "Due diligence notes need migration 0014 first" } };
  const jkey = r.body.jurisdiction ? r.body.jurisdiction.key : null;
  await env.DB.prepare("INSERT INTO dd_lead_notes (submission_id, jurisdiction_key, field, note, promote, author, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)")
    .bind(id, jkey, String((body && body.field) || "general").slice(0, 40), note, body && body.promote ? 1 : 0, String(author || "admin").slice(0, 80), new Date().toISOString()).run();
  return { status: 200, body: { ok: true } };
}
