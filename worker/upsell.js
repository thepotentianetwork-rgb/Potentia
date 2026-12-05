/* SP-44 UPSELL / ADD-ON QUOTES.
 *
 * After a customer has a won (or paid / invoiced) order, staff open that
 * order's saved design in the 3D designer in ADD-ON MODE (crm_addon=<id>).
 * The original shed is locked: only add-ons can be switched on (interior
 * finish, finished floor + baseboard, electrical, windows, shelves, lights,
 * flat add-ons ...). Saving creates a NEW quote row linked to the original:
 *
 *   - priced as  price(original + add-ons) - price(original),  both worked
 *     out with TODAY's price rules, so a price change since the sale never
 *     leaks into the add-on;
 *   - its redline is the DIFFERENCE of the two redlines, so quoteLines(),
 *     the quote page, the PDF, invoices and the 50% deposit all work on it
 *     unchanged and show only the added items;
 *   - the original quote / invoices are never touched;
 *   - the 2% local partner discount never auto-applies to it (see
 *     ensureAutoLocalJobDiscount), and the original stays locked (SP-40).
 *
 * Commission (Nando, 4 Dec 2026): whoever creates the upsell earns 5% of
 * the add-on's pre-tax total. No commission rules existed before this, so
 * it is PENDING until the add-on quote is won (status won / won_at), EARNED
 * after, and VOID if the add-on is lost or replaced. Kept entirely apart
 * from the partner-incentive (discount) logic.
 */

export const UPSELL_COMMISSION_RATE = 0.05;

/* Config keys an add-on may change. Everything else must equal the
   original order's config exactly. */
export const ADDON_SCALAR_FIELDS = Object.freeze(["elec", "intFinish", "floor", "floorColor", "floorBase", "loft", "loftSide", "intColor"]);
/* Lists that may only GROW: every original entry must still be there. */
export const ADDON_LIST_FIELDS = Object.freeze(["windows", "doors", "vents", "shelves", "porchLights", "sprinklers"]);
/* Values that mean "nothing chosen" for the scalar add-ons. */
const UP_OFF = { elec: "none", intFinish: "none", floor: "none", loft: "none" };
/* Keys that are display/metadata only (colour names, paint picks for the
   interior) and are not compared. */
const UP_IGNORE_FIELDS = Object.freeze(["paint", "colorNames", "doorColor", "use", "addonsParked", "ventsParked"]);

function upStable(v) {
  if (Array.isArray(v)) return "[" + v.map(upStable).join(",") + "]";
  if (v && typeof v === "object") return "{" + Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => JSON.stringify(k) + ":" + upStable(v[k])).join(",") + "}";
  /* Primitives compare as text: a saved "12" and a live 12 are one size. */
  return JSON.stringify(v === undefined || v === null ? null : String(v));
}
function upIsOff(field, v) {
  if (v == null || v === "" || v === false) return true;
  return UP_OFF[field] != null && v === UP_OFF[field];
}

/* What in `next` breaks the lock on `orig`. [] = a valid add-on design. */
export function addonConfigViolations(orig, next) {
  const out = [];
  if (!orig || typeof orig !== "object") return ["original design missing"];
  if (!next || typeof next !== "object") return ["design missing"];
  /* Keys the ORIGINAL config carries. A key the designer has grown since the
     order was saved (a newer option at its default) is not a change the
     staff made; if it moved the price at all, that shows as a line. */
  const keys = new Set(Object.keys(orig).concat(ADDON_SCALAR_FIELDS, ADDON_LIST_FIELDS, ["addons"]));
  for (const k of keys) {
    if (UP_IGNORE_FIELDS.includes(k)) continue;
    const a = orig[k], b = next[k];
    if (ADDON_SCALAR_FIELDS.includes(k)) {
      /* Anything chosen on the original stays chosen (it may be upgraded,
         which the price check below then has to agree with). */
      if (!upIsOff(k, a) && upIsOff(k, b)) out.push(k + " removed");
      continue;
    }
    if (ADDON_LIST_FIELDS.includes(k)) {
      const have = (Array.isArray(b) ? b : []).map(upStable);
      for (const item of (Array.isArray(a) ? a : [])) {
        const i = have.indexOf(upStable(item));
        if (i === -1) { out.push(k + " changed or removed"); break; }
        have.splice(i, 1);
      }
      continue;
    }
    if (k === "addons") {
      const ao = a || {}, bo = b || {};
      for (const ak of Object.keys(ao)) {
        const on = ao[ak] && ao[ak] !== "none";
        if (on && upStable(ao[ak]) !== upStable(bo[ak])) out.push("addons." + ak + " changed or removed");
      }
      continue;
    }
    if (upStable(a) !== upStable(b)) out.push(k + " is locked");
  }
  return out;
}

const upR2 = (n) => Math.round((Number(n) || 0) * 100) / 100;
const upNum = (n) => Number(n) || 0;

/* Scalar money fields: [amount, name] pairs on the redline. */
const UP_SCALARS = [
  ["heightSell", "heightSellName"], ["sidingSell", "sidingSellName"], ["paintSell", "paintSellName"],
  ["porchSell", "porchSellName"], ["porchDeckSell", "porchDeckSellName"], ["elecSell", "elecSellName"],
  ["floorSell", "floorSellName"], ["loftSell", "loftSellName"], ["intSell", "intSellName"],
  ["foundSell", "foundName"], ["finishSell", "finishSellName"]
];
const UP_LISTS = [
  ["addonLines", "name", "amt"], ["doorUpLines", "label", "up"], ["windowSellLines", "label", "price"],
  ["dormerSellLines", "label", "price"], ["shelfSellLines", "label", "price"]
];
/* "Flowerboxes ×3" and "Gable/Wall Vent 8x16 ×2" carry a count in the
   name; they are matched on the name without it, so one more window is
   one more flowerbox, not a new line plus a removed one. */
function upLineKey(name) { return String(name == null ? "" : name).replace(/\s*\u00d7\s*\d+$/, "").trim(); }
function upLineCount(name) { const m = /\u00d7\s*(\d+)$/.exec(String(name || "")); return m ? Number(m[1]) : 1; }

/* The add-on's own redline: newRL - oldRL, item by item.
   Returns { redline, lines, negatives, base }.
   - lines: the added items [{ name, amt }] at SHEET value (before any card
     uplift, exactly like every other redline figure).
   - negatives: items that came out cheaper than on the original (an
     add-on cannot lower an existing item; the caller refuses these).
   - base: change in the base shed (marginPrice + laborSell). Carried on
     the redline so the totals reconcile, and listed as its own line. */
export function deltaRedline(oldRL, newRL) {
  const o = oldRL || {}, n = newRL || {};
  const rl = {
    addonOf: true,
    baseSheet: n.baseSheet, baseSheetLabel: n.baseSheetLabel,
    cardUplift: n.cardUplift, discountsAtSheet: n.discountsAtSheet, supplierLabels: n.supplierLabels,
    marginPrice: 0, laborSell: 0, foundPromo: 0, foundPromoName: "",
    elecIncludes: n.elecIncludes
  };
  const lines = [], negatives = [];
  const base = upR2(upNum(n.marginPrice) + upNum(n.laborSell) - upNum(o.marginPrice) - upNum(o.laborSell));
  if (Math.abs(base) >= 1) {
    rl.marginPrice = base;
    lines.push({ name: "Base shed (materials & labor for the add-ons)", amt: base });
    if (base < 0) negatives.push({ name: "Base Shed", amt: base });
  }
  for (const [amtK, nameK] of UP_SCALARS) {
    const d = upR2(upNum(n[amtK]) - upNum(o[amtK]));
    rl[amtK] = 0; rl[nameK] = "";
    if (Math.abs(d) < 0.01) continue;
    const nm = n[nameK] || o[nameK] || amtK;
    const label = (o[nameK] && n[nameK] && o[nameK] !== n[nameK] && upNum(o[amtK]) > 0) ? n[nameK] + " (upgrade from " + o[nameK] + ")" : nm;
    if (d < 0) { negatives.push({ name: nm, amt: d }); continue; }
    rl[amtK] = d; rl[nameK] = label;
    lines.push({ name: label, amt: d });
  }
  for (const [listK, nameK, amtK] of UP_LISTS) {
    const groups = new Map();
    const add = (arr, sign) => (Array.isArray(arr) ? arr : []).forEach((l) => {
      if (!l) return;
      const key = upLineKey(l[nameK]);
      const g = groups.get(key) || { amt: 0, count: 0, name: key };
      g.amt += sign * upNum(l[amtK]);
      g.count += sign * upLineCount(l[nameK]);
      groups.set(key, g);
    });
    add(o[listK], -1); add(n[listK], +1);
    const outLines = [];
    for (const g of groups.values()) {
      const d = upR2(g.amt);
      if (Math.abs(d) < 0.01) continue;
      if (d < 0) { negatives.push({ name: g.name, amt: d }); continue; }
      const name = g.count > 1 ? g.name + " \u00d7" + g.count : g.name;
      outLines.push({ [nameK]: name, [amtK]: d });
      lines.push({ name, amt: d });
    }
    rl[listK] = outLines;
  }
  return { redline: rl, lines, negatives, base };
}

/* Eligible originals: anything sold. "won", a won_at stamp, a payment or
   an invoice (the caller passes hasMoney). Never an add-on itself. */
export function upsellEligible(row, hasMoney) {
  if (!row) return false;
  const d = parseUpsellDetails(row.details);
  if (d.addon) return false;
  const st = String(row.status || "").toLowerCase();
  if (st === "lost" || st === "superseded") return false;
  return st === "won" || !!row.won_at || !!hasMoney;
}

export function parseUpsellDetails(s) {
  if (s && typeof s === "object") return s;
  try { return JSON.parse(s) || {}; } catch (e) { return {}; }
}

/* Commission status from the add-on row's own state. */
export function commissionStatus(row) {
  const st = String((row && row.status) || "").toLowerCase();
  if (st === "won" || (row && row.won_at)) return "earned";
  if (st === "lost" || st === "superseded") return "void";
  return "pending";
}
export function commissionFor(preTax, rate) {
  const r = rate == null ? UPSELL_COMMISSION_RATE : Number(rate);
  return upR2(Math.max(0, upNum(preTax)) * r);
}
/* The commission block shown on an add-on, with its live status. */
export function commissionView(row) {
  const d = parseUpsellDetails(row && row.details);
  const c = d.addon && d.addon.commission;
  if (!c) return null;
  return Object.assign({}, c, { status: commissionStatus(row) });
}
