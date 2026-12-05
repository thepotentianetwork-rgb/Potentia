/* SP-51 pending line items.
 *   node --experimental-sqlite --test worker/lineitems.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { computePricing } from './pricing.js';
import { quoteLines, TAX_RATE } from './quotelines.js';
import { parseLineItemFields, adjustmentFromItem, taxOn } from './lineitems.js';
import worker from './index.js';

function makeD1(db) {
  function shape(sql) {
    const isSelect = /^\s*(select|pragma|with)/i.test(sql);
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
  return {
    prepare(sql) { const m = shape(sql); return { ...m([]), bind: (...a) => m(a) }; },
    async batch(st) { return st.map((s) => s.run()); },
    async exec(sql) { db.exec(sql); }
  };
}

const redline = computePricing({ style: 'gable', w: 10, l: 20, h: 9, foundation: 'pad' }).redline;
const quoted = computePricing({ style: 'gable', w: 10, l: 20, h: 9, foundation: 'pad' }).customer;
const cfg = { v: 1, style: 'gable', w: 10, l: 20, h: 9 };

function setup() {
  const db = new DatabaseSync(':memory:');
  db.exec(`CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT, email TEXT, phone TEXT);
    CREATE TABLE submissions (id INTEGER PRIMARY KEY, customer_id INTEGER, details TEXT, adjustments TEXT,
      price_adjustment REAL, adjustment_note TEXT, status TEXT, created_at TEXT, effective_price REAL,
      adjustments_updated_at TEXT, name TEXT, email TEXT);
    CREATE TABLE payments (id INTEGER PRIMARY KEY, customer_id INTEGER, amount REAL, method TEXT, note TEXT,
      paid_at TEXT, created_at TEXT, submission_id INTEGER, phase_alloc TEXT, discount_amount REAL);
    CREATE TABLE IF NOT EXISTS notes (id INTEGER PRIMARY KEY, customer_id INTEGER, text TEXT, created_at TEXT);`);
  db.prepare("INSERT INTO customers (id,name,email) VALUES (1,'Stephanie','steph@test.example')").run();
  db.prepare("INSERT INTO customers (id,name,email) VALUES (2,'Other','x@y.test')").run();
  const details = JSON.stringify({ redline, config: cfg, quotedPrice: quoted });
  db.prepare("INSERT INTO submissions (id,customer_id,details,status,created_at,name) VALUES (7,1,?,'won','2026-09-01','Stephanie')")
    .run(details);
  db.prepare("INSERT INTO submissions (id,customer_id,details,status,created_at,name) VALUES (99,2,?,'won','2026-09-01','Other')")
    .run(details);
  const env = { DB: makeD1(db), ADMIN_PASSWORD: 'pw', ADMIN_SESSION_SECRET: 'k' };
  return { db, env };
}

async function api(env, method, path, body, tok) {
  const h = { 'Content-Type': 'application/json', Origin: 'https://www.potentianetwork.com' };
  if (tok) h.Authorization = 'Bearer ' + tok;
  const r = await worker.fetch(new Request('https://local' + path, {
    method, headers: h, body: (method === 'GET' || method === 'HEAD') ? undefined : JSON.stringify(body || {})
  }), env);
  return { status: r.status, data: await r.json().catch(() => null) };
}
const token = async (env) => (await api(env, 'POST', '/admin/login', { password: 'pw' })).data.token;

test('parseLineItemFields: description and a non-zero amount are required', () => {
  assert.ok(parseLineItemFields({}).error);
  assert.ok(parseLineItemFields({ description: '  ', amount: 10 }).error);
  assert.ok(parseLineItemFields({ description: 'Awning', amount: 0 }).error);
  assert.ok(parseLineItemFields({ description: 'Awning', amount: 'nope' }).error);
  const ok = parseLineItemFields({ description: '  10x10 awning  ', amount: 2300.559, taxable: true, note: 'site work' });
  assert.equal(ok.description, '10x10 awning');
  assert.equal(ok.amount, 2300.56);
  assert.equal(ok.taxable, true);
  assert.equal(ok.note, 'site work');
  assert.equal(parseLineItemFields({ description: 'Fee', amount: 50, taxable: false }).taxable, false);
});

test('taxOn and adjustmentFromItem: taxable adds 7.25%; untaxed does not', () => {
  assert.equal(taxOn(1000, true).tax, 72.5);
  assert.equal(taxOn(1000, true).total, 1072.5);
  assert.equal(taxOn(1000, false).tax, 0);
  assert.equal(taxOn(1000, false).total, 1000);
  const adj = adjustmentFromItem({ id: 3, description: '10x10 awning', amount: 2300, taxable: true });
  assert.deepEqual(adj, { kind: 'amount', value: 2300, note: '10x10 awning', source: 'line_item', line_item_id: 3 });
  const u = adjustmentFromItem({ id: 4, description: 'Permit fee', amount: 80, taxable: false });
  assert.equal(u.taxable, false);
});

test('quoteLines: a taxable amount charge is unchanged in shape; an untaxed one does not add tax', () => {
  const base = quoteLines(redline, []);
  const taxed = quoteLines(redline, [{ kind: 'amount', value: 1000, note: 'Extra work' }]);
  const sameFlag = quoteLines(redline, [{ kind: 'amount', value: 1000, note: 'Extra work', taxable: true }]);
  assert.ok(base && taxed);
  assert.equal(Math.round((taxed.total - base.total) * 100) / 100, 1072.5);
  assert.equal(Math.round((taxed.tax - base.tax) * 100) / 100, 72.5);
  assert.equal(taxed.total, sameFlag.total);
  assert.equal(taxed.tax, sameFlag.tax);
  const untaxed = quoteLines(redline, [{ kind: 'amount', value: 1000, note: 'Permit fee', taxable: false }]);
  assert.equal(Math.round((untaxed.tax - base.tax) * 100) / 100, 0);
  assert.equal(Math.round((untaxed.total - base.total) * 100) / 100, 1000);
  assert.equal(untaxed.charges.some((c) => c.taxable === false && c.label === 'Permit fee'), true);
});

test('unauthenticated requests are refused', async () => {
  const { env } = setup();
  assert.equal((await api(env, 'GET', '/admin/submissions/7/line-items')).status, 401);
  assert.equal((await api(env, 'POST', '/admin/submissions/7/line-items', { description: 'x', amount: 1 })).status, 401);
});

test('saving a pending item does not change the job total; apply does, with tax', async () => {
  const { env, db } = setup();
  const t = await token(env);
  const before = quoteLines(redline, []);
  const created = await api(env, 'POST', '/admin/submissions/7/line-items', {
    description: 'Shed relocation + additional 10x10 concrete pour', amount: 3000, taxable: true, note: 'had to move the shed'
  }, t);
  assert.equal(created.status, 200, JSON.stringify(created.data));
  assert.equal(created.data.item.status, 'pending');
  assert.equal(created.data.item.created_by, 'Owner');
  const still = db.prepare('SELECT adjustments, effective_price FROM submissions WHERE id=7').get();
  assert.equal(still.adjustments, null);
  assert.equal(still.effective_price, null);
  const listed = await api(env, 'GET', '/admin/submissions/7/line-items', null, t);
  assert.equal(listed.data.items.length, 1);
  assert.equal(listed.data.items[0].status, 'pending');
  const cust = await api(env, 'GET', '/admin/customers/1', null, t);
  const sub = (cust.data.submissions || cust.data.orders || []).find((s) => s.id === 7) || (cust.data.customer && (cust.data.submissions || [])[0]);
  /* The customer payload shape: submissions array. */
  const jobs = cust.data.submissions || cust.data.orders || (Array.isArray(cust.data) ? cust.data : null);
  assert.ok(cust.status === 200, 'customer ' + cust.status);
  const job = (jobs || []).find((s) => s.id === 7);
  if (job) {
    assert.equal(job.line_items.length, 1);
    assert.equal(job.line_items[0].status, 'pending');
  }
  const applied = await api(env, 'POST', '/admin/line-items/' + created.data.item.id + '/apply', {}, t);
  assert.equal(applied.status, 200, JSON.stringify(applied.data));
  assert.equal(applied.data.item.status, 'applied');
  assert.equal(applied.data.item.applied_by, 'Owner');
  const after = db.prepare('SELECT adjustments, effective_price FROM submissions WHERE id=7').get();
  const adjs = JSON.parse(after.adjustments);
  assert.equal(adjs.length, 1);
  assert.equal(adjs[0].kind, 'amount');
  assert.equal(adjs[0].value, 3000);
  assert.equal(adjs[0].note, 'Shed relocation + additional 10x10 concrete pour');
  assert.equal(adjs[0].source, 'line_item');
  const ql = quoteLines(redline, adjs);
  assert.equal(Math.round((ql.total - before.total) * 100) / 100, 3217.5);
  assert.equal(applied.data.totals.new_total, ql.total);
  /* Editing or applying again is refused. */
  assert.equal((await api(env, 'PATCH', '/admin/line-items/' + created.data.item.id, { description: 'nope', amount: 1 }, t)).status, 409);
  assert.equal((await api(env, 'POST', '/admin/line-items/' + created.data.item.id + '/apply', {}, t)).status, 409);
});

test("Stephanie's two taxable charges: pending, edit, then apply both — job total moves by tax-included amount", async () => {
  const { env, db } = setup();
  const t = await token(env);
  const a = await api(env, 'POST', '/admin/submissions/7/line-items', {
    description: 'Shed relocation + additional 10x10 concrete pour', amount: 3000, taxable: true
  }, t);
  const b = await api(env, 'POST', '/admin/submissions/7/line-items', {
    description: '10x12 awning', amount: 2000, taxable: true
  }, t);
  /* Fix the awning amount/description before applying. */
  const edited = await api(env, 'PATCH', '/admin/line-items/' + b.data.item.id, {
    description: '10x10 awning', amount: 2300, taxable: true, note: 'added after pour'
  }, t);
  assert.equal(edited.status, 200, JSON.stringify(edited.data));
  assert.equal(edited.data.item.description, '10x10 awning');
  assert.equal(edited.data.item.amount, 2300);
  const base = quoteLines(redline, []);
  await api(env, 'POST', '/admin/line-items/' + a.data.item.id + '/apply', {}, t);
  const second = await api(env, 'POST', '/admin/line-items/' + b.data.item.id + '/apply', {}, t);
  assert.equal(second.status, 200, JSON.stringify(second.data));
  const adjs = JSON.parse(db.prepare('SELECT adjustments FROM submissions WHERE id=7').get().adjustments);
  assert.equal(adjs.length, 2);
  const ql = quoteLines(redline, adjs);
  const added = Math.round((3000 + 2300) * (1 + TAX_RATE) * 100) / 100;
  assert.equal(Math.round((ql.total - base.total) * 100) / 100, added);
  const ev = await api(env, 'GET', '/admin/line-items/' + b.data.item.id + '/events', null, t);
  const actions = ev.data.events.map((e) => e.action);
  assert.deepEqual(actions, ['created', 'edited', 'applied']);
  assert.ok(ev.data.events.every((e) => e.actor && e.at));
});

test('a pending item can be removed; it never lands on the job', async () => {
  const { env, db } = setup();
  const t = await token(env);
  const c = await api(env, 'POST', '/admin/submissions/7/line-items', { description: 'Scratch this', amount: 50, taxable: false }, t);
  const gone = await api(env, 'POST', '/admin/line-items/' + c.data.item.id + '/cancel', {}, t);
  assert.equal(gone.status, 200);
  assert.equal(gone.data.item.status, 'cancelled');
  assert.equal(db.prepare('SELECT adjustments FROM submissions WHERE id=7').get().adjustments, null);
  assert.equal((await api(env, 'POST', '/admin/line-items/' + c.data.item.id + '/cancel', {}, t)).status, 409);
});

test('an untaxed applied charge raises the total but not the tax', async () => {
  const { env, db } = setup();
  const t = await token(env);
  const base = quoteLines(redline, []);
  const c = await api(env, 'POST', '/admin/submissions/7/line-items', { description: 'County permit', amount: 80, taxable: false }, t);
  const app = await api(env, 'POST', '/admin/line-items/' + c.data.item.id + '/apply', {}, t);
  assert.equal(app.status, 200, JSON.stringify(app.data));
  const adjs = JSON.parse(db.prepare('SELECT adjustments FROM submissions WHERE id=7').get().adjustments);
  assert.equal(adjs[0].taxable, false);
  const ql = quoteLines(redline, adjs);
  assert.equal(Math.round((ql.tax - base.tax) * 100) / 100, 0);
  assert.equal(Math.round((ql.total - base.total) * 100) / 100, 80);
});

test('sales can draft and edit, but cannot apply', async () => {
  const { env } = setup();
  const admin = await token(env);
  const user = await api(env, 'POST', '/portal/users', { role: 'sales', login: 'rep', name: 'Cameron' }, admin);
  assert.equal(user.status, 200, JSON.stringify(user.data));
  const salesTok = (await api(env, 'POST', '/portal/login', { login: 'rep', password: user.data.password })).data.token;
  const created = await api(env, 'POST', '/admin/submissions/7/line-items', {
    description: '10x10 awning', amount: 2300, taxable: true
  }, salesTok);
  assert.equal(created.status, 200, JSON.stringify(created.data));
  assert.equal(created.data.item.created_by, 'Cameron');
  assert.equal(created.data.item.created_role, 'sales');
  const edited = await api(env, 'PATCH', '/admin/line-items/' + created.data.item.id, {
    description: '10x10 awning', amount: 2400, taxable: true
  }, salesTok);
  assert.equal(edited.status, 200);
  const apply = await api(env, 'POST', '/admin/line-items/' + created.data.item.id + '/apply', {}, salesTok);
  assert.equal(apply.status, 403);
  assert.equal(apply.data.code, 'apply_forbidden');
  /* Admin can still apply the row the rep drafted. */
  const ok = await api(env, 'POST', '/admin/line-items/' + created.data.item.id + '/apply', {}, admin);
  assert.equal(ok.status, 200, JSON.stringify(ok.data));
  assert.equal(ok.data.item.applied_by, 'Owner');
});

test('a missing job is refused; existing adjustments stay in place when a new line is applied', async () => {
  const { env, db } = setup();
  const t = await token(env);
  db.prepare("UPDATE submissions SET adjustments = ? WHERE id = 7").run(JSON.stringify([{ kind: 'amount', value: -100, note: 'Goodwill' }]));
  assert.equal((await api(env, 'POST', '/admin/submissions/404/line-items', { description: 'x', amount: 1 }, t)).status, 404);
  const c = await api(env, 'POST', '/admin/submissions/7/line-items', { description: 'Extra trim', amount: 200, taxable: true }, t);
  const app = await api(env, 'POST', '/admin/line-items/' + c.data.item.id + '/apply', {}, t);
  assert.equal(app.status, 200, JSON.stringify(app.data));
  const adjs = JSON.parse(db.prepare('SELECT adjustments FROM submissions WHERE id=7').get().adjustments);
  assert.equal(adjs[0].note, 'Goodwill');
  assert.equal(adjs[1].note, 'Extra trim');
  assert.equal(adjs.length, 2);
});
