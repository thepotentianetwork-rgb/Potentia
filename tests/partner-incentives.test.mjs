/* Partner incentives: $250 free allow-list + 5% off, approval for anything
 * more, cash/check 2.9% separate and not in the caps.
 * Run: node --test tests/partner-incentives.test.mjs
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { computePricing } from "../worker/pricing.js";
import { quoteLines } from "../worker/quotelines.js";
import { handlePartnerBilling } from "../worker/partnerbilling.js";
import {
  PARTNER_INCENTIVE_FREE_CAP,
  PARTNER_INCENTIVE_PERCENT_CAP,
  partnerAllowsCashCheck,
  incentiveCapsOf,
  resolveIncentiveFree,
  incentiveKeyFromLineName,
  handleAdminIncentiveRoutes
} from "../worker/partnerincentives.js";
import { partnerPriceOverrideField } from "../worker/partnerbilling.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const SCHEMA = fs.readFileSync(path.join(root, "worker/schema.sql"), "utf8");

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
  return {
    status,
    async json() { return JSON.parse(body); },
    clone() { return json(data, status); }
  };
}

function makeDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  try { db.exec("ALTER TABLE customers ADD COLUMN shared_team TEXT"); } catch (e) {}
  try { db.exec("ALTER TABLE customers ADD COLUMN shared_at TEXT"); } catch (e) {}
  try { db.exec("ALTER TABLE submissions ADD COLUMN adjustments TEXT"); } catch (e) {}
  try { db.exec("ALTER TABLE submissions ADD COLUMN price_adjustment REAL"); } catch (e) {}
  try { db.exec("ALTER TABLE submissions ADD COLUMN adjustment_note TEXT"); } catch (e) {}
  try { db.exec("ALTER TABLE submissions ADD COLUMN effective_price REAL"); } catch (e) {}
  try { db.exec("ALTER TABLE submissions ADD COLUMN adjustments_updated_at TEXT"); } catch (e) {}
  const now = "2026-11-20T18:00:00.000Z";
  const cfg = {
    style: "gable", w: 12, l: 16, h: 8, foundation: "pad",
    addons: { shutters: true, flowerboxes: true, ridgeVent: true },
    windows: [{ w: 24, h: 36 }, { w: 24, h: 36 }],
    vents: [{ w: 16, h: 8 }]
  };
  const { redline } = computePricing(cfg);
  const details = JSON.stringify({
    redline, config: cfg, quotedPrice: redline.customerPrice,
    permalink: "https://example.test/design/1"
  });
  db.prepare(
    "INSERT INTO customers (id,name,email,phone,created_at,updated_at,shared_team,shared_at) VALUES (?,?,?,?,?,?,?,?)"
  ).run(7, "Jordan Example", "jordan@example.com", "4355550100", now, now, "absolute_built", now);
  db.prepare(
    "INSERT INTO submissions (id,customer_id,name,email,details,status,created_at,adjustments) VALUES (?,?,?,?,?,?,?,?)"
  ).run(58, 7, "Jordan Example", "jordan@example.com", details, "quoted", now,
    JSON.stringify([{ kind: "percent", value: -10, note: "Loyalty already on the quote" }]));
  // A second quote for "applies to that quote only"
  db.prepare(
    "INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (?,?,?,?,?,?,?)"
  ).run(59, 7, "Jordan Example", "jordan@example.com", details, "quoted", now);
  // Unshared customer
  db.prepare(
    "INSERT INTO customers (id,name,email,phone,created_at,updated_at) VALUES (?,?,?,?,?,?)"
  ).run(99, "Unshared", "unshared@example.com", "4355550199", now, now);
  db.prepare(
    "INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (?,?,?,?,?,?,?)"
  ).run(100, 99, "Unshared", "unshared@example.com", details, "quoted", now);
  return { db, redline, cfg };
}

function envOf(db) { return { DB: makeD1(db), ADMIN_SESSION_SECRET: "admin-secret-for-tests" }; }
function sess() { return { uid: 3, name: "Kayden", role: "partner" }; }
function owner() { return { admin: true, name: "Fernando", role: "admin" }; }

async function bill(env, method, path, { body } = {}) {
  const req = new Request("https://api.test" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined
  });
  return handlePartnerBilling(req, env, "", path.split("?")[0], method, {
    team: "absolute_built", sess: sess(), json, deps: {}
  });
}

async function adminRoute(env, method, path, { body, who } = {}) {
  const req = new Request("https://api.test" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined
  });
  return handleAdminIncentiveRoutes(req, env, "", path.split("?")[0], method, {
    json, sess: who || owner()
  });
}

test("cash/check is allowed when chosen and is not an incentive cap", () => {
  assert.equal(partnerAllowsCashCheck(), true);
  assert.equal(PARTNER_INCENTIVE_FREE_CAP, 250);
  assert.equal(PARTNER_INCENTIVE_PERCENT_CAP, 5);
  assert.equal(partnerPriceOverrideField({ pay_by: "bank" }, "invoice"), null);
  assert.equal(partnerPriceOverrideField({ pay_by: "card" }, "invoice"), null);
  assert.equal(partnerPriceOverrideField({ cash_discount: true }, "payment"), null);
  assert.equal(partnerPriceOverrideField({ discount: 50 }, "invoice"), "discount");
  assert.equal(partnerPriceOverrideField({ adjustments: [] }, "invoice"), "adjustments");
});

test("caps treat cash as separate and flag overages", () => {
  const within = incentiveCapsOf([{ amount: 180 }, { amount: 60 }], 5);
  assert.equal(within.withinCaps, true);
  assert.equal(within.freeValue, 240);
  assert.equal(within.cashCheckSeparate, true);
  const overFree = incentiveCapsOf([{ amount: 300 }], 5);
  assert.equal(overFree.withinCaps, false);
  assert.equal(overFree.freeOver, 50);
  const overPct = incentiveCapsOf([{ amount: 60 }], 6);
  assert.equal(overPct.withinCaps, false);
  assert.ok(overPct.percentOver > 0);
});

test("line names map onto the confirmed allow-list", () => {
  assert.equal(incentiveKeyFromLineName("Flowerboxes \u00d72"), "flowerboxes");
  assert.equal(incentiveKeyFromLineName("Shutters"), "shutters");
  assert.equal(incentiveKeyFromLineName("Gable/Wall Vent 16x8 \u00d71"), "gable_vent");
  assert.equal(incentiveKeyFromLineName("Roof Ridge Vent 16 ft \u00d7 $15"), "ridge_vent");
  assert.equal(incentiveKeyFromLineName("Roof Vent"), "roof_vent");
  assert.equal(incentiveKeyFromLineName("Skylight"), "skylight");
  assert.equal(incentiveKeyFromLineName("Concrete Pad (4\" slab)"), null);
});

test("proposed items are off and cannot be resolved", () => {
  const { errors, items } = resolveIncentiveFree({}, {}, [{ key: "skylight", add: true }]);
  assert.equal(items.length, 0);
  assert.match(errors[0], /not on the allowed list/);
});

test("GET incentives returns caps, catalog, and items already on the quote", async () => {
  const { db, redline } = makeDb();
  const names = (redline.addonLines || []).map((l) => l.name).join(" | ");
  assert.match(names, /Shutters/);
  assert.match(names, /Flowerboxes/);
  const res = await bill(envOf(db), "GET", "/portal/partner/leads/7/incentives?submission_id=58");
  assert.equal(res.status, 200);
  const d = await res.json();
  assert.equal(d.caps.freeCap, 250);
  assert.equal(d.caps.percentCap, 5);
  assert.equal(d.caps.cashCheckSeparate, true);
  assert.equal(d.cash_check.allowed, true);
  assert.equal(d.cash_check.not_in_caps, true);
  const enabled = d.catalog.filter((c) => c.enabled).map((c) => c.key);
  assert.ok(enabled.includes("flowerboxes") && enabled.includes("shutters") && enabled.includes("gable_vent"));
  const proposed = d.catalog.filter((c) => !c.enabled).map((c) => c.key);
  assert.ok(proposed.includes("skylight") && proposed.includes("ramp"));
  const on = d.on_quote.map((x) => x.key);
  assert.ok(on.includes("shutters") && on.includes("flowerboxes"));
});

test("applying shutters + 5% within caps writes tagged adjustments and shows them honestly on the quote", async () => {
  const { db, redline } = makeDb();
  const env = envOf(db);
  const prev = await bill(env, "POST", "/portal/partner/leads/7/incentives/preview", {
    body: { submission_id: 58, free: [{ key: "shutters" }], percent: 5 }
  });
  assert.equal(prev.status, 200);
  const p = await prev.json();
  assert.equal(p.within_caps, true);
  const applied = await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, free: [{ key: "shutters" }], percent: 5 }
  });
  assert.equal(applied.status, 200);
  const a = await applied.json();
  assert.equal(a.applied, true);
  const row = db.prepare("SELECT adjustments, effective_price FROM submissions WHERE id = 58").get();
  const list = JSON.parse(row.adjustments);
  const ours = list.filter((x) => x.source === "partner_incentive");
  const loyalty = list.filter((x) => x.kind === "percent" && x.source !== "partner_incentive");
  assert.equal(loyalty.length, 1);
  assert.equal(loyalty[0].value, -10);
  assert.ok(ours.some((x) => x.kind === "comp" && x.item === "Shutters"));
  assert.ok(ours.some((x) => x.kind === "percent" && x.value === -5));
  const bd = quoteLines(redline, list);
  const disc = JSON.stringify(bd.discounts || bd);
  assert.match(JSON.stringify(bd), /included free/i);
  assert.ok((bd.discounts || []).some((d) => /Shutters/i.test(d.label || d.item || "") && /free/i.test(d.label || "")));
  const ev = db.prepare("SELECT action FROM partner_incentive_events ORDER BY id").all();
  assert.ok(ev.some((e) => e.action === "preview") && ev.some((e) => e.action === "apply"));
});

test("adding an allow-listed item that is not on the design appears at regular price and is included free (net zero)", async () => {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  try { db.exec("ALTER TABLE customers ADD COLUMN shared_team TEXT"); } catch (e) {}
  try { db.exec("ALTER TABLE customers ADD COLUMN shared_at TEXT"); } catch (e) {}
  try { db.exec("ALTER TABLE submissions ADD COLUMN adjustments TEXT"); } catch (e) {}
  try { db.exec("ALTER TABLE submissions ADD COLUMN price_adjustment REAL"); } catch (e) {}
  try { db.exec("ALTER TABLE submissions ADD COLUMN adjustment_note TEXT"); } catch (e) {}
  try { db.exec("ALTER TABLE submissions ADD COLUMN effective_price REAL"); } catch (e) {}
  try { db.exec("ALTER TABLE submissions ADD COLUMN adjustments_updated_at TEXT"); } catch (e) {}
  const now = "2026-11-20T18:00:00.000Z";
  const cfg = { style: "gable", w: 10, l: 12, h: 8, foundation: "pad" };
  const { redline } = computePricing(cfg);
  assert.equal((redline.addonLines || []).some((l) => l.name === "Shutters"), false);
  const before = quoteLines(redline, []).total;
  db.prepare("INSERT INTO customers (id,name,email,phone,created_at,updated_at,shared_team,shared_at) VALUES (?,?,?,?,?,?,?,?)")
    .run(7, "Jordan Example", "jordan@example.com", "4355550100", now, now, "absolute_built", now);
  db.prepare("INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (?,?,?,?,?,?,?)")
    .run(58, 7, "Jordan Example", "jordan@example.com", JSON.stringify({ redline, config: cfg, quotedPrice: redline.customerPrice }), "quoted", now);
  const env = envOf(db);
  const res = await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, free: [{ key: "shutters", add: true }] }
  });
  assert.equal(res.status, 200, JSON.stringify(await res.json().catch(() => ({}))));
  const row = db.prepare("SELECT adjustments FROM submissions WHERE id = 58").get();
  const list = JSON.parse(row.adjustments);
  const comp = list.find((x) => x.kind === "comp");
  assert.equal(comp.add, true);
  assert.equal(comp.amount, 60);
  const bd = quoteLines(redline, list);
  assert.equal(Math.round(bd.total), Math.round(before));
  assert.ok((bd.discounts || []).some((d) => /Shutters/i.test(d.label) && /free/i.test(d.label)));
});

test("anything over $250 or 5% is refused on apply and can be requested for approval", async () => {
  const { db } = makeDb();
  const env = envOf(db);
  const over = await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, free: [{ key: "shutters" }, { key: "flowerboxes" }, { key: "gable_vent" }, { key: "ridge_vent" }], percent: 5 }
  });
  assert.equal(over.status, 403);
  const o = await over.json();
  assert.equal(o.code, "partner_incentive_needs_approval");
  assert.equal(o.within_caps, false);
  const adj = db.prepare("SELECT adjustments FROM submissions WHERE id = 58").get().adjustments;
  assert.ok(!String(adj).includes("partner_incentive"));

  const req = await bill(env, "POST", "/portal/partner/leads/7/incentives/request", {
    body: { submission_id: 58, free: [{ key: "shutters" }, { key: "flowerboxes" }, { key: "gable_vent" }, { key: "ridge_vent" }], percent: 5 }
  });
  assert.equal(req.status, 200, JSON.stringify(await req.json().catch(() => ({}))));
  const r = await req.json();
  assert.equal(r.requested, true);
  assert.equal(r.request.status, "pending");

  const withinReq = await bill(env, "POST", "/portal/partner/leads/7/incentives/request", {
    body: { submission_id: 58, free: [{ key: "shutters" }], percent: 5 }
  });
  // already pending on this quote, and also within caps — either is a 4xx
  assert.ok(withinReq.status >= 400);
});

test("Nando can approve a request; the approved amount applies to that quote only", async () => {
  const { db } = makeDb();
  const env = envOf(db);
  const req = await bill(env, "POST", "/portal/partner/leads/7/incentives/request", {
    body: { submission_id: 58, percent: 8 }
  });
  assert.equal(req.status, 200);
  const r = await req.json();
  const id = r.request.id;
  const deniedSales = await adminRoute(env, "POST", "/admin/incentive-requests/" + id + "/approve", {
    who: { role: "sales", name: "A sales rep" }
  });
  assert.equal(deniedSales.status, 403);

  assert.ok(id, "request id is present: " + JSON.stringify(r));
  const ok = await adminRoute(env, "POST", "/admin/incentive-requests/" + id + "/approve", {
    body: { note: "OK for this quote" }
  });
  assert.ok(ok, "approve route should return a response for id " + id);
  const a = await ok.json();
  assert.equal(ok.status, 200, JSON.stringify(a));
  assert.equal(a.approved, true);
  const one = JSON.parse(db.prepare("SELECT adjustments FROM submissions WHERE id = 58").get().adjustments);
  const two = db.prepare("SELECT adjustments FROM submissions WHERE id = 59").get().adjustments;
  assert.ok(one.some((x) => x.source === "partner_incentive" && x.kind === "percent" && x.value === -8));
  assert.ok(!two || two === null);
  const pending = await adminRoute(env, "GET", "/admin/incentive-requests?status=pending");
  const list = await pending.json();
  assert.equal((list.requests || []).length, 0);
});

test("a denied request leaves the quote unchanged", async () => {
  const { db } = makeDb();
  const env = envOf(db);
  const before = db.prepare("SELECT adjustments FROM submissions WHERE id = 58").get().adjustments;
  const req = await bill(env, "POST", "/portal/partner/leads/7/incentives/request", {
    body: { submission_id: 58, percent: 10 }
  });
  const id = (await req.json()).request.id;
  const den = await adminRoute(env, "POST", "/admin/incentive-requests/" + id + "/deny", {
    body: { note: "Too much" }
  });
  assert.equal(den.status, 200);
  const after = db.prepare("SELECT adjustments FROM submissions WHERE id = 58").get().adjustments;
  assert.equal(after, before);
});

test("unshared leads cannot apply or request incentives", async () => {
  const { db } = makeDb();
  const env = envOf(db);
  const res = await bill(env, "POST", "/portal/partner/leads/99/incentives/apply", {
    body: { submission_id: 100, percent: 5 }
  });
  assert.equal(res.status, 403);
});

test("every incentive action is logged", async () => {
  const { db } = makeDb();
  const env = envOf(db);
  await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, percent: 5 }
  });
  const ev = db.prepare("SELECT action, submission_id, actor_name FROM partner_incentive_events").all();
  assert.ok(ev.some((e) => e.action === "apply" && e.submission_id === 58 && e.actor_name === "Kayden"));
});
