/* SCHEDULING A CUSTOMER — consult or build — from the customer/lead record.
 *
 * One control beside the status and temperature badges books either a consult
 * (a date and time to talk, stored here) or a build (the existing planner,
 * crews.js Saturday rule included). Booking either one does two things to the
 * customer, automatically and nothing else:
 *
 *   status       -> "scheduled"   only from an open pre-sale status
 *                                 (new / contacted / quoted / dormant).
 *                                 Won, lost, replaced and already-scheduled
 *                                 orders are never touched, so a paid job or a
 *                                 closed lead is not pulled back into the
 *                                 pipeline by a calendar entry.
 *   temperature  -> "hot"         the pinned override on the customer. Never
 *                                 applied to a lost lead. The revisit date and
 *                                 every other field are left alone.
 *
 * Nothing is ever downgraded automatically: a cancelled or finished consult
 * leaves the customer as it found them (status "scheduled" stays until the
 * owner moves it).
 *
 * No email, text or calendar invite is sent by any of this.
 */

import { ensureStatusChangedColumn } from "./dormant.js";
import { closerById } from "./closers.js";
import { fullAddress } from "./address.js";

export const SCHEDULED_STATUS = "scheduled";
/* Statuses a booking is allowed to move to "scheduled". */
export const SCHEDULABLE_FROM = ["new", "contacted", "quoted", "dormant"];
/* Closed: no status or temperature change at all. */
export const CLOSED_STATUSES = ["lost"];
export const DEFAULT_CONSULT_MINUTES = 30;

/* What a booking does to a submission's status (null = leave it). */
export function statusAfterScheduling(status) {
  return SCHEDULABLE_FROM.indexOf(String(status || "")) !== -1 ? SCHEDULED_STATUS : null;
}

const consultTableReady = new WeakSet();
export async function ensureConsultTable(env) {
  if (!env || !env.DB || consultTableReady.has(env.DB)) return;
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS consultations (
       id INTEGER PRIMARY KEY AUTOINCREMENT, customer_id INTEGER NOT NULL, submission_id INTEGER,
       scheduled_date TEXT NOT NULL, scheduled_time TEXT NOT NULL, duration_minutes INTEGER NOT NULL,
       notes TEXT, status TEXT NOT NULL DEFAULT 'scheduled', created_at TEXT NOT NULL, created_by TEXT)`
  ).run();
  consultTableReady.add(env.DB);
}

async function ensureCustomerTemp(env) {
  const { results } = await env.DB.prepare("PRAGMA table_info(customers)").all();
  const have = new Set((results || []).map((r) => r.name));
  if (!have.has("temp_override")) await env.DB.prepare("ALTER TABLE customers ADD COLUMN temp_override TEXT").run();
  if (!have.has("follow_up_at")) await env.DB.prepare("ALTER TABLE customers ADD COLUMN follow_up_at TEXT").run();
}

/* Apply the booking's side effects. Returns what it did, so the response (and
   the owner) can see exactly which of the two changed and why not. */
export async function markCustomerScheduled(env, { customerId, submissionId } = {}) {
  const out = { status: null, status_changed: false, temperature_set: false, skipped: null };
  if (!customerId) { out.skipped = "no customer"; return out; }
  await ensureCustomerTemp(env);
  let sub = null;
  if (submissionId) {
    sub = await env.DB.prepare("SELECT id, status FROM submissions WHERE id=? AND customer_id=?")
      .bind(Number(submissionId), Number(customerId)).first();
  }
  if (!sub) {
    sub = await env.DB.prepare(
      "SELECT id, status FROM submissions WHERE customer_id=? AND status != 'superseded' ORDER BY created_at DESC, id DESC LIMIT 1"
    ).bind(Number(customerId)).first();
  }
  out.status = sub ? sub.status : null;
  out.submission_id = sub ? sub.id : null;
  if (sub && CLOSED_STATUSES.indexOf(sub.status) !== -1) {
    out.skipped = "closed (" + sub.status + "): status and temperature left alone";
    return out;
  }
  const next = sub ? statusAfterScheduling(sub.status) : null;
  if (next) {
    await ensureStatusChangedColumn(env.DB);
    await env.DB.prepare("UPDATE submissions SET status=?, status_changed_at=? WHERE id=? AND status=?")
      .bind(next, new Date().toISOString(), sub.id, sub.status).run();
    out.status = next;
    out.status_changed = true;
  } else if (sub && sub.status === "won") {
    out.skipped = "won: status kept";
  }
  const cust = await env.DB.prepare("SELECT temp_override FROM customers WHERE id=?").bind(Number(customerId)).first();
  if (cust && cust.temp_override !== "hot") {
    await env.DB.prepare("UPDATE customers SET temp_override='hot', updated_at=? WHERE id=?")
      .bind(new Date().toISOString(), Number(customerId)).run();
    out.temperature_set = true;
  }
  out.temperature = "hot";
  return out;
}

export function parseConsultInput(body) {
  const date = String((body && body.date) || "").trim();
  const time = String((body && body.time) || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date + "T00:00:00Z"))) return { error: "date must be YYYY-MM-DD" };
  const m = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!m || Number(m[1]) > 23 || Number(m[2]) > 59) return { error: "time must be HH:MM (24-hour)" };
  const dur = body.duration_minutes != null && body.duration_minutes !== "" ? Math.round(Number(body.duration_minutes)) : DEFAULT_CONSULT_MINUTES;
  if (!Number.isFinite(dur) || dur < 5 || dur > 480) return { error: "duration_minutes must be 5 to 480" };
  return {
    date, time: String(Number(m[1])).padStart(2, "0") + ":" + m[2], duration: dur,
    notes: String((body && body.notes) || "").trim().slice(0, 1000) || null
  };
}

function minutesOf(t) { const [h, m] = String(t).split(":").map(Number); return h * 60 + m; }

export async function listCustomerConsults(env, customerId) {
  await ensureConsultTable(env);
  const { results } = await env.DB.prepare(
    "SELECT id, customer_id, submission_id, scheduled_date, scheduled_time, duration_minutes, notes, status, created_at, created_by " +
    "FROM consultations WHERE customer_id=? ORDER BY scheduled_date DESC, scheduled_time DESC LIMIT 50"
  ).bind(Number(customerId)).all();
  return results || [];
}

/* Another scheduled consult overlapping this slot (any customer). */
export async function consultOverlaps(env, date, time, duration, ignoreId) {
  await ensureConsultTable(env);
  const { results } = await env.DB.prepare(
    "SELECT c.id, c.customer_id, c.scheduled_time, c.duration_minutes, cu.name FROM consultations c LEFT JOIN customers cu ON cu.id=c.customer_id " +
    "WHERE c.scheduled_date=? AND c.status='scheduled'"
  ).bind(date).all();
  const a0 = minutesOf(time), a1 = a0 + duration;
  return (results || []).filter((r) => Number(r.id) !== Number(ignoreId) &&
    minutesOf(r.scheduled_time) < a1 && a0 < minutesOf(r.scheduled_time) + Number(r.duration_minutes));
}

export async function createConsult(env, customerId, body, who) {
  const cust = await env.DB.prepare("SELECT id FROM customers WHERE id=?").bind(Number(customerId)).first();
  if (!cust) return { error: "Not found", status: 404 };
  const p = parseConsultInput(body);
  if (p.error) return { error: p.error, status: 400 };
  await ensureConsultTable(env);
  const target = await env.DB.prepare(
    "SELECT id FROM submissions WHERE customer_id=? AND status != 'superseded' ORDER BY created_at DESC, id DESC LIMIT 1"
  ).bind(Number(customerId)).first();
  const overlaps = await consultOverlaps(env, p.date, p.time, p.duration);
  const res = await env.DB.prepare(
    "INSERT INTO consultations (customer_id, submission_id, scheduled_date, scheduled_time, duration_minutes, notes, status, created_at, created_by) VALUES (?,?,?,?,?,?,?,?,?)"
  ).bind(Number(customerId), target ? target.id : null, p.date, p.time, p.duration, p.notes, "scheduled", new Date().toISOString(), who || null).run();
  const marked = await markCustomerScheduled(env, { customerId, submissionId: target && target.id });
  return {
    ok: true, id: res.meta.last_row_id,
    consult: { id: res.meta.last_row_id, scheduled_date: p.date, scheduled_time: p.time, duration_minutes: p.duration, notes: p.notes, status: "scheduled" },
    marked,
    warnings: overlaps.map((o) => ({ kind: "consult_overlap", message: (o.name || "Another customer") + " already has a consult at " + o.scheduled_time + " that day." }))
  };
}

export async function cancelConsult(env, consultId) {
  await ensureConsultTable(env);
  const row = await env.DB.prepare("SELECT id, status FROM consultations WHERE id=?").bind(Number(consultId)).first();
  if (!row) return { error: "Not found", status: 404 };
  await env.DB.prepare("UPDATE consultations SET status='cancelled' WHERE id=?").bind(Number(consultId)).run();
  /* Deliberately no status/temperature change: nothing is downgraded by hand-off. */
  return { ok: true, id: Number(consultId), status: "cancelled" };
}

/* What the customer-record control needs in one call. */
export async function customerSchedulingView(env, customerId, deps) {
  const cust = await env.DB.prepare("SELECT id, temp_override FROM customers WHERE id=?").bind(Number(customerId)).first();
  if (!cust) return { error: "Not found", status: 404 };
  const consults = await listCustomerConsults(env, customerId);
  const sub = await env.DB.prepare(
    "SELECT id, status FROM submissions WHERE customer_id=? AND status != 'superseded' ORDER BY created_at DESC, id DESC LIMIT 1"
  ).bind(Number(customerId)).first();
  let builds = [];
  let crew = null;
  if (sub) {
    try {
      const { results } = await env.DB.prepare(
        "SELECT id, item, install_date, days FROM installs WHERE submission_id=? ORDER BY install_date"
      ).bind(sub.id).all();
      builds = results || [];
    } catch (e) { builds = []; }
    if (deps && deps.assignmentOf) {
      try { const a = await deps.assignmentOf(env, sub.id); crew = a && a.crew ? { id: a.crew.id, key: a.crew.key, label: a.crew.label, kind: a.crew.kind } : null; } catch (e) {}
    }
  }
  return {
    customer_id: cust.id, submission_id: sub ? sub.id : null, status: sub ? sub.status : null,
    temperature: cust.temp_override || null, consults, installs: builds, crew,
    can_plan_build: !!sub && sub.status === "won",
    default_consult_minutes: DEFAULT_CONSULT_MINUTES
  };
}

/* SP-61 — CONSULTATION SCHEDULE (read-only).
 *
 * Every booked consultation across all customers, for the separate
 * "Consultations" page in admin. Bookings are made from the Schedule control
 * on the customer record (createConsult above) and stored in `consultations`
 * with a date and a time. The website "talk to a designer" / contact forms
 * write a lead (submissions.details.consult) with no appointment date, so
 * they are NOT listed here.
 *
 * This only reads. If the consultations table does not exist yet it returns
 * an empty list instead of creating it, so a page view never writes to D1.
 */
/* scope.team (optional): a partner sales team key. When given, only consults
 * whose customer is shared with that team (customers.shared_team = team) are
 * returned — the same rule the partner leads list uses. Admin passes nothing
 * and sees every booking. The partner response leaves out booked_by and the
 * submission status, which are internal. */
export async function listAllConsults(env, scope) {
  const team = scope && scope.team ? String(scope.team) : null;
  const forPartner = !!team;
  const teamWhere = team ? " WHERE cu.shared_team = ? AND cu.shared_team IS NOT NULL" : "";
  const teamArgs = team ? [team] : [];
  let results = [];
  try {
    ({ results } = await env.DB.prepare(
      "SELECT c.id, c.customer_id, c.submission_id, c.scheduled_date, c.scheduled_time, c.duration_minutes, " +
      "c.notes, c.status, c.created_at, c.created_by, " +
      "cu.name AS customer_name, cu.phone AS customer_phone, cu.address, cu.city, cu.state, cu.zip, " +
      "s.status AS customer_status, s.closer, s.closer_name " +
      "FROM consultations c " +
      "LEFT JOIN customers cu ON cu.id = c.customer_id " +
      "LEFT JOIN submissions s ON s.id = c.submission_id" + teamWhere +
      " ORDER BY c.scheduled_date ASC, c.scheduled_time ASC, c.id ASC"
    ).bind(...teamArgs).all());
  } catch (e) {
    if (/no such (table|column)/i.test(String(e && e.message))) {
      /* Older databases may lack the closer columns: retry without them. */
      if (/column/i.test(String(e.message)) && !/shared_team/i.test(String(e.message))) {
        try {
          ({ results } = await env.DB.prepare(
            "SELECT c.id, c.customer_id, c.submission_id, c.scheduled_date, c.scheduled_time, c.duration_minutes, " +
            "c.notes, c.status, c.created_at, c.created_by, " +
            "cu.name AS customer_name, cu.phone AS customer_phone, cu.address, cu.city, cu.state, cu.zip, " +
            "s.status AS customer_status " +
            "FROM consultations c " +
            "LEFT JOIN customers cu ON cu.id = c.customer_id " +
            "LEFT JOIN submissions s ON s.id = c.submission_id" + teamWhere +
            " ORDER BY c.scheduled_date ASC, c.scheduled_time ASC, c.id ASC"
          ).bind(...teamArgs).all());
        } catch (e2) { results = []; }
      } else {
        results = [];
      }
    } else {
      throw e;
    }
  }
  const consults = (results || []).map((r) => {
    const closer = r.closer_name || ((closerById(r.closer) || {}).name) || null;
    const out = {
      id: r.id,
      customer_id: r.customer_id,
      submission_id: r.submission_id,
      customer_name: r.customer_name || null,
      customer_phone: r.customer_phone || null,
      address: fullAddress(r) || null,
      scheduled_date: r.scheduled_date,
      scheduled_time: r.scheduled_time,
      duration_minutes: r.duration_minutes,
      notes: r.notes || null,
      status: r.status || "scheduled",
      rep: closer,
      created_at: r.created_at
    };
    if (!forPartner) {
      out.customer_status = r.customer_status || null;
      out.booked_by = r.created_by || null;
    }
    return out;
  });
  return { consults, count: consults.length, timezone: "America/Denver" };
}
