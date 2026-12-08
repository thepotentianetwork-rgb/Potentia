// Scheduling a customer from the record: consult or build -> status "scheduled" + temperature "hot".
// Second crew builds Saturdays only; one open Saturday slot each week.
//   node --experimental-sqlite --test worker/scheduling.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import worker from "./index.js";
import { statusAfterScheduling, parseConsultInput } from "./scheduling.js";
import { planPartnerBuild, saturdaySlots, saturdayOnOrAfter, isSaturdayIso } from "./crews.js";
const SCHEMA = fs.readFileSync(new URL("./schema.sql", import.meta.url), "utf8");

function makeD1(db) {
  const prepare = (sql) => {
    const stmt = db.prepare(sql);
    const sel = /^\s*(select|pragma)/i.test(sql);
    const mk = (a) => ({
      first() { return sel ? (stmt.get(...a) ?? null) : (stmt.run(...a), null); },
      all() { return { results: stmt.all(...a) }; },
      run() { if (sel) return { results: stmt.all(...a) }; const r = stmt.run(...a); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; }
    });
    return { ...mk([]), bind: (...a) => mk(a) };
  };
  return { prepare, async batch(s) { return s.map((x) => x.run()); } };
}
async function call(env, method, path, { body, token } = {}) {
  const headers = { Origin: "https://potentianetwork.com", "Content-Type": "application/json" };
  if (token) headers.Authorization = "Bearer " + token;
  const r = await worker.fetch(new Request("https://api.test" + path, { method, headers, body: body ? JSON.stringify(body) : undefined }), env);
  let data = null; try { data = await r.json(); } catch (e) {}
  return { status: r.status, data };
}
async function setup(rows) {
  const shed = new DatabaseSync(":memory:"), crm = new DatabaseSync(":memory:");
  shed.exec(SCHEMA);
  /* The live customers table already has these (added by the lead-temperature feature). */
  for (const c of ["temp_override TEXT", "follow_up_at TEXT"]) { try { shed.exec("ALTER TABLE customers ADD COLUMN " + c); } catch (e) {} }
  const env = { DB: makeD1(shed), CRM_DB: makeD1(crm), ADMIN_PASSWORD: "a", CRM_PASSWORD: "c", LEADS_PASSWORD: "l", ADMIN_SESSION_SECRET: "s" };
  const now = new Date().toISOString();
  rows.forEach((r, i) => {
    const id = i + 1;
    shed.prepare("INSERT INTO customers (id,name,email,created_at,updated_at) VALUES (?,?,?,?,?)").run(id, r.name, r.name.split(" ")[0].toLowerCase() + "@x.com", now, now);
    shed.prepare("INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (?,?,?,?,?,?,?)").run(id, id, r.name, "x@x.com", "{}", r.status, now);
  });
  const token = (await call(env, "POST", "/admin/login", { body: { password: "a" } })).data.token;
  return { env, shed, token };
}
const st = (shed, id) => shed.prepare("SELECT status FROM submissions WHERE id=?").get(id).status;
const tmp = (shed, id) => shed.prepare("SELECT temp_override t, follow_up_at f FROM customers WHERE id=?").get(id);

test("which statuses a booking may move to scheduled", () => {
  for (const s of ["new", "contacted", "quoted", "dormant"]) assert.equal(statusAfterScheduling(s), "scheduled", s);
  for (const s of ["won", "lost", "superseded", "scheduled", "", null]) assert.equal(statusAfterScheduling(s), null, String(s));
});

test("consult input is validated; 30 minutes by default", () => {
  assert.deepEqual(parseConsultInput({ date: "2026-12-10", time: "9:05" }), { date: "2026-12-10", time: "09:05", duration: 30, notes: null });
  assert.ok(parseConsultInput({ date: "12/10/2026", time: "09:00" }).error);
  assert.ok(parseConsultInput({ date: "2026-12-10", time: "25:00" }).error);
  assert.ok(parseConsultInput({ date: "2026-12-10", time: "09:00", duration_minutes: 1 }).error);
});

test("booking a consult: open statuses become scheduled and hot; nothing else changes", async () => {
  const { env, shed, token } = await setup([
    { name: "A New", status: "new" }, { name: "B Contacted", status: "contacted" },
    { name: "C Quoted", status: "quoted" }, { name: "D Dormant", status: "dormant" }
  ]);
  shed.exec("UPDATE customers SET temp_override='cold', follow_up_at='2027-03-01' WHERE id=3");
  for (let id = 1; id <= 4; id++) {
    const r = await call(env, "POST", `/admin/customers/${id}/consults`, { token, body: { date: "2026-12-10", time: "14:00", notes: "kitchen-shed talk" } });
    assert.equal(r.status, 200, JSON.stringify(r.data));
    assert.equal(r.data.marked.status_changed, true);
    assert.equal(st(shed, id), "scheduled");
    assert.equal(tmp(shed, id).t, "hot");
  }
  assert.equal(tmp(shed, 3).f, "2027-03-01", "revisit date untouched");
  const v = (await call(env, "GET", "/admin/customers/1/scheduling", { token })).data;
  assert.equal(v.status, "scheduled");
  assert.equal(v.temperature, "hot");
  assert.equal(v.consults.length, 1);
  assert.equal(v.consults[0].duration_minutes, 30);
  assert.equal(v.consults[0].notes, "kitchen-shed talk");
});

test("edge cases: won keeps status (still hot), lost is left entirely alone", async () => {
  const { env, shed, token } = await setup([{ name: "W Won", status: "won" }, { name: "L Lost", status: "lost" }]);
  const w = await call(env, "POST", "/admin/customers/1/consults", { token, body: { date: "2026-12-10", time: "10:00" } });
  assert.equal(w.data.marked.status_changed, false);
  assert.equal(st(shed, 1), "won");
  assert.equal(tmp(shed, 1).t, "hot");
  const l = await call(env, "POST", "/admin/customers/2/consults", { token, body: { date: "2026-12-10", time: "11:00" } });
  assert.equal(l.status, 200);
  assert.equal(st(shed, 2), "lost");
  assert.equal(tmp(shed, 2).t, null);
  assert.match(l.data.marked.skipped, /closed/);
});

test("only the latest open order is moved; an older won order is not touched", async () => {
  const { env, shed, token } = await setup([{ name: "Two Orders", status: "won" }]);
  shed.exec(`INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (9,1,'Two','x@x.com','{}','quoted','2999-01-01T00:00:00Z')`);
  await call(env, "POST", "/admin/customers/1/consults", { token, body: { date: "2026-12-10", time: "10:00" } });
  assert.equal(st(shed, 9), "scheduled");
  assert.equal(st(shed, 1), "won");
});

test("cancelling a consult never downgrades the customer; overlapping consults are flagged", async () => {
  const { env, shed, token } = await setup([{ name: "A New", status: "new" }, { name: "B New", status: "new" }]);
  const a = await call(env, "POST", "/admin/customers/1/consults", { token, body: { date: "2026-12-10", time: "10:00", duration_minutes: 60 } });
  const b = await call(env, "POST", "/admin/customers/2/consults", { token, body: { date: "2026-12-10", time: "10:30" } });
  assert.equal(b.data.warnings.length, 1);
  assert.equal(b.data.warnings[0].kind, "consult_overlap");
  const c = await call(env, "POST", `/admin/consults/${a.data.id}/cancel`, { token });
  assert.equal(c.data.status, "cancelled");
  assert.equal(st(shed, 1), "scheduled");
  assert.equal(tmp(shed, 1).t, "hot");
  const none = await call(env, "POST", "/admin/customers/1/consults", { token, body: { date: "bad", time: "10:00" } });
  assert.equal(none.status, 400);
});

test("confirming a build plan schedules the customer too (won stays won, hot); a preview changes nothing", async () => {
  const { env, shed, token } = await setup([{ name: "Build Won", status: "won" }]);
  const pv = await call(env, "POST", "/admin/submissions/1/plan", { token, body: { anchor_date: "2026-12-15" } });
  assert.equal(pv.status, 200);
  assert.equal(tmp(shed, 1).t, null);
  const ok = await call(env, "POST", "/admin/submissions/1/plan", { token, body: { anchor_date: "2026-12-15", confirm: true } });
  assert.equal(ok.status, 200, JSON.stringify(ok.data));
  assert.equal(st(shed, 1), "won");
  assert.equal(tmp(shed, 1).t, "hot");
});

test("sales logins can use the control; unauthenticated cannot", async () => {
  const { env, token } = await setup([{ name: "A New", status: "new" }]);
  assert.equal((await call(env, "GET", "/admin/customers/1/scheduling")).status, 401);
  const u = (await call(env, "POST", "/portal/users", { token, body: { role: "sales", login: "rep", name: "Rep" } })).data;
  const s = (await call(env, "POST", "/portal/login", { body: { login: "rep", password: u.password } })).data.token;
  assert.equal((await call(env, "POST", "/admin/customers/1/consults", { token: s, body: { date: "2026-12-10", time: "10:00" } })).status, 200);
});

/* ---- Saturday-only second crew ---- */
test("saturday helpers: next Saturday on or after a day", () => {
  assert.equal(saturdayOnOrAfter("2026-12-19"), "2026-12-19");
  assert.equal(saturdayOnOrAfter("2026-12-14"), "2026-12-19");
  assert.equal(saturdayOnOrAfter("2026-12-20"), "2026-12-26");
  assert.ok(isSaturdayIso("2026-12-05") && !isSaturdayIso("2026-12-06"));
});

test("partner plan: concrete = prep Sat, pour Sat, install next Sat, shop Fri, materials Thu; taken Saturdays are skipped", () => {
  const p = planPartnerBuild("2026-12-09", { foundation: "concrete" });
  const by = Object.fromEntries(p.stages.map((s) => [s.item, s.install_date]));
  assert.deepEqual(by, { materials: "2026-12-17", shop: "2026-12-18", prep: "2026-12-05", pour: "2026-12-12", shed: "2026-12-19" });
  assert.ok(p.stages.filter((s) => ["prep", "pour", "shed"].includes(s.item)).every((s) => isSaturdayIso(s.install_date)));
  const skip = planPartnerBuild("2026-12-09", { foundation: "concrete", takenSaturdays: new Set(["2026-12-12"]) });
  /* 12-12 taken: pour on 12-19 would need prep on the taken 12-12, so the whole run moves to 12-26. */
  assert.equal(skip.stages.find((s) => s.item === "pour").install_date, "2026-12-26");
  assert.equal(skip.stages.find((s) => s.item === "prep").install_date, "2026-12-19");
  assert.equal(skip.skipped_saturdays, 2);
  const grav = planPartnerBuild("2026-12-09", { foundation: "gravel" });
  assert.equal(grav.stages.find((s) => s.item === "gravel").install_date, grav.stages.find((s) => s.item === "shed").install_date);
});

test("every Saturday is one open slot: open until a partner job is on it", () => {
  const ev = [{ id: 1, submission_id: 5, item: "shed", install_date: "2026-12-12", days: 1, assigned_crew_id: 2 },
              { id: 2, submission_id: 6, item: "shed", install_date: "2026-12-12", days: 1, assigned_crew_id: null }];
  const slots = saturdaySlots(ev, { from: "2026-12-08", weeks: 3, partnerId: 2, shedproId: 1 });
  assert.deepEqual(slots.map((s) => [s.date, s.open]), [["2026-12-12", false], ["2026-12-19", true], ["2026-12-26", true]]);
});

test("GET /admin/crew-slots lists the next Saturdays and who holds them", async () => {
  const { env, shed, token } = await setup([{ name: "P One", status: "won" }]);
  const crews = (await call(env, "GET", "/portal/crews", { token })).data.crews;
  const partner = crews.find((c) => c.key === "build_partner");
  await call(env, "POST", "/portal/jobs/1/crew", { token, body: { crew_id: partner.id } });
  const plan = await call(env, "POST", "/admin/submissions/1/plan", { token, body: { anchor_date: "2026-12-09", confirm: true } });
  assert.equal(plan.data.saturday_only.first_saturday, "2026-12-12");
  const r = (await call(env, "GET", "/admin/crew-slots?from=2026-12-07&weeks=3", { token })).data;
  assert.equal(r.crew.key, "build_partner");
  assert.deepEqual(r.slots.map((s) => [s.date, s.open]), [["2026-12-12", false], ["2026-12-19", true], ["2026-12-26", true]]);
});

/* ---- SP-61: consultation schedule (GET /admin/consultations) ---- */
test("SP-61 consultation schedule lists every booked consult with customer, address, rep; read-only", async () => {
  const { env, shed, token } = await setup([{ name: "Ann One", status: "quoted" }, { name: "Bob Two", status: "new" }]);
  shed.exec("UPDATE customers SET address='1 Main St', city='Logan', state='UT', zip='84321' WHERE id=1");
  await call(env, "POST", "/admin/customers/2/consults", { token, body: { date: "2026-12-12", time: "16:00", notes: "later" } });
  await call(env, "POST", "/admin/customers/1/consults", { token, body: { date: "2026-12-09", time: "14:00", notes: "earlier" } });
  const before = shed.prepare("SELECT count(*) n FROM consultations").get().n;
  const r = await call(env, "GET", "/admin/consultations", { token });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.count, 2);
  assert.deepEqual(r.data.consults.map((c) => c.customer_name), ["Ann One", "Bob Two"], "sorted by date then time");
  const a = r.data.consults[0];
  assert.equal(a.scheduled_date, "2026-12-09");
  assert.equal(a.scheduled_time, "14:00");
  assert.equal(a.duration_minutes, 30);
  assert.equal(a.address, "1 Main St, Logan, UT 84321");
  assert.equal(a.status, "scheduled");
  assert.equal(a.notes, "earlier");
  assert.equal(a.rep, null, "no closer stored -> no rep invented");
  assert.equal(a.customer_id, 1);
  assert.equal(shed.prepare("SELECT count(*) n FROM consultations").get().n, before, "listing writes nothing");
});

test("SP-61 consultation schedule needs a login; sales may read it; missing table -> empty list, not created", async () => {
  const { env, shed, token } = await setup([{ name: "A New", status: "new" }]);
  assert.equal((await call(env, "GET", "/admin/consultations")).status, 401);
  const u = (await call(env, "POST", "/portal/users", { token, body: { role: "sales", login: "rep2", name: "Rep" } })).data;
  const s = (await call(env, "POST", "/portal/login", { body: { login: "rep2", password: u.password } })).data.token;
  assert.equal((await call(env, "GET", "/admin/consultations", { token: s })).status, 200);
  shed.exec("DROP TABLE IF EXISTS consultations");
  const r = await call(env, "GET", "/admin/consultations", { token });
  assert.equal(r.status, 200);
  assert.deepEqual(r.data.consults, []);
  assert.equal(shed.prepare("SELECT count(*) n FROM sqlite_master WHERE name='consultations'").get().n, 0, "GET does not create the table");
});

/* ---- SP-61 partner: consultation schedule scoped to the partner's shared leads ---- */
test("SP-61 partner consultations: only consults for customers shared with the partner's team", async () => {
  const { env, shed, token } = await setup([
    { name: "Shared One", status: "quoted" }, { name: "Unshared Two", status: "quoted" }, { name: "Shared Three", status: "new" }
  ]);
  try { shed.exec("ALTER TABLE customers ADD COLUMN shared_team TEXT"); } catch (e) {}
  shed.exec("UPDATE customers SET shared_team='absolute_built' WHERE id IN (1,3)");
  await call(env, "POST", "/admin/customers/1/consults", { token, body: { date: "2026-12-08", time: "14:00", notes: "Katie Booked Appointment" } });
  await call(env, "POST", "/admin/customers/2/consults", { token, body: { date: "2026-12-09", time: "10:00", notes: "admin only" } });
  await call(env, "POST", "/admin/customers/3/consults", { token, body: { date: "2026-12-14", time: "14:00" } });

  const u = (await call(env, "POST", "/portal/users", { token, body: { role: "partner", login: "kayden@x.com", name: "Kayden", sales_team: "absolute_built" } })).data;
  const p = (await call(env, "POST", "/portal/login", { body: { portal: "team", login: "kayden@x.com", password: u.password } })).data.token;
  const r = await call(env, "GET", "/portal/partner/consultations", { token: p });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.deepEqual(r.data.consults.map((c) => c.customer_name), ["Shared One", "Shared Three"]);
  assert.equal(r.data.count, 2);
  for (const c of r.data.consults) {
    assert.equal("booked_by" in c, false, "no internal booked-by for partners");
    assert.equal("customer_status" in c, false);
  }
  assert.equal(JSON.stringify(r.data).includes("admin only"), false);
  assert.equal(JSON.stringify(r.data).includes("Unshared Two"), false);

  // admin still sees all three, with booked_by
  const a = await call(env, "GET", "/admin/consultations", { token });
  assert.equal(a.data.count, 3);
  assert.ok(a.data.consults.every((c) => "booked_by" in c));

  // unauthenticated and admin-route access
  assert.equal((await call(env, "GET", "/portal/partner/consultations")).status, 401);
  assert.equal((await call(env, "GET", "/admin/consultations", { token: p })).status, 403, "partner cannot use the admin list");
});
