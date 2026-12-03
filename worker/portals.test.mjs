// Role portals: sales allow-list, builder jobs, customer deposit gate.
// generic 500s.   node --experimental-sqlite worker/sessions.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import worker from "./index.js";
import { firstNameOrJob, partnerBuildPreview, partnerScheduleItem, partnerConsultPreview, hasMoneyFields, partnerSafeRenders } from "./portals.js";
const SCHEMA = fs.readFileSync(new URL("./schema.sql", import.meta.url), "utf8");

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
function mkEnv(extra = {}) {
  const shed = new DatabaseSync(":memory:"), crm = new DatabaseSync(":memory:");
  shed.exec(SCHEMA);
  return { _shed: shed, _crm: crm, env: { DB: makeD1(shed), CRM_DB: makeD1(crm), ADMIN_PASSWORD: "a", CRM_PASSWORD: "c",
    LEADS_PASSWORD: "l", ADMIN_SESSION_SECRET: "admin-secret", ...extra } };
}
async function call(env, method, path, { body, token, unlock } = {}) {
  const headers = { Origin: "https://potentianetwork.com", "Content-Type": "application/json" };
  if (token) headers.Authorization = "Bearer " + token;
  if (unlock) headers["X-Leads-Unlock"] = unlock;
  const r = await worker.fetch(new Request("https://api.test" + path, { method, headers, body: body ? JSON.stringify(body) : undefined }), env);
  let data = null; try { data = await r.json(); } catch (e) {}
  return { status: r.status, data };
}
async function setup() {
  const e = mkEnv(); const { env, _shed: db } = e;
  const now = new Date().toISOString();
  db.exec(`INSERT INTO customers (id,name,email,created_at,updated_at) VALUES (1,'Ana Buyer','ana@x.com','${now}','${now}'),(2,'Bo Other','bo@x.com','${now}','${now}')`);
  db.exec(`INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (10,1,'Ana','ana@x.com','{}','won','${now}'),(11,2,'Bo','bo@x.com','{}','won','${now}'),(12,2,'Bo','bo@x.com','{}','quoted','${now}')`);
  const admin = (await call(env, "POST", "/admin/login", { body: { password: "a" } })).data.token;
  return { env, db, admin };
}
const mk = async (env, admin, body) => (await call(env, "POST", "/portal/users", { token: admin, body })).data;
const login = async (env, l, p) => call(env, "POST", "/portal/login", { body: { login: l, password: p } });

test("only the owner can create accounts; password is returned once and stored hashed", async () => {
  const { env, db, admin } = await setup();
  const r = await mk(env, admin, { role: "sales", login: "nando", name: "Nando" });
  assert.equal(r.ok, true); assert.ok(r.password.length >= 16);
  const row = db.prepare("SELECT pass_hash FROM portal_users WHERE login='nando'").get();
  assert.ok(row.pass_hash.startsWith("pbkdf2$") && !row.pass_hash.includes(r.password));
  const s = (await login(env, "nando", r.password)).data.token;
  assert.equal((await call(env, "POST", "/portal/users", { token: s, body: { role: "sales", login: "evil" } })).status, 401);
  assert.equal((await login(env, "nando", "wrong")).status, 401);
});

test("sales: CRM lead routes allowed, money/pricing routes 403 (not 401)", async () => {
  const { env, admin } = await setup();
  const r = await mk(env, admin, { role: "sales", login: "nando", name: "Nando" });
  const s = (await login(env, "nando", r.password)).data.token;
  assert.equal((await call(env, "GET", "/admin/customers", { token: s })).status, 200);
  assert.equal((await call(env, "GET", "/admin/pricing", { token: s })).status, 403);
  assert.equal((await call(env, "GET", "/admin/dashboard", { token: s })).status, 403);
  assert.equal((await call(env, "POST", "/admin/submissions/10/adjustments", { token: s, body: { adjustments: [] } })).status, 403);
  assert.equal((await call(env, "POST", "/admin/invoices/1/void", { token: s, body: {} })).status, 403);
  assert.equal((await call(env, "GET", "/admin/pricing", { token: admin })).status, 200); // owner unchanged
});

test("builder sees only assigned won jobs, can clock, note, expense; not others", async () => {
  const { env, admin, db } = await setup();
  const sales = (await login(env, "nando", (await mk(env, admin, { role: "sales", login: "nando" })).password)).data.token;
  const b = await mk(env, admin, { role: "builder", login: "cristian", name: "Cristian" });
  const bid = db.prepare("SELECT id FROM portal_users WHERE login='cristian'").get().id;
  assert.equal((await call(env, "POST", "/portal/jobs/12/assign", { token: sales, body: { builder_id: bid } })).status, 409); // not won
  assert.equal((await call(env, "POST", "/portal/jobs/10/assign", { token: sales, body: { builder_id: bid } })).status, 200);
  const t = (await login(env, "cristian", b.password)).data.token;
  const jobs = (await call(env, "GET", "/portal/builder/jobs", { token: t })).data.jobs;
  assert.deepEqual(jobs.map((j) => j.id), [10]);
  assert.equal(JSON.stringify(jobs).includes("redline"), false);
  assert.equal((await call(env, "POST", "/portal/builder/jobs/10/clock", { token: t })).data.clocked, "in");
  assert.equal((await call(env, "POST", "/portal/builder/jobs/10/clock", { token: t })).data.clocked, "out");
  assert.equal((await call(env, "POST", "/portal/builder/jobs/10/notes", { token: t, body: { text: "Framing done" } })).status, 200);
  assert.equal((await call(env, "POST", "/portal/builder/jobs/10/expenses", { token: t, body: { amount: 42.5, photo: "data:image/png;base64,AAAA" } })).status, 200);
  assert.equal((await call(env, "POST", "/portal/builder/jobs/11/notes", { token: t, body: { text: "x" } })).status, 403);
  assert.equal((await call(env, "GET", "/admin/customers", { token: t })).status, 403);
});

test("customer account only after deposit; sees own order only", async () => {
  const { env, admin, db } = await setup();
  assert.equal((await call(env, "POST", "/portal/users", { token: admin, body: { role: "customer", login: "ana@x.com", customer_id: 1 } })).status, 409);
  db.exec(`INSERT INTO payments (customer_id,amount,method,paid_at,created_at) VALUES (1,500,'cash','2026-11-01','2026-11-01')`);
  const c = await mk(env, admin, { role: "customer", login: "ana@x.com", customer_id: 1, name: "Ana" });
  const t = (await login(env, "ana@x.com", c.password)).data.token;
  const o = await call(env, "GET", "/portal/customer/order", { token: t });
  assert.equal(o.status, 200); assert.equal(o.data.order_id, 10); assert.ok(o.data.warranties.length);
  assert.equal((await call(env, "GET", "/portal/builder/jobs", { token: t })).status, 403);
  assert.equal((await call(env, "GET", "/admin/customers/2", { token: t })).status, 403);
});

test("separate login pages: team page refuses customers, customer page refuses team", async () => {
  const { env, admin, db } = await setup();
  db.exec(`INSERT INTO payments (customer_id,amount,method,paid_at,created_at) VALUES (1,500,'cash','2026-11-01','2026-11-01')`);
  const c = await mk(env, admin, { role: "customer", login: "ana@x.com", customer_id: 1 });
  const s = await mk(env, admin, { role: "sales", login: "nando" });
  const pl = (l, p, portal) => call(env, "POST", "/portal/login", { body: { login: l, password: p, portal } });
  assert.equal((await pl("ana@x.com", c.password, "team")).status, 401);
  assert.equal((await pl("ana@x.com", c.password, "customer")).status, 200);
  assert.equal((await pl("nando", s.password, "customer")).status, 401);
  assert.equal((await pl("nando", s.password, "team")).status, 200);
});

import { addressPassword } from "./portals.js";
test("addressPassword: street line only, lowercase, punctuation stripped, short -> null", () => {
  assert.equal(addressPassword("123 N Main St."), "123 n main st");
  assert.equal(addressPassword("  2645 S  Highway 89 "), "2645 s highway 89");
  assert.equal(addressPassword("#4, Elm"), "4 elm");
  assert.equal(addressPassword("1 A"), null);
  assert.equal(addressPassword(null), null);
});
test("customer create/reset use street address (not city/zip); fallback random; team stays random", async () => {
  const { env, admin, db } = await setup();
  db.exec(`UPDATE customers SET address='123 N Main St.', city='Provo', state='UT', zip='84601' WHERE id=1`);
  db.exec(`INSERT INTO payments (customer_id,amount,method,paid_at,created_at) VALUES (1,500,'cash','2026-11-01','2026-11-01'),(2,500,'cash','2026-11-01','2026-11-01')`);
  const c = await mk(env, admin, { role: "customer", login: "ana@x.com", customer_id: 1 });
  assert.equal(c.password, "123 n main st"); assert.equal(c.password_source, "address");
  assert.equal((await call(env, "POST", "/portal/login", { body: { login: "ana@x.com", password: "123 n main st", portal: "customer" } })).status, 200);
  const uid = db.prepare("SELECT id FROM portal_users WHERE login='ana@x.com'").get().id;
  const r = (await call(env, "POST", `/portal/users/${uid}/reset`, { token: admin })).data;
  assert.equal(r.password, "123 n main st"); assert.equal(r.password_source, "address");
  const b = await mk(env, admin, { role: "customer", login: "bo@x.com", customer_id: 2 });
  assert.equal(b.password_source, "random"); assert.equal(b.password.length, 16);
  const s = await mk(env, admin, { role: "sales", login: "nando" });
  assert.equal(s.password_source, "random"); assert.equal(s.password.length, 16);
  const sid = db.prepare("SELECT id FROM portal_users WHERE login='nando'").get().id;
  const sr = (await call(env, "POST", `/portal/users/${sid}/reset`, { token: admin })).data;
  assert.equal(sr.password_source, "random"); assert.equal(sr.password.length, 16);
});

test("owner can set advisor/builder password; customer set refused; login works", async () => {
  const { env, admin, db } = await setup();
  const s = await mk(env, admin, { role: "builder", login: "cristian", name: "Cristian" });
  assert.equal(s.password_source, "random");
  const id = db.prepare("SELECT id FROM portal_users WHERE login='cristian'").get().id;
  const bad = await call(env, "POST", `/portal/users/${id}/password`, { token: admin, body: { password: "short" } });
  assert.equal(bad.status, 400);
  const set = await call(env, "POST", `/portal/users/${id}/password`, { token: admin, body: { password: "MyShopPass1" } });
  assert.equal(set.status, 200);
  assert.equal(set.data.password_source, "owner");
  assert.equal(set.data.password, "MyShopPass1");
  assert.equal((await call(env, "POST", "/portal/login", { body: { login: "cristian", password: "MyShopPass1", portal: "team" } })).status, 200);
  assert.equal((await call(env, "POST", "/portal/login", { body: { login: "cristian", password: s.password, portal: "team" } })).status, 401);
  db.exec(`INSERT INTO payments (customer_id,amount,method,paid_at,created_at) VALUES (1,500,'cash','2026-11-01','2026-11-01')`);
  db.exec(`UPDATE customers SET address='9 Oak Rd' WHERE id=1`);
  await mk(env, admin, { role: "customer", login: "c@x.com", customer_id: 1 });
  const cid = db.prepare("SELECT id FROM portal_users WHERE login='c@x.com'").get().id;
  const refused = await call(env, "POST", `/portal/users/${cid}/password`, { token: admin, body: { password: "notallowed1" } });
  assert.equal(refused.status, 400);
});

test("partner sales team: zero data until owner shares; only shared leads; no /admin access", async () => {
  const { env, admin, db } = await setup();
  assert.equal((await mk(env, admin, { role: "partner", login: "rep@x.com" })).error, "sales_team required");
  const r = await mk(env, admin, { role: "partner", login: "Lead@AbsoluteBuilt.com", name: "Lead", sales_team: "absolute_built" });
  assert.equal(r.ok, true);
  const t = (await call(env, "POST", "/portal/login", { body: { portal: "team", login: "lead@absolutebuilt.com", password: r.password } })).data.token;
  // new login sees nothing
  const empty = (await call(env, "GET", "/portal/partner/leads", { token: t })).data;
  assert.deepEqual(empty.leads, []);
  // every CRM / money route is closed to partner
  for (const [m, p] of [["GET", "/admin/customers"], ["GET", "/admin/customers/1"], ["GET", "/admin/schedule"], ["GET", "/admin/dashboard"],
    ["GET", "/admin/pricing"], ["GET", "/admin/activity"], ["GET", "/admin/submissions/10"], ["GET", "/admin/production"]]) {
    assert.equal((await call(env, m, p, { token: t })).status, 403, p);
  }
  for (const p of ["/portal/builders", "/portal/jobs/10/assign", "/portal/users", "/portal/teams", "/portal/share/1", "/portal/builder/jobs", "/portal/customer/order"]) {
    assert.ok([401, 403, 404].includes((await call(env, "GET", p, { token: t })).status), p);
  }
  assert.ok([401, 403].includes((await call(env, "POST", "/portal/share/1", { token: t, body: { team: "absolute_built" } })).status));
  // owner shares one lead -> only that one shows; no money fields
  assert.equal((await call(env, "POST", "/portal/share/1", { token: admin, body: { team: "nope" } })).status, 400);
  assert.equal((await call(env, "POST", "/portal/share/1", { token: admin, body: { team: "absolute_built" } })).status, 200);
  const one = (await call(env, "GET", "/portal/partner/leads", { token: t })).data.leads;
  assert.deepEqual(one.map((c) => c.id), [1]);
  assert.equal("details" in one[0] || "total" in one[0], false);
  const teams = (await call(env, "GET", "/portal/teams", { token: admin })).data.teams;
  assert.equal(teams[0].shared, 1); assert.ok(teams[0].internal.includes("February"));
  assert.equal(JSON.stringify(one).includes("February"), false);
  // unshare -> empty again
  await call(env, "POST", "/portal/share/1", { token: admin, body: { team: null } });
  assert.deepEqual((await call(env, "GET", "/portal/partner/leads", { token: t })).data.leads, []);
  // disabled login is cut off immediately
  const uid = db.prepare("SELECT id FROM portal_users WHERE login='lead@absolutebuilt.com'").get().id;
  await call(env, "POST", `/portal/users/${uid}/disable`, { token: admin });
  assert.equal((await call(env, "GET", "/portal/partner/leads", { token: t })).status, 403);
});


test("partner lead list and detail: assigned lead opens with contact, design, notes; no money; others 404", async () => {
  const { env, admin, db } = await setup();
  const r = await mk(env, admin, { role: "partner", login: "rep@ab.com", name: "Rep", sales_team: "absolute_built" });
  const t = (await call(env, "POST", "/portal/login", { body: { portal: "team", login: "rep@ab.com", password: r.password } })).data.token;
  const now = new Date().toISOString();
  db.exec(`UPDATE customers SET address='100 Example Lane', city='Preview', state='UT', zip='00000', phone='555-010-0142' WHERE id=1`);
  const details = JSON.stringify({
    quotedPrice: 99999,
    redline: { total: 111 },
    permalink: "https://www.shedpro-utah.com/designer.html?d=previewAna",
    renders: {
      perspective: "https://preview.example/shed-render.jpg",
      front: "http://insecure.example/front.jpg",
      left: "javascript:alert(1)",
      back: "/relative.jpg",
      right: "https://preview.example/right.jpg"
    },
    config: { w: 10, l: 16, style: "aframe", siding: "LP SmartSide", roofType: "shingle",
      colorNames: { siding: "Cyberspace", trim: "Alabaster", roof: "Black Asphalt" } }
  });
  db.prepare("UPDATE submissions SET details=? WHERE id=10").run(details);
  db.exec(`INSERT INTO notes (customer_id, text, created_at) VALUES (1, 'Park in the driveway (preview note)', '${now}')`);
  db.exec(`INSERT INTO notes (customer_id, text, created_at) VALUES (2, 'Bo secret note must not leak', '${now}')`);
  assert.equal((await call(env, "POST", "/portal/share/1", { token: admin, body: { team: "absolute_built" } })).status, 200);

  const list = await call(env, "GET", "/portal/partner/leads", { token: t });
  assert.equal(list.status, 200);
  assert.deepEqual(list.data.leads.map((c) => c.id), [1]);
  const row = list.data.leads[0];
  assert.equal(row.name, "Ana Buyer");
  assert.equal(row.phone, "555-010-0142");
  assert.equal(row.latest_status, "won");
  assert.equal(row.latest_note, "Park in the driveway (preview note)");
  assert.match(String(row.latest_summary || ""), /10x16/);
  assert.equal(row.latest_build && row.latest_build.style_label, "Gable / A-Frame");
  assert.equal(hasMoneyFields(list.data), false);
  assert.equal("latest_quoted_price" in row, false);
  assert.equal("payments" in row, false);
  assert.ok(row.design_url && /designer\.html\?d=/.test(row.design_url));
  assert.equal(JSON.stringify(list.data).includes("99999"), false);
  assert.equal(JSON.stringify(list.data).includes("Bo secret"), false);

  const detail = await call(env, "GET", "/portal/partner/leads/1", { token: t });
  assert.equal(detail.status, 200);
  assert.equal(detail.data.customer.name, "Ana Buyer");
  assert.equal(detail.data.customer.address, "100 Example Lane");
  assert.equal(detail.data.customer.phone, "555-010-0142");
  assert.equal((detail.data.notes || []).some((n) => n.text === "Park in the driveway (preview note)"), true);
  assert.equal((detail.data.notes || []).some((n) => /Bo secret/.test(n.text)), false);
  assert.equal(detail.data.submissions.length, 1);
  assert.equal(detail.data.submissions[0].status, "won");
  assert.equal(detail.data.submissions[0].build.w, 10);
  assert.equal(detail.data.submissions[0].build.l, 16);
  assert.ok(detail.data.submissions[0].design_url);
  assert.equal(hasMoneyFields(detail.data), false);
  assert.equal(JSON.stringify(detail.data).includes("99999"), false);
  assert.equal("payments" in detail.data, false);
  assert.equal("quotedPrice" in (detail.data.submissions[0] || {}), false);
  assert.ok(!("details" in (detail.data.submissions[0] || {})));
  assert.deepEqual(detail.data.submissions[0].renders, {
    perspective: "https://preview.example/shed-render.jpg",
    right: "https://preview.example/right.jpg"
  });
  assert.equal(JSON.stringify(detail.data).includes("javascript:"), false);
  assert.equal(JSON.stringify(detail.data).includes("http://insecure"), false);
  assert.equal("renders" in (list.data.leads[0] || {}), false);

  assert.equal((await call(env, "GET", "/portal/partner/leads/2", { token: t })).status, 404);
  assert.equal((await call(env, "GET", "/admin/customers/1", { token: t })).status, 403);
});

test("partner consult request: question and call-back details, no design, no money", async () => {
  const { env, admin, db } = await setup();
  const r = await mk(env, admin, { role: "partner", login: "rep@ab.com", name: "Rep", sales_team: "absolute_built" });
  const t = (await call(env, "POST", "/portal/login", { body: { portal: "team", login: "rep@ab.com", password: r.password } })).data.token;
  const now = new Date().toISOString();
  db.exec(`INSERT INTO customers (id,name,phone,created_at,updated_at) VALUES (3,'Preview Consult','555-010-0199','${now}','${now}')`);
  const details = JSON.stringify({
    consult: true,
    question: "When can we talk about a backyard shed? (preview question)",
    bestTime: "Evenings after 6",
    step: "size",
    trigger: "button",
    config: null,
    permalink: null,
    estimateAtRequest: 88888,
    quotedPrice: 77777
  });
  db.prepare("INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (30,3,'Preview Consult','preview.consult@example.com',?,'new',?)").run(details, now);
  assert.equal((await call(env, "POST", "/portal/share/3", { token: admin, body: { team: "absolute_built" } })).status, 200);

  const list = await call(env, "GET", "/portal/partner/leads", { token: t });
  assert.equal(list.status, 200);
  const row = (list.data.leads || []).find((c) => c.id === 3);
  assert.ok(row);
  assert.equal(row.latest_is_consult, true);
  assert.equal(hasMoneyFields(list.data), false);
  assert.equal(JSON.stringify(list.data).includes("88888"), false);
  assert.equal(JSON.stringify(list.data).includes("77777"), false);

  const detail = await call(env, "GET", "/portal/partner/leads/3", { token: t });
  assert.equal(detail.status, 200);
  const sub = detail.data.submissions[0];
  assert.equal(sub.consult, true);
  assert.equal(sub.question, "When can we talk about a backyard shed? (preview question)");
  assert.equal(sub.best_time, "Evenings after 6");
  assert.equal(sub.step, "size");
  assert.equal(sub.trigger, "button");
  assert.equal(sub.design_url, null);
  assert.equal(!!(sub.build && (sub.build.w || sub.build.style)), false);
  assert.equal("estimateAtRequest" in sub, false);
  assert.equal("quotedPrice" in sub, false);
  assert.equal(hasMoneyFields(detail.data), false);
  assert.equal(JSON.stringify(detail.data).includes("88888"), false);
  assert.equal(JSON.stringify(detail.data).includes("77777"), false);
});

test("partnerConsultPreview keeps question/time/step, never estimateAtRequest", () => {
  assert.equal(partnerConsultPreview({ consult: false, question: "no" }), null);
  assert.equal(partnerConsultPreview(null), null);
  const q = partnerConsultPreview({
    consult: true,
    question: "Q",
    bestTime: "mornings",
    step: "style",
    trigger: "nudge",
    heardAbout: "neighbor",
    estimateAtRequest: 12345,
    quotedPrice: 9
  });
  assert.equal(q.consult, true);
  assert.equal(q.question, "Q");
  assert.equal(q.best_time, "mornings");
  assert.equal(q.step, "style");
  assert.equal(q.trigger, "nudge");
  assert.equal(q.heard_about, "neighbor");
  assert.equal("estimateAtRequest" in q, false);
  assert.equal("quotedPrice" in q, false);
  assert.equal(hasMoneyFields(q), false);
});


test("firstNameOrJob: first name, or Job when empty", () => {
  assert.equal(firstNameOrJob("Stephanie Padilla"), "Stephanie");
  assert.equal(firstNameOrJob("Sierra Ransdell"), "Sierra");
  assert.equal(firstNameOrJob("  Bo Other  "), "Bo");
  assert.equal(firstNameOrJob(""), "Job");
  assert.equal(firstNameOrJob(null), "Job");
});

test("partnerBuildPreview keeps style/size/siding/roof/colors, never prices", () => {
  assert.deepEqual(partnerBuildPreview({
    w: 10, l: 16, style: "aframe", siding: "LP SmartSide", roofType: "shingle",
    quotedPrice: 99, redline: { total: 1 },
    colorNames: { siding: "Cyberspace", trim: "Alabaster", roof: "Black Asphalt" }
  }), {
    w: 10, l: 16, style: "aframe", style_label: "Gable / A-Frame", siding: "LP SmartSide",
    roof: "Shingle", colors: { siding: "Cyberspace", trim: "Alabaster", roof: "Black Asphalt" }
  });
  assert.equal(partnerBuildPreview(null), null);
  const blob = JSON.stringify(partnerBuildPreview({ w: 8, l: 12, quotedPrice: 99999, redline: { total: 12 }, notes: "secret" }));
  assert.equal(blob.includes("99999"), false);
  assert.equal(blob.includes("redline"), false);
  assert.equal(blob.includes("secret"), false);
});

test("partnerScheduleItem redacts other customers and keeps own contact", () => {
  const deps = {
    configSummary: (c) => (c && c.w && c.l ? c.w + "x" + c.l + " ft" : ""),
    designLinkFor: (d) => (d && d.permalink ? "https://www.shedpro-utah.com/designer.html?d=abc" : "")
  };
  const details = JSON.stringify({ quotedPrice: 99999, permalink: "https://x.test/?d=abc", config: { w: 12, l: 20, style: "aframe", roofType: "metal", colorNames: { roof: "Charcoal" } } });
  const other = partnerScheduleItem({
    id: 1, submission_id: 11, item: "shed", install_date: "2027-02-12", days: 1,
    note: "gate code 9999", done_at: null, customer_id: 2, customer_name: "Stephanie Padilla",
    customer_email: "steph@x.com", customer_phone: "555-0100", address: "9 Secret Rd",
    city: "Ogden", state: "UT", zip: "84401", shared_team: null, details
  }, "absolute_built", deps);
  assert.equal(other.own, false);
  assert.equal(other.customer_name, "Stephanie");
  assert.equal(other.summary, "12x20 ft");
  assert.equal(other.design_url, "https://www.shedpro-utah.com/designer.html?d=abc");
  assert.equal(other.build.w, 12);
  assert.equal(other.build.roof, "Metal");
  assert.equal(other.build.colors.roof, "Charcoal");
  assert.equal("customer_phone" in other, false);
  assert.equal("customer_email" in other, false);
  assert.equal("address" in other, false);
  assert.equal("note" in other, false);
  assert.equal("customer_id" in other, false);
  assert.equal("submission_id" in other, false);
  assert.equal("quoted_price" in other, false);
  assert.equal("calendar_url" in other, false);
  const blob = JSON.stringify(other);
  assert.equal(blob.includes("99999"), false);
  assert.equal(blob.includes("Padilla"), false);
  assert.equal(blob.includes("steph@x.com"), false);
  assert.equal(blob.includes("555-0100"), false);
  assert.equal(blob.includes("Secret"), false);
  assert.equal(blob.includes("gate code"), false);

  const own = partnerScheduleItem({
    id: 2, submission_id: 10, item: "shed", install_date: "2027-02-10", days: 2,
    note: "side gate", done_at: null, customer_id: 1, customer_name: "Sierra Ransdell",
    customer_email: "sierra@x.com", customer_phone: "555-0101", address: "1 Main St",
    city: "Tremonton", state: "UT", zip: "84337", shared_team: "absolute_built", details
  }, "absolute_built", deps);
  assert.equal(own.own, true);
  assert.equal(own.customer_name, "Sierra Ransdell");
  assert.equal(own.customer_phone, "555-0101");
  assert.equal(own.customer_email, "sierra@x.com");
  assert.ok(own.address.includes("1 Main St"));
  assert.ok(own.address.includes("84337"));
  assert.equal(own.note, "side gate");
  assert.equal(own.customer_id, 1);
  assert.equal(own.submission_id, 10);
  assert.equal("quoted_price" in own, false);
  assert.equal("calendar_url" in own, false);
  assert.equal(JSON.stringify(own).includes("99999"), false);
});

test("partner schedule: own jobs full contact, others preview only; admin schedule still 403", async () => {
  const { env, db, admin } = await setup();
  const now = new Date().toISOString();
  db.exec(`UPDATE customers SET phone='555-0101', address='1 Main St', city='Tremonton', state='UT', zip='84337' WHERE id=1`);
  db.exec(`UPDATE customers SET name='Stephanie Padilla', email='steph@x.com', phone='555-0100', address='9 Secret Rd', city='Ogden', state='UT', zip='84401' WHERE id=2`);
  const details = JSON.stringify({
    quotedPrice: 99999,
    permalink: "https://www.shedpro-utah.com/designer.html?d=abc123xyz",
    config: { w: 10, l: 16, style: "aframe", siding: "LP SmartSide", roofType: "shingle",
      colorNames: { siding: "Cyberspace", trim: "Alabaster", roof: "Black Asphalt" } }
  });
  db.prepare("UPDATE submissions SET details=? WHERE id IN (10,11,12)").run(details);
  db.exec(`INSERT INTO installs (submission_id, item, install_date, days, note, created_at) VALUES
    (10, 'shed', '2027-02-10', 2, 'side gate', '${now}'),
    (11, 'shed', '2027-02-12', 1, 'gate code 9999', '${now}'),
    (12, 'shed', '2027-03-01', 1, 'quoted only — must not show', '${now}')`);

  const r = await mk(env, admin, { role: "partner", login: "lead@absolutebuilt.com", name: "Lead", sales_team: "absolute_built" });
  const t = (await call(env, "POST", "/portal/login", { body: { portal: "team", login: "lead@absolutebuilt.com", password: r.password } })).data.token;
  const sales = await mk(env, admin, { role: "sales", login: "advisor", name: "Advisor" });
  const st = (await call(env, "POST", "/portal/login", { body: { portal: "team", login: "advisor", password: sales.password } })).data.token;

  assert.equal((await call(env, "GET", "/portal/partner/schedule")).status, 401);
  assert.equal((await call(env, "GET", "/portal/partner/schedule", { token: st })).status, 403);
  assert.equal((await call(env, "GET", "/admin/schedule", { token: t })).status, 403);

  assert.equal((await call(env, "POST", "/portal/share/1", { token: admin, body: { team: "absolute_built" } })).status, 200);

  const res = await call(env, "GET", "/portal/partner/schedule", { token: t });
  assert.equal(res.status, 200, JSON.stringify(res.data));
  const jobs = res.data.installs;
  assert.equal(jobs.length, 2, "quoted order install must be excluded");
  const ana = jobs.find((j) => j.own);
  const steph = jobs.find((j) => !j.own);
  assert.ok(ana && steph);

  assert.equal(ana.customer_name, "Ana Buyer");
  assert.equal(ana.customer_id, 1);
  assert.equal(ana.submission_id, 10);
  assert.equal(ana.customer_phone, "555-0101");
  assert.equal(ana.customer_email, "ana@x.com");
  assert.ok(ana.address.includes("1 Main St"));
  assert.equal(ana.note, "side gate");
  assert.ok(ana.summary.includes("10x16"));
  assert.ok(ana.design_url.includes("d=abc123xyz"));
  assert.equal("quoted_price" in ana, false);
  assert.equal("calendar_url" in ana, false);

  assert.equal(steph.customer_name, "Stephanie");
  assert.equal(steph.install_date, "2027-02-12");
  assert.ok(steph.summary.includes("10x16"));
  assert.ok(steph.design_url && steph.design_url.includes("d=abc123xyz"));
  assert.equal(steph.build.style, "aframe");
  assert.equal(steph.build.style_label, "Gable / A-Frame");
  assert.equal(steph.build.roof, "Shingle");
  assert.equal(steph.build.colors.siding, "Cyberspace");
  assert.equal(ana.build.colors.roof, "Black Asphalt");
  for (const k of ["customer_phone", "customer_email", "address", "note", "customer_id", "submission_id", "quoted_price", "calendar_url"]) {
    assert.equal(k in steph, false, k);
  }
  const blob = JSON.stringify(res.data);
  assert.equal(blob.includes("99999"), false);
  assert.equal(blob.includes("Padilla"), false);
  assert.equal(blob.includes("steph@x.com"), false);
  assert.equal(blob.includes("555-0100"), false);
  assert.equal(blob.includes("Secret"), false);
  assert.equal(blob.includes("gate code"), false);
  assert.equal(blob.includes("quoted only"), false);

  const filtered = (await call(env, "GET", "/portal/partner/schedule?from=2027-02-11", { token: t })).data.installs;
  assert.deepEqual(filtered.map((j) => j.install_date), ["2027-02-12"]);
});


test("partner sales writes: followup, note, call, status on shared leads only; unshared is 403 with no change", async () => {
  const { env, admin, db } = await setup();
  const r = await mk(env, admin, { role: "partner", login: "rep@ab.com", name: "Rep", sales_team: "absolute_built" });
  const t = (await call(env, "POST", "/portal/login", { body: { portal: "team", login: "rep@ab.com", password: r.password } })).data.token;
  assert.equal((await call(env, "POST", "/portal/share/1", { token: admin, body: { team: "absolute_built" } })).status, 200);

  const noteCount = () => db.prepare("SELECT COUNT(*) AS n FROM notes WHERE customer_id=1").get().n;
  const notesBefore = noteCount();

  // unshared customer (Bo, id 2) — every write is 403 and changes nothing
  const unsharedNote = await call(env, "POST", "/portal/partner/leads/2/notes", { token: t, body: { text: "should not land" } });
  assert.equal(unsharedNote.status, 403);
  assert.equal(db.prepare("SELECT COUNT(*) AS n FROM notes WHERE customer_id=2 AND text='should not land'").get().n, 0);

  const unsharedFu = await call(env, "POST", "/portal/partner/leads/2/followup", { token: t, body: { temperature: "hot", follow_up_at: "2027-03-01" } });
  assert.equal(unsharedFu.status, 403);
  const bo = db.prepare("SELECT temp_override, follow_up_at FROM customers WHERE id=2").get();
  assert.equal(bo.temp_override || null, null);
  assert.equal(bo.follow_up_at || null, null);

  const boStatusBefore = db.prepare("SELECT status FROM submissions WHERE id=11").get().status;
  assert.equal((await call(env, "POST", "/portal/partner/leads/2/status", { token: t, body: { submission_id: 11, status: "lost" } })).status, 403);
  assert.equal(db.prepare("SELECT status FROM submissions WHERE id=11").get().status, boStatusBefore);

  assert.equal((await call(env, "POST", "/portal/partner/leads/2/calls", { token: t, body: { direction: "outbound", outcome: "connected" } })).status, 403);

  // cannot point a shared lead's status at someone else's submission
  assert.equal((await call(env, "POST", "/portal/partner/leads/1/status", { token: t, body: { submission_id: 11, status: "contacted" } })).status, 403);
  assert.equal(db.prepare("SELECT status FROM submissions WHERE id=11").get().status, boStatusBefore);

  // shared lead writes work
  const fu = await call(env, "POST", "/portal/partner/leads/1/followup", { token: t, body: { temperature: "warm", follow_up_at: "2027-03-15" } });
  assert.equal(fu.status, 200);
  assert.equal(fu.data.temperature, "warm");
  assert.equal(fu.data.follow_up_at, "2027-03-15");
  assert.equal(hasMoneyFields(fu.data), false);
  const list = await call(env, "GET", "/portal/partner/leads", { token: t });
  assert.equal(list.data.leads[0].temp_override, "warm");
  assert.equal(list.data.leads[0].follow_up_at, "2027-03-15");
  const detail = await call(env, "GET", "/portal/partner/leads/1", { token: t });
  assert.equal(detail.data.customer.temp_override, "warm");
  assert.equal(detail.data.customer.follow_up_at, "2027-03-15");

  const note = await call(env, "POST", "/portal/partner/leads/1/notes", { token: t, body: { text: "  Called, will send a new 3D  " } });
  assert.equal(note.status, 200);
  assert.equal(note.data.ok, true);
  assert.equal(noteCount(), notesBefore + 1);
  const after = await call(env, "GET", "/portal/partner/leads/1", { token: t });
  assert.equal(after.data.notes[0].text, "Called, will send a new 3D");

  const logged = await call(env, "POST", "/portal/partner/leads/1/calls", { token: t, body: { direction: "outbound", outcome: "voicemail", notes: "Left a message" } });
  assert.equal(logged.status, 200);
  const calls = (await call(env, "GET", "/portal/partner/leads/1", { token: t })).data.calls;
  assert.equal(calls[0].outcome, "voicemail");
  assert.equal(calls[0].direction, "outbound");
  assert.equal(calls[0].notes, "Left a message");

  const st = await call(env, "POST", "/portal/partner/leads/1/status", { token: t, body: { status: "contacted" } });
  assert.equal(st.status, 200);
  assert.equal(db.prepare("SELECT status FROM submissions WHERE id=10").get().status, "contacted");

  // validation
  assert.equal((await call(env, "POST", "/portal/partner/leads/1/followup", { token: t, body: { temperature: "on-fire" } })).status, 400);
  assert.equal((await call(env, "POST", "/portal/partner/leads/1/notes", { token: t, body: { text: "   " } })).status, 400);
  assert.equal((await call(env, "POST", "/portal/partner/leads/1/calls", { token: t, body: { direction: "sideways", outcome: "connected" } })).status, 400);
  assert.equal((await call(env, "POST", "/portal/partner/leads/1/status", { token: t, body: { status: "superseded" } })).status, 400);

  // still no money, still cannot use admin write routes
  assert.equal(hasMoneyFields((await call(env, "GET", "/portal/partner/leads/1", { token: t })).data), false);
  assert.equal((await call(env, "POST", "/admin/customers/1/notes", { token: t, body: { text: "admin path" } })).status, 403);
  assert.equal((await call(env, "POST", "/admin/customers/1/followup", { token: t, body: { temperature: "hot" } })).status, 403);
  assert.equal((await call(env, "POST", "/admin/submissions/status", { token: t, body: { id: 10, status: "lost" } })).status, 403);

  // unshare, then a write is 403 and does not change the saved temperature
  assert.equal((await call(env, "POST", "/portal/share/1", { token: admin, body: { team: null } })).status, 200);
  const afterUnshare = await call(env, "POST", "/portal/partner/leads/1/followup", { token: t, body: { temperature: "hot", follow_up_at: "2028-01-01" } });
  assert.equal(afterUnshare.status, 403);
  const still = db.prepare("SELECT temp_override, follow_up_at FROM customers WHERE id=1").get();
  assert.equal(still.temp_override, "warm");
  assert.equal(still.follow_up_at, "2027-03-15");
  const notesAfterUnshare = noteCount();
  assert.equal((await call(env, "POST", "/portal/partner/leads/1/notes", { token: t, body: { text: "after unshare" } })).status, 403);
  assert.equal(noteCount(), notesAfterUnshare);
});

test("partnerSafeRenders keeps https elevations only and never returns prices", () => {
  assert.deepEqual(partnerSafeRenders({
    quotedPrice: 99999,
    renders: {
      perspective: "https://preview.example/p.jpg",
      front: "http://insecure.example/f.jpg",
      left: "javascript:alert(1)",
      back: "/relative.jpg",
      right: "https://preview.example/r.jpg"
    }
  }), { perspective: "https://preview.example/p.jpg", right: "https://preview.example/r.jpg" });
  assert.equal(partnerSafeRenders({ renders: { perspective: "http://x/y.jpg" } }), null);
  assert.equal(partnerSafeRenders({ renders: {} }), null);
  assert.equal(partnerSafeRenders(null), null);
  assert.equal(partnerSafeRenders({ quotedPrice: 1 }), null);
});

test("build partner: assign only when won; default is ShedPro; partner sees only their on-site jobs", async () => {
  const { env, admin, db } = await setup();
  const now = new Date().toISOString();
  db.exec(`INSERT INTO installs (submission_id,item,install_date,days,created_at) VALUES
    (10,'materials','2026-12-10',1,'${now}'),
    (10,'shop','2026-12-11',1,'${now}'),
    (10,'shed','2026-12-12',2,'${now}'),
    (11,'shed','2026-12-12',1,'${now}')`);
  db.prepare("UPDATE submissions SET details=? WHERE id=10").run(JSON.stringify({
    config: { style: "aframe", w: 10, l: 16 }, quotedPrice: 7200, redline: { sell: { base: 5000 } }
  }));
  const quoted = await call(env, "POST", "/portal/jobs/12/crew", { token: admin, body: { crew_id: 2 } });
  assert.equal(quoted.status, 409);
  const crews = (await call(env, "GET", "/portal/crews", { token: admin })).data.crews;
  assert.ok(crews.some((c) => c.key === "shedpro"));
  const partnerCrew = crews.find((c) => c.key === "build_partner");
  assert.ok(partnerCrew);
  const def = (await call(env, "GET", "/portal/jobs/10/crew", { token: admin })).data;
  assert.equal(def.crew.key, "shedpro");
  assert.equal(def.defaulted, true);
  assert.equal((await call(env, "POST", "/portal/jobs/10/crew", { token: admin, body: { crew_id: partnerCrew.id } })).status, 200);
  const after = (await call(env, "GET", "/portal/jobs/10/crew", { token: admin })).data;
  assert.equal(after.crew.key, "build_partner");
  const bp = await mk(env, admin, { role: "build_partner", login: "crew@partner.test", name: "Partner Lead" });
  assert.equal(bp.ok, true);
  const row = db.prepare("SELECT role, crew_id FROM portal_users WHERE login='crew@partner.test'").get();
  assert.equal(row.role, "build_partner");
  assert.equal(row.crew_id, partnerCrew.id);
  const t = (await call(env, "POST", "/portal/login", { body: { portal: "team", login: "crew@partner.test", password: bp.password } })).data.token;
  const jobs = (await call(env, "GET", "/portal/builder/jobs", { token: t })).data;
  assert.equal(jobs.on_site_only, true);
  assert.deepEqual(jobs.jobs.map((j) => j.id), [10]);
  assert.deepEqual(jobs.jobs[0].installs.map((i) => i.item).sort(), ["shed"]);
  assert.equal(JSON.stringify(jobs).includes("7200"), false);
  assert.equal(JSON.stringify(jobs).includes("redline"), false);
  assert.equal(JSON.stringify(jobs).includes("materials"), false);
  /* Other won job stays ShedPro — partner cannot see it. */
  assert.equal((await call(env, "POST", "/portal/builder/jobs/11/notes", { token: t, body: { text: "x" } })).status, 403);
  /* Quote route no longer leaks prices. */
  const q = await call(env, "GET", "/portal/builder/jobs/10/quote", { token: t });
  assert.equal(q.status, 200);
  const blob = JSON.stringify(q.data);
  assert.equal(blob.includes("7200"), false);
  assert.equal(blob.includes("redline"), false);
  assert.equal(blob.includes("quotedPrice"), false);
  const cfg = JSON.parse(q.data.submission.details);
  assert.equal(cfg.config.w, 10);
  /* Partner cannot move a shop date (none is listed; forged id is refused). */
  const shop = db.prepare("SELECT id FROM installs WHERE submission_id=10 AND item='shop'").get();
  assert.equal((await call(env, "POST", "/portal/builder/jobs/10/dates", { token: t, body: { install_id: shop.id, date: "2026-12-20" } })).status, 403);
  /* Reset to ShedPro — partner list goes empty. */
  assert.equal((await call(env, "POST", "/portal/jobs/10/crew", { token: admin, body: { crew_id: null } })).status, 200);
  assert.deepEqual((await call(env, "GET", "/portal/builder/jobs", { token: t })).data.jobs.map((j) => j.id), []);
});

test("build partner: Saturday only, one job per Saturday; ShedPro keeps normal days", async () => {
  const { env, admin, db } = await setup();
  const now = new Date().toISOString();
  /* 2026-12-19 is a Saturday. Job 10 (partner) already has the shed that day. */
  db.exec(`INSERT INTO installs (submission_id,item,install_date,days,created_at) VALUES (10,'shed','2026-12-19',1,'${now}')`);
  const crews = (await call(env, "GET", "/portal/crews", { token: admin })).data.crews;
  const partner = crews.find((c) => c.key === "build_partner");
  await call(env, "POST", "/portal/jobs/10/crew", { token: admin, body: { crew_id: partner.id } });
  await call(env, "POST", "/portal/jobs/11/crew", { token: admin, body: { crew_id: partner.id } });
  /* Job 11 (no foundation): asking for the taken Saturday moves it to the next open one. */
  const same = await call(env, "POST", "/admin/submissions/11/plan", { token: admin, body: { anchor_date: "2026-12-19", install_days: 3 } });
  assert.equal(same.status, 200);
  const shed = same.data.stages.find((s) => s.item === "shed");
  assert.equal(shed.install_date, "2026-12-26", JSON.stringify(same.data.stages));
  assert.equal(shed.days, 1, "one Saturday per shed");
  assert.equal(same.data.saturday_only.skipped_saturdays, 1);
  assert.deepEqual((same.data.warnings || []), []);
  /* Asking for a Tuesday lands on the Saturday after it; shop is that Friday. */
  const tue = await call(env, "POST", "/admin/submissions/11/plan", { token: admin, body: { anchor_date: "2026-12-08" } });
  assert.equal(tue.data.stages.find((s) => s.item === "shed").install_date, "2026-12-12");
  assert.equal(tue.data.stages.find((s) => s.item === "shop").install_date, "2026-12-11");
  assert.equal(tue.data.stages.find((s) => s.item === "materials").install_date, "2026-12-10");
  /* A hand-entered Tuesday for the partner is flagged, not blocked. */
  const hand = await call(env, "POST", "/admin/submissions/11/installs", { token: admin, body: { item: "shed", install_date: "2026-12-15", days: 1 } });
  assert.ok((hand.data.warnings || []).some((w) => w.kind === "not_saturday"), JSON.stringify(hand.data));
  /* And a hand-entered taken Saturday says the slot is taken. */
  const taken = await call(env, "POST", "/admin/submissions/11/installs", { token: admin, body: { item: "shed", install_date: "2026-12-19", days: 1 } });
  assert.ok((taken.data.warnings || []).some((w) => w.kind === "slot_taken"), JSON.stringify(taken.data));
  /* ShedPro's crew keeps its normal weekday plan, and a partner Saturday does not block it. */
  await call(env, "POST", "/portal/jobs/11/crew", { token: admin, body: { crew_id: null } });
  const shedpro = await call(env, "POST", "/admin/submissions/11/plan", { token: admin, body: { anchor_date: "2026-12-15", install_days: 2 } });
  const sh = shedpro.data.stages.find((s) => s.item === "shed");
  assert.equal(sh.install_date, "2026-12-15");
  assert.equal(sh.days, 2);
  assert.equal(shedpro.data.saturday_only, undefined);
  assert.deepEqual(shedpro.data.warnings || [], []);
});
