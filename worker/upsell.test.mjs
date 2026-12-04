/* SP-44 upsell / add-on quotes, end to end through the real worker.
 *
 * Run: node --test worker/upsell.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from './index.js';
import { quoteLines, TAX_RATE, DEPOSIT_RATE } from './quotelines.js';
import { addonConfigViolations, deltaRedline, commissionStatus } from './upsell.js';
import { ensureAutoLocalJobDiscount } from './partnerincentives.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const FIX = JSON.parse(fs.readFileSync(path.join(here, 'fixtures', 'q71-like.json'), 'utf8'));
const ORIG_DETAILS = JSON.parse(FIX.details);
const ORIG = ORIG_DETAILS.config;
const ORIGIN = 'https://shedpro-utah.com';

function makeD1(db) {
  function shape(sql) {
    const st = db.prepare(sql);
    const sel = /^\s*(select|pragma)/i.test(sql);
    return a => ({
      first() { return sel ? (st.get(...a) ?? null) : (st.run(...a), null); },
      all() { return { results: st.all(...a) }; },
      run() {
        if (sel) return { results: st.all(...a) };
        const r = st.run(...a);
        return { meta: { last_row_id: Number(r.lastInsertRowid), changes: Number(r.changes) } };
      }
    });
  }
  return { prepare(sql) { const m = shape(sql); return { ...m([]), bind: (...a) => m(a) }; }, async batch(st) { return st.map(x => x.run()); } };
}
function setup(status = 'won', withParentCol = true) {
  const db = new DatabaseSync(':memory:');
  db.exec(fs.readFileSync(path.join(here, 'schema.sql'), 'utf8'));
  if (withParentCol) db.exec(fs.readFileSync(path.join(here, 'migrations', '0005_addon_quotes.sql'), 'utf8'));
  db.prepare(`INSERT INTO customers (id, name, email, created_at, updated_at) VALUES (1, 'Test Customer', 'test@example.com', '2026-01-01', '2026-01-01')`).run();
  db.prepare(`INSERT INTO submissions (id, customer_id, name, email, details, status, created_at) VALUES (1, 1, 'Test Customer', 'test@example.com', ?, ?, '2026-01-01')`)
    .run(FIX.details, status);
  const env = { DB: makeD1(db), CRM_DB: makeD1(new DatabaseSync(':memory:')), ADMIN_PASSWORD: 'pw', CRM_PASSWORD: 'c', ADMIN_SESSION_SECRET: 'k' };
  return { db, env };
}
async function login(env) {
  const r = await worker.fetch(new Request('https://x/admin/login', { method: 'POST', headers: { Origin: ORIGIN, 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'pw' }) }), env);
  return (await r.json()).token;
}
async function post(env, tok, p, body) {
  const r = await worker.fetch(new Request('https://x' + p, { method: 'POST', headers: { Origin: ORIGIN, Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), env);
  return { status: r.status, j: await r.json() };
}
const ADDED = Object.assign({}, ORIG, { intFinish: 'painted', floor: 'best', elec: 'essential' });

test('lock: size, style and colours are locked; add-ons are free', () => {
  assert.deepEqual(addonConfigViolations(ORIG, ADDED), []);
  assert.ok(addonConfigViolations(ORIG, Object.assign({}, ORIG, { w: 14 })).includes('w is locked'));
  assert.ok(addonConfigViolations(ORIG, Object.assign({}, ORIG, { siding: 'lap' })).includes('siding is locked'));
  assert.ok(addonConfigViolations(ORIG, Object.assign({}, ORIG, { elec: 'none' })).includes('elec removed'));
  assert.ok(addonConfigViolations(ORIG, Object.assign({}, ORIG, { windows: [] })).length || !(ORIG.windows || []).length);
  const more = Object.assign({}, ORIG, { windows: (ORIG.windows || []).concat([{ wall: 'front', x: 1, type: 'single' }]) });
  assert.deepEqual(addonConfigViolations(ORIG, more), [], 'appending a window is an add-on');
});

test('dry run prices only the added items, at today\'s prices', async () => {
  const { env } = setup();
  const tok = await login(env);
  const r = await post(env, tok, '/admin/submissions/1/addon', { config: ADDED, dry_run: true });
  assert.equal(r.status, 200, JSON.stringify(r.j));
  const names = r.j.addon.lines.map((l) => l.name).join(' | ');
  assert.match(names, /Interior|Drywall|Paint/i);
  assert.match(names, /Floor/i);
  assert.match(names, /Electrical/i);
  assert.ok(r.j.addon.total > 0);
  assert.equal(r.j.commission.rate, 0.05);
  assert.equal(r.j.commission.amount, Math.round(r.j.addon.total * 0.05 * 100) / 100);
});

test('saving creates a NEW linked quote; the original is untouched', async () => {
  const { env, db } = setup();
  const before = db.prepare('SELECT * FROM submissions WHERE id = 1').get();
  const tok = await login(env);
  const r = await post(env, tok, '/admin/submissions/1/addon', { config: ADDED, created_by: 'Fernando' });
  assert.equal(r.status, 200, JSON.stringify(r.j));
  const after = db.prepare('SELECT * FROM submissions WHERE id = 1').get();
  assert.deepEqual(after, before, 'original row byte-for-byte the same');
  const row = db.prepare('SELECT * FROM submissions WHERE id = ?').get(r.j.id);
  assert.equal(row.status, 'new');
  assert.equal(row.customer_id, 1);
  assert.equal(row.parent_submission_id, 1);
  const d = JSON.parse(row.details);
  assert.equal(d.upsellAddon, true);
  assert.equal(d.addon.parentId, 1);
  assert.equal(d.addon.createdBy.name, 'Fernando');
  assert.equal(d.addon.commission.amount, Math.round(d.quotedPrice * 0.05 * 100) / 100);
  /* The quote document: only the add-ons, each phase with a 50% deposit,
     adding up to the add-on price plus tax. */
  const q = quoteLines(d.redline, []);
  assert.ok(q && q.rows.length >= 1);
  assert.ok(!q.rows.some((x) => /Concrete|Phase \d+ — Shed \(/.test(x.label)), 'no shed or pad phase: ' + q.rows.map((x) => x.label));
  const sub = q.rows.reduce((t, x) => t + x.amt, 0);
  assert.ok(Math.abs(q.total - d.quotedPrice * (1 + TAX_RATE)) < 1.5, q.total + ' vs ' + d.quotedPrice);
  q.rows.forEach((x) => assert.equal(x.depositRate, DEPOSIT_RATE));
  assert.ok(sub > 0);
  const note = db.prepare("SELECT text FROM notes WHERE customer_id = 1 ORDER BY id DESC").get();
  assert.match(note.text, /Add-on quote #\d+ created for order #1 by Fernando/);
});

test('works before the 0005 migration too (link kept in details)', async () => {
  const { env, db } = setup('won', false);
  const r = await post(env, await login(env), '/admin/submissions/1/addon', { config: ADDED });
  assert.equal(r.status, 200, JSON.stringify(r.j));
  assert.equal(JSON.parse(db.prepare('SELECT details FROM submissions WHERE id = ?').get(r.j.id).details).addon.parentId, 1);
});

test('refuses: unsold order, locked change, nothing added, add-on of an add-on', async () => {
  let { env } = setup('quoted');
  let tok = await login(env);
  assert.equal((await post(env, tok, '/admin/submissions/1/addon', { config: ADDED })).status, 409);
  ({ env } = setup());
  tok = await login(env);
  const lk = await post(env, tok, '/admin/submissions/1/addon', { config: Object.assign({}, ADDED, { w: 20 }) });
  assert.equal(lk.status, 400); assert.equal(lk.j.code, 'locked_change');
  const none = await post(env, tok, '/admin/submissions/1/addon', { config: ORIG });
  assert.equal(none.status, 400); assert.equal(none.j.code, 'nothing_added');
  const ok = await post(env, tok, '/admin/submissions/1/addon', { config: ADDED });
  const again = await post(env, tok, '/admin/submissions/' + ok.j.id + '/addon', { config: ADDED });
  assert.equal(again.status, 409);
});

test('the auto local 2% never lands on an add-on', async () => {
  const { env, db } = setup();
  const ok = await post(env, await login(env), '/admin/submissions/1/addon', { config: ADDED });
  const sub = db.prepare('SELECT * FROM submissions WHERE id = ?').get(ok.j.id);
  const out = await ensureAutoLocalJobDiscount(env, { id: 1, city: 'Logan', state: 'UT', zip: '84321' }, sub);
  assert.equal(out.added, false);
  assert.equal(out.locked, 'addon_quote');
  assert.ok(!/Local job/i.test(JSON.stringify(out.adjustments || [])));
});

test('commission: pending until won, earned when won, void when lost; listed', async () => {
  assert.equal(commissionStatus({ status: 'new' }), 'pending');
  assert.equal(commissionStatus({ status: 'quoted' }), 'pending');
  assert.equal(commissionStatus({ status: 'won' }), 'earned');
  assert.equal(commissionStatus({ status: 'lost' }), 'void');
  const { env, db } = setup();
  const tok = await login(env);
  const ok = await post(env, tok, '/admin/submissions/1/addon', { config: ADDED, created_by: 'Fernando' });
  db.prepare("UPDATE submissions SET status = 'won' WHERE id = ?").run(ok.j.id);
  const r = await worker.fetch(new Request('https://x/admin/upsells', { headers: { Origin: ORIGIN, Authorization: 'Bearer ' + tok } }), env);
  const j = await r.json();
  assert.equal(j.upsells.length, 1);
  assert.equal(j.upsells[0].commission.status, 'earned');
  assert.equal(j.byEarner[0].name, 'Fernando');
  assert.equal(j.byEarner[0].earned, ok.j.commission.amount);
});

test('a customer resubmitting from the website does not supersede the add-on', async () => {
  const { env, db } = setup();
  const ok = await post(env, await login(env), '/admin/submissions/1/addon', { config: ADDED });
  db.prepare("UPDATE submissions SET status = 'superseded' WHERE customer_id = ? AND status = 'new' AND COALESCE(details, '') NOT LIKE '%\"upsellAddon\":true%'").run(1);
  assert.equal(db.prepare('SELECT status FROM submissions WHERE id = ?').get(ok.j.id).status, 'new');
});

test('deltaRedline: one more window = one more flowerbox, not a swap', () => {
  const o = { addonLines: [{ name: 'Flowerboxes \u00d72', amt: 180 }], windowSellLines: [{ label: 'Window 24x36', price: 300 }] };
  const n = { addonLines: [{ name: 'Flowerboxes \u00d73', amt: 270 }], windowSellLines: [{ label: 'Window 24x36', price: 300 }, { label: 'Window 24x36', price: 300 }] };
  const d = deltaRedline(o, n);
  assert.deepEqual(d.negatives, []);
  assert.deepEqual(d.redline.addonLines, [{ name: 'Flowerboxes', amt: 90 }]);
  assert.deepEqual(d.redline.windowSellLines, [{ label: 'Window 24x36', price: 300 }]);
});
