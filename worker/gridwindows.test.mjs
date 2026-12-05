import { test } from "node:test";
import assert from "node:assert/strict";
import { SELL, computePricing, migrateLegacyGridAddon, leadTimeNote, isGridWindowType, gridTypeForLegacyAddon } from "./pricing.js";
import { quoteLines } from "./quotelines.js";

test("grid window prices are the base window plus 30%", () => {
  assert.equal(SELL.windows["Black Aluminum Grid 24x36"], Math.round(280 * 1.3));
  assert.equal(SELL.windows["White Aluminum Grid 24x36"], Math.round(155 * 1.3));
  assert.equal(SELL.windows["White Vinyl Grid 36x36"], Math.round(310 * 1.3));
  assert.equal(SELL.windows["Black Vinyl Grid 24x36"], Math.round(395 * 1.3));
  assert.equal(SELL.windows["Black Vinyl Grid 72x48"], undefined);
  assert.equal(SELL.windows["White Aluminum Grid 12x12"], undefined);
  assert.equal(SELL.windows["White Aluminum 12x12"], 80);
});

test("legacy addons.grids maps aluminum only, and drops the global line", () => {
  assert.equal(gridTypeForLegacyAddon("White Aluminum 24x36"), "White Aluminum Grid 24x36");
  assert.equal(gridTypeForLegacyAddon("White Aluminum 12x12"), null);
  assert.equal(gridTypeForLegacyAddon("Black Vinyl 24x36"), null);
  const cfg = {
    style:"gable", w:10, l:12, h:8,
    addons:{ grids:true },
    doors:[{ wall:"front", pos:0.5, style:"slideglass", w:60, h:80 }],
    windows:[
      { wall:"left",  pos:0.5, w:24, h:36, type:"Black Aluminum 24x36" },
      { wall:"right", pos:0.5, w:24, h:36, type:"Black Vinyl 24x36" }
    ]
  };
  const r = computePricing(cfg);
  assert.equal(cfg.addons.grids, false);
  assert.equal(cfg.windows[0].type, "Black Aluminum Grid 24x36");
  assert.equal(cfg.windows[1].type, "Black Vinyl 24x36");
  assert.equal(r.redline.windowSell, 364 + 395);
  const gridAddon = (r.redline.addonLines || []).filter(l => /Grids 12/.test(l.name));
  assert.equal(gridAddon.length, 0, "no global grids add-on line");
  // Glass doors lose the add-on too: no grids charge on the slider door.
});

test("a vinyl grid window carries the custom 2-3 week note onto the quote line", () => {
  assert.equal(leadTimeNote("Black Vinyl Grid 24x36"), "Custom order, 2-3 week delivery");
  assert.equal(leadTimeNote("Black Aluminum Grid 24x36"), null);
  const r = computePricing({
    style:"gable", w:10, l:12, h:8,
    windows:[{ wall:"left", pos:0.5, w:24, h:36, type:"Black Vinyl Grid 24x36" }]
  });
  const line = r.redline.windowSellLines[0];
  assert.equal(line.note, "Custom order, 2-3 week delivery");
  assert.equal(line.leadTime, "custom-2-3wk");
  const ql = quoteLines(r.redline);
  const shed = (ql.rows || []).find(row => /Shed/i.test(row.label || ""));
  const sub = (shed.subLines || []).find(s => /Vinyl Grid/.test(s.label));
  assert.ok(sub, "grid window is a shed sub-line");
  assert.deepEqual(sub.includes, ["Custom order, 2-3 week delivery"]);
  assert.equal(isGridWindowType("Black Vinyl Grid 24x36"), true);
});

test("a 12x12 aluminum window on an old grids add-on stays plain, with no uplift", () => {
  const cfg = {
    style:"gable", w:10, l:12, h:8,
    addons:{ grids:true },
    windows:[
      { wall:"left",  pos:0.5, w:12, h:12, type:"White Aluminum 12x12" },
      { wall:"right", pos:0.5, w:24, h:36, type:"White Aluminum 24x36" }
    ]
  };
  const r = computePricing(cfg);
  assert.equal(cfg.windows[0].type, "White Aluminum 12x12");
  assert.equal(cfg.windows[1].type, "White Aluminum Grid 24x36");
  const lines = r.redline.windowSellLines;
  assert.equal(lines.find(l => /12x12/.test(l.label)).price, 80);
  assert.equal(lines.find(l => /24x36/.test(l.label)).price, Math.round(155 * 1.3));
});

test("a preview-era Aluminum Grid 12x12 folds back to the plain 12x12", () => {
  const r = computePricing({
    style:"gable", w:10, l:12, h:8,
    windows:[{ wall:"left", pos:0.5, w:12, h:12, type:"Black Aluminum Grid 12x12" }]
  });
  assert.equal(r.redline.windowSellLines[0].label.includes("Grid"), false);
  assert.equal(r.redline.windowSellLines[0].price, 80);
});

/* A saved admin price on the BASE window must move its Grid type with it.
   Live pricing overrides "White Aluminum 24x36" (180); the Grid key used to
   stay seeded off the shipped base, so an old addons.grids design came out
   cheaper after migration than before it. */
test('grid window follows an admin override of its base window', async () => {
  const P = await import('./pricing.js');
  const before = P.SELL.windows['White Aluminum 24x36'];
  try {
    P.applyPricingOverrides({ SELL: { windows: { 'White Aluminum 24x36': 180 } } });
    assert.equal(P.SELL.windows['White Aluminum Grid 24x36'], Math.round(180 * 1.3));
    // An explicit admin price on the Grid key itself is honoured, not re-derived.
    P.applyPricingOverrides({ SELL: { windows: { 'White Aluminum Grid 24x36': 999 } } });
    assert.equal(P.SELL.windows['White Aluminum Grid 24x36'], 999);
  } finally {
    P.SELL.windows['White Aluminum 24x36'] = before;
  }
});
