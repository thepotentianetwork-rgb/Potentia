/* SP-45: the vents that come with the build are included (Nando, 4 Dec 2026:
 * "The included vents are included"). Every standard build and starter now
 * carries two gable vents (front + back); those are never charged. Only vents
 * beyond them are priced, at the flat per-vent price.
 *   node --test worker/ventsincluded.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computePricing, VENTS_INCLUDED, SELL } from './pricing.js';

const base = { style: 'gable', w: 10, l: 16, h: 9 };
const V = (n) => Array.from({ length: n }, (_, i) => ({ wall: i % 2 ? 'back' : 'front', pos: 0.3 + 0.1 * Math.floor(i / 2) }));
const price = (n) => computePricing({ ...base, vents: V(n) });
const ventLine = (r) => (r.redline.addonLines || []).find((l) => /Vent/.test(l.name) && !/Ridge/.test(l.name));
const total = (r) => r.customer ?? r.total;
const each = SELL.options.flat['8x16 Gable/Wall Vent'];

test('two vents come included', () => {
  assert.equal(VENTS_INCLUDED, 2);
  assert.ok(each > 0, 'there is a per-vent price for extras');
});

test('the included vents add nothing to the price and put no charge line on the quote', () => {
  const t0 = total(price(0));
  for (const n of [1, 2]) {
    const r = price(n);
    assert.equal(ventLine(r), undefined, `${n} vent(s) should carry no charge line`);
    assert.equal(total(r), t0, `${n} included vent(s) changed the price`);
  }
});

test('only vents beyond the included two are charged', () => {
  const t2 = total(price(2));
  const r3 = price(3), r4 = price(4);
  assert.equal(ventLine(r3).amt, each);
  assert.match(ventLine(r3).name, /\u00d71 \(2 included\)/);
  assert.equal(ventLine(r4).amt, 2 * each);
  assert.ok(total(r3) > t2 && total(r4) > total(r3), 'extras raise the price');
});
