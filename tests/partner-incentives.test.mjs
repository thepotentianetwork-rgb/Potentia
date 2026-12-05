/* Partner incentives: value-based free items (on-quote only, $250 cap)
 * separate from percent discounts (5% + local 2%), approval when over
 * a cap, cash/check 2.9% separate and not in the caps.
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
import { handlePartnerBilling, partnerPriceOverrideField } from "../worker/partnerbilling.js";
import {
  PARTNER_INCENTIVE_FREE_CAP,
  PARTNER_INCENTIVE_PERCENT_CAP,
  LOCAL_JOB_PERCENT,
  LOCAL_JOB_MAX_MILES,
  LOGAN_ORIGIN,
  INCENTIVE_MATH,
  INCENTIVE_EXCLUDED_CATEGORIES,
  partnerAllowsCashCheck,
  incentiveCapsOf,
  resolveIncentiveFree,
  incentiveKeyFromLineName,
  incentiveExcludeReason,
  inferIncentiveScope,
  localJobFromMiles,
  milesBetween,
  handleAdminIncentiveRoutes
} from "../worker/partnerincentives.js";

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

function makeDb(mutate) {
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
  const priced = computePricing(cfg);
  let redline = priced.redline;
  if (typeof mutate === "function") redline = mutate(JSON.parse(JSON.stringify(redline))) || redline;
  const details = { redline, config: cfg, quotedPrice: redline.customerPrice, permalink: "https://example.test/design/1" };
  db.prepare(
    "INSERT INTO customers (id,name,email,phone,created_at,updated_at,shared_team,shared_at) VALUES (?,?,?,?,?,?,?,?)"
  ).run(7, "Jordan Example", "jordan@example.com", "4355550100", now, now, "absolute_built", now);
  db.prepare(
    "INSERT INTO submissions (id,customer_id,name,email,details,status,created_at,adjustments) VALUES (?,?,?,?,?,?,?,?)"
  ).run(58, 7, "Jordan Example", "jordan@example.com", JSON.stringify(details), "quoted", now,
    JSON.stringify([{ kind: "percent", value: -10, note: "Loyalty already on the quote" }]));
  db.prepare(
    "INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (?,?,?,?,?,?,?)"
  ).run(59, 7, "Jordan Example", "jordan@example.com", JSON.stringify(details), "quoted", now);
  db.prepare(
    "INSERT INTO customers (id,name,email,phone,created_at,updated_at) VALUES (?,?,?,?,?,?)"
  ).run(99, "Unshared", "unshared@example.com", "4355550199", now, now);
  db.prepare(
    "INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (?,?,?,?,?,?,?)"
  ).run(100, 99, "Unshared", "unshared@example.com", JSON.stringify(details), "quoted", now);
  return { db, redline, cfg };
}

function setJobGeo(db, lat, lng, sid = 58) {
  const row = db.prepare("SELECT details FROM submissions WHERE id = ?").get(sid);
  const d = JSON.parse(row.details);
  if (lat == null) delete d.geo;
  else d.geo = { lat, lng, city: "Test", region: "UT" };
  db.prepare("UPDATE submissions SET details = ? WHERE id = ?").run(JSON.stringify(d), sid);
  return d.redline;
}

function setWindows(db, windows, sid = 58) {
  const row = db.prepare("SELECT details FROM submissions WHERE id = ?").get(sid);
  const d = JSON.parse(row.details);
  d.redline.windowSellLines = windows;
  db.prepare("UPDATE submissions SET details = ? WHERE id = ?").run(JSON.stringify(d), sid);
  return d.redline;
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
  assert.equal(LOCAL_JOB_PERCENT, 2);
  assert.equal(LOCAL_JOB_MAX_MILES, 25);
  assert.equal(partnerPriceOverrideField({ pay_by: "bank" }, "invoice"), null);
  assert.equal(partnerPriceOverrideField({ pay_by: "card" }, "invoice"), null);
  assert.equal(partnerPriceOverrideField({ cash_discount: true }, "payment"), null);
  assert.equal(partnerPriceOverrideField({ discount: 50 }, "invoice"), "discount");
  assert.equal(partnerPriceOverrideField({ adjustments: [] }, "invoice"), "adjustments");
});

test("caps are evaluated separately for free items and percentages", () => {
  const freeOk = incentiveCapsOf([{ amount: 200 }], 0);
  assert.equal(freeOk.withinCaps, true);
  assert.equal(freeOk.freeValue, 200);
  const freeOver = incentiveCapsOf([{ amount: 300 }], 0);
  assert.equal(freeOver.withinCaps, false);
  assert.equal(freeOver.freeOver, 50);
  const pctOk = incentiveCapsOf([], 5);
  assert.equal(pctOk.withinCaps, true);
  const pctOver = incentiveCapsOf([], 6);
  assert.equal(pctOver.withinCaps, false);
  const localOnTop = incentiveCapsOf([], 5, { wanted: true, auto: true });
  assert.equal(localOnTop.withinCaps, true);
  assert.equal(localOnTop.localPercent, 2);
  const localBlocked = incentiveCapsOf([], 5, { wanted: true, auto: false });
  assert.equal(localBlocked.withinCaps, false);
  assert.equal(localBlocked.cashCheckSeparate, true);
  assert.deepEqual(inferIncentiveScope({ free: [{ key: "shutters" }], percent: 5 }).mixed, true);
  assert.equal(inferIncentiveScope({ free: [{ key: "shutters" }] }).scope, "free");
  assert.equal(inferIncentiveScope({ percent: 5 }).scope, "percent");
  assert.equal(INCENTIVE_MATH.order, "comps_then_percent_on_remaining");
  assert.ok(INCENTIVE_EXCLUDED_CATEGORIES.some((c) => c.id === "base_shed"));
  assert.ok(INCENTIVE_EXCLUDED_CATEGORIES.some((c) => c.id === "site_prep"));
});

test("line names still map, but eligibility is not an allow-list", () => {
  assert.equal(incentiveKeyFromLineName("Flowerboxes ×2"), "flowerboxes");
  assert.equal(incentiveKeyFromLineName("Shutters"), "shutters");
  assert.equal(incentiveExcludeReason("Base Shed"), "base_shed");
  assert.equal(incentiveExcludeReason("Concrete Pad (4\" slab)", { foundName: "Concrete Pad (4\" slab)" }), "foundation");
  assert.equal(incentiveExcludeReason("Casement Window"), null);
  assert.equal(incentiveExcludeReason("Shed Removal"), "site_prep");
  assert.equal(incentiveExcludeReason("Concrete Removal"), "site_prep");
  assert.equal(incentiveExcludeReason("Sprinkler Relocation — 3 heads"), "site_prep");
  const { errors, items, error_code } = resolveIncentiveFree({}, {}, [{ key: "skylight", add: true }]);
  assert.equal(items.length, 0);
  assert.equal(error_code, "partner_incentive_not_on_quote");
  assert.match(errors[0], /not a line on this quote/);
});

test("GET incentives lists on-quote optional items, local-job availability, and math", async () => {
  const { db } = makeDb();
  const res = await bill(envOf(db), "GET", "/portal/partner/leads/7/incentives?submission_id=58");
  assert.equal(res.status, 200);
  const d = await res.json();
  assert.equal(d.caps.freeCap, 250);
  assert.equal(d.caps.percentCap, 5);
  assert.equal(d.caps.localPercent, 2);
  assert.equal(d.math.order, "comps_then_percent_on_remaining");
  assert.equal(d.cash_check.not_in_caps, true);
  const on = d.on_quote.filter((x) => x.eligible).map((x) => x.key);
  assert.ok(on.includes("shutters") && on.includes("flowerboxes"));
  assert.ok(d.on_quote.some((x) => x.excluded === "foundation"));
  assert.equal(d.local_job.status, "unknown");
  assert.equal(d.local_job.available, false);
  assert.match(d.local_job.message, /could not be determined/i);
  assert.match(d.local_job.message, /request approval/i);

  setJobGeo(db, 41.80, -111.83);
  const inr = await bill(envOf(db), "GET", "/portal/partner/leads/7/incentives?submission_id=58");
  const id = await inr.json();
  assert.equal(id.local_job.status, "in_range");
  assert.equal(id.local_job.available, true);
  assert.match(id.local_job.message, /Local job within 25 mi of Logan — 2% off, auto-applied/);
  assert.ok((id.current_percent || []).some((a) => a.local_job && a.value === -2), "in-range GET auto-adds the 2% to the discount list");
  const stored = JSON.parse(db.prepare("SELECT adjustments FROM submissions WHERE id = 58").get().adjustments);
  assert.ok(stored.some((a) => a.local_job && a.value === -2 && a.source === "partner_incentive"));
  assert.ok(!stored.some((a) => a.reason), "no reason note is required or stored for auto local 2%");

  setJobGeo(db, 40.56, -111.86, 59);
  const out = await bill(envOf(db), "GET", "/portal/partner/leads/7/incentives?submission_id=59");
  const od = await out.json();
  assert.equal(od.local_job.status, "out_of_range");
  assert.equal(od.local_job.available, false);
  assert.match(od.local_job.message, /request approval/i);
  assert.ok(!(od.current_percent || []).some((a) => a.local_job), "out of range does not auto-add the 2%");
});

test("a window at $200 can be included free; a window at $300 needs approval; a base shed cannot", async () => {
  const { db } = makeDb();
  const env = envOf(db);
  setWindows(db, [{ label: "Casement Window", price: 200 }]);
  const ok = await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, scope: "free", free: [{ item: "Casement Window" }] }
  });
  assert.equal(ok.status, 200, JSON.stringify(await ok.json().catch(() => ({}))));
  const a = await ok.json();
  assert.equal(a.scope, "free");
  assert.equal(a.applied, true);

  /* Several free items that are each under $250 but together past the $250
     auto limit still go to the office for approval. */
  setWindows(db, [{ label: "Picture Window", price: 200 }, { label: "Awning Window", price: 200 }]);
  const over = await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, scope: "free", free: [{ item: "Picture Window" }, { item: "Awning Window" }] }
  });
  assert.equal(over.status, 403);
  const o = await over.json();
  assert.equal(o.code, "partner_incentive_needs_approval");
  assert.ok(o.caps.freeOver > 0);

  /* Nando, 5 Dec 2026: each free item must be under $250. One item at $300 is
     refused outright (no approval request), unlike the total cap above. */
  setWindows(db, [{ label: "Big Picture Window", price: 300 }]);
  const big = await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, scope: "free", free: [{ item: "Big Picture Window" }] }
  });
  assert.equal(big.status, 400);
  const b = await big.json();
  assert.equal(b.code, "free_item_cap");
  assert.match(b.error, /^Free items must be under \$250\./);
  const bigReq = await bill(env, "POST", "/portal/partner/leads/7/incentives/request", {
    body: { submission_id: 58, scope: "free", free: [{ item: "Big Picture Window" }] }
  });
  assert.equal(bigReq.status, 400);
  assert.equal((await bigReq.json()).code, "free_item_cap");

  const shed = await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, scope: "free", free: [{ item: "Base Shed" }] }
  });
  assert.equal(shed.status, 400);
  const s = await shed.json();
  assert.equal(s.code, "partner_incentive_excluded");

  const found = await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, scope: "free", free: [{ item: "Concrete Pad (4\" slab)" }] }
  });
  assert.equal(found.status, 400);
  assert.equal((await found.json()).code, "partner_incentive_excluded");
});

test("items not already on the quote cannot be added or requested", async () => {
  const { db } = makeDb();
  const env = envOf(db);
  const apply = await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, scope: "free", free: [{ key: "skylight", add: true }] }
  });
  assert.equal(apply.status, 400);
  assert.equal((await apply.json()).code, "partner_incentive_not_on_quote");
  const req = await bill(env, "POST", "/portal/partner/leads/7/incentives/request", {
    body: { submission_id: 58, scope: "free", free: [{ key: "skylight", add: true }] }
  });
  assert.equal(req.status, 400);
  assert.equal((await req.json()).code, "partner_incentive_not_on_quote");
});

test("free items and percent discounts must be applied separately, with separate logs and discount lines", async () => {
  const { db, redline } = makeDb();
  const env = envOf(db);
  const mixed = await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, free: [{ key: "shutters" }], percent: 5 }
  });
  assert.equal(mixed.status, 400);
  assert.equal((await mixed.json()).code, "partner_incentive_mixed_scopes");

  const free = await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, scope: "free", free: [{ key: "shutters" }] }
  });
  assert.equal(free.status, 200, JSON.stringify(await free.json().catch(() => ({}))));
  const pct = await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, scope: "percent", percent: 5 }
  });
  assert.equal(pct.status, 200, JSON.stringify(await pct.json().catch(() => ({}))));

  const row = db.prepare("SELECT adjustments FROM submissions WHERE id = 58").get();
  const list = JSON.parse(row.adjustments);
  const loyalty = list.filter((x) => x.kind === "percent" && x.source !== "partner_incentive");
  assert.equal(loyalty.length, 1);
  assert.equal(loyalty[0].value, -10);
  assert.ok(list.some((x) => x.source === "partner_incentive" && x.kind === "comp" && x.item === "Shutters"));
  assert.ok(list.some((x) => x.source === "partner_incentive" && x.kind === "percent" && x.value === -5 && !x.local_job));

  const bd = quoteLines(redline, list);
  const discounts = bd.discounts || [];
  const freeLine = discounts.filter((d) => /Shutters/i.test(d.label || "") && /free/i.test(d.label || ""));
  const pctLine = discounts.filter((d) => d.kind === "percent" && /5%/.test(d.label || "") && /partner incentive/i.test(d.label || ""));
  assert.equal(freeLine.length, 1);
  assert.equal(pctLine.length, 1);
  assert.notEqual(freeLine[0].label, pctLine[0].label);

  const ev = db.prepare("SELECT action, details FROM partner_incentive_events ORDER BY id").all();
  const applies = ev.filter((e) => e.action === "apply");
  assert.equal(applies.length, 2);
  const scopes = applies.map((e) => JSON.parse(e.details).scope);
  assert.deepEqual(scopes, ["free", "percent"]);
});

test("percentages apply to the remaining subtotal after comps, and are additive with each other", async () => {
  const { db } = makeDb();
  const env = envOf(db);
  const redline = setWindows(db, [{ label: "Casement Window", price: 200 }]);
  setJobGeo(db, 41.80, -111.83);
  const before = quoteLines(redline, []);
  const afterFree = quoteLines(redline, [{ kind: "comp", item: "Casement Window", source: "partner_incentive" }]);
  const both = quoteLines(redline, [
    { kind: "comp", item: "Casement Window", source: "partner_incentive" },
    { kind: "percent", value: -5, source: "partner_incentive", note: "5% partner incentive" },
    { kind: "percent", value: -2, source: "partner_incentive", local_job: true, note: "Local job (within 25 mi of Logan)" }
  ]);
  const compedOff = Math.round((before.subtotal - afterFree.subtotal) * 100) / 100;
  assert.equal(compedOff, 200);
  /* quoteLines.subtotal is post-comp, pre-percent. Percentages change adjustedSubtotal. */
  const percentOff = Math.round((afterFree.adjustedSubtotal - both.adjustedSubtotal) * 100) / 100;
  const expectedPct = Math.round((afterFree.percentBase * 0.07) * 100) / 100;
  assert.ok(Math.abs(percentOff - expectedPct) < 0.02, "got " + percentOff + " expected ~" + expectedPct + " base " + afterFree.percentBase);
  assert.ok((both.discounts || []).some((d) => /Casement Window/i.test(d.label) && /free/i.test(d.label)));
  assert.ok((both.discounts || []).some((d) => d.kind === "percent" && /5%/.test(d.label)));
  assert.ok((both.discounts || []).some((d) => d.kind === "percent" && /Local job/i.test(d.label) && /2%/.test(d.label)));

  await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, scope: "free", free: [{ item: "Casement Window" }] }
  });
  const local = await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, scope: "percent", percent: 5 }
  });
  assert.equal(local.status, 200, JSON.stringify(await local.json().catch(() => ({}))));
  const lj = await local.json();
  assert.ok((lj.adjustments || []).some((a) => a.local_job && a.value === -2), "in-range 5% apply also includes auto local 2%");
});

test("local 2% is auto-applied in range with no reason; out of range or unknown is not applied and can be requested", async () => {
  const { db } = makeDb();
  const env = envOf(db);

  /* Unknown distance: apply of local 2% is not automatic and needs approval. No reason required. */
  const unknown = await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, scope: "percent", local_job: true }
  });
  assert.equal(unknown.status, 403);
  const u = await unknown.json();
  assert.equal(u.code, "partner_incentive_local_needs_approval");
  assert.match(u.error, /could not be determined/i);
  const adjUnknown = db.prepare("SELECT adjustments FROM submissions WHERE id = 58").get().adjustments;
  assert.ok(!String(adjUnknown).includes('"local_job":true'));

  setJobGeo(db, 40.56, -111.86);
  const far = await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, scope: "percent", local_job: true }
  });
  assert.equal(far.status, 403);
  const f = await far.json();
  assert.equal(f.code, "partner_incentive_local_needs_approval");
  assert.match(f.error, /outside the 25-mile/i);

  const req = await bill(env, "POST", "/portal/partner/leads/7/incentives/request", {
    body: { submission_id: 58, scope: "percent", local_job: true }
  });
  assert.equal(req.status, 200, JSON.stringify(await req.json().catch(() => ({}))));
  const r = await req.json();
  assert.equal(r.request.scope, "percent");
  assert.equal(r.request.payload.local_job, true);

  const freeReq = await bill(env, "POST", "/portal/partner/leads/7/incentives/request", {
    body: { submission_id: 58, scope: "free", free: [{ key: "flowerboxes" }, { key: "ridge_vent" }] }
  });
  assert.equal(freeReq.status, 200, JSON.stringify(await freeReq.json().catch(() => ({}))));
  assert.equal((await freeReq.json()).request.scope, "free");

  const miles = milesBetween(LOGAN_ORIGIN, { lat: 40.56, lng: -111.86 });
  assert.ok(miles > 25);
  assert.equal(localJobFromMiles(miles).status, "out_of_range");
});

test("site-prep lines cannot be included free", async () => {
  const { db } = makeDb();
  const env = envOf(db);
  const row = db.prepare("SELECT details FROM submissions WHERE id = 58").get();
  const d = JSON.parse(row.details);
  d.redline.addonLines = (d.redline.addonLines || []).concat([
    { name: "Shed Removal", amt: 1000 },
    { name: "Sprinkler Relocation — 3 heads", amt: 450 }
  ]);
  db.prepare("UPDATE submissions SET details = ? WHERE id = ?").run(JSON.stringify(d), 58);
  for (const item of ["Shed Removal", "Sprinkler Relocation — 3 heads"]) {
    const res = await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
      body: { submission_id: 58, scope: "free", free: [{ item }] }
    });
    assert.equal(res.status, 400, item);
    assert.equal((await res.json()).code, "partner_incentive_excluded", item);
  }
  const got = await bill(env, "GET", "/portal/partner/leads/7/incentives?submission_id=58");
  const data = await got.json();
  assert.ok(data.on_quote.some((x) => x.item === "Shed Removal" && x.excluded === "site_prep" && !x.eligible));
});

test("partner 5% stacks on existing quote discounts; only the partner percent counts toward the 5% cap", async () => {
  const { db, redline } = makeDb();
  const env = envOf(db);
  const applied = await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, scope: "percent", percent: 5 }
  });
  assert.equal(applied.status, 200, JSON.stringify(await applied.json().catch(() => ({}))));
  const a = await applied.json();
  assert.equal(a.caps.percentOff, 5);
  assert.equal(a.caps.percentOver, 0);
  assert.equal(a.caps.withinCaps, true);
  const list = JSON.parse(db.prepare("SELECT adjustments FROM submissions WHERE id = 58").get().adjustments);
  const loyalty = list.filter((x) => x.kind === "percent" && x.source !== "partner_incentive");
  const partner = list.filter((x) => x.kind === "percent" && x.source === "partner_incentive" && !x.local_job);
  assert.equal(loyalty.length, 1);
  assert.equal(loyalty[0].value, -10);
  assert.equal(partner.length, 1);
  assert.equal(partner[0].value, -5);
  const bd = quoteLines(redline, list);
  assert.ok((bd.discounts || []).some((d) => d.kind === "percent" && /10%/.test(d.label || "")));
  assert.ok((bd.discounts || []).some((d) => d.kind === "percent" && /5%/.test(d.label || "") && /partner incentive/i.test(d.label || "")));
});

test("over-cap free items and over-cap percent are requested and approved separately; approval applies to that quote only", async () => {
  const { db } = makeDb();
  const env = envOf(db);
  const overPct = await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, scope: "percent", percent: 8 }
  });
  assert.equal(overPct.status, 403);
  assert.equal((await overPct.json()).code, "partner_incentive_needs_approval");

  const reqPct = await bill(env, "POST", "/portal/partner/leads/7/incentives/request", {
    body: { submission_id: 58, scope: "percent", percent: 8 }
  });
  assert.equal(reqPct.status, 200);
  const pctId = (await reqPct.json()).request.id;

  const reqFree = await bill(env, "POST", "/portal/partner/leads/7/incentives/request", {
    body: { submission_id: 58, scope: "free", free: [{ key: "flowerboxes" }, { key: "ridge_vent" }] }
  });
  assert.equal(reqFree.status, 200);
  const freeId = (await reqFree.json()).request.id;
  assert.notEqual(pctId, freeId);

  const deniedSales = await adminRoute(env, "POST", "/admin/incentive-requests/" + pctId + "/approve", {
    who: { role: "sales", name: "A sales rep" }
  });
  assert.equal(deniedSales.status, 403);

  const okPct = await adminRoute(env, "POST", "/admin/incentive-requests/" + pctId + "/approve", {
    body: { note: "OK for this quote" }
  });
  const a = await okPct.json();
  assert.equal(okPct.status, 200, JSON.stringify(a));
  const one = JSON.parse(db.prepare("SELECT adjustments FROM submissions WHERE id = 58").get().adjustments);
  assert.ok(one.some((x) => x.source === "partner_incentive" && x.kind === "percent" && x.value === -8));
  assert.ok(!one.some((x) => x.source === "partner_incentive" && x.kind === "comp"));
  assert.ok(!db.prepare("SELECT adjustments FROM submissions WHERE id = 59").get().adjustments);

  const okFree = await adminRoute(env, "POST", "/admin/incentive-requests/" + freeId + "/approve", {
    body: { note: "OK free items" }
  });
  assert.equal(okFree.status, 200, JSON.stringify(await okFree.json().catch(() => ({}))));
  const after = JSON.parse(db.prepare("SELECT adjustments FROM submissions WHERE id = 58").get().adjustments);
  assert.ok(after.some((x) => x.source === "partner_incentive" && x.kind === "percent" && x.value === -8));
  assert.ok(after.some((x) => x.source === "partner_incentive" && x.kind === "comp"));
});

test("a denied request leaves the quote unchanged", async () => {
  const { db } = makeDb();
  const env = envOf(db);
  const before = db.prepare("SELECT adjustments FROM submissions WHERE id = 58").get().adjustments;
  const req = await bill(env, "POST", "/portal/partner/leads/7/incentives/request", {
    body: { submission_id: 58, scope: "percent", percent: 10 }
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
  const res = await bill(envOf(db), "POST", "/portal/partner/leads/99/incentives/apply", {
    body: { submission_id: 100, scope: "percent", percent: 5 }
  });
  assert.equal(res.status, 403);
});

test("every incentive action is logged with its scope", async () => {
  const { db } = makeDb();
  const env = envOf(db);
  await bill(env, "POST", "/portal/partner/leads/7/incentives/apply", {
    body: { submission_id: 58, scope: "percent", percent: 5 }
  });
  const ev = db.prepare("SELECT action, submission_id, actor_name, details FROM partner_incentive_events").all();
  assert.ok(ev.some((e) => {
    const d = JSON.parse(e.details || "{}");
    return e.action === "apply" && e.submission_id === 58 && e.actor_name === "Kayden" && d.scope === "percent";
  }));
});
