/* SP-40: the local 2% must never auto-apply or recalculate on a quote that is
 * signed, paid, invoiced, replaced by a newer revision, or otherwise not open.
 * Background: opening a customer in the admin CRM (or a partner opening a lead)
 * silently wrote the 2% into every revision, including a won and paid job.
 * Run: node --test tests/partner-incentive-lock.test.mjs
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { computePricing } from "../worker/pricing.js";
import { handlePartnerBilling } from "../worker/partnerbilling.js";
import {
  handleAdminIncentiveRoutes,
  ensureAutoLocalJobDiscount,
  incentiveLockReason,
  incentivePreviewOrApply,
  reviewIncentiveRequest,
  ensurePartnerIncentiveTables
} from "../worker/partnerincentives.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCHEMA = fs.readFileSync(path.join(root, "worker/schema.sql"), "utf8");
const NOW = "2026-11-20T18:00:00.000Z";
const LOCAL_GEO = { lat: 41.80, lng: -111.83, city: "Logan", region: "UT" };

function makeD1(db) {
  const prepare = (sql) => {
    const stmt = db.prepare(sql);
    const sel = /^\s*select/i.test(sql);
    const mk = (a) => ({
      first() { return sel ? (stmt.get(...a) ?? null) : (stmt.run(...a), null); },
      all() { return { results: stmt.all(...a) }; },
      run() {
        if (sel) return { results: stmt.all(...a) };
        const r = stmt.run(...a);
        return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } };
      }
    });
    return { ...mk([]), bind: (...a) => mk(a) };
  };
  return { prepare, async batch(s) { return s.map((x) => x.run()); } };
}
function json(data, status = 200) {
  const body = JSON.stringify(data);
  return { status, async json() { return JSON.parse(body); }, clone() { return json(data, status); } };
}

/* Customer 7 (shared with the partner team, in range of Logan) with one row per
 * scenario. ids: 10 open, 11 won+paid+invoiced, 12 superseded, 13 stale
 * alternate created before the signed one, 14 quoted but has a payment,
 * 15 quoted but has only a void invoice, 16 lost, 17 dormant, 18 new quote
 * created after the signed job (a genuinely open follow-up quote). */
function makeDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  const alter = (sql) => { try { db.exec(sql); } catch (e) {} };
  alter("ALTER TABLE customers ADD COLUMN shared_team TEXT");
  alter("ALTER TABLE customers ADD COLUMN shared_at TEXT");
  alter("ALTER TABLE submissions ADD COLUMN adjustments TEXT");
  alter("ALTER TABLE submissions ADD COLUMN price_adjustment REAL");
  alter("ALTER TABLE submissions ADD COLUMN adjustment_note TEXT");
  alter("ALTER TABLE submissions ADD COLUMN effective_price REAL");
  alter("ALTER TABLE submissions ADD COLUMN adjustments_updated_at TEXT");
  alter("ALTER TABLE submissions ADD COLUMN won_at TEXT");
  alter("ALTER TABLE payments ADD COLUMN submission_id INTEGER");
  db.exec("CREATE TABLE IF NOT EXISTS invoices (id INTEGER PRIMARY KEY AUTOINCREMENT, customer_id INTEGER, submission_id INTEGER, kind TEXT, amount REAL, status TEXT, created_at TEXT)");
  const cfg = { style: "gable", w: 10, l: 12, h: 8, foundation: "pad", windows: [{ w: 24, h: 36 }] };
  const priced = computePricing(cfg);
  const details = { redline: priced.redline, config: cfg, quotedPrice: priced.redline.customerPrice, geo: LOCAL_GEO, permalink: "https://example.test/d/1" };
  db.prepare("INSERT INTO customers (id,name,email,phone,created_at,updated_at,shared_team,shared_at) VALUES (7,'Jorri Example','j@example.com','4355550100',?,?,'absolute_built',?)").run(NOW, NOW, NOW);
  const ins = db.prepare("INSERT INTO submissions (id,customer_id,name,email,details,status,created_at,won_at) VALUES (?,?,?,?,?,?,?,?)");
  const row = (id, status, created, won) => ins.run(id, 7, "Jorri Example", "j@example.com", JSON.stringify(details), status, created, won || null);
  row(10, "quoted", "2026-11-03T10:00:00.000Z");
  row(11, "won", "2026-11-02T10:00:00.000Z", "2026-11-05T10:00:00.000Z");
  row(12, "superseded", "2026-11-01T11:00:00.000Z");
  row(13, "quoted", "2026-11-01T12:00:00.000Z");
  row(14, "quoted", "2026-11-10T10:00:00.000Z");
  row(15, "quoted", "2026-11-10T11:00:00.000Z");
  row(16, "lost", "2026-11-10T12:00:00.000Z");
  row(17, "dormant", "2026-11-10T13:00:00.000Z");
  row(18, "quoted", "2026-11-12T10:00:00.000Z");
  db.prepare("INSERT INTO payments (customer_id,amount,method,paid_at,created_at,submission_id) VALUES (7,500,'stripe',?,?,11)").run(NOW, NOW);
  db.prepare("INSERT INTO payments (customer_id,amount,method,paid_at,created_at,submission_id) VALUES (7,100,'check',?,?,14)").run(NOW, NOW);
  db.prepare("INSERT INTO invoices (customer_id,submission_id,kind,amount,status,created_at) VALUES (7,11,'deposit',500,'paid',?)").run(NOW);
  db.prepare("INSERT INTO invoices (customer_id,submission_id,kind,amount,status,created_at) VALUES (7,15,'deposit',100,'void',?)").run(NOW);
  return db;
}
const envOf = (db) => ({ DB: makeD1(db), ADMIN_SESSION_SECRET: "admin-secret-for-tests" });
const snapshot = (db) => Object.fromEntries(db.prepare("SELECT id, adjustments, effective_price, adjustments_updated_at FROM submissions ORDER BY id").all().map((r) => [r.id, JSON.stringify([r.adjustments, r.effective_price, r.adjustments_updated_at])]));
const has2pct = (db, id) => /"local_job":true/.test(db.prepare("SELECT adjustments FROM submissions WHERE id = ?").get(id).adjustments || "");
const events = (db) => { try { return db.prepare("SELECT submission_id FROM partner_incentive_events").all().map((r) => r.submission_id); } catch (e) { return []; } };
const LOCKED = [11, 12, 13, 14, 15, 16, 17];

async function partnerGet(env, p) {
  const req = new Request("https://api.test" + p, { method: "GET" });
  return handlePartnerBilling(req, env, "", p.split("?")[0], "GET", { team: "absolute_built", sess: { uid: 3, name: "Kayden", role: "partner" }, json, deps: {} });
}
async function adminGet(env, p) {
  const req = new Request("https://api.test" + p, { method: "GET" });
  return handleAdminIncentiveRoutes(req, env, "", p.split("?")[0], "GET", { json, sess: { admin: true, name: "Fernando", role: "admin" } });
}

test("lock reasons: open quote is unlocked; won, paid, invoiced, superseded, lost, dormant and stale alternates are locked", async () => {
  const env = envOf(makeDb());
  assert.equal(await incentiveLockReason(env, { id: 10 }), null);
  assert.equal(await incentiveLockReason(env, { id: 18 }), null, "an open quote created after the signed job is still open");
  assert.equal(await incentiveLockReason(env, { id: 11 }), "won");
  assert.equal(await incentiveLockReason(env, { id: 12 }), "superseded");
  assert.equal(await incentiveLockReason(env, { id: 13 }), "replaced_by_signed_revision");
  assert.equal(await incentiveLockReason(env, { id: 14 }), "payment");
  assert.equal(await incentiveLockReason(env, { id: 15 }), "invoice", "even a void invoice counts as an invoice");
  assert.equal(await incentiveLockReason(env, { id: 16 }), "status_lost");
  assert.equal(await incentiveLockReason(env, { id: 17 }), "status_dormant");
});

test("the lock reads the database, not the object the caller holds (stale status cannot unlock a won job)", async () => {
  const env = envOf(makeDb());
  assert.equal(await incentiveLockReason(env, { id: 11, status: "quoted" }), "won");
});

test("lock fails closed when a check errors for any reason other than a missing table or column", async () => {
  const bad = { DB: { prepare() { throw new Error("D1 exploded"); } } };
  assert.equal(await incentiveLockReason(bad, { id: 10 }), "lock_check_failed");
});

test("lock tolerates a database with no payments.submission_id or invoices table (older schema)", async () => {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  db.exec("ALTER TABLE submissions ADD COLUMN adjustments TEXT");
  db.prepare("INSERT INTO customers (id,name,email,phone,created_at,updated_at) VALUES (1,'A','a@example.com','1',?,?)").run(NOW, NOW);
  db.prepare("INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (1,1,'A','a@example.com','{}','quoted',?)").run(NOW);
  assert.equal(await incentiveLockReason(envOf(db), { id: 1 }), null);
});

test("partner billing view of the lead applies the 2% only to open quotes (the Jorri case)", async () => {
  const db = makeDb();
  const before = snapshot(db);
  const res = await partnerGet(envOf(db), "/portal/partner/leads/7/billing");
  assert.equal(res.status, 200);
  assert.ok(has2pct(db, 10), "open quote gets the local 2%");
  assert.ok(has2pct(db, 18), "open follow-up quote gets the local 2%");
  const after = snapshot(db);
  for (const id of LOCKED) assert.equal(after[id], before[id], "submission " + id + " must be untouched");
  assert.deepEqual(events(db).sort((a, b) => a - b), [10, 18], "only open quotes are logged as auto-applied");
});

test("opening the customer in the admin CRM (GET incentives per revision) never touches locked quotes", async () => {
  const db = makeDb();
  const before = snapshot(db);
  const env = envOf(db);
  const ids = [10, 11, 12, 13, 14, 15, 16, 17, 18];
  const results = await Promise.all(ids.map((id) => adminGet(env, "/admin/customers/7/incentives?submission_id=" + id)));
  for (const r of results) assert.equal(r.status, 200);
  const after = snapshot(db);
  for (const id of LOCKED) assert.equal(after[id], before[id], "submission " + id + " must be untouched");
  assert.ok(has2pct(db, 10) && has2pct(db, 18));
  const won = await results[1].json();
  assert.equal(won.locked, "won");
  assert.equal(won.local_job.status, "locked");
  assert.equal(won.local_job.auto_approved, false);
  assert.match(won.local_job.message, /locked/i);
});

test("a won, paid and invoiced job keeps its price when its customer page is opened repeatedly", async () => {
  const db = makeDb();
  db.prepare("UPDATE submissions SET effective_price = 6500.44, adjustments = ? WHERE id = 11").run(JSON.stringify([{ kind: "amount", value: -1500, note: "Price Adjustment" }]));
  const before = snapshot(db)[11];
  const env = envOf(db);
  for (let i = 0; i < 3; i++) {
    await adminGet(env, "/admin/customers/7/incentives?submission_id=11");
    await partnerGet(env, "/portal/partner/leads/7/billing");
    await partnerGet(env, "/portal/partner/leads/7/incentives?submission_id=11");
  }
  assert.equal(snapshot(db)[11], before);
  assert.ok(!events(db).includes(11));
});

test("ensureAutoLocalJobDiscount returns locked and does not write for a locked quote", async () => {
  const db = makeDb();
  const env = envOf(db);
  const sub = db.prepare("SELECT * FROM submissions WHERE id = 11").get();
  const out = await ensureAutoLocalJobDiscount(env, { id: 7 }, sub);
  assert.equal(out.added, false);
  assert.equal(out.locked, "won");
  assert.equal(db.prepare("SELECT adjustments FROM submissions WHERE id = 11").get().adjustments, null);
});

test("explicit apply and request on a locked quote are refused with 409, and the price is unchanged", async () => {
  const db = makeDb();
  const env = envOf(db);
  await ensurePartnerIncentiveTables(env);
  const before = snapshot(db);
  const cust = db.prepare("SELECT * FROM customers WHERE id = 7").get();
  const sub = db.prepare("SELECT * FROM submissions WHERE id = 11").get();
  const owner = { role: "admin", name: "Fernando" };
  const r1 = await incentivePreviewOrApply(env, "", cust, { submission_id: 11, scope: "percent", percent: 5 }, json, owner, null, "apply");
  assert.equal(r1.status, 409);
  assert.equal((await r1.json()).code, "partner_incentive_locked");
  assert.deepEqual(snapshot(db), before);

  /* approving a pending request on a quote that has since been won/paid is refused too */
  db.prepare("INSERT INTO partner_incentive_requests (submission_id, customer_id, status, payload, scope, created_at) VALUES (11, 7, 'pending', ?, 'percent', ?)")
    .run(JSON.stringify({ scope: "percent", percent: 5 }), NOW);
  const rv = await reviewIncentiveRequest(env, db.prepare("SELECT id FROM partner_incentive_requests ORDER BY id DESC LIMIT 1").get().id, { approve: true, actor: owner });
  assert.equal(rv.status, 409);
  assert.equal(rv.code, "partner_incentive_locked");
  assert.deepEqual(snapshot(db), before);
  assert.ok(sub);
});

test("explicit preview/apply on an open quote still works", async () => {
  const db = makeDb();
  const env = envOf(db);
  await ensurePartnerIncentiveTables(env);
  const cust = db.prepare("SELECT * FROM customers WHERE id = 7").get();
  const r = await incentivePreviewOrApply(env, "", cust, { submission_id: 10, scope: "percent", percent: 5 }, json, { role: "admin", name: "Fernando" }, null, "apply");
  assert.equal(r.status, 200, JSON.stringify(await r.json().catch(() => ({}))));
});
