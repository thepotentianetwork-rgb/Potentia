// SP-68D: a taxable amount charge with `phase: N` sits fully in that phase.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { quoteLines } from './quotelines.js';
import { phaseParts } from './invoices.js';
const D = '/workspace/sp68-jen/d/';
const det = (id) => JSON.parse(fs.readFileSync(D + `details-${id}.json`, 'utf8'));
const adj = (id) => JSON.parse(fs.readFileSync(D + `adj-${id}.json`, 'utf8') || '[]');
const r2 = (n) => Math.round(n * 100) / 100;
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; };

const base = adj('105');
const pinned = base.map((a) => (a.line_item_id === 13 ? Object.assign({}, a, { phase: 1 }) : a));
const before = quoteLines(det('105').redline, base);
const after = quoteLines(det('105').redline, pinned);
const noLine = quoteLines(det('105').redline, base.filter((a) => a.line_item_id !== 13));

ok(r2(after.total) === 80225.34, 'card total unchanged');
ok(r2(after.cashDiscount.cashTotal) === 77888.69, 'cash total unchanged');
ok(r2(after.depositTotal) === r2(before.depositTotal), 'deposit total unchanged');
ok(r2(after.tax) === r2(before.tax), 'tax unchanged');
ok(r2(after.rows[0].deposit) === 7773.24, 'phase 1 deposit carries the full charge');
ok(r2(after.rows[1].deposit) === r2(noLine.rows[1].deposit), 'phase 2 back to without the charge');
ok(r2(after.rows[2].deposit) === r2(noLine.rows[2].deposit), 'phase 3 back to without the charge');
ok(r2(after.rows.reduce((t, r) => t + r.total, 0)) === r2(after.total - 1545), 'phase totals add up to the job (less untaxed oversight)');
const ch = after.charges.find((c) => /Monolithic/.test(c.label));
ok(ch && ch.phase === 1, 'charge tagged with phase 1');
ok(before.charges.every((c) => c.phase == null), 'no tag without phase');
const pp = phaseParts(after);
ok(pp[1].depositCents === Math.round(noLine.rows[1].deposit * 100) || Math.abs(pp[1].depositCents - Math.round(noLine.rows[1].deposit * 100)) <= 1, 'invoice phase 2 deposit matches');
ok(pp.reduce((t, p) => t + p.totalCents, 0) === Math.round(after.total * 100), 'invoice phases add up to job total');

// a phase the quote doesn't have: stays spread
const bad = base.map((a) => (a.line_item_id === 13 ? Object.assign({}, a, { phase: 9 }) : a));
ok(JSON.stringify(quoteLines(det('105').redline, bad).rows.map((r) => r.deposit)) === JSON.stringify(before.rows.map((r) => r.deposit)), 'unknown phase ignored');

// other quotes unchanged (no pinned charge)
for (const id of ['116', '119', '123']) {
  const q = quoteLines(det(id).redline, adj(id));
  ok(q.charges.every((c) => c.phase == null), id + ' untagged');
}
console.log(`sp68dphase: ${n} checks passed`);
