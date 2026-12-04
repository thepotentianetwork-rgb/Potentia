/* SP-47: CUSTOM AMOUNTS AND DRAFT BILLS.
 *
 * Real worker, SQLite standing in for D1, Stripe stubbed. Stephanie's case:
 * #38 (8x16) preset + a custom amount for #7 (10x20), one invoice, saved as a
 * draft, sent later, paid — each job's balance must drop by exactly its share.
 *
 * Run: node --experimental-sqlite --test worker/custombill.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { computePricing } from './pricing.js';
import { computeSignature } from './stripewebhook.js';
import { normalizeCustomLines, addCashDiscount, buildCustomOnlyInvoice, addCustomLines } from './invoices.js';
import { quoteLines } from './quotelines.js';
import worker from './index.js';

function makeD1(db) {
  function shape(sql) {
    const isSelect = /^\s*(select|pragma)/i.test(sql);
    return (args) => ({
      first() { const s = db.prepare(sql); return isSelect ? (s.get(...args) ?? null) : (s.run(...args), null); },
      all() { return { results: db.prepare(sql).all(...args) }; },
      run() {
        const s = db.prepare(sql);
        if (isSelect) return { results: s.all(...args) };
        const r = s.run(...args);
        return { meta: { last_row_id: Number(r.lastInsertRowid), changes: Number(r.changes) } };
      }
    });
  }
  return { prepare(sql) { const m = shape(sql); return { ...m([]), bind: (...a) => m(a) }; },
           async batch(st) { return st.map((s) => s.run()); } };
}

const big = computePricing({ style: 'gable', w: 10, l: 20, h: 9, foundation: 'pad' }).redline;
const small = computePricing({ style: 'gable', w: 8, l: 16, h: 8, foundation: 'pad' }).redline;
const cfg = (w, l) => ({ v: 1, style: 'gable', w, l, h: 9 });
const DUE = new Date(Date.now() + 10 * 86400000).toISOString().slice(0, 10);
const WH = 'whsec_test_secret';

function setup() {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, email TEXT, phone TEXT);
    CREATE TABLE submissions (id INTEGER PRIMARY KEY, customer_id INTEGER, details TEXT, adjustments TEXT,
      price_adjustment REAL, adjustment_note TEXT, status TEXT, created_at TEXT, effective_price REAL);
    CREATE TABLE payments (id INTEGER PRIMARY KEY, customer_id INTEGER, amount REAL, method TEXT, note TEXT,
      paid_at TEXT, created_at TEXT, submission_id INTEGER, phase_alloc TEXT, discount_amount REAL);
    CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, customer_id INTEGER, text TEXT, created_at TEXT);`);
  db.prepare("INSERT INTO customers (id,name,email) VALUES (1,'Stephanie','steph@test.example')").run();
  db.prepare("INSERT INTO customers (id,name,email) VALUES (2,'Someone Else','x@y.test')").run();
  db.prepare("INSERT INTO submissions (id,customer_id,details,status,created_at) VALUES (7,1,?,'won','2026-09-01')")
    .run(JSON.stringify({ redline: big, config: cfg(10, 20) }));
  db.prepare("INSERT INTO submissions (id,customer_id,details,status,created_at) VALUES (38,1,?,'won','2026-09-18')")
    .run(JSON.stringify({ redline: small, config: cfg(8, 16) }));
  db.prepare("INSERT INTO submissions (id,customer_id,details,status,created_at) VALUES (99,2,?,'won','2026-09-18')")
    .run(JSON.stringify({ redline: small, config: cfg(8, 16) }));
  return { db, env: { DB: makeD1(db), ADMIN_PASSWORD: 'pw', ADMIN_SESSION_SECRET: 'k',
                      STRIPE_SECRET_KEY: 'sk_test_fake', STRIPE_WEBHOOK_SECRET: WH } };
}

let seq = 0;
function stubStripe() {
  const calls = [];
  const orig = globalThis.fetch;
  globalThis.fetch = async (url, init) => {
    const p = new URL(url).pathname;
    calls.push({ method: init.method, path: p, params: Object.fromEntries(new URLSearchParams(init.body || '')) });
    if (init.method === 'DELETE') return { ok: true, status: 200, json: async () => ({ id: 'in_x', deleted: true }) };
    const isInv = p === '/v1/invoices';
    const sendOrVoid = /\/(send|void)$/.test(p);
    const id = p === '/v1/customers' ? 'cus_new' : p.includes('invoiceitems') ? 'ii_' + (++seq) : isInv ? 'in_' + (++seq) : p.split('/')[3];
    const status = isInv ? 'draft' : /\/send$/.test(p) ? 'open' : /\/void$/.test(p) ? 'void' : 'open';
    return { ok: true, status: 200, json: async () => ({ id, status, customer_email: sendOrVoid ? 'steph@test.example' : null,
      hosted_invoice_url: status === 'draft' ? null : 'https://pay.stripe/x' }) };
  };
  return { calls, restore: () => { globalThis.fetch = orig; } };
}
async function api(env, method, path, body, tok) {
  const h = { 'Content-Type': 'application/json' };
  if (tok) h.Authorization = 'Bearer ' + tok;
  const r = await worker.fetch(new Request('https://local' + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined }), env);
  return { status: r.status, data: await r.json().catch(() => null) };
}
const token = async (env) => (await api(env, 'POST', '/admin/login', { password: 'pw' })).data.token;
async function paid(env, stripeId, cents) {
  const raw = JSON.stringify({ id: 'evt_' + stripeId, type: 'invoice.paid', data: { object: { id: stripeId, amount_paid: cents } } });
  const t = Math.floor(Date.now() / 1000);
  const sig = await computeSignature(WH, `${t}.${raw}`);
  const r = await worker.fetch(new Request('https://local/stripe/webhook', { method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Stripe-Signature': `t=${t},v1=${sig}` }, body: raw }), env);
  return { status: r.status, data: await r.json() };
}
const balances = async (env, tok) => {
  const r = await api(env, 'GET', '/admin/customers/1/balances', null, tok);
  const by = {}; r.data.builds.forEach((b) => { by[b.submission_id] = b; }); return by;
};
const cents = (n) => Math.round(n * 100);

test('normalizeCustomLines: dollars and cents only, a job and a description required', () => {
  assert.deepEqual(normalizeCustomLines([{ sub: 7, label: ' Awning ', amount: 2300 }]).list, [{ sub: 7, label: 'Awning', cents: 230000 }]);
  assert.deepEqual(normalizeCustomLines(undefined).list, []);
  for (const bad of [
    [{ sub: 7, label: '', amount: 5 }], [{ sub: 7, label: 'x', amount: 0 }], [{ sub: 7, label: 'x', amount: -5 }],
    [{ sub: 7, label: 'x', amount: 1.005 }], [{ label: 'x', amount: 5 }], [{ sub: 7, label: 'x', amount: 'abc' }],
    [{ sub: 7, label: 'x'.repeat(121), amount: 5 }], [{ sub: 7, label: 'x', amount: 9e9 }],
    Array.from({ length: 7 }, () => ({ sub: 7, label: 'x', amount: 1 })), 'nope']) {
    assert.ok(normalizeCustomLines(bad).error, JSON.stringify(bad).slice(0, 60));
  }
});

test('a custom amount is a fixed figure: the cash discount never touches it', () => {
  const bd = quoteLines(big, []);
  const inv = buildCustomOnlyInvoice([{ sub: 7, bd, payments: [], name: '10x20' }], [{ sub: 7, label: 'Awning', cents: 230000 }]);
  assert.equal(inv.totalCents, 230000);
  assert.equal(addCashDiscount(inv, () => 0.03, 7), null, 'nothing on a custom-only bill earns a discount');
});

test('preview: custom-only bill, tax included as typed, nothing sent to Stripe', async () => {
  const { env } = setup(); const t = await token(env); const s = stubStripe();
  const r = await api(env, 'POST', '/admin/invoices', { submission_id: 7, kind: 'phase', parts: [], preview: true,
    custom: [{ sub: 7, label: '10x10 awning', amount: 2300 }] }, t);
  s.restore();
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.amount, 2300);
  assert.deepEqual(r.data.lines.map((l) => [l.label, l.amount]), [['10x10 awning', 2300]]);
  assert.equal(r.data.draft, false);
  assert.equal(s.calls.length, 0);
});

test("Stephanie: #38 preset + a custom amount for #7 = one bill, saved as a draft, never sent", async () => {
  const { db, env } = setup(); const t = await token(env);
  const before = await balances(env, t);
  const preset = before[38].phases[1].remainder.remaining;           // Phase 2 rest on #38
  assert.ok(preset > 0);
  const s = stubStripe();
  const r = await api(env, 'POST', '/admin/invoices', { submission_id: 38, builds: [38, 7], kind: 'phase', due_date: DUE,
    parts: [{ phase: 2, part: 'remainder', sub: 38 }], draft: true,
    custom: [{ sub: 7, label: '#7 Relocation, extra 10x10 concrete & 10x10 awning', amount: 5683.75 }] }, t);
  s.restore();
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.equal(r.data.status, 'draft');
  assert.ok(Math.abs(r.data.amount - (preset + 5683.75)) < 0.005);
  assert.ok(!s.calls.some((c) => /\/send$/.test(c.path)), 'a draft is never sent');
  const items = s.calls.filter((c) => c.path === '/v1/invoiceitems');
  assert.ok(items.some((c) => c.params.description.startsWith('#7 Relocation') && c.params.amount === '568375'));
  const row = db.prepare('SELECT * FROM invoices').get();
  assert.equal(row.status, 'draft');
  assert.deepEqual(JSON.parse(row.lines)[0].covers.filter((c) => c.custom).map((c) => [c.sub, c.cents]), [[7, 568375]]);
  /* A draft holds its parts, so the same preset cannot be billed twice. */
  const again = await api(env, 'POST', '/admin/invoices', { submission_id: 38, kind: 'phase', parts: [{ phase: 2, part: 'remainder' }], preview: true }, t);
  assert.equal(again.status, 409);
});

test('send the draft, then pay it: each job is credited exactly its own share', async () => {
  const { db, env } = setup(); const t = await token(env);
  const before = await balances(env, t);
  const preset = Math.round(before[38].phases[1].remainder.remaining * 100);
  const s = stubStripe();
  const made = await api(env, 'POST', '/admin/invoices', { submission_id: 38, builds: [38, 7], kind: 'phase', due_date: DUE, draft: true,
    parts: [{ phase: 2, part: 'remainder', sub: 38 }], custom: [{ sub: 7, label: 'Awning etc', amount: 5683.75 }] }, t);
  assert.equal(made.status, 200, JSON.stringify(made.data));
  const sent = await api(env, 'POST', `/admin/invoices/${made.data.id}/send`, null, t);
  s.restore();
  assert.equal(sent.status, 200, JSON.stringify(sent.data));
  assert.equal(db.prepare('SELECT status FROM invoices').get().status, 'open');

  const w = await paid(env, made.data.stripe_invoice_id, preset + 568375);
  assert.equal(w.status, 200, JSON.stringify(w.data));
  const pays = db.prepare("SELECT submission_id, amount, phase_alloc FROM payments WHERE method='stripe' ORDER BY submission_id").all();
  assert.equal(pays.length, 2);
  assert.deepEqual(pays.map((p) => [p.submission_id, cents(p.amount)]), [[7, 568375], [38, preset]]);
  assert.equal(pays[0].phase_alloc, null, 'a custom amount names no phase part');
  assert.ok(JSON.parse(pays[1].phase_alloc).parts.length === 1, 'the preset keeps its phase tag');
  const after = await balances(env, t);
  assert.equal(cents(after[7].balance_due), cents(before[7].balance_due) - 568375);
  assert.equal(cents(after[38].balance_due), cents(before[38].balance_due) - preset);
  /* and the webhook arriving twice books nothing more */
  await paid(env, made.data.stripe_invoice_id, preset + 568375);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM payments WHERE method='stripe'").get().n, 2);
});

test('non-draft custom bill sends as before (finalized and emailed)', async () => {
  const { db, env } = setup(); const t = await token(env); const s = stubStripe();
  const r = await api(env, 'POST', '/admin/invoices', { submission_id: 7, kind: 'phase', parts: [], custom: [{ sub: 7, label: 'Awning', amount: 100 }] }, t);
  s.restore();
  assert.equal(r.status, 200, JSON.stringify(r.data));
  assert.ok(s.calls.some((c) => /\/send$/.test(c.path)));
  assert.equal(db.prepare('SELECT status FROM invoices').get().status, 'open');
});

test('over the job balance: warned in the preview, refused unless confirmed', async () => {
  const { db, env } = setup(); const t = await token(env);
  const bal = (await balances(env, t))[38].balance_due;
  const body = { submission_id: 38, kind: 'phase', parts: [], custom: [{ sub: 38, label: 'Too much', amount: bal + 100 }] };
  let s = stubStripe();
  const prev = await api(env, 'POST', '/admin/invoices', { ...body, preview: true }, t);
  assert.equal(prev.status, 200);
  const w = prev.data.warnings.find((x) => x.code === 'over_balance');
  assert.ok(w && Math.abs(w.over_by - 100) < 0.005, JSON.stringify(prev.data.warnings));
  const no = await api(env, 'POST', '/admin/invoices', { ...body, draft: true }, t);
  s.restore();
  assert.equal(no.status, 409); assert.equal(no.data.code, 'over_balance');
  assert.equal(s.calls.length, 0);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM invoices').get().n, 0);
  s = stubStripe();
  const yes = await api(env, 'POST', '/admin/invoices', { ...body, draft: true, confirm_over: true }, t);
  s.restore();
  assert.equal(yes.status, 200, JSON.stringify(yes.data));
});

test('what other open bills already ask for counts against the balance', async () => {
  const { env } = setup(); const t = await token(env);
  const bal = (await balances(env, t))[7].balance_due;
  const s = stubStripe();
  const a = await api(env, 'POST', '/admin/invoices', { submission_id: 7, kind: 'phase', parts: [], draft: true, custom: [{ sub: 7, label: 'A', amount: bal - 10 }] }, t);
  assert.equal(a.status, 200, JSON.stringify(a.data));
  const b = await api(env, 'POST', '/admin/invoices', { submission_id: 7, kind: 'phase', parts: [], preview: true, custom: [{ sub: 7, label: 'B', amount: 50 }] }, t);
  s.restore();
  assert.ok(b.data.warnings.some((x) => x.code === 'over_balance'));
});

test("a custom amount for another customer's job, or a job not on the bill, is refused", async () => {
  const { env } = setup(); const t = await token(env); const s = stubStripe();
  const other = await api(env, 'POST', '/admin/invoices', { submission_id: 7, kind: 'phase', parts: [], preview: true, custom: [{ sub: 99, label: 'x', amount: 5 }] }, t);
  const bad = await api(env, 'POST', '/admin/invoices', { submission_id: 7, kind: 'phase', parts: [], preview: true, custom: [{ sub: 7, label: 'x', amount: -5 }] }, t);
  const deposit = await api(env, 'POST', '/admin/invoices', { submission_id: 7, kind: 'deposit', due_date: DUE, preview: true, custom: [{ sub: 7, label: 'x', amount: 5 }] }, t);
  s.restore();
  assert.equal(other.status, 400); assert.equal(other.data.code, 'other_customer');
  assert.equal(bad.status, 400); assert.equal(bad.data.code, 'bad_custom');
  assert.equal(deposit.status, 400);
});

test('voiding a draft deletes it in Stripe (a draft cannot be voided) and frees its parts', async () => {
  const { db, env } = setup(); const t = await token(env); const s = stubStripe();
  const made = await api(env, 'POST', '/admin/invoices', { submission_id: 38, kind: 'phase', parts: [{ phase: 2, part: 'remainder' }], draft: true }, t);
  const v = await api(env, 'POST', `/admin/invoices/${made.data.id}/void`, null, t);
  s.restore();
  assert.equal(v.status, 200);
  assert.ok(s.calls.some((c) => c.method === 'DELETE' && c.path === '/v1/invoices/' + made.data.stripe_invoice_id));
  assert.ok(!s.calls.some((c) => /\/void$/.test(c.path)));
  assert.equal(db.prepare('SELECT status FROM invoices').get().status, 'void');
});

test('presets alone behave exactly as before (no custom key, no change)', async () => {
  const { env } = setup(); const t = await token(env); const s = stubStripe();
  const r = await api(env, 'POST', '/admin/invoices', { submission_id: 38, kind: 'phase', parts: [{ phase: 2, part: 'remainder' }], preview: true }, t);
  s.restore();
  assert.equal(r.status, 200); assert.equal(r.data.custom, null); assert.equal(r.data.over_balance, null);
});
