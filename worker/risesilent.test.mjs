/* Nando, 7 Dec 2026: "Change line item price should change it without it
   being a discount." A line price staff change, UP OR DOWN, just reads at
   the new price everywhere: no old price, no discount line, no reason. This
   replaces the 9 Oct 2026 rule that showed a lowered price as the old price
   plus a discount line. Display only: every total, deposit and phase figure
   is what it was. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { quoteLines, TAX_RATE } from './quotelines.js';
import { buildInvoice, buildPhaseInvoice, phaseParts, buildMemo, buildFooter } from './invoices.js';
import { computePricing, applyPricingOverrides } from './pricing.js';

/* These tests cover pad-promo behavior, still available from Admin Pricing.
   The shipped default is now $0 (off for winter); turn it on here so the
   fixtures match the quotes they were written against. */
applyPricingOverrides({ SELL: { concretePromo: { amount: 500 } } });

const toC = (n) => Math.round(n * 100);
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const PAD = { style: 'gable', w: 10, l: 20, h: 8, foundation: 'pad', foundationFinish: 'plain' };
function base() { return computePricing(PAD).redline; }
function loadQuotePage() {
  const html = fs.readFileSync(path.join(HERE, '..', 'quote.html'), 'utf8');
  const m = html.match(/<script>([\s\S]*?)<\/script>/);
  const el = { innerHTML: '', textContent: '', className: '', style: {}, appendChild() {}, setAttribute() {},
    querySelector() { return null; }, querySelectorAll() { return []; } };
  const ctx = { console, URLSearchParams, localStorage: { getItem: () => 't', setItem() {}, removeItem() {} },
    location: { search: '', hash: '', href: '', pathname: '/quote.html' },
    document: { getElementById: () => el, createElement: () => Object.create(el), querySelector: () => el,
      querySelectorAll: () => [], addEventListener() {} },
    fetch: () => new Promise(() => {}), setTimeout, clearTimeout };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(HERE, '..', 'quotelines.browser.js'), 'utf8'), ctx);
  vm.runInContext(m[1], ctx);
  return ctx;
}
const text = (h) => h.replace(/<[^>]+>/g, '\u00a6').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');

test('a raised line price: the row is simply the new price, no old figure, no discount', () => {
  const r = base();
  const up = quoteLines(r, [{ kind: 'override', item: r.foundName, amount: 3900, note: 'Sloped lot' }]);
  const pad = up.rows.find((x) => x.kind === 'foundation');
  assert.equal(pad.regularAmt, 3900);
  assert.equal(pad.amt, 3400, 'the pad promo still comes off the typed price');
  assert.equal(pad.override, undefined);
  assert.deepEqual(up.discounts.map((d) => d.kind), ['promo'], 'the raise itself is not a discount');
  assert.ok(!JSON.stringify(up).includes('Sloped lot'), 'the reason for a raise is not shown anywhere');
});

test('a lowered line price: the row is simply the new price, no old figure, no discount', () => {
  const r = base();
  const was = quoteLines(r, []).rows.find((x) => x.kind === 'foundation');
  const bd = quoteLines(r, [{ kind: 'override', item: r.foundName, amount: 2400, note: 'Site already level' }]);
  const pad = bd.rows.find((x) => x.kind === 'foundation');
  assert.equal(pad.amt, 1900, 'the pad promo still comes off the typed price');
  assert.equal(toC(pad.regularAmt), toC(2400), 'the row reads at the typed price, before its promo');
  assert.deepEqual(bd.discounts.map((x) => x.kind), ['promo'], 'the cut is not a discount');
  assert.ok(!JSON.stringify(bd).includes('Site already level'), 'the reason for a lowered price is not shown anywhere');
  assert.ok(was.regularAmt > pad.regularAmt);
  // "You save" counts only the real promo
  assert.equal(toC(bd.discountTotal), toC(500));
  assert.equal(toC(bd.savings), toC(bd.discountTotal * (1 + TAX_RATE)));
});

test('a line lowered to zero: no phase, no discount line (a $0 price is simply not billed)', () => {
  const r = base();
  const bd = quoteLines(r, [{ kind: 'override', item: r.foundName, amount: 0, note: 'Bundle deal' }]);
  assert.ok(!bd.rows.some((x) => x.kind === 'foundation'));
  assert.equal(bd.freeRows.length, 0);
  assert.equal(bd.discounts.length, 0);
  assert.ok(!JSON.stringify(bd).includes('Bundle deal'));
});

test('a plain rise (no note) is folded into the phases; a noted extra keeps its line', () => {
  const r = base();
  for (const adj of [[{ kind: 'percent', value: 7 }], [{ kind: 'amount', value: 333.33 }], [{ kind: 'amount', value: 500, note: 'Rush build' }, { kind: 'percent', value: 3 }]]) {
    const bd = quoteLines(r, adj); const b0 = quoteLines(r, []);
    const fold = bd.rows.reduce((t, x) => t + toC(x.foldAmt), 0);
    const chargeC = bd.charges.reduce((t, c) => t + toC(c.amt), 0);
    assert.ok(Math.abs(fold + chargeC - toC(bd.adjustedSubtotal - b0.adjustedSubtotal)) <= 1, 'within a rounding cent');
    assert.equal(toC(bd.regularSubtotal + bd.charges.reduce((t, c) => t + c.amt, 0) - bd.discountTotal), toC(bd.adjustedSubtotal));
    assert.ok(!bd.charges.some((c) => /^Adjustment/.test(c.label)));
  }
  assert.deepEqual(quoteLines(r, [{ kind: 'amount', value: 500, note: 'Rush build' }]).charges.map((c) => c.label), ['Rush build']);
  /* the items inside a phase still add up to it, at the new prices */
  const bd = quoteLines(r, [{ kind: 'percent', value: 4.5 }]);
  const shed = bd.rows.find((x) => x.kind === 'shed'), s0 = quoteLines(r, []).rows.find((x) => x.kind === 'shed');
  assert.equal(toC(shed.regularSubLines.reduce((t, l) => t + l.amt, 0)), toC(shed.regularAmt));
  assert.equal(toC(s0.regularSubLines.reduce((t, l) => t + l.amt, 0)), toC(s0.regularAmt));
  shed.regularSubLines.forEach((l, i) => assert.ok(l.amt > s0.regularSubLines[i].amt));
});

test('invoices: neither a rise nor a lowered price is a discount line; totals unchanged', () => {
  const r = base();
  const adj = [{ kind: 'percent', value: 5 }, { kind: 'override', item: r.foundName, amount: 2500, note: 'Site already level' }];
  const bd = quoteLines(r, adj);
  const inv = buildInvoice(bd, 'deposit', [], { adjustments: adj });
  assert.equal(inv.lines.reduce((t, l) => t + l.amountCents, 0), inv.totalCents);
  assert.ok(!inv.lines.some((l) => /Adjustment|\(5%\)/.test(l.label)), inv.lines.map((l) => l.label).join(' | '));
  const disc = inv.lines.filter((l) => l.discount);
  assert.deepEqual(disc.map((l) => l.label), ['Concrete pad promo']);
  assert.ok(!inv.lines.some((l) => /Site already level/.test(l.label)));
  const tax = inv.lines.findIndex((l) => /Sales Tax/.test(l.label));
  assert.ok(inv.lines.indexOf(disc[0]) < tax);
  const bal = buildInvoice(bd, 'balance', [], { adjustments: adj });
  assert.equal(bal.totalCents, toC(bd.total));
  assert.ok(!/Adjustment/.test(buildMemo(bd)));
  phaseParts(bd).forEach((p) => {
    const pi = buildPhaseInvoice(bd, [], [{ phase: p.phase, part: 'deposit' }], {});
    assert.equal(pi.totalCents, p.depositCents);
  });
});

test('quote page: a raise and a lowered price both read only the new price', () => {
  const page = loadQuotePage();
  const r = base();
  page.ADJUSTMENTS = [{ kind: 'override', item: r.foundName, amount: 3900, note: 'Sloped lot' }, { kind: 'percent', value: 4 }];
  let bd = page.taxBreakdown(r);
  let t = text(page.buildBreakdown(bd)) + text(page.priceBox(bd, bd.total));
  assert.doesNotMatch(t, /Sloped lot|Price set|Adjust|\$3,000/);
  assert.match(t, /Concrete pad promo/, 'the promo still comes off the raised pad');
  page.ADJUSTMENTS = [{ kind: 'override', item: r.foundName, amount: 2400, note: 'Site already level' }];
  bd = page.taxBreakdown(r);
  t = text(page.buildBreakdown(bd));
  assert.doesNotMatch(t, /Site already level|Price set for this job/);
  assert.match(t, /Concrete Pad \(4&quot; slab\)\u00a6+\$2,400/, 'the pad reads at the typed price');
  assert.doesNotMatch(t, /\$3,500/, 'no old pad price');
});
