/* SP-69. Nando, 11 Dec 2026, about #119: "insulation should come before drywall
   flooring etc". Auto add-on phases follow build sequence: electrical, loft,
   insulation, interior finishing (drywall, mud & paint), flooring last. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { quoteLines } from './quotelines.js';

const BASE = {
  addonOf: true, baseSheet: 'aframe', baseSheetLabel: 'Gable / A-Frame', cardUplift: 0, discountsAtSheet: true,
  marginPrice: 0, laborSell: 0, foundPromo: 0, foundPromoName: '',
  heightSell: 0, sidingSell: 0, paintSell: 0, porchSell: 0, porchDeckSell: 0, elecSell: 0,
  floorSell: 0, floorSellName: '', loftSell: 0, intSell: 0, intSellName: '', foundSell: 0, foundName: '', finishSell: 0, finishSellName: '',
  addonLines: [], doorUpLines: [], windowSellLines: [], dormerSellLines: [], shelfSellLines: []
};
const mk = (o) => Object.assign(JSON.parse(JSON.stringify(BASE)), o);
const FLOOR = 'Flooring \u2014 Premium Luxury Vinyl Plank (200 sq ft)';

test('auto add-on phases: electrical, loft, insulation, drywall/mud/paint, flooring last', () => {
  const bd = quoteLines(mk({
    elecSell: 1725, elecSellName: 'Standard Electrical',
    loftSell: 480, loftSellName: "8' Front Gable Loft (160 sqft)",
    floorSell: 2364, floorSellName: FLOOR,
    addonLines: [{ name: 'Insulation', amt: 3400 }],
    intSell: 4000, intSellName: 'Drywall, Mud & Paint (200 sqft)'
  }), []);
  assert.deepEqual(bd.rows.map((r) => r.kind), ['addon_elec', 'addon_loft', 'addon_insulation', 'interior', 'addon_floor']);
  assert.equal(bd.rows[bd.rows.length - 1].label, 'Phase 5 \u2014 Flooring');
});

test('flooring + insulation reads Phase 1 Insulation, Phase 2 Flooring with 50% deposits each', () => {
  const bd = quoteLines(mk({ floorSell: 2364, floorSellName: FLOOR, addonLines: [{ name: 'Insulation', amt: 3400 }] }), []);
  assert.deepEqual(bd.rows.map((r) => r.label), ['Phase 1 \u2014 Insulation', 'Phase 2 \u2014 Flooring']);
  bd.rows.forEach((r) => assert.ok(Math.abs(r.deposit - r.total / 2) < 0.01));
});

test('combined drywall + insulation interior row comes before flooring', () => {
  const bd = quoteLines(mk({ floorSell: 2364, floorSellName: FLOOR, intSell: 7565, intSellName: 'Drywall, Mud & Paint + Insulation (200 sqft)' }), []);
  assert.deepEqual(bd.rows.map((r) => r.kind), ['interior', 'addon_floor']);
});

test('hand-set add-on layouts (title or bullets) keep their order: shed phase then interior', () => {
  const bd = quoteLines(mk({ floorSell: 2364, floorSellName: FLOOR, addonPhaseTitle: 'Flooring', intSell: 7565, intSellName: 'Insulation (200 sqft)' }), []);
  assert.deepEqual(bd.rows.map((r) => r.kind), ['shed', 'interior']);
});

test('reordering never changes the total', () => {
  const rl = mk({ elecSell: 1725, elecSellName: 'Standard Electrical', floorSell: 2364, floorSellName: FLOOR, addonLines: [{ name: 'Insulation', amt: 3400 }] });
  const auto = quoteLines(rl, []);
  const hand = quoteLines(Object.assign({}, rl, { phaseDetails: { shed: [] } }), []);
  assert.equal(Math.round(auto.total * 100), Math.round(hand.total * 100));
});
