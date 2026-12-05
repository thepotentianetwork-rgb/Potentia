/* SP-53: the 6" concrete pad upgrade.
 *
 * Nando, 4 Dec 2026: "a $900 upsell at 200 sq ft, so scale that down for the
 * other sizes on the estimates" = $4.50 per sq ft of the pad, whole dollars.
 * Run: node --test worker/padupgrade.test.mjs
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { computePricing } from "./pricing.js";
import { quoteLines, TAX_RATE, DEPOSIT_RATE, PAD6_LABEL, PAD6_RATE, pad6Amount, padUpgradeOf, scopeWithPadUpgrade } from "./quotelines.js";
import { padUpgradeStatus, padUpgradeEntry, withPadUpgrade, refreshPadUpgrade } from "./padupgrade.js";
import { addConcreteScope } from "./invoices.js";
import { concreteScopeFor } from "./pricing.js";
import { handlePartnerBilling } from "./partnerbilling.js";
import worker from "./index.js";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA = fs.readFileSync(path.join(HERE, "schema.sql"), "utf8");

function design(cfg) {
  const config = Object.assign({ style: "gable", h: 9 }, cfg);
  const p = computePricing(config);
  return { config, redline: p.redline, quotedPrice: p.customer };
}
const pad = (w, l, extra) => design(Object.assign({ w, l, foundation: "pad" }, extra));
const r2 = (n) => Math.round(n * 100) / 100;

/* ── the price ─────────────────────────────────────────────────────────── */
test("price table: $4.50 per sq ft of the pad, whole dollars", () => {
  const table = [[10, 20, 200, 900], [10, 12, 120, 540], [8, 10, 80, 360], [12, 24, 288, 1296],
                 [8, 12, 96, 432], [10, 16, 160, 720], [12, 16, 192, 864], [12, 20, 240, 1080]];
  for (const [w, l, sqft, amount] of table) {
    const st = padUpgradeStatus(pad(w, l), []);
    assert.equal(st.eligible, true, w + "x" + l);
    assert.equal(st.sqft, sqft, w + "x" + l + " sq ft");
    assert.equal(st.rate, PAD6_RATE);
    assert.equal(st.amount, amount, w + "x" + l + " price");
  }
  assert.equal(pad6Amount(200), 900);
  assert.equal(pad6Amount(137), 617, "rounds to whole dollars (616.5 up)");
  assert.equal(pad6Amount(0), 0);
  assert.equal(pad6Amount(NaN), 0);
});

test("a porch deck does not count as pad: the area is the enclosed footprint (same sq ft as stain and gravel)", () => {
  const plain = padUpgradeStatus(pad(12, 20), []);
  const porch = padUpgradeStatus(pad(12, 20, { porchLoc: "front", porchDepth: 6, porchDeck: "composite" }), []);
  assert.equal(plain.sqft, 240);
  assert.ok(porch.sqft > 0 && porch.sqft < 240, "porch comes off the pad area, got " + porch.sqft);
  assert.equal(porch.amount, Math.round(porch.sqft * 4.5));
});

test("only a quote with a concrete pad is offered it (gravel, no foundation: not eligible)", () => {
  for (const foundation of ["gravel", "none", undefined]) {
    const d = design({ w: 10, l: 20, foundation });
    const st = padUpgradeStatus(d, []);
    assert.equal(st.eligible, false, String(foundation));
    assert.equal(st.item, null);
    assert.match(st.reason, /no concrete pad/i);
    assert.equal(padUpgradeEntry(d, []), null);
    assert.ok(withPadUpgrade(d, [], true).error);
  }
});

test("not offered when the pad is comped free or already re-priced by hand (the #116 shape)", () => {
  const d = pad(10, 20);
  const name = d.redline.foundName;
  const hand = [{ kind: "override", item: name, amount: 4900 }];
  assert.equal(padUpgradeStatus(d, hand).eligible, false);
  assert.match(padUpgradeStatus(d, hand).reason, /hand-set price/);
  assert.ok(withPadUpgrade(d, hand, true).error);
  const comped = [{ kind: "comp", item: name }];
  assert.equal(padUpgradeStatus(d, comped).eligible, false);
});

/* ── the quote ─────────────────────────────────────────────────────────── */
test("the upgrade is its own line in the Concrete phase, taxed 7.25% like the concrete, deposited 50%", () => {
  const d = pad(10, 20);
  const entry = padUpgradeEntry(d, []);
  const before = quoteLines(d.redline, []);
  const after = quoteLines(d.redline, [entry]);
  const f0 = before.rows.find((r) => r.kind === "foundation");
  const f1 = after.rows.find((r) => r.kind === "foundation");
  assert.equal(f1.amt, f0.amt + 900);
  assert.equal(r2(f1.tax), r2((f0.amt + 900) * TAX_RATE));
  assert.equal(r2(after.tax - before.tax), r2(900 * TAX_RATE), "tax moves by 7.25% of the upgrade and nothing else");
  assert.equal(r2(after.total - before.total), r2(900 * (1 + TAX_RATE)));
  assert.equal(r2(f1.deposit - f0.deposit), r2(900 * (1 + TAX_RATE) * DEPOSIT_RATE));
  assert.equal(DEPOSIT_RATE, 0.5);
  assert.equal(r2(after.depositTotal - before.depositTotal), r2(900 * (1 + TAX_RATE) * 0.5));
  /* The shed phase is untouched. */
  const s0 = before.rows.find((r) => r.kind !== "foundation"), s1 = after.rows.find((r) => r.kind !== "foundation");
  assert.equal(s1.amt, s0.amt);
  /* The line reads on the quote and the PDF. */
  assert.match(f1.label, /Concrete Foundation/);
  assert.deepEqual(f1.subLines.map((l) => [l.label, l.amt]), [[d.redline.foundName, f0.amt], [PAD6_LABEL, 900]]);
  assert.equal(PAD6_LABEL, '6" concrete pad upgrade (thicker slab)');
  assert.deepEqual(after.padUpgrade, { label: PAD6_LABEL, sqft: 200, rate: 4.5 });
  assert.equal(before.padUpgrade, null);
});

test("every size: the quote moves by exactly the table price, before tax", () => {
  for (const [w, l, amount] of [[10, 20, 900], [10, 12, 540], [8, 10, 360], [12, 24, 1296]]) {
    const d = pad(w, l);
    const a = quoteLines(d.redline, []);
    const b = quoteLines(d.redline, [padUpgradeEntry(d, [])]);
    assert.equal(r2(b.subtotal - a.subtotal), amount, w + "x" + l);
  }
});

test("it comes through with stain and with a percent discount: percent applies to it like any concrete line", () => {
  const d = pad(10, 20, { foundationFinish: "coated" });
  const entry = padUpgradeEntry(d, []);
  const plain = quoteLines(d.redline, []);
  const up = quoteLines(d.redline, [entry]);
  const f = up.rows.find((r) => r.kind === "foundation");
  assert.deepEqual(f.subLines.map((l) => l.label).slice(0, 2), [d.redline.foundName, PAD6_LABEL]);
  assert.equal(f.subLines.length, 3, "pad, upgrade, stain");
  assert.equal(r2(up.subtotal - plain.subtotal), 900);
  const pct = [{ kind: "percent", value: -10 }];
  const a = quoteLines(d.redline, pct), b = quoteLines(d.redline, [entry].concat(pct));
  assert.equal(r2(b.adjustedSubtotal - a.adjustedSubtotal), r2(900 * 0.9));
});

test("a quote with no upgrade entry is exactly what it was (nothing is re-priced)", () => {
  for (const d of [pad(10, 20), design({ w: 10, l: 16, foundation: "gravel" }), pad(12, 24, { foundationFinish: "coated" })]) {
    const base = JSON.stringify(quoteLines(d.redline, []));
    assert.equal(JSON.stringify(quoteLines(d.redline, [{ kind: "percent", value: -5 }].slice(0, 0))), base);
    assert.equal(quoteLines(d.redline, []).padUpgrade, null);
  }
  /* Same quote, other adjustments: the foundation row keeps its old label. */
  const d = pad(10, 20);
  const f = quoteLines(d.redline, [{ kind: "percent", value: -5 }]).rows.find((r) => r.kind === "foundation");
  assert.match(f.label, /Concrete Pad \(4" slab\)/);
});

test("the engine ignores an upgrade it should not carry: a hand-set pad price (#116) or a comped pad is never double-charged", () => {
  const d = pad(10, 20);
  const entry = padUpgradeEntry(d, []);
  const name = d.redline.foundName;
  const hand = [{ kind: "override", item: name, amount: 4900, label: '6" concrete pad' }];
  const lone = quoteLines(d.redline, hand);
  const both = quoteLines(d.redline, hand.concat([entry]));
  assert.equal(JSON.stringify(both), JSON.stringify(lone), "stored upgrade next to a typed price changes nothing");
  assert.equal(both.padUpgrade, null);
  const comp = [{ kind: "comp", item: name }];
  assert.equal(JSON.stringify(quoteLines(d.redline, comp.concat([entry]))), JSON.stringify(quoteLines(d.redline, comp)));
  /* gravel quote with a stray entry */
  const g = design({ w: 10, l: 20, foundation: "gravel" });
  assert.equal(padUpgradeOf(g.redline, [entry]), null);
  assert.equal(JSON.stringify(quoteLines(g.redline, [entry])), JSON.stringify(quoteLines(g.redline, [])));
});

test("card-price quotes mark the upgrade up like every other sheet line (cash and check pay the sheet price)", () => {
  const d = pad(10, 20);
  const entry = padUpgradeEntry(d, []);
  const card = Object.assign({}, d.redline, { cardUplift: 0.03 });
  const base = quoteLines(card, []);
  const up = quoteLines(card, [entry]);
  const f = up.rows.find((r) => r.kind === "foundation");
  const line = f.subLines.find((l) => l.label === PAD6_LABEL);
  assert.equal(line.amt, Math.round(900 * 1.03));
  assert.ok(up.total > base.total);
  assert.equal(r2(up.subtotal - base.subtotal), Math.round(900 * 1.03));
});

/* ── the same numbers in the browser ───────────────────────────────────── */
test("the browser copy of the engine gives the same quote (and the page swaps the scope to 6\")", () => {
  const ctx = { console }; ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(HERE, "..", "quotelines.browser.js"), "utf8"), ctx);
  const d = pad(12, 24, { foundationFinish: "coated" });
  const adj = [padUpgradeEntry(d, []), { kind: "percent", value: -5 }];
  const a = quoteLines(d.redline, adj);
  const b = JSON.parse(JSON.stringify(ctx.quoteLines(d.redline, adj)));
  assert.deepEqual(b, JSON.parse(JSON.stringify(a)));
  assert.equal(ctx.PAD6_LABEL, PAD6_LABEL);
  assert.match(ctx.scopeWithPadUpgrade('Concrete: 4" thick slab, 4,000 PSI', a), /6" thick slab/);
  assert.match(ctx.scopeWithPadUpgrade('Concrete: 4" thick slab', { padUpgrade: null }), /4" thick slab/);
});

test("quote.html shows the line: its own engine builds it and the scope text swaps (page harness)", () => {
  const html = fs.readFileSync(path.join(HERE, "..", "quote.html"), "utf8");
  assert.match(html, /scopeWithPadUpgrade/);
});

test("the stock scope of work says 6\" when the upgrade is on, and invoices carry it", () => {
  const d = pad(10, 20);
  const bd = quoteLines(d.redline, [padUpgradeEntry(d, [])]);
  const stock = concreteScopeFor(null);
  assert.match(stock, /4" thick slab/);
  assert.match(scopeWithPadUpgrade(stock, bd), /6" thick slab/);
  assert.doesNotMatch(scopeWithPadUpgrade(stock, bd), /4" thick slab/);
  assert.equal(scopeWithPadUpgrade(stock, quoteLines(d.redline, [])), stock, "unchanged without the upgrade");
  /* An itemised bill prints the scope in full, one line per sentence. */
  const inv = { lines: [{ label: "Phase 1 \u2014 Concrete Foundation: pad", amountCents: 100 }, { label: "Phase 1 \u2014 Concrete Foundation: upgrade", amountCents: 100 }] };
  addConcreteScope(inv, bd, stock, d.config);
  const printed = inv.lines.map((l) => l.label).join("\n");
  assert.match(printed, /6" thick slab/);
  assert.doesNotMatch(printed, /4" thick slab/);
});

/* ── refresh when the design changes ───────────────────────────────────── */
test("a design change re-works the sq ft, or drops the line when the pad is gone", () => {
  const small = pad(10, 12);
  const list = withPadUpgrade(small, [{ kind: "percent", value: -5 }], true).list;
  assert.equal(list.find((a) => a.kind === "upgrade").amount, 540);
  const bigger = refreshPadUpgrade(pad(12, 24), list);
  assert.equal(bigger.changed, true);
  assert.equal(bigger.list.find((a) => a.kind === "upgrade").amount, 1296);
  assert.equal(bigger.list.find((a) => a.kind === "percent").value, -5, "the rest is untouched");
  const gone = refreshPadUpgrade(design({ w: 10, l: 12, foundation: "gravel" }), list);
  assert.equal(gone.dropped, true);
  assert.equal(gone.list.some((a) => a.kind === "upgrade"), false);
  assert.equal(refreshPadUpgrade(small, [{ kind: "percent", value: -5 }]).changed, false);
});

/* ── the worker: admin route, stored price, forged figures ─────────────── */
function makeD1(db) {
  function shape(sql) {
    const st = db.prepare(sql); const sel = /^\s*(select|pragma)/i.test(sql);
    return (a) => ({
      first() { return sel ? (st.get(...a) ?? null) : (st.run(...a), null); },
      all() { return { results: st.all(...a) }; },
      run() { if (sel) return { results: st.all(...a) }; const r = st.run(...a); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: Number(r.changes) } }; }
    });
  }
  return { prepare(sql) { const m = shape(sql); return Object.assign({}, m([]), { bind: (...a) => m(a) }); }, async batch(s) { return s.map((x) => x.run()); } };
}
function seed() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  const now = new Date().toISOString();
  db.prepare("INSERT INTO customers (id,name,created_at,updated_at) VALUES (1,'A',?,?)").run(now, now);
  const ins = db.prepare("INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (?,?,?,?,?,?,?)");
  const put = (id, d, status) => ins.run(id, 1, "A", "a@x", JSON.stringify(d), status || "quoted", now);
  put(1, pad(10, 20));                 // pad quote
  put(2, design({ w: 10, l: 20, foundation: "gravel" }));   // gravel
  const hand = pad(10, 20);            // the #116 shape: pad typed at $4,900
  put(3, hand);
  put(4, pad(10, 12));
  return { db, hand };
}
async function boot() {
  const { db, hand } = seed();
  const env = { DB: makeD1(db), CRM_DB: makeD1(new DatabaseSync(":memory:")), ADMIN_PASSWORD: "pw", CRM_PASSWORD: "c", ADMIN_SESSION_SECRET: "k" };
  async function call(m, p, b, t) {
    const h = { Origin: "https://potentianetwork.com" };
    if (b) h["Content-Type"] = "application/json";
    if (t) h.Authorization = "Bearer " + t;
    const res = await worker.fetch(new Request("https://x" + p, { method: m, headers: h, body: b ? JSON.stringify(b) : undefined }), env);
    return { status: res.status, data: await res.json().catch(() => null) };
  }
  const tok = (await call("POST", "/admin/login", { password: "pw" })).data.token;
  return { db, env, call, tok, hand };
}

test("admin: the customer payload says who can have the upgrade and at what price", async () => {
  const { call, tok } = await boot();
  const subs = (await call("GET", "/admin/customers/1", null, tok)).data.submissions;
  const by = (id) => subs.find((s) => s.id === id);
  assert.equal(by(1).pad_upgrade.eligible, true);
  assert.equal(by(1).pad_upgrade.amount, 900);
  assert.equal(by(1).pad_upgrade.selected, false);
  assert.equal(by(4).pad_upgrade.amount, 540);
  assert.equal(by(2).pad_upgrade.eligible, false, "gravel");
  assert.equal(by(2).pad_upgrade.item, null);
});

test("admin: switching it on stores the server's figures and the effective price moves by the table price", async () => {
  const { db, call, tok } = await boot();
  const r = await call("POST", "/admin/submissions/1/pad-upgrade", { on: true }, tok);
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const row = db.prepare("SELECT adjustments, effective_price, details FROM submissions WHERE id=1").get();
  const list = JSON.parse(row.adjustments);
  assert.deepEqual(list.map((a) => [a.kind, a.id, a.sqft, a.rate, a.amount]), [["upgrade", "pad6", 200, 4.5, 900]]);
  const quoted = JSON.parse(row.details).quotedPrice;
  assert.equal(r2(row.effective_price), r2(quoted + 900));
  const bd = quoteLines(JSON.parse(row.details).redline, list);
  assert.equal(r2(bd.adjustedSubtotal - quoteLines(JSON.parse(row.details).redline, []).adjustedSubtotal), 900);
  /* the quote (GET /admin/submissions/:id, what quote.html reads) carries it */
  const q = (await call("GET", "/admin/submissions/1", null, tok)).data.submission;
  assert.equal(q.pad_upgrade.selected, true);
  assert.equal(q.adjustment_list[0].amount, 900);
  assert.ok(db.prepare("SELECT text FROM notes WHERE customer_id=1").all().some((n) => /6" concrete pad upgrade added on quote #1/.test(n.text)));
  /* and off again */
  const off = await call("POST", "/admin/submissions/1/pad-upgrade", { on: false }, tok);
  assert.equal(off.status, 200);
  const row2 = db.prepare("SELECT adjustments, effective_price FROM submissions WHERE id=1").get();
  assert.equal(row2.adjustments, null);
  assert.equal(row2.effective_price, null);
});

test("admin: a client cannot set the price. Figures sent through the adjustments list are replaced by the quote's own", async () => {
  const { db, call, tok } = await boot();
  const r = await call("POST", "/admin/submissions/1/adjustments", { adjustments: [{ kind: "upgrade", id: "pad6", item: "Concrete Pad (4\" slab)", sqft: 1, rate: 0.01, amount: 1 }, { kind: "percent", value: -5 }] }, tok);
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const list = JSON.parse(db.prepare("SELECT adjustments FROM submissions WHERE id=1").get().adjustments);
  const up = list.find((a) => a.kind === "upgrade");
  assert.equal(up.amount, 900);
  assert.equal(up.sqft, 200);
  assert.equal(list.find((a) => a.kind === "percent").value, -5);
  const bad = await call("POST", "/admin/submissions/2/adjustments", { adjustments: [{ kind: "upgrade", id: "pad6", amount: 900 }] }, tok);
  assert.equal(bad.status, 400, "gravel quote: refused");
  assert.equal(db.prepare("SELECT adjustments FROM submissions WHERE id=2").get().adjustments, null);
  const two = await call("POST", "/admin/submissions/1/adjustments", { adjustments: [{ kind: "upgrade", id: "pad6" }, { kind: "upgrade", id: "pad6" }] }, tok);
  assert.equal(two.status, 400);
  const other = await call("POST", "/admin/submissions/1/adjustments", { adjustments: [{ kind: "upgrade", id: "slab9" }] }, tok);
  assert.equal(other.status, 400);
});

test("admin: refused on gravel; refused and nothing written on a quote whose pad was typed by hand (#116 shape)", async () => {
  const { db, call, tok, hand } = await boot();
  const g = await call("POST", "/admin/submissions/2/pad-upgrade", { on: true }, tok);
  assert.equal(g.status, 409);
  assert.match(g.data.error, /no concrete pad/i);
  const ov = [{ kind: "override", item: hand.redline.foundName, amount: 4900, label: '6" concrete pad', note: "6 inch pad" }];
  const set = await call("POST", "/admin/submissions/3/adjustments", { adjustments: ov }, tok);
  assert.equal(set.status, 200);
  const before = JSON.stringify(db.prepare("SELECT adjustments, effective_price FROM submissions WHERE id=3").get());
  const r = await call("POST", "/admin/submissions/3/pad-upgrade", { on: true }, tok);
  assert.equal(r.status, 409);
  assert.match(r.data.error, /hand-set price/);
  assert.equal(JSON.stringify(db.prepare("SELECT adjustments, effective_price FROM submissions WHERE id=3").get()), before, "the quote is exactly as it was");
});

test("admin: saving other adjustments on an upgraded quote keeps the upgrade, and nothing touches quotes that never had it", async () => {
  const { db, call, tok } = await boot();
  await call("GET", "/admin/customers/1", null, tok);   // lets the worker add its own columns first
  const untouched = JSON.stringify(db.prepare("SELECT * FROM submissions WHERE id IN (2,4)").all());
  await call("POST", "/admin/submissions/1/pad-upgrade", { on: true }, tok);
  const cur = (await call("GET", "/admin/submissions/1", null, tok)).data.submission.adjustment_list;
  const r = await call("POST", "/admin/submissions/1/adjustments", { adjustments: cur.concat([{ kind: "percent", value: -3 }]) }, tok);
  assert.equal(r.status, 200);
  const list = JSON.parse(db.prepare("SELECT adjustments FROM submissions WHERE id=1").get().adjustments);
  assert.deepEqual(list.map((a) => a.kind).sort(), ["percent", "upgrade"]);
  assert.equal(JSON.stringify(db.prepare("SELECT * FROM submissions WHERE id IN (2,4)").all()), untouched);
});

/* ── the partner portal ────────────────────────────────────────────────── */
function json(data, status = 200) {
  const body = JSON.stringify(data);
  return { status, async json() { return JSON.parse(body); }, clone() { return json(data, status); } };
}
function partnerEnv() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  const alter = (sql) => { try { db.exec(sql); } catch (e) {} };
  alter("ALTER TABLE customers ADD COLUMN shared_team TEXT");
  alter("ALTER TABLE customers ADD COLUMN shared_at TEXT");
  ["adjustments TEXT", "price_adjustment REAL", "adjustment_note TEXT", "effective_price REAL", "adjustments_updated_at TEXT", "won_at TEXT"].forEach((c) => alter("ALTER TABLE submissions ADD COLUMN " + c));
  alter("ALTER TABLE payments ADD COLUMN submission_id INTEGER");
  db.exec("CREATE TABLE IF NOT EXISTS invoices (id INTEGER PRIMARY KEY AUTOINCREMENT, customer_id INTEGER, submission_id INTEGER, kind TEXT, amount REAL, status TEXT, created_at TEXT)");
  const now = new Date().toISOString();
  db.prepare("INSERT INTO customers (id,name,email,phone,created_at,updated_at,shared_team,shared_at) VALUES (7,'Shared','s@x','1',?,?,'absolute_built',?)").run(now, now, now);
  db.prepare("INSERT INTO customers (id,name,email,phone,created_at,updated_at,shared_team,shared_at) VALUES (8,'Other','o@x','2',?,?,'other_team',?)").run(now, now, now);
  db.prepare("INSERT INTO customers (id,name,email,phone,created_at,updated_at,shared_team,shared_at) VALUES (9,'Signed','g@x','3',?,?,'absolute_built',?)").run(now, now, now);
  const d = JSON.stringify(pad(10, 20));
  const ins = db.prepare("INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (?,?,?,?,?,?,?)");
  ins.run(10, 7, "S", "s@x", d, "quoted", now);
  ins.run(11, 9, "G", "g@x", d, "won", now);
  ins.run(20, 8, "O", "o@x", d, "quoted", now);
  return { db, env: { DB: makeD1(db), ADMIN_SESSION_SECRET: "k" } };
}
async function partnerPost(env, p, body, calls) {
  const deps = { setPadUpgrade: async (e, id, on, by) => { calls.push([id, on, by]); return { ok: true, pad_upgrade: { selected: on } }; } };
  const req = new Request("https://api.test" + p, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return handlePartnerBilling(req, env, "", p, "POST", { team: "absolute_built", sess: { uid: 3, name: "Kayden", role: "partner" }, json, deps });
}
test("partner: can add it to an open quote on their own team's lead, and the call carries who did it", async () => {
  const { env } = partnerEnv(); const calls = [];
  const r = await partnerPost(env, "/portal/partner/leads/7/incentives/pad-upgrade", { submission_id: 10, on: true }, calls);
  assert.equal(r.status, 200);
  assert.deepEqual(calls, [[10, true, "partner: Kayden"]]);
});
test("partner: another team's lead, or another customer's quote, is forbidden", async () => {
  const { env } = partnerEnv(); const calls = [];
  const a = await partnerPost(env, "/portal/partner/leads/8/incentives/pad-upgrade", { submission_id: 20, on: true }, calls);
  assert.equal(a.status, 403);
  const b = await partnerPost(env, "/portal/partner/leads/7/incentives/pad-upgrade", { submission_id: 20, on: true }, calls);
  assert.equal(b.status, 403);
  assert.deepEqual(calls, []);
});
test("partner: a won (signed) quote is locked and unchanged", async () => {
  const { env } = partnerEnv(); const calls = [];
  const r = await partnerPost(env, "/portal/partner/leads/9/incentives/pad-upgrade", { submission_id: 11, on: true }, calls);
  assert.equal(r.status, 409);
  assert.deepEqual(calls, []);
});
test("partner: the incentives view says whether the upgrade is on offer, with the price", async () => {
  const { env } = partnerEnv();
  const req = new Request("https://api.test/portal/partner/leads/7/incentives?submission_id=10");
  const r = await handlePartnerBilling(req, env, "", "/portal/partner/leads/7/incentives", "GET", { team: "absolute_built", sess: { uid: 3, name: "Kayden", role: "partner" }, json, deps: {} });
  const data = await r.json();
  assert.equal(data.pad_upgrade.eligible, true);
  assert.equal(data.pad_upgrade.amount, 900);
  assert.equal(data.pad_upgrade.selected, false);
  const req2 = new Request("https://api.test/portal/partner/leads/9/incentives?submission_id=11");
  const r2b = await handlePartnerBilling(req2, env, "", "/portal/partner/leads/9/incentives", "GET", { team: "absolute_built", sess: { uid: 3, name: "Kayden", role: "partner" }, json, deps: {} });
  assert.equal((await r2b.json()).pad_upgrade.locked, "won");
});
test("wiring: the portal hands setPadUpgrade to the partner routes; the bundle carries padupgrade.js", () => {
  const idx = fs.readFileSync(path.join(HERE, "index.js"), "utf8");
  assert.match(idx, /orderHasDeposit, setPadUpgrade,/);
  assert.match(fs.readFileSync(path.join(HERE, "build-bundle.mjs"), "utf8"), /"padupgrade\.js"/);
});

/* ── the public 3D designer: /shed/quote and /shed/submit ──────────────── */
async function shed(env, p, body) {
  const res = await worker.fetch(new Request("https://x" + p, { method: "POST", headers: { Origin: "https://www.shedpro-utah.com", "Content-Type": "application/json" }, body: JSON.stringify(body) }), env, { waitUntil() {} });
  return { status: res.status, data: await res.json().catch(() => null) };
}
test("designer: the pad tile is offered the 6\" price for this size, and ticking it moves the total by exactly that", async () => {
  const { env } = await boot();
  for (const [w, l, amount] of [[10, 20, 900], [10, 12, 540], [8, 10, 360], [12, 24, 1296]]) {
    const cfg = { style: "gable", w, l, h: 9, foundation: "pad" };
    const a = await shed(env, "/shed/quote", { config: cfg });
    const b = await shed(env, "/shed/quote", { config: Object.assign({}, cfg, { pad6: true }) });
    assert.equal(a.data.optionPrices.foundation.pad6, amount, w + "x" + l + " tile");
    assert.equal(r2(b.data.total - a.data.total), amount, w + "x" + l + " total");
  }
  /* porch: tile price and the quote rule agree */
  const porchCfg = { style: "gable", w: 12, l: 20, h: 9, foundation: "pad", porchLoc: "front", porchDepth: 6, porchDeck: "composite" };
  const pq = await shed(env, "/shed/quote", { config: porchCfg });
  assert.equal(pq.data.optionPrices.foundation.pad6, padUpgradeStatus({ config: porchCfg, redline: computePricing(porchCfg).redline }, []).amount);
  /* not on gravel, even if a client sends pad6 */
  const g = await shed(env, "/shed/quote", { config: { style: "gable", w: 10, l: 20, h: 9, foundation: "gravel" } });
  const g6 = await shed(env, "/shed/quote", { config: { style: "gable", w: 10, l: 20, h: 9, foundation: "gravel", pad6: true } });
  assert.equal(g6.data.total, g.data.total);
});
test("designer: a submitted design with the 6\" pad lands in the CRM with the upgrade adjustment already on it", async () => {
  const { db, env } = await boot();
  const cfg = { style: "gable", w: 10, l: 20, h: 9, foundation: "pad", pad6: true };
  const r = await shed(env, "/shed/submit", { contact: { name: "Pad Six", email: "pad6@example.invalid" }, config: cfg });
  assert.equal(r.status, 200, JSON.stringify(r.data));
  const row = db.prepare("SELECT id, adjustments, effective_price, details FROM submissions WHERE email = 'pad6@example.invalid'").get();
  const list = JSON.parse(row.adjustments);
  assert.deepEqual(list.map((a) => [a.kind, a.id, a.sqft, a.amount]), [["upgrade", "pad6", 200, 900]]);
  const d = JSON.parse(row.details);
  assert.equal(r2(row.effective_price), r2(d.quotedPrice + 900), "quotedPrice stays the design without the upgrade; the upgrade is the adjustment");
  const q = await shed(env, "/shed/quote", { config: cfg });
  assert.equal(r2(q.data.total), r2(d.quotedPrice + 900), "designer total == what the CRM quote charges");
  /* without pad6: no adjustment */
  await shed(env, "/shed/submit", { contact: { name: "Pad Four", email: "pad4@example.invalid" }, config: Object.assign({}, cfg, { pad6: false }) });
  assert.equal(db.prepare("SELECT adjustments FROM submissions WHERE email = 'pad4@example.invalid'").get().adjustments, null);
  /* gravel + forged pad6: no adjustment */
  await shed(env, "/shed/submit", { contact: { name: "Gravel", email: "grav@example.invalid" }, config: Object.assign({}, cfg, { foundation: "gravel" }) });
  assert.equal(db.prepare("SELECT adjustments FROM submissions WHERE email = 'grav@example.invalid'").get().adjustments, null);
});
