/* Pending line items / change orders on a job (SP-51).
 *
 * Staff add a description, a pre-tax amount, a taxable toggle (Utah 7.25%)
 * and an optional internal note. The row stays pending — it does not change
 * the job total, the quote PDF, or balances — until an admin applies it.
 * Applying appends a kind:"amount" adjustment (the same shape the existing
 * adjustments UI already uses for a named surcharge), so quoteLines, the
 * quote page, invoices and partner views all pick it up with no second path.
 * Edit and remove are allowed only while pending. Every action is written
 * to job_line_item_events.
 *
 * Roles: admin (owner) can create, edit, cancel and apply. The internal
 * sales role can create, edit and cancel pending rows on the CRM screens
 * they already use, but cannot apply — applying changes the price, and
 * sales accounts are already barred from changing prices/discounts.
 * Partner, builder and customer portals cannot use these endpoints.
 */

import { quoteLines, TAX_RATE } from "./quotelines.js";

const lineItemTablesReady = new WeakSet();
const DESC_MAX = 200;
const LINE_ITEM_NOTE_MAX = 500;
const AMOUNT_MAX = 1000000;

export async function ensureJobLineItemTables(env) {
  const binding = env && env.DB;
  if (!binding || lineItemTablesReady.has(binding)) return;
  const sql = [
    `CREATE TABLE IF NOT EXISTS job_line_items (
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
    )`,
    `CREATE INDEX IF NOT EXISTS idx_job_line_items_sub ON job_line_items(submission_id, status)`,
    `CREATE INDEX IF NOT EXISTS idx_job_line_items_cust ON job_line_items(customer_id)`,
    `CREATE TABLE IF NOT EXISTS job_line_item_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      line_item_id INTEGER NOT NULL,
      action TEXT NOT NULL,
      actor TEXT,
      actor_role TEXT,
      at TEXT NOT NULL,
      details TEXT
    )`,
    `CREATE INDEX IF NOT EXISTS idx_job_line_item_events_item ON job_line_item_events(line_item_id)`
  ];
  /* One prepared statement each. D1's exec() treats every LINE as its own
     statement, so a multi-line CREATE TABLE through exec() fails on D1. */
  for (const s of sql) await env.DB.prepare(s).run();
  lineItemTablesReady.add(binding);
}

export function actorName(who) {
  if (who && who.name) return String(who.name).trim().slice(0, 80);
  if (who && who.role === "sales") return "Advisor";
  return "Owner";
}
export function actorRole(who) {
  return who && who.role === "sales" ? "sales" : "admin";
}
function nowIso() { return new Date().toISOString(); }

export function parseLineItemFields(body) {
  const description = String(body && body.description != null ? body.description : "").trim().slice(0, DESC_MAX);
  if (!description) return { error: "A description is required." };
  const amount = Number(body && body.amount);
  if (!Number.isFinite(amount) || amount === 0) return { error: "Amount must be a non-zero number." };
  if (Math.abs(amount) > AMOUNT_MAX) return { error: "Amount is too large." };
  const taxable = body && body.taxable === false || body && body.taxable === 0 || body && body.taxable === "0" ? false : true;
  const note = String(body && body.note != null ? body.note : "").trim().slice(0, LINE_ITEM_NOTE_MAX) || null;
  return { description, amount: Math.round(amount * 100) / 100, taxable, note };
}

export function adjustmentFromItem(item) {
  const adj = {
    kind: "amount",
    value: Math.round(Number(item.amount) * 100) / 100,
    note: item.description,
    source: "line_item",
    line_item_id: Number(item.id)
  };
  if (!item.taxable) adj.taxable = false;
  return adj;
}

function rowToItem(r) {
  if (!r) return null;
  let applied = null;
  if (r.applied_adjustment) {
    try { applied = JSON.parse(r.applied_adjustment); } catch (e) { applied = null; }
  }
  return {
    id: r.id,
    submission_id: r.submission_id,
    customer_id: r.customer_id,
    description: r.description,
    amount: r.amount,
    taxable: r.taxable ? true : false,
    note: r.note || null,
    status: r.status,
    created_by: r.created_by || null,
    created_role: r.created_role || null,
    created_at: r.created_at,
    updated_by: r.updated_by || null,
    updated_at: r.updated_at || null,
    applied_by: r.applied_by || null,
    applied_at: r.applied_at || null,
    cancelled_by: r.cancelled_by || null,
    cancelled_at: r.cancelled_at || null,
    applied_adjustment: applied
  };
}

export function taxOn(amount, taxable) {
  const a = Math.round(Number(amount) * 100) / 100;
  if (!taxable) return { tax: 0, total: a };
  const tax = Math.round(a * TAX_RATE * 100) / 100;
  return { tax, total: Math.round((a + tax) * 100) / 100 };
}

/* Job totals from the live quote arithmetic, before and after adding
   these pending adjustments. Used so the apply confirmation matches
   what the quote and the bill will show, not a line-level estimate. */
export function totalsWith(redline, adjustments, extras) {
  const current = quoteLines(redline, adjustments || []);
  const nextList = (adjustments || []).concat(extras || []);
  const next = quoteLines(redline, nextList);
  return {
    current_total: current ? current.total : null,
    current_tax: current ? current.tax : null,
    new_total: next ? next.total : null,
    new_tax: next ? next.tax : null,
    add_total: current && next ? Math.round((next.total - current.total) * 100) / 100 : null,
    add_tax: current && next ? Math.round((next.tax - current.tax) * 100) / 100 : null
  };
}

function detailsOf(sub) {
  try { return JSON.parse(sub.details) || {}; } catch (e) { return {}; }
}

async function writeEvent(env, lineItemId, action, who, details) {
  await env.DB.prepare(
    "INSERT INTO job_line_item_events (line_item_id, action, actor, actor_role, at, details) VALUES (?,?,?,?,?,?)"
  ).bind(
    lineItemId,
    action,
    actorName(who),
    actorRole(who),
    nowIso(),
    details ? JSON.stringify(details) : null
  ).run();
}

export async function listEvents(env, lineItemId) {
  const { results } = await env.DB.prepare(
    "SELECT id, action, actor, actor_role, at, details FROM job_line_item_events WHERE line_item_id = ? ORDER BY id"
  ).bind(lineItemId).all();
  return (results || []).map((e) => {
    let details = null;
    if (e.details) { try { details = JSON.parse(e.details); } catch (err) { details = e.details; } }
    return { id: e.id, action: e.action, actor: e.actor, actor_role: e.actor_role, at: e.at, details };
  });
}

export async function listLineItemsForSubs(env, submissionIds) {
  await ensureJobLineItemTables(env);
  const ids = (submissionIds || []).map(Number).filter((n) => n > 0);
  if (!ids.length) return {};
  const ph = ids.map(() => "?").join(",");
  const { results } = await env.DB.prepare(
    "SELECT * FROM job_line_items WHERE submission_id IN (" + ph + ") ORDER BY id"
  ).bind(...ids).all();
  const out = {};
  ids.forEach((id) => { out[id] = []; });
  (results || []).forEach((r) => {
    const item = rowToItem(r);
    (out[item.submission_id] || (out[item.submission_id] = [])).push(item);
  });
  return out;
}

export async function attachLineItems(env, submissions, adjustmentsOf) {
  const bySub = await listLineItemsForSubs(env, (submissions || []).map((s) => s.id));
  for (const sub of submissions || []) {
    const items = bySub[sub.id] || [];
    const details = detailsOf(sub);
    const adjs = typeof adjustmentsOf === "function" ? adjustmentsOf(sub) : [];
    const pending = items.filter((i) => i.status === "pending");
    const extras = pending.map(adjustmentFromItem);
    const impact = (details.redline && extras.length) ? totalsWith(details.redline, adjs, extras) : null;
    items.forEach((i) => {
      if (i.status === "pending" && details.redline) {
        i.impact = totalsWith(details.redline, adjs, [adjustmentFromItem(i)]);
      }
    });
    sub.line_items = items;
    sub.pending_line_impact = impact;
  }
}

async function getItem(env, id) {
  await ensureJobLineItemTables(env);
  return env.DB.prepare("SELECT * FROM job_line_items WHERE id = ?").bind(id).first();
}

export async function createLineItem(env, sub, fields, who) {
  await ensureJobLineItemTables(env);
  const at = nowIso();
  const res = await env.DB.prepare(
    "INSERT INTO job_line_items (submission_id, customer_id, description, amount, taxable, note, status, created_by, created_role, created_at) VALUES (?,?,?,?,?,?,?,?,?,?)"
  ).bind(
    sub.id, sub.customer_id, fields.description, fields.amount,
    fields.taxable ? 1 : 0, fields.note, "pending",
    actorName(who), actorRole(who), at
  ).run();
  const id = res && res.meta && res.meta.last_row_id;
  await writeEvent(env, id, "created", who, {
    description: fields.description, amount: fields.amount, taxable: fields.taxable, note: fields.note
  });
  return rowToItem(await getItem(env, id));
}

export async function updateLineItem(env, row, fields, who) {
  if (row.status !== "pending") return { error: "Only a pending line item can be edited.", status: 409 };
  const at = nowIso();
  await env.DB.prepare(
    "UPDATE job_line_items SET description = ?, amount = ?, taxable = ?, note = ?, updated_by = ?, updated_at = ? WHERE id = ?"
  ).bind(fields.description, fields.amount, fields.taxable ? 1 : 0, fields.note, actorName(who), at, row.id).run();
  await writeEvent(env, row.id, "edited", who, {
    before: { description: row.description, amount: row.amount, taxable: !!row.taxable, note: row.note || null },
    after: { description: fields.description, amount: fields.amount, taxable: fields.taxable, note: fields.note }
  });
  return { item: rowToItem(await getItem(env, row.id)) };
}

export async function cancelLineItem(env, row, who) {
  if (row.status !== "pending") return { error: "Only a pending line item can be removed.", status: 409 };
  const at = nowIso();
  await env.DB.prepare(
    "UPDATE job_line_items SET status = 'cancelled', cancelled_by = ?, cancelled_at = ? WHERE id = ?"
  ).bind(actorName(who), at, row.id).run();
  await writeEvent(env, row.id, "cancelled", who, {
    description: row.description, amount: row.amount, taxable: !!row.taxable
  });
  return { item: rowToItem(await getItem(env, row.id)) };
}

/* Append the amount adjustment, recompute effective_price, mark applied.
   deps: { adjustmentsOf, validateAdjustments, applyAdjustments, quoteLinesForBuild? } */
export async function applyLineItem(env, row, sub, who, deps) {
  if (row.status !== "pending") return { error: "This line item has already been " + row.status + ".", status: 409 };
  const existing = (deps.adjustmentsOf(sub) || []).slice();
  if (existing.some((a) => a && a.source === "line_item" && Number(a.line_item_id) === Number(row.id))) {
    return { error: "This line item is already on the job.", status: 409 };
  }
  const adj = adjustmentFromItem(row);
  const next = existing.concat([adj]);
  const v = deps.validateAdjustments(next);
  if (v.error) return { error: v.error, status: 400 };
  const details = detailsOf(sub);
  let quoted = details.quotedPrice != null ? Number(details.quotedPrice) : null;
  const redline = details.redline || null;
  let effective = null;
  if (v.list.length && quoted != null && Number.isFinite(quoted)) {
    effective = deps.applyAdjustments(quoted, v.list, deps.compItemsFromRedline
      ? deps.compItemsFromRedline(redline, v.list) : []).adjusted;
  }
  const at = nowIso();
  await env.DB.prepare(
    "UPDATE submissions SET adjustments = ?, effective_price = ?, price_adjustment = NULL, adjustment_note = NULL, adjustments_updated_at = ? WHERE id = ?"
  ).bind(JSON.stringify(v.list), effective, at, sub.id).run();
  await env.DB.prepare(
    "UPDATE job_line_items SET status = 'applied', applied_by = ?, applied_at = ?, applied_adjustment = ? WHERE id = ?"
  ).bind(actorName(who), at, JSON.stringify(adj), row.id).run();
  const before = redline ? quoteLines(redline, existing) : null;
  const after = redline ? quoteLines(redline, v.list) : null;
  await writeEvent(env, row.id, "applied", who, {
    adjustment: adj,
    current_total: before && before.total,
    new_total: after && after.total,
    effective_price: effective
  });
  return {
    item: rowToItem(await getItem(env, row.id)),
    adjustments: v.list,
    effective_price: effective,
    totals: {
      current_total: before && before.total,
      new_total: after && after.total,
      current_tax: before && before.tax,
      new_tax: after && after.tax
    }
  };
}

export async function eventsForItem(env, id) {
  return listEvents(env, id);
}
