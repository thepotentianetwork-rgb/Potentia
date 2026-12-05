/* FREE-ITEM CAP (Nando, 5 Dec 2026): "we should only be giving away anything
 * on a shed that is under $250" — clarified as EACH free item, not a total.
 *
 * This applies to sales reps, partners and closers only (the partner portal
 * and the sales incentive routes). The admin quote builder is uncapped:
 * Nando can include any line free, re-price one, or discount however he
 * wants. An approval of a partner/sales request is re-checked against this
 * same rule (it is the same resolveIncentiveFree path), so a request cannot
 * be used to get around it.
 *
 * A line whose regular price is $250 or more cannot be included free as a
 * partner/sales incentive, and a 100% partner discount is refused the same
 * way.
 *
 * What it is NOT:
 *  - The first 2 vents on every build are a standard inclusion, not a
 *    giveaway. They are never a comp (the quote only prices the vents beyond
 *    the 2), so nothing here touches them.
 *  - Not retroactive. A free item already stored on a quote stays.
 *  - The partner portal's separate $250 TOTAL auto-approval cap
 *    (partnerincentives.js) is unchanged; this per-item cap sits on top of
 *    it, and an approval from the office cannot lift it.
 *  - Complimentary cinder-block levelling is how the shop sets a shed, not
 *    a promo, and is not a free-item giveaway.
 *
 * "Regular price" is the line's price on the quote (compItems), before the
 * ~3% card uplift, the same figure the partner portal already shows.
 */
export const FREE_ITEM_CAP = 250;
export const FREE_ITEM_MESSAGE = "Free items must be under $250.";
export const FREE_ITEM_CODE = "free_item_cap";

const fcCents = (n) => Math.round((Number(n) || 0) * 100);

/* true when an item of this regular price may be given away by a sales rep */
export function underFreeCap(amount) {
  return fcCents(amount) < FREE_ITEM_CAP * 100;
}

/* The message for one refused item (always starts with the plain rule). */
export function freeCapMessage(v) {
  if (!v || !v.item) return FREE_ITEM_MESSAGE;
  const amt = Math.round(Number(v.amount) || 0).toLocaleString("en-US");
  if (v.kind === "percent") return FREE_ITEM_MESSAGE + " A 100% discount is not allowed.";
  return FREE_ITEM_MESSAGE + " \"" + v.item + "\" ($" + amt + ") can't be included free.";
}

function freeCapSameEntry(a, b) {
  return a && b && a.kind === b.kind && String(a.item || "") === String(b.item || "") &&
    (a.kind !== "override" || Number(a.amount) === Number(b.amount));
}

/* Adjustments in `list` that give away an item worth $250 or more.
 * Used by tests and any sales/partner writer. The admin adjustments
 * endpoint does not call this.
 *   list      the adjustments about to be stored
 *   compItems [{name, amt}] the quote's lines
 *   existing  adjustments already stored: an identical entry is grandfathered
 * Returns [{kind, item, amount}], empty when fine. */
export function freeCapViolations(list, compItems, existing) {
  const priceOf = {};
  (compItems || []).forEach((i) => { priceOf[i.name] = Number(i.amt); });
  const out = [];
  (Array.isArray(list) ? list : []).forEach((a) => {
    if (!a || typeof a !== "object") return;
    if ((existing || []).some((e) => freeCapSameEntry(e, a))) return;
    if (a.kind === "comp") {
      let amt = priceOf[a.item];
      if (a.add && Number(a.amount) > 0 && (amt == null || Number(a.amount) > amt)) amt = Number(a.amount);
      if (amt != null && !underFreeCap(amt)) out.push({ kind: "comp", item: a.item, amount: amt });
    } else if (a.kind === "percent" && Number(a.value) <= -100) {
      out.push({ kind: "percent", item: "whole quote", amount: 0 });
    }
  });
  return out;
}

export function freeCapError(list, compItems, existing) {
  const v = freeCapViolations(list, compItems, existing);
  return v.length ? { error: freeCapMessage(v[0]), code: FREE_ITEM_CODE, items: v } : null;
}
