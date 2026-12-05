/* WHO WORKED WITH THE CUSTOMER — the closer on a quote.
 *
 * The emailed quote is signed "<First>, ShedPro" by whoever the sender says
 * worked with the customer. Required before sending (admin quote page and the
 * partner lead page), stored on the quote, one editable list (closers.js).
 * Never calls a real mailer, Stripe, or live D1.
 *
 * Run: node --test worker/closers.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import worker from './index.js';
import { handlePartnerBilling } from './partnerbilling.js';
import { partnerQuoteEmail, partnerInvoiceNoticeEmail } from './quoteemail.js';
import { CLOSERS, OWNER_CLOSER, closersFor, findCloserFor, closerSignatory, publicClosers, ownSignatory, savedCloserSignatory, saveCloser } from './closers.js';
import { assemble } from './build-bundle.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA = fs.readFileSync(path.join(HERE, 'schema.sql'), 'utf8');

function makeD1(db) {
  const prepare = (sql) => {
    const stmt = db.prepare(sql);
    const sel = /^\s*(select|pragma)/i.test(sql);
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
  return { status, async json() { return JSON.parse(body); }, clone() { return json(data, status); } };
}
function makeDb() {
  const db = new DatabaseSync(':memory:');
  db.exec(SCHEMA);
  for (const c of ['shared_team TEXT', 'shared_at TEXT']) { try { db.exec('ALTER TABLE customers ADD COLUMN ' + c); } catch (e) {} }
  for (const c of ['adjustments TEXT', 'price_adjustment REAL', 'adjustment_note TEXT']) { try { db.exec('ALTER TABLE submissions ADD COLUMN ' + c); } catch (e) {} }
  const now = '2026-12-04T18:00:00.000Z';
  const details = JSON.stringify({ config: { style: 'barn', w: 12, l: 20 }, quotedPrice: 1000 });
  db.prepare('INSERT INTO customers (id,name,email,phone,created_at,updated_at,shared_team,shared_at) VALUES (?,?,?,?,?,?,?,?)')
    .run(7, 'Jordan Example', 'jordan@example.com', '4355550100', now, now, 'absolute_built', now);
  db.prepare('INSERT INTO customers (id,name,email,phone,created_at,updated_at,shared_team,shared_at) VALUES (?,?,?,?,?,?,?,?)')
    .run(8, 'Alex Other', 'alex@other.com', '4355550199', now, now, null, null);
  db.prepare('INSERT INTO customers (id,name,email,phone,created_at,updated_at,shared_team,shared_at) VALUES (?,?,?,?,?,?,?,?)')
    .run(9, 'Riley Other', 'riley@example.com', '4355550111', now, now, 'other_team', now);
  for (const [id, cust, st, at] of [[70, 9, 'new', '2026-12-02T10:00:00Z'], [58, 7, 'contacted', '2026-12-01T10:00:00Z'], [59, 7, 'new', '2026-12-03T10:00:00Z'], [99, 8, 'new', '2026-12-02T10:00:00Z']]) {
    db.prepare('INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (?,?,?,?,?,?,?)')
      .run(id, cust, 'x', 'x@example.com', details, st, at);
  }
  return db;
}

/* ---- the list ---- */
test('the closers are Kayden Carlos, Cameron Cornejo and Jonathon Flaks, in one list', () => {
  assert.deepEqual(CLOSERS.map((c) => c.name), ['Kayden Carlos', 'Cameron Cornejo', 'Jonathon Flaks']);
  assert.deepEqual(CLOSERS.map((c) => closerSignatory(c)), ['Kayden, ShedPro', 'Cameron, ShedPro', 'Jonathon, ShedPro']);
  assert.equal(closerSignatory(OWNER_CLOSER), 'Fernando, ShedPro');
  assert.equal(new Set(CLOSERS.map((c) => c.id)).size, CLOSERS.length, 'ids are unique');
  // no one is ever signed as Cristian Sandoval, and the names live only in closers.js
  assert.equal(/Cristian/.test(JSON.stringify(CLOSERS)), false);
  for (const f of ['quoteemail.js', 'partnerbilling.js', 'index.js', 'portals.js']) {
    assert.equal(/Cameron|Jonathon|Cornejo|Flaks/.test(fs.readFileSync(path.join(HERE, f), 'utf8')), false, f + ' has a closer name hard-coded');
  }
  for (const f of ['quote.html', 'portal-partner-lead.html']) {
    assert.equal(/Cameron|Jonathon|Cornejo|Flaks/.test(fs.readFileSync(path.join(HERE, '..', f), 'utf8')), false, f + ' has a closer name hard-coded');
  }
});

test('owner option is admin-only; partners see the closers their team may pick', () => {
  assert.deepEqual(closersFor({ kind: 'admin' }).map((c) => c.id), ['kayden', 'cameron', 'jonathon', 'fernando']);
  assert.deepEqual(closersFor({ kind: 'sales' }).map((c) => c.id), ['kayden', 'cameron', 'jonathon']);
  assert.deepEqual(closersFor({ kind: 'partner', team: 'absolute_built' }).map((c) => c.id), ['kayden', 'cameron', 'jonathon']);
  // the three closers belong to Absolute Built; any other team gets none of them
  assert.ok(CLOSERS.every((c) => JSON.stringify(c.teams) === '["absolute_built"]'));
  assert.deepEqual(closersFor({ kind: 'partner', team: 'other_team' }), []);
  assert.equal(findCloserFor({ kind: 'partner', team: 'other_team' }, 'kayden'), null);
  assert.equal(findCloserFor({ kind: 'partner', team: 'absolute_built' }, 'fernando'), null);
  assert.equal(findCloserFor({ kind: 'sales' }, 'fernando'), null);
  assert.equal(findCloserFor({ kind: 'admin' }, 'Fernando').name, 'Fernando (owner)');
  assert.equal(findCloserFor({ kind: 'admin' }, 'nobody'), null);
  assert.equal(findCloserFor({ kind: 'admin' }, ''), null);
  assert.ok(publicClosers({ kind: 'admin' }).every((c) => c.signatory === c.first + ', ShedPro'));
});

test('partnerQuoteEmail signs with the given signatory and falls back to Kayden', () => {
  const args = { customer: { name: 'Jordan Example', email: 'j@example.com' }, config: { w: 12, l: 20, style: 'barn' } };
  const d = partnerQuoteEmail({ ...args, signatory: 'Cameron, ShedPro' });
  assert.match(d.body, /Cameron, ShedPro$/);
  assert.equal(d.signatory, 'Cameron, ShedPro');
  assert.equal(d.from, 'info@shedpro-utah.com');
  assert.match(partnerQuoteEmail(args).body, /Kayden, ShedPro$/);
});

/* ---- admin endpoints ---- */
function adminEnv(db) { return { DB: makeD1(db), ADMIN_PASSWORD: 'pw', ADMIN_SESSION_SECRET: 'k' }; }
async function call(env, method, p, body, tok) {
  const r = await worker.fetch(new Request('https://local' + p, {
    method, headers: { 'Content-Type': 'application/json', ...(tok ? { Authorization: 'Bearer ' + tok } : {}) },
    body: body ? JSON.stringify(body) : undefined
  }), env);
  return { status: r.status, data: await r.json().catch(() => null) };
}

test('admin: the picker list, required pick, saved on the quote, then remembered', async () => {
  const db = makeDb(); const env = adminEnv(db);
  assert.equal((await call(env, 'GET', '/admin/submissions/58/closer')).status, 401);
  const tok = (await call(env, 'POST', '/admin/login', { password: 'pw' })).data.token;

  const first = await call(env, 'GET', '/admin/submissions/58/closer', null, tok);
  assert.equal(first.status, 200);
  assert.deepEqual(first.data.closers.map((c) => c.name), ['Kayden Carlos', 'Cameron Cornejo', 'Jonathon Flaks', 'Fernando (owner)']);
  assert.equal(first.data.selected, null);
  assert.equal(first.data.default, null);

  // nothing, or someone not on the list, is refused and writes nothing
  assert.equal((await call(env, 'POST', '/admin/submissions/58/closer', {}, tok)).status, 400);
  assert.equal((await call(env, 'POST', '/admin/submissions/58/closer', { closer: 'bob' }, tok)).data.code, 'closer_required');
  assert.equal(db.prepare('SELECT closer FROM submissions WHERE id=58').get().closer, null);
  assert.equal((await call(env, 'POST', '/admin/submissions/5000/closer', { closer: 'kayden' }, tok)).status, 404);

  const saved = await call(env, 'POST', '/admin/submissions/58/closer', { closer: 'cameron' }, tok);
  assert.equal(saved.status, 200);
  assert.equal(saved.data.signatory, 'Cameron, ShedPro');
  const row = db.prepare('SELECT closer, closer_name, closer_set_by, closer_set_at FROM submissions WHERE id=58').get();
  assert.equal(row.closer, 'cameron');
  assert.equal(row.closer_name, 'Cameron Cornejo');
  assert.equal(row.closer_set_by, 'admin');
  assert.ok(row.closer_set_at);

  // same quote: its own pick wins. Same customer's other quote: defaults to that customer's last pick.
  assert.equal((await call(env, 'GET', '/admin/submissions/58/closer', null, tok)).data.selected, 'cameron');
  const other = (await call(env, 'GET', '/admin/submissions/59/closer', null, tok)).data;
  assert.equal(other.selected, null);
  assert.equal(other.default, 'cameron');
  // a different customer falls back to what the admin login used last
  assert.equal((await call(env, 'GET', '/admin/submissions/99/closer', null, tok)).data.default, 'cameron');

  // owner can sign as himself; it shows up on the order record the customer page reads
  assert.equal((await call(env, 'POST', '/admin/submissions/59/closer', { closer: 'fernando' }, tok)).data.signatory, 'Fernando, ShedPro');
  const cust = await call(env, 'GET', '/admin/customers/7', null, tok);
  const byId = Object.fromEntries((cust.data.submissions || []).map((s) => [s.id, s]));
  assert.equal(byId[58].closer_name, 'Cameron Cornejo');
  assert.equal(byId[59].closer, 'fernando');
});

test('the migration adds the same four columns the worker adds lazily', () => {
  const sql = fs.readFileSync(path.join(HERE, 'migrations', '0011_submission_closer.sql'), 'utf8');
  const db = new DatabaseSync(':memory:');
  db.exec(SCHEMA);
  db.exec(sql);
  const cols = db.prepare('PRAGMA table_info(submissions)').all().map((c) => c.name);
  for (const c of ['closer', 'closer_name', 'closer_set_at', 'closer_set_by']) assert.ok(cols.includes(c), c);
  // existing rows are untouched (NULL = nobody chosen)
  db.prepare("INSERT INTO customers (id,name,created_at,updated_at) VALUES (1,'a','x','x')").run();
  db.prepare("INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (1,1,'a','a@b.c','{}','new','x')").run();
  assert.equal(db.prepare('SELECT closer FROM submissions WHERE id=1').get().closer, null);
});

/* The closer columns are added the first time anything uses them, so "nothing
   was written" is: no column yet, or NULL in it. */
function closerOn(db, id) {
  const has = db.prepare('PRAGMA table_info(submissions)').all().some((c) => c.name === 'closer');
  return has ? db.prepare('SELECT closer FROM submissions WHERE id=?').get(id).closer : null;
}

/* ---- partner portal ---- */
function partnerEnv(db, extra = {}) { return { DB: makeD1(db), ADMIN_SESSION_SECRET: 'secret', ...extra }; }
async function bill(env, method, p, { body, team = 'absolute_built', name = 'Kayden' } = {}) {
  const req = new Request('https://api.test' + p, { method, headers: { 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const res = await handlePartnerBilling(req, env, 'https://x', p, method, {
    team, sess: { uid: 3, name, role: 'partner' }, json,
    deps: { customerBalances: async () => json({ builds: [] }), listInvoices: async () => json({ invoices: [] }) }
  });
  return { status: res.status, data: await res.json() };
}

test('partner: quote preview and send are refused until a closer from the list is picked', async () => {
  const db = makeDb();
  const sent = [];
  const env = partnerEnv(db, { sendShedProEmail: async (m) => { sent.push(m); return { ok: true }; } });
  for (const closer of [undefined, '', 'fernando', 'bob']) {
    const body = { submission_id: 58, ...(closer === undefined ? {} : { closer }) };
    const pv = await bill(env, 'POST', '/portal/partner/leads/7/quote/preview', { body });
    assert.equal(pv.status, 400, 'preview ' + closer);
    assert.equal(pv.data.code, 'closer_required');
    assert.deepEqual(pv.data.closers.map((c) => c.id), ['kayden', 'cameron', 'jonathon']);
    const sd = await bill(env, 'POST', '/portal/partner/leads/7/quote/send', { body: { ...body, confirm: true } });
    assert.equal(sd.status, 400, 'send ' + closer);
  }
  assert.equal(sent.length, 0, 'nothing was emailed');
  assert.equal(db.prepare('SELECT status FROM submissions WHERE id=58').get().status, 'contacted');
  assert.equal(closerOn(db, 58), null);
});

test('partner: each closer signs the email, from info@, copied to info@, and is stored on the quote', async () => {
  const db = makeDb();
  const sent = [];
  const env = partnerEnv(db, { sendShedProEmail: async (m) => { sent.push(m); return { ok: true }; } });
  const cases = [['kayden', 'Kayden Carlos'], ['cameron', 'Cameron Cornejo'], ['jonathon', 'Jonathon Flaks']];
  for (const [id, name] of cases) {
    const first = id[0].toUpperCase() + id.slice(1);
    const pv = await bill(env, 'POST', '/portal/partner/leads/7/quote/preview', { body: { submission_id: 58, closer: id } });
    assert.equal(pv.status, 200);
    assert.equal(pv.data.signatory, first + ', ShedPro');
    assert.match(pv.data.email.body, new RegExp(first + ', ShedPro$'));
    const sd = await bill(env, 'POST', '/portal/partner/leads/7/quote/send', { body: { submission_id: 58, closer: id, confirm: true } });
    assert.equal(sd.status, 200);
    assert.equal(sd.data.closer, id);
    const m = sent[sent.length - 1];
    assert.equal(m.from, 'info@shedpro-utah.com');
    assert.equal(m.bcc, 'info@shedpro-utah.com');
    assert.equal(m.signatory, first + ', ShedPro');
    assert.doesNotMatch(m.body, /Cristian/);
    const row = db.prepare('SELECT closer, closer_name, closer_set_by FROM submissions WHERE id=58').get();
    assert.equal(row.closer, id);
    assert.equal(row.closer_name, name);
    assert.equal(row.closer_set_by, 'team:absolute_built');
    const log = db.prepare('SELECT signatory, meta FROM partner_sends ORDER BY id DESC LIMIT 1').get();
    assert.equal(log.signatory, first + ', ShedPro');
    assert.equal(JSON.parse(log.meta).closer, id);
  }
  assert.equal(sent.length, 3);
});

test('partner: a failed send does not record a closer; billing shows the list, the saved closer and the default', async () => {
  const db = makeDb();
  const env = partnerEnv(db);
  const fail = await bill(env, 'POST', '/portal/partner/leads/7/quote/send', { body: { submission_id: 58, closer: 'cameron', confirm: true } });
  assert.equal(fail.status, 503);
  assert.equal(closerOn(db, 58), null);

  const ok = partnerEnv(db, { sendShedProEmail: async () => ({ ok: true }) });
  await bill(ok, 'POST', '/portal/partner/leads/7/quote/send', { body: { submission_id: 58, closer: 'jonathon', confirm: true } });
  const b = await bill(ok, 'GET', '/portal/partner/leads/7/billing');
  assert.deepEqual(b.data.closers.map((c) => c.name), ['Kayden Carlos', 'Cameron Cornejo', 'Jonathon Flaks']);
  assert.equal(b.data.closer_default, 'jonathon');
  const q58 = b.data.quotes.find((q) => q.submission_id === 58);
  assert.equal(q58.closer, 'jonathon');
  assert.equal(q58.closer_name, 'Jonathon Flaks');
  assert.equal(b.data.quotes.find((q) => q.submission_id === 59).closer, null);
});

test('partner: an unshared lead is still 403 and sends nothing', async () => {
  const db = makeDb();
  const env = partnerEnv(db, { sendShedProEmail: async () => { throw new Error('must not send'); } });
  const r = await bill(env, 'POST', '/portal/partner/leads/8/quote/send', { body: { submission_id: 99, closer: 'kayden', confirm: true } });
  assert.equal(r.status, 403);
});

/* ---- wiring ---- */
test('the sales role may use the closer routes; the worker bundle includes closers.js and still parses', () => {
  const portals = fs.readFileSync(path.join(HERE, 'portals.js'), 'utf8');
  assert.match(portals, /submissions\/\$\{N\}\/closer\$/);
  // bundle.test.mjs checks the bundle parses and has no collisions; this checks closers.js is in it.
  const bundle = assemble();
  assert.match(bundle, /function closersFor/);
  assert.match(bundle, /function handleGetCloser/);
  assert.doesNotMatch(bundle, /from ["']\.\/closers\.js["']/);
});

test('partner: a team with no closers gets no picker and no requirement; signed with the rep\'s own name, nothing stored', async () => {
  const db = makeDb();
  const sent = [];
  const env = partnerEnv(db, { sendShedProEmail: async (m) => { sent.push(m); return { ok: true }; } });
  const b = await bill(env, 'GET', '/portal/partner/leads/9/billing', { team: 'other_team', name: 'Sam Rivera' });
  assert.equal(b.status, 200);
  assert.deepEqual(b.data.closers, []);
  const pv = await bill(env, 'POST', '/portal/partner/leads/9/quote/preview', { body: { submission_id: 70 }, team: 'other_team', name: 'Sam Rivera' });
  assert.equal(pv.status, 200);
  assert.equal(pv.data.signatory, 'Sam, ShedPro');
  assert.equal(pv.data.closer, null);
  // picking someone from another team's list does not let them sign
  const sneaky = await bill(env, 'POST', '/portal/partner/leads/9/quote/preview', { body: { submission_id: 70, closer: 'kayden' }, team: 'other_team', name: 'Sam Rivera' });
  assert.equal(sneaky.data.signatory, 'Sam, ShedPro');
  const sd = await bill(env, 'POST', '/portal/partner/leads/9/quote/send', { body: { submission_id: 70, confirm: true }, team: 'other_team', name: 'Sam Rivera' });
  assert.equal(sd.status, 200);
  assert.equal(sent[0].signatory, 'Sam, ShedPro');
  assert.doesNotMatch(sent[0].body, /Kayden|Cameron|Jonathon/);
  assert.equal(closerOn(db, 70), null);
  assert.equal(ownSignatory(''), 'ShedPro');
  assert.equal(ownSignatory('sam'), 'Sam, ShedPro');
});

test('partner invoice notices are signed by the closer saved on the quote, else Kayden', async () => {
  const db = makeDb();
  const env = partnerEnv(db);
  const cust = { name: 'Jordan Example', email: 'j@example.com' };
  assert.equal(await savedCloserSignatory(env, 58, 'Kayden, ShedPro'), 'Kayden, ShedPro');
  assert.match(partnerInvoiceNoticeEmail({ customer: cust, kind: 'deposit', amount: 100, signatory: await savedCloserSignatory(env, 58, 'Kayden, ShedPro') }).body, /Kayden, ShedPro$/);
  await saveCloser(env, { kind: 'admin' }, 58, 'cameron');
  const sig = await savedCloserSignatory(env, 58, 'Kayden, ShedPro');
  assert.equal(sig, 'Cameron, ShedPro');
  const n = partnerInvoiceNoticeEmail({ customer: cust, kind: 'deposit', amount: 100, signatory: sig });
  assert.match(n.body, /Cameron, ShedPro$/);
  assert.equal(n.signatory, 'Cameron, ShedPro');
  assert.match(partnerInvoiceNoticeEmail({ customer: cust, kind: 'balance' }).body, /Kayden, ShedPro$/);

  // and the partner invoice preview/send report that same signer
  const deps = { createInvoice: async (req) => { const b = await req.json(); return b.preview ? json({ ok: true, invoice: { amount: 100, lines: [] } }) : json({ ok: true, id: 5, amount: 100, sent_to: 'j@example.com' }); } };
  const call2 = async (p, body) => {
    const req = new Request('https://api.test' + p, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const res = await handlePartnerBilling(req, env, 'https://x', p, 'POST', { team: 'absolute_built', sess: { uid: 3, name: 'Kayden', role: 'partner' }, json, deps });
    return { status: res.status, data: await res.json() };
  };
  const pv = await call2('/portal/partner/leads/7/invoices/preview', { submission_id: 58, kind: 'deposit', due_date: '2027-01-15' });
  assert.equal(pv.data.signatory, 'Cameron, ShedPro');
  const sd = await call2('/portal/partner/leads/7/invoices', { submission_id: 58, kind: 'deposit', confirm: true, due_date: '2027-01-15' });
  assert.equal(sd.data.signatory, 'Cameron, ShedPro');
  assert.equal(db.prepare("SELECT signatory FROM partner_sends WHERE kind LIKE 'invoice:%'").get().signatory, 'Cameron, ShedPro');
  const pv59 = await call2('/portal/partner/leads/7/invoices/preview', { submission_id: 59, kind: 'deposit', due_date: '2027-01-15' });
  assert.equal(pv59.data.signatory, 'Kayden, ShedPro', 'no closer saved on #59');
});

test('neither quote email has a contact or call line', () => {
  const d = partnerQuoteEmail({ customer: { name: 'A B', email: 'a@b.c' }, config: { w: 10, l: 12 }, signatory: 'Kayden, ShedPro' });
  assert.doesNotMatch(d.body, /435-277-0764|any questions|just reply|give us a call/i);
  const html = fs.readFileSync(path.join(HERE, '..', 'quote.html'), 'utf8');
  assert.doesNotMatch(html, /Any questions, just reply/);
});
