/* 6" CONCRETE PAD UPGRADE: who can have it, and what it is made of.
 *
 * The price lives in quotelines.js (PAD6_RATE, pad6Amount, padUpgradeOf) so the
 * quote, the invoices and the stored price all read one rule. This module is
 * the part that needs the design: it works out the pad's sq ft from the quote's
 * own config and writes the adjustment entry. A client never supplies the
 * figures; it only says on or off.
 *
 * Pad area: the quote stores no pad size apart from the shed's, so the pad is
 * the shed's enclosed footprint (width x length, less a porch deck) — the same
 * sq ft the engine already uses for broom finish, stain and gravel pricing
 * (pricing.js padSqft). Rounded to whole sq ft; the price to whole dollars.
 */
import { padSqftFor } from "./pricing.js";
import { PAD6_ID, PAD6_RATE, PAD6_LABEL, pad6Amount, compItemPrices } from "./quotelines.js";

function padDetailsOf(raw) {
  if (raw && typeof raw === "object") return raw;
  try { return JSON.parse(raw || "{}") || {}; } catch (e) { return {}; }
}
export function padAdjListOf(raw) {
  if (Array.isArray(raw)) return raw;
  try { const v = JSON.parse(raw || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; }
}

/* { eligible, reason, sqft, rate, amount, label, item, basis, selected }.
   basis says which area the price was worked out on, so the page can say it. */
export function padUpgradeStatus(detailsIn, adjustments) {
  const details = padDetailsOf(detailsIn);
  const list = Array.isArray(adjustments) ? adjustments : [];
  const redline = details.redline && typeof details.redline === "object" ? details.redline : null;
  const mine = list.filter((a) => a && a.kind === "upgrade" && a.id === PAD6_ID)[0] || null;
  const base = { eligible: false, reason: null, sqft: null, rate: PAD6_RATE, amount: 0, label: PAD6_LABEL, item: null,
                 basis: "shed footprint (the quote stores no separate pad size)", selected: !!mine };
  const name = redline && redline.foundName ? String(redline.foundName) : "";
  const prices = redline ? compItemPrices(redline) : {};
  if (!name || !/^Concrete Pad/i.test(name) || prices[name] == null) {
    return Object.assign(base, { reason: "This estimate has no concrete pad (gravel, blocks or an existing slab), so there is nothing to upgrade." });
  }
  if (list.some((a) => a && a.kind === "comp" && a.item === name)) {
    return Object.assign(base, { reason: "The concrete pad is already included free on this quote.", item: name });
  }
  if (list.some((a) => a && a.kind === "override" && a.item === name)) {
    return Object.assign(base, { reason: "The concrete pad already has a hand-set price on this quote (it may already be the 6\" pad). Edit that price instead.", item: name });
  }
  const sqft = padSqftFor(details.config || {});
  const amount = pad6Amount(sqft);
  if (!(amount > 0)) return Object.assign(base, { reason: "Could not work out the pad size for this quote.", item: name });
  return Object.assign(base, { eligible: true, sqft: sqft, amount: amount, item: name, selected: !!mine });
}

/* The adjustment entry, written from the quote. null when not eligible. */
export function padUpgradeEntry(detailsIn, adjustments) {
  const st = padUpgradeStatus(detailsIn, adjustments);
  if (!st.eligible) return null;
  return { kind: "upgrade", id: PAD6_ID, item: st.item, sqft: st.sqft, rate: PAD6_RATE, amount: st.amount, label: PAD6_LABEL, note: null };
}

/* The list with the upgrade switched on or off, everything else untouched.
   { list } or { error }. Switching on needs an eligible quote; switching off
   always works. */
export function withPadUpgrade(detailsIn, adjustments, on) {
  const list = (Array.isArray(adjustments) ? adjustments : []).filter((a) => !(a && a.kind === "upgrade" && a.id === PAD6_ID));
  if (!on) return { list };
  const without = list;
  const entry = padUpgradeEntry(detailsIn, without);
  if (!entry) return { error: padUpgradeStatus(detailsIn, without).reason || "The 6\" pad upgrade is not available on this quote." };
  return { list: without.concat([entry]) };
}

/* After a design change the saved sq ft may be out of date: re-work it from
   the new design, or drop the upgrade when the quote no longer has a pad. */
export function refreshPadUpgrade(detailsIn, adjustments) {
  const list = Array.isArray(adjustments) ? adjustments : [];
  if (!list.some((a) => a && a.kind === "upgrade" && a.id === PAD6_ID)) return { list, changed: false };
  const res = withPadUpgrade(detailsIn, list, true);
  const next = res.list || list.filter((a) => !(a && a.kind === "upgrade" && a.id === PAD6_ID));
  return { list: next, changed: JSON.stringify(next) !== JSON.stringify(list), dropped: !!res.error };
}
