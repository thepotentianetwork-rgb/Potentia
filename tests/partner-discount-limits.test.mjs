/* Partners cannot apply or change discounts. Quotes/invoices use standard
 * CRM pricing; discounts already stored on a quote stay read-only as-is.
 * Run: node --test tests/partner-discount-limits.test.mjs
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { computePricing } from "../worker/pricing.js";
import { quoteLines } from "../worker/quotelines.js";
import {
  handlePartnerBilling,
  PARTNER_ALLOWED_DISCOUNTS,
  partnerAllowsDiscount,
  partnerPriceOverrideField
} from "../worker/partnerbilling.js";
import { handlePartnerCrm } from "../worker/partnercrm.js";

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
  return {
    status,
    async json() { return JSON.parse(body); },
    clone() { return json(data, status); }
  };
}

const EXISTING_ADJ = [{ kind: "percent", value: -10, note: "Loyalty already on the quote" }];

function makeDb() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  try { db.exec("ALTER TABLE customers ADD COLUMN shared_team TEXT"); } catch (e) {}
  try { db.exec("ALTER TABLE customers ADD COLUMN shared_at TEXT"); } catch (e) {}
  try { db.exec("ALTER TABLE submissions ADD COLUMN adjustments TEXT"); } catch (e) {}
  try { db.exec("ALTER TABLE submissions ADD COLUMN price_adjustment REAL"); } catch (e) {}
  try { db.exec("ALTER TABLE submissions ADD COLUMN adjustment_note TEXT"); } catch (e) {}
  const now = "2026-11-20T18:00:00.000Z";
  const cfg = { style: "barn", w: 12, l: 20, h: 9, foundation: "pad" };
  const { redline } = computePricing(cfg);
  const details = JSON.stringify({ redline, config: cfg, permalink: "https://example.test/design/1" });
  db.prepare(
    "INSERT INTO customers (id,name,email,phone,created_at,updated_at,shared_team,shared_at) VALUES (?,?,?,?,?,?,?,?)"
  ).run(7, "Jordan Example", "jordan@example.com", "4355550100", now, now, "absolute_built", now);
  db.prepare(
    "INSERT INTO submissions (id,customer_id,name,email,details,status,created_at,adjustments) VALUES (?,?,?,?,?,?,?,?)"
  ).run(58, 7, "Jordan Example", "jordan@example.com", details, "quoted", now, JSON.stringify(EXISTING_ADJ));
  return { db, redline };
}

function envOf(db) {
  return { DB: makeD1(db), ADMIN_SESSION_SECRET: "admin-secret-for-tests" };
}
function sess() { return { uid: 3, name: "Kayden", role: "partner" }; }

async function bill(env, method, path, { body, deps = {} } = {}) {
  const req = new Request("https://api.test" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined
  });
  const ctx = { team: "absolute_built", sess: sess(), json, deps };
  let res = await handlePartnerBilling(req, env, "https://potentianetwork.com", path, method, ctx);
  if (!res) res = await handlePartnerCrm(req, env, "https://potentianetwork.com", path, method, ctx);
  if (!res) return { status: 404, data: { error: "not handled" } };
  return { status: res.status, data: await res.json() };
}

test("partner allowed discounts defaults to none", () => {
  assert.deepEqual([...PARTNER_ALLOWED_DISCOUNTS], []);
  assert.equal(partnerAllowsDiscount("cash"), false);
  assert.equal(partnerAllowsDiscount("promo"), false);
  assert.equal(partnerAllowsDiscount("loyalty"), false);
  assert.equal(partnerAllowsDiscount("adjustments"), false);
  const src = read("worker/partnerbilling.js");
  assert.match(src, /export const PARTNER_ALLOWED_DISCOUNTS = Object\.freeze\(\[\]\)/);
});

test("partnerPriceOverrideField catches discount and amount overrides", () => {
  assert.equal(partnerPriceOverrideField({ submission_id: 58, kind: "deposit" }, "invoice"), null);
  assert.equal(partnerPriceOverrideField({ confirm: true, submission_id: 58 }, "quote"), null);
  assert.equal(partnerPriceOverrideField({ amount: 1, kind: "deposit" }, "invoice"), "amount");
  assert.equal(partnerPriceOverrideField({ discount: 50 }, "invoice"), "discount");
  assert.equal(partnerPriceOverrideField({ adjustments: [] }, "invoice"), "adjustments");
  assert.equal(partnerPriceOverrideField({ pay_by: "bank" }, "invoice"), null);
  assert.equal(partnerPriceOverrideField({ pay_by: "card" }, "invoice"), null);
  assert.equal(partnerPriceOverrideField({ cash_discount: true }, "payment"), null);
  assert.equal(partnerPriceOverrideField({ cash_discount: false, amount: 500, method: "cash" }, "payment"), null);
  assert.equal(partnerPriceOverrideField({ discount_amount: 100, amount: 500 }, "payment"), "discount_amount");
  assert.equal(partnerPriceOverrideField({ promo_code: "SAVE" }, "quote"), "promo_code");
  assert.equal(partnerPriceOverrideField({ deposit_percent: 10 }, "invoice"), "deposit_percent");
  assert.equal(partnerPriceOverrideField({ parts: [{ phase: 1, part: "deposit" }] }, "invoice"), "parts");
});

test("quote preview/send totals come from the stored quote, including existing discounts; client totals are rejected", async () => {
  const { db, redline } = makeDb();
  const env = envOf(db);
  const expected = quoteLines(redline, EXISTING_ADJ);
  const bare = quoteLines(redline, []);
  assert.ok(expected && expected.total < bare.total, "fixture discount should lower the total");

  const preview = await bill(env, "POST", "/portal/partner/leads/7/quote/preview", {
    body: { submission_id: 58, closer: "kayden" }
  });
  assert.equal(preview.status, 200);
  assert.equal(preview.data.total, expected.total);
  assert.ok(preview.data.email.body.includes("$" + Math.round(expected.total).toLocaleString()));

  const hack = await bill(env, "POST", "/portal/partner/leads/7/quote/preview", {
    body: { submission_id: 58, total: 1, amount: 1, discount: 999 }
  });
  assert.equal(hack.status, 403);
  assert.equal(hack.data.code, "partner_discounts_forbidden");

  const sentHack = await bill(env, "POST", "/portal/partner/leads/7/quote/send", {
    body: { confirm: true, submission_id: 58, total: 1, adjustments: [{ kind: "percent", value: -90 }] }
  });
  assert.equal(sentHack.status, 403);
  const stored = JSON.parse(db.prepare("SELECT adjustments FROM submissions WHERE id=58").get().adjustments);
  assert.deepEqual(stored, EXISTING_ADJ);
});

test("invoice preview/send reject amount/discount overrides; default is card; cash/check is allowed when chosen", async () => {
  const { db } = makeDb();
  const env = envOf(db);
  const calls = [];
  const deps = {
    createInvoice: async (req) => {
      const body = await req.json();
      calls.push(body);
      const amount = body.pay_by === "card" ? 5532 : 4800;
      return json({
        ok: true, preview: !!body.preview, amount,
        pay_by: body.pay_by || "bank",
        cash_discount: { amount_card: 5532, amount_bank: 4800 }
      });
    }
  };

  const attempts = [
    { amount: 1 },
    { lines: [{ label: "hack", amount: 1 }] },
    { discount: 999 },
    { adjustments: [{ kind: "percent", value: -50 }] },
    { deposit_percent: 10 },
    { promo_code: "SAVE" },
    { loyalty: true },
    { price_adjustment: -500 },
    { copy_adjustments: true },
    { parts: [{ phase: 1, part: "deposit" }] }
  ];
  for (const extra of attempts) {
    const r = await bill(env, "POST", "/portal/partner/leads/7/invoices/preview", {
      body: Object.assign({ submission_id: 58, kind: "deposit" }, extra), deps
    });
    assert.equal(r.status, 403, "should reject " + JSON.stringify(extra));
    assert.equal(r.data.code, "partner_discounts_forbidden");
  }
  assert.equal(calls.length, 0);

  const phase = await bill(env, "POST", "/portal/partner/leads/7/invoices/preview", {
    body: { submission_id: 58, kind: "phase" }, deps
  });
  assert.equal(phase.status, 403);
  assert.equal(phase.data.code, "partner_invoice_kind");

  const ok = await bill(env, "POST", "/portal/partner/leads/7/invoices/preview", {
    body: { submission_id: 58, kind: "deposit" }, deps
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.amount, 5532);
  assert.equal(calls[0].pay_by, "card");
  assert.equal(Object.prototype.hasOwnProperty.call(calls[0], "amount"), false);

  const send = await bill(env, "POST", "/portal/partner/leads/7/invoices", {
    body: { confirm: true, submission_id: 58, kind: "balance" }, deps
  });
  assert.equal(send.status, 200);
  assert.equal(send.data.amount, 5532);
  assert.equal(send.data.pay_by, "card");
  assert.equal(calls[1].kind, "balance");
  assert.equal(calls[1].pay_by, "card");

  const bank = await bill(env, "POST", "/portal/partner/leads/7/invoices/preview", {
    body: { submission_id: 58, kind: "deposit", pay_by: "bank" }, deps
  });
  assert.equal(bank.status, 200);
  assert.equal(bank.data.pay_by, "bank");
  assert.ok(bank.data.cash_discount);
  assert.equal(calls[2].pay_by, "bank");
});

test("recording a payment cannot attach a manual discount; cash/check 2.9% may apply when the method is cash", async () => {
  const { db } = makeDb();
  const env = envOf(db);
  const seen = [];
  const deps = {
    addPayment: async (req) => {
      seen.push(await req.json());
      return json({ ok: true, id: 9, discount_amount: 0 });
    }
  };
  const hack = await bill(env, "POST", "/portal/partner/leads/7/payments", {
    body: { confirm: true, amount: 500, method: "cash", submission_id: 58, cash_discount: true, discount_amount: 200 }, deps
  });
  assert.equal(hack.status, 403);
  assert.equal(seen.length, 0);

  const ok = await bill(env, "POST", "/portal/partner/leads/7/payments", {
    body: { confirm: true, amount: 500, method: "cash", submission_id: 58 }, deps
  });
  assert.equal(ok.status, 200);
  assert.equal(seen[0].discount_amount, undefined);
  assert.notEqual(seen[0].cash_discount, false);
  assert.equal(seen[0].amount, 500);
});

test("there is no partner adjustments, pricing, or copy-adjustments route", async () => {
  const { db } = makeDb();
  const env = envOf(db);
  const paths = [
    "/portal/partner/leads/7/adjustments",
    "/portal/partner/submissions/58/adjustments",
    "/portal/partner/submissions/58/adjustment",
    "/portal/partner/adjustments/last",
    "/portal/partner/pricing",
    "/portal/partner/submissions/58/concrete-scope",
    "/portal/partner/submissions/58/colors"
  ];
  for (const path of paths) {
    const r = await bill(env, "POST", path, { body: { adjustments: [{ kind: "percent", value: -50 }] } });
    assert.equal(r.status, 404, path);
  }
});

test("customer-notes cannot sneak a price or adjustment write", async () => {
  const { db } = makeDb();
  const env = envOf(db);
  let called = 0;
  const deps = {
    editCustomerNotes: async () => { called += 1; return { status: 200, body: { ok: true } }; }
  };
  const r = await bill(env, "POST", "/portal/partner/submissions/58/customer-notes", {
    body: { notes: "Leave the gate open", adjustments: [{ kind: "percent", value: -50 }] }, deps
  });
  assert.equal(r.status, 403);
  assert.equal(r.data.code, "partner_discounts_forbidden");
  assert.equal(called, 0);
});

test("partner pages have no discount editors; designer prefill is contact-only", () => {
  const lead = read("portal-partner-lead.html");
  assert.equal(/ADJUSTMENTS/.test(lead), false);
  assert.equal(/copy adjustments/i.test(lead), false);
  assert.equal(/\/admin\/pricing/.test(lead), false);
  assert.equal(/\/admin\/submissions\/.+\/adjustments/.test(lead), false);
  assert.match(lead, /'prefill_' \+ k/);
  assert.match(lead, /prefill_' \+ k \+ '='/);
  assert.equal(/prefill_price|prefill_discount|prefill_promo|prefill_total/.test(lead), false);

  const quote = read("quote.html");
  assert.match(quote, /PARTNER_VIEW \? '\/portal\/partner\/quotes\/'/);
  /* quote.html is a document: it may render discounts already on the quote,
     but partner/token views do not expose a compose or save-adjustments call. */
  /* The one write the quote page makes is "who worked with this customer"
     (admin only, before the emailed quote). Take that call out, then the page
     must have no other POST and no adjustments route. */
  const withoutCloser = quote.replace(/function saveCloserChoice\(\) \{[\s\S]*?\n\}\n/, "");
  assert.notEqual(withoutCloser, quote, "saveCloserChoice should be the only POST on the page");
  assert.equal(/method:\s*['"]POST['"]/.test(withoutCloser), false);
  assert.equal(/\/adjustments/.test(quote), false);
});
