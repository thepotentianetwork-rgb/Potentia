/* In-CRM sales logins: same discount limits as partners on invoices and
 * payments. Owner/admin behavior is unchanged.
 * Run: node --test tests/sales-discount-limits.test.mjs
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import worker from "../worker/index.js";
import { computePricing } from "../worker/pricing.js";
import { quoteLines, cashDiscountFraction, cashDiscountPctLabel } from "../worker/quotelines.js";
import { PARTNER_ALLOWED_DISCOUNTS } from "../worker/partnerbilling.js";

const SCHEMA = fs.readFileSync(new URL("../worker/schema.sql", import.meta.url), "utf8");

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
        return { meta: { last_row_id: Number(r.lastInsertRowid), changes: Number(r.changes) } };
      }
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

async function setup() {
  const shed = new DatabaseSync(":memory:");
  shed.exec(SCHEMA);
  for (const sql of [
    "ALTER TABLE submissions ADD COLUMN adjustments TEXT",
    "ALTER TABLE submissions ADD COLUMN price_adjustment REAL",
    "ALTER TABLE submissions ADD COLUMN adjustment_note TEXT",
    "ALTER TABLE submissions ADD COLUMN effective_price REAL",
    "ALTER TABLE payments ADD COLUMN discount_amount REAL",
    "ALTER TABLE payments ADD COLUMN submission_id INTEGER"
  ]) { try { shed.exec(sql); } catch (e) {} }
  const now = "2026-11-20T18:00:00.000Z";
  const cfg = { style: "barn", w: 12, l: 20, h: 9, foundation: "pad" };
  const { redline } = computePricing(cfg);
  redline.cardUplift = 0.03;
  const details = JSON.stringify({ redline, config: cfg });
  shed.prepare(
    "INSERT INTO customers (id,name,email,phone,created_at,updated_at) VALUES (?,?,?,?,?,?)"
  ).run(1, "Ana Buyer", "ana@x.com", "4355550100", now, now);
  shed.prepare(
    "INSERT INTO submissions (id,customer_id,name,email,details,status,created_at,adjustments) VALUES (?,?,?,?,?,?,?,?)"
  ).run(10, 1, "Ana Buyer", "ana@x.com", details, "quoted", now, "[]");
  const env = {
    DB: makeD1(shed),
    CRM_DB: makeD1(new DatabaseSync(":memory:")),
    ADMIN_PASSWORD: "a",
    CRM_PASSWORD: "c",
    ADMIN_SESSION_SECRET: "admin-secret"
  };
  const admin = (await call(env, "POST", "/admin/login", { body: { password: "a" } })).data.token;
  const created = (await call(env, "POST", "/portal/users", { token: admin, body: { role: "sales", login: "advisor", name: "Advisor" } })).data;
  const sales = (await call(env, "POST", "/portal/login", { body: { login: "advisor", password: created.password } })).data.token;
  return { env, db: shed, admin, sales, redline };
}

test("cash/check discount is the 3% card uplift reversed, labeled 2.9%", () => {
  assert.equal(Math.round(cashDiscountFraction(0.03) * 1e9) / 1e9, Math.round((0.03 / 1.03) * 1e9) / 1e9);
  assert.equal(cashDiscountPctLabel(0.03), "2.9");
  assert.ok(Math.abs(cashDiscountFraction(0.03) - 0.029126213) < 1e-8);
  assert.deepEqual([...PARTNER_ALLOWED_DISCOUNTS], []);
});

test("sales invoice preview cannot apply amount overrides; default is card; cash/check is allowed when chosen", async () => {
  const { env, admin, sales, redline } = await setup();
  const full = quoteLines(redline, []);
  assert.ok(full.cashDiscount, "fixture quote should carry the automatic cash option");

  const salesHack = await call(env, "POST", "/admin/invoices", {
    token: sales,
    body: { submission_id: 10, kind: "deposit", preview: true, pay_by: "bank", amount: 1, discount: 999 }
  });
  assert.equal(salesHack.status, 403);
  assert.equal(salesHack.data.code, "discounts_forbidden");

  const salesPhase = await call(env, "POST", "/admin/invoices", {
    token: sales, body: { submission_id: 10, kind: "phase", preview: true, parts: [{ phase: 1, part: "deposit" }] }
  });
  assert.equal(salesPhase.status, 403);
  assert.equal(salesPhase.data.code, "sales_invoice_kind");

  const salesOk = await call(env, "POST", "/admin/invoices", {
    token: sales, body: { submission_id: 10, kind: "deposit", preview: true }
  });
  assert.equal(salesOk.status, 200, salesOk.data && salesOk.data.error);
  assert.equal(salesOk.data.pay_by, "card");
  assert.equal(salesOk.data.amount, Math.round(full.depositTotal * 100) / 100);

  const salesBank = await call(env, "POST", "/admin/invoices", {
    token: sales, body: { submission_id: 10, kind: "deposit", preview: true, pay_by: "bank" }
  });
  assert.equal(salesBank.status, 200, salesBank.data && salesBank.data.error);
  assert.equal(salesBank.data.pay_by, "bank");
  assert.ok(salesBank.data.cash_discount, "sales may choose the 2.9% cash/check discount");
  assert.ok(salesBank.data.cash_discount.amount_bank < salesBank.data.cash_discount.amount_card);

  const owner = await call(env, "POST", "/admin/invoices", {
    token: admin, body: { submission_id: 10, kind: "deposit", preview: true, pay_by: "bank" }
  });
  assert.equal(owner.status, 200, owner.data && owner.data.error);
  assert.ok(owner.data.cash_discount, "owner keeps the cash/check option");
  assert.equal(owner.data.pay_by, "bank");
  assert.ok(owner.data.cash_discount.amount_bank < owner.data.cash_discount.amount_card);
});

test("sales payment recording cannot attach a manual discount; cash/check 2.9% may apply when the method is cash", async () => {
  const { env, admin, sales } = await setup();
  const hack = await call(env, "POST", "/admin/customers/1/payments", {
    token: sales,
    body: { amount: 500, method: "cash", submission_id: 10, cash_discount: true, discount_amount: 200 }
  });
  assert.equal(hack.status, 403);
  assert.equal(hack.data.code, "discounts_forbidden");

  const ok = await call(env, "POST", "/admin/customers/1/payments", {
    token: sales, body: { amount: 500, method: "cash", submission_id: 10 }
  });
  assert.equal(ok.status, 200, ok.data && ok.data.error);
  assert.ok(ok.data.discount_amount > 0, "cash/check payment earns the 2.9% discount, which is not an incentive cap");

  const owner = await call(env, "POST", "/admin/customers/1/payments", {
    token: admin, body: { amount: 400, method: "cash", submission_id: 10 }
  });
  assert.equal(owner.status, 200, owner.data && owner.data.error);
  assert.ok(owner.data.discount_amount > 0, "owner cash payment still earns the automatic cash discount");
});

test("sales still cannot edit adjustments, pricing, or void; owner can load pricing", async () => {
  const { env, admin, sales } = await setup();
  assert.equal((await call(env, "POST", "/admin/submissions/10/adjustments", {
    token: sales, body: { adjustments: [{ kind: "percent", value: -10 }] }
  })).status, 403);
  assert.equal((await call(env, "POST", "/admin/submissions/10/adjustment", {
    token: sales, body: { amount: -250, note: "loyalty" }
  })).status, 403);
  assert.equal((await call(env, "GET", "/admin/adjustments/last", { token: sales })).status, 403);
  assert.equal((await call(env, "GET", "/admin/pricing", { token: sales })).status, 403);
  assert.equal((await call(env, "POST", "/admin/invoices/1/void", { token: sales })).status, 403);
  assert.equal((await call(env, "GET", "/admin/pricing", { token: admin })).status, 200);
});
