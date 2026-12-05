/* Potentia / ShedPro — pricing engine, server-side only.
   Extracted verbatim from the pricing IIFE that used to live inside
   designer.html, so a competitor viewing source on the designer can no
   longer read SELL (every price) or COST (what we actually pay). This
   file is imported by worker/index.js and never shipped to a browser —
   the client only ever sees the /shed/quote response (a total, and an
   optionPrices map for the handful of tiles whose LABEL needs a number
   before the customer has finished a build), never these tables.
   Ported as directly as possible from the original — see setConfig()
   below for why some of this is module-level state rather than function
   parameters, and worker/pricing.regress.mjs for the regression check
   that this port didn't change a single price. */


import { supplierWindowLabel, supplierDoorLabel } from "./quotelines.js";
/* ═══════════════════════════════════════════════════════════════════════
   ★★★  EDIT YOUR COSTS HERE  ★★★
   Every dollar figure the engine uses lives in this one block. These are
   what YOU pay (material cost), not what the customer pays. Update from your
   Logan HD receipts / Pro Desk (435-787-4864) and the profit number sharpens
   to exact. Prices below are HD baseline (national shelf, Jul 2026) — treat
   as placeholders until replaced with your real Logan/Pro numbers.
   ═══════════════════════════════════════════════════════════════════════ */
/* Nando, 13 Oct 2026: wire mesh + control joints are standard; a vapor
   barrier is an extra, never part of the standard scope. */
export const CONCRETE_SCOPE_DEFAULT = "Site preparation (included): we grub, level and grade the area where the pad will be placed.\nAdditional work: clearing of excessive vegetation, or any work outside this scope, is billed separately.\nBase: 3/4\" compacted gravel beneath the concrete.\nConcrete: 4\" thick slab, 4,000 PSI mix, reinforced with wire mesh, with control joints.\nVapor barrier: not included; available as an add-on.\nDrainage: the pad is poured slightly raised above the surrounding ground so runoff does not flow straight toward the shed.";

export let COST = {
  // Metal roofing — CONFIRMED: Metal Mart $1.00 / sq ft (replaces shingles+felt)
  metalRoofPerSqft: 1.00,

  // Windows — cheapest HD line by size (TAFCO white-vinyl utility/shed, baseline).
  // Black vinyl & colored aluminum aren't sold as cheap shed SKUs — set your
  // real cost when you order them; they currently fall back to the vinyl price.
  window: {
    small:  92,    // ~18x24  white vinyl single-hung  (VSH1824B)
    medium: 105,   // ~24x30  white vinyl single-hung  (VSH2430B)
    large:  127,   // ~24x36 / 36x24  white vinyl       (VSH2436B)
    xlarge: 179    // ~36x36  white vinyl slider        (VUS3636B)
  },

  // Doors — ROUGH shop-built material cost (plywood face + 2x4 frame + hardware),
  // scaled by door size. ⚠️ PLACEHOLDER rates until the real build spec is known.
  // Swap these when you confirm what a door actually uses.
  doorMaterial: {
    plywoodPerSqft:  1.10,   // $/sqft of door face (LP/CDX)
    framing2x4PerFt: 0.55,   // $/linear ft of 2x4
    framingFactor:   1.5,    // perimeter × this ≈ total 2x4 ft (frame + brace + rails)
    hardwareSingle:  28,     // hinges + handle per single-leaf door
    hardwareDouble:  45      // hinges + handle + barrel bolts + astragal per double
  },

  /* DOORS BOUGHT AT HOME DEPOT — actual retail cost, marked up 30% to get the
     customer price. This is the pattern to extend to every other Home-Depot-
     sourced door/window: put the real $ cost here, then SELL.doors (below)
     computes off it as cost*1.3 instead of a second hand-typed number, so a
     price change only has to happen in ONE place.
     NOT auto-updating — Home Depot has no public price-lookup API and blocks
     automated/bot access to their site (confirmed 22 Aug 2026, tried fetching
     product pages directly and got HTTP 403), so there is no reliable way to
     poll their real price from here. These costs were found via web search,
     not read off a live product page, and are NOT confirmed as the true
     cheapest option in each category — treat them as a starting point and
     verify the exact SKU/price before they go live to customers. */
  doorHomeDepot: {
    // Steves & Sons 6-Panel Primed Steel Double Front Door, 72"x80" (6'0"x6'8").
    // Regular (non-sale) price — a sale price fluctuates, so pricing off the
    // regular price is the more stable baseline. Sale price seen at time of
    // research: $654.40.
    residentialDouble: { cost: 818.00, sku: 'Steves & Sons 6-Panel Primed Steel Double, 72x80', verified: false },
    // Cheapest 60"x80" white vinyl sliding patio door surfaced by search.
    // LOW CONFIDENCE — basic builder-grade sliders often run well under this;
    // this is likely NOT the true floor price, just the lowest number a
    // search actually turned up a source for.
    slidingGlass: { cost: 1262.80, sku: '60x80 white vinyl sliding patio door', verified: false }
  },

  // Job costs (margin math)
  marginTarget: 42,     // % target — used only to show "sell @ target" reference
  milesOneWay:  90,     // round-trip fuel is computed from this
  dieselPrice:  5.36,   // $/gal
  truckMpg:     11,
  helperPerDay: 250
};

/* ═══════════════════════════════════════════════════════════════════════
   BUILD CONFIG — the free variables computePricing (and everything it
   calls) reads. In designer.html these were true globals: the wizard set
   window.STYLE/W/L/... directly and every pricing function, however deep,
   just read them off the page. Ported here as module-level state for the
   same reason, NOT because it's the ideal shape: rewriting sellSheetKey(),
   framingCost(), roofDeltaCost(), styleRoofFactor() and PITCHVAL() to take
   every value as an explicit parameter — instead of reading it off the
   module — would touch a dozen call sites in logic that's been tuned
   against hundreds of real builds, which is exactly the kind of change
   the regression harness (see /worker/pricing.regress.mjs) exists to
   catch, not invite.
   SAFE IN A WORKER DESPITE BEING MODULE-LEVEL STATE: computePricing() and
   every function it calls are 100% synchronous — no await, no fetch, no
   setTimeout anywhere in this file. JS never interleaves two synchronous
   call stacks, so even if the Worker runtime reuses this isolate across
   concurrent requests, one request's setConfig()+computePricing() pair
   always finishes atomically before another request's code gets a turn.
   That guarantee breaks the moment anything in this file becomes async —
   if you ever add an await between setConfig() and computePricing(),
   stop and thread the values through as parameters instead. */
let STYLE='gable', PITCH=6, ROOFTYPE='shingle', OVTYPE='gable', OVH=4,
    SIDING='vertical', W=8, L=12, H=8,
    PORCH_LOC='none', SIDE_PORCH=0, PORCH_TIER='standard', PORCH_DECK='pt',
    PORCH_LEN=0, PORCH_OFF=0, AWNING=false,
    DORMER_L=0, DORMER_R=0,
    FOUNDATION='blocks', FOUNDATION_FINISH='plain',
    LOFT='none', LOFT_SIDE='ends', ELEC='none', INT_FINISH='none', FLOOR='none',
    ADDONS={ shutters:false, flowerboxes:false, cupola:'none',
      skylight:false, stairs:false, statLadder:false, atticLadder:false,
      weatherGuard:false, radiantBarrier:false, houseWrap:false, hurricaneTies:false, insulation:false, sprayFoam:false, grids:false,
      doorAwning:false, fbColor:'brown', shutterColor:'brown',
      shedRemoval:false, concreteRemoval:false },
    doorsData=[], windowsData=[], ventsData=[], shelvesData=[],
    SPRINKLERS=[];   // feet each sprinkler head is moved, one entry per head

/* Maps the client's getDesignConfig() shape onto the module state above.
   Field names match getDesignConfig() exactly (see designer.html) so the
   Worker can pass the request body straight through with no translation
   layer to keep in sync. Anything missing/null keeps its current value —
   callers should assign fresh defaults first (see resetConfig) rather than
   rely on this to null things out, the same "missing = leave alone" shape
   applyDesignConfig() already uses for old permalinks. */
export function setConfig(cfg){
  cfg = cfg || {};
  if(cfg.style!=null) STYLE=cfg.style;
  if(cfg.pitch!=null) PITCH=+cfg.pitch;
  if(cfg.roofType!=null) ROOFTYPE=cfg.roofType;
  if(cfg.ovType!=null) OVTYPE=cfg.ovType;
  if(cfg.ovh!=null) OVH=+cfg.ovh;
  if(cfg.siding!=null) SIDING=cfg.siding;
  if(cfg.w!=null) W=+cfg.w;
  if(cfg.l!=null) L=+cfg.l;
  if(cfg.h!=null) H=+cfg.h;
  if(cfg.porchLoc!=null) PORCH_LOC=cfg.porchLoc;
  if(cfg.porchDepth!=null) SIDE_PORCH=+cfg.porchDepth;
  if(cfg.porchTier!=null) PORCH_TIER=cfg.porchTier;
  if(cfg.porchDeck!=null) PORCH_DECK=cfg.porchDeck;
  if(cfg.porchLen!=null) PORCH_LEN=+cfg.porchLen||0;
  if(cfg.porchOff!=null) PORCH_OFF=+cfg.porchOff||0;
  if(cfg.dormerL!=null) DORMER_L=+cfg.dormerL;
  if(cfg.dormerR!=null) DORMER_R=+cfg.dormerR;
  if(cfg.foundation!=null) FOUNDATION=cfg.foundation;
  if(cfg.foundationFinish!=null) FOUNDATION_FINISH=cfg.foundationFinish;
  if(cfg.loft!=null) LOFT=cfg.loft;
  // Absent = front/back walls, where every loft before the option was built.
  LOFT_SIDE=(cfg.loftSide==='sides')?'sides':'ends';
  if(cfg.elec!=null) ELEC=cfg.elec;
  if(cfg.intFinish!=null) INT_FINISH=cfg.intFinish;
  if(cfg.floor!=null) FLOOR=cfg.floor;
  if(cfg.addons!=null) ADDONS=cfg.addons;
  doorsData   = Array.isArray(cfg.doors)   ? cfg.doors   : [];
  windowsData = Array.isArray(cfg.windows) ? cfg.windows : [];
  normalizeDroppedGridTypes(windowsData);
  migrateLegacyGridAddon(ADDONS, windowsData);
  ventsData   = Array.isArray(cfg.vents)   ? cfg.vents   : [];
  shelvesData = Array.isArray(cfg.shelves) ? cfg.shelves : [];
  SPRINKLERS  = sprinklerFeet(cfg.sprinklers);
  /* AWNING (designer awning:1, 23 Oct 2026): the awning is built OUTSIDE the
     enclosed shed and does not count toward its sq ft, so the shed is priced
     at its enclosed shedW x shedL and the awning bills on its own line. Only
     configs carrying awning:1 — every quote saved before keeps its price
     (porchAdds-only configs still price off the w x l footprint). */
  var _aw = (cfg.awning===1||cfg.awning===true) && (cfg.porchAdds===1||cfg.porchAdds===true);
  var _sw = +cfg.shedW, _sl = +cfg.shedL;
  if(_aw && STYLE==='gable' && (PORCH_LOC==='front'||PORCH_LOC==='side') && SIDE_PORCH>0 &&
     _sw>0 && _sl>0 && !porchIsPartialFor(PORCH_LOC, SIDE_PORCH, PORCH_LEN, W, L)){
    AWNING=true; W=_sw; L=_sl; PORCH_LEN=0; PORCH_OFF=0;
  }
}
export function awningActive(){ return AWNING; }
/* Every field back to its designer.html default (see the top-level `var`
   declarations there). Call this before setConfig() on each request so a
   field the client omitted reads as "not selected", not as whatever the
   previous request left behind — computePricing has no per-request state
   of its own, this module-level config IS that state. */
export function resetConfig(){
  STYLE='gable'; PITCH=6; ROOFTYPE='shingle'; OVTYPE='gable'; OVH=4;
  SIDING='vertical'; W=8; L=12; H=8;
  PORCH_LOC='none'; SIDE_PORCH=0; PORCH_TIER='standard'; PORCH_DECK='pt';
  PORCH_LEN=0; PORCH_OFF=0; AWNING=false;
  DORMER_L=0; DORMER_R=0;
  FOUNDATION='blocks'; FOUNDATION_FINISH='plain';
  LOFT='none'; LOFT_SIDE='ends'; ELEC='none'; INT_FINISH='none'; FLOOR='none';
  ADDONS={ shutters:false, flowerboxes:false, cupola:'none',
    skylight:false, stairs:false, statLadder:false, atticLadder:false,
    weatherGuard:false, radiantBarrier:false, houseWrap:false, hurricaneTies:false, insulation:false, sprayFoam:false, grids:false,
    doorAwning:false, fbColor:'brown', shutterColor:'brown',
    shedRemoval:false, concreteRemoval:false };
  doorsData=[]; windowsData=[]; ventsData=[]; shelvesData=[];
  SPRINKLERS=[];
}

/* SPRINKLER RELOCATION — the single implementation, used by computePricing for
   the quote and served (as prices per distance) to the designer's picker.
   ft is how far that one head moves. Up to includedFt pays base; every
   started stepFt past it adds stepAmt. 6 ft -> 1 step, 7 ft -> 1 step,
   8 ft -> 2 steps. A head with no distance given is priced as moving the
   included distance (the "up to 5 ft" default the designer offers). */
export function sprinklerHeadPrice(ft){
  var sp=SELL.sprinkler||{};
  var base=+sp.base||0, inc=+sp.includedFt||0, step=+sp.stepFt||0, amt=+sp.stepAmt||0;
  var d=+ft; if(!(d>0)) d=inc;
  var over=Math.max(0, d-inc);
  var steps=(step>0 && over>0) ? Math.ceil(over/step - 1e-9) : 0;
  return base + steps*amt;
}
/* What a config's `sprinklers` field means: one entry per head, the number of
   feet it moves (or {ft}). Anything unreadable is a head at the default
   distance — the customer asked for it to be moved, so it is not dropped. */
export function sprinklerFeet(raw){
  if(!Array.isArray(raw)) return [];
  return raw.slice(0, 20).map(function(v){
    var n=(v && typeof v==='object') ? +v.ft : +v;
    return (n>0 && isFinite(n)) ? Math.min(100, Math.round(n*10)/10) : 0;
  });
}
/* The quote line for a set of heads: "Sprinkler Relocation — 3 heads". */
export function sprinklerLineFor(feet){
  var f=sprinklerFeet(feet); if(!f.length) return null;
  var each=f.map(sprinklerHeadPrice);
  var amt=each.reduce(function(t,v){ return t+v; }, 0);
  return { name: 'Sprinkler Relocation \u2014 '+f.length+' head'+(f.length===1?'':'s'),
           amt: amt, heads: f, each: each };
}

/* Ported verbatim from designer.html (porchEatFt/encWft/encLft/MIN_ENCLOSED)
   — computePricing's interior-finish floor area has to shrink by the SAME
   porch cut the 3D room actually uses, or the drywall tier gets billed
   against a floor area bigger than the real room. Gable only; every other
   style returns {w:0,l:0} and these are no-ops for it, matching the 3D
   code's own "nothing else in the file can tell the difference" note. */
const MIN_ENCLOSED=6;
/* PARTIAL PORCH (porchLen). 0, or anything at or past the wall it runs
   along, is the full-length porch every saved design already has, so old
   configs price exactly as before. A partial porch is a notch out of ONE
   corner or the middle of the wall: the enclosure stays the full W x L
   rectangle (the main roof spans it — option R1) and only porchLen x depth
   comes out of the room. So porchEatFt (a whole strip off W or L) is for
   the full-length porch only, and the enclosed AREA is what the
   interior/flooring/pad lines read. Mirrors designer.html. */
export function porchSpanFtFor(loc, w, l){ return (loc==='front') ? w : l; }
export function porchLenFtFor(loc, depth, len, w, l){
  var span = porchSpanFtFor(loc, w, l);
  var n = +len || 0;
  return (n>0 && n<span) ? n : span;
}
export function porchIsPartialFor(loc, depth, len, w, l){
  if(loc!=='front' && loc!=='side') return false;
  if(!(depth>0)) return false;
  var n = +len || 0;
  return n>0 && n<porchSpanFtFor(loc, w, l);
}
function porchOn(){ return STYLE==='gable' && PORCH_LOC!=='none' && SIDE_PORCH>0; }
function porchPartial(){ return porchOn() && porchIsPartialFor(PORCH_LOC, SIDE_PORCH, PORCH_LEN, W, L); }
function porchEatFt(){
  if(AWNING) return {w:0,l:0};          // an awning sits outside the shed
  if(STYLE!=='gable') return {w:0,l:0};
  if(PORCH_LOC==='none') return {w:0,l:0};
  if(!(SIDE_PORCH>0)) return {w:0,l:0};
  if(porchPartial()) return {w:0,l:0};
  return (PORCH_LOC==='front') ? {w:0, l:SIDE_PORCH} : {w:SIDE_PORCH, l:0};
}
function encWft(){ return Math.max(MIN_ENCLOSED, W - porchEatFt().w); }
function encLft(){ return Math.max(MIN_ENCLOSED, L - porchEatFt().l); }
/* Enclosed floor area in sqft — the rectangle, less a partial porch's notch. */
function enclosedSqft(){
  var a = encWft()*encLft();
  if(porchPartial()) a -= SIDE_PORCH * porchLenFtFor(PORCH_LOC, SIDE_PORCH, PORCH_LEN, W, L);
  return Math.max(0, a);
}
/* Also ported (was outside the pricing IIFE, alongside porchEatFt/encWft/
   encLft): the concrete pad is sized off the ENCLOSURE, not the full
   footprint — a porch sits on its own deck. computePricing's foundation
   block calls this via the same typeof-guard the original used for a
   function living outside its own scope; here it always exists. Missing
   this on the first port left broom-finish billing against the full W×L
   footprint instead of the shrunk enclosure — caught by
   pricing.regress.mjs, which is exactly the case it's there to catch. */
function padSqft(){ return Math.round(enclosedSqft()); }
/* The pad's sq ft for a saved design config, for the 6" pad upgrade price.
   Same figure computePricing bills broom finish, stain and gravel on. Sets and
   resets the module state like computePricing does, so call it on its own. */
export function padSqftFor(cfg){
  resetConfig();
  setConfig(cfg);
  return padSqft();
}


/* INTERIOR FINISH PRICE — the single implementation.
   Called by computePricing for the quote and by the wizard for the button
   label. Two copies of a tier table is how a designer ends up showing one
   number and quoting another, so there is deliberately only one.
     kind: 'drywall' (mud only) | 'painted' (mud + paint) | anything else -> 0
   Painted pays the tier outright. Drywall-and-mud takes unpaintedPct off and
   snaps to roundTo, because 15% off these tiers lands on half dollars. */
export function interiorPrice(kind, wf, df, noIns, wallHft){
  if(kind!=='drywall' && kind!=='painted') return 0;
  var iv=SELL.interior; if(!iv) return 0;
  var floor=(wf||0)*(df||0);
  var tier=(floor>=iv.breakHi) ? iv.over
          :(floor>=iv.breakLo) ? iv.mid
          : iv.under;
  /* A finished interior is always insulated (Nando, 2 Nov 2026): the
     insulation + vapor barrier is folded into the finish price, billed on the
     same enclosed-room shell (walls + roof at real height/pitch), so the button
     and the quote carry it and the standalone Insulation add-on is never
     charged on top. */
  var ins=noIns ? 0 : Math.round(insulationSell(wf, df, wallHft));
  if(kind==='painted') return tier+ins;
  var raw=tier*(1-(iv.unpaintedPct||0)/100);
  var step=iv.roundTo>0 ? iv.roundTo : 1;
  return Math.round(raw/step)*step+ins;
}
/* INSULATION w/ 6-mil vapor barrier, billed on the enclosed room's SHELL
   (walls at real height + roof at real pitch), same basis as spray foam.
   Audit 2 Nov 2026 (Nando approved): $3.30/sqft shell, replacing
   $2,135/192 floor sqft — still ~= $2,135 on the Mills 12x16x8. */
export function insulationSell(W, D, wallHft){
  return sellPerSqft('Insulation', W||0, D||0, wallHft);
}

/* ═══════════════════════════════════════════════════════════════════════
   FLOORING — finished floor over the subfloor or the slab.
   COSTS, not sell prices. Never ship this block to a browser: the client is
   handed the finished dollar amount per tier in optionPrices.flooring and
   nothing else, the same treatment SELL.siding and SELL.wallHeight get.

   margin is a TRUE margin, so the sell rate is cost / (1 - margin). Dividing
   by 0.70 and multiplying by 1.30 are not the same thing and the second one
   under-charges: 1.25 x 1.30 = 1.63 against a correct 1.80, which is 23%
   margin, not 30%. The arithmetic below is integer cents for the same reason
   — a float cent that lands a hair under a rounding step quietly prices a
   whole tier wrong. */
export let FLOORING = {
  marginBp: 3000,                 // 30.00%, in basis points, to stay integer
  tiers: {
    none:   { costSqftCents:   0, costMinCents:      0 },
    /* No sealed/painted tier here. Sealing a floor is already sold, on the
       Foundation step, as SELL.foundationFinish.coated — and offering it in
       two places meant two prices for one job ($300 there, $290 here) with
       nothing stopping a customer buying both and being billed $590 to seal
       one slab. Flooring is the thing the Foundation step does NOT cover:
       plank over whatever the shed stands on. */
    better: { costSqftCents: 555, costMinCents:  83500 },
    best:   { costSqftCents: 695, costMinCents: 104500 }
  }
};
/* What the customer reads. The install spec (coats, plank thickness, wear
   layer, vapour barrier) is deliberately NOT here — it is internal, and this
   module's whole point is that what reaches the browser is a name and a
   number. */
export const FLOORING_NAMES = {
  none:   'Standard Floor',
  better: 'Luxury Vinyl Plank',
  best:   'Premium Luxury Vinyl Plank'
};
// Ceiling division on integers — no float anywhere, so a rate can't land one
// ten-thousandth under a step and round down a tier.
function _ceilDiv(a, b){ return Math.floor((a + b - 1) / b); }
/* SELL.upliftPct[k] as a number, 0..100. Anything unreadable is 0. */
function upliftPct(k){
  var u = SELL && SELL.upliftPct, v = u ? Number(u[k]) : 0;
  return (isFinite(v) && v > 0) ? Math.min(100, v) : 0;
}
/* The flooring uplift as a multiplier in basis points (15% -> 11500), integer,
   so the cents arithmetic below stays integer. */
function _flUpBp(){ return 10000 + Math.round(upliftPct('flooring') * 100); }
/* Sell rate per square foot, in whole cents, rounded UP to the nearest 5c.
   Good $1.80, Better $7.95, Best $9.95 — assert these, they are the numbers
   on the price sheet. */
export function flooringSellRateCents(tier){
  var t = FLOORING.tiers[tier]; if(!t || !t.costSqftCents) return 0;
  var STEP = 5;                                            // round up to 5 cents
  return _ceilDiv(t.costSqftCents * _flUpBp(), (10000 - FLOORING.marginBp) * STEP) * STEP;
}
/* Job minimum, in whole cents, rounded UP to the nearest $5.
   Good $290, Better $1,195, Best $1,495. */
export function flooringSellMinCents(tier){
  var t = FLOORING.tiers[tier]; if(!t || !t.costMinCents) return 0;
  var STEP = 500;                                          // round up to $5
  return _ceilDiv(t.costMinCents * _flUpBp(), (10000 - FLOORING.marginBp) * STEP) * STEP;
}
/* Whole dollars for THIS shed. Area is the ENCLOSED floor — a porch deck is
   not floored and a loft is not a second floor to price, so neither counts.
   The same price on plywood and on concrete: the tier's cost already carries
   whichever prep that floor needs (enamel vs sealer, vapour barrier vs none). */
export function flooringPrice(tier, areaSqft){
  var rate = flooringSellRateCents(tier); if(!rate) return 0;
  var cents = Math.max(flooringSellMinCents(tier), (areaSqft||0) * rate);
  return Math.round(cents / 100);
}

/* FOUNDATION FLOOR FINISH — the single implementation, used by computePricing
   AND the Foundation step's finish list, so the price on the button cannot
   drift from the price in the quote. 'broom' is tiered by pad sqft (same
   break points as the interior drywall tiers, inclusive at the bottom the
   same way: exactly 125 pays SELL.broomTiers.mid, exactly 175 pays .over).
   'plain'/'coated' are flat, from SELL.foundationFinish. */
/* The promo taken off a pad whose list price is padList: never more than the
   pad itself, never negative. */
export function concretePromoAmount(padList){
  var a=+((SELL.concretePromo||{}).amount)||0;
  return Math.max(0, Math.min(a, +padList||0));
}
export const CONCRETE_STAIN_NAME = "Concrete Floor Stain (2 coats, customer\u2019s choice of color)";
/* The same coat sold over a slab the customer already has (Nando, 23 Oct
   2026): Behr concrete floor paint, same SELL.foundationFinish.coated price.
   Its own name so the quote says what it is; the pad line keeps its name so
   comps/overrides typed against it on older quotes still match. */
export const EXISTING_COAT_NAME = "Behr Concrete Floor Paint (2 coats, customer\u2019s choice of color)";
export function foundationFinishPrice(kind, sqft){
  if(kind==='broom'){
    var t=SELL.broomTiers;
    return (sqft>=t.breakHi) ? t.over : (sqft>=t.breakLo) ? t.mid : t.under;
  }
  return (SELL.foundationFinish[kind]||0);
}

/* GRAVEL FOUNDATION PRICE — flat job price banded by the shed's own
   footprint (enclosure sqft, same basis as padSqft/broom), from
   SELL.gravelTiers. Only sheds LARGER than a break pay the next tier up —
   exactly at a break point still pays the lower tier, same "inclusive at
   the bottom" convention broom/interior use for their own break points.
   Past maxSqft we don't offer a gravel pad at all — returns null so the
   caller can fall back / refuse rather than silently pricing it. */
export function gravelFoundationPrice(sqft){
  var t=SELL.gravelTiers;
  if(sqft>t.maxSqft) return null;
  return (sqft>t.break2) ? t.tier3 : (sqft>t.break1) ? t.tier2 : t.tier1;
}

/* ═══════════════════════════════════════════════════════════════════════
   ★★★  CUSTOMER SELL PRICES  (from Shed Pro Client Workbook, Jul 2026)  ★★★
   What the CUSTOMER pays — upcharges & option prices, NOT your cost.
   Customer price = base(by size) + these upcharges.  Profit = customer − cost.
   ⚠️ Not yet live on the customer number: needs the base-by-size table
      (SELL.baseSheets below) and, for most add-ons, a select button in the UI.
   Per-sqft items note their AREA BASIS — wall / floor / roof / own-size.
   ═══════════════════════════════════════════════════════════════════════ */
/* The shipped exterior paint rate, held as a constant as well as in SELL so
   the quote path has something sound to fall back to when an owner's saved
   pricing override leaves SELL.exteriorPaint.rate missing or unusable. */
/* Exterior paint is a FLAT fee, not a rate. Fernando, 18 Sep 2026: a small
   shed takes very nearly as much paint as a big one - you buy the same cans,
   the same primer, the same masking - so charging it per square foot was
   modelling a cost that does not actually vary that way. What varies with size
   is the TIME to paint it, and that is labour, priced below.
   This replaced $4/sqft of wall, which itself replaced a three-tier table that
   was a flat $7 in disguise: wall area is 2*(W+D)*wallH, so every shed sold
   cleared the top break and the two lower rates were unreachable. */
const PAINT_FLAT = 1400;

/* Build labour, per sqft of SHED FLOOR area - the shed's own size, the way it
   is quoted and talked about, not wall area. Bigger shed, more time.
   Keyed by wall height, because a taller shed of the same footprint genuinely
   is more wall to build and paint: pricing on footprint alone handed a 12x20
   with 10ft walls about $1,220 off, since none of its extra 147 sqft of wall
   reached this line. Same shape as SELL.wallHeight below, and the same heights.
   Each rate is fitted so that PAINT_FLAT + rate x footprint lands on what the
   old $7-a-wall-foot charge came to at that height, across 6x8 through 16x32.
   Worst residual runs about $260 at 8ft up to $810 at 12ft - the flat paint fee
   does not scale with height, so the rate has to absorb all of it. */
const LABOR_BY_HEIGHT = { 6: 5.00, 7: 6.50, 8: 7.75, 9: 9.75, 10: 11.50, 12: 14.50 };

/* The single charge paint and labour replaced: $7 per sqft of WALL area, which
   is what the old three-tier table always came to in practice. Kept only as the
   yardstick for the top-up below. Not a price, and read nowhere else. */
const LEGACY_FINISH_RATE = 7;


export let SELL = {
  /* INTERIOR FINISH — drywall, mud & paint.
     A FLAT JOB PRICE, tiered on FLOOR area (W x D), not a per-sq-ft rate.
     That is deliberate: the cost here is mostly mobilisation, taping and
     finish time, which does not scale linearly with a few extra feet, so a
     rate per sq ft would badly undercharge the small sheds and overcharge
     the big ones. Fernando's numbers, 20 Aug 2026.
       under 125 sqft ......... 3250
       125 up to 175 sqft ..... 3750
       175 sqft and over ...... 4000
     Boundaries are INCLUSIVE at the bottom of each tier: exactly 125 pays
     3750, exactly 175 pays 4000. A 10x12 (120) is the small tier, a 10x16
     (160) the middle, a 12x16 (192) the top.
     Floor area is the shed's full W x D. A porch does not reduce it — the
     enclosure stays full size and the roof simply carries on over the porch.
     unpaintedPct: "Drywall & Mud" is the same job without the painting, so it
     bills at a PERCENTAGE off the tier rather than a flat dollar delta. A
     percentage is right here — the painting scales with the job, so a fixed
     deduction would be too big a discount on a 12x20 and too small on an 8x8.
     15% off, Fernando, 20 Aug 2026:
       under 125 ....  3250 -> 2765
       125 to 175 ...  3750 -> 3190
       175 and over .  4000 -> 3400
     roundTo: 15% lands on half-dollars (2762.50, 3187.50). Nobody quotes a
     shed to the half dollar, so the unpainted figure snaps to the nearest 5.
     Set roundTo to 1 for exact cents, or 25 for a coarser number. */
  interior: {
    under:        3250,  // < breakLo sqft
    mid:          3750,  // breakLo .. breakHi
    over:         4000,  // >= breakHi
    breakLo:      125,   // sqft
    breakHi:      175,   // sqft
    unpaintedPct: 15,    // % off the tier for drywall-and-mud (no paint)
    roundTo:      5      // $ step the unpainted figure snaps to
  },

  // ── FOUNDATION (flat) ── Levelling on blocks is complimentary. Gravel is
  // blocks levelling PLUS pouring gravel over the site first — tiered by
  // shed sqft, see gravelTiers below, not this table.
  /* pad is the LIST price of the pour. Nando, 9 Oct 2026: list $3,500, with
     a $500 promo that made it $3,000 to pay. Nando, 17 Nov 2026: turn the
     promo off for winter (do not incentivize concrete pads). The promo group
     stays so it can be switched back on from Admin Pricing without touching
     the list price. 0 = no promo line; the customer pays the full $3,500.
     Existing saved quotes keep whatever promo was stamped on their redline. */
  foundation: { pad: 3500, blocks: 0, existing: 0 },

  // ── CONCRETE PAD PROMO ── taken off the pad's list price above, never off
  // the floor finish. Clamped to the pad price. 0 = no promo (the customer
  // pays the full list price). Off as of 17 Nov 2026.
  concretePromo: { amount: 0 },

  /* ── SPRINKLER RELOCATION ── per sprinkler head, by how far it moves.
     Nando, 9 Oct 2026: $300 to relocate a head up to 5 ft; past that, $100
     for every further 2 ft, a part of 2 ft counting as a whole one:
       up to 5 ft $300 · 6-7 ft $400 · 8-9 ft $500 · 10-11 ft $600 ...
     Billed in the site-prep phase (it happens before the pad goes down). */
  sprinkler: { base: 300, includedFt: 5, stepFt: 2, stepAmt: 100 },

  /* ── TRAVEL & FUEL SURCHARGE ── the default per-day amount offered in the
     CRM's adjustment tool. Staff enter the days (and may change the amount)
     per quote; nothing is charged unless they add one. Starts at 0 because no
     rate has been set yet — the CRM then asks for the amount every time. */
  travel: { perDay: 0 },
  /* Credit card surcharge on Stripe invoices (Nando, 9 Oct 2026: "a 3% fee for
     anyone paying electronically via Stripe"). OFF until switched on in Admin
     Pricing — Visa and Mastercard need 30 days' notice before a merchant starts
     surcharging. percent is capped at 3 (Visa's US ceiling) by cardFeeSettings.
     When on, a Stripe bill is EITHER bank transfer (ACH) with no fee, OR card
     with this surcharge on its own line; never both on one bill. */
  cardFee: { enabled: 0, percent: 3 },
  /* CASH, CHECK & BANK TRANSFER DISCOUNT (Nando, 9 Oct 2026: "build the cash or
     check or ACH discount. If credit card charge a 3% fee"). Replaces the card
     surcharge above, which Stripe-hosted invoices cannot carry.
     The posted price becomes the CARD price: a quote priced while this is on is
     stamped (redline.cardUplift = percent/100) and every figure on it reads at
     today's price x (1 + percent/100). Paying by anything but a card takes it
     back off — the discount is percent/(100+percent) of the regular price, so a
     non-card payer pays exactly today's price. OFF until Nando switches it on;
     a quote priced while it is off is never stamped and never changes. */
  cashDiscount: { enabled: 0, percent: 3 },
  /* The standard concrete Scope of Work (Nando, 12 Oct 2026), shown on every
     quote with concrete unless staff wrote one for that order. Admin →
     Pricing edits it like any other group. Words only: priced nowhere. */
  concreteScope: { text: CONCRETE_SCOPE_DEFAULT },

  // ── GRAVEL FOUNDATION ── tiered by the shed's own footprint (enclosure
  // sqft). $750 under 75 sqft, $1100 from 75-150 sqft, $1500 from 150-200
  // sqft. Not offered past 200 sqft — see maxSqft in gravelFoundationPrice.
  gravelTiers: { tier1: 750, tier2: 1100, tier3: 1500, break1: 75, break2: 150, maxSqft: 200 },

  // ── FOUNDATION FLOOR FINISH ── 'plain'/'coated' are flat; 'broom' is
  // tiered by pad sqft — see broomTiers below, not this table.
  foundationFinish: { plain: 0, coated: 300 },

  /* BROOM FINISH IS TIERED BY PAD AREA. Fernando, 21 Aug 2026:
       under 125 sqft ....  500
       125 up to 175 ....   750
       175 and over ....  1,000
     Same break points as the interior drywall tiers above, and inclusive at
     the bottom the same way: exactly 125 pays 750, exactly 175 pays 1,000.
     It is a flat figure per tier rather than a rate because broom finishing
     is mostly a labour-and-timing job — you get one window while the slab
     is right, and that does not scale smoothly with a few extra feet. */
  broomTiers: { under: 500, mid: 750, over: 1000, breakLo: 125, breakHi: 175 },

  // ── BASE PRICE BY SIZE ── ⚠️ FILL IN from the workbook's sheets.
  // Keyed by style sheet, then by "WxD" in feet. A porch is priced as its
  // own add-on below (porchFrontSqft / porchSideSqft) —
  // it does NOT change which sheet the base price comes from.
  //
  // Fill like:  aframe: { "8x8":2450, "8x10":2790, "8x12":3100, ... }
  // Missing cell -> quote falls back to the cost×margin proxy AND flags
  // itself in the redline, so a hole in the table is never silent.
  baseSheets: {
    "aframe":       {},  // A-Frame Style — A-frame, porch or not
    "barn":         {},  // Barn Style         — gambrel
    "leanto":       {},  // Single Slope       — lean-to
    "poolhouse":    {},  // Poolhouse          — 8/10/12 wide × 12–20 long
    "3peak":        {},  // 3 Peak — one cross gable, +X side wall
    "4peak":        {}   // 4 Peak — cross gable on both side walls
  },

  /* ── GRID WINDOW UPLIFT (was the Grids add-on, Nando 2 Nov 2026) ──
     pct% is now added to the matching base window price for each Grid
     window type (seedGridWindowPrices). The global add-on line is gone.
     shopDoorBase is unused (grid doors stay as their own door types).
     Admin -> Pricing can still override (group 'grids'). */
  grids: { pct: 30, shopDoorBase: 170 },

  /* ── PRICES THAT USED TO BE CODE CONSTANTS (23 Nov 2026) ──
     Moved into SELL so a store-wide price change can be made from the saved
     pricing snapshot (Admin Pricing / pricing_config) alone, with nothing
     left behind in code. The shipped values are exactly what the constants
     were, so this changes no price on its own.
       finishFloor.rate  - the old $7 per sqft of WALL area that paint + labour
                           is topped up to (see FINISH SHORTFALL below).
       rollupColor       - factory black/brown curtain upcharge on roll-ups.
       upliftPct.flooring  - % on top of the cost/margin flooring sell rate
                             and job minimum.
       upliftPct.baseProxy - % on top of the cost x margin base price used for
                             sizes that have no base-sheet cell. */
  finishFloor: { rate: LEGACY_FINISH_RATE },
  rollupColor: { white: 0, black: 100, brown: 100 },
  upliftPct: { flooring: 0, baseProxy: 0 },

  // ── DOORS (upcharge over the included 5' Double) ──
  doors: {
    "5' Double": 0, "5' Double Craftsman": 50, "5' Double (X-Trim)": 80,
    "5' Double (Arch Trim)": 80, "5' Double (4 Panel)": 80,
    "6' Double": 60, "6' Double Craftsman": 105, "6' Double (X-Trim)": 130,
    "6' Double (Arch Trim)": 130, "6' Double (4-Panel)": 130,
    "7' Double": 120, "7' Double Craftsman": 160, "7' Double (X-Trim)": 160,
    "7' Double (Arch Trim)": 160, "7' Double (4 Panel)": 160,
    "6' Roll Up": 790, "7' Roll Up": 890, "8' Roll Up": 945,
    "3' Single": 80, "3' Single Craftsman": 130, "3' Single (X-Trim)": 160,
    "3' Single (Arch Trim)": 160, "3' Single (4 Panel)": 160,
    "3'6\" Single": 80, "3'6\" Single Craftsman": 130, "3'6\" Single (X-Trim)": 160,
    "3'6\" Single (Arch Trim)": 160, "3'6\" Single (4 Panel)": 130,
    "36\" Residential 6 Panel": 525, "36\" Residential Half Lite": 580,
    "36\" Residential Full Lite": 630,
    "36\" Residential 6 Panel (Black)": 565, "36\" Residential Half Lite (Black)": 620,
    "36\" Residential Full Lite (Black)": 670,
    "5' Cedar Double": 700, "6' Cedar Double": 1000, "7' Cedar Double": 1100, "8' Cedar Double": 1100,
    /* The cedar SINGLE is the same product as the double — same cedar leaf,
       same rails and stiles, same transom lites and cedar casing — with one
       leaf instead of two. Priced as its own pair of entries rather than as
       a fraction of a double: the casing, transom and hardware cost the same
       whatever the leaf count, so half the width is nowhere near half the
       price — $500 and $600 against the 5' double's $700, ShedPro's own
       numbers. Admin \u2192 Pricing \u2192 Doors overrides this table if they move. */
    "3' Cedar Single": 500, "3'6\" Cedar Single": 600,
    "Fairytale Entry": 700, "9' Garage Door": 600,

    // Home-Depot-sourced doors — cost × 1.3, computed from COST.doorHomeDepot
    // above rather than typed by hand, so the two numbers can't drift apart.
    // ⚠️ Cost is a researched estimate, not a confirmed live price — see the
    // "verified: false" flags on COST.doorHomeDepot. Re-check before quoting.
    "72\" Residential Double 6 Panel": Math.round(COST.doorHomeDepot.residentialDouble.cost*1.3),
    "Sliding Glass Door 6' (60x80)":   Math.round(COST.doorHomeDepot.slidingGlass.cost*1.3),

    // No separately researched Home Depot cost for these three — a search
    // for a double full-lite door didn't turn up a reliable, comparable
    // price. Derived instead from patterns already IN this table: full-lite
    // costs 20% more than 6-panel on the existing single residential door
    // (630 vs 525), and black costs a flat +$40 over white on every
    // existing residential style. These are internal estimates from a real
    // pattern, not independently sourced prices — confirm real SKUs when
    // you get a chance.
    "72\" Residential Double Full Lite":         Math.round(COST.doorHomeDepot.residentialDouble.cost*1.3*1.2),
    "72\" Residential Double Full Lite (Black)":  Math.round(COST.doorHomeDepot.residentialDouble.cost*1.3*1.2)+40,
    "Sliding Glass Door 6' (60x80) (Black)":      Math.round(COST.doorHomeDepot.slidingGlass.cost*1.3)+40
  },

  /* ── SHED DORMERS (flat, per side) ──
     Not on a straight $/ft line — 6ft is $191.67/ft, 8ft is $176.25/ft,
     10ft is $155/ft. That's still MORE total dollars for a bigger dormer
     (1150 < 1410 < 1550) — only the per-foot RATE drops, the same
     economies-of-scale shape as the porch/interior tiers elsewhere in this
     table (a bigger job has more of it, but the fixed setup cost — cutting
     the roof, framing the valley — is spread over more feet). Read as "the
     bigger one is cheaper" if you're only looking at $/ft, not the total.
     12ft added in v388 with no real price yet, then filled in here as a
     straight-line fit through the three known totals (least-squares:
     price = 570 + 100×width, R² close enough that it lands within $40 of
     all three actual points) rather than left TBD — replace with a real
     number whenever one exists; this is an estimate, not a workbook price. */
  dormers: { 6: 1150, 8: 1410, 10: 1550, 12: 1770 },

  // ── PORCH (customer, add-on — NOT a base-sheet switch) ──
  // Front (end) porch: Standard finish is a flat fee by depth. Upgraded
  // finish tiers are priced per sqft, where sqft = depth × shed width
  // ("fit width of shed" — same on every tier). Side porch is currently
  // only offered as a fixed 4'x6' box, so only depth "4" has a price.
  /* v371 — EVERY PORCH IS PER SQFT NOW.
     porchFrontFlat was {4:400, 6:600} and porchSideFlat {4:400}. Those are
     not flat prices, they are $8.33/sqft frozen at a 12ft span: 400/48 and
     600/72 both come to 8.333. Frozen, they only priced a 12ft shed right —
     the same $400 covered 32 sqft on an 8ft-wide shed ($12.50/sqft) and 80
     sqft on a 20ft one ($5.00/sqft). Bigger shed, more porch given away.
     As a rate it scales, and the missing cells stop mattering: 8ft front and
     6/8ft side had no entry and quoted TBD purely because nobody had typed a
     number for a depth the designer only started offering in v354.
     'standard' is a tier like any other now, so it lives in the same table.
     FRONT spans the shed's WIDTH; SIDE spans its LENGTH — spLen is built from
     the enclosure length, so a 4ft side porch on a 12x20 is 80 sqft, not 48. */
  porchFrontSqft: {
    "standard": 8.33,
    "Basic Awning": 13, "Wood Floor Awning": 15, "Composite Awning": 25,
    "Posts & Beam, Finished Ceiling": 28, "Posts, Beams & Composite Floor": 35
  },
  porchSideSqft: { "standard": 8.33 },

  /* ── PARTIAL PORCH ADJUSTMENTS ── ⚠️ PLACEHOLDERS, NOT PRICES.
     A partial porch (shorter than the wall) bills the same per-sqft rate as
     a full one — porchFrontSqft/porchSideSqft x depth x LENGTH — until
     Fernando sets real numbers. These two hooks are here so that can happen
     as an override, without a code change:
       flat — added to every partial porch (return walls, extra corner trim
              and the header pocket do not shrink with the porch)
       min  — the partial porch line never quotes below this
     Both 0 = off, which is exactly the plain per-sqft price. */
  porchPartial: { flat: 0, min: 0 },

  /* ── PORCH DECKING (upcharge, per sqft of porch) ──
     This is where the porch upgrade money lives now. It used to live in the
     porchFrontSqft finish tiers, which ran to $35/sqft and were invisible:
     nothing in the designer's 3D read PORCH_TIER, so a customer picking
     "Posts, Beams & Composite Floor" saw the identical shed and a price
     $1,900 higher on a 72 sqft porch. Meanwhile PORCH_DECK — pressure-treated
     against composite — did change the 3D, was sent up with every config, and
     was never priced at all. The page charged for the invisible choice and
     gave away the visible one.

     So the charge moved onto the control the customer can see. The rate is
     derived from what the old tier table already implied composite flooring
     was worth: Wood Floor Awning 15 -> Composite Awning 25 is +$10/sqft, and
     Posts & Beam Finished Ceiling 28 -> Posts Beams & Composite Floor 35 is
     +$7. This sits between them. It is an editable override like every other
     rate here, so it can be moved without a deploy.

     'pt' is 0 because the standard porch rate already includes a
     pressure-treated floor. 'none' is also 0 rather than a credit — a
     deckless porch is not currently discounted, and making it one would be a
     price cut nobody asked for. Worth revisiting: the standard rate is
     charging for a floor that is not being built. */
  porchDeckSqft: { "none": 0, "pt": 0, "composite": 8.50 },

  // ── WALL HEIGHT (upcharge, per sqft of wall area — 8ft is the included standard) ──
  wallHeight: { 6: 1.00, 7: 1.00, 8: 0, 9: 2.00, 10: 3.00, 12: 5.00 },

  // ── WINDOWS (customer price each) ──
  windows: {
    "White Vinyl 18x24": 130, "White Vinyl 24x30": 185, "White Vinyl 36x24": 190, "White Vinyl 36x36": 310,
    "Black Vinyl 18x24": 290, "Black Vinyl 24x36": 395, "Black Vinyl 36x24": 395, "Black Vinyl 36x36": 445,
    /* 72x48 XO slider + 24x80 fixed sidelight (owner, 21 Oct 2026): Home Depot
       retail cost x 1.50, nearest $5. Black 72x48: Ply Gem Select 72x48SELSL
       black $448 -> 670. White 72x48: Milgard V150 6110B-6040T $358 -> 535.
       24x80 sidelight: HD's only 24x80 fixed unit is TEZA PW652480B (aluminum)
       $1,406.25 -> 2110; no white 24x80 fixed found, same cost used. */
    "Black Vinyl 72x48": 670, "White Vinyl 72x48": 535,
    "Black Sidelight 24x80": 2110, "White Sidelight 24x80": 2110,
    "White Aluminum 12x12": 80, "White Aluminum 18x27": 110, "White Aluminum 24x36": 155,
    "Brown Aluminum 12x12": 80, "Brown Aluminum 18x27": 110, "Brown Aluminum 24x36": 155,
    "Black Aluminum 12x12": 80, "Black Aluminum 18x27": 180, "Black Aluminum 24x36": 280,
    "White Transom 3x10": 80, "White Transom 5x10": 120,
    "Brown Transom 3x10": 80, "Brown Transom 5x10": 120,
    "Black Transom 3x10": 105, "Black Transom 5x10": 140,
    "24x48 Insulated": 45, "Transom 87x10": 200,
    /* VERTICAL TRANSOMS (fixed, double-pane PVC; Nando, 4 Dec 2026): supplier
       retail x 1.50, nearest $5 - the same rule as the 72x48 and sidelight.
       Shed Windows and More (shop.shedwindowsandmore.com), prices seen 4 Dec
       2026: 12x24 White HT1224TLEC $134.95, Black HT1224TLEC-BLK $90.00;
       12x30 White HT1230TLEC $139.95, Black $142.20. No 14x36 is sold, so
       14x36 is priced from the nearest larger unit, 16x36: White $179.95,
       Black $120.60. */
    /* Black 12x24 and 14x36 are set to the white price (Nando, 4 Dec 2026):
       the supplier's lower black prices are "Coming Soon" listings that look
       like placeholders, and black shouldn't sell for less than white. */
    "White Transom 12x24": 200, "Black Transom 12x24": 200,
    "White Transom 12x30": 210, "Black Transom 12x30": 215,
    "White Transom 14x36": 270, "Black Transom 14x36": 270,

    /* PREMIUM \u2014 ShedPro's own numbers, replacing the placeholders these
       shipped with. Same four sizes for both products, so the two ladders read
       against each other: the lift-up is the dearer of the two at every size,
       by roughly $1,200 to $1,700.
       They must never be left blank. An unpriced window does NOT quote as TBD
       \u2014 sellWindowPrice falls through to the nearest WHITE VINYL by area,
       so a blank entry would put a 96x48 on a quote at $310 with only a note
       to say otherwise. Admin \u2192 Pricing \u2192 Windows overrides all eight. */
    "Black Bi-Fold Bar 48x36": 2495,
    "Black Bi-Fold Bar 60x42": 3495,
    "Black Bi-Fold Bar 72x42": 3995,
    "Black Bi-Fold Bar 96x48": 5795,
    "Black Lift-Up Bar 48x36": 3695,
    "Black Lift-Up Bar 60x42": 4995,
    "Black Lift-Up Bar 72x42": 5995,
    "Black Lift-Up Bar 96x48": 7495
  },

  // ── SIDING (upcharge, per sqft of WALL AREA) ──
  siding: {
    "vertical": 0,        // Vertical T11 — included
    "horizontal": 2.00,   // Horizontal Panel (seamed every 8')
    "board-batten": 2.50, // Board & Batten
    // 1x6 knotty pine T&G at $2.05/sq ft vs LP around $1.36 -> +$0.69.
    // Excludes stain, which pine MUST have on all six faces.
    "pine": 0.70
  },

  /* ── EXTERIOR PAINT (flat fee per shed) ──
     Covers the LP SmartSide siding AND the trim. NOT charged for pine siding
     — pine gets STAINED, a separate mandatory finish step (see siding.pine
     above), never painted. */
  exteriorPaint: { flat: PAINT_FLAT },

  /* ── BUILD LABOUR ($/sqft of SHED FLOOR AREA, by wall height) ──
     The time to build and paint it, which scales with both footprint and how
     tall the walls are. Charged on the same builds as exterior paint, and
     folded into the Base Shed line on the customer's quote rather than shown
     as a line of its own. */
  labor: Object.assign({}, LABOR_BY_HEIGHT),

  // ── ELECTRICAL PACKAGES (flat) ── Basic / Core / Essential only — the old
  // "Standard" tier and its a la carte variant were dropped Sep 2026
  // (shedpro-utah.com/gallery only ever listed three tiers). "Exterior
  // Light" stays: a standalone add-on, not a package. See ELEC_MAP below for
  // what maps a designer selection ('basic'/'core'/'essential') to these.
  electrical: {
    "Basic": 840, "Core": 2300, "Essential": 3000, "Exterior Light": 150
  },

  // ── ADDITIONAL OPTIONS ──
  options: {
    flat: {   // fixed price each
      "Shutters": 60, "Flowerboxes": 90,
      "Roof Ridge Vent": 263, "8x16 Gable/Wall Vent": 30, "Roof Vent": 53,
      "Cupola 16\" Black Roof": 600, "Cupola 16\" Copper Roof": 600,
      "Skylight": 184, "Stairs": 420, "Stationary Ladder": 105, "Attic Pull-Down Ladder": 375,
      // Metal ramps at the drive-in door, so a quad can be ridden in. Flat for
      // the shed, not per door: it is one item on one delivery.
      "Ramp": 200,
      // Site clearance, priced flat rather than by size: the work is a crew and
      // a dump run either way, and quoting it per square foot would invite an
      // argument about measurements before anyone has seen the site.
      // Both $1,000 as of Sep 2026 — breaking up and hauling a slab is the same
      // day's work as taking an old shed away, so it stopped being the cheaper
      // of the two.
      "Shed Removal": 1000, "Concrete Removal": 1000,
      /* THE EXTERIOR BAR LEDGE. ONE price per ledge, whatever the window is —
         ShedPro quotes it that way, so it lives in `flat` rather than being
         computed per foot. It was built per-linear-foot first, which charged a
         4ft bar less than an 8ft one; the number below replaces that MODEL,
         not just its rate. Admin → Pricing → options.flat overrides it. */
      "Exterior Bar Ledge": 695
    },
    perLinFt: { // × linear feet the customer specifies
      "16\" Deep Shelving": 15, "24\" Deep Shelving": 17,
      // Nando, 12 Oct 2026: $15 per linear foot of ridge, replacing the flat
      // $263 ("Roof Ridge Vent" in flat stays for anything that reads it).
      "Roof Ridge Vent": 15
    },
    perSqft: {  // × area — see basis for each
      "Loft":               {rate:3.00,  basis:"loft"},   // customer-specified loft size
      "Pine Soffit":        {rate:3.00,  basis:"soffit"}, // single-slope only, soffit sqft
      "Floor Weather Guard":{rate:5.25,  basis:"floor"},
      "Radiant Roof Barrier":{rate:1.05, basis:"roof"},   // inside roof area
      "House Wrap":         {rate:3.10,  basis:"wall"},
      "Hurricane Ties":     {rate:1.00,  basis:"floor"},
      /* Insulation + 6-mil vapor barrier, per sqft of shell (walls + roof).
         Was 2135/192 floor (Mills 12x16 quote); 2 Nov 2026 -> $3.30 shell so
         taller walls / steeper roofs are paid for. 12x16x8 ~= $2,135. */
      "Insulation":         {rate:3.30, basis:"shell"},
      /* Closed-cell spray foam, contracted out. Contract ~ $3.00/sqft for 2in
         closed-cell (Hansen Insulation UT, Oct 2026) over walls + roof deck
         ~= 3.45x floor area on a 12x16 8ft gable -> ~$10.50/floor sqft.
         Sold at ~50% margin: 3.00 / 0.5 = $6.00 per sqft of SPRAYED SURFACE.
         Audit 2 Nov 2026: was $21/floor sqft, which only matched a 12x16x8
         (663 sqft shell / 192 floor = 3.45x). Billed on walls + roof deck of
         the enclosed room so 9'/10' walls and steeper pitch are paid for;
         12x16x8 @6/12 = 663 sqft -> $3,976 (old $4,032). */
      "Spray Foam Insulation":{rate:6.00, basis:"shell"}
    }
  }
};

/* ── WHICH BASE SHEET? ────────────────────────────────────────────────────
   The designer's styles resolve to one of the workbook's sheets. A porch
   does NOT change which sheet is read anymore — it's priced as its own
   add-on (porchFrontSqft / porchSideSqft) on top of
   whatever the shed's own base price is.
      gable   -> aframe          (A-Frame Style)
      barn    -> barn            (Barn Style)
      leanto  -> leanto          (Single Slope)
      hip     -> poolhouse       (Poolhouse)
   3 Peak / 4 Peak have sheets but no geometry in the designer yet.        */
export const SHEET_LABEL = {
  "aframe":"Gable / A-Frame", "barn":"Barn", "leanto":"Single Slope", "poolhouse":"Poolhouse",
  "3peak":"3 Peak", "4peak":"4 Peak"
};
function sellSheetKey(){
  var st  = (typeof STYLE!=='undefined') ? STYLE : 'gable';
  if(st==='barn')   return 'barn';
  if(st==='leanto') return 'leanto';
  if(st==='hip')    return 'poolhouse';
  /* 3 Peak and 4 Peak have their own workbook sheets and were falling through
     to 'aframe' — so a cross gable was quoting off the A-Frame base table.
     Invisible while baseSheets is empty (everything proxies off cost x margin
     either way), but it would have silently mispriced every one of them the
     day those cells got filled in. */
  if(st==='3peak')  return '3peak';
  if(st==='4peak')  return '4peak';
  return 'aframe';
}
// Customer base for W×D off a sheet. null = cell not entered yet, so the
// caller falls back to the proxy and flags the quote.
function sellBaseFor(W, D, sheet){
  var t = SELL.baseSheets[sheet || sellSheetKey()];
  if(!t) return null;
  var v = t[W+'x'+D];
  if(v==null) v = t[D+'x'+W];   // the workbook may list a size either way round
  return (typeof v==='number' && v>0) ? v : null;
}

// Single source of truth for the porch price line — used by both the UI
// (live price on the porch page's buttons) and computePricing(), so they
// can never drift apart. loc: 'front'|'side'. tier: 'standard' or one of
// porchFrontSqft's keys (front only). shedW: the shed's own width in ft,
// for the per-sqft tiers (sqft = depth × shedW, "fit width of shed").
/* Single rate path. shedSpan is the run the porch covers: the WIDTH for a
   front porch, the LENGTH for a side one, because the side porch roof is
   built as spLen = enclosure length + overhangs and runs the whole wall. */
/* partial: true when shedSpan is a PARTIAL porch's own length rather than
   the whole wall. It names the line "4' x 4' Side Porch" and applies the
   SELL.porchPartial flat/min hooks (both 0 today, so the price is the same
   per-sqft number a full porch of that area would get). */
export function porchLineFor(loc, depth, tier, shedSpan, partial){
  if(loc!=='front' && loc!=='side') return null;
  if(!(depth>0)) return null;
  var tbl  = (loc==='side') ? SELL.porchSideSqft : SELL.porchFrontSqft;
  var key  = (!tier || tier==='standard') ? 'standard' : tier;
  var rate = tbl[key];
  var sqft = Math.round(depth * (shedSpan||0));
  var label= (loc==='side' ? "' Side Porch" : "' Front Porch")
           + (key==='standard' ? '' : ' \u2014 '+key)
           + ' ('+sqft+' sqft)';
  var price = rate ? Math.round(rate*sqft) : 0;
  if(partial && rate){
    var pp = SELL.porchPartial || {};
    var flat = (typeof pp.flat==='number' && isFinite(pp.flat) && pp.flat>0) ? pp.flat : 0;
    var min  = (typeof pp.min ==='number' && isFinite(pp.min)  && pp.min >0) ? pp.min  : 0;
    price = Math.max(Math.round(price + flat), Math.round(min));
  }
  var name = partial ? (depth+"' \u00d7 "+(+shedSpan||0)+label) : (depth+label);
  return { price: price, name: name, unpriced: !rate };
}

/* The porch's own square footage — the area both the porch line and the
   decking line bill on, so they cannot disagree about how big the porch is.
   A front porch spans the shed's WIDTH, a side porch its LENGTH, matching
   porchLineFor's shedSpan argument. */
export function porchSqftFor(loc, depth, shedSpan){
  if(loc!=='front' && loc!=='side') return 0;
  if(!(depth>0)) return 0;
  return Math.round(depth * (shedSpan||0));
}
/* The decking upcharge. Separate from porchLineFor because it is a different
   question — porchLineFor prices the porch, this prices what you walk on —
   and because the designer needs to label its deck buttons with these prices
   without re-deriving a rate on the client. Unknown deck ids charge nothing
   rather than falling back to the composite rate: a typo must not invent a
   charge. */
export function porchDeckLineFor(loc, depth, deck, shedSpan){
  var sqft = porchSqftFor(loc, depth, shedSpan);
  if(!sqft) return null;
  var id = String(deck || 'pt');
  var rate = (SELL.porchDeckSqft || {})[id];
  if(!(typeof rate === 'number' && isFinite(rate) && rate > 0)) return null;
  return {
    price: Math.round(rate * sqft),
    name: 'Composite Porch Decking (' + sqft + ' sqft)',
    unpriced: false
  };
}

// Area helpers for per-sqft sell items (feet). wallH from the wall-height map.
export function wallAreaFt(W,D,wallHft){ return 2*(W+D)*wallHObjFor(wallHft).heightFt; }
function floorAreaFt(W,D){ return W*D; }
function roofAreaFt(W,D){ var hs=W/2, rise=hs*(PITCHVAL()/12); return Math.sqrt(hs*hs+rise*rise)*2*D; }
// Compute a per-sqft option's price given the current build + optional custom area.
export function sellPerSqft(name, W, D, wallHft, customArea){
  var o=SELL.options.perSqft[name]; if(!o) return 0;
  var a;
  if(o.basis==='wall') a=wallAreaFt(W,D,wallHft);
  else if(o.basis==='floor') a=floorAreaFt(W,D);
  else if(o.basis==='roof') a=roofAreaFt(W,D);
  else if(o.basis==='shell') a=wallAreaFt(W,D,wallHft)+roofAreaFt(W,D);
  else a=(customArea||0);   // loft / soffit — customer specifies the sqft
  return o.rate*a;
}

// ── LUMBER / MATERIAL PRICES (HD confirmed or estimated) ────────────────
var PT_JOIST = { 8:9.48, 10:15.48, 12:19.97, 14:24.97, 16:28.97 };
var STUD_PRICE = { 8:3.95, 10:6.48, 12:8.97, 16:11.97 };
var PLY_HALF = 34.98, OSB_34 = 35.67, LP_PANEL = 51.98;
var SHINGLE = 44.97, FELT_ROLL = 34.97;
var NAIL_16D = 26.76, NAIL_ROOF = 12.47;
var VENT_UNIT_COST = 16.97;

function joistBoard(span){
  if(span<=8)  return {len:8,  price:PT_JOIST[8]};
  if(span<=10) return {len:10, price:PT_JOIST[10]};
  if(span<=12) return {len:12, price:PT_JOIST[12]};
  if(span<=14) return {len:14, price:PT_JOIST[14]};
  return            {len:16, price:PT_JOIST[16]};
}
function stud4(need){
  if(need<=8)  return {len:8,  price:STUD_PRICE[8]};
  if(need<=10) return {len:10, price:STUD_PRICE[10]};
  if(need<=12) return {len:12, price:STUD_PRICE[12]};
  return            {len:16, price:STUD_PRICE[16]};
}

// ── WALL HEIGHTS — map the designer's integer H (ft) to a stud spec ──────
// The calculator's "8ft standard" uses a 92-5/8" precut => 7.71 heightFt.
var WALL_HEIGHTS = {
  6:  {heightFt:6,    studPrice:3.50},
  7:  {heightFt:7,    studPrice:3.75},
  8:  {heightFt:7.71, studPrice:3.95},   // standard precut
  9:  {heightFt:9,    studPrice:6.48},
  10: {heightFt:10,   studPrice:8.97},
  12: {heightFt:12,   studPrice:11.97}
};
function wallHObjFor(hFt){
  return WALL_HEIGHTS[hFt] || WALL_HEIGHTS[8];
}

// ── SIDING (per-unit; qty derived dynamically for continuous sizes) ──────
// Designer SIDING ids: "vertical" | "horizontal" | "board-batten"
var SIDING_MAP = {
  "vertical":     {perUnit:12.75, kind:"strip"},   // LP SmartSide vertical strip
  "board-batten": {perUnit:12.75, kind:"strip"},
  "horizontal":   {perUnit:12.75, kind:"strip"},
  "t111":         {perUnit:51.98, kind:"panel"}    // panel (fallback)
};
function sidingCost(sidingId, W, D, wallHft){
  var opt = SIDING_MAP[sidingId] || SIDING_MAP["vertical"];
  var wallH = wallHObjFor(wallHft).heightFt;
  if(opt.kind==="panel"){
    var sheets = Math.ceil((2*(W+D)*wallH)/32);
    return {qty:sheets, unit:opt.perUnit, cost:sheets*opt.perUnit};
  }
  // strip siding: 8"-wide x 16' pieces; cover perimeter*height area.
  // (2*(W+D)) ft perimeter * wallH ft => sqft; each 8"x16' piece = 10.67 sqft.
  var area = 2*(W+D)*wallH;
  var pcs  = Math.ceil(area / ((8/12)*16));
  return {qty:pcs, unit:opt.perUnit, cost:pcs*opt.perUnit};
}

// ── CORE FRAMING (dimension-driven, matches computeFramingSections) ──────
function framingCost(W, D, wallHft){
  var OC = 16/12;
  var wh = wallHObjFor(wallHft);
  var wallH = wh.heightFt;
  var lines = [];
  var add = function(label, qty, price){ var t=qty*price; lines.push({label:label, qty:qty, unit:price, total:t}); return t; };
  var total = 0;

  // Floor
  var jb = joistBoard(W);
  var joistCt = Math.ceil(D/OC)+1;
  total += add("2x6x"+jb.len+" PT Floor Joists", joistCt, jb.price);
  var subfloorSh = Math.ceil((W*D)/32);
  total += add('3/4" T&G OSB Subfloor (4x8)', subfloorSh, OSB_34);

  // Walls
  var fbStuds = (Math.ceil(W/OC)+1)*2;
  var sideStuds = (Math.ceil(D/OC)+1)*2;
  var totalStuds = fbStuds+sideStuds+16;
  total += add("2x4 Wall Studs (16\" OC + corners)", totalStuds, wh.studPrice);
  var fbPlate = stud4(W);
  total += add("2x4x"+fbPlate.len+" Front/Back Plates", 6, fbPlate.price);
  var sidePlatePcs = Math.ceil(D/8)*6;
  total += add("2x4x8 Side Plates (spliced)", sidePlatePcs, STUD_PRICE[8]);

  // Roof framing (A-frame baseline; barn/leanto handled via roofExtra below)
  var hs = W/2, rise = hs*(PITCHVAL()/12);
  var rLen = Math.sqrt(hs*hs+rise*rise);
  var rfBoard = stud4(rLen);
  var rafterCt = (Math.ceil(D/OC)+1)*2;
  total += add("2x4x"+rfBoard.len+" Rafters", rafterCt, rfBoard.price);

  // Roof deck + roofing (sloped area)
  var roofArea = rLen*2*D;
  var plySh = Math.ceil(roofArea/32);
  total += add('1/2" Plywood Roof Deck (4x8)', plySh, PLY_HALF);
  // Metal roof REPLACES shingles+felt at the Metal Mart $/sqft rate; otherwise
  // charge 40-yr architectural shingles + felt underlayment.
  var isMetal = (typeof ROOFTYPE!=='undefined' && ROOFTYPE==='metal');
  if(isMetal){
    total += add("Metal Roofing ("+Math.round(roofArea)+" sqft @ $"+COST.metalRoofPerSqft.toFixed(2)+")", Math.round(roofArea), COST.metalRoofPerSqft);
  } else {
    var shingles = Math.ceil(roofArea*1.1/100*3);
    total += add("40-yr Architectural Shingles", shingles, SHINGLE);
    var felt = Math.ceil(roofArea/200);
    total += add("#30 Felt Underlayment (roll)", felt, FELT_ROLL);
  }

  // Fasteners
  var nailBoxes = W*D>=200?2:1;
  total += add("16d Framing Nails (5lb box)", nailBoxes, NAIL_16D);
  total += add("Roofing Nails (1lb)", 1, NAIL_ROOF);

  return {total:total, lines:lines, roofArea:roofArea, rLen:rLen, rafterCt:rafterCt};
}

// Pitch id/number helper — the designer stores PITCH as a rise number (6,8,10,12)
function PITCHVAL(){ return (typeof PITCH!=='undefined') ? PITCH : 6; }

// ── ROOF-OPTIONS DELTA (pitch upgrade + overhang), matches calculator ────
function roofDeltaCost(W, D){
  var OC = 16/12;
  var rafterCount = (Math.ceil(D/OC)+1)*2;
  var L6=3.95, L8=6.48, FASCIA8=8.50;
  function rl(hs,rise){ return Math.sqrt(hs*hs+rise*rise); }
  // pitch delta vs the 6/12 baseline
  var bl = rl(W/2, W/2*(6/12));
  var nl = rl(W/2, W/2*(PITCHVAL()/12));
  var bp = bl<=6?L6:L8, np = nl<=6?L6:L8;
  var pitchDelta = Math.max(0, (np-bp)*rafterCount);
  // overhang: designer OVTYPE "gable"(flush) or "all4"(overhang); OVH inches
  var ohTotal;
  if(OVTYPE==="gable"){
    ohTotal = 2*FASCIA8;                       // fascia on gable ends only
  } else {
    var ft = OVH/12;
    var el = bl+ft;
    var ep = el<=6?L6:L8;
    var erc = (ep-bp)*rafterCount;
    ohTotal = erc + 4*FASCIA8;                 // extended tails + fascia all 4
  }
  return pitchDelta + ohTotal;
}

// ── BARN / LEAN-TO roof adjustment ───────────────────────────────────────
// The calculator only models gable + multi-peak. For the designer's barn and
// lean-to we approximate the roof-material delta off the gable baseline:
//   barn (gambrel): more sloped area & framing -> ~1.25x roof material
//   leanto (single slope): shallower, less area -> ~0.9x
function styleRoofFactor(){
  if(STYLE==="barn")   return 1.25;
  if(STYLE==="leanto") return 0.90;
  return 1.0;
}

// ── DOOR COST: rough shop-built material takeoff, scaled by door size ─────
// plywood face + 2x4 framing (perimeter × factor) + hardware.
function doorMaterialCost(wIn, hIn, isDouble){
  var m = COST.doorMaterial;
  var faceSqft = (wIn*hIn)/144;
  var plywood  = faceSqft * m.plywoodPerSqft;
  var perimFt  = 2*(wIn+hIn)/12;
  var framing  = perimFt * m.framingFactor * m.framing2x4PerFt;
  var hardware = isDouble ? m.hardwareDouble : m.hardwareSingle;
  return plywood + framing + hardware;
}
// Doors bought pre-hung from Home Depot aren't "shop-built plywood" — the
// formula below assumes a face + 2x4 frame you cut and assemble, which
// wildly understates the real cost of a purchased unit. Style-match these
// to their real COST.doorHomeDepot cost before falling through to the
// shop-built estimate (which still applies to the doors ShedPro actually
// builds in-house).
var HD_DOOR_COST = {
  resDouble:  { name: COST.doorHomeDepot.residentialDouble.sku+" (Home Depot)", cost: COST.doorHomeDepot.residentialDouble.cost },
  slideglass: { name: COST.doorHomeDepot.slidingGlass.sku+" (Home Depot)",      cost: COST.doorHomeDepot.slidingGlass.cost },
  // No sourced Home Depot cost for these three (see SELL.doors comment) —
  // back the cost out of the estimated sell price instead of falling
  // through to the shop-built formula, which would be even further off.
  // Labeled "(estimated)" rather than "(Home Depot)" so it reads as the
  // lower-confidence number it is.
  resDoubleFull:  { name: "Residential Double Full Lite (estimated)", cost: Math.round(COST.doorHomeDepot.residentialDouble.cost*1.2*100)/100 },
  resDoubleFullB: { name: "Residential Double Full Lite, Black (estimated)", cost: Math.round(COST.doorHomeDepot.residentialDouble.cost*1.2*100)/100 + 31 },
  slideglassB:    { name: "Sliding Glass Door, Black (estimated)", cost: COST.doorHomeDepot.slidingGlass.cost + 31 }
};
function doorSkuFor(dd){
  if(HD_DOOR_COST[dd.style]) return HD_DOOR_COST[dd.style];
  var wIn = dd.w||60, hIn = dd.h||76;
  var isDouble = wIn > 44;   // 5'/6'/7' doubles vs 3'/3'6" singles
  var nm = isDouble ? (wIn<=64?"5ft Double":wIn<=76?"6ft Double":"7ft Double")
                    : (wIn<=38?"3ft Single":"3'6\" Single");
  return {name:nm+" Door (shop-built)", cost:doorMaterialCost(wIn, hIn, isDouble)};
}
function windowSkuFor(wd){
  var wIn=wd.w||24, hIn=wd.h||36;
  var a = wIn*hIn;
  if(a<=18*24+1) return {name:"~18x24 window", cost:COST.window.small};
  if(a<=24*30+1) return {name:"~24x30 window", cost:COST.window.medium};
  if(a<=36*24+1) return {name:"~24x36 window", cost:COST.window.large};
  return            {name:"~36x36 window", cost:COST.window.xlarge};
}

// Map a placed door {w, style} to its Client-Workbook name + customer upcharge.
// Widths (in): 36→3' single, 42→3'6" single, 60→5' dbl, 72→6' dbl, 84→7' dbl.
function sellDoorName(dd){
  var w=dd.w||60;
  var st = dd.style||'basic';
  if(st==='rollup'){
    var gl=(w<=76)?"6'":(w<=90)?"7'":"8'";
    return { base: gl+" Roll Up", key: gl+" Roll Up", panel4:false };
  }
  // Cedar, Fairytale, and the 36" Residential styles are their own SELL.doors
  // entries (not width/trim variants of a plain door) — map them directly so
  // they don't fall through to the cheap plain-door price below.
  // The cedar single is its own style id, not a narrow 'cedar'. Width alone
  // can't tell the two apart safely: the ladders would have to meet at some
  // inch, and a door that lands on the wrong side of it prices as the wrong
  // product silently. Two ids, two ladders, no seam.
  if(st==='cedarSingle'){
    var sl=(w<=38)?"3'":"3'6\"";
    var sk=sl+" Cedar Single";
    return { base: sk, key: sk, panel4:false };
  }
  if(st==='cedar'){
    var cl=(w<=64)?"5'":(w<=78)?"6'":(w<=90)?"7'":"8'";
    var ck=cl+" Cedar Double";
    return { base: ck, key: ck, panel4:false };
  }
  if(st==='fairytale'){
    return { base: "Fairytale Entry", key: "Fairytale Entry", panel4:false };
  }
  var RESID_KEYS = {
    res6:"36\" Residential 6 Panel", reshalf:"36\" Residential Half Lite", resfull:"36\" Residential Full Lite",
    res6B:"36\" Residential 6 Panel (Black)", reshalfB:"36\" Residential Half Lite (Black)", resfullB:"36\" Residential Full Lite (Black)",
    resDouble:"72\" Residential Double 6 Panel", slideglass:"Sliding Glass Door 6' (60x80)",
    resDoubleFull:"72\" Residential Double Full Lite", resDoubleFullB:"72\" Residential Double Full Lite (Black)",
    slideglassB:"Sliding Glass Door 6' (60x80) (Black)"
  };
  if(RESID_KEYS[st]){
    return { base: RESID_KEYS[st], key: RESID_KEYS[st], panel4:false };
  }
  var wl = (w<=38)?"3'":(w<=46)?"3'6\"":(w<=64)?"5'":(w<=78)?"6'":"7'";
  var kind = (w<=46)?"Single":"Double";
  var suf = st==='craftsman'?" Craftsman":st==='xtrim'?" (X-Trim)":
            st==='arch'?" (Arch Trim)":st==='panel4'?" (4 Panel)":"";
  return { base: wl+" "+kind, key: wl+" "+kind+suf, panel4: st==='panel4' };
}
/* Roll-up curtain colours. White is the stock finish and the price the sizes
   above already carry; black and brown are a finish upcharge on top, the same
   whatever the door's width — it is a coating, not more steel.
   Flat per door, not per square foot, for that reason. */
export const ROLLUP_COLOR_UPCHARGE = { white: 0, black: 100, brown: 100 };

export function sellDoorUpcharge(dd){
  var m=sellDoorName(dd), t=SELL.doors;
  var base = 0;
  if(t[m.key]!=null) base = t[m.key];
  else if(m.panel4 && t[m.base+" (4-Panel)"]!=null) base = t[m.base+" (4-Panel)"]; // naming variant
  else if(t[m.base]!=null) base = t[m.base];   // fall back to the plain-door upcharge
  else return 0;
  return base + rollUpColorUpcharge(dd);
}

/* Only roll-ups carry this. A roll-up's black or brown is a factory coating on
   a steel curtain, quoted as an upcharge by the supplier. Every other door —
   the fairytale's painted leaf included — gets its colour from paint the price
   sheet already covers, so charging a finish upcharge there would bill the same
   work twice. The style gate is what keeps that true as more doors gain
   colours: a new entry in DOOR_COLOR_DEFAULTS cannot start billing by itself. */
export function rollUpColorUpcharge(dd){
  if((dd && dd.style) !== 'rollup') return 0;
  var c = String((dd && dd.color) || 'white').toLowerCase();
  var t = (SELL && SELL.rollupColor) || ROLLUP_COLOR_UPCHARGE;
  var v = Number(t[c]);
  return (isFinite(v) && v > 0) ? v : 0;
}

/* Which door styles come in a finish colour, and what each has always been
   built as when a saved design names no colour at all. Mirrors DOOR_COLOR_SETS
   in designer.html: the KEYS must stay identical, because dd.color is written
   there and read here.
   The defaults differ because the products do — a roll-up curtain has always
   been white, a fairytale leaf has always been black — and a design saved
   before the choice existed has to keep pricing and reading as the door it was
   actually quoted as. */
export const DOOR_COLOR_DEFAULTS = { rollup: 'white', fairytale: 'black' };

/* The colour for the quote line, so "8' Roll Up · Black" is what the customer
   and the redline both read. Deliberately NOT folded into sellDoorName().key —
   that string is the lookup into SELL.doors, and appending to it would miss
   every entry in the table.
   The style's own default is left unsaid: a roll-up with no colour on the line
   is white and a fairytale with none is black, exactly as every quote already
   written reads. Anything the customer actively chose gets named, because the
   shop has to know what to paint. */
export function doorColorLabel(dd){
  var st = String((dd && dd.style) || '');
  if(!Object.prototype.hasOwnProperty.call(DOOR_COLOR_DEFAULTS, st)) return '';
  var c = String((dd && dd.color) || DOOR_COLOR_DEFAULTS[st]).toLowerCase();
  if(c === DOOR_COLOR_DEFAULTS[st] || !ROLLUP_COLOR_UPCHARGE.hasOwnProperty(c)) return '';
  return ' \u00b7 ' + c.charAt(0).toUpperCase() + c.slice(1);
}
/* What the CUSTOMER reads on the quote line.

   sellDoorName().key is the lookup into SELL.doors and must stay exactly as
   the table spells it — "6' Roll Up". Renaming it there would miss every
   entry and price the door at zero, the same trap doorColorLabel was written
   to avoid. So the rename lives here, on the way out, and the key is left
   alone: "6' Roll Up" prices the door, "6' Roll-Up Garage Door" is what the
   quote says it is. */
export function doorDisplayName(dd){
  var k = sellDoorName(dd).key;
  return (dd && dd.style === 'rollup') ? k.replace(/Roll Up$/, 'Roll-Up Garage Door') : k;
}
// Convenience: the readable label for the redline.
var _sellDoorNameStr = function(dd){ return doorDisplayName(dd); };

// ── WINDOW CATALOG ── the real Client-Workbook windows: each entry is a
// specific type+color+size with its own customer price (from SELL.windows).
// w/h are inches, used to draw the 3D opening. Order = dropdown order.
export const WINDOW_CATALOG = [
  /* Two different products share the "Transom" group: these narrow UPRIGHT
     lights, and the wide short BANDS further down. Same word, opposite
     shape — a 12x24 stands on end, a 3x10 lies flat. `label` is what the
     tile shows; `key` stays untouched because it's the identity used by
     SELL.windows and by every saved design.
     Frame color: these three used to be a single colorless entry each
     (no black/white choice, unlike the horizontal bands below which
     already had White/Brown/Black). Split into White + Black per size to
     match. The old bare keys ("Transom 12x24" etc, no color in the name)
     are deliberately NOT reused or removed — any design saved against
     them keeps rendering fine (a placed window's own w/h are copied in at
     placement time, not re-read from this array), this just stops
     offering the colorless version for NEW placements. Neither the old
     The colored keys are now priced in SELL.windows (supplier cost x 1.50,
     4 Dec 2026); the old bare keys stay unpriced. */
  {grp:"Transom", key:"White Transom 12x24", label:"Vertical Transom 12x24 · White", w:12,h:24},
  {grp:"Transom", key:"Black Transom 12x24", label:"Vertical Transom 12x24 · Black", w:12,h:24},
  {grp:"Transom", key:"White Transom 12x30", label:"Vertical Transom 12x30 · White", w:12,h:30},
  {grp:"Transom", key:"Black Transom 12x30", label:"Vertical Transom 12x30 · Black", w:12,h:30},
  {grp:"Transom", key:"White Transom 14x36", label:"Vertical Transom 14x36 · White", w:14,h:36},
  {grp:"Transom", key:"Black Transom 14x36", label:"Vertical Transom 14x36 · Black", w:14,h:36},
  {grp:"White Vinyl",    key:"White Vinyl 18x24",   w:18,h:24},
  {grp:"White Vinyl",    key:"White Vinyl 24x30",   w:24,h:30},
  {grp:"White Vinyl",    key:"White Vinyl 36x24",   w:36,h:24},
  {grp:"White Vinyl",    key:"White Vinyl 36x36",   w:36,h:36},
  /* PRICE TBD (owner, 20 Oct 2026): 72x48 double-pane slider and 24x80 fixed
     double-pane sidelight. Deliberately NOT in SELL.windows — see
     WINDOW_PRICE_TBD below: they quote as "Price TBD" and add nothing. */
  {grp:"White Vinyl",    key:"White Vinyl 72x48",   w:72,h:48},
  {grp:"White Vinyl",    key:"White Sidelight 24x80", w:24,h:80},
  {grp:"Black Vinyl",    key:"Black Vinyl 18x24",   w:18,h:24},
  {grp:"Black Vinyl",    key:"Black Vinyl 24x36",   w:24,h:36},
  {grp:"Black Vinyl",    key:"Black Vinyl 36x24",   w:36,h:24},
  {grp:"Black Vinyl",    key:"Black Vinyl 36x36",   w:36,h:36},
  {grp:"Black Vinyl",    key:"Black Vinyl 72x48",   w:72,h:48},
  {grp:"Black Vinyl",    key:"Black Sidelight 24x80", w:24,h:80},
  {grp:"White Aluminum", key:"White Aluminum 12x12", w:12,h:12},
  {grp:"White Aluminum", key:"White Aluminum 18x27", w:18,h:27},
  {grp:"White Aluminum", key:"White Aluminum 24x36", w:24,h:36},
  {grp:"Brown Aluminum", key:"Brown Aluminum 12x12", w:12,h:12},
  {grp:"Brown Aluminum", key:"Brown Aluminum 18x27", w:18,h:27},
  {grp:"Brown Aluminum", key:"Brown Aluminum 24x36", w:24,h:36},
  {grp:"Black Aluminum", key:"Black Aluminum 12x12", w:12,h:12},
  {grp:"Black Aluminum", key:"Black Aluminum 18x27", w:18,h:27},
  {grp:"Black Aluminum", key:"Black Aluminum 24x36", w:24,h:36},
  /* GRID WINDOWS (SP-45): own catalog group. Aluminum grid = stock.
     Gridded vinyl is a custom order (leadTime: 'custom-2-3wk').
     Prices are the matching base window + SELL.grids.pct (30%).
     No grid versions of the 72x48 slider, the sidelight, or the 12x12
     aluminum (standard grid spacing is 12in, so a 12x12 pane gets no
     muntins). Plain 12x12 aluminum stays in the regular catalog. */
  {grp:"Grid Windows", key:"White Aluminum Grid 18x27", label:"White Aluminum 18x27 \u00b7 Grid", w:18,h:27},
  {grp:"Grid Windows", key:"White Aluminum Grid 24x36", label:"White Aluminum 24x36 \u00b7 Grid", w:24,h:36},
  {grp:"Grid Windows", key:"Brown Aluminum Grid 18x27", label:"Brown Aluminum 18x27 \u00b7 Grid", w:18,h:27},
  {grp:"Grid Windows", key:"Brown Aluminum Grid 24x36", label:"Brown Aluminum 24x36 \u00b7 Grid", w:24,h:36},
  {grp:"Grid Windows", key:"Black Aluminum Grid 18x27", label:"Black Aluminum 18x27 \u00b7 Grid", w:18,h:27},
  {grp:"Grid Windows", key:"Black Aluminum Grid 24x36", label:"Black Aluminum 24x36 \u00b7 Grid", w:24,h:36},
  {grp:"Grid Windows", key:"White Vinyl Grid 18x24", label:"White Vinyl 18x24 \u00b7 Grid", w:18,h:24, leadTime:"custom-2-3wk"},
  {grp:"Grid Windows", key:"White Vinyl Grid 24x30", label:"White Vinyl 24x30 \u00b7 Grid", w:24,h:30, leadTime:"custom-2-3wk"},
  {grp:"Grid Windows", key:"White Vinyl Grid 36x24", label:"White Vinyl 36x24 \u00b7 Grid", w:36,h:24, leadTime:"custom-2-3wk"},
  {grp:"Grid Windows", key:"White Vinyl Grid 36x36", label:"White Vinyl 36x36 \u00b7 Grid", w:36,h:36, leadTime:"custom-2-3wk"},
  {grp:"Grid Windows", key:"Black Vinyl Grid 18x24", label:"Black Vinyl 18x24 \u00b7 Grid", w:18,h:24, leadTime:"custom-2-3wk"},
  {grp:"Grid Windows", key:"Black Vinyl Grid 24x36", label:"Black Vinyl 24x36 \u00b7 Grid", w:24,h:36, leadTime:"custom-2-3wk"},
  {grp:"Grid Windows", key:"Black Vinyl Grid 36x24", label:"Black Vinyl 36x24 \u00b7 Grid", w:36,h:24, leadTime:"custom-2-3wk"},
  {grp:"Grid Windows", key:"Black Vinyl Grid 36x36", label:"Black Vinyl 36x36 \u00b7 Grid", w:36,h:36, leadTime:"custom-2-3wk"},
  {grp:"Transom", key:"White Transom 3x10", label:"Horizontal Transom 36x10 \u00b7 White", w:36,h:10},
  {grp:"Transom", key:"White Transom 5x10", label:"Horizontal Transom 60x10 \u00b7 White", w:60,h:10},
  {grp:"Transom", key:"Brown Transom 3x10", label:"Horizontal Transom 36x10 \u00b7 Brown", w:36,h:10},
  {grp:"Transom", key:"Brown Transom 5x10", label:"Horizontal Transom 60x10 \u00b7 Brown", w:60,h:10},
  {grp:"Transom", key:"Black Transom 3x10", label:"Horizontal Transom 36x10 \u00b7 Black", w:36,h:10},
  {grp:"Transom", key:"Black Transom 5x10", label:"Horizontal Transom 60x10 \u00b7 Black", w:60,h:10},
  /* ── PREMIUM ──
     Its own group, not a size of an existing one, because these are bought-in
     architectural units rather than a stock shed window: a different supplier,
     a different lead time, and a price an order of magnitude above the vinyl.
     Keeping them in "Black Aluminum" would have put a $4,000 unit in the same
     list as a $155 one, sorted by size, with nothing to tell them apart.

     Both products are offered at the SAME four sizes, so a customer choosing
     between them is choosing a mechanism and not a size chart, and the two
     price lists compare line for line.
     The BI-FOLD BAR WINDOW is three panels on vertical hinges that accordion
     back against one jamb, over an exterior serving ledge. Every width divides
     by three exactly (16"/20"/24"/32" panels) so the closed window reads as
     three equal lights rather than two and a remainder. */
  {grp:"Premium", key:"Black Bi-Fold Bar 48x36", label:"Bi-Fold Bar Window 48x36 \u00b7 Black", w:48,h:36},
  {grp:"Premium", key:"Black Bi-Fold Bar 60x42", label:"Bi-Fold Bar Window 60x42 \u00b7 Black", w:60,h:42},
  {grp:"Premium", key:"Black Bi-Fold Bar 72x42", label:"Bi-Fold Bar Window 72x42 \u00b7 Black", w:72,h:42},
  {grp:"Premium", key:"Black Bi-Fold Bar 96x48", label:"Bi-Fold Bar Window 96x48 \u00b7 Black", w:96,h:48},
  /* The LIFT-UP is the other half of the premium pair and a different product,
     not a variant: one large sash hinged along its TOP edge, lifting to nearly
     horizontal on two gas struts to make a canopy over the bar. The bi-fold is
     three vertically hinged panels folding to one side. Nothing is shared but
     the serving ledge, so they are separate keys, separate geometry and
     separate prices — a customer who says "the lift-up one" means one of
     these, and there is no size at which the two meet. */
  {grp:"Premium", key:"Black Lift-Up Bar 48x36", label:"Lift-Up Bar Window 48x36 \u00b7 Black", w:48,h:36},
  {grp:"Premium", key:"Black Lift-Up Bar 60x42", label:"Lift-Up Bar Window 60x42 \u00b7 Black", w:60,h:42},
  {grp:"Premium", key:"Black Lift-Up Bar 72x42", label:"Lift-Up Bar Window 72x42 \u00b7 Black", w:72,h:42},
  {grp:"Premium", key:"Black Lift-Up Bar 96x48", label:"Lift-Up Bar Window 96x48 \u00b7 Black", w:96,h:48}
];
function windowCatEntry(key){
  for(var i=0;i<WINDOW_CATALOG.length;i++) if(WINDOW_CATALOG[i].key===key) return WINDOW_CATALOG[i];
  return null;
}
/* Reusable per-item lead-time flags. Catalog entries set leadTime to one
   of these ids; quote text is what the quote line / PDF carries. The
   standard door/window list work will reuse this table. Keep in sync
   with designer-app.js LEAD_TIMES. */
export const LEAD_TIMES = {
  'custom-2-3wk': {id:'custom-2-3wk', short:'2-3 week delivery', quote:'Custom order, 2-3 week delivery'}
};
export function leadTimeOf(entryOrKey){
  var e = entryOrKey;
  if(typeof e === 'string') e = windowCatEntry(e);
  if(e && e.type && !e.leadTime) e = windowCatEntry(e.type);
  var id = e && e.leadTime;
  return (id && LEAD_TIMES[id]) || null;
}
export function leadTimeNote(entryOrKey){
  var lt = leadTimeOf(entryOrKey);
  return lt ? lt.quote : null;
}
export function isGridWindowType(type){
  return /\bGrid\b/.test(String(type||''));
}
export function baseTypeFromGrid(type){
  return String(type||'').replace(/^((White|Black|Brown)\s+(Vinyl|Aluminum))\s+Grid\s+/, '$1 ');
}
export function gridTypeForLegacyAddon(type){
  var t=String(type||'');
  if(isGridWindowType(t)) return t;
  if(!/^(White|Black|Brown)\s+Aluminum\s+\d+\s*x\s*\d+$/.test(t)) return null;
  var key=t.replace(/^(White|Black|Brown)\s+Aluminum\s+/, '$1 Aluminum Grid ');
  /* 12x12 has no Grid catalog entry (12in spacing does not fit). */
  return windowCatEntry(key) ? key : null;
}
/* A preview-era "Aluminum Grid 12x12" is not a real product anymore. */
export function normalizeDroppedGridTypes(windows){
  (windows||[]).forEach(function(wd){
    if(!wd) return;
    var t=String(wd.type||'');
    var m=/^(White|Black|Brown)\s+Aluminum Grid 12x12$/.exec(t);
    if(!m) return;
    wd.type=m[1]+' Aluminum 12x12';
    wd.w=12; wd.h=12;
    if('grids' in wd) delete wd.grids;
  });
}
/* Old saved designs / share codes / quotes with addons.grids=true: map
   plain aluminum windows to their Grid equivalents; vinyl and everything
   else just lose the add-on. A 12x12 aluminum stays plain (no grid, no
   uplift). Mutates windows and addons in place. */
export function migrateLegacyGridAddon(addons, windows){
  normalizeDroppedGridTypes(windows);
  if(!addons || !addons.grids) return false;
  (windows||[]).forEach(function(wd){
    if(!wd) return;
    var next=gridTypeForLegacyAddon(wd.type);
    if(next){
      wd.type=next;
      var e=windowCatEntry(next);
      if(e){ wd.w=e.w; wd.h=e.h; }
    }
    if('grids' in wd) delete wd.grids;
  });
  addons.grids=false;
  return true;
}
/* Seed SELL.windows for every Grid catalog key as base + grids.pct, unless a
   price is already present (an admin override, or a later explicit entry). */
/* Grid keys this function filled in (rather than an admin or the sheet
   pricing them directly). They are DERIVED, so they are re-derived every
   time: an admin override of "White Aluminum 24x36" applied after the first
   seeding must move "White Aluminum Grid 24x36" with it, or a grid window
   quotes off the stale shipped base and an old addons.grids design no longer
   totals the same after migration. */
var _gridSeeded = {};
export function seedGridWindowPrices(windows, explicit){
  var w = windows || (SELL && SELL.windows) || {};
  var pct = (SELL.grids && +SELL.grids.pct>=0) ? +SELL.grids.pct : 30;
  if(explicit) Object.keys(explicit).forEach(function(k){ if(/\bGrid\b/.test(k)) delete _gridSeeded[k]; });
  Object.keys(w).forEach(function(k){
    if(/\bGrid\b/.test(k)) return;
    if(!/^(White|Black|Brown) (Vinyl|Aluminum) /.test(k)) return;
    if(/(72x48|Sidelight)/.test(k)) return;
    var g=k.replace(/^(White|Black|Brown)\s+(Vinyl|Aluminum)\s+/, '$1 $2 Grid ');
    if(!windowCatEntry(g)) return;
    if((w[g]==null || _gridSeeded[g]) && w[k]!=null){ w[g]=Math.round(w[k]*(100+pct)/100); _gridSeeded[g]=true; }
  });
  return w;
}
/* What the CUSTOMER reads on a window line.

   The catalog key is "<Colour> <Material> <WxH>" — "Black Vinyl 36x36" — and
   that key is the identity used by SELL.windows and by every saved design, so
   it cannot be renamed at the source without missing every price entry. Same
   trap doorDisplayName was written around, so the same answer: the noun goes
   on at the point of display and the key is left alone. "Black Vinyl 36x36"
   prices the window; "Black Vinyl Window 36x36" is what the quote calls it,
   because a line reading only "Black Vinyl" tells a customer the colour and
   the material and not what they are buying.

   The noun lands before the size rather than after it so the size stays last,
   matching the doors ("6' Roll-Up Garage Door" keeps its 6' out front). A key
   with no WxH in it — the area-fallback "Window" — is returned untouched. */
/* THE GABLE/WALL VENT'S SIZE, in inches, stated once.
   The louvre is 16 wide by 8 tall. That was written down in three places and
   named in a fourth — the price key is spelled "8x16 Gable/Wall Vent", which
   is HEIGHT BY WIDTH, the opposite order to every window in this file. So the
   line the customer reads is built from these two numbers rather than from
   that key, and it comes out 16x8 like everything else. */
export const VENT_SIZE_IN = { w: 16, h: 8 };
/* Gable vents that come with every standard build and are not charged
   (the stock build and every starter carry two: front + back gable). */
export const VENTS_INCLUDED = 2;

export function windowDisplayName(key){
  var k = String(key || '').trim();
  if(!k) return 'Window';
  if(/\bwindows?\b/i.test(k)) return k;
  /* EVERY WINDOW SIZE IS STATED IN INCHES, and the digits in the key cannot be
     trusted to be. The horizontal transoms are keyed "3x10" and "5x10" — those
     are FEET by inches, so a 36in wide window went onto a quote reading
     "White Transom Window 3x10". Nobody reads that as three feet; they read a
     window three inches wide, next to a 12x24 that really is inches.
     The catalog carries the true w/h, so the line is built from those. The KEY
     is left exactly as it is: it indexes SELL.windows and sits inside every
     saved design, and renaming it there would miss every price entry — the
     same trap doorDisplayName was written around. */
  var e = windowCatEntry(k);
  if(e) return k.replace(/\s*\d+\s*x\s*\d+\s*$/, '') + ' Window ' + e.w + 'x' + e.h;
  return /\d+\s*x\s*\d+\s*$/.test(k) ? k.replace(/(\d+\s*x\s*\d+)\s*$/, 'Window $1') : k;
}
// Customer price for a placed window. Uses wd.type if set; else nearest by area.
export function sellWindowPrice(wd){
  if(wd.type && SELL.windows[wd.type]!=null) return SELL.windows[wd.type];
  // fallback: no type chosen yet — price the closest white-vinyl size by area
  var a=(wd.w||24)*(wd.h||36);
  if(a<=18*24+1) return SELL.windows["White Vinyl 18x24"];
  if(a<=24*30+1) return SELL.windows["White Vinyl 24x30"];
  if(a<=36*24+1) return SELL.windows["White Vinyl 36x24"];
  return SELL.windows["White Vinyl 36x36"];
}
// True only if this exact type has a workbook price. The vertical transoms
// (White/Black Transom 12x24 / 12x30 / 14x36) are catalog entries with no
// SELL key — they are NOT the workbook's Transom 3x10 / 5x10 (those are
// 36"×10" and 60"×10" horizontal bands; these are tall narrow lites, still
// unpriced since nobody's supplied a number for them). Without this check
// they'd fall through the area buckets and quote as white vinyl.
/* PRICE TBD windows: no price exists yet, and none may be guessed. Without
   this they would fall into sellWindowPrice's area buckets and quote as a
   $310 white vinyl. They are listed on the quote as "Price TBD" (redline
   .tbdLines) and add $0 to nothing — not to windowSell, not to cost, not to
   any total. Remove a key from here once SELL.windows has a real price. */
export const WINDOW_PRICE_TBD = ["White Vinyl 72x48", "Black Vinyl 72x48",
  "White Sidelight 24x80", "Black Sidelight 24x80"];
export const PRICE_TBD_NOTE = 'Price TBD \u2014 final price confirmed before deposit';
export function windowPriceTBD(wd){
  return !!(wd && wd.type && WINDOW_PRICE_TBD.indexOf(wd.type)!==-1 && SELL.windows[wd.type]==null);
}
export function sellWindowPriced(wd){
  return !!(wd && wd.type && SELL.windows[wd.type]!=null);
}

/* GRIDS: which openings get them and what each one's price is (the 30% is
   taken off this). Shared by computePricing (quote line) and the designer's
   option price so the Upgrades row and the CRM/PDF read the same figure. */
var GRID_SHOP_STYLES = { basic:1, craftsman:1, xtrim:1, arch:1, panel4:1 };
/* Glass openings only (Nando, 2 Nov 2026): grids go on lites, so a solid
   door (basic, X-trim, arch, 4-panel, fairytale, 6-panel residential) and a
   roll-up get none and are not charged. Mirrors the doors whose 3D carries
   glass in designer.html (glassRegion / slider panes). */
/* Craftsman and cedar transom lites are already divided lites under 12in,
   so a 12in grid adds nothing visible there: no grids, no charge. */
export const GRID_GLAZED_DOORS = { reshalf:1, reshalfB:1,
  resfull:1, resfullB:1, resDoubleFull:1, resDoubleFullB:1, slideglass:1, slideglassB:1 };
export function gridDoorBasis(dd){
  if(!dd || !GRID_GLAZED_DOORS[dd.style||'basic']) return 0;
  var up = sellDoorUpcharge(dd);
  var g = SELL.grids || {};
  if(GRID_SHOP_STYLES[dd.style||'basic']) up += (+g.shopDoorBase||0);
  return up;
}
var GRID_NO_GRID_WINDOWS = /(72x48|Sidelight 24x80)$/;
export function gridWindowBasis(wd){
  if(!wd || windowPriceTBD(wd)) return 0;
  if(GRID_NO_GRID_WINDOWS.test(String(wd.type||''))) return 0;
  return sellWindowPrice(wd);
}
export function gridsSellFor(doors, windows){
  var pct = (SELL.grids && +SELL.grids.pct>=0) ? +SELL.grids.pct : 30;
  var amt=0, nd=0, nw=0;
  (Array.isArray(doors)?doors:[]).forEach(function(dd){ var b=gridDoorBasis(dd); if(b>0){ amt+=b*pct/100; nd++; } });
  (Array.isArray(windows)?windows:[]).forEach(function(wd){ var b=gridWindowBasis(wd); if(b>0){ amt+=b*pct/100; nw++; } });
  return { amt: Math.round(amt), doors: nd, windows: nw, pct: pct };
}

/* ── THE BAR WINDOWS ──
   Premium serving windows: one folds to the side, one lifts overhead, both
   open onto a counter. Recognised through the CATALOG, not by a regex on the
   key alone — a bare /bar/ test would one day catch a "Barn Sash" and quietly
   start charging it for a countertop. The group has to say Premium too. */
export function isBarWindowKey(key){
  var e = windowCatEntry(String(key||''));
  return !!e && e.grp==='Premium' && /\bBar\b/.test(e.key);
}
/* What the optional exterior ledge costs on a placed window. Zero unless this
   is a bar window AND the ledge is on. Default ON: the ledge is the reason
   these windows exist, so only an explicit false removes it — the same rule
   the 3D builder uses, and it is itemised either way so nobody pays for one
   without seeing it on the quote.
   ONE flat price per ledge, not per foot: that is how ShedPro quotes it. */
export function sellBarLedge(wd){
  if(!wd || !isBarWindowKey(wd.type) || wd.ledge===false) return 0;
  return SELL.options.flat["Exterior Bar Ledge"] || 0;
}

/* What the CUSTOMER reads on the siding line.

   The horizontal product used to be labelled as lap siding here, and it is
   not lap siding — it is T1-11 run horizontally, seamed every 8'. Naming a
   product after a different product is the kind of thing a customer quotes
   back at you, so the line is named by its orientation and nothing else. The
   old label is deliberately not written out anywhere, including in a comment:
   a test greps the repo for it.

   Keys are the SIDING ids and are NOT display strings: they index SELL.siding
   and live inside every saved design, so they stay as they are and the label
   goes on here. An id with no entry falls back to the id rather than to an
   empty string — an unnamed line with a price on it is worse than an ugly one,
   and it would also break the comp picker, which matches on this exact text.

   "Siding" is on the end for the same reason "Window" is on the window lines:
   "Horizontal" beside a dollar amount does not tell a customer what they are
   paying for. Vertical is in the table but never reaches a quote — it is the
   included siding at rate 0, so no upcharge line is emitted for it. */
const SIDING_DISPLAY = {
  "vertical":     "Vertical Siding",
  "horizontal":   "Horizontal Siding",
  "board-batten": "Board & Batten Siding",
  "pine":         "Pine T&G Siding"
};
export function sidingDisplayName(id){
  var k = String(id || '');
  return SIDING_DISPLAY[k] || k;
}

// ── MARGIN / JOB-COST DEFAULTS (from the editable COST block) ────────────
/* Fill in Grid window prices (base + grids.pct) for any key not already set. */
seedGridWindowPrices(SELL.windows);

export let DEFAULTS = {
  marginTarget: COST.marginTarget,
  milesOneWay:  COST.milesOneWay,
  dieselPrice:  COST.dieselPrice,
  truckMpg:     COST.truckMpg,
  helperPerDay: COST.helperPerDay
};

// ── MASTER: compute everything from the current designer state ───────────
/* ── STAFF MARGIN LEVER ───────────────────────────────────────────────────
 * The margin target is the one number that moves the shed's BASE price, and
 * it is deliberately invisible to the customer: it lands inside marginPrice,
 * which the quote document folds into the single "Shed" line. There is no
 * separate line item to explain, because there is nothing to explain — it is
 * the price of the shed.
 *
 * The band is a business rule, not a UI nicety, so it lives here beside the
 * arithmetic rather than in whichever form happens to set it. Below 30% the
 * job stops covering its own overhead; above 70% it stops being a price
 * anyone signs. A value outside the band is pulled to the nearest edge rather
 * than rejected, so a fat-fingered 700 prices at 70% instead of failing the
 * quote or, worse, quietly pricing at 700%.
 */
export const MARGIN_MIN = 30;
export const MARGIN_MAX = 70;
export function clampMarginTarget(v){
  // "Not set" has to stay distinguishable from "set to something low".
  // The designer's redline knob sends null when it is blank, and Number(null)
  // is 0 — so clamping first would have pulled every blank knob to the 30%
  // floor and quietly repriced every quote the moment staff opened the panel.
  if(v === null || v === undefined || v === '') return null;
  var n = Number(v);
  if(!isFinite(n)) return null;
  return Math.min(MARGIN_MAX, Math.max(MARGIN_MIN, n));
}

export function computePricing(cfgIn, opts){
  // cfgIn drives the module-level build-config state (STYLE/W/L/H/...);
  // opts is the separate, pre-existing margin/mileage/diesel override used
  // by the admin redline sliders — kept as its own parameter rather than
  // folded into cfgIn since it overrides DEFAULTS, not the build itself.
  resetConfig();
  setConfig(cfgIn);
  opts = opts || {};
  /* New supplier-order door/window labels: only when the caller asks (new quotes). */
  var SUP_ON = !!opts.supplierLabels;
  var cfg = {
    marginTarget: (clampMarginTarget(opts.marginTarget) != null)
                    ? clampMarginTarget(opts.marginTarget) : DEFAULTS.marginTarget,
    milesOneWay:  opts.milesOneWay!=null?opts.milesOneWay:DEFAULTS.milesOneWay,
    dieselPrice:  opts.dieselPrice!=null?opts.dieselPrice:DEFAULTS.dieselPrice,
    truckMpg:     opts.truckMpg!=null?opts.truckMpg:DEFAULTS.truckMpg,
    helperPerDay: opts.helperPerDay!=null?opts.helperPerDay:DEFAULTS.helperPerDay
  };
  var Wf = (typeof W!=='undefined')?W:12;
  var Df = (typeof L!=='undefined')?L:16;      // designer depth is L
  var Hf = (typeof H!=='undefined')?H:8;

  // Framing + roof (with style factor on the roof-material portion)
  var fr = framingCost(Wf, Df, Hf);
  var roofFactor = styleRoofFactor();
  // Re-scale just the roof-area material lines by the style factor.
  var roofExtra = 0;
  fr.lines.forEach(function(li){
    if(/Rafters|Roof Deck|Shingles|Felt|Metal Roofing/.test(li.label)){
      roofExtra += li.total*(roofFactor-1);
    }
  });
  var framing = fr.total + roofExtra;

  // Siding
  var sid = sidingCost((typeof SIDING!=='undefined')?SIDING:"vertical", Wf, Df, Hf);

  // Roof options delta (pitch + overhang)
  var roofDelta = roofDeltaCost(Wf, Df);

  // Vents (from placed vents)
  var ventCt = (typeof ventsData!=='undefined')?ventsData.length:0;
  var ventCost = ventCt*VENT_UNIT_COST;

  // Doors & windows — auto-priced from placed openings (default SKU each)
  var doorLines=[], winLines=[];
  var doorCost=0, winCost=0;
  if(typeof doorsData!=='undefined'){
    doorsData.forEach(function(dd){
      var sku=doorSkuFor(dd); doorCost+=sku.cost;
      doorLines.push({label:sku.name, qty:1, unit:sku.cost, total:sku.cost});
    });
  }
  if(typeof windowsData!=='undefined'){
    windowsData.forEach(function(wd){
      if(windowPriceTBD(wd)) return;   // no cost known either; never estimated
      var sku=windowSkuFor(wd); winCost+=sku.cost;
      winLines.push({label:sku.name, qty:1, unit:sku.cost, total:sku.cost});
    });
  }

  // ── TRUE COST (all real material + job costs) ──
  var grandBase = framing + sid.cost + roofDelta + ventCost + doorCost + winCost;
  var autoBuildDays = (Wf*Df) > 160 ? 2 : 1;
  var helperCost = autoBuildDays * cfg.helperPerDay;
  var gallons = (cfg.milesOneWay*2)/cfg.truckMpg;
  var fuelCost = gallons*cfg.dieselPrice;
  var trueTotalCost = grandBase + helperCost + fuelCost;

  // ── BASE-SHED PROXY (until the real base-by-size table is in) ──
  // The customer's base price should be a FIXED number by size (from the
  // workbook) that already includes T11 siding + one standard 5' door. We don't
  // have that table yet, so we PROXY it as shell-cost × margin — but the shell
  // must EXCLUDE the items we charge for separately on the customer side
  // (windows, siding upgrade, extra/upgraded doors, vents), or they'd count
  // twice. Base includes exactly one standard door's cost.
  var includedDoorCost = (typeof doorsData!=='undefined' && doorsData.length>0) ? doorMaterialCost(60, 76, true) : 0;
  var shellCost = framing + sid.cost + roofDelta + includedDoorCost + helperCost + fuelCost;
  var baseProxy = shellCost / (1 - cfg.marginTarget/100) * (1 + upliftPct('baseProxy')/100);

  // ── REAL BASE (workbook sheet) with the proxy as fallback ──
  // The sheet is chosen by style AND porch — see sellSheetKey().
  var baseSheet  = sellSheetKey();
  var baseReal   = sellBaseFor(Wf, Df, baseSheet);
  var baseSource = (baseReal!=null) ? 'sheet' : 'proxy';
  var basePrice  = (baseReal!=null) ? baseReal : baseProxy;
  var marginPrice = basePrice;   // shown as "Base sell" in the redline

  // Anything this quote cannot price yet. Surfaced in the redline so a hole
  // in the tables shows up as a warning instead of a confident wrong number.
  var unpriced = [];
  if(baseReal==null){
    unpriced.push(SHEET_LABEL[baseSheet]+' '+Wf+'x'+Df+'ft — no base in table, using cost\u00d7margin');
  }
  // ── CUSTOMER SELL ADD-ONS (real prices from the workbook) ──
  // Each add-on moves the customer price by exactly its sell amount; its material
  // cost is already in trueTotalCost, so profit = price − cost per add-on.
  var doorUpcharge = 0, doorUpLines = [];
  if(typeof doorsData!=='undefined'){
    doorsData.forEach(function(dd){
      var up = sellDoorUpcharge(dd);
      if(up>0){ doorUpcharge += up;
                doorUpLines.push({label:(SUP_ON && supplierDoorLabel(dd) || doorDisplayName(dd)) + doorColorLabel(dd), up:up}); }
    });
  }
  var customerPrice = basePrice + doorUpcharge;

  // ── DORMERS (customer): flat price by width, per side ──
  var dormerSell = 0, dormerSellLines = [];
  [['Left', typeof DORMER_L!=='undefined' ? DORMER_L : 0],
   ['Right', typeof DORMER_R!=='undefined' ? DORMER_R : 0]].forEach(function(pair){
    var side=pair[0], ft=pair[1];
    if(ft>0){
      var p = SELL.dormers[ft];
      if(p>0){
        dormerSell += p;
        dormerSellLines.push({label:ft+"' "+side+' Dormer', price:p});
      } else {
        unpriced.push(ft+"ft "+side.toLowerCase()+' dormer — no price set');
      }
    }
  });
  customerPrice += dormerSell;

  // ── PORCH (customer): add-on, not a base-sheet switch. Front porch has
  // finish tiers; side porch is a fixed 4'x6' box. See porchLineFor(). ──
  var porchSell = 0, porchSellName = '';
  var porchLoc = (typeof PORCH_LOC!=='undefined') ? PORCH_LOC : 'none';
  var porchDepth = (typeof SIDE_PORCH!=='undefined') ? SIDE_PORCH : 0;
  var porchTier = (typeof PORCH_TIER!=='undefined') ? PORCH_TIER : 'standard';
  var porchDeck = (typeof PORCH_DECK!=='undefined') ? PORCH_DECK : 'pt';
  var porchDeckSell = 0, porchDeckSellName = '';
  if(porchLoc!=='none' && porchDepth>0){
    /* A partial porch bills on its OWN length, not the wall's. */
    var _partial = porchIsPartialFor(porchLoc, porchDepth, PORCH_LEN, Wf, Df);
    var _span = _partial ? porchLenFtFor(porchLoc, porchDepth, PORCH_LEN, Wf, Df)
                         : (porchLoc==='side'?Df:Wf);
    var pl = porchLineFor(porchLoc, porchDepth, porchTier, _span, _partial);
    if(pl){
      porchSell += pl.price;
      porchSellName = pl.name;
      if(pl.unpriced) unpriced.push(pl.name+' — no price set');
    }
    /* Composite decking is its own line rather than folded into the porch.
       It is the visible upgrade the customer picked and watched change in the
       3D, so it should be the thing they see a price against — and keeping it
       separate means a porch's base price stays comparable across quotes. */
    var dk = porchDeckLineFor(porchLoc, porchDepth, porchDeck, _span);
    if(dk){ porchDeckSell = dk.price; porchDeckSellName = dk.name; }
    if(AWNING){
      porchSellName = porchSellName.replace(/ Porch/, ' Awning');
      porchDeckSellName = porchDeckSellName.replace(/ Porch /, ' Awning ');
    }
  }
  customerPrice += porchSell + porchDeckSell;

  // ── SIDING UPCHARGE (customer): per sqft of WALL AREA over included T11 ──
  var sidingSell = 0, sidingSellName = '';
  var sidId = (typeof SIDING!=='undefined')?SIDING:'vertical';
  var sidRate = SELL.siding[sidId];
  if(sidRate>0){
    sidingSell = sidRate * wallAreaFt(Wf, Df, Hf);
    sidingSellName = sidingDisplayName(sidId);
  }
  customerPrice += sidingSell;

  // ── EXTERIOR PAINT (customer): per sqft of WALL AREA, tiered by wall
  // sqft. Not charged for pine — pine gets stained instead (mandatory,
  // priced separately), never painted. Covers siding + trim in one rate.
  var paintSell = 0, paintSellName = '';
  if(sidId!=='pine'){
    /* Flat, so nothing is read off an area. A saved override predating the
       flat fee carries only the old rate/tier keys and the merge never deletes
       from the defaults, so `flat` survives underneath it. Anything unusable
       falls back to the shipped fee rather than to 0 - silently painting a
       shed for free is the leak vents already had. An explicit 0 is honoured. */
    var _pf = SELL.exteriorPaint && SELL.exteriorPaint.flat;
    paintSell = (typeof _pf==='number' && isFinite(_pf) && _pf>=0) ? _pf : PAINT_FLAT;
    paintSellName = 'Exterior Paint';
  }
  customerPrice += paintSell;

  /* ── BUILD LABOUR (customer): per sqft of SHED FLOOR area ──
     Same pine exemption as paint, deliberately: pine is stained rather than
     painted, and that step is priced on its own.
     Note this is floorAreaFt, the shed's own footprint - NOT wall area. Wall
     height therefore does not move it, which is fine here because the wall
     height upcharge below is itself charged per sqft of wall area and so
     already rises with height. */
  var laborSell = 0, laborSellName = '';
  if(sidId!=='pine'){
    var _laborSqft = floorAreaFt(Wf, Df);
    /* Keyed by wall height. An unknown height falls back to the 8ft rate, the
       same way wallHObjFor treats an unknown height as standard. A saved
       override predating this carries labor.rate and no height keys; the merge
       never deletes from the defaults, so the height keys survive underneath
       and the stale `rate` sits inert. Anything unusable falls back to the
       shipped rate rather than to 0 - building a shed for free is the leak
       vents already had. An explicit 0 is honoured. */
    var _lr = SELL.labor && SELL.labor[Hf];
    var laborRate = (typeof _lr==='number' && isFinite(_lr) && _lr>=0)
      ? _lr : (LABOR_BY_HEIGHT[Hf] || LABOR_BY_HEIGHT[8]);
    laborSell = laborRate * _laborSqft;
    laborSellName = 'Build Labor (' + Math.round(_laborSqft) + ' sqft)';
  }
  customerPrice += laborSell;

  /* ── FINISH SHORTFALL RECOVERED INTO THE BASE SHED ──
     Splitting the old $7-a-wall-foot charge into a flat paint fee and a
     per-height footprint rate was meant to change how the price is ARRIVED AT,
     not what it comes to. The fitted rates land close but not exact, and on
     mid-size sheds they come out a few hundred under - money the business was
     not choosing to give away, it just fell out of the arithmetic.
     So the difference goes into the base shed price. The total holds, and the
     allocation is what changed: paint reads as the flat fee it actually is,
     the labour sits with the build where it belongs, and the remainder lands
     on the shed itself rather than being quietly dropped.
     Only ever a top-up. Where the fitted rates already charge MORE than the old
     model did - small sheds, and the tallest walls - nothing is taken back off.
     Pine is excluded: it pays neither paint nor labour and never paid the $7,
     so there is no shortfall to recover on it. */
  var finishRecovered = 0;
  if(sidId!=='pine'){
    var _ffr = SELL.finishFloor && Number(SELL.finishFloor.rate);
    var _legacyFinish = ((isFinite(_ffr) && _ffr >= 0) ? _ffr : LEGACY_FINISH_RATE) * wallAreaFt(Wf, Df, Hf);
    finishRecovered = Math.max(0, _legacyFinish - (paintSell + laborSell));
    if(finishRecovered>0){
      marginPrice   += finishRecovered;
      customerPrice += finishRecovered;
    }
  }

  // ── WALL HEIGHT UPCHARGE (customer): per sqft of wall area — 8ft is the included standard ──
  var heightSell = 0, heightSellName = '';
  var heightRate = SELL.wallHeight[Hf];
  if(heightRate>0){
    heightSell = heightRate * wallAreaFt(Wf, Df, Hf);
    heightSellName = Hf+"' Walls";
  }
  customerPrice += heightSell;

  // ── WINDOWS (customer): each placed window at its catalog price ──
  var windowSell = 0, windowSellLines = [], tbdLines = [];
  if(typeof windowsData!=='undefined'){
    windowsData.forEach(function(wd){
      if(windowPriceTBD(wd)){
        var tlab = (SUP_ON && supplierWindowLabel(wd.type, wd.w, wd.h)) || windowDisplayName(wd.type);
        tbdLines.push({label:tlab, tbd:true, note:PRICE_TBD_NOTE});
        unpriced.push(tlab+' \u2014 price TBD, excluded from total');
        return;
      }
      var p = sellWindowPrice(wd);
      var priced = sellWindowPriced(wd);
      if(p>0){
        windowSell += p;
        var wlab = (SUP_ON && wd.type && supplierWindowLabel(wd.type, wd.w, wd.h)) || windowDisplayName(wd.type);
        var _lt = leadTimeNote(wd.type || wd);
        var _wline={label:wlab, price:p, est:!priced};
        if(_lt){ _wline.note=_lt; _wline.leadTime=(leadTimeOf(wd.type)||{}).id; }
        windowSellLines.push(_wline);
        if(!priced) unpriced.push((wd.type?wlab:'Untyped window')+' — no workbook price, estimated by area');
      }
      /* The bar ledge is its own line, right after the window it hangs on.
         Folded into the window's price it would be invisible: a customer
         turning the ledge off would watch the total drop with nothing on the
         quote to say what left. */
      var ledge = sellBarLedge(wd);
      if(ledge>0){
        windowSell += ledge;
        /* No footage on the line. The fee is flat, and a length printed
           beside a single number invites dividing one by the other. */
        windowSellLines.push({label:'Exterior Bar Ledge', price:ledge});
      }
    });
  }
  customerPrice += windowSell;

  // ── INTERIOR FINISH (customer): flat job price, tiered by FLOOR sqft ──
  // The tier maths lives in interiorPrice() so the quote and the wizard
  // button label read from ONE implementation. They were briefly separate
  // and that is exactly how the two drift apart.
  var intSell = 0, intSellName = '';
  var intId = (typeof INT_FINISH!=='undefined') ? INT_FINISH : 'none';
  if(intId==='drywall' || intId==='painted'){
    /* Drywall goes in the ROOM, not under the porch. Now the porch eats
       into the footprint, Wf x Df would bill a 12x16-with-a-4ft-porch as
       192 sqft when only 144 of it has walls — a whole tier too high. */
    var _eat = (typeof porchEatFt==='function') ? porchEatFt() : {w:0,l:0};
    var _encW = Wf - _eat.w, _encD = Df - _eat.l;
    var _floor = _encW * _encD;
    // A partial porch takes a notch, not a strip: bill the real room area.
    if(porchPartial()){ _floor = enclosedSqft(); _encD = _encW>0 ? _floor/_encW : 0; }
    var _noIns = !!(ADDONS && ADDONS.sprayFoam);
    intSell = interiorPrice(intId, _encW, _encD, _noIns, Hf);
    intSellName = (intId==='drywall' ? 'Drywall & Mud' : 'Drywall, Mud & Paint')
                + (_noIns ? '' : ' + Insulation') + ' (' + _floor + ' sqft)';
  }
  customerPrice += intSell;

  /* ── FLOORING (customer): area x rate, with a job minimum ──
     Same enclosed area the interior finish just used, and for the same
     reason: a porch deck is not floored, so billing the full footprint would
     charge a 12x16-with-a-4ft-porch for 192 sqft of plank when only 144 of it
     is inside. The price does not move with the foundation — the tier's cost
     already carries whichever prep that floor needs. */
  var floorSell = 0, floorSellName = '';
  var floorId = (typeof FLOOR!=='undefined') ? FLOOR : 'none';
  if(FLOORING.tiers[floorId] && floorId!=='none'){
    var _feat = (typeof porchEatFt==='function') ? porchEatFt() : {w:0,l:0};
    var _fArea = porchPartial() ? enclosedSqft() : (Wf - _feat.w) * (Df - _feat.l);
    floorSell = flooringPrice(floorId, _fArea);
    floorSellName = 'Flooring \u2014 ' + (FLOORING_NAMES[floorId]||floorId)
                  + ' (' + _fArea + ' sq ft)';
  }
  customerPrice += floorSell;

  // ── ELECTRICAL PACKAGE (customer): flat price by tier ──
  var elecSell = 0, elecSellName = '', elecIncludes = [];
  var elecId = (typeof ELEC!=='undefined')?ELEC:'none';
  var ELEC_MAP = { basic:'Basic', core:'Core', essential:'Essential' };
  if(ELEC_MAP[elecId] && SELL.electrical[ELEC_MAP[elecId]]!=null){
    elecSell = SELL.electrical[ELEC_MAP[elecId]];
    elecSellName = ELEC_MAP[elecId]+' Electrical';
    elecIncludes = (ELEC_INCLUDES[ELEC_MAP[elecId]]||[]).slice();
  }
  customerPrice += elecSell;

  // ── SHELVES (customer): chosen length (ft, capped to wall) × depth rate ──
  //   16" deep = $15/ft, 24" deep = $17/ft (SELL.options.perLinFt)
  var shelfSell = 0, shelfSellLines = [];
  if(typeof shelvesData!=='undefined'){
    var r16 = SELL.options.perLinFt['16" Deep Shelving'];
    var r24 = SELL.options.perLinFt['24" Deep Shelving'];
    shelvesData.forEach(function(sd){
      var wallLen = (sd.wall==='front'||sd.wall==='back') ? Wf : Df;
      var lenFt = Math.min(sd.len||wallLen, wallLen);   // cap to the wall length
      var rate = (sd.depth===24) ? r24 : r16;
      var p = lenFt*rate;
      shelfSell += p;
      shelfSellLines.push({label:(sd.depth===24?'24"':'16"')+' Shelf '+lenFt+'ft', price:p});
    });
  }
  customerPrice += shelfSell;

  // ── LOFT (customer): depth(ft) × shed WIDTH × $3/sqft; dual = ×2 ──
  // LOFT value = 'none' or "<depthFt>-<front|back|dual>"
  var loftSell = 0, loftSellName = '';
  var loftId = (typeof LOFT!=='undefined')?LOFT:'none';
  if(loftId && loftId!=='none'){
    var parts = String(loftId).split('-');
    var depthFt = parseFloat(parts[0])||0;
    var kind = parts[1]||'front';
    var lofts = (kind==='dual')?2:1;
    /* Placement (12 Oct 2026). 'ends' is unchanged: depth x shed WIDTH,
       capped at the shed's depth. 'sides' runs along the side walls, so the
       same $3/sqft is depth x shed LENGTH, capped at the width (half each
       for a dual, which meets in the middle). */
    var sides = (LOFT_SIDE==='sides');
    if(sides){ var capW = (lofts===2) ? Wf/2 : Wf; if(depthFt > capW) depthFt = capW; }
    // Can't build (or charge for) a loft deeper than the shed itself.
    else if(depthFt > Df) depthFt = Df;
    var sqft = depthFt * (sides ? Df : Wf) * lofts;
    var rate = SELL.options.perSqft['Loft'].rate;   // $3/sqft
    loftSell = sqft * rate;
    var kindLabel = sides ? ((kind==='dual')?'Dual Side':(kind==='back')?'Right Side':'Left Side')
                          : ((kind==='dual')?'Dual':(kind==='back')?'Back Gable':'Front Gable');
    loftSellName = depthFt+"' "+kindLabel+' Loft ('+sqft+' sqft)';
  }
  customerPrice += loftSell;

  // ── ADD-ONS (flowerboxes, cupola, shutters, skylight, ladders, wraps…) ──
  var addonSell=0, addonLines=[];
  if(typeof ADDONS!=='undefined'){
    var flat=SELL.options.flat;
    function _flat(on,name,label){ if(on){ var p=flat[name]||0; addonSell+=p; addonLines.push({name:label||name,amt:p}); } }
    _flat(ADDONS.shutters,'Shutters');
    if(ADDONS.flowerboxes){ var fbCt=(typeof windowsData!=='undefined'&&windowsData.length)?windowsData.length:1; var fp=(flat['Flowerboxes']||90)*fbCt; addonSell+=fp; addonLines.push({name:'Flowerboxes \u00d7'+fbCt,amt:fp}); }
    /* GABLE/WALL VENTS — the ones the customer places in the designer.
       "8x16 Gable/Wall Vent" has sat in SELL.options.flat since the table was
       written with nothing ever reading it, so every vent placed was built and
       fitted for nothing. It is not that the charge was folded into the base
       either: the base-shed proxy above deliberately EXCLUDES ventCost, on the
       grounds that vents are "items we charge for separately on the customer
       side" — and the separate charge was never built. Each one costs
       VENT_UNIT_COST to buy, so it was going out below cost.
       Counted off ventsData like Flowerboxes counts off windowsData, so it
       follows what is actually on the shed rather than a toggle. */
    var _ventCt=(typeof ventsData!=='undefined'&&ventsData)?ventsData.length:0;
    /* INCLUDED VENTS (Nando, 4 Dec 2026: "The included vents are included").
       Every standard build comes with VENTS_INCLUDED gable vents, so those
       are never billed; only vents beyond them are, at the flat per-vent
       price. Counted, not flagged, so moving or swapping an included vent
       cannot turn it into a charge. */
    var _ventBill=Math.max(0, _ventCt-VENTS_INCLUDED);
    if(_ventBill>0){
      var _vp=(flat['8x16 Gable/Wall Vent']||0)*_ventBill;
      if(_vp>0){
        addonSell+=_vp;
        // Sized on the line like every window, in inches. It was the one
        // opening on the quote that said nothing about how big it is.
        addonLines.push({name:'Extra Gable/Wall Vent '+VENT_SIZE_IN.w+'x'+VENT_SIZE_IN.h+
                              ' \u00d7'+_ventBill+' ('+VENTS_INCLUDED+' included)', amt:_vp});
      }
    }
    if(ADDONS.cupola==='black')  _flat(true,'Cupola 16" Black Roof','Cupola (Black Roof)');
    if(ADDONS.cupola==='copper') _flat(true,'Cupola 16" Copper Roof','Cupola (Copper Roof)');
    /* Roof Ridge Vent was priced in SELL.options.flat all along with nothing
       able to select it. Flat $263 as written on the sheet — note that means
       the same price on an 8ft ridge as a 24ft one, which is worth revisiting
       since ridge vent is normally sold by the linear foot. */
    // Same gate as the UI — a stale toggle from a previous style must not
    // keep billing after the customer switches to a Lean-To.
    /* Now per linear foot of ridge (Nando, 12 Oct 2026), and offered on the
       barn too. The ridge billed is the MAIN ridge, which runs the shed's
       full length L: that is the run the designer draws the vent on (the
       cross-gable ridges on a 3/4-peak die into the main roof and carry
       none). Whole feet, so a 16ft shed is "16 ft x $15". */
    var _hasRidge=(STYLE==='gable'||STYLE==='3peak'||STYLE==='4peak'||STYLE==='barn');
    if(ADDONS.ridgeVent && _hasRidge){
      var _rvFt=Math.ceil(Number(L)||0), _rvRate=(SELL.options.perLinFt||{})['Roof Ridge Vent'];
      if(_rvRate==null) _rvRate=15;
      var _rvAmt=_rvFt*_rvRate; addonSell+=_rvAmt;
      addonLines.push({name:'Roof Ridge Vent '+_rvFt+' ft \u00d7 $'+_rvRate, amt:_rvAmt});
    }
    _flat(ADDONS.skylight,'Skylight');
    _flat(ADDONS.stairs,'Stairs');
    _flat(ADDONS.ramp,'Ramp');
    _flat(ADDONS.statLadder,'Stationary Ladder');
    _flat(ADDONS.atticLadder,'Attic Pull-Down Ladder');
    // Removal of what is already on the site. Priced through the same flat
    // table as every other add-on so the admin price editor can change it, but
    // the quote document pulls these two back out into their own phase — they
    // happen before the pad goes down, not as part of the shed.
    _flat(ADDONS.shedRemoval,'Shed Removal');
    _flat(ADDONS.concreteRemoval,'Concrete Removal');
    /* Sprinkler relocation is site prep too: quotelines.js pulls it into the
       same phase as the removals, before the pad. In addonLines so it can be
       comped from the CRM like any other line. */
    var _spr=sprinklerLineFor(SPRINKLERS);
    if(_spr && _spr.amt>0){ addonSell+=_spr.amt; addonLines.push({name:_spr.name, amt:_spr.amt, heads:_spr.heads, each:_spr.each}); }
    function _sq(on,name){ if(on){ var p=Math.round(sellPerSqft(name,Wf,Df,Hf)); addonSell+=p; addonLines.push({name:name,amt:p}); } }
    _sq(ADDONS.weatherGuard,'Floor Weather Guard');
    _sq(ADDONS.radiantBarrier,'Radiant Roof Barrier');
    _sq(ADDONS.houseWrap,'House Wrap');
    _sq(ADDONS.hurricaneTies,'Hurricane Ties');
    /* The global Grids add-on is gone (SP-45). Grid muntins are priced
       on the window line itself (Grid window types = base + grids.pct).
       Old configs with addons.grids are migrated in setConfig. */
    /* Standalone insulation: only on a bare interior. With a finish selected
       it is already inside the finish price (interiorPrice), so no double
       charge. Billed on the enclosed room, not the porch. */
    /* Spray foam is its own upgrade and REPLACES the standard insulation:
       with it on, neither the standalone batt line nor the batt folded into
       the finish is charged (see intSell). */
    if(ADDONS.sprayFoam){
      var _sf=Math.round((function(){ var _a=enclosedSqft(), _w=encWft(), _d=encLft(); if(_w*_d>0 && _a<_w*_d){ _d=_a/_w; } return sellPerSqft('Spray Foam Insulation',_w,_d,Hf); })());
      if(_sf>0){ addonSell+=_sf; addonLines.push({name:'Spray Foam Insulation',amt:_sf}); }
    }
    if(ADDONS.insulation && !ADDONS.sprayFoam && !(INT_FINISH==='drywall'||INT_FINISH==='painted')){
      var _ip=Math.round((function(){ var _a=enclosedSqft(), _w=encWft(), _d=encLft(); if(_w*_d>0 && _a<_w*_d){ _d=_a/_w; } return insulationSell(_w,_d,Hf); })());
      if(_ip>0){ addonSell+=_ip; addonLines.push({name:'Insulation',amt:_ip}); }
    }
  }
  customerPrice += addonSell;

  // ── FOUNDATION (flat price, from SELL.foundation / SELL.foundationFinish) ──
  var foundSell=0, foundName='', foundPromo=0, finishSell=0, finishSellName='';
  // Levelling on blocks is complimentary, so only the pad adds anything.
  if(typeof FOUNDATION!=='undefined' && FOUNDATION==='pad'){
    /* foundSell is what the customer PAYS (list less promo), so every total,
       phase and deposit downstream is right without knowing a promo exists;
       foundPromo/foundList are carried alongside purely so the quote can show
       the list price struck through and the promo as its own line. */
    var _padList = SELL.foundation.pad||0;
    foundPromo = concretePromoAmount(_padList);
    foundSell = _padList - foundPromo;
    foundName = 'Concrete Pad (4" slab)';   // the pad spec belongs on every quote, not just the price
    if(typeof FOUNDATION_FINISH!=='undefined'){
      var _sq=(typeof padSqft==='function')?padSqft():(Wf*Df);
      var fc = foundationFinishPrice(FOUNDATION_FINISH, _sq);
      /* The stain is its own line (Nando, 12 Oct 2026). Folded into the pad,
         a staff price typed for the pad replaced the stain with it, and #71
         lost its $300 coat. Same phase as the pad; a pad price override, a
         comp or the promo now touch the pad alone. Broom finish is still
         part of the pad line. */
      if(FOUNDATION_FINISH==='coated' && fc>0){ finishSell = fc; finishSellName = CONCRETE_STAIN_NAME; }
      else {
        foundSell += fc;
        if(FOUNDATION_FINISH==='broom') foundName+=' + Broom Finish ('+_sq+' sqft)';
        else if(FOUNDATION_FINISH==='coated') foundName+=' + Stained Coating';
      }
    }
  } else if(typeof FOUNDATION!=='undefined' && FOUNDATION==='existing'){
    /* Existing slab: no pad to sell, but the floor can still be coated.
       Only 'coated' applies (broom finish is something done to wet concrete). */
    if(typeof FOUNDATION_FINISH!=='undefined' && FOUNDATION_FINISH==='coated'){
      var _efc = foundationFinishPrice('coated', 0);
      if(_efc>0){ finishSell = _efc; finishSellName = EXISTING_COAT_NAME; }
    }
  } else if(typeof FOUNDATION!=='undefined' && FOUNDATION==='gravel'){
    var _gsq=(typeof padSqft==='function')?padSqft():(Wf*Df);
    var _gprice = gravelFoundationPrice(_gsq);
    // Over 200 sqft we don't offer a gravel pad — the UI should already keep
    // this option from being selected at that size, but fall back to $0/no
    // line rather than silently charging nothing for a pad we didn't build.
    foundSell = _gprice||0;
    foundName = (_gprice==null)
      ? 'Gravel Pad — not available over 200 sqft'
      : 'Gravel Pad + Leveled on Cinder Blocks ('+_gsq+' sqft)';
  }
  customerPrice += foundSell + finishSell;
  var foundList = foundPromo>0 ? foundSell + foundPromo : 0;

  var profit = customerPrice - trueTotalCost;

  return {
    // customer-facing
    customer: customerPrice,
    // redline (admin/sales)
    redline: {
      framing: framing,
      siding: sid.cost,
      sidingQty: sid.qty,
      roofDelta: roofDelta,
      vents: ventCost, ventCt: ventCt,
      doors: doorCost, doorLines: doorLines,
      windows: winCost, winLines: winLines,
      grandBase: grandBase,
      helperCost: helperCost, buildDays: autoBuildDays,
      fuelCost: fuelCost, gallons: gallons,
      trueTotalCost: trueTotalCost,
      marginTarget: cfg.marginTarget,
      marginPrice: marginPrice,
      baseSheet: baseSheet, baseSheetLabel: SHEET_LABEL[baseSheet],
      baseSource: baseSource, baseProxy: baseProxy,
      unpriced: unpriced,
      doorUpcharge: doorUpcharge, doorUpLines: doorUpLines,
      supplierLabels: SUP_ON || undefined,
      dormerSell: dormerSell, dormerSellLines: dormerSellLines,
      porchSell: porchSell, porchSellName: porchSellName,
      porchDeckSell: porchDeckSell, porchDeckSellName: porchDeckSellName,
      sidingSell: sidingSell, sidingSellName: sidingSellName,
      paintSell: paintSell, paintSellName: paintSellName,
      laborSell: laborSell, laborSellName: laborSellName,
      finishRecovered: finishRecovered,
      heightSell: heightSell, heightSellName: heightSellName,
      windowSell: windowSell, windowSellLines: windowSellLines,
      tbdLines: tbdLines.length ? tbdLines : undefined,
      intSell: intSell, intSellName: intSellName,
      floorSell: floorSell, floorSellName: floorSellName,
      elecSell: elecSell, elecSellName: elecSellName, elecIncludes: elecIncludes,
      shelfSell: shelfSell, shelfSellLines: shelfSellLines,
      loftSell: loftSell, loftSellName: loftSellName,
      addonSell: addonSell, addonLines: addonLines,
      foundSell: foundSell, foundName: foundName,
      finishSell: finishSell, finishSellName: finishSellName,
      foundPromo: foundPromo, foundList: foundList,
      foundPromoName: foundPromo>0 ? 'Concrete pad promo' : '',
      customerPrice: customerPrice,
      marginDollars: profit,
      framingLines: fr.lines,
      metal: (typeof ROOFTYPE!=='undefined' && ROOFTYPE==='metal'),
      cfg: cfg
    }
  };
}


/* Applies an admin-edited pricing snapshot (what /shed/pricing-config
   stores, i.e. what admin-pricing.html or designer.html's #admin screen
   saves) on top of the hardcoded defaults above. Mirrors the exact
   allowlist that used to run client-side in designer.html's boot() — this
   is that same merge, just running once server-side instead of once per
   visitor's page load. Call it once when the Worker starts handling a
   batch of requests (or per-request; it's cheap) BEFORE computePricing —
   never inside the same tick as an await, for the same synchronous-only
   reason setConfig()'s doc comment explains. */
/* THE SHIPPED PRICES, AS SHIPPED.
   Taken at module load, before any request can apply a saved override on top
   of SELL/COST/DEFAULTS. The dashboard needs to show the prices the engine
   will ACTUALLY charge, which is these plus whatever the owner has edited —
   and a live read of SELL cannot give that, because a previous request in the
   same isolate may already have mutated it. */
const PRISTINE = JSON.stringify({ SELL: SELL, COST: COST, DEFAULTS: DEFAULTS });
export function pricingDefaults(){ return JSON.parse(PRISTINE); }

/* The named tables an override may replace keys inside. Declared once and used
   by BOTH the live apply and the merged read below, because the two disagreeing
   about which groups exist is exactly how the dashboard ends up showing a
   different set of prices from the one being charged. */
/* WHAT EACH ELECTRICAL TIER INCLUDES.
   Word for word from the tier cards on gallery.html, which is what the
   customer read before they picked one — so the estimate promises exactly what
   the website promised, and there is one place to change it if a tier changes.
   Listed, never priced: the tier is a single flat figure, and a number beside
   each light would invite picking the package apart.
   Exported because a quote stores its redline at submit time, so every order
   placed before this existed has the package NAME but no contents — the Worker
   fills them back in from the name when it serves one. */
export const ELEC_INCLUDES = {
  Basic:     ['(1) 6" Light', '(1) Switch', '(1) Outlet', '(1) 120V Power Inlet'],
  Core:      ['(4) 6" Lights', 'Porch Light', '(2) Switches', '(2) Outlets',
              '(1) GFCI Outlet', '(1) 120V Power Inlet'],
  Essential: ['(4) 6" Lights', 'Porch Light', 'Exterior Soffit Lights',
              'Multiple Switch Locations', '(6) Outlets', '(1) GFCI Outlet',
              '(1) 120V Power Inlet']
};

/* Given a stored "Core Electrical", hand back what Core contains. */
/* Re-price the finish on a quote written before paint and labour were split.
   Those redlines carry a single paintSell, charged at $7 per sqft of WALL area,
   and no laborSell at all. This returns what the same build would be charged
   today - the flat paint fee, plus labour on the shed's own footprint at the
   rate for its wall height - so a quote already sent can be shown under current
   pricing without being re-quoted.

   Deliberately NOT a full re-price. Only the two finish figures are recomputed;
   everything else on that redline is what the customer was quoted and stays
   exactly as written. Re-running the whole engine would also move the base shed
   with today's material costs, which is a different and much larger change.

   Returns null - meaning leave the quote alone - when there is nothing to do or
   nothing to do it from: a redline already carrying laborSell is current; a
   build with no paint charge is pine or was never painted, and pine pays
   neither line; and a config without usable dimensions cannot be priced, so it
   is left as written rather than guessed at.

   Reads the SHIPPED paint fee and labour rates, not SELL: an owner's
   dashboard edits (and price rises) apply to new quotes only. */
export function repriceFinish(redline, cfg){
  if(!redline || typeof redline!=='object') return null;
  if(!cfg || typeof cfg!=='object') return null;
  if(redline.laborSell != null) return null;          // already on the new model
  var oldPaint = Number(redline.paintSell) || 0;
  if(cfg.siding==='pine' || oldPaint<=0) return null; // nothing was charged to redo
  var w=Number(cfg.w), d=Number(cfg.l), h=Number(cfg.h);
  if(!(w>0 && d>0 && h>0)) return null;

  /* Pinned to the shipped paint fee and labour rates, NOT the live SELL
     table (Nando, 23 Nov 2026: a price rise is for new quotes only). Read off
     SELL, any later rise in paint or labour re-allocates an already-sent quote
     onto the new rates and pushes the total its customer was given upwards. */
  var paintSell = PAINT_FLAT;
  var laborRate = LABOR_BY_HEIGHT[h] || LABOR_BY_HEIGHT[8];
  var floor = w*d;
  var laborSell = laborRate * floor;

  /* The same top-up a new quote gets, measured against this quote's own stored
     paint charge rather than against LEGACY_FINISH_RATE. That stored figure IS
     what the old model charged for this exact build, so it is the truest
     yardstick available - and using it means an already-sent quote keeps the
     total its customer was given, with only the allocation changing. Which is
     the whole point: the customer sees where their money goes, not a different
     number from the one they agreed to. */
  var recovered = Math.max(0, oldPaint - (paintSell + laborSell));

  return {
    paintSell: paintSell,
    paintSellName: 'Exterior Paint',
    laborSell: laborSell,
    laborSellName: 'Build Labor (' + Math.round(floor) + ' sqft)',
    recovered: recovered,
    delta: (paintSell + laborSell + recovered) - oldPaint
  };
}

export function elecIncludesFor(sellName){
  if(!sellName) return [];
  const tier = String(sellName).replace(/\s*Electrical\s*$/i, '').trim();
  return (ELEC_INCLUDES[tier] || []).slice();
}

const OVERRIDE_GROUPS = ['doors','windows','siding','exteriorPaint','labor','electrical','dormers','wallHeight','porchDeckSqft',
  'porchFrontSqft','porchSideSqft','porchPartial','interior','foundation','foundationFinish','broomTiers','gravelTiers',
  'concretePromo','sprinkler','travel','cardFee','cashDiscount','concreteScope','grids',
  'finishFloor','rollupColor','upliftPct'];
const OVERRIDE_OPTION_SUBS = ['flat','perLinFt','perSqft'];

/* A null in a saved override means REMOVED, not "priced at null".
   Deleting the key from the snapshot instead does nothing at all: the snapshot
   is layered OVER the shipped defaults and never deletes from them, so the item
   carried on being charged at its shipped price while the dashboard row was
   gone. A tombstone is what actually takes it off the sheet. */
function _mergeInto(target, src){
  if(!src) return;
  Object.keys(src).forEach(function(k){
    if(src[k]===null) delete target[k]; else target[k]=src[k];
  });
}

export function applyPricingOverrides(o){
  if(!o || typeof o!=='object') return;
  if(o.baseSheets) SELL.baseSheets=o.baseSheets;
  _mergeInto(COST, o.COST);
  _mergeInto(DEFAULTS, o.DEFAULTS);
  if(o.SELL){
    OVERRIDE_GROUPS.forEach(function(group){
      if(o.SELL[group] && SELL[group]) _mergeInto(SELL[group], o.SELL[group]);
    });
    if(o.SELL.options){
      OVERRIDE_OPTION_SUBS.forEach(function(sub){
        if(o.SELL.options[sub] && SELL.options[sub]) _mergeInto(SELL.options[sub], o.SELL.options[sub]);
      });
    }
  }
  seedGridWindowPrices(SELL.windows, o.SELL && o.SELL.windows);
}

/* What the dashboard should render: every shipped price, with the owner's edits
   applied on top — the same combination /shed/quote prices from. Returns a
   plain object and touches no module state, so calling it cannot leak into the
   next quote served by this isolate.
   Any other top-level key the saved config carried is passed through untouched,
   so a round-trip through the editor never drops data it did not know about. */
export function mergedPricingConfig(saved){
  var o = (saved && typeof saved==='object') ? saved : {};
  var d = pricingDefaults();
  var out = {};
  Object.keys(o).forEach(function(k){ if(k!=='SELL'&&k!=='COST'&&k!=='DEFAULTS') out[k]=o[k]; });
  out.SELL = d.SELL; out.COST = d.COST; out.DEFAULTS = d.DEFAULTS;
  out.baseSheets = o.baseSheets || d.SELL.baseSheets;
  _mergeInto(out.COST, o.COST);
  _mergeInto(out.DEFAULTS, o.DEFAULTS);
  if(o.SELL){
    if(o.SELL.baseSheets) out.SELL.baseSheets=o.SELL.baseSheets;
    OVERRIDE_GROUPS.forEach(function(group){
      if(o.SELL[group] && out.SELL[group]) _mergeInto(out.SELL[group], o.SELL[group]);
    });
    if(o.SELL.options){
      OVERRIDE_OPTION_SUBS.forEach(function(sub){
        if(o.SELL.options[sub] && out.SELL.options[sub]) _mergeInto(out.SELL.options[sub], o.SELL.options[sub]);
      });
    }
  }
  return out;
}

/* The card surcharge as the invoice code wants it: on/off and a RATE (0.03).
   Anything unreadable is off; anything over 3% is held at 3%, the Visa US cap.
   Mastercard caps it at the merchant's own cost of acceptance instead; on
   Stripe's standard 2.9% + 30c a 3% fee on the pre-fee amount is 2.91% of the
   charge, so the setting must come down if the Stripe rate ever does. */
export const CARD_FEE_MAX_PERCENT = 3;
/* RETIRED 9 Oct 2026, kept in code: Stripe support confirmed hosted Invoices
   cannot surcharge (that needs Checkout / Payment Links / PaymentIntents plus a
   provider app). CARD_FEE_AVAILABLE pins it off whatever a saved config says,
   so a stale "enabled: 1" can never put a surcharge on a bill. The cash
   discount below is what replaced it. */
export const CARD_FEE_AVAILABLE = false;
export function cardFeeSettings() {
  const c = (SELL && SELL.cardFee) || {};
  const pct = Math.min(CARD_FEE_MAX_PERCENT, Math.max(0, Number(c.percent) || 0));
  const on = CARD_FEE_AVAILABLE && (c.enabled === true || Number(c.enabled) === 1) && pct > 0;
  return { enabled: on, percent: pct, rate: on ? pct / 100 : 0 };
}

/* The cash discount switch as the quote code wants it. percent is the CARD
   PRICE UPLIFT (3 = card price is today's price x 1.03); held to 0..10.
   uplift is what gets stamped on a new quote's redline. */
export const CASH_DISCOUNT_MAX_PERCENT = 10;
export function cashDiscountSettings() {
  const c = (SELL && SELL.cashDiscount) || {};
  const pct = Math.min(CASH_DISCOUNT_MAX_PERCENT, Math.max(0, Number(c.percent) || 0));
  const on = (c.enabled === true || Number(c.enabled) === 1) && pct > 0;
  return { enabled: on, percent: pct, uplift: on ? pct / 100 : 0 };
}

/* The order's scope of work: its own text when staff saved one (even an empty
   one, which means "show none"), else the standard text. */
export function concreteScopeFor(own) {
  if (own != null) return String(own);
  const t = SELL && SELL.concreteScope && SELL.concreteScope.text;
  return typeof t === 'string' ? t : CONCRETE_SCOPE_DEFAULT;
}

/* PORCH ADDS TO THE SHED (designer porchAdds:1). On those designs w x l is
   the overall FOOTPRINT (what is built and priced) and shedW x shedL is the
   enclosed shed the customer picked; the full-length porch is added beyond
   it. Size labels show "12x16 + 4' front porch". Returns null for every other
   design — those keep their w x l label exactly as before. */
export function porchAddsSize(c) {
  if (!c || typeof c !== "object") return null;
  if (!(c.porchAdds === 1 || c.porchAdds === true)) return null;
  const sw = Number(c.shedW), sl = Number(c.shedL), d = Number(c.porchDepth);
  const loc = c.porchLoc === "front" || c.porchLoc === "side" ? c.porchLoc : null;
  if (!(sw > 0 && sl > 0 && d > 0 && loc)) return null;
  return { w: sw, l: sl, depth: d, loc: loc, kind: "awning", porch: d + "' " + loc + " awning" };
}
