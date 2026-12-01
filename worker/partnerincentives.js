/* Partner (and limited sales) incentives.
 *
 * Confirmed allow-list, both enabled: planter boxes (flower boxes), window
 * shutters, and vents. Up to $250 of regular-price free items PLUS up to 5%
 * off, on a single quote. Cash/check 2.9% is separate and not counted in
 * those caps. Anything beyond either cap is stored as a request for Nando
 * to approve or deny; an approval applies to that quote only.
 *
 * Proposed small add-ons stay in the config with enabled: false until Nando
 * turns them on. Off-list items cannot be applied even with an approval.
 *
 * Prices come from the quote line when the item is already on the design,
 * otherwise from the official SELL table (with the same shipped defaults
 * the pricing engine uses). Nothing here invents a price.
 */

import { SELL } from "./pricing.js";
import { quoteLines, withIncentiveAdds, compItemPrices } from "./quotelines.js";

export const PARTNER_INCENTIVE_FREE_CAP = 250;
export const PARTNER_INCENTIVE_PERCENT_CAP = 5;
export const PARTNER_INCENTIVE_SOURCE = "partner_incentive";

/* Cash/check 2.9% (card uplift reversed) may be chosen on a partner/sales
 * invoice or recorded payment. It is not an incentive and is not capped.
 * Default invoice pay_by stays "card" unless they explicitly choose cash,
 * check, or bank — we do not silently default to bank. */
export const PARTNER_CASH_CHECK_ALLOWED = true;

export function partnerAllowsCashCheck() {
  return PARTNER_CASH_CHECK_ALLOWED === true;
}

/* Official catalog names match worker/pricing.js SELL.options. */
export const PARTNER_INCENTIVE_ITEMS = Object.freeze([
  Object.freeze({ key: "flowerboxes", label: "Planter boxes (flower boxes)", catalog: "Flowerboxes", unit: 90, per: "window", enabled: true, group: "confirmed" }),
  Object.freeze({ key: "shutters", label: "Window shutters", catalog: "Shutters", unit: 60, per: "shed", enabled: true, group: "confirmed" }),
  Object.freeze({ key: "gable_vent", label: "Gable/wall vent (16×8)", catalog: "8x16 Gable/Wall Vent", unit: 30, per: "each", enabled: true, group: "confirmed" }),
  Object.freeze({ key: "ridge_vent", label: "Roof ridge vent", catalog: "Roof Ridge Vent", unit: 15, per: "linft", enabled: true, group: "confirmed" }),
  Object.freeze({ key: "roof_vent", label: "Roof vent", catalog: "Roof Vent", unit: 53, per: "each", enabled: true, group: "confirmed" }),
  /* Proposed, OFF until Nando confirms. */
  Object.freeze({ key: "skylight", label: "Skylight", catalog: "Skylight", unit: 184, per: "each", enabled: false, group: "proposed" }),
  Object.freeze({ key: "stat_ladder", label: "Stationary ladder", catalog: "Stationary Ladder", unit: 105, per: "each", enabled: false, group: "proposed" }),
  Object.freeze({ key: "ramp", label: "Ramp", catalog: "Ramp", unit: 200, per: "each", enabled: false, group: "proposed" }),
  Object.freeze({ key: "exterior_light", label: "Exterior light", catalog: "Exterior Light", unit: 150, per: "each", enabled: false, group: "proposed" })
]);

export function incentiveItemByKey(key) {
  return PARTNER_INCENTIVE_ITEMS.find((i) => i.key === String(key || "")) || null;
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

export function isPartnerIncentiveAdj(a) {
  return !!(a && a.source === PARTNER_INCENTIVE_SOURCE);
}

function money2(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

export function catalogUnitPrice(key) {
  const def = incentiveItemByKey(key);
  if (!def) return 0;
  try {
    if (def.per === "linft") {
      const r = SELL && SELL.options && SELL.options.perLinFt && SELL.options.perLinFt[def.catalog];
      if (r != null && isFinite(Number(r))) return money2(r);
    } else {
      const flat = SELL && SELL.options && SELL.options.flat;
      if (flat && def.catalog && flat[def.catalog] != null && isFinite(Number(flat[def.catalog]))) {
        return money2(flat[def.catalog]);
      }
      const elec = SELL && SELL.electrical;
      if (elec && def.catalog && elec[def.catalog] != null && isFinite(Number(elec[def.catalog]))) {
        return money2(elec[def.catalog]);
      }
    }
  } catch (e) {}
  return money2(def.unit);
}

function windowCount(redline, details) {
  const rl = redline || {};
  if (Array.isArray(rl.windowsData) && rl.windowsData.length) return rl.windowsData.length;
  if (Array.isArray(rl.windowSellLines) && rl.windowSellLines.length) return rl.windowSellLines.length;
  const cfg = (details && details.config) || {};
  if (Array.isArray(cfg.windows) && cfg.windows.length) return cfg.windows.length;
  return 1;
}

function ridgeFeet(redline, details) {
  const rl = redline || {};
  const cfg = (details && details.config) || {};
  const n = Number(rl.L || rl.Df || cfg.l || cfg.L || 0);
  return n > 0 ? Math.ceil(n) : 0;
}

function existingLineForKey(redline, key) {
  const prices = compItemPrices(redline || {});
  for (const name of Object.keys(prices)) {
    if (incentiveKeyFromLineName(name) === key) {
      return { name, amount: money2(prices[name]) };
    }
  }
  return null;
}

export function addedLineName(key, qty, unit) {
  const def = incentiveItemByKey(key);
  const q = Math.max(1, Number(qty) || 1);
  if (key === "shutters") return "Shutters";
  if (key === "flowerboxes") return "Flowerboxes \u00d7" + q;
  if (key === "gable_vent") return "Gable/Wall Vent 16x8 \u00d7" + q;
  if (key === "roof_vent") return q > 1 ? "Roof Vent \u00d7" + q : "Roof Vent";
  if (key === "ridge_vent") return "Roof Ridge Vent " + q + " ft \u00d7 $" + (unit != null ? unit : catalogUnitPrice(key));
  if (def) return q > 1 ? def.catalog + " \u00d7" + q : def.catalog;
  return key;
}

function defaultQty(key, redline, details) {
  const def = incentiveItemByKey(key);
  if (!def) return 1;
  if (def.per === "window") return windowCount(redline, details);
  if (def.per === "linft") return ridgeFeet(redline, details) || 1;
  if (def.per === "shed") return 1;
  return 1;
}

/* Resolve a partner's free-item request against this quote's regular prices. */
export function resolveIncentiveFree(redline, details, wanted) {
  const errors = [];
  const items = [];
  const seen = {};
  (Array.isArray(wanted) ? wanted : []).forEach((w, i) => {
    const key = String((w && (w.key || w.item)) || "");
    const def = incentiveItemByKey(key);
    if (!def) { errors.push("Unknown incentive item" + (key ? ": " + key : " at " + (i + 1))); return; }
    if (!def.enabled) { errors.push(def.label + " is not on the allowed list"); return; }
    if (seen[key]) { errors.push("Each item can only be included once"); return; }
    seen[key] = true;
    const existing = existingLineForKey(redline, key);
    const forceAdd = !!(w && w.add && !existing);
    const unit = catalogUnitPrice(key);
    if (existing && !forceAdd) {
      items.push({
        key, label: def.label, item: existing.name, amount: existing.amount,
        add: false, unit, qty: null, on_quote: true
      });
      return;
    }
    let qty = w && w.qty != null && w.qty !== "" ? Number(w.qty) : defaultQty(key, redline, details);
    if (!Number.isFinite(qty) || qty <= 0 || qty > 40) {
      errors.push("A quantity is needed for " + def.label);
      return;
    }
    qty = def.per === "linft" ? Math.ceil(qty) : Math.round(qty);
    if (def.per === "shed") qty = 1;
    const amount = money2(unit * qty);
    if (!(amount > 0)) { errors.push("No official price for " + def.label); return; }
    items.push({
      key, label: def.label, item: addedLineName(key, qty, unit), amount,
      add: true, unit, qty, on_quote: false
    });
  });
  return { items, errors };
}

export function incentiveCapsOf(items, percent) {
  const freeValue = money2((items || []).reduce((t, it) => t + Number(it.amount || 0), 0));
  const pct = Number(percent);
  const percentOff = Number.isFinite(pct) ? Math.abs(pct) : 0;
  const freeOver = money2(Math.max(0, freeValue - PARTNER_INCENTIVE_FREE_CAP));
  const percentOver = money2(Math.max(0, percentOff - PARTNER_INCENTIVE_PERCENT_CAP));
  return {
    freeValue,
    freeCap: PARTNER_INCENTIVE_FREE_CAP,
    freeOver,
    percentOff,
    percentCap: PARTNER_INCENTIVE_PERCENT_CAP,
    percentOver,
    withinCaps: freeOver <= 0 && percentOver <= 0,
    cashCheckSeparate: true,
    cashCheckLabel: "2.9"
  };
}

export function incentiveAdjustmentsFrom(items, percent, note) {
  const out = [];
  (items || []).forEach((it) => {
    const entry = {
      kind: "comp",
      item: it.item,
      source: PARTNER_INCENTIVE_SOURCE,
      note: note || "Partner incentive"
    };
    if (it.add) {
      entry.add = true;
      entry.amount = money2(it.amount);
    }
    out.push(entry);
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
  return out;
}

export function splitIncentiveAdjustments(list) {
  const all = Array.isArray(list) ? list : [];
  return {
    kept: all.filter((a) => !isPartnerIncentiveAdj(a)),
    ours: all.filter(isPartnerIncentiveAdj)
  };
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

function parseDetails(sub) {
  let details = {};
  try { details = sub && sub.details ? JSON.parse(sub.details) : {}; } catch (e) { details = {}; }
  return details && typeof details === "object" ? details : {};
}

function evaluateBody(sub, body) {
  const details = parseDetails(sub);
  const redline = details.redline || null;
  const wanted = (body && body.free) || (body && body.items) || [];
  const resolved = resolveIncentiveFree(redline, details, wanted);
  let percent = 0;
  if (body && body.percent != null && body.percent !== "") {
    percent = Number(body.percent);
    if (!Number.isFinite(percent)) resolved.errors.push("Percent must be a number");
  }
  const note = body && body.note ? String(body.note).trim().slice(0, 200) : "";
  const caps = incentiveCapsOf(resolved.items, percent);
  return { details, redline, resolved, percent, note, caps };
}

function publicCatalog() {
  return PARTNER_INCENTIVE_ITEMS.map((i) => ({
    key: i.key,
    label: i.label,
    catalog: i.catalog,
    unit: catalogUnitPrice(i.key),
    per: i.per,
    enabled: i.enabled,
    group: i.group
  }));
}

export function quoteItemsForIncentives(redline) {
  const prices = compItemPrices(redline || {});
  const out = [];
  Object.keys(prices).forEach((name) => {
    const key = incentiveKeyFromLineName(name);
    if (!key) return;
    const def = incentiveItemByKey(key);
    out.push({
      key, label: def ? def.label : name, item: name,
      amount: money2(prices[name]), on_quote: true,
      enabled: !!(def && def.enabled)
    });
  });
  return out;
}

async function writeMergedAdjustments(env, sub, nextList) {
  const details = parseDetails(sub);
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
    let running = quoted + addTotal - compTotal;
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

function describePackage(items, percent) {
  const bits = (items || []).map((it) => it.label + " included free ($" + Math.round(it.amount) + ")");
  const pct = Number(percent);
  if (Number.isFinite(pct) && pct !== 0) bits.push(Math.abs(pct) + "% off");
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
  const details = sub ? parseDetails(sub) : {};
  const redline = details.redline || null;
  const existing = sub ? parseAdjustmentsField(sub.adjustments) : [];
  const split = splitIncentiveAdjustments(existing);
  const { results: requests } = sub
    ? await env.DB.prepare(
        "SELECT * FROM partner_incentive_requests WHERE submission_id = ? ORDER BY id DESC"
      ).bind(sub.id).all()
    : { results: [] };
  return json({
    ok: true,
    caps: {
      freeCap: PARTNER_INCENTIVE_FREE_CAP,
      percentCap: PARTNER_INCENTIVE_PERCENT_CAP,
      cashCheckSeparate: true,
      cashCheckLabel: "2.9",
      cashCheckAllowed: partnerAllowsCashCheck()
    },
    catalog: publicCatalog(),
    on_quote: quoteItemsForIncentives(redline),
    current: split.ours,
    other_adjustments: split.kept.length,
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
  const ev = evaluateBody(gate.sub, body);
  if (ev.resolved.errors.length) {
    return json({ error: ev.resolved.errors[0], errors: ev.resolved.errors, code: "partner_incentive_invalid" }, 400, origin);
  }
  if (!(ev.resolved.items.length || (Number(ev.percent) !== 0))) {
    if (mode === "apply" && body && body.clear) {
      const existing = parseAdjustmentsField(gate.sub.adjustments);
      const next = splitIncentiveAdjustments(existing).kept;
      const written = await writeMergedAdjustments(env, gate.sub, next);
      await logIncentiveEvent(env, {
        actor_role: actor.role, actor_name: actor.name, actor_id: actor.id, team,
        customer_id: customer.id, submission_id: gate.sub.id, action: "remove",
        details: { previous: splitIncentiveAdjustments(existing).ours }
      });
      return json({ ok: true, cleared: true, ...written }, 200, origin);
    }
    return json({ error: "Choose a free item or a percent off", code: "partner_incentive_empty" }, 400, origin);
  }
  const adjustments = incentiveAdjustmentsFrom(ev.resolved.items, ev.percent, ev.note);
  const existing = parseAdjustmentsField(gate.sub.adjustments);
  const next = splitIncentiveAdjustments(existing).kept.concat(adjustments);
  const bd = ev.redline ? quoteLines(ev.redline, next) : null;
  const payload = {
    preview: true,
    within_caps: ev.caps.withinCaps,
    caps: ev.caps,
    items: ev.resolved.items,
    percent: ev.percent,
    adjustments,
    total: bd ? bd.total : null,
    lines: bd && bd.discounts ? bd.discounts : [],
    cash_check_not_in_caps: true
  };
  if (mode === "preview") {
    await logIncentiveEvent(env, {
      actor_role: actor.role, actor_name: actor.name, actor_id: actor.id, team,
      customer_id: customer.id, submission_id: gate.sub.id, action: "preview",
      details: { caps: ev.caps, items: ev.resolved.items, percent: ev.percent }
    });
    return json({ ok: true, ...payload }, 200, origin);
  }
  if (!ev.caps.withinCaps) {
    return json({
      error: "This goes beyond the $250 free-item cap or the 5% cap, so it needs approval before it can be applied.",
      code: "partner_incentive_needs_approval",
      ...payload
    }, 403, origin);
  }
  const written = await writeMergedAdjustments(env, gate.sub, next);
  await logIncentiveEvent(env, {
    actor_role: actor.role, actor_name: actor.name, actor_id: actor.id, team,
    customer_id: customer.id, submission_id: gate.sub.id, action: "apply",
    details: { caps: ev.caps, items: ev.resolved.items, percent: ev.percent, adjustments }
  });
  await maybeNote(env, customer.id,
    "Partner incentive applied on quote #" + gate.sub.id + ": " + describePackage(ev.resolved.items, ev.percent) + ".");
  return json({ ok: true, applied: true, within_caps: true, caps: ev.caps, items: ev.resolved.items, percent: ev.percent, ...written, total: payload.total }, 200, origin);
}

export async function incentiveRequest(env, origin, customer, body, json, actor, team, sharedSubmission) {
  await ensurePartnerIncentiveTables(env);
  const gate = await loadSharedSub(env, team, customer, body && body.submission_id, sharedSubmission);
  if (gate.error) return json({ error: gate.error }, gate.status, origin);
  const ev = evaluateBody(gate.sub, body);
  if (ev.resolved.errors.length) {
    return json({ error: ev.resolved.errors[0], errors: ev.resolved.errors, code: "partner_incentive_invalid" }, 400, origin);
  }
  if (ev.caps.withinCaps) {
    return json({
      error: "This is already within the $250 and 5% caps, so it can be applied without approval.",
      code: "partner_incentive_within_caps",
      caps: ev.caps,
      items: ev.resolved.items,
      percent: ev.percent
    }, 400, origin);
  }
  const pending = await env.DB.prepare(
    "SELECT id FROM partner_incentive_requests WHERE submission_id = ? AND status = 'pending' LIMIT 1"
  ).bind(gate.sub.id).first();
  if (pending) {
    return json({ error: "This quote already has an incentive request waiting for approval.", code: "partner_incentive_pending", request_id: pending.id }, 409, origin);
  }
  const payload = {
    free: ev.resolved.items,
    percent: ev.percent,
    note: ev.note || "",
    caps: ev.caps
  };
  const now = new Date().toISOString();
  const ins = await env.DB.prepare(
    `INSERT INTO partner_incentive_requests
      (created_at, customer_id, submission_id, team, actor_role, actor_name, actor_id, payload, status)
     VALUES (?,?,?,?,?,?,?,?,?)`
  ).bind(now, customer.id, gate.sub.id, team || null, actor.role, actor.name, actor.id, JSON.stringify(payload), "pending").run();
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
    "Partner incentive approval requested on quote #" + gate.sub.id + ": " + describePackage(ev.resolved.items, ev.percent)
      + " (over the $250 / 5% cap).");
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
  const ev = evaluateBody(sub, { free: payload.free, percent: payload.percent, note: payload.note, submission_id: sub.id });
  if (ev.resolved.errors.length) return { error: ev.resolved.errors[0], errors: ev.resolved.errors, status: 400 };
  const adjustments = incentiveAdjustmentsFrom(ev.resolved.items, ev.percent, ev.note || "Approved partner incentive");
  const existing = parseAdjustmentsField(sub.adjustments);
  const next = splitIncentiveAdjustments(existing).kept.concat(adjustments);
  const written = await writeMergedAdjustments(env, sub, next);
  const approvedPayload = { free: ev.resolved.items, percent: ev.percent, note: ev.note || "", caps: ev.caps };
  await env.DB.prepare(
    "UPDATE partner_incentive_requests SET status = ?, reviewed_at = ?, reviewed_by = ?, review_note = ?, approved_payload = ? WHERE id = ?"
  ).bind("approved", now, reviewer, note ? String(note).slice(0, 500) : null, JSON.stringify(approvedPayload), row.id).run();
  await logIncentiveEvent(env, {
    actor_role: actor && actor.role, actor_name: reviewer, actor_id: actor && actor.id,
    customer_id: row.customer_id, submission_id: row.submission_id, request_id: row.id,
    action: "approve", details: approvedPayload
  });
  await maybeNote(env, row.customer_id,
    "Partner incentive request #" + row.id + " approved on quote #" + row.submission_id + " only: " + describePackage(ev.resolved.items, ev.percent) + ".");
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

export { describePackage };
