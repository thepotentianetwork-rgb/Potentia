/* Partner (and limited sales) incentives.
 *
 * Value-based, and only for lines already on that quote. Optional items
 * already priced on the quote can be included free up to $250 of regular
 * price, plus up to 5% off. An additional labeled 2% "Local job (within
 * 25 mi of Logan)" is added automatically to the quote discounts when the
 * job is within 25 miles of Logan — no checkbox or reason note required.
 * Out of range or unknown distance: the 2% is not applied; the partner
 * can request approval. Anything beyond the auto limits is a request for
 * Nando to approve or deny; an approval applies to that quote only.
 *
 * The partner 5% stacks on top of discounts already on the quote; only
 * the partner-applied percent counts toward the 5% cap. The local 2%
 * does not count toward that cap.
 *
 * Core structure and fees cannot be included free: base shed, labor/build,
 * concrete/foundation, travel/delivery, permits, tax, existing discounts,
 * deposits / invoice-only lines, and site-prep (shed/concrete removal,
 * sprinkler relocation).
 *
 * Each free item must also be under $250 on its own (freecap.js, Nando
 * 5 Dec 2026). This cap is for sales reps, partners and closers only;
 * the admin quote builder is uncapped. No approval lifts the per-item cap.
 *
 * Items cannot be added to the quote just to be comped. Prices come from
 * the quote line. Cash/check 2.9% is separate and is not counted in the caps.
 */

import { quoteLines, withIncentiveAdds, compItemPrices, isSitePrep, PAD6_ID } from "./quotelines.js";
import { padUpgradeStatus } from "./padupgrade.js";
import { FREE_ITEM_CAP, FREE_ITEM_MESSAGE, FREE_ITEM_CODE, underFreeCap, freeCapMessage } from "./freecap.js";

export const PARTNER_INCENTIVE_FREE_CAP = 250;
export const PARTNER_INCENTIVE_PERCENT_CAP = 5;
export const PARTNER_INCENTIVE_SOURCE = "partner_incentive";
export const LOCAL_JOB_MAX_MILES = 25;
export const LOCAL_JOB_PERCENT = 2;

/* ShedPro is based in Logan, UT. The CRM does not auto-compute a travel
 * fee from miles — travel is a manual days × rate line staff add. Job
 * location reuses the same Zippopotam.us ZIP/city geocode already stored
 * as details.geo (see geocodeAddress in index.js). Distance is a statute-
 * mile haversine to Logan's 84321 centroid, not a street-level shop pin.
 * Confirm this origin with Nando if a yard address should be used instead. */
export const LOGAN_ORIGIN = Object.freeze({
  zip: "84321",
  city: "Logan",
  state: "UT",
  lat: 41.7355,
  lng: -111.8344,
  label: "Logan, UT (ZIP 84321 centroid)"
});

export const INCENTIVE_SCOPE_FREE = "free";
export const INCENTIVE_SCOPE_PERCENT = "percent";

/* Math order matches quoteLines in quotelines.js, which lists discounts
 * at the end just above the total (Nando, 9 Oct 2026). Line-item comps
 * (items included free) come off their phase first. Percentage discounts
 * then each apply to that same remaining subtotal, excluding travel and
 * delivery — they are additive (5% + 2% = 7% of the post-comp base), not
 * compounded. Tax is computed on what they actually pay. Free-item caps
 * and percentage caps are evaluated separately; each percentage is its
 * own labeled discount line. */
export const INCENTIVE_MATH = Object.freeze({
  order: "comps_then_percent_on_remaining",
  percentBase: "remaining subtotal after included-free items, excluding travel and delivery",
  percentsAdditive: true,
  discountsPlacement: "end of the quote, just above the total",
  summary: "Each included-free item is its own discount line at regular price. Each percentage discount is its own labeled line. Percentages are taken after comps, on the remaining subtotal (travel excluded), and are additive with each other."
});

export const INCENTIVE_EXCLUDED_CATEGORIES = Object.freeze([
  Object.freeze({ id: "base_shed", label: "Base shed (materials and the base price of the structure)" }),
  Object.freeze({ id: "labor", label: "Labor, shop labor, and build / assembly" }),
  Object.freeze({ id: "foundation", label: "Concrete, foundation, pad, and foundation finish / floor stain" }),
  Object.freeze({ id: "travel", label: "Travel, fuel, and delivery fees" }),
  Object.freeze({ id: "permits", label: "Permits" }),
  Object.freeze({ id: "tax", label: "Tax" }),
  Object.freeze({ id: "discounts", label: "Existing discounts, promos, and already-included-free lines" }),
  Object.freeze({ id: "deposits", label: "Deposits and invoice-only lines" }),
  Object.freeze({ id: "site_prep", label: "Site prep (shed removal, concrete removal, and sprinkler relocation)" })
]);

/* Cash/check 2.9% (card uplift reversed) may be chosen on a partner/sales
 * invoice or recorded payment. It is not an incentive and is not capped.
 * Default invoice pay_by stays "card" unless they explicitly choose cash,
 * check, or bank — we do not silently default to bank. */
export const PARTNER_CASH_CHECK_ALLOWED = true;

export function partnerAllowsCashCheck() {
  return PARTNER_CASH_CHECK_ALLOWED === true;
}

export function milesBetween(a, b) {
  if (!a || !b) return null;
  const lat1 = Number(a.lat), lng1 = Number(a.lng);
  const lat2 = Number(b.lat), lng2 = Number(b.lng);
  if (![lat1, lng1, lat2, lng2].every(Number.isFinite)) return null;
  const toR = function (d) { return d * Math.PI / 180; };
  const R = 3958.7613;
  const dLat = toR(lat2 - lat1), dLng = toR(lng2 - lng1);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toR(lat1)) * Math.cos(toR(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round((2 * R * Math.asin(Math.min(1, Math.sqrt(s)))) * 10) / 10;
}

export function localJobFromMiles(miles) {
  if (miles == null || !Number.isFinite(Number(miles))) {
    return {
      available: false,
      auto_approved: false,
      status: "unknown",
      miles: null,
      label: "Local job (within 25 mi of Logan)",
      message: "Distance from Logan could not be determined, so the local 2% is not auto-approved. You can request approval instead."
    };
  }
  const n = Number(miles);
  if (n <= LOCAL_JOB_MAX_MILES) {
    return {
      available: true,
      auto_approved: true,
      status: "in_range",
      miles: n,
      label: "Local job (within 25 mi of Logan)",
      message: "Local job within 25 mi of Logan — 2% off, auto-applied"
    };
  }
  return {
    available: false,
    auto_approved: false,
    status: "out_of_range",
    miles: n,
    label: "Local job (within 25 mi of Logan)",
    message: "This job is about " + Math.round(n) + " miles from Logan, which is outside the 25-mile local range. The 2% is not auto-approved. You can request approval instead."
  };
}

function jobContactFrom(customer, details) {
  const d = details || {};
  const c = customer || {};
  return {
    address: d.address || c.address || "",
    city: d.city || c.city || "",
    state: d.state || c.state || "",
    zip: d.zip || c.zip || "",
    geo: (d.geo && d.geo.lat != null) ? d.geo : null
  };
}

/* Same method as geocodeAddress in index.js: Zippopotam.us, zip then city+state.
 * Prefer a stored details.geo so we do not invent a customer distance. */
export async function geocodeJobAddress(contact, fetchFn) {
  const fetchImpl = fetchFn || (typeof fetch === "function" ? fetch : null);
  if (!fetchImpl || !contact) return null;
  const zip = String(contact.zip || "").trim().slice(0, 10);
  const state = String(contact.state || "").trim().slice(0, 2);
  const city = String(contact.city || "").trim();
  try {
    if (zip) {
      const r = await fetchImpl("https://api.zippopotam.us/us/" + encodeURIComponent(zip));
      if (r && r.ok) {
        const data = await r.json();
        const p = data.places && data.places[0];
        if (p && p.latitude != null && p.longitude != null) {
          return { lat: Number(p.latitude), lng: Number(p.longitude), city: p["place name"] || city || null, region: p["state abbreviation"] || state || null, country: "US" };
        }
      }
    }
    if (city && state) {
      const r = await fetchImpl("https://api.zippopotam.us/us/" + encodeURIComponent(state) + "/" + encodeURIComponent(city));
      if (r && r.ok) {
        const data = await r.json();
        const p = data.places && data.places[0];
        if (p && p.latitude != null && p.longitude != null) {
          return { lat: Number(p.latitude), lng: Number(p.longitude), city: data["place name"] || city, region: data["state abbreviation"] || state, country: "US" };
        }
      }
    }
  } catch (e) {}
  return null;
}

export async function localJobEligibility(env, customer, sub) {
  const details = parseIncentiveDetails(sub);
  const contact = jobContactFrom(customer, details);
  let geo = contact.geo;
  if (!geo && env && typeof env.geocodeAddress === "function") {
    try { geo = await env.geocodeAddress(contact); } catch (e) { geo = null; }
  } else if (!geo && (contact.zip || (contact.city && contact.state))) {
    geo = await geocodeJobAddress(contact, env && env.fetch);
  }
  const miles = milesBetween(geo, LOGAN_ORIGIN);
  const out = localJobFromMiles(miles);
  out.origin = LOGAN_ORIGIN.label;
  return out;
}

export function incentiveExcludeReason(name, redline) {
  const n = String(name || "").trim();
  if (!n) return "base_shed";
  if (/^Base Shed\b/i.test(n)) return "base_shed";
  if (/^Materials & lumber$/i.test(n)) return "base_shed";
  if (/^Shop labor$/i.test(n) || /^Build labor\b/i.test(n) || /^Build labor & assembly$/i.test(n)) return "labor";
  if (redline && (n === redline.foundName || n === redline.finishSellName)) return "foundation";
  if (/^Concrete Pad\b/i.test(n) || /^Concrete Foundation\b/i.test(n) || /Floor Stain/i.test(n) || /foundation finish/i.test(n)) return "foundation";
  if (/^Travel & fuel/i.test(n) || /^Fuel & delivery/i.test(n) || /delivery fee/i.test(n)) return "travel";
  if (/\bpermit/i.test(n)) return "permits";
  if (/^Tax\b/i.test(n) || /sales tax/i.test(n)) return "tax";
  if (/^Concrete pad promo$/i.test(n) || /included free/i.test(n)) return "discounts";
  if (/\bdeposit\b/i.test(n) || /^invoice\b/i.test(n)) return "deposits";
  if (isSitePrep(n) || /^Site Prep\b/i.test(n) || /^Site Clearance\b/i.test(n)) return "site_prep";
  return null;
}

export function incentiveKeyFromLineName(name) {
  const n = String(name || "");
  if (/^Flowerboxes/i.test(n)) return "flowerboxes";
  if (/^Shutters$/i.test(n)) return "shutters";
  if (/Gable\/Wall Vent/i.test(n)) return "gable_vent";
  if (/^Roof Ridge Vent/i.test(n)) return "ridge_vent";
  if (/^Roof Vent/i.test(n)) return "roof_vent";
  if (/^Skylight$/i.test(n)) return "skylight";
  if (/^Stationary Ladder$/i.test(n)) return "stat_ladder";
  if (/^Ramp$/i.test(n)) return "ramp";
  if (/^Exterior Light$/i.test(n)) return "exterior_light";
  return null;
}

function money2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function existingLineForName(redline, raw) {
  const prices = compItemPrices(redline || {});
  if (prices[raw] != null) return { name: raw, amount: money2(prices[raw]) };
  const key = String(raw || "");
  for (const name of Object.keys(prices)) {
    if (incentiveKeyFromLineName(name) === key) return { name, amount: money2(prices[name]) };
  }
  return null;
}

/* Resolve free items against lines already on this quote. Nothing is added. */
export function resolveIncentiveFree(redline, details, wanted) {
  const errors = [];
  const items = [];
  const seen = {};
  let error_code = null;
  (Array.isArray(wanted) ? wanted : []).forEach((w, i) => {
    const raw = String((w && (w.item || w.name || w.key)) || "").trim();
    if (!raw) {
      errors.push("Pick an item already on this quote");
      error_code = error_code || "partner_incentive_not_on_quote";
      return;
    }
    const excludedFirst = incentiveExcludeReason(raw, redline);
    const existing = existingLineForName(redline, raw);
    if (excludedFirst && (!existing || incentiveExcludeReason((existing && existing.name) || raw, redline))) {
      errors.push((existing && existing.name ? existing.name : raw) + " cannot be included free as an incentive");
      error_code = error_code || "partner_incentive_excluded";
      return;
    }
    if (!existing) {
      errors.push(raw + " is not a line on this quote");
      error_code = error_code || "partner_incentive_not_on_quote";
      return;
    }
    const excluded = incentiveExcludeReason(existing.name, redline);
    if (excluded) {
      errors.push(existing.name + " cannot be included free as an incentive");
      error_code = error_code || "partner_incentive_excluded";
      return;
    }
    /* Nando, 5 Dec 2026: each free item must be under $250. No approval
       lifts this, so it is refused here, before any request is made. */
    if (!underFreeCap(existing.amount)) {
      errors.push(freeCapMessage({ kind: "comp", item: existing.name, amount: existing.amount }));
      error_code = error_code || FREE_ITEM_CODE;
      return;
    }
    if (seen[existing.name]) { errors.push("Each item can only be included once"); return; }
    seen[existing.name] = true;
    items.push({
      key: incentiveKeyFromLineName(existing.name) || existing.name,
      label: existing.name,
      item: existing.name,
      amount: existing.amount,
      add: false,
      on_quote: true
    });
  });
  return { items, errors, error_code };
}

export function incentiveCapsOf(items, percent, local) {
  const freeValue = money2((items || []).reduce((t, it) => t + Number(it.amount || 0), 0));
  const pct = Number(percent);
  const percentOff = Number.isFinite(pct) ? Math.abs(pct) : 0;
  const freeOver = money2(Math.max(0, freeValue - PARTNER_INCENTIVE_FREE_CAP));
  const percentOver = money2(Math.max(0, percentOff - PARTNER_INCENTIVE_PERCENT_CAP));
  const localWanted = !!(local && local.wanted);
  const localAuto = !!(local && local.auto);
  const localBlocked = localWanted && !localAuto;
  return {
    freeValue,
    freeCap: PARTNER_INCENTIVE_FREE_CAP,
    freeOver,
    percentOff,
    percentCap: PARTNER_INCENTIVE_PERCENT_CAP,
    percentOver,
    localPercent: localWanted ? LOCAL_JOB_PERCENT : 0,
    localAuto: localAuto,
    localBlocked: localBlocked,
    withinCaps: freeOver <= 0 && percentOver <= 0 && !localBlocked,
    cashCheckSeparate: true,
    cashCheckLabel: "2.9"
  };
}

export function incentiveAdjustmentsFrom(items, percent, note, local) {
  const out = [];
  (items || []).forEach((it) => {
    out.push({
      kind: "comp",
      item: it.item,
      source: PARTNER_INCENTIVE_SOURCE,
      note: note || "Partner incentive"
    });
  });
  const pct = Number(percent);
  if (Number.isFinite(pct) && pct !== 0) {
    const value = -Math.abs(money2(pct));
    out.push({
      kind: "percent",
      value,
      source: PARTNER_INCENTIVE_SOURCE,
      note: (note ? String(note).trim() + " — " : "") + Math.abs(value) + "% partner incentive"
    });
  }
  if (local && local.apply) {
    const reason = String(local.reason || "").trim().slice(0, 200);
    out.push({
      kind: "percent",
      value: -LOCAL_JOB_PERCENT,
      source: PARTNER_INCENTIVE_SOURCE,
      local_job: true,
      reason: reason || null,
      note: "Local job (within 25 mi of Logan)" + (reason ? " — " + reason : "")
    });
  }
  return out;
}

export function isPartnerIncentiveAdj(a) {
  return !!(a && a.source === PARTNER_INCENTIVE_SOURCE);
}

export function incentiveScopeOfAdjustment(a) {
  if (!isPartnerIncentiveAdj(a)) return null;
  if (a.kind === "comp") return INCENTIVE_SCOPE_FREE;
  if (a.kind === "percent") return INCENTIVE_SCOPE_PERCENT;
  return null;
}

/* When scope is given, "ours" is only that scope (free items vs percentages).
 * The other partner-incentive scope is kept, so applying 5% does not clear
 * included-free items, and the other way around. */
export function splitIncentiveAdjustments(list, scope) {
  const all = Array.isArray(list) ? list : [];
  const kept = [], ours = [];
  all.forEach((a) => {
    const s = incentiveScopeOfAdjustment(a);
    if (!s) kept.push(a);
    else if (scope && s !== scope) kept.push(a);
    else ours.push(a);
  });
  return { kept, ours };
}


export function localJobAdjustment() {
  return {
    kind: "percent",
    value: -LOCAL_JOB_PERCENT,
    source: PARTNER_INCENTIVE_SOURCE,
    local_job: true,
    note: "Local job (within 25 mi of Logan)"
  };
}

export function hasLocalJobAdjustment(list) {
  return (list || []).some((a) => isPartnerIncentiveAdj(a) && a.kind === "percent" && a.local_job);
}

/* SP-40: the local 2% (and any other incentive write) may only touch a quote
 * that is still open and unsigned. A quote is LOCKED, and never auto-changed,
 * when it is not new/contacted/quoted (won, lost, dormant, superseded,
 * scheduled...), has a won date, has any payment, has any invoice, or sits
 * behind a newer signed revision of the same customer (a stale alternate).
 * This is checked against the database row, not the object the caller holds,
 * because callers pass objects with different columns and possibly stale
 * status. A check that fails for any reason other than a missing table or
 * column fails closed (locked), so a read never rewrites a price by accident. */
export const INCENTIVE_OPEN_STATUSES = Object.freeze(["new", "contacted", "quoted"]);

async function lockProbe(env, sql, binds) {
  try {
    return { row: await env.DB.prepare(sql).bind(...binds).first() };
  } catch (e) {
    if (/no such (table|column)/i.test(String((e && e.message) || e))) return { row: null };
    throw e;
  }
}

async function isUpsellAddon(env, sub) {
  let d = sub.details;
  if (d == null && sub.id) {
    try { const r = await env.DB.prepare("SELECT details FROM submissions WHERE id = ?").bind(sub.id).first(); d = r && r.details; } catch (e) { return false; }
  }
  return /"upsellAddon":true/.test(typeof d === "string" ? d : JSON.stringify(d || {}));
}

export async function incentiveLockReason(env, sub) {
  if (!sub || !sub.id) return null;
  try {
    const cur = await env.DB.prepare("SELECT * FROM submissions WHERE id = ?").bind(sub.id).first();
    if (!cur) return "missing";
    const status = String(cur.status || "new").toLowerCase();
    if (INCENTIVE_OPEN_STATUSES.indexOf(status) < 0) return status === "won" ? "won" : status === "superseded" ? "superseded" : "status_" + status;
    if (cur.won_at) return "won";
    if ((await lockProbe(env, "SELECT id FROM payments WHERE submission_id = ? LIMIT 1", [cur.id])).row) return "payment";
    if ((await lockProbe(env, "SELECT id FROM invoices WHERE submission_id = ? LIMIT 1", [cur.id])).row) return "invoice";
    if (cur.customer_id != null && (await lockProbe(env,
      "SELECT id FROM submissions WHERE customer_id = ? AND id != ? AND status = 'won' AND created_at >= ? LIMIT 1",
      [cur.customer_id, cur.id, cur.created_at || ""])).row) return "replaced_by_signed_revision";
    return null;
  } catch (e) {
    return "lock_check_failed";
  }
}

export function incentiveLockMessage(reason) {
  return "This quote is locked (" + String(reason).replace(/_/g, " ") + "), so discounts are not applied or recalculated on it. Only open, unsigned quotes can change.";
}

function lockedLocalStatus(reason) {
  return {
    available: false,
    auto_approved: false,
    status: "locked",
    locked: reason,
    miles: null,
    label: "Local job (within 25 mi of Logan)",
    message: incentiveLockMessage(reason)
  };
}

/* When the job is within 25 mi of Logan, add the labeled 2% to this quote's
 * discount list automatically. No checkbox or reason. Does not apply when
 * distance is out of range or unknown, or when the quote is locked (see
 * incentiveLockReason). */
export async function ensureAutoLocalJobDiscount(env, customer, sub) {
  /* SP-44: an upsell add-on quote never picks up the automatic local 2%:
     it is priced as a delta on a job that was already sold. Staff can
     still apply incentives to it by hand like any open quote. */
  if (sub && await isUpsellAddon(env, sub)) {
    return { local: lockedLocalStatus("addon_quote"), added: false, locked: "addon_quote", adjustments: parseAdjustmentsField(sub.adjustments) };
  }
  if (sub) {
    const lock = await incentiveLockReason(env, sub);
    if (lock) return { local: lockedLocalStatus(lock), added: false, locked: lock, adjustments: parseAdjustmentsField(sub.adjustments) };
  }
  const local = await localJobEligibility(env, customer, sub);
  if (!sub) return { local, added: false, adjustments: [] };
  let list = parseAdjustmentsField(sub.adjustments);
  if (local.auto_approved && !hasLocalJobAdjustment(list)) {
    list = list.concat([localJobAdjustment()]);
    const written = await writeMergedAdjustments(env, sub, list);
    sub.adjustments = written.adjustments ? JSON.stringify(written.adjustments) : JSON.stringify(list);
    if (written.effective_price != null) sub.effective_price = written.effective_price;
    try {
      await logIncentiveEvent(env, {
        actor_role: "system", actor_name: "auto", team: null,
        customer_id: customer && customer.id, submission_id: sub.id, action: "apply",
        details: { scope: INCENTIVE_SCOPE_PERCENT, auto_local: true, local_job: local, adjustments: [localJobAdjustment()] }
      });
    } catch (e) {}
    return { local, added: true, adjustments: list };
  }
  return { local, added: false, adjustments: list };
}

export function inferIncentiveScope(body) {
  const wanted = (body && body.free) || (body && body.items) || [];
  const hasFree = Array.isArray(wanted) && wanted.length > 0;
  let percent = 0;
  if (body && body.percent != null && body.percent !== "") percent = Number(body.percent);
  const hasLocal = !!(body && (body.local_job === true || body.local_job === "true" || body.local_job === 1));
  const hasPct = (Number.isFinite(percent) && percent !== 0) || hasLocal;
  const declared = (body && (body.scope === INCENTIVE_SCOPE_FREE || body.scope === INCENTIVE_SCOPE_PERCENT))
    ? body.scope
    : null;
  if (declared === INCENTIVE_SCOPE_FREE && hasPct) return { scope: null, mixed: true, hasFree, hasPct };
  if (declared === INCENTIVE_SCOPE_PERCENT && hasFree) return { scope: null, mixed: true, hasFree, hasPct };
  if (!declared && hasFree && hasPct) return { scope: null, mixed: true, hasFree, hasPct };
  if (declared) return { scope: declared, mixed: false, hasFree, hasPct };
  if (hasFree) return { scope: INCENTIVE_SCOPE_FREE, mixed: false, hasFree, hasPct };
  if (hasPct) return { scope: INCENTIVE_SCOPE_PERCENT, mixed: false, hasFree, hasPct };
  return { scope: (body && body.clear && body.scope) || null, mixed: false, hasFree, hasPct };
}

export function parseAdjustmentsField(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw;
  try {
    const v = typeof raw === "string" ? JSON.parse(raw) : raw;
    return Array.isArray(v) ? v : [];
  } catch (e) { return []; }
}

export async function ensurePartnerIncentiveTables(env) {
  if (!env || !env.DB) return;
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS partner_incentive_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      customer_id INTEGER NOT NULL,
      submission_id INTEGER NOT NULL,
      team TEXT,
      actor_role TEXT,
      actor_name TEXT,
      actor_id INTEGER,
      payload TEXT NOT NULL,
      status TEXT NOT NULL,
      scope TEXT,
      reviewed_at TEXT,
      reviewed_by TEXT,
      review_note TEXT,
      approved_payload TEXT
    )`
  ).run();
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS partner_incentive_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL,
      actor_role TEXT,
      actor_name TEXT,
      actor_id INTEGER,
      team TEXT,
      customer_id INTEGER,
      submission_id INTEGER,
      request_id INTEGER,
      action TEXT NOT NULL,
      details TEXT
    )`
  ).run();
  const { results: cols } = await env.DB.prepare("PRAGMA table_info(partner_incentive_requests)").all();
  if (!(cols || []).some((c) => c.name === "scope")) {
    await env.DB.prepare("ALTER TABLE partner_incentive_requests ADD COLUMN scope TEXT").run();
  }
}

export async function logIncentiveEvent(env, row) {
  await ensurePartnerIncentiveTables(env);
  await env.DB.prepare(
    `INSERT INTO partner_incentive_events
      (created_at, actor_role, actor_name, actor_id, team, customer_id, submission_id, request_id, action, details)
     VALUES (?,?,?,?,?,?,?,?,?,?)`
  ).bind(
    new Date().toISOString(),
    row.actor_role || null,
    row.actor_name || null,
    row.actor_id || null,
    row.team || null,
    row.customer_id || null,
    row.submission_id || null,
    row.request_id || null,
    String(row.action || "event"),
    row.details ? JSON.stringify(row.details) : null
  ).run();
}

function actorOf(sess) {
  if (!sess) return { role: null, name: null, id: null };
  if (sess.admin === true && sess.role !== "sales") return { role: "admin", name: sess.name || "Fernando", id: sess.uid || null, owner: true };
  return {
    role: sess.role || "partner",
    name: sess.name || null,
    id: sess.uid || null,
    owner: false
  };
}

function parseIncentiveDetails(sub) {
  let details = {};
  try { details = sub && sub.details ? JSON.parse(sub.details) : {}; } catch (e) { details = {}; }
  return details && typeof details === "object" ? details : {};
}

async function evaluateBody(env, customer, sub, body, opts) {
  opts = opts || {};
  const details = parseIncentiveDetails(sub);
  const redline = details.redline || null;
  const inferred = inferIncentiveScope(body);
  const wanted = inferred.scope === INCENTIVE_SCOPE_PERCENT
    ? []
    : ((body && body.free) || (body && body.items) || []);
  const resolved = resolveIncentiveFree(redline, details, wanted);
  if (inferred.mixed) {
    resolved.errors.push("Free items and percentage discounts are applied separately. Submit the free items in one request and the percent off (including the local 2%) in another.");
    resolved.error_code = resolved.error_code || "partner_incentive_mixed_scopes";
  }
  let percent = 0;
  if (inferred.scope !== INCENTIVE_SCOPE_FREE && body && body.percent != null && body.percent !== "") {
    percent = Number(body.percent);
    if (!Number.isFinite(percent)) resolved.errors.push("Percent must be a number");
    else if (Math.abs(percent) >= 100) {
      /* 100% off gives the whole quote away, far past the per-item cap. */
      resolved.errors.push(FREE_ITEM_MESSAGE + " A 100% discount is not allowed.");
      resolved.error_code = resolved.error_code || FREE_ITEM_CODE;
    }
  }
  const note = body && body.note ? String(body.note).trim().slice(0, 200) : "";
  const askedLocal = !!(body && (body.local_job === true || body.local_job === "true" || body.local_job === 1));
  const localReason = String((body && (body.local_reason || body.needs_reason)) || "").trim().slice(0, 200);
  const localStatus = await localJobEligibility(env, customer, sub);
  /* In range: the 2% is automatic — no checkbox or reason required.
     Out of range / unknown: only if they asked, and only after approval. */
  const localWanted = inferred.scope !== INCENTIVE_SCOPE_FREE && (askedLocal || !!localStatus.auto_approved);
  const localAuto = inferred.scope !== INCENTIVE_SCOPE_FREE && (!!localStatus.auto_approved || (!!opts.approved && askedLocal));
  const caps = incentiveCapsOf(resolved.items, percent, { wanted: localWanted, auto: localAuto });
  const local = Object.assign({}, localStatus, {
    wanted: localWanted,
    reason: localReason || "",
    apply: localAuto
  });
  return { details, redline, resolved, percent, note, caps, localWanted, localReason, localStatus, local, scope: inferred.scope, inferred };
}

function publicCatalog(redline) {
  return quoteItemsForIncentives(redline).filter((i) => i.eligible);
}

export function quoteItemsForIncentives(redline) {
  const prices = compItemPrices(redline || {});
  const out = [];
  Object.keys(prices).forEach((name) => {
    const excluded = incentiveExcludeReason(name, redline);
    const amount = money2(prices[name]);
    out.push({
      key: incentiveKeyFromLineName(name) || name,
      label: name,
      item: name,
      amount,
      on_quote: true,
      eligible: !excluded && amount > 0,
      excluded: excluded || null,
      enabled: !excluded && amount > 0,
      /* worth $250 or more: shown, but cannot be given away */
      over_cap: !excluded && amount > 0 && !underFreeCap(amount),
      cap_message: !excluded && amount > 0 && !underFreeCap(amount) ? FREE_ITEM_MESSAGE : null
    });
  });
  return out;
}

async function writeMergedAdjustments(env, sub, nextList) {
  const details = parseIncentiveDetails(sub);
  const redline = details.redline || null;
  const quoted = details.quotedPrice != null ? Number(details.quotedPrice) : null;
  const items = [];
  const prices = compItemPrices(withIncentiveAdds(redline, nextList) || {});
  Object.keys(prices).forEach((name) => items.push({ name, amt: prices[name] }));
  let effective = null;
  if (nextList.length && quoted != null && Number.isFinite(quoted)) {
    /* Local effective-price math, matching applyAdjustments + add:true comps. */
    const priceOf = {};
    items.forEach((i) => { priceOf[i.name] = i.amt; });
    let addTotal = 0;
    nextList.forEach((a) => {
      if (a && a.kind === "comp" && a.add && a.item && priceOf[a.item] == null) {
        const amt = money2(a.amount);
        if (amt > 0) { priceOf[a.item] = amt; addTotal += amt; }
      }
    });
    let compTotal = 0;
    nextList.forEach((a) => {
      if (a && a.kind === "comp" && priceOf[a.item] != null) compTotal += priceOf[a.item];
    });
    /* The 6" pad upgrade (padupgrade.js) is part of the quote's price the same
       way it is in applyAdjustments: on while the pad is neither comped nor
       re-priced by hand. */
    let upgradeTotal = 0;
    nextList.forEach((a) => {
      if (!a || a.kind !== "upgrade" || a.id !== PAD6_ID) return;
      const amt = Math.round(Number(a.amount));
      if (!(amt > 0) || priceOf[a.item] == null) return;
      if (nextList.some((x) => x && x.item === a.item && (x.kind === "comp" || x.kind === "override"))) return;
      upgradeTotal += amt;
    });
    let running = quoted + addTotal + upgradeTotal - compTotal;
    if (running < 0) running = 0;
    const afterComps = running;
    nextList.forEach((a) => {
      if (a && a.kind === "percent") {
        const v = Number(a.value);
        if (Number.isFinite(v)) running += afterComps * (v / 100);
      }
    });
    nextList.forEach((a) => {
      if (a && a.kind === "amount") {
        const v = Number(a.value);
        if (Number.isFinite(v)) running += v;
      }
    });
    if (running < 0) running = 0;
    effective = money2(running);
  }
  await env.DB.prepare(
    "UPDATE submissions SET adjustments = ?, effective_price = ?, adjustments_updated_at = ? WHERE id = ?"
  ).bind(
    nextList.length ? JSON.stringify(nextList) : null,
    effective,
    new Date().toISOString(),
    sub.id
  ).run();
  return { adjustments: nextList, effective_price: effective };
}

async function maybeNote(env, customerId, text) {
  if (!customerId || !text) return;
  try {
    await env.DB.prepare("INSERT INTO notes (customer_id, text, created_at) VALUES (?,?,?)")
      .bind(customerId, text, new Date().toISOString()).run();
  } catch (e) {}
}

export function describePackage(items, percent, local) {
  const bits = (items || []).map((it) => (it.label || it.item) + " included free ($" + Math.round(it.amount) + ")");
  const pct = Number(percent);
  if (Number.isFinite(pct) && pct !== 0) bits.push(Math.abs(pct) + "% off");
  if (local && (local.apply || local.wanted)) {
    bits.push("local job 2% off" + (local.reason ? " (" + local.reason + ")" : ""));
  }
  return bits.join(" and ") || "no partner incentive";
}

export async function handlePartnerIncentiveRoutes(request, env, origin, path, method, ctx) {
  path = String(path || "").split("?")[0];
  const { team, sess, json, sharedCustomer, sharedSubmission, readBody } = ctx;
  const actor = actorOf(sess);

  const getOne = path.match(/^\/portal\/partner\/leads\/(\d+)\/incentives$/);
  if (getOne && method === "GET") {
    const c = await sharedCustomer(env, team, Number(getOne[1]));
    if (!c) return json({ error: "Forbidden" }, 403, origin);
    const url = new URL(request.url);
    const sid = Number(url.searchParams.get("submission_id") || url.searchParams.get("id"));
    return incentiveGet(env, origin, c, sid, json, team, sharedSubmission);
  }

  const preview = path.match(/^\/portal\/partner\/leads\/(\d+)\/incentives\/preview$/);
  if (preview && method === "POST") {
    const c = await sharedCustomer(env, team, Number(preview[1]));
    if (!c) return json({ error: "Forbidden" }, 403, origin);
    const body = await readBody(request);
    return incentivePreviewOrApply(env, origin, c, body, json, actor, team, "preview", sharedSubmission);
  }
  const apply = path.match(/^\/portal\/partner\/leads\/(\d+)\/incentives\/apply$/);
  if (apply && method === "POST") {
    const c = await sharedCustomer(env, team, Number(apply[1]));
    if (!c) return json({ error: "Forbidden" }, 403, origin);
    const body = await readBody(request);
    return incentivePreviewOrApply(env, origin, c, body, json, actor, team, "apply", sharedSubmission);
  }
  /* The 6" concrete pad upgrade: an upsell the partner can add to (or take off)
     a quote of their own team that is still open. The figures are the server's
     (index.js setPadUpgrade); the caller only says on or off. */
  const padUp = path.match(/^\/portal\/partner\/leads\/(\d+)\/incentives\/pad-upgrade$/);
  if (padUp && method === "POST") {
    const c = await sharedCustomer(env, team, Number(padUp[1]));
    if (!c) return json({ error: "Forbidden" }, 403, origin);
    const body = await readBody(request);
    const gate = await loadSharedSub(env, team, c, body && body.submission_id, sharedSubmission);
    if (gate.error) return json({ error: gate.error }, gate.status, origin);
    const lock = await incentiveLockReason(env, gate.sub);
    if (lock) return json({ error: "This quote is already signed or billed, so the upgrade can't be changed here. Ask the office.", code: "partner_incentive_locked", locked: lock }, 409, origin);
    if (!ctx.setPadUpgrade) return json({ error: "Not available" }, 501, origin);
    const on = body && (body.on === true || body.on === "true" || body.on === 1);
    const r = await ctx.setPadUpgrade(env, gate.sub.id, !!on, "partner: " + (actor && actor.name ? actor.name : "team"));
    if (r.error) return json({ error: r.error }, r.status || 400, origin);
    return json(r, 200, origin);
  }
  const reqPath = path.match(/^\/portal\/partner\/leads\/(\d+)\/incentives\/request$/);
  if (reqPath && method === "POST") {
    const c = await sharedCustomer(env, team, Number(reqPath[1]));
    if (!c) return json({ error: "Forbidden" }, 403, origin);
    const body = await readBody(request);
    return incentiveRequest(env, origin, c, body, json, actor, team, sharedSubmission);
  }
  return null;
}

async function loadSharedSub(env, team, customer, submissionId, sharedSubmission) {
  const sid = Number(submissionId);
  if (!sid) return { error: "submission_id required", status: 400 };
  const sub = (team && sharedSubmission)
    ? await sharedSubmission(env, team, sid, customer.id)
    : await env.DB.prepare(
        "SELECT id, customer_id, status, details, adjustments, price_adjustment, adjustment_note, created_at FROM submissions WHERE id = ? AND customer_id = ?"
      ).bind(sid, customer.id).first();
  if (!sub) return { error: "Forbidden", status: 403 };
  return { sub };
}

async function incentiveGet(env, origin, customer, submissionId, json, team, sharedSubmission) {
  await ensurePartnerIncentiveTables(env);
  let sub = null;
  if (submissionId) {
    const gate = await loadSharedSub(env, team, customer, submissionId, sharedSubmission);
    if (gate.error) return json({ error: gate.error }, gate.status, origin);
    sub = gate.sub;
  } else {
    const { results } = await env.DB.prepare(
      "SELECT id, customer_id, status, details, adjustments, created_at FROM submissions WHERE customer_id = ? ORDER BY created_at DESC, id DESC LIMIT 1"
    ).bind(customer.id).all();
    sub = (results || [])[0] || null;
  }
  const details = sub ? parseIncentiveDetails(sub) : {};
  const redline = details.redline || null;
  if (sub) await ensureAutoLocalJobDiscount(env, customer, sub);
  const existing = sub ? parseAdjustmentsField(sub.adjustments) : [];
  const split = splitIncentiveAdjustments(existing);
  const currentFree = splitIncentiveAdjustments(existing, INCENTIVE_SCOPE_FREE).ours;
  const currentPercent = splitIncentiveAdjustments(existing, INCENTIVE_SCOPE_PERCENT).ours;
  const { results: requests } = sub
    ? await env.DB.prepare(
        "SELECT * FROM partner_incentive_requests WHERE submission_id = ? ORDER BY id DESC"
      ).bind(sub.id).all()
    : { results: [] };
  const lockReason = sub ? await incentiveLockReason(env, sub) : null;
  const local = lockReason ? lockedLocalStatus(lockReason) : await localJobEligibility(env, customer, sub);
  return json({
    ok: true,
    locked: lockReason || null,
    caps: {
      freeCap: PARTNER_INCENTIVE_FREE_CAP,
      freeItemMax: FREE_ITEM_CAP,
      freeItemMessage: FREE_ITEM_MESSAGE,
      percentCap: PARTNER_INCENTIVE_PERCENT_CAP,
      localPercent: LOCAL_JOB_PERCENT,
      localMaxMiles: LOCAL_JOB_MAX_MILES,
      localOrigin: LOGAN_ORIGIN.label,
      cashCheckSeparate: true,
      cashCheckLabel: "2.9",
      cashCheckAllowed: partnerAllowsCashCheck()
    },
    excluded_categories: INCENTIVE_EXCLUDED_CATEGORIES,
    catalog: publicCatalog(redline),
    on_quote: quoteItemsForIncentives(redline),
    math: INCENTIVE_MATH,
    local_job: local,
    current: split.ours,
    current_free: currentFree,
    current_percent: currentPercent,
    other_adjustments: split.kept.length,
    pad_upgrade: sub ? Object.assign(padUpgradeStatus(sub.details, existing), lockReason ? { locked: lockReason } : {}) : null,
    submission_id: sub ? sub.id : null,
    requests: (requests || []).map(shapeRequest),
    cash_check: {
      allowed: partnerAllowsCashCheck(),
      percent_label: "2.9",
      not_in_caps: true,
      default_pay_by: "card"
    }
  }, 200, origin);
}

function shapeRequest(row) {
  let payload = null, approved = null;
  try { payload = row.payload ? JSON.parse(row.payload) : null; } catch (e) {}
  try { approved = row.approved_payload ? JSON.parse(row.approved_payload) : null; } catch (e) {}
  return {
    id: row.id,
    submission_id: row.submission_id,
    customer_id: row.customer_id,
    status: row.status,
    created_at: row.created_at,
    actor_name: row.actor_name,
    actor_role: row.actor_role,
    scope: row.scope || (payload && payload.scope) || null,
    payload,
    approved_payload: approved,
    reviewed_at: row.reviewed_at,
    reviewed_by: row.reviewed_by,
    review_note: row.review_note
  };
}

export async function incentivePreviewOrApply(env, origin, customer, body, json, actor, team, mode, sharedSubmission) {
  await ensurePartnerIncentiveTables(env);
  const gate = await loadSharedSub(env, team, customer, body && body.submission_id, sharedSubmission);
  if (gate.error) return json({ error: gate.error }, gate.status, origin);
  if (mode === "apply") {
    const lock = await incentiveLockReason(env, gate.sub);
    if (lock) return json({ error: incentiveLockMessage(lock), code: "partner_incentive_locked", locked: lock }, 409, origin);
  }
  const ev = await evaluateBody(env, customer, gate.sub, body);
  if (ev.resolved.errors.length) {
    return json({ error: ev.resolved.errors[0], errors: ev.resolved.errors, code: ev.resolved.error_code || "partner_incentive_invalid" }, 400, origin);
  }
  if (!(ev.resolved.items.length || (Number(ev.percent) !== 0) || ev.localWanted)) {
    if (mode === "apply" && body && body.clear) {
      const existing = parseAdjustmentsField(gate.sub.adjustments);
      const clearScope = ev.scope || body.scope || null;
      const next = splitIncentiveAdjustments(existing, clearScope).kept;
      gate.sub.adjustments = next.length ? JSON.stringify(next) : null;
      const written = await writeMergedAdjustments(env, gate.sub, next);
      await logIncentiveEvent(env, {
        actor_role: actor.role, actor_name: actor.name, actor_id: actor.id, team,
        customer_id: customer.id, submission_id: gate.sub.id, action: "remove",
        details: { previous: splitIncentiveAdjustments(existing).ours }
      });
      /* In-range local 2% is automatic and comes back after a percent clear. */
      const ensured = await ensureAutoLocalJobDiscount(env, customer, Object.assign({}, gate.sub, { adjustments: written.adjustments ? JSON.stringify(written.adjustments) : null }));
      return json({ ok: true, cleared: true, ...written, local_job: ensured.local, adjustments: ensured.adjustments.length ? ensured.adjustments : written.adjustments }, 200, origin);
    }
    return json({ error: "Choose a free item, a percent off, or the local-job 2%", code: "partner_incentive_empty" }, 400, origin);
  }
  const adjustments = incentiveAdjustmentsFrom(ev.resolved.items, ev.percent, ev.note, ev.local);
  const existing = parseAdjustmentsField(gate.sub.adjustments);
  const next = splitIncentiveAdjustments(existing, ev.scope).kept.concat(adjustments);
  const bd = ev.redline ? quoteLines(ev.redline, next) : null;
  const payload = {
    preview: true,
    within_caps: ev.caps.withinCaps,
    caps: ev.caps,
    scope: ev.scope,
    items: ev.resolved.items,
    percent: ev.percent,
    local_job: ev.local,
    adjustments,
    total: bd ? bd.total : null,
    lines: bd && bd.discounts ? bd.discounts : [],
    cash_check_not_in_caps: true
  };
  if (mode === "preview") {
    await logIncentiveEvent(env, {
      actor_role: actor.role, actor_name: actor.name, actor_id: actor.id, team,
      customer_id: customer.id, submission_id: gate.sub.id, action: "preview",
      details: { scope: ev.scope, caps: ev.caps, items: ev.resolved.items, percent: ev.percent, local_job: ev.local }
    });
    return json({ ok: true, ...payload }, 200, origin);
  }
  if (!ev.caps.withinCaps) {
    const overFree = ev.scope === INCENTIVE_SCOPE_FREE && ev.caps.freeOver > 0;
    const overPct = ev.scope === INCENTIVE_SCOPE_PERCENT && ev.caps.percentOver > 0;
    const overCap = overFree || overPct;
    const msg = overFree
      ? "This goes beyond the $250 free-item cap, so it needs approval before it can be applied."
      : overPct
        ? "This goes beyond the 5% cap, so it needs approval before it can be applied."
        : (ev.localStatus && ev.localStatus.message) || "The local 2% is not auto-approved for this job. You can request approval instead.";
    return json({
      error: msg,
      code: overCap ? "partner_incentive_needs_approval" : "partner_incentive_local_needs_approval",
      ...payload
    }, 403, origin);
  }
  const written = await writeMergedAdjustments(env, gate.sub, next);
  await logIncentiveEvent(env, {
    actor_role: actor.role, actor_name: actor.name, actor_id: actor.id, team,
    customer_id: customer.id, submission_id: gate.sub.id, action: "apply",
    details: { scope: ev.scope, caps: ev.caps, items: ev.resolved.items, percent: ev.percent, local_job: ev.local, adjustments }
  });
  await maybeNote(env, customer.id,
    "Partner incentive applied on quote #" + gate.sub.id + ": " + describePackage(ev.resolved.items, ev.percent, ev.local) + ".");
  return json({ ok: true, applied: true, within_caps: true, scope: ev.scope, caps: ev.caps, items: ev.resolved.items, percent: ev.percent, local_job: ev.local, ...written, total: payload.total }, 200, origin);
}

export async function incentiveRequest(env, origin, customer, body, json, actor, team, sharedSubmission) {
  await ensurePartnerIncentiveTables(env);
  const gate = await loadSharedSub(env, team, customer, body && body.submission_id, sharedSubmission);
  if (gate.error) return json({ error: gate.error }, gate.status, origin);
  {
    const lock = await incentiveLockReason(env, gate.sub);
    if (lock) return json({ error: incentiveLockMessage(lock), code: "partner_incentive_locked", locked: lock }, 409, origin);
  }
  const ev = await evaluateBody(env, customer, gate.sub, body);
  if (ev.resolved.errors.length) {
    return json({ error: ev.resolved.errors[0], errors: ev.resolved.errors, code: ev.resolved.error_code || "partner_incentive_invalid" }, 400, origin);
  }
  if (ev.caps.withinCaps) {
    return json({
      error: ev.scope === INCENTIVE_SCOPE_FREE
        ? "This is already within the $250 free-item cap, so it can be applied without approval."
        : "This is already within the auto-approval limits for percent discounts, so it can be applied without approval.",
      code: "partner_incentive_within_caps",
      caps: ev.caps,
      items: ev.resolved.items,
      percent: ev.percent,
      local_job: ev.local
    }, 400, origin);
  }
  if (!ev.scope) {
    return json({ error: "Choose a free item or a percent off", code: "partner_incentive_empty" }, 400, origin);
  }
  const pending = await env.DB.prepare(
    "SELECT id FROM partner_incentive_requests WHERE submission_id = ? AND status = 'pending' AND (scope = ? OR scope IS NULL) LIMIT 1"
  ).bind(gate.sub.id, ev.scope).first();
  if (pending) {
    return json({ error: ev.scope === INCENTIVE_SCOPE_FREE
      ? "This quote already has a free-item incentive request waiting for approval."
      : "This quote already has a percent-discount incentive request waiting for approval.",
      code: "partner_incentive_pending", request_id: pending.id, scope: ev.scope }, 409, origin);
  }
  const payload = {
    scope: ev.scope,
    free: ev.scope === INCENTIVE_SCOPE_FREE ? ev.resolved.items : [],
    percent: ev.scope === INCENTIVE_SCOPE_PERCENT ? ev.percent : 0,
    note: ev.note || "",
    caps: ev.caps,
    local_job: ev.scope === INCENTIVE_SCOPE_PERCENT ? ev.localWanted : false,
    local_reason: ev.scope === INCENTIVE_SCOPE_PERCENT ? ev.localReason : "",
    local: ev.localStatus
  };
  const now = new Date().toISOString();
  const ins = await env.DB.prepare(
    `INSERT INTO partner_incentive_requests
      (created_at, customer_id, submission_id, team, actor_role, actor_name, actor_id, payload, status, scope)
     VALUES (?,?,?,?,?,?,?,?,?,?)`
  ).bind(now, customer.id, gate.sub.id, team || null, actor.role, actor.name, actor.id, JSON.stringify(payload), "pending", ev.scope).run();
  const id = (ins && ins.meta && (ins.meta.last_row_id || ins.meta.lastRowId)) || null;
  const row = await env.DB.prepare("SELECT * FROM partner_incentive_requests WHERE submission_id = ? AND created_at = ? ORDER BY id DESC").bind(gate.sub.id, now).first()
    || (id ? await env.DB.prepare("SELECT * FROM partner_incentive_requests WHERE id = ?").bind(id).first() : null);
  const requestId = row ? row.id : id;
  await logIncentiveEvent(env, {
    actor_role: actor.role, actor_name: actor.name, actor_id: actor.id, team,
    customer_id: customer.id, submission_id: gate.sub.id, request_id: requestId,
    action: "request", details: payload
  });
  await maybeNote(env, customer.id,
    "Partner incentive approval requested on quote #" + gate.sub.id + ": " + describePackage(ev.resolved.items, ev.percent, ev.local)
      + " (needs approval).");
  return json({ ok: true, requested: true, request: row ? shapeRequest(row) : { id: requestId, status: "pending", payload }, caps: ev.caps }, 200, origin);
}

export async function listIncentiveRequests(env, { status, customerId } = {}) {
  await ensurePartnerIncentiveTables(env);
  let sql = "SELECT * FROM partner_incentive_requests";
  const args = [];
  const where = [];
  if (status) { where.push("status = ?"); args.push(status); }
  if (customerId) { where.push("customer_id = ?"); args.push(Number(customerId)); }
  if (where.length) sql += " WHERE " + where.join(" AND ");
  sql += " ORDER BY id DESC LIMIT 200";
  const stmt = env.DB.prepare(sql);
  const { results } = args.length ? await stmt.bind(...args).all() : await stmt.all();
  return (results || []).map(shapeRequest);
}

export async function reviewIncentiveRequest(env, requestId, { approve, note, actor, payload: overridePayload }) {
  await ensurePartnerIncentiveTables(env);
  const row = await env.DB.prepare("SELECT * FROM partner_incentive_requests WHERE id = ?").bind(Number(requestId)).first();
  if (!row) return { error: "Not found", status: 404 };
  if (row.status !== "pending") return { error: "This request has already been reviewed", status: 409, request: shapeRequest(row) };
  const now = new Date().toISOString();
  const reviewer = (actor && (actor.name || actor.role)) || "admin";
  if (!approve) {
    await env.DB.prepare(
      "UPDATE partner_incentive_requests SET status = ?, reviewed_at = ?, reviewed_by = ?, review_note = ? WHERE id = ?"
    ).bind("denied", now, reviewer, note ? String(note).slice(0, 500) : null, row.id).run();
    await logIncentiveEvent(env, {
      actor_role: actor && actor.role, actor_name: reviewer, actor_id: actor && actor.id,
      customer_id: row.customer_id, submission_id: row.submission_id, request_id: row.id,
      action: "deny", details: { note: note || null }
    });
    await maybeNote(env, row.customer_id, "Partner incentive request #" + row.id + " on quote #" + row.submission_id + " was denied.");
    const updated = await env.DB.prepare("SELECT * FROM partner_incentive_requests WHERE id = ?").bind(row.id).first();
    return { ok: true, denied: true, request: shapeRequest(updated) };
  }
  let payload;
  try { payload = overridePayload || JSON.parse(row.payload || "null"); } catch (e) { payload = null; }
  if (!payload) return { error: "Could not read the requested incentive", status: 400 };
  const sub = await env.DB.prepare(
    "SELECT id, customer_id, status, details, adjustments, created_at FROM submissions WHERE id = ?"
  ).bind(row.submission_id).first();
  if (!sub || Number(sub.customer_id) !== Number(row.customer_id)) {
    return { error: "That quote is no longer on file", status: 404 };
  }
  const lockedNow = await incentiveLockReason(env, sub);
  if (lockedNow) return { error: incentiveLockMessage(lockedNow), code: "partner_incentive_locked", status: 409 };
  const customer = await env.DB.prepare("SELECT * FROM customers WHERE id = ?").bind(row.customer_id).first();
  const ev = await evaluateBody(env, customer || { id: row.customer_id }, sub, {
    scope: payload.scope || row.scope || null,
    free: payload.free,
    percent: payload.percent,
    note: payload.note,
    local_job: payload.local_job,
    local_reason: payload.local_reason,
    submission_id: sub.id
  }, { approved: true });
  if (ev.resolved.errors.length) return { error: ev.resolved.errors[0], errors: ev.resolved.errors, status: 400 };
  const adjustments = incentiveAdjustmentsFrom(ev.resolved.items, ev.percent, ev.note || "Approved partner incentive", ev.local);
  const existing = parseAdjustmentsField(sub.adjustments);
  const next = splitIncentiveAdjustments(existing, ev.scope).kept.concat(adjustments);
  const written = await writeMergedAdjustments(env, sub, next);
  const approvedPayload = { free: ev.resolved.items, percent: ev.percent, note: ev.note || "", caps: ev.caps, local_job: ev.localWanted, local_reason: ev.localReason, local: ev.local };
  await env.DB.prepare(
    "UPDATE partner_incentive_requests SET status = ?, reviewed_at = ?, reviewed_by = ?, review_note = ?, approved_payload = ? WHERE id = ?"
  ).bind("approved", now, reviewer, note ? String(note).slice(0, 500) : null, JSON.stringify(approvedPayload), row.id).run();
  await logIncentiveEvent(env, {
    actor_role: actor && actor.role, actor_name: reviewer, actor_id: actor && actor.id,
    customer_id: row.customer_id, submission_id: row.submission_id, request_id: row.id,
    action: "approve", details: approvedPayload
  });
  await maybeNote(env, row.customer_id,
    "Partner incentive request #" + row.id + " approved on quote #" + row.submission_id + " only: " + describePackage(ev.resolved.items, ev.percent, ev.local) + ".");
  const updated = await env.DB.prepare("SELECT * FROM partner_incentive_requests WHERE id = ?").bind(row.id).first();
  return { ok: true, approved: true, request: shapeRequest(updated), ...written };
}

export async function handleAdminIncentiveRoutes(request, env, origin, path, method, ctx) {
  path = String(path || "").split("?")[0];
  const { json, sess } = ctx;
  const actor = actorOf(sess);
  const url = new URL(request.url);

  if (path === "/admin/incentive-requests" && method === "GET") {
    if (!actor.owner) return json({ error: "Forbidden" }, 403, origin);
    const list = await listIncentiveRequests(env, {
      status: url.searchParams.get("status") || "pending",
      customerId: url.searchParams.get("customer_id")
    });
    return json({ ok: true, requests: list }, 200, origin);
  }
  const review = path.match(/^\/admin\/incentive-requests\/(\d+)\/(approve|deny)$/);
  if (review && method === "POST") {
    if (!actor.owner) return json({ error: "Forbidden" }, 403, origin);
    let body = {};
    try { body = await request.json(); } catch (e) { body = {}; }
    const out = await reviewIncentiveRequest(env, Number(review[1]), {
      approve: review[2] === "approve",
      note: body.note,
      actor,
      payload: body.payload
    });
    if (out.error) return json({ error: out.error, code: out.code, request: out.request, errors: out.errors }, out.status || 400, origin);
    return json(out, 200, origin);
  }

  const getC = path.match(/^\/admin\/customers\/(\d+)\/incentives$/);
  if (getC && method === "GET") {
    const customer = await env.DB.prepare("SELECT * FROM customers WHERE id = ?").bind(Number(getC[1])).first();
    if (!customer) return json({ error: "Not found" }, 404, origin);
    return incentiveGet(env, origin, customer, Number(url.searchParams.get("submission_id") || 0), json, null, null);
  }
  const prev = path.match(/^\/admin\/customers\/(\d+)\/incentives\/preview$/);
  const app = path.match(/^\/admin\/customers\/(\d+)\/incentives\/apply$/);
  const reqp = path.match(/^\/admin\/customers\/(\d+)\/incentives\/request$/);
  const m = prev || app || reqp;
  if (m && method === "POST") {
    const customer = await env.DB.prepare("SELECT * FROM customers WHERE id = ?").bind(Number(m[1])).first();
    if (!customer) return json({ error: "Not found" }, 404, origin);
    let body = {};
    try { body = await request.json(); } catch (e) { body = {}; }
    const mode = prev ? "preview" : app ? "apply" : "request";
    if (mode === "request") return incentiveRequest(env, origin, customer, body, json, actor, null);
    return incentivePreviewOrApply(env, origin, customer, body, json, actor, null, mode);
  }
  return null;
}

