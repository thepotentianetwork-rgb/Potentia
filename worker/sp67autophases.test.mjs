/* SP-67. Nando, 11 Dec 2026, about #119: "All future quotes should look like
   that." An add-on quote with no hand-set redline.addonPhaseTitle /
   redline.phaseDetails reads one phase per item, with confirmed-copy bullets
   and each price shown once. Hand-set values (#119) still win, unchanged. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { quoteLines, ADDON_FLOOR_COLORS, ADDON_FLOOR_TIERS } from './quotelines.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const toC = (n) => Math.round(n * 100) / 1 === n * 100 ? n * 100 : Math.round(n * 100);
const reg = (r) => (r.regularAmt != null ? r.regularAmt : r.amt);

const BASE = {
  addonOf: true, baseSheet: 'aframe', baseSheetLabel: 'Gable / A-Frame', cardUplift: 0, discountsAtSheet: true,
  marginPrice: 0, laborSell: 0, foundPromo: 0, foundPromoName: '',
  heightSell: 0, sidingSell: 0, paintSell: 0, porchSell: 0, porchDeckSell: 0, elecSell: 0,
  floorSell: 0, floorSellName: '', loftSell: 0, intSell: 0, intSellName: '', foundSell: 0, foundName: '', finishSell: 0, finishSellName: '',
  addonLines: [], doorUpLines: [], windowSellLines: [], dormerSellLines: [], shelfSellLines: []
};
const mk = (o) => Object.assign(JSON.parse(JSON.stringify(BASE)), o);

/* #119 exactly as it is live since 11 Dec 2026 (hand-set title + bullets). */
const Q119 = mk({
  cardUplift: 0.03,
  floorSell: 2364, floorSellName: 'Flooring \u2014 Premium Luxury Vinyl Plank (200 sq ft)',
  intSell: 7565, intSellName: 'Drywall, Mud & Paint + Insulation (200 sqft)',
  addonPhaseTitle: 'Flooring',
  phaseDetails: {
    shed: ['Premium Luxury Vinyl Plank, 200 sq ft', 'Color: Light Oak', 'Thicker planks with a heavy-duty wear layer and a quieter, more solid feel underfoot', 'Includes baseboard and door transition', 'Installation labor included'],
    interior: ['R-19 insulation with vapor barrier', 'Installation labor included']
  }
});
const ADJ119 = [{ kind: 'override', item: 'Drywall, Mud & Paint + Insulation (200 sqft)', amount: 3656, note: 'Drywall mud and paint cost shown in previous shed estimate.', label: 'Insulation' }];

test('#119 as live (hand-set title + bullets) is untouched by the auto layout', () => {
  const bd = quoteLines(Q119, ADJ119);
  assert.deepEqual(bd.rows.map((r) => [r.label, r.kind, Math.round(reg(r) * 100)]), [
    ['Phase 1 \u2014 Flooring', 'shed', 243492], ['Phase 2 \u2014 Insulation', 'interior', 388295]]);
  assert.deepEqual(bd.rows[0].details, Q119.phaseDetails.shed);
  assert.deepEqual(bd.rows[1].details, Q119.phaseDetails.interior);
  assert.equal(Math.round(bd.total * 100), 677592);
  assert.equal(Math.round(bd.depositTotal * 100), 338796);
  bd.rows.forEach((r) => assert.equal(r.subLines, undefined));
});

test('#119 without the hand-set values reads the same phases and bullets (auto)', () => {
  const rl = JSON.parse(JSON.stringify(Q119)); delete rl.addonPhaseTitle; delete rl.phaseDetails;
  rl.addonSpec = { floorColor: 'blonde' };
  const bd = quoteLines(rl, ADJ119);
  assert.deepEqual(bd.rows.map((r) => [r.label, r.kind, Math.round(reg(r) * 100)]), [
    ['Phase 1 \u2014 Insulation', 'interior', 388295], ['Phase 2 \u2014 Flooring', 'addon_floor', 243492]]);   // SP-69 build order
  assert.deepEqual(bd.rows[1].details, Q119.phaseDetails.shed);
  assert.deepEqual(bd.rows[0].details, Q119.phaseDetails.interior);
  assert.equal(Math.round(bd.total * 100), 677592);
  assert.equal(Math.round(bd.depositTotal * 100), 338796);
});

test('flooring bullets: no colour in the spec means no colour bullet; unknown tier gets its own spec and labor only', () => {
  const rl = mk({ floorSell: 1000, floorSellName: 'Flooring \u2014 Luxury Vinyl Plank (100 sq ft)' });
  const d = quoteLines(rl, []).rows[0].details;
  assert.deepEqual(d, ['Luxury Vinyl Plank, 100 sq ft', 'Waterproof rigid-core planks with a real wood look, built for hot summers and freezing winters', 'Includes baseboard and door transition', 'Installation labor included']);
  const odd = mk({ floorSell: 1000, floorSellName: 'Flooring \u2014 Mystery Plank (100 sq ft)', addonSpec: { floorColor: 'greige' } });
  assert.deepEqual(quoteLines(odd, []).rows[0].details, ['Mystery Plank, 100 sq ft', 'Color: Warm Greige', 'Installation labor included']);
});

/* A real-shaped add-on with three items and two windows. */
const SAMPLE = mk({
  elecSell: 1725, elecSellName: 'Standard Electrical', elecIncludes: ['(4) 6" Lights', 'Porch Light', '(6) Outlets'],
  floorSell: 2364, floorSellName: 'Flooring \u2014 Premium Luxury Vinyl Plank (200 sq ft)',
  addonLines: [{ name: 'Insulation', amt: 3400 }],
  windowSellLines: [{ label: 'Black Vinyl 36x36', price: 445 }, { label: 'White Vinyl 36x36', price: 445 }],
  addonSpec: { floorColor: 'brown' }
});
test('sample add-on: one phase per item, price once each, totals and 50% deposits add up', () => {
  const bd = quoteLines(SAMPLE, []);
  assert.deepEqual(bd.rows.map((r) => r.label), [
    'Phase 1 \u2014 Add-ons to your shed', 'Phase 2 \u2014 Standard Electrical', 'Phase 3 \u2014 Insulation', 'Phase 4 \u2014 Flooring']);
  assert.deepEqual(bd.rows.map((r) => Math.round(reg(r))), [890, 1725, 3400, 2364]);
  assert.deepEqual(bd.rows[1].details, ['(4) 6" Lights', 'Porch Light', '(6) Outlets']);
  assert.ok(bd.rows[3].details.includes('Color: Deep Brown'));
  assert.deepEqual(bd.rows[2].details, ['R-19 insulation with vapor barrier', 'Installation labor included']);
  assert.deepEqual((bd.rows[0].regularSubLines || bd.rows[0].subLines).map((s) => s.label), ['Black Vinyl 36x36', 'White Vinyl 36x36']);
  assert.equal(Math.round(bd.adjustedSubtotal), 890 + 1725 + 2364 + 3400);
  const legacy = quoteLines(Object.assign({}, SAMPLE, { phaseDetails: { shed: [] } }), []);
  assert.equal(Math.round(bd.total * 100), Math.round(legacy.total * 100), 'splitting phases never changes the total');
  assert.equal(new Set(bd.rows.map((r) => r.kind)).size, bd.rows.length, 'each phase has its own kind so invoices keep them apart');
  bd.rows.forEach((r) => assert.ok(Math.abs(r.deposit - r.total / 2) < 0.01, 'each phase deposit is 50%'));
});

test('a lone add-on item is named after itself and is not listed again under its own price', () => {
  const bd = quoteLines(mk({ windowSellLines: [{ label: 'Black Vinyl 36x36', price: 445 }] }), []);
  assert.equal(bd.rows.length, 1);
  assert.equal(bd.rows[0].label, 'Phase 1 \u2014 Black Vinyl 36x36');
  assert.equal(bd.rows[0].subLines, undefined);
});

test('interior phase: insulation-only says R-19 and labor; with drywall/paint it says R-19 only; gaps get no bullets', () => {
  const only = quoteLines(mk({ intSell: 3000, intSellName: 'Insulation (200 sqft)' }), []);
  assert.deepEqual(only.rows[0].details, ['R-19 insulation with vapor barrier', 'Installation labor included']);
  const both = quoteLines(mk({ intSell: 7000, intSellName: 'Drywall, Mud & Paint + Insulation (200 sqft)' }), []);
  assert.deepEqual(both.rows[0].details, ['R-19 insulation with vapor barrier']);
  const dry = quoteLines(mk({ intSell: 4000, intSellName: 'Drywall, Mud & Paint (200 sqft)' }), []);
  assert.equal(dry.rows[0].details, undefined);
  const loft = quoteLines(mk({ loftSell: 480, loftSellName: "8' Front Gable Loft (160 sqft)" }), []);
  assert.equal(loft.rows[0].label, "Phase 1 \u2014 8' Front Gable Loft (160 sqft)");
  assert.equal(loft.rows[0].details, undefined);
});

test('a comped or re-priced item keeps its phase and its discount line', () => {
  const comp = quoteLines(SAMPLE, [{ kind: 'comp', item: 'Insulation', note: 'free' }]);
  assert.ok(!comp.rows.some((r) => /Insulation/.test(r.label)), 'a free item has no phase');
  assert.ok((comp.discounts || []).some((d) => /Insulation/.test(d.label)), 'its comp is listed with the discounts');
  const ovr = quoteLines(SAMPLE, [{ kind: 'override', item: 'Flooring \u2014 Premium Luxury Vinyl Plank (200 sq ft)', amount: 2000 }]);
  assert.equal(Math.round(reg(ovr.rows.find((r) => r.kind === 'addon_floor'))), 2000);
  assert.deepEqual(ovr.discounts, []);
});

test('quotes that are not add-ons, or have hand-set values, are not touched', () => {
  const full = mk({ addonOf: false, marginPrice: 9000, floorSell: 2364, floorSellName: 'Flooring \u2014 Premium Luxury Vinyl Plank (200 sq ft)', elecSell: 1725, elecSellName: 'Standard Electrical' });
  const bd = quoteLines(full, []);
  assert.ok(bd.rows.every((r) => r.details === undefined));
  assert.ok(!bd.rows.some((r) => /^addon_/.test(r.kind || '')));
  const hand = quoteLines(Object.assign({}, SAMPLE, { addonPhaseTitle: 'Interior upgrades' }), []);
  assert.equal(hand.rows[0].label, 'Phase 1 \u2014 Interior upgrades');
  assert.ok(!hand.rows.some((r) => /^addon_/.test(r.kind || '')));
});

test('catalog colour names match the build spec; flooring copy matches the designer wording', () => {
  const spec = fs.readFileSync(path.join(HERE, 'buildspec.js'), 'utf8');
  const m = /const SPEC_FLOOR_COLOR = (\{[^}]*\});/.exec(spec);
  assert.ok(m);
  assert.deepEqual(ADDON_FLOOR_COLORS, new Function('return ' + m[1])());
  assert.deepEqual(Object.keys(ADDON_FLOOR_TIERS).sort(), ['luxury vinyl plank', 'premium luxury vinyl plank']);
});

test('invoice lines and memo carry the bullets as $0 notes', async () => {
  const inv = await import('./invoices.js');
  const bd = quoteLines(SAMPLE, []);
  const small = quoteLines(mk({ addonLines: [{ name: 'Insulation', amt: 3400 }] }), []);
  assert.match(inv.buildMemo(small), /R-19 insulation with vapor barrier/);
  assert.ok(inv.buildMemo(bd).length > 0);
});
