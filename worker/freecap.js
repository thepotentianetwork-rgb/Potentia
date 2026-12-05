/* FREE-ITEM CAP (Nando, 5 Dec 2026): "we should only be giving away anything
 * on a shed that is under $250" — clarified as EACH free item, not a total.
 *
 * One rule, one place. A line whose regular price is $250 or more can never
 * be included free (a "comp"), added free, re-priced to $0, or given away by
 * a 100% discount, whoever asks (admin, sales, partner/closer, an approved
 * incentive request, "copy from the last quote").
 *
 * What it is NOT:
 *  - The first 2 vents on every build are a standard inclusion, not a
 *    giveaway. They are never a comp (the quote only prices the vents beyond
 *    the 2), so nothing here touches them.
 *  - Not retroactive. A free item already stored on a quote stays; only a
 *    NEW or CHANGED free item is checked (see freeCapViolations `existing`).
 *  - The partner portal's separate $250 TOTAL auto-approval cap
 *    (partnerincentives.js) is unchanged; this per-item cap sits on top of it,
 *    and an approval from the office cannot lift it.
 *
 * "Regular price" is the line's price on the quote (compItems), before the
 * ~3% card uplift, the same figure the comp picker and the partner portal
 * already show.
 */
export const FREE_ITEM_CAP = 250;
export const FREE_ITEM_MESSAGE = "Free items must be under $250.";
export const FREE_ITEM_CODE = "free_item_cap";

const fcCents = (n) => Math.round((Number(n) || 0) * 100);

/* true when an item of this regular price may be given away */
export function underFreeCap(amount) {
  return fcCents(amount) < FREE_ITEM_CAP * 100;
}

/* The message for one refused item (always starts with the plain rule). */
export function freeCapMessage(v) {
  if (!v || !v.item) return FREE_ITEM_MESSAGE;
  const amt = Math.round(Number(v.amount) || 0).toLocaleString("en-US");
  if (v.kind === "percent") return FREE_ITEM_MESSAGE + " A discount that takes the whole quote to $0 is not allowed.";
  if (v.kind === "override") return FREE_ITEM_MESSAGE + " \"" + v.item + "\" ($" + amt + ") can't be priced at $0 or less than $1.";
  return FREE_ITEM_MESSAGE + " \"" + v.item + "\" ($" + amt + ") can't be included free.";
}

function freeCapSameEntry(a, b) {
  return a && b && a.kind === b.kind && String(a.item || "") === String(b.item || "") &&
    (a.kind !== "override" || Number(a.amount) === Number(b.amount));
}

/* Adjustments in `list` that give away an item worth $250 or more.
 *   list     the adjustments about to be stored
 *   compItems [{name, amt}] the quote's lines (compItemsFromRedline, with any
 *            partner "add" lines already in)
 *   existing the adjustments already stored: an identical comp/override
 *            there is grandfathered, so editing something else on an older
 *            quote is never blocked by a free item that was already on it.
 * Returns [{kind, item, amount}], empty when fine. */
export function freeCapViolations(list, compItems, existing) {
  const priceOf = {};
  (compItems || []).forEach((i) => { priceOf[i.name] = Number(i.amt); });
  const out = [];
  (Array.isArray(list) ? list : []).forEach((a) => {
    if (!a || typeof a !== "object") return;
    if ((existing || []).some((e) => freeCapSameEntry(e, a))) return;
    if (a.kind === "comp") {
      /* an added free item names its own regular price; a normal comp is the
         price of the line on the quote */
      let amt = priceOf[a.item];
      if (a.add && Number(a.amount) > 0 && (amt == null || Number(a.amount) > amt)) amt = Number(a.amount);
      if (amt != null && !underFreeCap(amt)) out.push({ kind: "comp", item: a.item, amount: amt });
    } else if (a.kind === "override") {
      /* re-pricing a line to nothing (or to a token $) is a giveaway too */
      const amt = priceOf[a.item];
      if (amt != null && !underFreeCap(amt) && Number(a.amount) < 1) out.push({ kind: "override", item: a.item, amount: amt });
    } else if (a.kind === "percent" && Number(a.value) <= -100) {
      out.push({ kind: "percent", item: "whole quote", amount: 0 });
    }
  });
  return out;
}

/* Convenience for the routes: first message or null. */
export function freeCapError(list, compItems, existing) {
  const v = freeCapViolations(list, compItems, existing);
  return v.length ? { error: freeCapMessage(v[0]), code: FREE_ITEM_CODE, items: v } : null;
}
