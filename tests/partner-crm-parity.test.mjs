/* Partner portal should function like the sales CRM, scoped to shared leads.
 * Run: node --test tests/partner-crm-parity.test.mjs
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { handlePartnerCrm, listPartnerActivity } from "../worker/partnercrm.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const SCHEMA = fs.readFileSync(path.join(root, "worker/schema.sql"), "utf8");

function makeD1(db) {
  const prepare = (sql) => {
    const stmt = db.prepare(sql);
    const sel = /^\s*select/i.test(sql);
    const mk = (a) => ({
      first() { return sel ? (stmt.get(...a) ?? null) : (stmt.run(...a), null); },
      all() { return { results: stmt.all(...a) }; },
      run() { if (sel) return { results: stmt.all(...a) }; const r = stmt.run(...a); return { meta: { changes: Number(r.changes) } }; }
    });
    return { ...mk([]), bind: (...a) => mk(a) };
  };
  return { prepare, async batch(s) { return s.map((x) => x.run()); } };
}
function json(data, status = 200) {
  const body = JSON.stringify(data);
  return { status, async json() { return JSON.parse(body); }, clone() { return json(data, status); } };
}
function makeDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  try { db.exec("ALTER TABLE customers ADD COLUMN shared_team TEXT"); } catch (e) {}
  try { db.exec("ALTER TABLE customers ADD COLUMN shared_at TEXT"); } catch (e) {}
  try { db.exec("ALTER TABLE submissions ADD COLUMN adjustments TEXT"); } catch (e) {}
  try { db.exec("ALTER TABLE submissions ADD COLUMN price_adjustment REAL"); } catch (e) {}
  try { db.exec("ALTER TABLE submissions ADD COLUMN adjustment_note TEXT"); } catch (e) {}
  const now = "2026-11-20T18:00:00.000Z";
  db.prepare("INSERT INTO customers (id,name,email,phone,created_at,updated_at,shared_team,shared_at) VALUES (?,?,?,?,?,?,?,?)")
    .run(7, "Jordan Example", "jordan@example.com", "4355550100", now, now, "absolute_built", now);
  db.prepare("INSERT INTO customers (id,name,email,phone,created_at,updated_at,shared_team,shared_at) VALUES (?,?,?,?,?,?,?,?)")
    .run(8, "Alex Other", "alex@other.com", "4355550199", now, now, null, null);
  db.prepare("INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (?,?,?,?,?,?,?)")
    .run(58, 7, "Jordan Example", "jordan@example.com", JSON.stringify({ config: { w: 12, l: 20, style: "barn" }, quotedPrice: 18441 }), "quoted", now);
  db.prepare("INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (?,?,?,?,?,?,?)")
    .run(99, 8, "Alex Other", "alex@other.com", JSON.stringify({ config: { w: 8, l: 12 } }), "quoted", now);
  try { db.exec("ALTER TABLE notes ADD COLUMN edited_at TEXT"); } catch (e) {}
  try { db.exec("ALTER TABLE notes ADD COLUMN edited_by TEXT"); } catch (e) {}
  try { db.exec("ALTER TABLE payments ADD COLUMN submission_id INTEGER"); } catch (e) {}
  db.exec(`CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY, customer_id INTEGER, submission_id INTEGER, kind TEXT,
    amount REAL, status TEXT, created_at TEXT, hosted_url TEXT, paid_at TEXT)`);
  db.prepare("INSERT INTO notes (id,customer_id,text,created_at) VALUES (1,7,'Park in the driveway','2026-11-20')").run();
  db.prepare("INSERT INTO notes (id,customer_id,text,created_at) VALUES (2,8,'Secret other note','2026-11-20')").run();
  db.prepare("INSERT INTO calls (id,customer_id,direction,outcome,notes,called_at,created_at) VALUES (1,7,'outbound','voicemail','Left a message','2026-11-20','2026-11-20')").run();
  db.prepare("INSERT INTO calls (id,customer_id,direction,outcome,notes,called_at,created_at) VALUES (2,8,'outbound','connected','Other customer','2026-11-20','2026-11-20')").run();
  db.prepare("INSERT INTO payments (id,customer_id,submission_id,amount,method,paid_at,created_at) VALUES (1,7,58,1000,'cash','2026-11-21','2026-11-21')").run();
  db.prepare("INSERT INTO payments (id,customer_id,submission_id,amount,method,paid_at,created_at) VALUES (2,8,99,9999,'cash','2026-11-21','2026-11-21')").run();
  return db;
}
function envOf(db) { return { DB: makeD1(db) }; }
function sess() { return { uid: 3, name: "Kayden", role: "partner" }; }
async function crm(env, method, path, { body, deps = {} } = {}) {
  const req = new Request("https://api.test" + path, {
    method, headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined
  });
  const res = await handlePartnerCrm(req, env, "https://potentianetwork.com", path.split("?")[0], method, {
    team: "absolute_built", sess: sess(), json, deps
  });
  if (!res) return { status: 404, data: { error: "not handled" } };
  return { status: res.status, data: await res.json() };
}

test("partner lead page matches admin section order and sales tools, without admin-only controls", () => {
  const html = read("portal-partner-lead.html");
  const admin = read("admin-customer.html");
  const info = html.indexOf('class="info-grid"');
  const notes = html.indexOf('id="notes-section"');
  const focus = html.indexOf('id="focus-builds"');
  const hist = html.indexOf('id="history-section"');
  const calls = html.indexOf(">Call Log<");
  const billing = html.indexOf('id="billing-section"');
  assert.ok(info > 0 && notes > info && focus > notes && hist > focus && calls > hist && billing > calls);
  assert.equal(/id="followup"|class="followup"/.test(html), false);
  const aInfo = admin.indexOf('class="info-grid"');
  const aNotes = admin.indexOf('id="notes-section"');
  const aFocus = admin.indexOf('id="focus-builds"');
  const aHist = admin.indexOf('id="history-section"');
  const aCalls = admin.indexOf(">Call Log<");
  const aPay = admin.indexOf(">Payments<");
  assert.ok(aInfo > 0 && aNotes > aInfo && aFocus > aNotes && aHist > aFocus && aCalls > aHist && aPay > aCalls);
  assert.equal(/id="followup"|class="followup"/.test(admin), false);
  assert.match(html, /customer-header-badges\.js/);
  assert.match(admin, /customer-header-badges\.js/);

  assert.match(html, /note-edit/);
  assert.match(html, /note-delete/);
  assert.match(html, /Edit history/);
  assert.match(html, /\/portal\/partner\/notes\//);
  assert.match(html, /\/portal\/partner\/calls\//);
  assert.match(html, /Generate quote/);
  assert.match(html, /quote\.html\?id=' \+ s\.id \+ '&portal=partner'/);
  assert.match(html, /View full 3D design/);
  assert.equal((html.match(/Generate Quote/g) || []).length, 0);
  assert.equal((html.match(/View 3D Design/g) || []).length, 0);
  assert.match(html, /shedpro-utah\.com\/designer\.html/);
  assert.match(html, /Start a new design/);
  assert.match(html, /prefill_/);
  assert.match(html, /Mark as chosen/);
  assert.match(html, /Customer Notes \(on the quote\)/);
  assert.match(html, /install-block/);
  assert.match(html, /Plan build from date/);
  assert.match(html, /id="tab-activity"/);
  assert.match(html, /id="show-all-btn"/);
  assert.equal(/danger-zone|Delete Customer/.test(html), false);
  assert.equal(/\/admin\/pricing|Assign lead to Absolute Built/.test(html), false);
  assert.equal(/\bVoid\b/.test(html), false);
  assert.equal(/id="c-status"/.test(html), false);
});

test("partner list and activity chrome include the sales Activity tab", () => {
  const list = read("portal-partner.html");
  const act = read("portal-partner-activity.html");
  assert.match(list, /id="tab-activity"/);
  assert.match(list, /portal-partner-activity\.html/);
  assert.match(act, /\/portal\/partner\/activity/);
  assert.match(act, /portal-partner-lead\.html\?id=/);
  assert.match(act, /id="tab-leads"/);
  assert.match(act, /id="tab-sched"/);
  assert.equal(/\/admin\/activity/.test(act), false);
  assert.equal(/admin-customer\.html/.test(act), false);
  assert.match(read("admin-activity.js"), /opts\.path \|\| '\/admin\/activity'/);
});

test("note edit/delete and call delete are share-checked", async () => {
  const db = makeDb();
  const env = envOf(db);
  let edited = 0, deletedNotes = 0, deletedCalls = 0;
  const deps = {
    editCrmNote: async (e, id, body) => { edited += 1; assert.equal(id, 1); assert.equal(body.editor, "Kayden"); return { body: { ok: true }, status: 200 }; },
    deleteCrmNote: async (e, id) => { deletedNotes += 1; assert.equal(id, 1); return { body: { ok: true }, status: 200 }; },
    deleteCall: async () => { deletedCalls += 1; return json({ ok: true }); }
  };
  assert.equal((await crm(env, "POST", "/portal/partner/notes/2", { body: { text: "hack" }, deps })).status, 403);
  assert.equal((await crm(env, "DELETE", "/portal/partner/notes/2", { body: {}, deps })).status, 403);
  assert.equal((await crm(env, "DELETE", "/portal/partner/calls/2", { deps })).status, 403);
  assert.equal(edited + deletedNotes + deletedCalls, 0);

  const ok = await crm(env, "POST", "/portal/partner/notes/1", { body: { text: "Updated" }, deps });
  assert.equal(ok.status, 200);
  assert.equal(edited, 1);
  assert.equal((await crm(env, "DELETE", "/portal/partner/notes/1", { deps })).status, 200);
  assert.equal((await crm(env, "DELETE", "/portal/partner/calls/1", { deps })).status, 200);
  assert.equal(deletedNotes, 1);
  assert.equal(deletedCalls, 1);
});

test("choose and install writes stay on shared submissions only", async () => {
  const db = makeDb();
  const env = envOf(db);
  db.prepare("INSERT INTO installs (id,submission_id,item,install_date,created_at) VALUES (5,99,'shed','2026-12-01','2026-11-20')").run();
  let chooses = 0, installs = 0;
  const deps = {
    chooseQuote: async (e, id) => { chooses += 1; assert.equal(id, 58); return { body: { ok: true }, status: 200 }; },
    addInstall: async () => { installs += 1; return json({ ok: true, id: 9 }); },
    deleteInstall: async () => { return json({ ok: true }); }
  };
  assert.equal((await crm(env, "POST", "/portal/partner/submissions/99/choose", { body: { chosen: true }, deps })).status, 403);
  assert.equal((await crm(env, "POST", "/portal/partner/submissions/99/installs", { body: { item: "shed", install_date: "2026-12-10" }, deps })).status, 403);
  assert.equal((await crm(env, "DELETE", "/portal/partner/installs/5", { deps })).status, 403);
  assert.equal(chooses + installs, 0);
  assert.equal((await crm(env, "POST", "/portal/partner/submissions/58/choose", { body: { chosen: true }, deps })).status, 200);
  assert.equal(chooses, 1);
  assert.equal((await crm(env, "POST", "/portal/partner/submissions/58/installs", { body: { item: "shed", install_date: "2026-12-10" }, deps })).status, 200);
  assert.equal(installs, 1);
});

test("partner activity lists only shared-lead events", async () => {
  const db = makeDb();
  const out = await listPartnerActivity(envOf(db), "absolute_built", { limit: 60 });
  assert.equal(out.ok, true);
  assert.ok(out.events.length >= 2);
  assert.ok(out.events.every((e) => Number(e.customer_id) === 7));
  assert.ok(out.events.some((e) => e.kind === "payment" && e.amount === 1000));
  assert.equal(out.events.some((e) => e.amount === 9999), false);
  const r = await crm(envOf(db), "GET", "/portal/partner/activity");
  assert.equal(r.status, 200);
  assert.ok((r.data.events || []).every((e) => Number(e.customer_id) === 7));
});
