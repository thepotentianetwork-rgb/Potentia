/* GENERATED FROM worker/quotelines.js — DO NOT EDIT.
   Rebuild with: node worker/build-quotelines-browser.mjs
   The comments below are the module's own; this file is the same code with its
   export keywords stripped and its names hung on the global for quote.html. */
(function (root) {
'use strict';

/* THE QUOTE'S OWN ARITHMETIC, LIFTED OUT OF THE PAGE.
 *
 * Every figure a customer is billed — the phase rows, the 7.25% tax, the deposit (DEPOSIT_RATE, currently 50%)
 * against each phase, and the way a discount scales through those
 * deposits — was computed in quote.html and nowhere else. That was fine while
 * the only thing that needed it was the page rendering it. It stops being fine
 * the moment a Stripe invoice has to carry the same numbers: the server cannot
 * ask a browser what to charge someone.
 *
 * So this is a PORT, not a rewrite. It is quote.html's taxBreakdown() with the
 * two module-level globals it read (ADJUSTMENTS, COMPED) turned into arguments
 * and the DOM left behind. Same order of operations, same rounding, same
 * clamps. tests/quotelines.test.mjs runs this and the page's own copy against
 * the same redlines and fails on any difference, because a port that is merely
 * close would bill a customer a different number than the quote they agreed to.
 *
 * Why it matters that there is now ONE of these: this repo has been bitten
 * repeatedly by a value living in two places with only one of them reachable —
 * addVent vs ventCyIn, the lighting rig, the rail heights, the Google Voice
 * URLs. quote.html's own comment says the adjustment arithmetic "mirrors
 * applyAdjustments() in worker/index.js ... if you change one, change the
 * other". A deposit figure is the worst candidate in the codebase for that
 * arrangement.
 */

/* Utah sales tax — applied to the shed and to each separately-billed item
   (concrete, interior finishing) since each is invoiced as its own sale. */
const TAX_RATE = 0.0725;
/* 50% of each phase's tax-included price, collected before THAT phase begins;
   the rest of the phase is due once it is complete (billed by phase from the
   CRM — see buildPhaseInvoice in invoices.js). The quote's note says exactly
   this, and invoices.test.mjs fails if the two drift apart again. The
   whole-job deposit invoice still exists for a job someone wants billed in
   one go. Existing phases that already had a deposit billed or paid keep the
   rate they were billed at (see inferPhaseDepositRates in invoices.js). */
const DEPOSIT_RATE = 0.50;
/* The split used before 30 Nov 2026. Kept so a phase that already has a
   deposit billed or paid can be grandfathered without restating 0.30 in
   every caller. New unbilled phases use DEPOSIT_RATE. */
const LEGACY_DEPOSIT_RATE = 0.30;

/* Rate for one phase: an explicit per-phase map, else a quote-level override,
   else the current default. */
function depositRateForPhase(phase, opts) {
  const map = opts && opts.phaseDepositRates;
  if (map && map[phase] != null && isFinite(Number(map[phase]))) return Number(map[phase]);
  if (opts && opts.depositRate != null && isFinite(Number(opts.depositRate))) return Number(opts.depositRate);
  return DEPOSIT_RATE;
}

/* What the base shed price covers, named under the Base Shed line. NAMES ONLY,
   no figures: the shed line is a SELL price and the money behind these headings
   is cost, so printing both would let a customer read the margin off the page. */
const BASE_SHED_INCLUDES = [
  'Materials & lumber',
  'Shop labor',
  'Build labor & assembly'
];
/* 'Fuel & delivery' was the fourth heading until 9 Oct 2026. Taken out on
   Nando's word ("we will charge more if needed"): the base price must not
   read as covering travel, which is billed as its own Travel & fuel line when
   a job needs it. The quote carries a neutral note instead. */

const REMOVAL_NAMES = ['Shed Removal', 'Concrete Removal'];

/* SITE PREP: what is done to the site before the pad goes down, billed as its
   own phase in front of the concrete. The two removals, plus sprinkler
   relocation, whose line carries the head count in its name
   ("Sprinkler Relocation — 3 heads"), so it is matched by prefix. */
function isSitePrep(name) {
  const n = String(name == null ? '' : name);
  return REMOVAL_NAMES.indexOf(n) !== -1 || /^Sprinkler Relocation\b/.test(n);
}

/* TRAVEL & FUEL SURCHARGE — an adjustment of kind "travel" ({days, rate}),
   added from the CRM. Unlike a discount it is real work billed, so it lands
   INSIDE the Shed phase as its own sub-line (the crew's driving happens over
   the build days) and is taxed with that phase, the same way every other
   line on the quote is. Percentage adjustments are worked out on the
   subtotal WITHOUT it: "10% off" is off the shed, not off the fuel. */
function travelAmount(a) {
  if (!a || a.kind !== 'travel') return 0;
  const d = Number(a.days), r = Number(a.rate);
  if (!isFinite(d) || !isFinite(r) || d <= 0 || r <= 0) return 0;
  return Math.round(d * r * 100) / 100;
}
function qlNum(n) {
  const v = Number(n) || 0;
  return (Math.round(v * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
}
function travelLabel(a) {
  const d = Number(a && a.days) || 0;
  return 'Travel & fuel surcharge \u2014 ' + qlNum(d) + ' day' + (d === 1 ? '' : 's') +
    ' \u00d7 $' + qlNum(a && a.rate);
}

/* WHAT A CUSTOMER CALLS THE STYLE. Gable and A-Frame are the same shed: the
   designer stores it as "gable", the price sheet calls it "A-Frame", and
   quotes saved before this carry "A-Frame" in their redline. Everything a
   customer reads says "Gable / A-Frame", whichever of the three it was given.
   Anything else passes through unchanged. */
function shedStyleName(s) {
  const v = String(s == null ? '' : s).trim();
  return /^(gable|a-?frame)$/i.test(v) ? 'Gable / A-Frame' : v;
}

function num(n) { return Number(n) || 0; }

function sumLines(lines, amtKey) {
  return (lines || []).reduce(function (t, l) { return t + num(l[amtKey]); }, 0);
}

/* Mirrors compItemsFromRedline() in the worker: the individually-priced lines
   this quote actually sums, which is exactly the set that can be given away. */
function compItemPrices(redline) {
  const out = {};
  if (!redline || typeof redline !== 'object') return out;
  function push(name, amt) {
    const n = Number(amt);
    if (!name || !isFinite(n) || n <= 0) return;
    out[name] = (out[name] || 0) + Math.round(n * 100) / 100;
  }
  (redline.addonLines || []).forEach((l) => push(l && l.name, l && l.amt));
  (redline.doorUpLines || []).forEach((l) => push(l && l.label, l && l.up));
  (redline.windowSellLines || []).forEach((l) => push(l && l.label, l && l.price));
  (redline.dormerSellLines || []).forEach((l) => push(l && l.label, l && l.price));
  (redline.shelfSellLines || []).forEach((l) => push(l && l.label, l && l.price));
  push(redline.porchSellName, redline.porchSell);
  push(redline.porchDeckSellName, redline.porchDeckSell);
  push(redline.sidingSellName, redline.sidingSell);
  push(redline.paintSellName, redline.paintSell);
  push(redline.heightSellName, redline.heightSell);
  push(redline.elecSellName, redline.elecSell);
  push(redline.loftSellName, redline.loftSell);
  push(redline.intSellName, redline.intSell);
  push(redline.floorSellName, redline.floorSell);
  push(redline.foundName, redline.foundSell);
  push(redline.finishSellName, redline.finishSell);
  return out;
}

/* Which comp-able names belong to which quote row. Interior finishing and the
   foundation are their own phases; everything else rolls into the shed. */
function nameList(redline, which) {
  if (!redline) return [];
  if (which === 'interior') return [redline.intSellName].filter(Boolean);
  if (which === 'foundation') return [redline.foundName, redline.finishSellName].filter(Boolean);
  const out = [];
  (redline.addonLines || []).forEach(function (l) {
    if (l && l.name && !isSitePrep(l.name)) out.push(l.name);
  });
  (redline.doorUpLines || []).forEach(function (l) { if (l && l.label) out.push(l.label); });
  (redline.windowSellLines || []).forEach(function (l) { if (l && l.label) out.push(l.label); });
  (redline.dormerSellLines || []).forEach(function (l) { if (l && l.label) out.push(l.label); });
  (redline.shelfSellLines || []).forEach(function (l) { if (l && l.label) out.push(l.label); });
  [redline.porchSellName, redline.porchDeckSellName, redline.sidingSellName,
   redline.paintSellName, redline.heightSellName, redline.elecSellName,
   redline.loftSellName, redline.floorSellName]
    .forEach(function (n) { if (n) out.push(n); });
  return out;
}

/* PRICE OVERRIDES — an adjustment {kind:'override', item, amount, note} that
   sets one line to a different price for THIS quote: the concrete pad or the
   sprinkler relocation once the site has been seen ("price may vary depending
   on conditions of the site"), or any other line on the quote. Returns
   name -> {was, amt, delta, note}; delta (was - amt) comes off the phase the
   line belongs to, exactly where a comp would. A line that is comped is free,
   and a comp wins over an override.
   A re-priced line just reads at its new price, UP OR DOWN (Nando, 7 Dec
   2026: "Change line item price should change it without it being a
   discount"). No "was" price and no discount line for it; discounts appear
   only when one is added explicitly (a comp, a staff discount, the pad
   promo). This replaces the 9 Oct 2026 rule that showed a lowered price as
   the old price plus a discount line with the staff's note. */
/* THE CONCRETE PROMO SURVIVES A RE-PRICED PAD (Nando, 9 Oct 2026: "Make the
   promo come off whatever pad price I type"). When the quote carries the pad
   promo (redline.foundPromo — quotes priced before the promo have none), the
   figure staff type for the pad is its REGULAR price and the promo still
   comes off it, never more than the typed price. Shared with the worker's
   stored effective price (index.js applyAdjustments) so the two agree. */
function padPromoOf(redline, item) {
  if (!redline || !item || item !== redline.foundName) return 0;
  const p = Number(redline.foundPromo);
  return isFinite(p) && p > 0 ? p : 0;
}
function overridePays(typed, promo) {
  const t = Math.max(0, Number(typed) || 0);
  return t - Math.min(Math.max(0, Number(promo) || 0), t);
}
function overrideMap(redline, adjustments) {
  const prices = compItemPrices(redline);
  const comped = compedMap(redline, adjustments);
  const out = {};
  (adjustments || []).forEach(function (a) {
    if (!a || a.kind !== 'override' || prices[a.item] == null || comped[a.item] != null) return;
    const amt = Math.max(0, Math.round(Number(a.amount) * 100) / 100);
    if (!isFinite(amt)) return;
    /* typed: what staff entered; regular: the line's regular price (the pad
       before its promo); amt: what the customer pays for it; promo: what the
       pad promo takes off the typed price; cut: how far staff LOWERED it
       below regular (kept for callers; no longer shown as a discount). */
    const promo = Math.min(padPromoOf(redline, a.item), amt);
    const regular = prices[a.item] + padPromoOf(redline, a.item);
    const pays = overridePays(amt, promo);
    const label = String(a.label || '').trim();
    out[a.item] = { was: prices[a.item], typed: amt, regular: regular, amt: pays, promo: promo,
                    delta: prices[a.item] - pays, cut: Math.max(0, regular - amt),
                    note: a.note || null, up: amt > regular,
                    label: (label && label !== String(a.item)) ? label : null };
  });
  return out;
}

/* 6" CONCRETE PAD UPGRADE (Nando, 4 Dec 2026): "a $900 upsell at 200 sq ft, so
   scale that down for the other sizes" = $4.50 per sq ft of the pad, whole
   dollars. An adjustment {kind:'upgrade', id:'pad6', item, sqft, rate, amount}
   written by the server from the quote itself (never typed by a client), which
   lands INSIDE the Concrete Foundation phase as its own sub-line, so it is
   taxed (7.25%) and deposited with the concrete like every other concrete
   line. Pre-tax, like every other figure in here.
   It only applies to a quote with a concrete pad that is neither comped nor
   re-priced by hand: a manual pad price (the 6" pad a staffer already typed on
   a quote) already is the upgrade, so this never stacks on top of it. */
const PAD6_ID = 'pad6';
const PAD6_RATE = 4.5;
const PAD6_LABEL = '6" concrete pad upgrade (thicker slab)';
function pad6Amount(sqft) {
  const s = Number(sqft);
  if (!isFinite(s) || s <= 0) return 0;
  return Math.round(s * PAD6_RATE);
}
function padUpgradeOf(redline, adjustments) {
  if (!redline || typeof redline !== 'object' || !redline.foundName) return null;
  const a = (adjustments || []).filter(function (x) { return x && x.kind === 'upgrade' && x.id === PAD6_ID; })[0];
  if (!a || a.item !== redline.foundName) return null;
  const prices = compItemPrices(redline);
  if (prices[a.item] == null || !/^Concrete Pad/i.test(String(a.item))) return null;
  if (compedMap(redline, adjustments)[a.item] != null) return null;
  if ((adjustments || []).some(function (x) { return x && x.kind === 'override' && x.item === a.item; })) return null;
  const amt = Math.round(Number(a.amount));
  if (!isFinite(amt) || amt <= 0) return null;
  return { amt: amt, label: PAD6_LABEL, sqft: Number(a.sqft) || null, rate: Number(a.rate) || PAD6_RATE };
}
/* The scope of work says "4" thick slab". With the upgrade it is a 6" slab:
   that one phrase changes, nothing else is claimed. */
function scopeWithPadUpgrade(text, bd) {
  const t = String(text == null ? '' : text);
  if (!bd || !bd.padUpgrade) return t;
  return t.replace(/\b4"\s*thick slab/gi, '6" thick slab');
}

/* The comped lines for this submission, as name -> amount. quote.html builds
   this in render() before calling taxBreakdown; here it is derived inside, so
   a caller cannot forget to. */
function compedMap(redline, adjustments) {
  const prices = compItemPrices(redline);
  const out = {};
  (adjustments || []).forEach(function (a) {
    if (a && a.kind === 'comp' && prices[a.item] != null) out[a.item] = prices[a.item];
  });
  return out;
}

function removalLines(redline) {
  if (!redline || !Array.isArray(redline.addonLines)) return [];
  return redline.addonLines.filter((l) => l && isSitePrep(l.name));
}
function removalTotal(redline) {
  return removalLines(redline).reduce((t, l) => t + num(l.amt), 0);
}

/* The phase rows and every total on the quote.
   Returns null for a redline it cannot read, exactly as taxBreakdown does — a
   caller that treats null as "no charge" would be a bug either way, but this
   keeps the two identical. */
/* Partner (and limited sales) incentives may ADD an allow-listed item that
   was not on the design, at its regular price, then include it free. The
   line must exist on the redline so the quote and the invoice both show it
   honestly; the matching comp then takes the same amount back off. Net
   change to the total is zero unless other adjustments also apply. */
function withIncentiveAdds(redline, adjustments) {
  if (!redline || typeof redline !== 'object') return redline;
  const extra = [];
  const have = {};
  (redline.addonLines || []).forEach(function (l) { if (l && l.name) have[l.name] = true; });
  (adjustments || []).forEach(function (a) {
    if (!a || a.kind !== 'comp' || !a.add || !a.item) return;
    if (have[a.item]) return;
    const amt = Math.round((Number(a.amount) || 0) * 100) / 100;
    if (!(amt > 0)) return;
    have[a.item] = true;
    extra.push({ name: a.item, amt: amt, incentiveAdd: true });
  });
  if (!extra.length) return redline;
  return Object.assign({}, redline, { addonLines: (redline.addonLines || []).concat(extra) });
}

function quoteLines(redline, adjustments, opts) {
  if (!redline || typeof redline !== 'object') return null;
  const rl = withIncentiveAdds(redline, adjustments);
  /* Fixed-dollar discounts at their sheet value (Nando, 12 Oct 2026), only
     on redlines stamped discountsAtSheet; every quote priced before (and
     Lee O'Shields, grandfathered) keeps the old uniform markup. */
  if (rl.discountsAtSheet && cardUpliftOf(rl)) return sheetDiscountLines(rl, adjustments, opts);
  return withCardPrice(rl, quoteLinesCore(rl, adjustments, opts));
}
/* SP-67 AUTO PHASE LAYOUT FOR ADD-ON QUOTES (Nando, 11 Dec 2026, about #119:
   "All future quotes should look like that").

   An add-on quote with no hand-set redline.addonPhaseTitle / redline.phaseDetails
   (those still win, untouched) reads one phase per item in build order
   (SP-69): Electrical, Loft, Insulation, interior finishing (drywall, mud &
   paint), then Flooring last, each with a clear
   title, small unpriced bullets, and its price shown once.

   ADDON_COPY is the ONE place the bullet wording lives, and every line in it is
   confirmed copy, never invented:
     - flooring tiers: the designer's own customer-facing option text
       (Shed-Pro-Website designer.html FLOOR_TIERS: "Includes baseboard and door
       transition" etc.), plus the label's own spec (tier name, sq ft) and the
       colour name from the build spec (worker/buildspec.js SPEC_FLOOR_COLOR);
     - "Installation labor included" for flooring and for insulation: Nando,
       10 Dec 2026 ("yes both prices include labor already");
     - insulation is "R-19 insulation with vapor barrier": Nando, 10 Dec 2026
       ("r19 insulation");
     - electrical: the package's own includes list already on the quote.
   An item with no confirmed copy (loft, drywall & paint, spray foam, ...) gets
   its title and no bullets. */
const ADDON_FLOOR_TIERS = {
  'premium luxury vinyl plank': ['Thicker planks with a heavy-duty wear layer and a quieter, more solid feel underfoot', 'Includes baseboard and door transition'],
  'luxury vinyl plank': ['Waterproof rigid-core planks with a real wood look, built for hot summers and freezing winters', 'Includes baseboard and door transition']
};
/* Same names the designer's picker shows (worker/buildspec.js SPEC_FLOOR_COLOR);
   a test keeps the two in step. */
const ADDON_FLOOR_COLORS = { natural: 'Natural Oak', blonde: 'Light Oak', greige: 'Warm Greige', brown: 'Deep Brown' };
const ADDON_LABOR = 'Installation labor included';
const ADDON_INSULATION = ['R-19 insulation with vapor barrier', ADDON_LABOR];

/* The items an add-on quote splits out into their own phases, in the order
   they read. Pure: names and amounts straight off the redline. */
function addonAutoItems(redline) {
  const items = [];
  const nm = function (v) { return typeof v === 'string' ? v.trim() : ''; };
  if (num(redline.elecSell) > 0 && nm(redline.elecSellName)) {
    items.push({ key: 'elec', kind: 'addon_elec', name: redline.elecSellName, amt: num(redline.elecSell), fallback: redline.elecSellName,
      details: Array.isArray(redline.elecIncludes) ? redline.elecIncludes.filter(function (t) { return typeof t === 'string' && t.trim(); }) : [] });
  }
  if (num(redline.loftSell) > 0 && nm(redline.loftSellName)) {
    items.push({ key: 'loft', kind: 'addon_loft', name: redline.loftSellName, amt: num(redline.loftSell), fallback: redline.loftSellName, details: [] });
  }
  (redline.addonLines || []).forEach(function (l) {
    if (l && /^insulation$/i.test(nm(l.name)) && num(l.amt) > 0) {
      items.push({ key: 'insulationLine', kind: 'addon_insulation', name: l.name, amt: num(l.amt), fallback: 'Insulation', details: ADDON_INSULATION.slice() });
    }
  });
  if (num(redline.floorSell) > 0 && nm(redline.floorSellName)) {
    const m = /^Flooring\s*\u2014\s*(.+?)\s*\(([\d,.]+)\s*sq ft\)\s*$/i.exec(redline.floorSellName);
    const details = [];
    if (m) {
      details.push(m[1] + ', ' + m[2] + ' sq ft');
      const col = redline.addonSpec && ADDON_FLOOR_COLORS[redline.addonSpec.floorColor];
      if (col) details.push('Color: ' + col);
      (ADDON_FLOOR_TIERS[m[1].toLowerCase()] || []).forEach(function (t) { details.push(t); });
      details.push(ADDON_LABOR);
    }
    items.push({ key: 'floor', kind: 'addon_floor', name: redline.floorSellName, amt: num(redline.floorSell), fallback: 'Flooring', details: details });
  }
  return items;
}
/* Bullets for the interior-finishing phase. Insulation is confirmed (R-19 with
   vapor barrier); "installation labor included" is confirmed for insulation
   only, so a phase that also carries drywall, mud or paint says R-19 and
   nothing about labor. Spray foam and drywall/paint wording are gaps. */
function addonInteriorDetails(name) {
  const n = String(name || '');
  if (!/insulation/i.test(n) || /spray\s*foam/i.test(n)) return [];
  return /drywall|mud|paint/i.test(n) ? [ADDON_INSULATION[0]] : ADDON_INSULATION.slice();
}

function quoteLinesCore(redline, adjustments, opts) {
  const COMPED = compedMap(redline, adjustments);
  const OVR = overrideMap(redline, adjustments);
  const ADJUSTMENTS = adjustments || [];
  const PADUP = padUpgradeOf(redline, adjustments);

  /* A staff-edited name on an override is what the customer should see on
     the quote and the PDF. The priced key stays the original item name, so
     a rename never breaks matching. A reason-only note is not a name. */
  function shownName(item, fallback) {
    const lab = item && OVR[item] && OVR[item].label;
    return lab || fallback || item;
  }

  /* How much of a given row is being comped, so the reduction lands on the
     phase the item actually belongs to rather than being lopped off the
     bottom line. */
  function compedIn(names) {
    let t = 0;
    names.forEach(function (n) {
      if (n && COMPED[n] != null) t += COMPED[n];
      else if (n && OVR[n]) t += OVR[n].delta;   // an override moves the same phase
    });
    return t;
  }
  /* The comps, named, for the Discounts section. A line price staff changed
     (up or down) is not a discount: it is simply the line's price, with no
     trace of what it was (Nando, 7 Dec 2026). */
  function compsIn(names) {
    const out = [];
    names.forEach(function (n) {
      if (n && COMPED[n] != null && COMPED[n] > 0) out.push({ label: shownName(n, n) + ' \u2014 included free', amt: COMPED[n], kind: 'comp', item: n });
    });
    return out;
  }
  /* What a line shows at its "regular" price: its own price, or the price
     staff set for it, up or down (never the old one). */
  function regularOf(name, amt) {
    const o = name && OVR[name];
    return o ? o.typed : num(amt);
  }
  /* Rows a comp wiped out entirely (a free concrete pad): no phase, no
     money, but the item is still shown at its regular price with the comp
     among the discounts, so the page still adds up. Display only. */
  const freeRows = [];
  function discountsFor(row, names, label, kind, before) {
    const comps = (before || []).concat(compsIn(names));
    if (row) {
      row.discounts = (row.discounts || []).concat(comps);
    } else if (comps.length) {
      const amt = comps.reduce(function (t, c) { return t + c.amt; }, 0);
      freeRows.push({ label: label, kind: kind, regularAmt: amt, discounts: comps });
    }
  }

  /* Everything about the shed itself is rolled into one "Shed" line; only
     foundation and interior finishing are broken out.

     This sum has to account for EVERY sell field the engine adds into
     customerPrice. A field the engine charges for and this list omits is money
     the quote silently fails to bill — paintSell was missing here for exactly
     that reason, and it is on almost every shed. worker/quotepage.test.mjs
     checks this sum against the engine. */
  const shedTotal = num(redline.marginPrice)
    + sumLines(redline.doorUpLines, 'up')
    + sumLines(redline.windowSellLines, 'price')
    + sumLines(redline.dormerSellLines, 'price')
    + num(redline.porchSell)
    + num(redline.porchDeckSell)
    + num(redline.sidingSell)
    + num(redline.paintSell)
    + num(redline.laborSell)
    + num(redline.heightSell)
    + num(redline.elecSell)
    + num(redline.floorSell)
    + num(redline.loftSell)
    + sumLines(redline.shelfSellLines, 'price')
    + sumLines(redline.addonLines, 'amt')
    - removalTotal(redline)
    - compedIn(nameList(redline, 'shed'));

  /* Build order matches how the job is actually run and billed: concrete goes
     in first, then the shed, then interior finishing — each its own phase.
     Phase numbers are assigned from position after the rows are built, because
     removal is added at the FRONT when it applies. */
  /* Each row carries its KIND (clearance / foundation / shed / interior) so two
     builds billed together can match concrete with concrete and shed with shed
     even when one has a site-clearance phase in front and its numbers shift. */
  const rows = [];
  function add(label, amt) {
    if (!label || !amt) return null;
    const row = { label: label, amt: Number(amt) };
    rows.push(row);
    return row;
  }

  const removal = removalLines(redline);
  if (removal.length) {
    const rTotal = removalTotal(redline) - compedIn(removal.map((l) => l.name));
    /* Two removals have always read "Site Clearance"; with sprinkler work in
       the mix it is more than clearing, so it reads "Site Prep". */
    const multiName = removal.some((l) => REMOVAL_NAMES.indexOf(l.name) === -1) ? 'Site Prep' : 'Site Clearance';
    const rRow = add(removal.length > 1 ? multiName : shownName(removal[0].name, removal[0].name), rTotal);
    if (rRow) rRow.kind = 'clearance';
    if (rRow) {
      /* A price staff set after seeing the site is no longer an estimate. */
      rRow.estimate = removal.some((l) => !REMOVAL_NAMES.includes(l.name) && !OVR[l.name]);
    }
    if (rRow && removal.length > 1) {
      rRow.subLines = removal.map((l) => ({ label: shownName(l.name, l.name), amt: num(l.amt) - (OVR[l.name] ? OVR[l.name].delta : 0) }));
      rRow.regularSubLines = removal.map((l) => ({ label: shownName(l.name, l.name), amt: regularOf(l.name, l.amt) }));
    }
    discountsFor(rRow, removal.map((l) => l.name), removal.length > 1 ? multiName : removal[0].name, 'clearance');
  }

  /* The pad spec (4" poured slab) belongs on every quote regardless of when its
     redline snapshot was taken, so it is added at display time rather than
     depending on redline.foundName having been generated with it baked in. */
  let foundLabel = redline.foundName || 'Concrete';
  if (OVR[redline.foundName] && OVR[redline.foundName].label) {
    foundLabel = OVR[redline.foundName].label;
  } else if (foundLabel.indexOf('Concrete Pad') === 0 && foundLabel.indexOf('4"') === -1) {
    foundLabel = foundLabel.replace('Concrete Pad', 'Concrete Pad (4" slab)');
  }
  /* A stain priced on its own line (redlines from 12 Oct 2026 on) shares the
     pad's phase: the row is "Concrete Foundation" and the pad and the stain
     are its two lines. Older redlines have the stain inside foundSell and
     read exactly as before. */
  const hasFinish = !!(redline.finishSellName && num(redline.finishSell) > 0);
  const padLabel = foundLabel;
  /* A coat over the customer's own slab (foundation 'existing') has no pad
     line beside it: the row is just the coat, under its own name. */
  const coatOnly = hasFinish && !(num(redline.foundSell) > 0) && !redline.foundName;
  /* The pad upgrade is its own line in the concrete phase, so the phase reads
     "Concrete Foundation" with the pad and the upgrade (and any stain) under it. */
  const hasUp = !!(PADUP && !coatOnly);
  if (hasFinish) foundLabel = coatOnly ? shownName(redline.finishSellName, redline.finishSellName) : 'Concrete Foundation';
  else if (hasUp) foundLabel = 'Concrete Foundation';
  /* Folded into the Shed phase (Nando, 23 Oct 2026): no pad to pour, so the
     coat is a Shed sub-line with no phase or deposit of its own. */
  const coatAmt = coatOnly ? num(redline.finishSell) - compedIn(nameList(redline, 'foundation')) : 0;
  const foundRow = coatOnly ? null : add(foundLabel, num(redline.foundSell) + (hasFinish ? num(redline.finishSell) : 0) + (hasUp ? PADUP.amt : 0) - compedIn(nameList(redline, 'foundation')));
  if (foundRow) foundRow.kind = 'foundation';
  if (foundRow && (hasFinish || hasUp) && !coatOnly) {
    const padOvr = OVR[redline.foundName];
    const padNet = num(redline.foundSell) - (COMPED[redline.foundName] || 0) - (padOvr ? padOvr.delta : 0);
    const finNet = hasFinish ? num(redline.finishSell) - (COMPED[redline.finishSellName] || 0) - (OVR[redline.finishSellName] ? OVR[redline.finishSellName].delta : 0) : 0;
    const upLine = hasUp ? [{ label: PADUP.label, amt: PADUP.amt, includes: null }] : [];
    /* Regular: the pad before its promo (the promo is a discount line). */
    const padReg = padOvr ? padOvr.typed : num(redline.foundSell) + num(redline.foundPromo);
    /* Stripe's memo is 500 characters; this row reads as one line there. */
    foundRow.memoCompact = true;
    const stainNet = hasFinish ? [{ label: shownName(redline.finishSellName, redline.finishSellName), amt: finNet, includes: null, memoLabel: 'Concrete Floor Stain (2 coats)' }] : [];
    const stainReg = hasFinish ? [{ label: shownName(redline.finishSellName, redline.finishSellName), amt: regularOf(redline.finishSellName, redline.finishSell), includes: null, memoLabel: 'Concrete Floor Stain (2 coats)' }] : [];
    foundRow.subLines = [{ label: padLabel, amt: padNet, includes: null }].concat(upLine, stainNet).filter(function (l) { return l.amt; });
    foundRow.regularSubLines = [{ label: padLabel, amt: padReg, includes: null }].concat(upLine, stainReg);
  }
  /* A promo on the pad: the row's amount is already what they pay; this is
     only so the page can show the list price struck through and the promo
     as its own line. A comped pad has no row, so nothing to show. */
  /* Concrete is an estimate (site conditions); the quote says so beside it. */
  const foundOvr = OVR[redline.foundName];
  if (foundRow && /^Concrete/i.test(foundLabel) && !foundOvr && !coatOnly) foundRow.estimate = true;
  /* Overridden: the staff figure is the price, up or down, so the row is
     just its new price (Nando, 7 Dec 2026). */
  /* Re-priced, the promo still comes off the typed price (padPromoOf). */
  const padPromo = foundOvr ? foundOvr.promo : num(redline.foundPromo);
  const promoDisc = (COMPED[redline.foundName] == null && padPromo > 0)
    ? [{ label: redline.foundPromoName || 'Concrete pad promo', amt: padPromo, kind: 'promo' }] : [];
  if (foundRow && promoDisc.length) {
    foundRow.listAmt = foundRow.amt + padPromo;
    foundRow.promo = { label: promoDisc[0].label, amt: padPromo };
  }
  if (!coatOnly) discountsFor(foundRow, nameList(redline, 'foundation'), foundLabel, 'foundation', promoDisc);
  let travelTotal = 0;
  const travelLines = [];
  ADJUSTMENTS.forEach(function (a) {
    const t = travelAmount(a);
    if (t > 0) { travelTotal += t; travelLines.push({ label: travelLabel(a), amt: t }); }
  });
  /* SP-44: an upsell add-on's redline holds only the added items, so its
     shed row is the add-ons, not the shed. */
  /* SP-62: a per-quote title for the add-on's shed phase
     (redline.addonPhaseTitle, e.g. "Interior Finishing"), so one add-on quote
     can name what it charges for without renaming every add-on quote. Blank
     or absent: "Add-ons to your shed", exactly as before. */
  const addonTitleSet = !!(redline.addonOf && typeof redline.addonPhaseTitle === 'string' && redline.addonPhaseTitle.trim());
  const addonTitle = addonTitleSet ? redline.addonPhaseTitle.trim() : 'Add-ons to your shed';
  /* SP-67: no hand-set title or bullets on an add-on quote: one phase per
     item (see ADDON_COPY above). Anything hand-set, any non-add-on quote, and
     any quote with travel or a coat-only slab keeps the layout it always had. */
  const hasPhaseDetails = !!(redline.phaseDetails && typeof redline.phaseDetails === 'object' && !Array.isArray(redline.phaseDetails) && Object.keys(redline.phaseDetails).length);
  const autoOn = !!(redline.addonOf && !addonTitleSet && !hasPhaseDetails && travelTotal === 0 && !coatOnly);
  const autoItems = autoOn ? addonAutoItems(redline) : [];
  const autoNames = {};
  let autoNet = 0;
  autoItems.forEach(function (it) {
    it.net = it.amt - compedIn([it.name]);
    autoNames[it.name] = true;
    autoNet += it.net;
  });
  const shedRow = add(redline.addonOf ? addonTitle : 'Shed' + (redline.baseSheetLabel ? ' (' + shedStyleName(redline.baseSheetLabel) + ')' : ''), shedTotal - autoNet + travelTotal + coatAmt);
  if (shedRow) shedRow.kind = 'shed';
  function addAutoItem(it) {
    it.row = add(shownName(it.name, it.fallback), it.net);
    if (it.row) {
      it.row.kind = it.kind;
      if (it.details.length) it.row.details = it.details.slice();
    }
    discountsFor(it.row, [it.name], shownName(it.name, it.fallback), it.kind);
  }
  /* SP-69 (Nando, 11 Dec 2026: "insulation should come before drywall flooring
     etc"): build sequence. Electrical, loft, insulation, then the interior
     finishing row (drywall, mud & paint), then flooring last. */
  autoItems.filter(function (it) { return it.kind !== 'addon_floor'; }).forEach(addAutoItem);
  const intRow = add(shownName(redline.intSellName, redline.intSellName || 'Interior Finishing'), num(redline.intSell) - compedIn(nameList(redline, 'interior')));
  if (intRow) intRow.kind = 'interior';
  autoItems.filter(function (it) { return it.kind === 'addon_floor'; }).forEach(addAutoItem);
  if (intRow && autoOn) { const d = addonInteriorDetails(shownName(redline.intSellName, redline.intSellName)); if (d.length) intRow.details = d; }
  discountsFor(shedRow, nameList(redline, 'shed').filter(function (n) { return !autoNames[n]; }).concat(coatOnly ? nameList(redline, 'foundation') : []), 'Shed', 'shed');
  discountsFor(intRow, nameList(redline, 'interior'), shownName(redline.intSellName, redline.intSellName || 'Interior Finishing'), 'interior');

  /* Electrical and flooring are still billed and deposited as part of the Shed
     phase (their dollars stay inside shedTotal) — these just break them out so
     the customer can see what the package costs, without changing the
     invoicing or deposit schedule. Appended rather than assigned: electrical
     used to claim this slot outright, so anything added alongside it silently
     replaced it. */
  function shedSubLine(amt, label, includes, regularAmt) {
    if (!shedRow) return;
    const inc = Array.isArray(includes) ? includes : null;
    /* regularSubLines: the same list at REGULAR prices — a comped item at
       what it costs, its comp listed with the discounts. What the quote and
       the invoices show; subLines (net) is kept for the tracker. */
    const reg = regularAmt == null ? amt : regularAmt;
    if (reg) (shedRow.regularSubLines = shedRow.regularSubLines || []).push({ label: label, amt: num(reg), includes: inc });
    if (!amt) return;
    (shedRow.subLines = shedRow.subLines || []).push({
      label: label, amt: num(amt),
      includes: inc
    });
  }
  /* Each is net of anything comped on it, because a comped line is already
     listed under "Included at No Charge" — charging for it here and crediting
     it there would show the customer the same item twice at two prices. */
  function shedItem(label, amt, includes) {
    if (!label) return;
    const ovr = OVR[label] ? OVR[label].delta : 0;
    shedSubLine(num(amt) - (COMPED[label] || 0) - ovr, shownName(label, label), includes || null, regularOf(label, amt));
  }
  function leadTimeIncludes(l) {
    if (l && Array.isArray(l.includes) && l.includes.length) return l.includes;
    var note = l && l.note;
    return note ? [note] : null;
  }
  function shedItemsFrom(lines, nameKey, amtKey) {
    (lines || []).forEach(function (l) {
      if (!l || isSitePrep(l[nameKey])) return;   // its own phase
      if (autoNames[l[nameKey]]) return;          // SP-67: split into its own phase
      shedItem(l[nameKey], l[amtKey], leadTimeIncludes(l));
    });
  }

  /* Build labour is INSIDE this number, not a line of its own. Added whole,
     with no comp subtracted, deliberately: labour is not in the compable set,
     and shedTotal above adds laborSell with no comp handling either. Netting a
     comp off here alone would drop Base Shed without dropping the phase total
     it has to add up to. */
  shedSubLine(num(redline.marginPrice) + num(redline.laborSell), 'Base Shed', BASE_SHED_INCLUDES);
  shedItem(redline.heightSellName, redline.heightSell);
  shedItem(redline.sidingSellName, redline.sidingSell);
  shedItem(redline.paintSellName, redline.paintSell);
  shedItem(redline.porchSellName, redline.porchSell);
  shedItem(redline.porchDeckSellName, redline.porchDeckSell);
  shedItemsFrom(redline.doorUpLines, 'label', 'up');
  shedItemsFrom(redline.windowSellLines, 'label', 'price');
  shedItemsFrom(redline.dormerSellLines, 'label', 'price');
  if (!autoNames[redline.loftSellName]) shedItem(redline.loftSellName, redline.loftSell);
  shedItemsFrom(redline.shelfSellLines, 'label', 'price');
  shedItemsFrom(redline.addonLines, 'name', 'amt');

  if (coatOnly) shedItem(redline.finishSellName, redline.finishSell);
  if (!autoNames[redline.elecSellName]) shedSubLine(redline.elecSell, shownName(redline.elecSellName, redline.elecSellName || 'Electrical'), redline.elecIncludes);
  if (!autoNames[redline.floorSellName]) shedSubLine(redline.floorSell, shownName(redline.floorSellName, redline.floorSellName || 'Flooring'));
  travelLines.forEach(function (t) { shedSubLine(t.amt, t.label); });

  /* SP-62: an add-on quote that names its phase (redline.addonPhaseTitle) and
     has exactly one line in it would print the same price twice, once on the
     phase and again on the indented line under it. The phase title already
     says what it is, so that lone line is dropped; the phase keeps its price,
     deposit and invoice line. Only quotes that set addonPhaseTitle, and only
     when the line IS the whole phase, so no other quote changes. */
  if (shedRow && (addonTitleSet || autoOn) && shedRow.subLines && shedRow.subLines.length === 1) {
    const only = (shedRow.regularSubLines && shedRow.regularSubLines[0]) || shedRow.subLines[0];
    if (!(only.includes && only.includes.length) && Math.abs(num(only.amt) - shedRow.amt) < 0.005) {
      /* SP-67: with no hand-set title the phase is named after its one item. */
      if (autoOn && only.label) shedRow.label = only.label;
      delete shedRow.subLines;
      delete shedRow.regularSubLines;
    }
  }

  /* SP-62: optional per-phase description bullets (Nando, 10 Dec 2026: "Include
     more details though about what they're getting"). redline.phaseDetails is
     { shed: [...], interior: [...], foundation: [...], clearance: [...] }; each
     list is shown as small unpriced text under that phase on the quote, the
     PDF and the invoice memo. Display only: no amount changes. Absent: nothing
     is added, so every other quote renders exactly as before. */
  const PD = redline.phaseDetails;
  if (PD && typeof PD === 'object' && !Array.isArray(PD)) {
    rows.forEach(function (r) {
      const list = PD[r.kind];
      if (!Array.isArray(list)) return;
      const clean = list.filter(function (t) { return typeof t === 'string' && t.trim(); }).map(function (t) { return t.trim(); });
      if (clean.length) r.details = clean;
    });
  }

  if (!rows.length) return null;
  rows.forEach(function (r, i) {
    r.phase = i + 1;
    r.label = 'Phase ' + r.phase + ' — ' + r.label;
  });
  rows.forEach(function (r) {
    r.tax = r.amt * TAX_RATE;
    r.total = r.amt + r.tax;
    r.depositRate = depositRateForPhase(r.phase, opts);
    r.deposit = r.total * r.depositRate;
  });
  const subtotal = rows.reduce((t, r) => t + r.amt, 0);
  const percentBase = subtotal - travelTotal;

  /* Percentages and flat amounts, applied BEFORE tax because tax is owed on
     what they actually pay, and scaled through the per-phase deposits by the
     same ratio — a discount that reduced the total but not the deposits would
     have them paying a bigger share up front for a cheaper shed.
     Comps are already gone by this point: they were removed from their own
     phase rows above, which is what makes the percentage land on the post-comp
     figure without any extra arithmetic here. */
  let percentAdjust = 0, amountAdjust = 0, untaxedAdjust = 0;
  ADJUSTMENTS.forEach(function (a) {
    if (!a) return;
    const v = Number(a.value);
    if (a.kind === 'percent' && isFinite(v)) percentAdjust += percentBase * (v / 100);
    else if (a.kind === 'amount' && isFinite(v)) {
      /* taxable !== false is the historical default: every amount
         adjustment is taxed. An explicit taxable:false (SP-51 line items)
         is added after tax and is not in the tax base or the phase ratio. */
      if (a.taxable === false) untaxedAdjust += v;
      else amountAdjust += v;
    }
  });
  const adjust = percentAdjust + amountAdjust;
  let adjustedSubtotal = subtotal + adjust;
  if (adjustedSubtotal < 0) adjustedSubtotal = 0;
  const ratio = subtotal > 0 ? (adjustedSubtotal / subtotal) : 1;
  if (adjust) {
    rows.forEach(function (r) {
      r.tax = r.amt * ratio * TAX_RATE;
      r.total = r.amt * ratio + r.tax;
      r.depositRate = depositRateForPhase(r.phase, opts);
    r.deposit = r.total * r.depositRate;
    });
  }

  /* SP-68D: A CHARGE PINNED TO ONE PHASE (Nando, 11 Dec 2026: "The 4000 needs
     to be under phase 1 since it's part of the concrete work"). A taxable
     amount charge carrying `phase: N` is taken back out of the spread above
     and added, with its tax, to phase N only, so that phase's total and
     deposit carry all of it and the other phases are what they would be
     without it. The job total, tax and deposit total do not change. A charge
     naming a phase this quote does not have stays spread, as before. Only
     quotes with such a charge are affected. */
  const pinnedCharges = [];
  ADJUSTMENTS.forEach(function (a) {
    if (!a || a.kind !== 'amount' || a.phase == null || a.taxable === false) return;
    const v = Number(a.value), ph = Number(a.phase);
    if (!(v > 0) || !isFinite(ph)) return;
    const row = rows.find(function (r) { return Number(r.phase) === ph; });
    if (!row) return;
    pinnedCharges.push({ row: row, amt: v, label: a.note || 'Adjustment' });
  });
  if (pinnedCharges.length) {
    const pinnedTotal = pinnedCharges.reduce(function (t, p) { return t + p.amt; }, 0);
    const spreadSubtotal = adjustedSubtotal - pinnedTotal;
    const spreadRatio = subtotal > 0 ? (spreadSubtotal / subtotal) : 1;
    rows.forEach(function (r) {
      const extra = pinnedCharges.filter(function (p) { return p.row === r; }).reduce(function (t, p) { return t + p.amt; }, 0);
      const base = r.amt * spreadRatio + extra;
      r.tax = base * TAX_RATE;
      r.total = base + r.tax;
      r.depositRate = depositRateForPhase(r.phase, opts);
      r.deposit = r.total * r.depositRate;
      if (extra) r.phaseCharges = pinnedCharges.filter(function (p) { return p.row === r; })
        .map(function (p) { return { label: p.label, amt: p.amt }; });
    });
  }

  const tax = adjustedSubtotal * TAX_RATE;
  /* Untaxed additions are not a phase, but they still follow the job's
     deposit rate so remaining-balance maths stay honest. Absent on every
     quote that has no taxable:false adjustment. */
  const untaxedDeposit = untaxedAdjust * depositRateForPhase(1, opts);
  const depositTotal = rows.reduce((t, r) => t + r.deposit, 0) + untaxedDeposit;

  /* ── DISCOUNTS, LISTED LAST (Nando, 9 Oct 2026: "make sure discounts go at
     the very end"). DISPLAY ONLY: nothing above is changed by any of this.
     Every row is shown at its REGULAR price (before promo and comps), and
     every discount — the pad promo, each item included free, each staff
     discount — is its own line in one Discounts section, after any added
     charges and BEFORE tax, because tax is owed on what they actually pay:

       regularSubtotal + charges - discountTotal = adjustedSubtotal

     The discounts still reduce the phase they belong to (r.amt is unchanged),
     which is what the deposits and phase bills are worked from; each row
     carries what came off it (regularTotal - total, tax included) so a phase
     bill can show its own discounts at the end too. */
  const adjDiscounts = [], charges = [];
  /* A PRICE RISE IS NOT SHOWN AS ONE (Nando, 9 Oct 2026: "If I edit line
     pricing and up the price, don't show the original price just change it").
     An adjustment that raises the price with no note saying what it buys is
     a plain rise: folded into the phase lines (fold), so the quote just reads
     at the higher prices. One WITH a note is something they are buying
     (custom glass, removing an old shed, a greenhouse fan, long-haul
     delivery) and keeps its own line, named by its note (charges). */
  let foldTotal = 0;
  ADJUSTMENTS.forEach(function (a) {
    if (!a) return;
    const v = Number(a.value);
    if (!isFinite(v) || !v) return;
    let amt, label;
    if (a.kind === 'percent') {
      amt = percentBase * (v / 100);
      label = (a.note || (v < 0 ? 'Discount' : 'Adjustment')) + ' (' + Math.abs(v) + '%)';
    } else if (a.kind === 'amount') {
      amt = v;
      label = a.note || (v < 0 ? 'Discount' : 'Adjustment');
    } else return;
    if (amt < 0) adjDiscounts.push({ label: label, amt: -amt, kind: a.kind === 'percent' ? 'percent' : 'amount', taxable: a.kind === 'amount' ? a.taxable !== false : true });
    else if (amt > 0 && !String(a.note || '').trim() && a.taxable !== false) foldTotal += amt;
    else if (amt > 0) {
      const c = { label: label, amt: amt, kind: a.kind === 'percent' ? 'percent' : 'amount', taxable: a.kind === 'amount' ? a.taxable !== false : true };
      /* SP-68D: a charge pinned to a phase is listed under that phase. */
      if (a.kind === 'amount' && pinnedCharges.some(function (p) { return p.label === c.label && Math.abs(p.amt - amt) < 1e-9; })) {
        c.phase = pinnedCharges.find(function (p) { return p.label === c.label && Math.abs(p.amt - amt) < 1e-9; }).row.phase;
      }
      charges.push(c);
    }
  });
  /* The folded rise spread over the phases in cents, by the share of
     each phase in what a percentage is worked out on (travel excluded), so
     the lines still add up to the cent. Display only: r.amt, the deposits and
     every total are untouched. */
  (function () {
    rows.forEach(function (r) { r.foldAmt = 0; });
    const want = Math.round(foldTotal * 100);
    if (want <= 0) return;
    const w = rows.map(function (r) { return Math.max(0, r.amt - (r.kind === 'shed' ? travelTotal : 0)); });
    let W = w.reduce(function (t, x) { return t + x; }, 0);
    if (W <= 0) { rows.forEach(function (r, i) { w[i] = Math.max(0, r.amt); }); W = w.reduce(function (t, x) { return t + x; }, 0); }
    if (W <= 0) return;
    const raw = w.map(function (x) { return want * x / W; });
    const c = raw.map(Math.floor);
    let left = want - c.reduce(function (t, x) { return t + x; }, 0);
    raw.map(function (x, i) { return [x - c[i], i]; }).sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; })
      .forEach(function (p) { if (left > 0) { c[p[1]]++; left--; } });
    rows.forEach(function (r, i) { r.foldAmt = c[i] / 100; });
    /* Any fraction of a cent (a percentage) rides on the largest share, so
       regular prices + charges - discounts is still the subtotal exactly. */
    let big = 0; c.forEach(function (x, i) { if (x > c[big]) big = i; });
    rows[big].foldAmt += foldTotal - want / 100;
  })();
  /* Of a net-negative adjustment, how much came off each phase: the same
     ratio the deposits were scaled by. A net increase is a charge, not a
     discount, and stays inside the phase figures exactly as before. */
  rows.forEach(function (r) {
    r.discounts = (r.discounts || []).map(function (d) { return Object.assign({ phase: r.phase }, d); });
    const own = r.discounts.reduce(function (t, d) { return t + d.amt; }, 0);
    r.regularAmt = r.amt + own + r.foldAmt;
    const share = ratio < 1 ? r.amt * (1 - ratio) : 0;
    r.discountTotal = (own + share) * (1 + TAX_RATE);
    r.regularTotal = r.total + r.discountTotal;
    r.regularDeposit = r.regularTotal * depositRateForPhase(r.phase, opts);
    r.discountNames = r.discounts.map(function (d) { return d.label; })
      .concat(share > 0 ? adjDiscounts.map(function (d) { return d.label; }) : []);
    if (!r.regularSubLines && r.subLines) r.regularSubLines = r.subLines.map(function (l) { return Object.assign({}, l); });
    /* A folded rise is in each item's price too, so the items still add up
       to their phase: every line just reads at the new price. */
    if (r.foldAmt && r.regularSubLines && r.regularSubLines.length) {
      const subs = r.regularSubLines.filter(function (l) { return num(l.amt) > 0 && !/^Travel/i.test(l.label || ''); });
      const W = subs.reduce(function (t, l) { return t + num(l.amt); }, 0);
      if (W > 0) {
        const want = Math.round(r.foldAmt * 100);
        const raw = subs.map(function (l) { return want * num(l.amt) / W; });
        const c = raw.map(Math.floor);
        let left = want - c.reduce(function (t, x) { return t + x; }, 0);
        raw.map(function (x, i) { return [x - c[i], i]; }).sort(function (x, y) { return y[0] - x[0] || x[1] - y[1]; })
          .forEach(function (q) { if (left > 0) { c[q[1]]++; left--; } });
        let big = 0; c.forEach(function (x, i) { if (x > c[big]) big = i; });
        r.regularSubLines = r.regularSubLines.map(function (l) {
          const i = subs.indexOf(l);
          return i < 0 ? l : Object.assign({}, l, { amt: num(l.amt) + c[i] / 100 + (i === big ? r.foldAmt - want / 100 : 0) });
        });
      }
    }
  });
  const discounts = [];
  rows.forEach(function (r) { r.discounts.forEach(function (d) { discounts.push(d); }); });
  freeRows.forEach(function (f) { f.discounts.forEach(function (d) { discounts.push(Object.assign({ phase: null }, d)); }); });
  adjDiscounts.forEach(function (d) { discounts.push(Object.assign({ phase: null }, d)); });
  const regularSubtotal = rows.reduce(function (t, r) { return t + r.regularAmt; }, 0)
    + freeRows.reduce(function (t, f) { return t + f.regularAmt; }, 0);
  /* THE "BEFORE / YOU SAVE" FIGURES COUNT EVERY DISCOUNT (Nando, 9 Oct 2026:
     "yes count them all"): the pad promo, items included free and staff
     discounts alike, so "You save" is the Discounts section's total with tax
     on it, and before - save = Total Due to the cent. The before figure is
     the job at regular prices plus anything added. The cash, check & bank
     transfer discount is NOT in it: it depends on how they pay, and has its
     own box and its own "You save". A quote with no discount at all keeps the
     old figures (a price rise still shows what it was before the rise). */
  const chargeTotal = charges.reduce(function (t, c) { return t + (c.taxable === false ? 0 : c.amt); }, 0);
  const untaxedChargeTotal = charges.reduce(function (t, c) { return t + (c.taxable === false ? c.amt : 0); }, 0);
  /* regularSubtotal already carries any folded rise, so this is the same
     figure as before the fold. Untaxed charges sit outside the tax
     multiplier so Total Due still equals before - save to the cent. */
  const totalBefore = discounts.length
    ? (regularSubtotal + chargeTotal) * (1 + TAX_RATE) + untaxedChargeTotal
    : subtotal * (1 + TAX_RATE) + Math.max(0, untaxedAdjust);
  /* Clamped like the total: a discount bigger than the shed never reports a
     saving larger than the price. */
  const savings = discounts.length
    ? Math.max(0, totalBefore - (adjustedSubtotal + tax + untaxedAdjust))
    : Math.max(0, subtotal - adjustedSubtotal) * (1 + TAX_RATE);
  return ({
    rows: rows,
    subtotal: subtotal,
    /* What a percentage adjustment is a percentage OF: the subtotal less any
       travel surcharge. Equal to subtotal on every quote without one. */
    percentBase: percentBase,
    travel: travelTotal,
    adjust: adjust,
    percentAdjust: percentAdjust,
    amountAdjust: amountAdjust,
    untaxedAdjust: untaxedAdjust,
    adjustedSubtotal: adjustedSubtotal,
    tax: tax,
    total: adjustedSubtotal + tax + untaxedAdjust,
    /* Tax-inclusive so they sit beside the Total Due figure and subtract to it
       exactly. Derived from adjustedSubtotal rather than from `adjust`, because
       adjustedSubtotal is clamped at zero — a discount bigger than the shed
       would otherwise report a saving larger than the price. */
    totalBefore: totalBefore,
    savings: savings,
    depositTotal: depositTotal,
    /* Display only — see DISCOUNTS, LISTED LAST above. */
    regularSubtotal: regularSubtotal,
    freeRows: freeRows,
    /* PRICE TBD items (see WINDOW_PRICE_TBD in pricing.js): listed, never
       priced, never in any phase, subtotal, tax or deposit. Absent on every
       quote priced before them, so those render exactly as they did. */
    tbdLines: (redline.tbdLines || []).filter(function (l) { return l && l.label; })
      .map(function (l) { return { label: String(l.label), note: l.note || 'Price TBD \u2014 final price confirmed before deposit' }; }),
    charges: charges,
    discounts: discounts,
    discountTotal: discounts.reduce(function (t, d) { return t + d.amt; }, 0),
    /* The 6" pad upgrade when this quote has it (see padUpgradeOf): which
       sq ft it was worked out on, for the page and the scope text. */
    padUpgrade: (PADUP && !coatOnly) ? { label: PADUP.label, sqft: PADUP.sqft, rate: PADUP.rate } : null
  });
}

/* ── REGULAR (CARD) PRICE AND THE CASH, CHECK & BANK TRANSFER DISCOUNT ──────
 *
 * Nando, 9 Oct 2026: card payers pay 3% more than everyone else, done the way
 * the card networks allow — the POSTED price is the card price and paying any
 * other way earns a discount. A quote priced while the switch was on carries
 * redline.cardUplift (0.03); every money figure here is then today's figure x
 * (1 + uplift): each phase, sub-line, promo, adjustment, the tax and every
 * deposit. One uniform factor, applied once, at the end — so the quote reads
 * as plain regular prices with no "card" line anywhere, and the arithmetic
 * above (comps, overrides, adjustments, rounding) is untouched.
 *
 * The discount is uplift / (1 + uplift) of the regular price (2.913% for 3%),
 * which takes a non-card payer back to EXACTLY today's figure:
 *   today $10,000.00 -> regular (card) $10,300.00 -> discount $300.00 -> $10,000.00
 *
 * A redline without cardUplift (every quote priced before the switch, or while
 * it is off) comes back exactly as before — no cashDiscount key at all. */
const CARD_UPLIFT_MAX = 0.10;
function cardUpliftOf(redline) {
  const u = Number(redline && redline.cardUplift);
  return Number.isFinite(u) && u > 0 ? Math.min(CARD_UPLIFT_MAX, u) : 0;
}
/* The share of the REGULAR price that comes off: 0.03 -> 0.029126... */
function cashDiscountFraction(uplift) {
  const u = Number(uplift) || 0;
  return u > 0 ? u / (1 + u) : 0;
}
/* How the saving is written for customers: the true share of the regular
   price, to one decimal (3% uplift -> "2.9"). Not "3": $300 off $10,300 is
   2.91%, and an advertised discount has to be the real one. */
function cashDiscountPctLabel(uplift) {
  const f = cashDiscountFraction(uplift) * 100;
  return String(Math.round(f * 10) / 10);
}
const CASH_DISCOUNT_LABEL = 'Cash, check & bank transfer discount';
function cashDiscountDisclosure(uplift, amount) {
  const pct = cashDiscountPctLabel(uplift);
  const amt = Number(amount) > 0 ? ' (' + qlMoney(amount) + ')' : '';
  return 'Prices shown are our regular prices. Pay by cash, check, cashier\u2019s check or bank transfer (ACH) and save ' + pct + '%' + amt + '.';
}
function qlMoney(n) {
  return '$' + (Math.round(Number(n) * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/* ── DISCOUNTS AT THEIR SHEET VALUE (Nando, 12 Oct 2026) ───────────────────
 * "Promo and discount lines must not get the 3% card markup." On a redline
 * stamped discountsAtSheet, every REGULAR line is at its card price (sheet x
 * (1 + uplift)) and every fixed-dollar discount is at its sheet value: the
 * concrete promo reads -$500, not -$515; a loyalty or other flat discount
 * and a staff price cut read what was typed. Percentages scale with the lines
 * they are a percentage of; an item included free is free at its card price.
 *
 * Done by marking up the INPUTS (the regular sell figures, staff charges and
 * raised prices, travel) and leaving the discounts alone, then running the
 * same arithmetic as ever, so every rule above (comps, overrides, folding,
 * phases, deposits) applies unchanged.
 *
 * Cash, check & bank transfer: the same quote with no markup at all, i.e. the
 * sheet prices less the promo and the discounts. The discount is the
 * difference, and cashDiscount.uplift is the EFFECTIVE uplift (card total /
 * cash total - 1), which is what the payment and invoice code divides by, so
 * a paid-in-full cash total comes out to the cent. */
const SCALED_SELL = ['marginPrice', 'laborSell', 'porchSell', 'porchDeckSell', 'sidingSell', 'paintSell',
  'heightSell', 'elecSell', 'floorSell', 'loftSell', 'intSell', 'finishSell', 'dormerSell', 'windowSell', 'shelfSell', 'addonSell'];
const SCALED_LINES = [['addonLines', 'amt'], ['doorUpLines', 'up'], ['windowSellLines', 'price'],
  ['dormerSellLines', 'price'], ['shelfSellLines', 'price']];
function markUpRegular(redline, k) {
  const r = Object.assign({}, redline);
  SCALED_SELL.forEach(function (f) { if (typeof r[f] === 'number') r[f] = r[f] * k; });
  SCALED_LINES.forEach(function (p) {
    if (Array.isArray(r[p[0]])) r[p[0]] = r[p[0]].map(function (l) { const o = Object.assign({}, l); if (typeof o[p[1]] === 'number') o[p[1]] = o[p[1]] * k; return o; });
  });
  /* The pad: its regular price is marked up, the promo is not. */
  const promo = num(redline.foundPromo);
  if (typeof r.foundSell === 'number') r.foundSell = (r.foundSell + promo) * k - promo;
  return r;
}
function markUpAdjustments(redline, adjustments, k) {
  const prices = compItemPrices(redline);
  return (adjustments || []).map(function (a) {
    if (!a) return a;
    if (a.kind === 'amount') { const v = Number(a.value); return v > 0 ? Object.assign({}, a, { value: v * k }) : a; }
    if (a.kind === 'travel') return Object.assign({}, a, { rate: Number(a.rate) * k });
    /* A sheet price like every other line: it carries the card markup. */
    if (a.kind === 'upgrade' && a.id === PAD6_ID) return Object.assign({}, a, { amount: Number(a.amount) * k });
    if (a.kind === 'override' && prices[a.item] != null) {
      const regular = prices[a.item] + padPromoOf(redline, a.item);
      const t = Number(a.amount);
      if (!isFinite(t)) return a;
      /* The typed price is the line's price, up or down. On a quote stamped
         discountsAtSheet it is marked up like a sheet price when raised; when
         lowered, the amount taken off is kept at its typed (sheet) value, so
         totals stay exactly what they were. Either way the line reads at this
         price and nothing is listed as a discount (Nando, 7 Dec 2026). */
      return Object.assign({}, a, { amount: t >= regular ? t * k : Math.max(0, regular * k - (regular - t)) });
    }
    return a;
  });
}
function sheetDiscountLines(redline, adjustments, opts) {
  const u = cardUpliftOf(redline), k = 1 + u;
  const cash = quoteLinesCore(redline, adjustments, opts);
  const card = quoteLinesCore(markUpRegular(redline, k), markUpAdjustments(redline, adjustments, k), opts);
  if (!cash || !card) return card;
  const eff = cash.total > 0 ? card.total / cash.total - 1 : u;
  /* Charges typed by staff are marked up; discounts typed by staff are not. */
  card.priceScale = k;
  card.discountScale = 1;
  card.discountsAtSheet = true;
  card.cashDiscount = {
    uplift: eff,
    nominalUplift: u,
    percentLabel: cashDiscountPctLabel(u),
    fraction: cashDiscountFraction(eff),
    amount: card.total - cash.total,
    cashTotal: cash.total,
    cashDepositTotal: cash.depositTotal
  };
  return card;
}

function withCardPrice(redline, bd) {
  const u = cardUpliftOf(redline);
  if (!u) return bd;
  const k = 1 + u;
  const sc = (v) => (typeof v === 'number' ? v * k : v);
  bd.rows.forEach(function (r) {
    ['amt', 'tax', 'total', 'deposit', 'listAmt'].forEach(function (f) { if (r[f] != null) r[f] = sc(r[f]); });
    if (r.promo) r.promo = Object.assign({}, r.promo, { amt: sc(Number(r.promo.amt) || 0) });
    if (r.subLines) r.subLines = r.subLines.map(function (l) { return Object.assign({}, l, { amt: sc(Number(l.amt) || 0) }); });
    ['regularAmt', 'foldAmt', 'discountTotal', 'regularTotal', 'regularDeposit'].forEach(function (f) { if (r[f] != null) r[f] = sc(r[f]); });
    if (r.regularSubLines) r.regularSubLines = r.regularSubLines.map(function (l) { return Object.assign({}, l, { amt: sc(Number(l.amt) || 0) }); });
    if (r.discounts) r.discounts = r.discounts.map(function (d) { return Object.assign({}, d, { amt: sc(d.amt) }); });
  });
  const scList = (list, f) => (list || []).map(function (x) { const o = Object.assign({}, x); o[f] = sc(o[f]); if (o.discounts) o.discounts = o.discounts.map(function (d) { return Object.assign({}, d, { amt: sc(d.amt) }); }); return o; });
  bd.freeRows = scList(bd.freeRows, 'regularAmt');
  bd.charges = scList(bd.charges, 'amt');
  bd.discounts = scList(bd.discounts, 'amt');
  if (bd.regularSubtotal != null) bd.regularSubtotal = sc(bd.regularSubtotal);
  if (bd.discountTotal != null) bd.discountTotal = sc(bd.discountTotal);
  ['subtotal', 'percentBase', 'travel', 'adjust', 'percentAdjust', 'amountAdjust', 'untaxedAdjust', 'adjustedSubtotal',
   'tax', 'total', 'totalBefore', 'savings', 'depositTotal'].forEach(function (f) { bd[f] = sc(bd[f]); });
  /* What a flat adjustment typed by staff becomes on this quote (the page and
     the invoice multiply the typed figure by this). */
  bd.priceScale = k;
  const cashTotal = bd.total / k;
  bd.cashDiscount = {
    uplift: u,
    percentLabel: cashDiscountPctLabel(u),
    fraction: cashDiscountFraction(u),
    /* Tax-inclusive, like Total Due: what comes off, and what is left to pay
       by cash, check, cashier's check or bank transfer. */
    amount: bd.total - cashTotal,
    cashTotal: cashTotal,
    cashDepositTotal: bd.depositTotal / k
  };
  return bd;
}

/* THE ROOF, SPELLED OUT (Nando, 12 Oct 2026: "include more details on the
 * roof. Roof pitch, shingle and color, overhang. Also ... a roof ridge vent").
 *
 * Read straight off the design config the Shed-Pro designer saves, mapped to
 * the words its own Roof step shows. Display only: nothing here touches a
 * price. A field the design never saved gives no row, so an older quote shows
 * only what is actually known.
 *
 *   pitch     gable / 3-peak / 4-peak: config.pitch is the N of N/12 (the
 *             designer's 6/12 · 8/12 · 10/12 · 12/12 buttons).
 *             Barn: a fixed gambrel profile in the designer (~61deg lower,
 *             ~23deg upper slopes); its pitch value is ignored by the build.
 *             Lean-to: no pitch; the back wall drops leantoDrop ft (1 or 2)
 *             below the front, over the shed's l (front-to-back) depth.
 *   colour    config.roofColor is the swatch hex, looked up in the palette for
 *             config.roofType. colorNames.roof is NOT trusted: the designer
 *             keeps the last name picked, so a design switched from shingle to
 *             metal can carry "Black Asphalt" on a black metal roof (#68).
 *   overhang  ovType 'gable' = flush, ovh" fascia board; 'all4' = ovh"
 *             overhang all 4 sides. Barn is always flush eaves with a 4" rake.
 *             Lean-to front (tall side) overhang: leantoFrontOvh, 'match' =
 *             same as the rest.
 *   ridge     the "Roof Ridge Vent" add-on (addons.ridgeVent, priced on its
 *             own line: $15/ft of ridge from 12 Oct 2026, a flat $263 before).
 *             Offered on gable / 3-peak / 4-peak / barn, the same gate pricing
 *             uses; a lean-to has no ridge. */
const ROOF_PALETTES = {
  shingle: { 0x28282A: 'Black Asphalt', 0x44413C: 'Gray Asphalt', 0x453A2F: 'Brown Asphalt',
             // earlier designer swatches for the same three shingles
             0x2A2A2A: 'Black Asphalt', 0x5A5A5A: 'Gray Asphalt', 0x6B4423: 'Brown Asphalt' },
  metal:   { 0xEDEDE8: 'White', 0x8A8D8F: 'Gray', 0x1A1A1A: 'Black', 0x5A4636: 'Brown', 0x6E2B2B: 'Barn Red',
             // retired metal swatches (named in the designer's palette notes)
             0x4A3B32: 'Burnished Slate', 0x3A3C3E: 'Charcoal' },
};
// Designer trim swatches (WALL_COLORS in designer.html), hex -> name.
const TRIM_NAMES = { 0xF2F0EC: 'White', 0xC8CBCE: 'Light Gray', 0x6E7377: 'Gray', 0x3C3F43: 'Charcoal',
  0x1A1A1A: 'Black', 0xC9BDA4: 'Beige', 0x7C8A6E: 'Sage', 0x2C3E52: 'Navy' };
const RIDGE_STYLES = ['gable', '3peak', '4peak', 'barn'];  // barn added 12 Oct 2026
function roofSpec(config, redline) {
  const c = (config && typeof config === 'object') ? config : {};
  const st = String(c.style || '').toLowerCase();
  const rows = [];
  if (!st && !c.roofType) return rows;
  const inch = (n) => n + '\u2033';
  const styleName = { gable: 'Gable (A-frame), two slopes', '3peak': '3-Peak: gable with a cross gable',
    '4peak': '4-Peak: gable with two cross gables', barn: 'Gambrel (barn)', leanto: 'Lean-to, single slope' }[st];
  if (styleName) rows.push({ label: 'Roof style', value: styleName });
  const p = Number(c.pitch);
  if (RIDGE_STYLES.includes(st) && st !== 'barn' && p > 0) rows.push({ label: 'Pitch', value: p + '/12' });
  else if (st === 'barn') rows.push({ label: 'Pitch', value: 'Gambrel profile: steep lower slopes (about 61\u00b0), shallow upper (about 23\u00b0)' });
  else if (st === 'leanto') {
    const d = Number(c.leantoDrop) || null;
    if (d) {
      const depth = Number(c.l) - ((c.porchLoc === 'front' && Number(c.porchDepth) > 0) ? Number(c.porchDepth) : 0);
      const per = depth > 0 ? Math.round(d * 12 / depth * 10) / 10 : null;
      rows.push({ label: 'Pitch', value: d + ' ft drop, front to back' + (per ? ' (about ' + per + '/12)' : '') });
    }
  }
  const type = String(c.roofType || '').toLowerCase();
  const pal = ROOF_PALETTES[type];
  const col = (pal && c.roofColor != null) ? pal[Number(c.roofColor)] : null;
  const typeName = type === 'shingle' ? 'Asphalt shingle' : type === 'metal' ? 'Metal' : null;
  if (typeName) rows.push({ label: type === 'metal' ? 'Roofing & color' : 'Shingles & color', value: typeName + (col ? ', ' + col : '') });
  let ovh = null;
  if (st === 'barn') ovh = 'Flush eaves, 4\u2033 gable rake';
  else if (Number(c.ovh) > 0 && (c.ovType === 'gable' || c.ovType === 'all4')) {
    ovh = c.ovType === 'gable' ? 'Flush, ' + inch(c.ovh) + ' fascia board' : inch(c.ovh) + ' overhang, all 4 sides';
    if (st === 'leanto' && Number(c.leantoFrontOvh) > 0) ovh += '; front (tall side) ' + (Number(c.leantoFrontOvh) % 12 ? inch(c.leantoFrontOvh) : (c.leantoFrontOvh / 12) + ' ft');
  }
  if (ovh) rows.push({ label: 'Overhang', value: ovh });
  let sof = { match: 'Matches the walls', white: 'White', black: 'Black', cedar: 'Cedar' }[c.soffit];
  if (c.soffit === 'trim') {
    // "Match Trim": the designer paints the soffit in the trim swatch (config.trimColor).
    const tn = TRIM_NAMES[Number(c.trimColor)];
    sof = 'Matches the trim' + (tn ? ' (' + tn + ')' : '');
  }
  if (sof && st !== 'barn') rows.push({ label: 'Soffit', value: sof });
  const lines = (redline && Array.isArray(redline.addonLines)) ? redline.addonLines : [];
  const vent = lines.some((l) => /^Roof Ridge Vent/i.test(String(l && l.name || '')));
  if (vent) rows.push({ label: 'Ridge vent', value: 'Included (priced on its own line below)' });
  else if (RIDGE_STYLES.includes(st)) rows.push({ label: 'Ridge vent', value: 'Not included' });
  return rows;
}

/* The loft, in words: "4' back gable loft · front & back walls, 12' (short
 * side)". config.loft is "<depthFt>-<front|back|dual>"; config.loftSide is
 * 'ends' (front/back walls; also every design saved before the option) or
 * 'sides' (left/right walls, where front=left and back=right). */
function loftSpec(config) {
  const c = (config && typeof config === 'object') ? config : {};
  const v = String(c.loft || '');
  if (!v || v === 'none') return null;
  const [d, k = 'front'] = v.split('-');
  const sides = c.loftSide === 'sides';
  const kind = sides ? { front: 'left side', back: 'right side', dual: 'dual (both sides)' }[k]
                     : { front: 'front gable', back: 'back gable', dual: 'dual (front + back)' }[k];
  let out = d + '\u2032 ' + (kind || k) + ' loft';
  const W = Number(c.w), L = Number(c.l);
  if (W > 0 && L > 0) {
    const along = sides ? L : W, other = sides ? W : L;
    out += ' \u00b7 ' + (sides ? 'side walls' : 'front & back walls') + ', ' + along + '\u2032' +
      (along === other ? '' : along < other ? ' (short side)' : ' (long side)');
  }
  return out;
}

/* ── SUPPLIER-ORDER LABELS (doors & windows) ──
   Every size in INCHES, Width x Height, plus only the attributes the catalog
   actually KNOWS: operation, frame colour/material, door style. Glass (pane
   count / Low-E), grids, rough opening and handing are NOT captured for any
   current product, so they are left off rather than invented.
   Display only: no price or SELL key is derived from these strings. Gated by
   redline.supplierLabels so quotes priced before this keep their old lines
   (adjustments are keyed by line label — see overrideMap/compedMap). */
function inWH(w, h) { return w + '" W x ' + h + '" H'; }
function nominal(i) { return Math.floor(i / 12) + '/' + (Math.round(i) % 12); }
function supplierWindowLabel(type, w, h) {
  const k = String(type || '').trim();
  const isGrid = /\sGrid\s/.test(k);
  const m = /^(White|Black|Brown)\s+(Vinyl|Aluminum|Transom|Sidelight|Bi-Fold Bar|Lift-Up Bar)(?:\s+Grid)?\s+(\d+)\s*x\s*(\d+)$/.exec(k);
  if (m) {
    const color = m[1], mat = m[2];
    let W = Number(w) || 0, H = Number(h) || 0;
    if (!W || !H) {
      W = Number(m[3]); H = Number(m[4]);
      /* "3x10"/"5x10" transoms are FEET x inches: the designer places them at 36x10 / 60x10. */
      if (mat === 'Transom' && H === 10 && (W === 3 || W === 5)) W = W * 12;
    }
    const lc = color.toLowerCase();
    /* 72x48 slider and 24x80 sidelight (owner, 20 Oct 2026): vinyl,
       double-pane, price TBD. Only these new keys say "Double-pane" — the
       older vinyl lines are left exactly as they read. */
    const fr2 = color === 'Black' ? 'Black ext / White int vinyl' : 'White vinyl';
    if (mat === 'Sidelight') return 'Sidelight Window ' + inWH(W, H) + ' \u00b7 Fixed \u00b7 Double-pane \u00b7 ' + fr2 + ' frame';
    if (mat === 'Vinyl' && W === 72 && H === 48) return 'Window ' + inWH(W, H) + ' \u00b7 Slider (XO) \u00b7 Double-pane \u00b7 ' + fr2 + ' frame';
    if (mat === 'Vinyl' || mat === 'Aluminum') {
      const op = (W <= 12 && H <= 12) ? 'Fixed' : 'Slider (XO)';
      /* Black vinyl is black exterior / white interior (owner, 20 Oct 2026). */
      const fr = (mat === 'Vinyl' && color === 'Black') ? 'Black ext / White int vinyl' : color + ' ' + mat.toLowerCase();
      return 'Window ' + inWH(W, H) + ' \u00b7 ' + op + ' \u00b7 ' + fr + ' frame' + (isGrid ? ' \u00b7 Grid' : '');
    }
    if (mat === 'Transom') return 'Transom Window ' + inWH(W, H) + ' \u00b7 Fixed \u00b7 ' + color + ' frame';
    return mat + ' Window ' + inWH(W, H) + ' \u00b7 ' + color + ' frame';
  }
  const t = /^Transom\s+(\d+)\s*x\s*(\d+)$/.exec(k);
  if (t) return 'Transom Window ' + inWH(Number(w) || Number(t[1]), Number(h) || Number(t[2])) + ' \u00b7 Fixed';
  return null; // unknown key: caller keeps its existing label
}
const SUP_RES = {
  res6: ['Door', 36, '6 Panel', 'White'], reshalf: ['Door', 36, 'Half Lite', 'White'], resfull: ['Door', 36, 'Full Lite', 'White'],
  res6B: ['Door', 36, '6 Panel', 'Black'], reshalfB: ['Door', 36, 'Half Lite', 'Black'], resfullB: ['Door', 36, 'Full Lite', 'Black'],
  resDouble: ['Double Door', 72, '6 Panel \u00b7 Steel, primed', 'White'],
  resDoubleFull: ['Double Door', 72, 'Full Lite', 'White'], resDoubleFullB: ['Double Door', 72, 'Full Lite', 'Black']
};
const SUP_TRIM = { basic: 'Standard', craftsman: 'Craftsman', xtrim: 'X-Trim', arch: 'Arch Trim', panel4: '4 Panel' };
function supplierDoorLabel(dd) {
  if (!dd) return null;
  const st = dd.style || 'basic';
  const w = Number(dd.w) || 60;
  const size = (W, H) => inWH(W, H) + ' (' + nominal(W) + ' ' + nominal(H) + ')';
  if (SUP_RES[st]) {
    const r = SUP_RES[st];
    /* Residential prehung: nominal 80" slab (the 3D draws the 82.5" unit). */
    return 'Residential Prehung ' + r[0] + ' ' + size(r[1], 80) + ' \u00b7 ' + r[2] + ' \u00b7 ' + r[3];
  }
  /* Sliding glass: a 60" x 80" Home Depot unit (owner, 20 Oct 2026). Fixed
     size on the label: the 3D's 70" width also keys the option price tile and
     the porch-fit check, so it is not changed here. */
  if (st === 'slideglass') return 'Sliding Glass Patio Door ' + size(60, 80) + ' \u00b7 White vinyl';
  if (st === 'slideglassB') return 'Sliding Glass Patio Door ' + size(60, 80) + ' \u00b7 Black ext / White int vinyl';
  const h = Number(dd.h) || (st === 'rollup' ? 84 : 76);
  if (st === 'rollup') return 'Roll-Up Garage Door ' + size(w, h);
  if (st === 'cedar') return 'Cedar Double Door ' + size(w, h);
  if (st === 'cedarSingle') return 'Cedar Single Door ' + size(w, h);
  if (st === 'fairytale') return 'Fairytale Entry Door ' + size(w, h);
  if (SUP_TRIM[st]) return (w <= 46 ? 'Single' : 'Double') + ' Door ' + size(w, h) + ' \u00b7 ' + SUP_TRIM[st] + ' \u00b7 Shop-built';
  return null;
}

  root.TAX_RATE = TAX_RATE;
  root.DEPOSIT_RATE = DEPOSIT_RATE;
  root.LEGACY_DEPOSIT_RATE = LEGACY_DEPOSIT_RATE;
  root.depositRateForPhase = depositRateForPhase;
  root.BASE_SHED_INCLUDES = BASE_SHED_INCLUDES;
  root.REMOVAL_NAMES = REMOVAL_NAMES;
  root.compItemPrices = compItemPrices;
  root.compedMap = compedMap;
  root.nameList = nameList;
  root.quoteLines = quoteLines;
  root.withIncentiveAdds = withIncentiveAdds;
  root.shedStyleName = shedStyleName;
  root.isSitePrep = isSitePrep;
  root.travelAmount = travelAmount;
  root.travelLabel = travelLabel;
  root.overrideMap = overrideMap;
  root.padPromoOf = padPromoOf;
  root.overridePays = overridePays;
  root.cashDiscountDisclosure = cashDiscountDisclosure;
  root.cashDiscountPctLabel = cashDiscountPctLabel;
  root.CASH_DISCOUNT_LABEL = CASH_DISCOUNT_LABEL;
  root.CARD_UPLIFT_MAX = CARD_UPLIFT_MAX;
  root.cardUpliftOf = cardUpliftOf;
  root.cashDiscountFraction = cashDiscountFraction;
  root.PAD6_ID = PAD6_ID;
  root.PAD6_RATE = PAD6_RATE;
  root.PAD6_LABEL = PAD6_LABEL;
  root.pad6Amount = pad6Amount;
  root.padUpgradeOf = padUpgradeOf;
  root.scopeWithPadUpgrade = scopeWithPadUpgrade;
  root.ROOF_PALETTES = ROOF_PALETTES;
  root.RIDGE_STYLES = RIDGE_STYLES;
  root.roofSpec = roofSpec;
  root.loftSpec = loftSpec;
  root.supplierWindowLabel = supplierWindowLabel;
  root.supplierDoorLabel = supplierDoorLabel;
  root.ADDON_FLOOR_TIERS = ADDON_FLOOR_TIERS;
  root.ADDON_FLOOR_COLORS = ADDON_FLOOR_COLORS;
})(typeof window !== 'undefined' ? window : globalThis);
