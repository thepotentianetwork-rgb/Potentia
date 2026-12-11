/* SP-62. Nando, 7 Dec 2026: the add-ons on Stephanie's add-on quote #119
   should be one phase, headed "Interior Finishing". redline.addonPhaseTitle
   is an optional per-quote title for the add-on quote's shed phase. Absent
   or blank, the phase still reads "Add-ons to your shed", so every other
   quote is unchanged. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { quoteLines } from './quotelines.js';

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

/* The planned #119 data change: both lines as addonLines (flooring first),
   floorSell / intSell cleared, plus the per-quote phase title. */
function stephOnePhase(title) {
  const rl = JSON.parse(JSON.stringify(STEPH_REDLINE));
  rl.addonLines = [
    { name: rl.floorSellName, amt: rl.floorSell },
    { name: rl.intSellName, amt: rl.intSell }
  ];
  rl.floorSell = 0; rl.floorSellName = '';
  rl.intSell = 0; rl.intSellName = '';
  if (title !== undefined) rl.addonPhaseTitle = title;
  return rl;
}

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

test('#119 as first saved (no title set): SP-67 auto layout, one phase per item, insulation then flooring (SP-69 build order)', () => {
  const bd = quoteLines(STEPH_REDLINE, STEPH_ADJ);
  assert.deepEqual(bd.rows.map((r) => r.label), ['Phase 1 \u2014 Insulation (200 sqft)', 'Phase 2 \u2014 Flooring']);
});

test('#119 planned: one phase "Phase 1 \u2014 Interior Finishing" with flooring + insulation, no discount, same totals', () => {
  const bd = quoteLines(stephOnePhase('Interior Finishing'), STEPH_ADJ);
  assert.equal(bd.rows.length, 1);
  const r = bd.rows[0];
  assert.equal(r.label, 'Phase 1 \u2014 Interior Finishing');
  assert.equal(r.kind, 'shed');
  assert.deepEqual((r.regularSubLines || r.subLines).map((s) => [s.label, toC(s.amt)]), [
    ['Flooring \u2014 Premium Luxury Vinyl Plank (200 sq ft)', 243492],
    ['Insulation (200 sqft)', 388295]
  ]);
  assert.equal(toC(r.regularAmt), 631787);
  assert.deepEqual(bd.discounts, []);
  assert.equal(toC(bd.adjustedSubtotal), 631787);
  assert.equal(toC(bd.tax), 45805);
  assert.equal(toC(bd.total), 677592);
  assert.equal(toC(bd.depositTotal), 338796, 'one 50% deposit');
  assert.equal(toC(r.deposit), 338796);
});

test('one phase without a title keeps "Add-ons to your shed"; blank title too', () => {
  for (const t of [undefined, '', '   ', 42]) {
    const rl = stephOnePhase(t);
    rl.phaseDetails = { shed: [] };   // hand-set details opt out of the SP-67 auto layout
    const bd = quoteLines(rl, STEPH_ADJ);
    assert.equal(bd.rows[0].label, 'Phase 1 \u2014 Add-ons to your shed');
  }
});

test('a title on a quote that is not an add-on is ignored', () => {
  const rl = Object.assign({}, STEPH_REDLINE, { addonOf: false, marginPrice: 5000, addonPhaseTitle: 'Interior Finishing' });
  const bd = quoteLines(rl, []);
  assert.ok(bd.rows.some((r) => /^Phase \d+ \u2014 Shed \(Gable \/ A-Frame\)/.test(r.label)), JSON.stringify(bd.rows.map((r) => r.label)));
  assert.ok(!bd.rows.some((r) => /Interior Finishing\s*$/.test(r.label) && r.kind === 'shed'));
});

test('customer quote page: the planned #119 reads one phase "Phase 1 \u2014 Interior Finishing", one deposit', () => {
  const page = loadQuotePage();
  page.ADJUSTMENTS = STEPH_ADJ;
  const bd = page.taxBreakdown(stephOnePhase('Interior Finishing'));
  const t = (page.buildBreakdown(bd) + page.priceBox(bd, bd.total)).replace(/<[^>]+>/g, '\u00a6').replace(/&nbsp;/g, ' ').replace(/\u00a6+/g, '\u00a6');
  assert.match(t, /Phase 1 \u2014 Interior Finishing\u00a6\$6,318/);
  assert.match(t, /\+ Flooring \u2014 Premium Luxury Vinyl Plank \(200 sq ft\)\u00a6\$2,435/);
  assert.match(t, /\+ Insulation \(200 sqft\)\u00a6\$3,883/);
  assert.match(t, /Phase 1 Deposit \(50%\)\u00a6\$3,388/);
  assert.doesNotMatch(t, /Phase 2|Add-ons to your shed|Discounts/);
});

/* ── Two named phases (Nando, 10 Dec 2026: "I'd rather not see two of the
   same prices on the quote. It can be phase 1 flooring phase 2 insulation").
   #119 keeps its saved structure (flooring in the shed phase, insulation as
   its own phase); the data change is the phase title plus the insulation
   label. A phase that is one line must not print that line's price again. */
const STEPH_ADJ_2 = [Object.assign({}, STEPH_ADJ[0], { label: 'Insulation' })];
function stephTwoPhase() { return Object.assign({}, JSON.parse(JSON.stringify(STEPH_REDLINE)), { addonPhaseTitle: 'Flooring' }); }

test('#119 two phases: "Phase 1 \u2014 Flooring" $2,435 and "Phase 2 \u2014 Insulation" $3,883, no repeated line, same totals', () => {
  const bd = quoteLines(stephTwoPhase(), STEPH_ADJ_2);
  assert.deepEqual(bd.rows.map((r) => [r.label, toC(r.regularAmt != null ? r.regularAmt : r.amt)]), [
    ['Phase 1 \u2014 Flooring', 243492], ['Phase 2 \u2014 Insulation', 388295]]);
  bd.rows.forEach((r) => assert.ok(!(r.regularSubLines || r.subLines || []).length, r.label + ' has no repeated sub-line'));
  assert.deepEqual(bd.discounts, []);
  assert.equal(toC(bd.adjustedSubtotal), 631787);
  assert.equal(toC(bd.total), 677592);
  assert.equal(toC(bd.depositTotal), 338796);
});

test('without addonPhaseTitle (SP-67) the flooring phase is its own phase and its price shows once', () => {
  const bd = quoteLines(STEPH_REDLINE, STEPH_ADJ);
  const fl = bd.rows.find((r) => r.kind === 'addon_floor');
  assert.equal(fl.subLines, undefined);
  assert.equal(toC(fl.regularAmt != null ? fl.regularAmt : fl.amt), 243492);
});

test('customer quote page: #119 two phases, each price shown once', () => {
  const page = loadQuotePage();
  page.ADJUSTMENTS = STEPH_ADJ_2;
  const bd = page.taxBreakdown(stephTwoPhase());
  const t = (page.buildBreakdown(bd) + page.priceBox(bd, bd.total)).replace(/<[^>]+>/g, '\u00a6').replace(/&nbsp;/g, ' ').replace(/\u00a6+/g, '\u00a6');
  assert.match(t, /Phase 1 \u2014 Flooring\u00a6\$2,435\u00a6Phase 2 \u2014 Insulation\u00a6\$3,883\u00a6/);
  assert.equal((t.match(/\$2,435/g) || []).length, 1);
  assert.equal((t.match(/\$3,883/g) || []).length, 1);
  assert.match(t, /Phase 1 Deposit \(50%\)\u00a6\$1,306/);
  assert.match(t, /Phase 2 Deposit \(50%\)\u00a6\$2,082/);
  assert.match(t, /Total Deposit Due\u00a6\$3,388/);
});

/* ── Per-phase description bullets (Nando, 10 Dec 2026: "Include more details
   though about what they're getting"). redline.phaseDetails = { kind: [...] }. */
const STEPH_DETAILS = {
  shed: ['Premium Luxury Vinyl Plank, 200 sq ft', 'Color: Light Oak, with white baseboard',
    'Thicker planks with a heavy-duty wear layer and a quieter, more solid feel underfoot', 'Includes baseboard and door transition'],
  interior: ['Insulation + vapor barrier', 'Priced for 200 sq ft']
};
test('#119 with phaseDetails: bullets on each phase, same prices', () => {
  const rl = Object.assign(stephTwoPhase(), { phaseDetails: STEPH_DETAILS });
  const bd = quoteLines(rl, STEPH_ADJ_2);
  assert.deepEqual(bd.rows.map((r) => [r.label, r.details]), [
    ['Phase 1 \u2014 Flooring', STEPH_DETAILS.shed], ['Phase 2 \u2014 Insulation', STEPH_DETAILS.interior]]);
  assert.equal(toC(bd.total), 677592);
  assert.equal(toC(bd.depositTotal), 338796);
});
test('no phaseDetails (or junk): no details on any row', () => {
  for (const pd of [undefined, null, [], 'x', { shed: 'nope' }, { shed: ['', '  '] }]) {
    const rl = Object.assign(stephTwoPhase(), { phaseDetails: pd });
    quoteLines(rl, STEPH_ADJ_2).rows.forEach((r) => assert.equal(r.details, undefined));
  }
});
test('customer quote page: phase bullets render under each phase without prices', () => {
  const page = loadQuotePage();
  page.ADJUSTMENTS = STEPH_ADJ_2;
  const bd = page.taxBreakdown(Object.assign(stephTwoPhase(), { phaseDetails: STEPH_DETAILS }));
  const t = (page.buildBreakdown(bd) + page.priceBox(bd, bd.total)).replace(/<[^>]+>/g, '\u00a6').replace(/&nbsp;/g, ' ').replace(/\u00a6+/g, '\u00a6');
  assert.match(t, /Phase 1 \u2014 Flooring\u00a6\$2,435\u00a6\u2014  Premium Luxury Vinyl Plank, 200 sq ft\u00a6/);
  assert.match(t, /Phase 2 \u2014 Insulation\u00a6\$3,883\u00a6\u2014  Insulation \+ vapor barrier\u00a6/);
  assert.equal((t.match(/\$2,435/g) || []).length, 1);
});
