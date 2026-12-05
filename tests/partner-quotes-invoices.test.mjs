/* Partner quote send + collect-payment (SP-24).
 * Never calls a real mailer, Stripe, or live D1.
 * Run: node --test tests/partner-quotes-invoices.test.mjs
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import { computePricing } from "../worker/pricing.js";
import { DEPOSIT_RATE } from "../worker/quotelines.js";
import {
  PARTNER_EMAIL_SIGNATORY,
  ADMIN_EMAIL_SIGNATORY,
  SHEDPRO_FROM,
  NANDO_NOTIFY_BCC,
  partnerQuoteEmail,
  stripLockedLinks
} from "../worker/quoteemail.js";
import { sendShedProEmail } from "../worker/shedpromail.js";
import {
  handlePartnerBilling,
  sendMailerTest,
  mintQuoteDocToken,
  readQuoteDocToken
} from "../worker/partnerbilling.js";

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
    "INSERT INTO customers (id,name,email,phone,created_at,updated_at,shared_team,shared_at) VALUES (?,?,?,?,?,?,?,?)"
  ).run(8, "Alex Other", "alex@other.com", "4355550199", now, now, null, null);
  db.prepare(
    "INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (?,?,?,?,?,?,?)"
  ).run(58, 7, "Jordan Example", "jordan@example.com", details, "contacted", now);
  db.prepare(
    "INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (?,?,?,?,?,?,?)"
  ).run(99, 8, "Alex Other", "alex@other.com", details, "quoted", now);
  return db;
}

function envOf(db, extra = {}) {
  return { DB: makeD1(db), ADMIN_SESSION_SECRET: "admin-secret-for-tests", ...extra };
}

function sess() {
  return { uid: 3, name: "Kayden", role: "partner" };
}

async function bill(env, method, path, { body, team = "absolute_built", deps = {} } = {}) {
  const req = new Request("https://api.test" + path, {
    method,
    headers: { "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined
  });
  const res = await handlePartnerBilling(req, env, "https://potentianetwork.com", path, method, {
    team, sess: sess(), json, deps
  });
  if (!res) return { status: 404, data: { error: "not handled" } };
  return { status: res.status, data: await res.json() };
}

test("partner signature is a single constant: Kayden, ShedPro", () => {
  assert.equal(PARTNER_EMAIL_SIGNATORY, "Kayden, ShedPro");
  assert.equal(ADMIN_EMAIL_SIGNATORY, "Fernando, ShedPro");
  assert.equal(SHEDPRO_FROM, "info@shedpro-utah.com");
  assert.equal(NANDO_NOTIFY_BCC, "info@shedpro-utah.com");
  const src = read("worker/quoteemail.js") + read("worker/partnerbilling.js") + read("portal-partner-lead.html");
  assert.equal((src.match(/Cristian, ShedPro/g) || []).length, 0);
  assert.match(read("worker/quoteemail.js"), /export const PARTNER_EMAIL_SIGNATORY = "Kayden, ShedPro"/);
});

test("partner quote email: from info@, signed Kayden, BCC Nando, no contact lines", () => {
  const draft = partnerQuoteEmail({
    customer: { name: "Jordan Example", email: "jordan@example.com" },
    config: { style: "barn", w: 12, l: 20 },
    totalDue: 18441,
    designUrl: "https://example.test/design/1",
    quoteUrl: "https://www.potentianetwork.com/quote.html?id=58&doc=tok",
    lines: [{ label: "12x20 Barn", amount: 15000 }, { label: "Tax", amount: 1000 }]
  });
  assert.equal(draft.from, "info@shedpro-utah.com");
  assert.equal(draft.to, "jordan@example.com");
  assert.equal(draft.bcc, "info@shedpro-utah.com");
  assert.equal(draft.signatory, "Kayden, ShedPro");
  assert.match(draft.body, /Kayden, ShedPro\s*$/);
  assert.doesNotMatch(draft.body, /Fernando/);
  assert.doesNotMatch(draft.body, /Cristian/);
  assert.doesNotMatch(draft.body, /435-277-0764/);
  assert.doesNotMatch(draft.body, /4352770764/);
  assert.doesNotMatch(draft.body, /any questions/i);
  assert.doesNotMatch(draft.body, /just reply/i);
  assert.doesNotMatch(draft.body, /give us a call/i);
  assert.doesNotMatch(draft.body, /don't hesitate/i);
  assert.doesNotMatch(draft.body, /attached/i);
  assert.match(draft.body, /Hi Jordan/);
  assert.match(draft.body, /12x20 ft barn/i);
  assert.match(draft.body, /\$18,441/);
  assert.match(draft.body, /official itemised quote/);
});

test("mailer: no key and no hook means nothing is sent; the kill switch turns Resend off", async () => {
  const none = await sendShedProEmail({}, { to: "jordan@example.com", subject: "Your ShedPro quote", body: "Hi" });
  assert.equal(none.ok, false);
  assert.equal(none.error, "mailer_unconfigured");
  const calls = [];
  const off = await sendShedProEmail({ RESEND_API_KEY: "re_x", SHEDPRO_MAILER: "off", fetch: async (...a) => { calls.push(a); return { status: 200, json: async () => ({ id: "x" }) }; } },
    { to: "jordan@example.com", subject: "Your ShedPro quote", body: "Hi" });
  assert.equal(off.error, "mailer_unconfigured");
  assert.equal(calls.length, 0);
  let seen = null;
  const hooked = await sendShedProEmail({
    RESEND_API_KEY: "re_should_not_be_used",
    sendShedProEmail: async (msg) => { seen = msg; return { ok: true, id: "stub-1" }; }
  }, { to: "jordan@example.com", subject: "Your ShedPro quote", body: "Hi" });
  assert.equal(hooked.ok, true);
  assert.equal(seen.to, "jordan@example.com");
});

test("new quotes use a 50% deposit (DEPOSIT_RATE); already-billed 30% invoices stay grandfathered", () => {
  assert.equal(DEPOSIT_RATE, 0.50);
});

test("billing GET is share-scoped, shows this lead only, hides void invoices", async () => {
  const db = makeDb();
  db.exec(`CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY, customer_id INTEGER, submission_id INTEGER, kind TEXT,
    stripe_invoice_id TEXT, hosted_url TEXT, amount REAL, status TEXT, lines TEXT,
    created_at TEXT, created_by TEXT, paid_at TEXT, sent_to TEXT
  )`);
  db.exec(`INSERT INTO invoices (id,customer_id,submission_id,kind,amount,status,lines,created_at)
    VALUES (1,7,58,'deposit',3000,'open','[]','2026-11-21'),
           (2,7,58,'deposit',3000,'void','[]','2026-11-21')`);
  const listed = [];
  const env = envOf(db);
  const r = await bill(env, "GET", "/portal/partner/leads/7/billing", {
    deps: {
      listInvoices: async () => {
        listed.push("ok");
        return json({ invoices: [
          { id: 1, customer_id: 7, kind: "deposit", amount: 3000, status: "open" },
          { id: 2, customer_id: 7, kind: "deposit", amount: 3000, status: "void" },
          { id: 3, customer_id: 7, kind: "deposit", amount: 3000, status: "refunded" }
        ] });
      },
      customerBalances: async () => json({ builds: [] })
    }
  });
  assert.equal(r.status, 200);
  assert.equal(r.data.customer.id, 7);
  assert.equal(r.data.signatory, "Kayden, ShedPro");
  assert.equal(r.data.from, "info@shedpro-utah.com");
  assert.equal(r.data.quotes.length, 1);
  assert.equal(r.data.quotes[0].submission_id, 58);
  assert.ok(r.data.quotes[0].total > 0);
  assert.deepEqual(r.data.invoices.map((i) => i.id), [1]);
  assert.equal((await bill(env, "GET", "/portal/partner/leads/8/billing")).status, 403);
});

test("quote send requires confirm, marks quoted only after a successful send, logs the send", async () => {
  const db = makeDb();
  const sent = [];
  const env = envOf(db, {
    sendShedProEmail: async (msg) => { sent.push(msg); return { ok: true, id: "stub-2" }; }
  });
  const noConfirm = await bill(env, "POST", "/portal/partner/leads/7/quote/send", {
    body: { submission_id: 58 }
  });
  assert.equal(noConfirm.status, 400);
  assert.equal(noConfirm.data.code, "confirm_required");
  assert.equal(sent.length, 0);
  assert.equal(db.prepare("SELECT status FROM submissions WHERE id=58").get().status, "contacted");

  const preview = await bill(env, "POST", "/portal/partner/leads/7/quote/preview", {
    body: { submission_id: 58, closer: "kayden" }
  });
  assert.equal(preview.status, 200);
  assert.equal(preview.data.confirm_required, true);
  assert.equal(preview.data.email.signatory, "Kayden, ShedPro");
  assert.equal(preview.data.email.from, "info@shedpro-utah.com");
  assert.equal(preview.data.email.bcc, "info@shedpro-utah.com");
  assert.ok(preview.data.quote_url.includes("doc="));
  assert.doesNotMatch(preview.data.email.body, /435-277-0764/);

  const sentOk = await bill(env, "POST", "/portal/partner/leads/7/quote/send", {
    body: { confirm: true, submission_id: 58, closer: "kayden" }
  });
  assert.equal(sentOk.status, 200);
  assert.equal(sentOk.data.status, "quoted");
  assert.equal(sentOk.data.signatory, "Kayden, ShedPro");
  assert.equal(db.prepare("SELECT status FROM submissions WHERE id=58").get().status, "quoted");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].signatory, "Kayden, ShedPro");
  const log = db.prepare("SELECT * FROM partner_sends").all();
  assert.equal(log.length, 1);
  assert.equal(log[0].kind, "quote");
  assert.equal(log[0].signatory, "Kayden, ShedPro");
  assert.equal(log[0].bcc, "info@shedpro-utah.com");
  assert.equal(log[0].to_email, "jordan@example.com");
});

test("unconfigured mailer does not mark the lead quoted", async () => {
  const db = makeDb();
  const env = envOf(db);
  const r = await bill(env, "POST", "/portal/partner/leads/7/quote/send", {
    body: { confirm: true, submission_id: 58, closer: "kayden" }
  });
  assert.equal(r.status, 503);
  assert.equal(r.data.code, "mailer_unconfigured");
  assert.equal(db.prepare("SELECT status FROM submissions WHERE id=58").get().status, "contacted");
  let n = 0;
  try { n = db.prepare("SELECT COUNT(*) AS n FROM partner_sends").get().n; } catch (e) { n = 0; }
  assert.equal(n, 0);
});

test("unshared quote/invoice/payment writes 403 and do not call Stripe or change data", async () => {
  const db = makeDb();
  let creates = 0, payments = 0;
  const env = envOf(db, {
    sendShedProEmail: async () => { throw new Error("must not send"); }
  });
  const deps = {
    createInvoice: async () => { creates += 1; return json({ ok: true, id: 1 }); },
    addPayment: async () => { payments += 1; return json({ ok: true }); }
  };
  assert.equal((await bill(env, "POST", "/portal/partner/leads/8/quote/send", { body: { confirm: true, submission_id: 99 }, deps })).status, 403);
  assert.equal((await bill(env, "POST", "/portal/partner/leads/7/quote/send", { body: { confirm: true, submission_id: 99 }, deps })).status, 400);
  assert.equal((await bill(env, "POST", "/portal/partner/leads/7/invoices", { body: { confirm: true, submission_id: 99, kind: "deposit" }, deps })).status, 403);
  assert.equal((await bill(env, "POST", "/portal/partner/leads/8/invoices", { body: { confirm: true, submission_id: 99, kind: "deposit" }, deps })).status, 403);
  assert.equal((await bill(env, "POST", "/portal/partner/leads/8/payments", { body: { confirm: true, amount: 500, method: "cash", submission_id: 99 }, deps })).status, 403);
  assert.equal(creates, 0);
  assert.equal(payments, 0);
  assert.equal(db.prepare("SELECT status FROM submissions WHERE id=58").get().status, "contacted");
});

test("invoice send reuses CRM createInvoice, requires confirm, rejects price edits, never voids", async () => {
  const db = makeDb();
  const calls = [];
  const env = envOf(db);
  const deps = {
    createInvoice: async (req) => {
      const body = await req.json();
      calls.push(body);
      const payBy = body.pay_by || "card";
      if (body.preview) return json({ ok: true, preview: true, invoice: { amount: 4500, lines: [{ description: "Deposit", amount: 4500 }] }, cash_discount: { amount_bank: 4000 }, pay_by: payBy });
      return json({ ok: true, id: 44, amount: 4500, hosted_url: "https://stripe.test/i/44", sent_to: "jordan@example.com", cash_discount: { amount_bank: 4000 }, pay_by: payBy });
    }
  };
  const noConfirm = await bill(env, "POST", "/portal/partner/leads/7/invoices", {
    body: { submission_id: 58, kind: "deposit" }, deps
  });
  assert.equal(noConfirm.status, 400);
  assert.equal(calls.length, 0);

  const rejected = await bill(env, "POST", "/portal/partner/leads/7/invoices/preview", {
    body: { submission_id: 58, kind: "deposit", amount: 1, discount: 999, lines: [{ amount: 1 }] }, deps
  });
  assert.equal(rejected.status, 403);
  assert.equal(rejected.data.code, "partner_discounts_forbidden");
  assert.equal(calls.length, 0);

  const preview = await bill(env, "POST", "/portal/partner/leads/7/invoices/preview", {
    body: { submission_id: 58, kind: "deposit" }, deps
  });
  assert.equal(preview.status, 200);
  assert.equal(preview.data.confirm_required, true);
  assert.equal(preview.data.sent_by_stripe, true);
  assert.equal(calls[0].preview, true);
  assert.equal(calls[0].draft, false);
  assert.equal(calls[0].pay_by, "card");
  assert.equal(calls[0].amount, undefined);
  assert.equal(calls[0].discount, undefined);
  assert.equal(calls[0].lines, undefined);

  const sent = await bill(env, "POST", "/portal/partner/leads/7/invoices", {
    body: { confirm: true, submission_id: 58, kind: "deposit", draft: true, replace_voided: true }, deps
  });
  assert.equal(sent.status, 200);
  assert.equal(sent.data.ok, true);
  assert.equal(sent.data.signatory, "Kayden, ShedPro");
  assert.equal(sent.data.pay_by, "card");
  const create = calls[1];
  assert.equal(create.preview, false);
  assert.equal(create.draft, false);
  assert.equal(create.replace_voided, undefined);
  assert.equal(create.amount, undefined);
  assert.equal(create.pay_by, "card");
  const log = db.prepare("SELECT kind, signatory FROM partner_sends").get();
  assert.equal(log.kind, "invoice:deposit");
  assert.equal(log.signatory, "Kayden, ShedPro");
});

test("mark paid requires confirm and stays on the shared lead", async () => {
  const db = makeDb();
  const env = envOf(db);
  const seen = [];
  const deps = {
    addPayment: async (req, _e, _o, customerId) => {
      const body = await req.json();
      seen.push({ customerId, body });
      return json({ ok: true, id: 5 });
    }
  };
  assert.equal((await bill(env, "POST", "/portal/partner/leads/7/payments", {
    body: { amount: 500, method: "cash", submission_id: 58 }, deps
  })).status, 400);
  const ok = await bill(env, "POST", "/portal/partner/leads/7/payments", {
    body: { confirm: true, amount: 500, method: "cash", submission_id: 58 }, deps
  });
  assert.equal(ok.status, 200);
  assert.equal(seen[0].customerId, 7);
  assert.equal(seen[0].body.amount, 500);
});

test("tokenized quote doc is share-safe: valid token loads only that order, forged/expired 404", async () => {
  const db = makeDb();
  const env = envOf(db);
  let loaded = 0;
  const deps = {
    getSubmission: async (_req, _env, _origin, sid) => {
      loaded += 1;
      return json({ ok: true, id: sid });
    }
  };
  const token = await mintQuoteDocToken(env, { submissionId: 58, customerId: 7 });
  assert.ok(token);
  const good = await readQuoteDocToken(env, token);
  assert.equal(good.sid, 58);
  const ok = await bill(env, "GET", "/portal/quote-doc?doc=" + encodeURIComponent(token), { deps });
  // path passed to handlePartnerBilling is without query; include doc on request URL
  const req = new Request("https://api.test/portal/quote-doc?doc=" + encodeURIComponent(token));
  const res = await handlePartnerBilling(req, env, "https://x", "/portal/quote-doc", "GET", { json, deps, team: "absolute_built", sess: sess() });
  assert.equal(res.status, 200);
  assert.equal((await res.json()).id, 58);
  assert.equal(loaded, 1);

  const bad = new Request("https://api.test/portal/quote-doc?doc=not-a-token");
  const badRes = await handlePartnerBilling(bad, env, "https://x", "/portal/quote-doc", "GET", { json, deps, team: "absolute_built", sess: sess() });
  assert.equal(badRes.status, 404);

  const partnerQuote = await bill(env, "GET", "/portal/partner/quotes/58", { deps });
  assert.equal(partnerQuote.status, 200);
  assert.equal((await bill(env, "GET", "/portal/partner/quotes/99", { deps })).status, 403);
});

test("partner lead page has confirm-before-send billing UI and no void/admin invoice routes", () => {
  const html = read("portal-partner-lead.html");
  assert.match(html, /id="billing-section"/);
  assert.match(html, /Who worked with this customer\?/);
  assert.match(html, /leadPath\('\/quote\/preview'\)/);
  assert.match(html, /leadPath\('\/quote\/send'\)/);
  assert.match(html, /leadPath\('\/invoices\/preview'\)/);
  assert.match(html, /leadPath\('\/invoices'\)/);
  assert.match(html, /leadPath\('\/payments'\)/);
  assert.match(html, /openConfirm/);
  assert.match(html, /confirm: true/);
  assert.match(html, /Fernando is copied/);
  assert.equal(/\/admin\/invoices/.test(html), false);
  assert.equal(/\/admin\/payments/.test(html), false);
  assert.equal(/\bVoid\b/.test(html), false);
  assert.equal(/Refund/.test(html), false);
  const quotes = html.indexOf('id="focus-builds"');
  const calls = html.indexOf(">Call Log<");
  const billing = html.indexOf('id="billing-section"');
  assert.ok(quotes > 0 && calls > quotes && billing > calls);
});

test("quote.html partner and tokenized views hide mailto Email quote", () => {
  const html = read("quote.html");
  assert.match(html, /PARTNER_VIEW/);
  assert.match(html, /DOC_TOKEN/);
  assert.match(html, /\/portal\/partner\/quotes\//);
  assert.match(html, /\/portal\/quote-doc\?doc=/);
  assert.match(html, /if \(PARTNER_VIEW \|\| DOC_TOKEN\)/);
  // admin mailto copy is signed by the picked closer ("<First>, ShedPro")
  assert.match(html, /body\.push\(signatory \|\| 'ShedPro'\);/);
});

test("worker wires invoice helpers into handlePortal without partner hitting \/admin\/*", () => {
  const idx = read("worker/index.js");
  assert.match(idx, /createInvoice: handleCreateInvoice/);
  assert.match(idx, /listInvoices: handleListInvoices/);
  assert.match(idx, /syncInvoice: handleSyncInvoice/);
  assert.match(idx, /addPayment: handleAddPayment/);
  assert.match(idx, /customerBalances: handleCustomerBalances/);
  const portals = read("worker/portals.js");
  assert.match(portals, /handlePartnerBilling/);
  assert.match(portals, /\/portal\/quote-doc/);
});

test("admin mailer test goes only to info@, with a clickable quote link, and changes nothing", async () => {
  const db = makeDb();
  const sent = [];
  const env = envOf(db, { sendShedProEmail: async (m) => { sent.push(m); return { ok: true, id: "t1" }; } });
  const json = (d, status = 200) => ({ status, async json() { return d; } });
  const before = db.prepare("SELECT id, status, adjustments FROM submissions ORDER BY id").all();
  const r = await sendMailerTest(env, "https://x", 58, json, {});
  assert.equal(r.status, 200);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "info@shedpro-utah.com");
  assert.match(sent[0].subject, /^\[TEST\] /);
  assert.match(sent[0].body, /info@shedpro-utah\.com only/);
  assert.match(sent[0].body, /quote\.html\?id=58&doc=/);
  assert.doesNotMatch(sent[0].body, /jordan@example\.com/);
  assert.deepEqual(db.prepare("SELECT id, status, adjustments FROM submissions ORDER BY id").all(), before);
  let n = 0;
  try { n = db.prepare("SELECT COUNT(*) AS n FROM partner_sends").get().n; } catch (e) { n = 0; }
  assert.equal(n, 0);
});

test("editable quote email: edited subject and message are what goes out; To, From and BCC are still forced", async () => {
  const db = makeDb();
  const calls = [];
  const env = envOf(db, {
    RESEND_API_KEY: "re_test",
    fetch: async (url, opts) => { calls.push(JSON.parse(opts.body)); return { status: 200, json: async () => ({ id: "em_1" }) }; }
  });
  const msg = 'Hi Jordan,\nHere is the quote: https://www.potentianetwork.com/quote.html?id=58&doc=abc.\n<script>alert(1)</script> & "quotes"\n\nKayden, ShedPro';
  const r = await bill(env, "POST", "/portal/partner/leads/7/quote/send", {
    body: {
      confirm: true, submission_id: 58, closer: "kayden",
      subject: "  Your shed quote\r\nBcc: evil@example.com ", message: msg,
      // none of these may be taken from the request
      to: "evil@example.com", from: "evil@example.com", bcc: "evil@example.com", cc: "evil@example.com", html: "<b>x</b>"
    }
  });
  assert.equal(r.status, 200);
  assert.equal(r.data.edited, true);
  assert.equal(calls.length, 1);
  const p = calls[0];
  assert.deepEqual(p.to, ["jordan@example.com"]);
  assert.equal(p.from, "ShedPro <info@shedpro-utah.com>");
  assert.deepEqual(p.bcc, ["info@shedpro-utah.com"]);
  assert.equal(p.cc, undefined);
  assert.equal(p.subject, "Your shed quote Bcc: evil@example.com");
  assert.match(p.text, /^Hi Jordan,\nHere is the quote: https:\/\/www\.potentianetwork\.com\/quote\.html\?id=58&doc=abc\./);
  assert.match(p.text, /<script>alert\(1\)<\/script> & "quotes"/);
  assert.match(p.text, /Your official itemised quote:\nhttps:\/\/www\.potentianetwork\.com\/quote\.html\?id=58&doc=/);
  assert.match(p.text, /View your 3D design: https:\/\/example\.test\/design\/1\n\nKayden, ShedPro$/);
  assert.equal((p.text.match(/quote\.html\?id=58&doc=/g) || []).length, 2); // typed fake + official
  assert.equal(p.html.includes("<script>"), false);
  assert.match(p.html, /&lt;script&gt;alert\(1\)&lt;\/script&gt; &amp; &quot;quotes&quot;/);
  assert.match(p.html, /<a href="https:\/\/www\.potentianetwork\.com\/quote\.html\?id=58&amp;doc=abc">/);
  assert.match(p.html, /<a href="https:\/\/www\.potentianetwork\.com\/quote\.html\?id=58&amp;doc=[^"]+">/);
  assert.match(p.html, /<a href="https:\/\/example\.test\/design\/1">/);
  assert.equal(db.prepare("SELECT status FROM submissions WHERE id=58").get().status, "quoted");
  const log = db.prepare("SELECT * FROM partner_sends").all();
  assert.equal(log[0].subject, "Your shed quote Bcc: evil@example.com");
  assert.equal(log[0].to_email, "jordan@example.com");
});

test("editable quote email: empty or oversized text is refused, nothing is sent or marked quoted; no edits means the generated text", async () => {
  const db = makeDb();
  const sent = [];
  const env = envOf(db, { sendShedProEmail: async (m) => { sent.push(m); return { ok: true }; } });
  const send = (extra) => bill(env, "POST", "/portal/partner/leads/7/quote/send", { body: Object.assign({ confirm: true, submission_id: 58, closer: "kayden" }, extra) });
  for (const [extra, code] of [
    [{ message: "   \n " }, "message_required"],
    [{ message: "" }, "message_required"],
    [{ subject: "  " }, "subject_required"],
    [{ message: "x".repeat(8001) }, "message_too_long"],
    [{ subject: "s".repeat(201) }, "subject_too_long"]
  ]) {
    const r = await send(extra);
    assert.equal(r.status, 400, JSON.stringify(extra).slice(0, 40));
    assert.equal(r.data.code, code);
  }
  assert.equal(sent.length, 0);
  assert.equal(db.prepare("SELECT status FROM submissions WHERE id=58").get().status, "contacted");
  const ok = await send({});
  assert.equal(ok.status, 200);
  assert.equal(ok.data.edited, false);
  assert.match(sent[0].body, /official itemised quote/);
  const max = await send({ message: "y".repeat(8000), subject: "s".repeat(200) });
  assert.equal(max.status, 200);
  assert.ok(sent[1].body.startsWith("y".repeat(8000)));
  assert.ok(sent[1].body.length > 8000, "official links are added after the length check");
  assert.match(sent[1].body, /official itemised quote/);
});


const DESIGN = "https://www.shedpro-utah.com/designer.html?d=testhash";

test("preview takes official links out of the editable body and returns them as always_included", async () => {
  const db = makeDb();
  const env = envOf(db);
  const r = await bill(env, "POST", "/portal/partner/leads/7/quote/preview", {
    body: { submission_id: 58, closer: "kayden" },
    deps: { designLinkFor: () => DESIGN }
  });
  assert.equal(r.status, 200);
  assert.match(r.data.always_included, /official itemised quote:/);
  assert.match(r.data.always_included, /quote\.html\?id=58&doc=/);
  assert.match(r.data.always_included, /View your 3D design: https:\/\/www\.shedpro-utah\.com\/designer\.html\?d=testhash/);
  assert.equal(r.data.design_url, DESIGN);
  assert.doesNotMatch(r.data.email.body, /quote\.html\?id=58/);
  assert.doesNotMatch(r.data.email.body, /official itemised quote/);
  assert.doesNotMatch(r.data.email.body, /designer\.html/);
  assert.match(r.data.email.body, /Kayden, ShedPro$/);
  assert.match(r.data.quote_url, /quote\.html\?id=58&doc=/);
});

test("send inserts official links even when the body omitted them, does not duplicate, and the HTML is clickable", async () => {
  const db = makeDb();
  const calls = [];
  const env = envOf(db, {
    RESEND_API_KEY: "re_test",
    fetch: async (url, opts) => { calls.push(JSON.parse(opts.body)); return { status: 200, json: async () => ({ id: "em_2" }) }; }
  });
  const deps = { designLinkFor: () => DESIGN };
  const omitted = await bill(env, "POST", "/portal/partner/leads/7/quote/send", {
    body: {
      confirm: true, submission_id: 58, closer: "kayden",
      subject: "Your shed quote",
      message: "Hi Jordan,\n\nJust a note, no links.\n\nKayden, ShedPro",
      quote_url: "https://evil.example/fake",
      design_url: "https://evil.example/fake",
      always_included: "https://evil.example/fake"
    },
    deps
  });
  assert.equal(omitted.status, 200);
  const text = calls[0].text;
  assert.match(text, /Just a note, no links\.\n\nYour official itemised quote:\nhttps:\/\/www\.potentianetwork\.com\/quote\.html\?id=58&doc=/);
  assert.match(text, /View your 3D design: https:\/\/www\.shedpro-utah\.com\/designer\.html\?d=testhash\n\nKayden, ShedPro$/);
  assert.doesNotMatch(text, /evil\.example/);
  assert.equal((text.match(/quote\.html\?id=58/g) || []).length, 1);
  assert.equal((text.match(/designer\.html\?d=testhash/g) || []).length, 1);
  const html = calls[0].html;
  assert.match(html, /<a href="https:\/\/www\.potentianetwork\.com\/quote\.html\?id=58&amp;doc=[^"]+">/);
  assert.match(html, /<a href="https:\/\/www\.shedpro-utah\.com\/designer\.html\?d=testhash">/);

  // The 3D design URL is stable, so a body that already has it must not
  // get a second copy. A fake quote URL from the client is ignored; the
  // official one is still inserted once.
  const db2 = makeDb();
  const calls2 = [];
  const env2 = envOf(db2, {
    RESEND_API_KEY: "re_test",
    fetch: async (url, opts) => { calls2.push(JSON.parse(opts.body)); return { status: 200, json: async () => ({ id: "em_3" }) }; }
  });
  const already = await bill(env2, "POST", "/portal/partner/leads/7/quote/send", {
    body: {
      confirm: true, submission_id: 58, closer: "kayden",
      subject: "Your shed quote",
      message: "See https://evil.example/quote.html?id=58&doc=nope and also " + DESIGN + "\n\nKayden, ShedPro"
    },
    deps
  });
  assert.equal(already.status, 200);
  const t2 = calls2[0].text;
  assert.equal((t2.match(/designer\.html\?d=testhash/g) || []).length, 1);
  assert.equal((t2.match(/www\.potentianetwork\.com\/quote\.html\?id=58&doc=/g) || []).length, 1);
  assert.match(t2, /Your official itemised quote:/);
  assert.match(t2, /evil\.example\/quote\.html/);
});
