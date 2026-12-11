/* SP-60. Nando, 7 Dec 2026: "Change line item price should change it without
   it being a discount." A staff line-price override (kind 'override'), up OR
   down, just sets that line's price: the line reads at the new price, with no
   old ("was") price and no discount line carrying the staff note. Discounts
   added explicitly (comps, staff discounts, the pad promo) are unchanged.
   Totals, tax and 50% deposits are exactly what they were.
   Fixture: Stephanie Padilla's interior upsell, add-on quote #119 (saved
   redline + its one override, read-only from D1). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { quoteLines, TAX_RATE } from './quotelines.js';
import { buildInvoice, buildPhaseInvoice, phaseParts, buildMemo } from './invoices.js';
import { computePricing, applyPricingOverrides } from './pricing.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const toC = (n) => Math.round(n * 100);

const STEPH_REDLINE = {
  addonOf: true, baseSheet: 'aframe', baseSheetLabel: 'Gable / A-Frame', cardUplift: 0.03, discountsAtSheet: true,
  marginPrice: 0, laborSell: 0, foundPromo: 0, foundPromoName: '',
  heightSell: 0, sidingSell: 0, paintSell: 0, porchSell: 0, porchDeckSell: 0, elecSell: 0,
  floorSell: 2364, floorSellName: 'Flooring \u2014 Premium Luxury Vinyl Plank (200 sq ft)',
  loftSell: 0, intSell: 7565, intSellName: 'Drywall, Mud & Paint + Insulation (200 sqft)',
  foundSell: 0, foundName: '', finishSell: 0, finishSellName: '',
  addonLines: [], doorUpLines: [], windowSellLines: [], dormerSellLines: [], shelfSellLines: []
};
const STEPH_ADJ = [{ kind: 'override', item: 'Drywall, Mud & Paint + Insulation (200 sqft)', amount: 3656,
  note: 'Drywall mud and paint cost shown in previous shed estimate.', label: 'Insulation (200 sqft)' }];

test('#119: the insulation phase reads at the new price ($3,882.95), no discount line, totals unchanged', () => {
  const bd = quoteLines(STEPH_REDLINE, STEPH_ADJ);
  const p1 = bd.rows.find((r) => r.phase === 1), p2 = bd.rows.find((r) => r.phase === 2);
  assert.equal(p2.label, 'Phase 2 \u2014 Flooring');   // SP-67 auto layout, SP-69 build order: insulation first, flooring last
  assert.equal(toC(p2.regularAmt), 243492);
  assert.equal(p1.label, 'Phase 1 \u2014 Insulation (200 sqft)');
  assert.equal(toC(p1.regularAmt), 388295, 'the new price is the line amount');
  assert.equal(toC(p1.amt), 388295);
  assert.deepEqual(bd.discounts, []);
  assert.ok(!JSON.stringify(bd).includes('previous shed estimate'), 'the staff note is not shown');
  // unchanged money: 2,434.92 + 3,882.95 = 6,317.87 pre-tax
  assert.equal(toC(bd.adjustedSubtotal), 631787);
  assert.equal(toC(bd.regularSubtotal), 631787);
  assert.equal(toC(bd.tax), toC(6317.87 * TAX_RATE));
  assert.equal(toC(bd.total), 677592);
  assert.equal(toC(bd.depositTotal), 338796, '50% deposits');
  assert.equal(toC(p1.deposit), 208223);
  assert.equal(toC(bd.savings), 0, 'no "You save" for a re-priced line');
  assert.equal(toC(bd.cashDiscount.cashTotal), 645645);
});

test('#119: deposit and balance invoices and phase bills show the new price, no discount line', () => {
  const bd = quoteLines(STEPH_REDLINE, STEPH_ADJ);
  for (const kind of ['deposit', 'balance']) {
    const inv = buildInvoice(bd, kind, [], { adjustments: STEPH_ADJ });
    assert.equal(inv.lines.reduce((t, l) => t + l.amountCents, 0), inv.totalCents, kind + ' lines add up');
    assert.ok(!inv.lines.some((l) => l.discount), kind + ' has no discount line');
    assert.ok(inv.lines.some((l) => l.label === 'Phase 1 \u2014 Insulation (200 sqft)' && l.amountCents === 388295));
  }
  assert.equal(buildInvoice(bd, 'deposit', [], { adjustments: STEPH_ADJ }).totalCents, 338796);
  assert.equal(buildInvoice(bd, 'balance', [], { adjustments: STEPH_ADJ }).totalCents, 677592);
  assert.doesNotMatch(buildMemo(bd), /Discounts|previous shed estimate/);
  assert.match(buildMemo(bd), /Phase 1 \u2014 Insulation \(200 sqft\) \u2014 \$3,882\.95/);
  const p2 = phaseParts(bd).find((p) => p.phase === 1);
  const pi = buildPhaseInvoice(bd, [], [{ phase: 1, part: 'deposit' }], {});
  assert.equal(pi.totalCents, p2.depositCents);
  assert.equal(pi.totalCents, 208223);
  assert.ok(!pi.lines.some((l) => /Discount/.test(l.label)));
});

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

test('#119: the customer quote page / PDF shows the insulation phase (Phase 1) at $3,883 and no Discounts section', () => {
  const page = loadQuotePage();
  page.ADJUSTMENTS = STEPH_ADJ;
  const bd = page.taxBreakdown(STEPH_REDLINE);
  const t = (page.buildBreakdown(bd) + page.priceBox(bd, bd.total)).replace(/<[^>]+>/g, '\u00a6').replace(/&nbsp;/g, ' ');
  assert.match(t, /Phase 1 \u2014 Insulation \(200 sqft\)\u00a6+\$3,883/);
  assert.doesNotMatch(t, /\$7,792|Discounts|previous shed estimate|Before discounts/);
});

test('an explicit staff discount beside a lowered line price is still a discount line', () => {
  const bd = quoteLines(STEPH_REDLINE, STEPH_ADJ.concat([{ kind: 'amount', value: -200, note: 'Loyalty' }]));
  assert.deepEqual(bd.discounts.map((d) => [d.label, d.amt]), [['Loyalty', 200]]);
  assert.equal(toC(bd.adjustedSubtotal), toC(6317.87 - 200));
});

test('pad promo still comes off a lowered pad price, as its own discount line', () => {
  applyPricingOverrides({ SELL: { concretePromo: { amount: 500 } } });
  const r = computePricing({ style: 'gable', w: 12, l: 16, h: 8, foundation: 'pad', foundationFinish: 'plain' }).redline;
  assert.equal(r.foundPromo, 500);
  const bd = quoteLines(r, [{ kind: 'override', item: r.foundName, amount: 3000, note: 'Site already level' }]);
  const pad = bd.rows.find((x) => x.kind === 'foundation');
  assert.equal(pad.regularAmt, 3000);
  assert.equal(pad.amt, 2500);
  assert.deepEqual(bd.discounts.map((d) => [d.kind, d.amt]), [['promo', 500]]);
});

test('a comp (included free) is still a discount line', () => {
  const r = computePricing({ style: 'gable', w: 10, l: 12, h: 8, foundation: 'pad', foundationFinish: 'plain' }).redline;
  const bd = quoteLines(r, [{ kind: 'comp', item: r.foundName }]);
  assert.ok(bd.discounts.some((d) => d.kind === 'comp'));
});
