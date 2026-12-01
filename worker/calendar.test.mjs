/* On-site vs shop/materials classification, used by the build-schedule
 * message so a shop day does not say "at your place".
 *
 * Run: node --test worker/calendar.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isOnSite } from './calendar.js';
import { planBuild } from './schedule.js';

test('only days at the customer\u2019s place count as on site', () => {
  ['prep', 'pour', 'gravel', 'shed', 'concrete'].forEach((item) => {
    assert.equal(isOnSite(item), true, item + ' happens at their address');
  });
  ['shop', 'materials'].forEach((item) => {
    assert.equal(isOnSite(item), false, item + ' does not happen at their address');
  });
  assert.equal(isOnSite('warranty-visit'), false,
    'a stage nobody has classified must not default to on site');
  assert.equal(isOnSite(''), false);
  assert.equal(isOnSite(undefined), false);
});

test('every stage the planner can produce is classified', () => {
  for (const kind of ['concrete', 'gravel', 'none']) {
    planBuild('2026-10-07', { foundation: kind }).forEach((s) => {
      const on = isOnSite(s.item);
      const expected = ['prep', 'pour', 'gravel', 'shed', 'concrete'].includes(s.item);
      assert.equal(on, expected, kind + ': unexpected classification for "' + s.item + '"');
    });
  }
});
