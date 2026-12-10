import { CASH_DISCOUNT_LABEL, cashDiscountFraction, cashDiscountPctLabel, DEPOSIT_RATE, LEGACY_DEPOSIT_RATE, quoteLines, scopeWithPadUpgrade } from "./quotelines.js";
/* WHAT AN INVOICE ACTUALLY CHARGES, WORKED OUT BEFORE STRIPE IS INVOLVED.
 *
 * Kept apart from the Stripe calls on purpose: this is the half that decides
 * how much money to ask a customer for, and it should be runnable — and wrong
 * in an obvious way — without a network, an API key or a sandbox.
 *
 * Everything here comes from quoteLines(), so the invoice cannot disagree with
 * the quote the customer already saw. Nothing is re-derived.
 *
 * TWO THINGS THAT WOULD OTHERWISE BITE:
 *
 * 1. Stripe takes integer CENTS. Rounding each line independently and letting
 *    them fall where they may is how an invoice ends up a penny off its own
 *    total — which looks like sloppiness on a document about money, and on a
 *    balance invoice means the job never quite reaches zero. The lines here are
 *    reconciled against the total, and a test asserts they sum to it exactly.
 *
 * 2. The amounts are TAX-INCLUSIVE. The quote computes Utah sales tax itself,
 *    and a phase's deposit is a share of its tax-included figure (DEPOSIT_RATE, currently 50%). So Stripe must
 *    not add tax on top — no tax rates on the items, Stripe Tax off for these
 *    invoices. Sending a tax-inclusive amount to a tax-computing invoice is a
 *    7.25% overcharge that nothing in the code would flag.
 */

export const KINDS = ['deposit', 'balance'];

/* Money in, money out, in the unit Stripe speaks. Rounded half away from zero
   rather than JS's default half-up, so a credit of -0.005 and a charge of
   0.005 land symmetrically instead of both rounding upward. */
export function toCents(n) {
  const v = Number(n) || 0;
  return Math.sign(v) * Math.round(Math.abs(v) * 100);
}

export function fromCents(c) { return (Number(c) || 0) / 100; }

/* Reconcile a set of line amounts so they sum to exactly `totalCents`.
   The residue lands on the LARGEST line, where a penny is least visible, not
   on the last one, which on a balance invoice is a credit — adjusting a credit
   to fix a rounding error would misstate what the customer has paid. */
function reconcile(lines, totalCents) {
  if (!lines.length) return lines;
  const sum = lines.reduce((t, l) => t + l.amountCents, 0);
  const drift = totalCents - sum;
  if (!drift) return lines;
  /* `fixed` lines are off limits: a payment credit is a statement of what the
     customer actually handed over, and a customer who paid $2,091.52 and sees
     $2,091.51 credited has found a discrepancy in the one document where
     finding one destroys their confidence in all of it. Only lines we
     computed get adjusted. Previously this picked the largest line outright,
     which on a balance invoice could be the deposit credit. */
  /* A line marked `residue` is the designated place for the odd penny — on a
     deposit that is the deferral, a figure derived here and printed nowhere
     else, so a cent on it contradicts nothing the customer can check. */
  let target = lines.findIndex((l) => l.residue && !l.fixed);
  if (target < 0) {
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].fixed) continue;
      if (target < 0 || Math.abs(lines[i].amountCents) > Math.abs(lines[target].amountCents)) target = i;
    }
  }
  if (target < 0) target = 0;
  lines[target].amountCents += drift;
  return lines;
}

/* THE LINES, IN THE SAME ORDER AND THE SAME WORDS AS THE QUOTE.
 *
 * The quote a customer already read shows: each phase at its pre-tax price,
 * then each adjustment on its own line with the note that was written for it,
 * then sales tax. So that is what the invoice shows. Re-stating the same job
 * in a different shape — a single deposit line, say — makes a customer
 * check one document against the other, and the one place they must never
 * have to do that is the one asking for money.
 *
 * What differs between the two kinds is only the LAST line:
 *
 *   deposit — the rest is deferred, so a single credit carries 70% forward
 *   balance — what has actually been paid comes off, one credit per payment
 *
 * Both therefore show the whole job on the face of the invoice, which is also
 * what makes the second one add up in front of the customer.
 */
function pct(rate) {
  const s = ((Number(rate) || 0) * 100).toFixed(2);
  return s.replace(/0+$/, '').replace(/\.$/, '');
}

/* The rates are DERIVED from the breakdown, not restated here. Two reasons,
   and the second is the hard one: a second copy of TAX_RATE would drift from
   quotelines.js the day either changes, and the bundler inlines every module
   at top level, so a second `const TAX_RATE` is a SyntaxError that stops the
   whole worker. Reading them back out of the numbers quoteLines produced
   keeps one source of truth and cannot collide. */
function taxRateOf(bd) {
  return bd.adjustedSubtotal > 0 ? bd.tax / bd.adjustedSubtotal : 0;
}
function depositRateOf(bd) {
  return bd.total > 0 ? bd.depositTotal / bd.total : 0;
}

/* One line per adjustment, labelled the way the quote labels it — including
   the note, which is often the whole explanation ("Honoring price before they
   increased"). Percentages are resolved against the pre-adjustment subtotal,
   the same base quoteLines used, so the figures match to the penny.

   Not hardcoded "Discount": an adjustment can go up as well as down, and
   "Discount (10%)" beside a +$500 figure reads as an error on the whole
   document. */
function adjustmentLines(bd, adjustments) {
  /* untaxedAdjust is outside bd.adjust (the tax base) but still a named
     line, so the invoice can list it and still add up to bd.total. */
  const want = toCents(bd.adjust) + toCents(bd.untaxedAdjust || 0);
  const named = [];
  (adjustments || []).forEach((a) => {
    if (!a) return;
    const v = Number(a.value);
    if (!isFinite(v) || !v) return;
    if (a.kind === 'percent') {
      named.push({
        /* fold: a rise, carried in the phase lines rather than shown (quoteLines). */
        fold: v > 0 && !String(a.note || '').trim(),
        label: (a.note || (v < 0 ? 'Discount' : 'Adjustment')) + ' (' + Math.abs(v) + '%)',
        /* Of the subtotal less any travel surcharge — the base quoteLines
           worked the percentage out on. Same as subtotal without one. */
        amountCents: toCents((bd.percentBase != null ? bd.percentBase : bd.subtotal) * (v / 100))
      });
    } else if (a.kind === 'amount') {
      /* On a regular (card) price quote a typed flat amount reads at the same
         scale as everything else (quoteLines bd.priceScale). */
      named.push({ fold: v > 0 && !String(a.note || '').trim(), label: a.note || (v < 0 ? 'Discount' : 'Adjustment'), amountCents: toCents(v * (v < 0 && bd.discountScale != null ? Number(bd.discountScale) : (Number(bd.priceScale) || 1))) });
    }
  });

  /* The named lines are for the customer's benefit; the ARITHMETIC comes from
     the breakdown either way. If the two disagree — a caller that did not pass
     the adjustment list, or one that passed a stale copy — the named lines are
     dropped and the figures quoteLines already computed are used instead.
     Without this the shortfall does not surface: reconcile() would quietly
     pile it onto the largest phase line, and the invoice would still add up
     while every phase on it disagreed with the customer's quote. */
  const sum = named.reduce((t, l) => t + l.amountCents, 0);
  if (named.length && sum === want) return named;
  if (!want) return [];
  const out = [];
  const pctCents = toCents(bd.percentAdjust);
  const amtCents = toCents(bd.amountAdjust);
  const untaxedCents = toCents(bd.untaxedAdjust || 0);
  if (pctCents) out.push({ label: pctCents < 0 ? 'Discount' : 'Adjustment', amountCents: pctCents });
  if (amtCents) out.push({ label: amtCents < 0 ? 'Discount' : 'Adjustment', amountCents: amtCents });
  if (untaxedCents) out.push({ label: 'Additional charge (not taxed)', amountCents: untaxedCents });
  /* Any penny of difference between the two roundings belongs with the
     adjustment, not smeared onto a phase. */
  const drift = want - out.reduce((t, l) => t + l.amountCents, 0);
  if (drift && out.length) out[out.length - 1].amountCents += drift;
  else if (drift) out.push({ label: 'Adjustment', amountCents: drift });
  return out;
}

/* Phases, adjustments and tax — everything above the line that differs by
   kind. Sums to the job total, which is asserted in the tests rather than
   assumed here. */
/* What a phase is made of, named on the phase's own line.
 *
 * This used to live only in the memo — until the memo turned out to be capped
 * at 500 characters, which a real shed's itemisation does not fit inside. So
 * the names move to the line items, where there is a separate budget per line
 * and, better, where they sit beside the money they explain. No prices: the
 * sub-items add up to the phase total on the same line, and printing both
 * invites a customer to check one against the other. */
/* A promo on the row (the concrete pad): an invoice line cannot strike a
   price through, so it says it in words beside the amount it explains. */
export function promoNote(row, short) {
  if (!row || !row.promo || !(Number(row.promo.amt) > 0) || !(Number(row.listAmt) > 0)) return '';
  const what = String(row.promo.label || 'promo').toLowerCase();
  /* Short form for a phase bill, whose line is a deposit or a remainder and
     not the phase price, so quoting the list price there would mislead. */
  if (short) return ' (' + usd(row.promo.amt) + ' ' + what + ' applied)';
  return ' (list ' + usd(row.listAmt) + ', less ' + usd(row.promo.amt) + ' ' + what + ')';
}
/* Named from the REGULAR-price sub-lines, so an item included free is still
   named in its phase; the promo is no longer written into the phase line —
   it is its own discount line at the end (Nando, 9 Oct 2026). */
function phaseLabel(row) {
  const parts = (row.regularSubLines || row.subLines || []).map((s) => s.label).filter(Boolean);
  if (!parts.length) return row.label;
  /* Not clipped here. buildInvoice clips every line label on the way out, and
     a second cap at this spot is a line that looks load-bearing but cannot be
     made to fail — removing it changed no test, which is the tell. */
  return row.label + ': ' + parts.join(', ');
}

/* DISCOUNTS GO AT THE END (Nando, 9 Oct 2026). Each phase is billed on its
   line at its REGULAR price (before the pad promo and anything included
   free); then any added charge; then every discount on its own line — the
   promo, each item included free, each staff discount — and only then sales
   tax, because tax is on what they actually pay. The phase line is the
   phase's own cents plus exactly the cents of its discount lines, so the
   lines still sum to the same total and reconcile() behaves as before. */
function rowDiscountLines(bd) {
  const out = [];
  (bd.rows || []).forEach((r) => (r.discounts || []).forEach((d) => {
    const c = toCents(d.amt);
    if (c) out.push({ label: d.label, amountCents: -c, phase: r.phase });
  }));
  (bd.freeRows || []).forEach((f) => (f.discounts || []).forEach((d) => {
    const c = toCents(d.amt);
    if (c) out.push({ label: d.label, amountCents: -c, free: f });
  }));
  return out;
}
function jobLines(bd, adjustments) {
  const rowDisc = rowDiscountLines(bd);
  /* INVOICES MIRROR THE QUOTE (Nando, 14 Oct 2026). One line per item the
     quote lists, under its phase, at the price the quote prints beside it —
     not one rolled-up line per phase with the item names run together. The
     quote's notes go with them as $0 lines: the base shed's "includes", and
     the estimate caveat on a concrete phase. Lines of a phase still sum to
     exactly what the single phase line used to carry, so totals, tax and
     reconcile() are unchanged. */
  const lines = [];
  bd.rows.forEach((r) => {
    const rowCents = toCents(r.amt) + toCents(r.foldAmt || 0) - rowDisc.filter((d) => d.phase === r.phase).reduce((t, d) => t + d.amountCents, 0);
    const subs = (r.regularSubLines || r.subLines || []).filter((x) => x && x.label);
    const details = Array.isArray(r.details) ? r.details : [];
    if (!subs.length) {
      if (rowCents) lines.push({ label: phaseLabel(r), amountCents: rowCents });
      /* SP-62: phase description bullets (redline.phaseDetails), $0 notes. */
      details.forEach((n) => lines.push({ label: '\u2014 ' + n, amountCents: 0, fixed: true, note: true }));
      return;
    }
    const items = subs.map((x) => ({ label: r.label + ': ' + x.label, amountCents: toCents(x.amt) }));
    /* A rise folded into the phase, and any penny of rounding, go on the
       phase's largest item — the base shed, nearly always. */
    const drift = rowCents - items.reduce((t, l) => t + l.amountCents, 0);
    if (drift) items.reduce((a, b) => (Math.abs(b.amountCents) > Math.abs(a.amountCents) ? b : a)).amountCents += drift;
    if (r.estimate) lines.push({ label: r.label + ': Estimate. Final price may vary based on site conditions.', amountCents: 0, fixed: true, note: true });
    /* SP-62: phase description bullets (redline.phaseDetails), $0 notes. */
    details.forEach((n) => lines.push({ label: '\u2014 ' + n, amountCents: 0, fixed: true, note: true }));
    items.forEach((it, i) => {
      lines.push(it);
      const inc = subs[i].includes;
      if (Array.isArray(inc) && inc.length) inc.forEach((n) => lines.push({ label: '\u2014 ' + n, amountCents: 0, fixed: true, note: true }));
    });
  });
  (bd.freeRows || []).forEach((f) => {
    const c = -rowDisc.filter((d) => d.free === f).reduce((t, d) => t + d.amountCents, 0);
    if (c) lines.push({ label: f.label, amountCents: c, fixed: true });
  });
  /* A rise is already in the phase lines (r.foldAmt), never a line of its own
     (Nando, 9 Oct 2026); a priced extra with a note keeps its line. */
  const adj = adjustmentLines(bd, adjustments).filter((l) => !l.fold);
  adj.filter((l) => l.amountCents > 0).forEach((l) => lines.push({ ...l, fixed: true }));
  rowDisc.forEach((d) => lines.push({ label: d.label, amountCents: d.amountCents, fixed: true, discount: true }));
  adj.filter((l) => l.amountCents < 0).forEach((l) => lines.push({ ...l, fixed: true, discount: true }));
  const taxCents = toCents(bd.tax);
  if (taxCents) lines.push({ label: 'Sales Tax (' + pct(taxRateOf(bd)) + '%)', amountCents: taxCents, fixed: true });
  return lines;
}

/* The deposit, less anything this job has already been paid.
 *
 * Money taken outside Stripe — a cashier's check, cash, a deposit collected on
 * Invoice2go before Stripe — is still money the customer has handed over. A
 * deposit invoice that ignored it asked them for the full 30% a second time.
 * So the same credits the balance invoice shows appear here too, one line per
 * payment, and the figure asked for is what is still owed of the deposit. */
function depositInvoice(bd, adjustments, payments) {
  const lines = jobLines(bd, adjustments);
  const depositCents = toCents(bd.depositTotal);
  const deferred = toCents(bd.total) - depositCents;
  if (deferred > 0) {
    lines.push({
      label: 'Less balance due on completion \u2014 ' + pct(1 - depositRateOf(bd)) + '% of each phase',
      amountCents: -deferred,
      residue: true
    });
  }
  creditLines(payments).forEach((l) => lines.push(l));
  const totalCents = depositCents - creditedCentsOf(payments);
  return { lines: reconcile(lines, totalCents), totalCents };
}

/* THE DEPOSIT, LAID OUT AS THE QUOTE LAYS IT OUT (Nando, 14 Oct 2026) — the
   default for every deposit invoice the worker sends. Every quote line (each
   item, each discount, sales tax) is listed in the quote's order with the
   quote's figure written beside it, as a $0 line: they describe the job, and
   only the deposits are charged. The single "Less balance due on completion"
   line is replaced by the quote's own "Deposits due": one line per phase,
   "Phase 1 Deposit (50%)" and so on, collected together on this one invoice.
   Payment credits stay as money lines. Same total as before. */
export function depositAsQuote(inv, bd) {
  if (!inv || !Array.isArray(inv.lines) || !bd) return inv;
  const out = [];
  inv.lines.forEach((l) => {
    if (l.residue) return;                                   // the deferral
    if (/^Payment received|on the .* payment/.test(l.label) && l.fixed) { out.push(l); return; }
    if (!l.amountCents) { out.push(l); return; }
    out.push({ label: clip(l.label + ' \u2014 ' + usdSigned(l.amountCents), LIMITS.label), amountCents: 0, fixed: true, note: true, listCents: l.amountCents, discount: !!l.discount });
  });
  const credits = out.filter((l) => l.amountCents);
  const head = out.filter((l) => !l.amountCents);
  head.push({ label: 'Total (tax included) \u2014 ' + usd(fromCents(toCents(bd.total))), amountCents: 0, fixed: true, note: true });
  const pctTxt = pct(depositRateOf(bd)) + '%';
  const deps = (bd.rows || []).filter((r) => toCents(r.deposit))
    .map((r) => ({ label: 'Phase ' + r.phase + ' Deposit (' + pctTxt + ')', amountCents: toCents(r.deposit) }));
  if (deps.length) deps[deps.length - 1].residue = true;
  inv.lines = reconcile(head.concat(deps, credits), inv.totalCents);
  return inv;
}
function usdSigned(c) { return (c < 0 ? '\u2212' : '') + usd(fromCents(Math.abs(c))); }

/* One credit line per payment received, exactly as the money arrived. Fixed:
   reconcile() never nudges a payment by a penny. */
function creditLines(payments) {
  const out = [], disc = [];
  (payments || []).forEach((p) => {
    const c = toCents(p.amount);
    if (!c) return;
    const when = p.paid_at ? ' ' + String(p.paid_at).slice(0, 10) : '';
    const how = p.method ? ' by ' + methodLabel(p.method) : '';
    out.push({ label: 'Payment received' + how + when, amountCents: -Math.abs(c), fixed: true });
    /* The cash, check & bank transfer discount that payment earned: a
       reduction of the job, not money — so its own line, never folded in. */
    const d = discountCentsOf(p);
    /* Listed after every payment, not under its own: discounts go at the
       end. The label names the payment it was earned on. */
    if (d) disc.push({ label: CASH_DISCOUNT_LABEL + ' on the ' + usd(fromCents(c)) + ' ' + (p.method ? methodLabel(p.method) + ' ' : '') + 'payment' + when, amountCents: -d, fixed: true, discount: true });
  });
  return out.concat(disc);
}

/* What a payment takes off a job: the money, plus any cash, check & bank
   transfer discount it earned (payments.discount_amount, dollars). Every
   balance, deposit and phase figure works off THIS; "paid" (money only) is
   reported separately. A payment with no discount is exactly its amount. */
export function discountCentsOf(p) {
  return Math.abs(toCents(p && p.discount_amount));
}
export function creditCentsOf(p) {
  return Math.abs(toCents(p && p.amount)) + discountCentsOf(p);
}
function creditedCentsOf(payments) {
  return (payments || []).reduce((t, p) => t + creditCentsOf(p), 0);
}

/* Payments are stored in DOLLARS (REAL) — manual ones as typed, Stripe ones as
   amount_paid / 100. Every sum is done in integer cents so that 0.1 + 0.2 never
   leaves a balance of $0.00000000004 that refuses to read as "paid". */
function paidCentsOf(payments) {
  return (payments || []).reduce((t, p) => t + Math.abs(toCents(p.amount)), 0);
}

const METHOD_LABELS = { cash: 'cash', check: 'check', cashiers_check: "cashier's check",
  venmo: 'Venmo', zelle: 'Zelle', invoice2go: 'Invoice2go', card: 'card', stripe: 'Stripe', other: 'other' };
function methodLabel(m) { return METHOD_LABELS[m] || m; }

/* WHERE A JOB STANDS: total, what has come in, what is left.
 *
 * The one figure the CRM puts beside the Stripe button, so it has to be the
 * same arithmetic the invoice uses — it is built from the same quoteLines()
 * breakdown and the same applied payments, in cents.
 *
 *   balanceCents   — never below zero. Overpayment is reported separately
 *                    rather than shown as a negative "balance due".
 *   depositDueCents — the deposit less everything paid so far, never below
 *                    zero. A check that covered the deposit makes this 0.
 */
export function balanceSummary(breakdown, payments) {
  const jobTotalCents = toCents(breakdown && breakdown.total);
  const depositTotalCents = toCents(breakdown && breakdown.depositTotal);
  const paidCents = paidCentsOf(payments);
  /* Cash discounts earned so far: they reduce what the job costs, they are
     not money received. */
  const discountCents = (payments || []).reduce((t, p) => t + discountCentsOf(p), 0);
  const credited = paidCents + discountCents;
  const owed = jobTotalCents - credited;
  return {
    jobTotalCents,
    depositTotalCents,
    paidCents,
    discountCents,
    balanceCents: Math.max(0, owed),
    overpaidCents: Math.max(0, -owed),
    depositDueCents: Math.max(0, depositTotalCents - credited),
    paidInFull: jobTotalCents > 0 && owed <= 0
  };
}

/* The balance: the whole job, less what has already been paid.
 *
 * NOT "the other 70%". A customer who paid a round number, or paid twice, or
 * whose deposit was taken by check before any of this existed, would be
 * overcharged by a flat 70% — and the error grows with how unusual the
 * payment history is, which is exactly when nobody is checking.
 *
 * Payments arrive as [{amount, method, paid_at}] and are listed individually
 * as credits rather than netted into one figure, so the invoice shows its own
 * arithmetic and a wrongly-applied payment is visible on the document instead
 * of buried in a subtraction. */
function balanceInvoice(bd, adjustments, payments) {
  const lines = jobLines(bd, adjustments);
  creditLines(payments).forEach((l) => lines.push(l));

  const jobCents = toCents(bd.total);
  const totalCents = jobCents - creditedCentsOf(payments);
  return { lines: reconcile(lines, totalCents), totalCents };
}

/* WHICH PAYMENTS BELONG TO THIS JOB.
 *
 * payments is keyed to the CUSTOMER, not the job — it predates anyone buying a
 * second shed, and a few customers have. Subtracting every payment a customer
 * ever made from the balance on their second shed would credit them for the
 * first one.
 *
 * So rows now carry submission_id, and they sort into three:
 *
 *   applied    — this job's. These come off the balance.
 *   unassigned — recorded before the column existed, or entered without a job
 *                picked. NOT guessed at in either direction: silently counting
 *                them credits the wrong shed, silently ignoring them bills a
 *                customer for money they already paid. The caller surfaces
 *                them so a person decides.
 *   other      — another job's. Excluded, and counted only so the UI can say
 *                so rather than leaving someone wondering where a payment went.
 */
export function splitPayments(payments, submissionId) {
  const applied = [], unassigned = [], other = [];
  const want = Number(submissionId);
  (payments || []).forEach((p) => {
    const sid = p && p.submission_id;
    if (sid == null || sid === '') unassigned.push(p);
    else if (Number(sid) === want) applied.push(p);
    else other.push(p);
  });
  return { applied, unassigned, other };
}

/* Build one invoice.
 *
 * Returns { kind, lines, totalCents, jobTotalCents, paidCents } — or throws.
 * Throwing rather than returning a zero invoice is deliberate: every caller
 * here is a button someone pressed meaning "bill this person", and silently
 * billing nothing is worse than an error they can read. */
/* WHAT THE CUSTOMER READS AROUND THE NUMBERS.
 *
 * The line items carry the money. Everything else the quote shows — what is
 * actually in the shed, what was thrown in free, how the two payments work —
 * goes in the three places a Stripe invoice has for it: custom fields across
 * the top, the memo under them, and the footer at the bottom.
 *
 * Every one of these is capped. Stripe documents a limit on the custom fields
 * (40 / 140 characters) and does not document one for the memo or the footer,
 * and an undocumented limit is still a limit — exceeding it is a hard
 * rejection, which on this endpoint means the invoice does not go out at all.
 * So they are trimmed to a conservative length here rather than discovered
 * the expensive way. The build detail degrades a piece at a time: the package
 * contents go first, then whole sub-lines, so what survives is always the
 * most useful part rather than an arbitrary cut mid-word.
 */
/* MEASURED, NOT GUESSED.
 *
 * Stripe documents the custom-field limits (40 / 140) and not the others, so
 * the memo was capped at a "conservative" 1200. It is 500 — learned when a
 * real invoice came back "Invalid string: ...; must be at most 500
 * characters" and did not send. A conservative guess at an undocumented limit
 * is still a guess; these are the numbers Stripe has actually enforced, and
 * the rest sit under the same 500 because nothing here needs more. */
export const LIMITS = { memo: 500, footer: 500, fieldName: 40, fieldValue: 140, label: 250 };

function clip(s, max) {
  const t = String(s == null ? '' : s);
  return t.length <= max ? t : t.slice(0, Math.max(0, max - 1)).trimEnd() + '\u2026';
}

/* Exported because index.js needs the same formatter for its warnings, and the
   bundler inlines every module at TOP LEVEL — a second `function usd` there is
   a SyntaxError that stops the whole worker, not just this feature. */
export function usd(n) {
  return Number(n || 0).toLocaleString('en-US', { style: 'currency', currency: 'USD' });
}

/* The build, itemised the way the quote itemises it: each phase, then the
   parts that make it up, then what a package contains. Rendered at three
   levels of detail and the longest one that fits is used. */
export function buildMemo(bd, opts = {}) {
  const head = [];
  if (opts.summary) head.push(opts.summary);
  if (opts.submissionId) head.push('Order #' + opts.submissionId);
  const heading = head.join(' \u00b7 ');

  function render(withIncludes, withSubLines, withDiscounts) {
    const out = [];
    if (heading) out.push(heading, '');
    bd.rows.forEach((r) => {
      out.push(r.label + ' \u2014 ' + usd(r.regularAmt != null ? r.regularAmt : r.amt));
      if (withIncludes && Array.isArray(r.details)) r.details.forEach((t) => out.push('       \u2014 ' + t));
      if (!withSubLines || r.memoCompact) return;
      (r.regularSubLines || r.subLines || []).forEach((s) => {
        /* memoLabel: a shorter name where the full one would push the
           itemised memo past Stripe's 500 characters (the stain line). */
        out.push('   + ' + (s.memoLabel || s.label) + ' \u2014 ' + usd(s.amt));
        if (!withIncludes) return;
        (s.includes || []).forEach((item) => out.push('       \u2014 ' + item));
      });
    });
    (bd.freeRows || []).forEach((f) => out.push(f.label + ' \u2014 ' + usd(f.regularAmt)));
    (bd.charges || []).forEach((c) => out.push(c.label + ' \u2014 ' + usd(c.amt)));
    /* The discounts, last — dropped before the sub-lines when space is
       short, because they are also lines on the invoice itself. */
    if (withDiscounts && (bd.discounts || []).length) {
      out.push('Discounts:');
      bd.discounts.forEach((d) => out.push('   ' + d.label + ' \u2212' + usd(d.amt)));
    }
    return out.join('\n').trim();
  }

  for (const [inc, sub, disc] of [[true, true, true], [false, true, true], [false, true, false], [false, false, true], [false, false, false]]) {
    const text = render(inc, sub, disc);
    if (text.length <= LIMITS.memo) return text;
  }
  return clip(render(false, false, false), LIMITS.memo);
}

/* Comped items, what they saved, and how the two payments work. The comped
   block is the reason this is not just a discount line: "Shutters — Included"
   is something you gave them, where "Discount -$60" reads as the price having
   been soft in the first place. */
export function buildFooter(bd, comped, kind, opts = {}) {
  const parts = [];
  /* Items included free used to be named here; they are now discount lines
     on the invoice itself (each "— included free"), so naming them again
     would list the same gift twice. */
  if (bd.savings > 0.005) parts.push('You save ' + usd(bd.savings) + ' on this build.');
  parts.push(kind === 'deposit'
    ? 'This invoice collects the deposit' + (opts.credited ? ', less payments already received (credited above)' : '') +
      '. The balance is invoiced on completion.'
    : 'This invoice settles the balance. Payments already received are credited above.');
  parts.push('All amounts include Utah sales tax.');
  return clip(parts.join(' '), LIMITS.footer);
}

/* Four fields, across the top of the invoice, answering the questions a
   customer asks before reading any further: what is this for, which shed,
   and how much is the whole job. */
export function buildCustomFields(bd, kind, opts = {}) {
  const fields = [
    ['Order', opts.submissionId ? '#' + opts.submissionId : null],
    ['Build', opts.summary || null],
    ['Payment', kind === 'deposit' ? 'Deposit' : 'Balance on completion'],
    ['Job total', usd(bd.total)]
  ];
  return fields
    .filter(([, v]) => v)
    .map(([name, value]) => ({ name: clip(name, LIMITS.fieldName), value: clip(value, LIMITS.fieldValue) }))
    .slice(0, 4);
}

/* A SHORT, STABLE FINGERPRINT OF WHAT IS ABOUT TO BE SENT.
 *
 * Stripe remembers an idempotency key for 24 hours and refuses to reuse one
 * with different parameters. The key used to be built from the shed, the kind
 * and how many invoices had been raised — nothing about the CONTENT. So an
 * attempt that failed, followed by anything that changed the request, came
 * back "Keys for idempotent requests can only be used with the same
 * parameters they were first used with" and stayed stuck for a day. Which is
 * exactly what happened after the memo was shortened to fit Stripe's limit.
 *
 * Folding the content in makes the key identify THIS request: a double-tapped
 * button still sends one invoice, because nothing about it changed, while a
 * corrected one gets a fresh key immediately.
 *
 * Not a security hash — it is a cache key, and a collision would only
 * deduplicate two invoices that were identical anyway. */
export function fingerprint(parts) {
  const s = JSON.stringify(parts === undefined ? null : parts);
  let a = 0x811c9dc5, b = 0x01000193;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 16777619) >>> 0;
    b = Math.imul(b + c, 2246822519) >>> 0;
    b = ((b << 13) | (b >>> 19)) >>> 0;
  }
  return (a.toString(36) + b.toString(36)).slice(0, 12);
}

export function buildInvoice(breakdown, kind, payments, opts = {}) {
  if (!KINDS.includes(kind)) throw new Error(`unknown invoice kind: ${kind}`);
  if (!breakdown || !Array.isArray(breakdown.rows) || !breakdown.rows.length) {
    throw new Error('this submission has no priced phases to invoice');
  }
  const paid = payments || [];
  const adjustments = opts.adjustments || [];
  const out = kind === 'deposit'
    ? depositInvoice(breakdown, adjustments, paid)
    : balanceInvoice(breakdown, adjustments, paid);

  if (out.totalCents <= 0) {
    const e = new Error(kind === 'balance'
      ? 'Paid in full — payments already cover this job, so there is nothing to bill'
      : (paid.length
        ? 'The deposit is already covered by payments received — bill the balance instead'
        : 'the deposit for this job works out to nothing'));
    e.code = kind === 'balance' ? 'paid_in_full' : (paid.length ? 'deposit_covered' : 'nothing_to_bill');
    throw e;
  }
  return {
    kind,
    lines: out.lines.map((l) => ({ ...l, label: clip(l.label, LIMITS.label) })),
    totalCents: out.totalCents,
    jobTotalCents: toCents(breakdown.total),
    paidCents: paidCentsOf(paid),
    earnedDiscountCents: paid.reduce((t, p) => t + discountCentsOf(p), 0),
    memo: buildMemo(breakdown, opts),
    footer: buildFooter(breakdown, opts.comped, kind, { credited: paid.length > 0 }),
    customFields: buildCustomFields(breakdown, kind, opts)
  };
}

/* ---------------------------------------------------------------------------
 * BILLING BY PHASE.
 *
 * The quote already splits every job into phases (quoteLines rows: Phase 1 —
 * Concrete Pad, Phase 2 — Shed, Phase 3 — Interior, with site clearance first
 * when there is any) and prints a deposit per phase (DEPOSIT_RATE, currently 50%;
 * already-billed phases keep the split they were billed at). Billing by phase uses
 * exactly those figures — nothing here invents a percentage:
 *
 *   each phase = its DEPOSIT   (collected before the phase starts)
 *              + its REMAINDER (the rest, due once the phase is done)
 *
 * and the schedule is: Phase 1 deposit; then Phase 2 deposit + what is left of
 * Phase 1; then Phase 3 deposit + what is left of Phase 2; then what is left of
 * the last phase on completion. The CRM suggests that and lets a person tick
 * any other combination.
 * ------------------------------------------------------------------------- */

export const PHASE_PARTS = ['deposit', 'remainder'];

/* "Phase 2 — Shed (A-Frame)" -> "Shed (A-Frame)". */
function phaseName(row) {
  return String(row.label || '').replace(/^Phase\s+\d+\s+—\s+/, '');
}

/* Every phase in integer cents. Deposit and remainder are reconciled so the
   phases add up to the job total to the penny; any rounding cent lands on the
   LAST phase's remainder, the final amount billed. */
export function phaseParts(bd) {
  if (!bd || !Array.isArray(bd.rows)) return [];
  const out = bd.rows.map((r, i) => {
    const totalCents = toCents(r.total);
    const depositCents = toCents(r.deposit);
    /* What the phase's discounts took off each part (tax included), so a
       phase bill can show the part at its regular price and the discount at
       the end. Display only: totalCents/depositCents are what is billed. */
    const discTotal = r.regularTotal != null ? Math.max(0, toCents(r.regularTotal) - totalCents) : 0;
    const discDeposit = r.regularDeposit != null ? Math.min(discTotal, Math.max(0, toCents(r.regularDeposit) - depositCents)) : 0;
    return { phase: r.phase || i + 1, kind: r.kind || null, name: phaseName(r), promo: promoNote(r, true), totalCents, depositCents,
             remainderCents: totalCents - depositCents,
             depositRate: r.depositRate != null ? r.depositRate : (totalCents ? depositCents / totalCents : DEPOSIT_RATE),
             discount: { depositCents: discDeposit, remainderCents: discTotal - discDeposit, names: (r.discountNames || []).slice() } };
  });
  const drift = toCents(bd.total) - out.reduce((t, p) => t + p.totalCents, 0);
  if (drift && out.length) {
    const last = out[out.length - 1];
    last.totalCents += drift; last.remainderCents += drift;
  }
  return out;
}

/* What a payment says it was for. Stored as JSON in payments.phase_alloc:
     {"phase": 2}                                        typed by a person
     {"parts": [{"phase":1,"part":"remainder","cents":225225}, ...]}
                                                         written when a phase
                                                         invoice is paid
   Anything else (including null — every payment before this existed) is
   untagged. */
export function parseAlloc(v) {
  if (!v) return null;
  let o = v;
  if (typeof v === 'string') { try { o = JSON.parse(v); } catch (e) { return null; } }
  if (!o || typeof o !== 'object') return null;
  if (Array.isArray(o.parts)) {
    const parts = o.parts.filter((p) => p && Number(p.phase) > 0 && PHASE_PARTS.includes(p.part))
      .map((p) => ({ phase: Number(p.phase), part: p.part, cents: Math.max(0, Math.round(Number(p.cents) || 0)) }));
    return parts.length ? { parts } : null;
  }
  if (Number(o.phase) > 0) return { phase: Number(o.phase) };
  return null;
}

/* Covers ride on the first stored line of a phase invoice (lines is JSON). */
export function coversOfLines(lines) {
  let arr = lines;
  if (typeof lines === 'string') { try { arr = JSON.parse(lines); } catch (e) { arr = []; } }
  const holder = (Array.isArray(arr) ? arr : []).find((l) => l && Array.isArray(l.covers));
  return holder ? holder.covers : [];
}
function invoiceLabelText(inv) {
  let arr = inv && inv.lines;
  if (typeof arr === 'string') { try { arr = JSON.parse(arr); } catch (e) { arr = []; } }
  const labels = (Array.isArray(arr) ? arr : []).map((l) => (l && (l.label || l.description)) || '');
  if (inv && inv.description) labels.push(String(inv.description));
  return labels.join('\n');
}
function rateFromInvoiceText(text) {
  const s = String(text || '');
  /* depositAsQuote prints "Phase 1 Deposit (50%)" (capital D). Matching must
     be case-insensitive or a paid 50% whole-job deposit is mis-read as 30%
     and the remainder suggestion jumps to Phase 2. */
  if (/\b50%\s*deposit\b|\bdeposit\s*\(\s*50%\s*\)|\b50%\s*of each phase\b|\b50%\s*of the phase\b/i.test(s)) return DEPOSIT_RATE;
  if (/\b30%\s*deposit\b|\bdeposit\s*\(\s*30%\s*\)|\b70%\s*of each phase\b|\b70%\s*of the phase\b/i.test(s)) return LEGACY_DEPOSIT_RATE;
  return null;
}

/* Which deposit rate each phase of a build should use.
 *
 * New / never-billed phases use DEPOSIT_RATE (50%). A phase that already has
 * a non-void invoice, or a payment tagged to it, keeps the rate it was
 * billed at — stamped on the cover as deposit_rate, or read from the line
 * wording, or LEGACY_DEPOSIT_RATE (30%) for invoices issued before the
 * stamp existed. A whole-job deposit or balance invoice locks every phase
 * of that build, because that bill collected the printed deposit share of
 * each phase together.
 *
 * Returns a map of phase number → rate for the grandfathered phases only.
 * Unlisted phases stay on the default. */
export function inferPhaseDepositRates(bd, { invoices = [], payments = [], submissionId } = {}) {
  const rates = {};
  const phases = (bd && bd.rows) || [];
  const sid = Number(submissionId);
  const lock = (phase, rate) => {
    const n = Number(phase);
    if (!n || rate == null || !isFinite(Number(rate))) return;
    if (rates[n] == null) rates[n] = Number(rate);
  };
  const lockAll = (rate) => { phases.forEach((r) => lock(r.phase, rate)); };

  (invoices || []).forEach((inv) => {
    if (!inv || ['void', 'draft_failed', 'uncollectible'].includes(inv.status)) return;
    const textRate = rateFromInvoiceText(invoiceLabelText(inv));
    if ((inv.kind === 'deposit' || inv.kind === 'balance') && Number(inv.submission_id) === sid) {
      lockAll(textRate != null ? textRate : LEGACY_DEPOSIT_RATE);
      return;
    }
    if (inv.kind !== 'phase') return;
    coversOfLines(inv.lines).forEach((c) => {
      if (c.custom) return;
      const sub = c.sub != null ? Number(c.sub) : Number(inv.submission_id);
      if (sub !== sid) return;
      const stamped = c.deposit_rate != null ? Number(c.deposit_rate) : (c.rate != null ? Number(c.rate) : null);
      lock(c.phase, stamped != null && isFinite(stamped) ? stamped : (textRate != null ? textRate : LEGACY_DEPOSIT_RATE));
    });
  });

  const totalOf = (phase) => {
    const row = phases.find((r) => Number(r.phase) === Number(phase));
    return row ? Number(row.total) || 0 : 0;
  };
  const looksLikeLegacy = (cents, phase, part) => {
    const totalC = toCents(totalOf(phase));
    if (!(totalC > 0) || cents == null) return false;
    const dep30 = toCents(totalOf(phase) * LEGACY_DEPOSIT_RATE);
    const dep50 = toCents(totalOf(phase) * DEPOSIT_RATE);
    const want30 = part === 'remainder' ? (totalC - dep30) : dep30;
    const want50 = part === 'remainder' ? (totalC - dep50) : dep50;
    return Math.abs(cents - want30) <= Math.abs(cents - want50) && Math.abs(cents - want30) <= 2;
  };
  (payments || []).forEach((p) => {
    const a = parseAlloc(p.phase_alloc);
    if (!a) return;
    /* A tag or allocation alone does not mean 30%. After the 50/50 change, new
       payments are tagged too. Only lock a phase when the stored cents look
       like the old 30/70 split (Stephanie's Invoice2go concrete deposit, etc.). */
    if (Array.isArray(a.parts)) {
      a.parts.forEach((part) => {
        if (looksLikeLegacy(part.cents, part.phase, part.part)) lock(part.phase, LEGACY_DEPOSIT_RATE);
      });
    } else if (a.phase && looksLikeLegacy(toCents(p.amount), a.phase, 'deposit')) {
      lock(a.phase, LEGACY_DEPOSIT_RATE);
    }
  });
  return rates;
}

/* quoteLines, with any already-billed phases kept on their original split. */
export function quoteLinesForBuild(redline, adjustments, ctx) {
  const bd = quoteLines(redline, adjustments);
  if (!bd) return null;
  const rates = inferPhaseDepositRates(bd, ctx || {});
  if (!Object.keys(rates).length) return bd;
  return quoteLines(redline, adjustments, { phaseDepositRates: rates });
}

/* WHICH PART OF WHICH PHASE EACH PAYMENT PAID.
 *
 *  1. Payments from a phase invoice go to the parts that invoice billed.
 *  2. Payments a person tagged with a phase go to that phase: deposit first,
 *     then its remainder.
 *  3. Everything else — untagged payments and anything left over from 1 or 2 —
 *     fills DEPOSITS first, in phase order, then remainders in phase order.
 *     That is what an untagged payment has always meant here: before phases,
 *     "the deposit" was all the phase deposits together, so a paid old-style
 *     deposit invoice lands on exactly the deposits it covered.
 *
 * Nothing is ever allocated past what a part costs; money beyond the whole job
 * is reported as overpaid, never as a negative balance. */
export function allocatePhases(phases, payments) {
  const key = (ph, part) => ph + ':' + part;
  const cost = {}, paid = {};
  phases.forEach((p) => {
    cost[key(p.phase, 'deposit')] = p.depositCents;
    cost[key(p.phase, 'remainder')] = p.remainderCents;
    paid[key(p.phase, 'deposit')] = 0;
    paid[key(p.phase, 'remainder')] = 0;
  });
  const room = (k) => (cost[k] == null ? 0 : Math.max(0, cost[k] - paid[k]));
  const byPayment = (payments || []).map((p) => ({ payment: p, parts: [] }));
  function put(entry, phase, part, cents) {
    const k = key(phase, part);
    const take = Math.min(cents, room(k));
    if (take <= 0) return cents;
    paid[k] += take;
    const same = entry.parts.find((x) => x.phase === phase && x.part === part);
    if (same) same.cents += take; else entry.parts.push({ phase, part, cents: take });
    return cents - take;
  }
  /* A payment fills phases by what it takes off the job: money plus any cash
     discount it earned (a $3,000 check on a 3% regular-price job covers
     $3,090 of the $3,090 deposit). */
  const leftover = byPayment.map((e) => creditCentsOf(e.payment));

  byPayment.forEach((e, i) => {                              // 1. from a phase invoice
    const a = parseAlloc(e.payment.phase_alloc);
    if (!a || !a.parts) return;
    a.parts.forEach((x) => {
      const want = Math.min(x.cents, leftover[i]);
      leftover[i] -= want - put(e, x.phase, x.part, want);
    });
  });
  byPayment.forEach((e, i) => {                              // 2. tagged by a person
    const a = parseAlloc(e.payment.phase_alloc);
    if (!a || !a.phase) return;
    leftover[i] = put(e, a.phase, 'deposit', leftover[i]);
    leftover[i] = put(e, a.phase, 'remainder', leftover[i]);
  });
  const order = phases.map((p) => [p.phase, 'deposit']).concat(phases.map((p) => [p.phase, 'remainder']));
  byPayment.forEach((e, i) => {                              // 3. everything else
    order.forEach(([ph, part]) => { if (leftover[i] > 0) leftover[i] = put(e, ph, part, leftover[i]); });
  });
  return { paid, byPayment, overpaidCents: leftover.reduce((t, c) => t + c, 0) };
}

/* Where each phase stands, and what the CRM should suggest billing next.
 * openParts: parts already on a sent, unpaid phase invoice — not suggested
 * again, so a second invoice cannot ask for the same money. */
export function phaseStatus(bd, payments, openParts) {
  const phases = phaseParts(bd);
  const { paid, byPayment, overpaidCents } = allocatePhases(phases, payments);
  const open = {};
  (openParts || []).forEach((o) => { open[o.phase + ':' + o.part] = o.invoice_id || true; });
  const rows = phases.map((p) => {
    const part = (name, cents) => {
      const k = p.phase + ':' + name;
      return { amountCents: cents, paidCents: paid[k] || 0,
               remainingCents: Math.max(0, cents - (paid[k] || 0)), openInvoice: open[k] || null };
    };
    return { phase: p.phase, kind: p.kind, name: p.name, promo: p.promo || '', totalCents: p.totalCents,
             depositRate: p.depositRate, deposit: part('deposit', p.depositCents), remainder: part('remainder', p.remainderCents),
             discount: p.discount || null };
  });

  /* The suggestion: the first phase whose deposit is still owed, plus every
     earlier phase's unpaid remainder (those phases have started, so the work
     is done or under way). If every deposit is in, the earliest unpaid
     remainder — on the last phase that is the bill on completion. */
  const free = (x) => x.remainingCents > 0 && !x.openInvoice;
  const suggested = [];
  const next = rows.find((r) => free(r.deposit));
  if (next) {
    suggested.push({ phase: next.phase, part: 'deposit' });
    /* Only phases whose deposit is in — a phase that never started has no
       "rest" to collect yet. */
    rows.filter((r) => r.phase < next.phase && free(r.remainder) && r.deposit.remainingCents === 0)
      .forEach((r) => suggested.push({ phase: r.phase, part: 'remainder' }));
  } else {
    const rem = rows.find((r) => free(r.remainder));
    if (rem) suggested.push({ phase: rem.phase, part: 'remainder' });
  }
  return { phases: rows, byPayment, overpaidCents, suggested };
}

const SHORT_DATE = (v) => {
  const d = new Date(v);
  if (isNaN(d.getTime())) return '';
  return (d.getUTCMonth() + 1) + '/' + d.getUTCDate() + '/' + d.getUTCFullYear();
};
const METHOD_TITLE = { cash: 'Cash', check: 'Check', cashiers_check: "Cashier's check", venmo: 'Venmo',
  zelle: 'Zelle', invoice2go: 'Invoice2go', card: 'Card', stripe: 'Stripe', other: 'Other' };

/* ---------------------------------------------------------------------------
 * BILLING SEVERAL BUILDS TOGETHER.
 *
 * A customer buying two sheds gets one invoice per step, not two. Phases are
 * matched by KIND (quoteLines tags each row clearance / foundation / shed /
 * interior), not by number: one build may have a site-clearance phase in front
 * and its numbers shifted by one. The combined phases are numbered in build
 * order over the kinds any of the builds has; a build without a kind (no
 * interior, say) is simply absent from that phase.
 *
 * Nothing is pooled underneath. Each build keeps its own phases, payments and
 * allocation, so per-build balances stay exact; the combined view is only a
 * grouping of them, and a combined invoice records which build and part every
 * cent covers.
 * ------------------------------------------------------------------------- */
export const PHASE_KIND_ORDER = ['clearance', 'foundation', 'shed', 'interior'];
const KIND_PLURAL = { clearance: 'Site Clearance', foundation: 'Concrete Pads', shed: 'Sheds', interior: 'Interiors' };

/* "Shed (Gable / A-Frame)" -> "Shed": with several builds on one invoice the
   build is named on the line, so the style in brackets is just noise. */
function bareName(name) { return String(name || '').replace(/\s*\([^)]*\)/g, '').trim(); }

/* builds: [{ sub, name, bd, payments, openParts }] (name: "10x20 Gable / A-Frame").
   Returns the groups (combined phases), each with one item per build that has
   that kind of phase, and what to bill next. */
export function togetherStatus(builds) {
  const per = (builds || []).map((b) => ({ b, st: phaseStatus(b.bd, b.payments, b.openParts) }));
  const single = per.length === 1;
  const keyOf = (p) => p.kind || ('row' + p.phase);
  const keys = [];
  per.forEach(({ st }) => st.phases.forEach((p) => { if (keys.indexOf(keyOf(p)) === -1) keys.push(keyOf(p)); }));
  const rank = (k) => { const i = PHASE_KIND_ORDER.indexOf(k); return i > -1 ? i : 100 + keys.indexOf(k); };
  if (!single) keys.sort((a, b) => rank(a) - rank(b));

  const groups = keys.map((k, gi) => {
    const items = [];
    per.forEach(({ b, st }) => {
      const p = st.phases.find((x) => keyOf(x) === k);
      if (p) items.push({ sub: b.sub, build: b.name || null, phase: p.phase, kind: p.kind, name: p.name, promo: p.promo || '',
                          totalCents: p.totalCents, depositRate: p.depositRate, deposit: p.deposit, remainder: p.remainder, discount: p.discount || null });
    });
    /* One build: its own numbers, exactly as its quote prints them. */
    const num = single ? items[0].phase : gi + 1;
    const names = items.map((i) => bareName(i.name));
    const same = names.every((n) => n === names[0]);
    const name = single ? items[0].name
      : items.length === 1 ? bareName(items[0].name)
      : same && KIND_PLURAL[items[0].kind] ? KIND_PLURAL[items[0].kind]
      : same ? names[0] : (KIND_PLURAL[items[0].kind] || names.join(' / '));
    return { phase: num, kind: items[0].kind, name, items };
  });

  /* Next bill: the first combined phase with a deposit still owed on ANY build
     (only those builds), plus the rest of every earlier phase whose deposits
     are all in. Once every deposit is in, the earliest rest still owed. Parts
     already on a sent invoice are never suggested again. */
  const free = (x) => x.remainingCents > 0 && !x.openInvoice;
  const suggested = [];
  const next = groups.find((g) => g.items.some((i) => free(i.deposit)));
  if (next) {
    suggested.push({ phase: next.phase, part: 'deposit' });
    groups.filter((g) => g.phase < next.phase && g.items.some((i) => free(i.remainder)) &&
                         g.items.every((i) => i.deposit.remainingCents === 0))
      .forEach((g) => suggested.push({ phase: g.phase, part: 'remainder' }));
  } else {
    const rem = groups.find((g) => g.items.some((i) => free(i.remainder)));
    if (rem) suggested.push({ phase: rem.phase, part: 'remainder' });
  }
  return {
    groups, suggested,
    byBuild: per.map(({ b, st }) => ({ sub: b.sub, name: b.name || null, byPayment: st.byPayment,
                                       overpaidCents: st.overpaidCents, phases: st.phases })),
  };
}

/* Which builds/parts a ticked selection actually bills. selected: [{phase,
   part, sub?}] — phase is the COMBINED number; sub narrows it to one build.
   Parts already paid or already on a sent invoice are skipped when another
   build in the same phase still owes; when nothing in it is billable, say why. */
function resolveSelection(ts, selected) {
  const want = [];
  (selected || []).forEach((s) => {
    if (!s || !PHASE_PARTS.includes(s.part)) return;
    const g = ts.groups.find((x) => x.phase === Number(s.phase));
    if (!g) throw Object.assign(new Error('there is no phase ' + s.phase + ' to bill'), { code: 'bad_phase' });
    const sub = s.sub != null && s.sub !== '' ? Number(s.sub) : null;
    /* Optional partial amount (cents): bill only part of what is left on
       that part — a progress payment. Omitted = the whole part, as before. */
    let cents = null;
    if (s.cents != null && s.cents !== '') {
      cents = Number(s.cents);
      if (!Number.isInteger(cents) || cents <= 0) {
        throw Object.assign(new Error('partial amount on Phase ' + s.phase + ' ' + s.part + ' must be a whole number of cents above 0'), { code: 'bad_cents' });
      }
    }
    want.push({ g, part: s.part, sub, cents });
  });
  if (!want.length) throw Object.assign(new Error('pick at least one phase to bill'), { code: 'nothing_selected' });

  const picks = [];                          // { g, item, part }
  const seen = {};
  want.forEach(({ g, part, sub, cents }) => {
    const items = g.items.filter((i) => sub == null || Number(i.sub) === sub);
    if (!items.length) throw Object.assign(new Error('that build has no phase ' + g.phase), { code: 'bad_phase' });
    if (cents != null) {
      if (items.length !== 1) throw Object.assign(new Error('a partial amount needs the build (sub) it is for'), { code: 'bad_cents' });
      const it = items[0];
      const what = 'Phase ' + g.phase + ' ' + part;
      if (it[part].openInvoice) throw Object.assign(new Error(what + ' is already on a sent invoice — void it first'), { code: 'already_billed' });
      if (cents > it[part].remainingCents) {
        throw Object.assign(new Error('partial amount ' + cents + ' is more than the ' + it[part].remainingCents + ' left on ' + what), { code: 'bad_cents' });
      }
      const k = it.sub + ':' + it.phase + ':' + part;
      if (seen[k]) throw Object.assign(new Error(what + ' picked twice'), { code: 'bad_cents' });
      seen[k] = 1;
      picks.push({ g, item: it, part, cents });
      return;
    }
    const billable = items.filter((i) => i[part].remainingCents > 0 && !i[part].openInvoice);
    /* Both halves of a phase ticked and one is already paid: bill the other. */
    const sibling = want.some((w) => w.g === g && w.part !== part &&
      g.items.some((i) => (w.sub == null || Number(i.sub) === w.sub) && i[w.part].remainingCents > 0 && !i[w.part].openInvoice));
    if (!billable.length && sibling) return;
    if (!billable.length) {
      const what = 'Phase ' + g.phase + ' ' + (part === 'deposit' ? 'deposit' : 'remainder');
      if (items.some((i) => i[part].openInvoice)) {
        throw Object.assign(new Error(what + ' is already on a sent invoice — void it first'), { code: 'already_billed' });
      }
      throw Object.assign(new Error(what + ' is already paid'), { code: 'already_paid' });
    }
    billable.forEach((item) => {
      const k = item.sub + ':' + item.phase + ':' + part;
      if (seen[k]) return;
      seen[k] = 1;
      picks.push({ g, item, part });
    });
  });
  return picks;
}

/* ONE STRIPE INVOICE FOR THE PARTS SOMEONE TICKED — one build or several.
 *
 * Written for the customer, who has to understand it without a call. Every
 * line is what is LEFT to pay on that part, with anything already paid toward
 * it taken off inside the number, not shown as a separate minus line:
 *
 *   Phase 2: Shed (Gable / A-Frame) deposit (50%)                 $5,511.90
 *   Remainder of Phase 1: Concrete Pad (4" slab), due after
 *     completion                                                  $2,252.25
 *
 * and the memo says what was applied ("Your $965.25 deposit (Invoice2go,
 * 9/1/2026) has been applied."). Several builds: one line per build per part,
 * the build named at the end ("Phase 2: Shed deposit (50%) — 10x20 Gable /
 * A-Frame"), so each number can be found on that build's own quote.
 *
 * Every payment on a build folds into one of its parts (allocatePhases never
 * books past a part's cost), so no separate credit line is needed; money that
 * cannot fold (not assigned to a build, or more than a build costs) is not
 * credited here and the CRM warns about it instead.
 *
 * All amounts are tax-inclusive, exactly as the quote's per-phase figures are;
 * Stripe must not add tax (same rule as the deposit/balance invoices).
 *
 * `covers` says which build and part each billed cent pays for — stored with
 * the invoice so that when Stripe says it is paid, each build gets a payment
 * booked against exactly those parts and nothing is billed twice. */
export function buildTogetherInvoice(builds, selected, opts = {}) {
  if (!builds || !builds.length || builds.some((b) => !b.bd || !Array.isArray(b.bd.rows) || !b.bd.rows.length)) {
    throw new Error('this submission has no priced phases to invoice');
  }
  const ts = togetherStatus(builds);
  const many = builds.length > 1;
  const picks = resolveSelection(ts, selected);

  /* Deposits first — the phase about to start — then the rest of the phases
     already under way. Within that, phase order, then build order. */
  const both = {};
  picks.forEach((p) => { both[p.item.sub + ':' + p.item.phase] = (both[p.item.sub + ':' + p.item.phase] || 0) + 1; });
  const isBoth = (p) => both[p.item.sub + ':' + p.item.phase] === 2 &&
    !picks.some((q) => q.cents != null && q.item.sub === p.item.sub && q.item.phase === p.item.phase);
  const order = (p) => (p.part === 'deposit' && !isBoth(p) ? 0 : 1) * 1000 + p.g.phase;
  const sorted = picks.slice().sort((a, b) => order(a) - order(b) ||
    builds.findIndex((x) => x.sub === a.item.sub) - builds.findIndex((x) => x.sub === b.item.sub));

  const lines = [], covers = [], discLines = [];
  const done = {};
  /* The part's discount, shown at the END of the bill (Nando, 9 Oct 2026):
     the part's line carries its regular price and a matching discount line
     comes off at the bottom, so the bill still asks for exactly the same
     cents. Only on a part that still has something to bill. */
  const discOf = (it, part) => (it.discount && it[part].remainingCents > 0 ? (it.discount[part + 'Cents'] || 0) : 0);
  const addDisc = (it, what, tag, cents) => {
    if (!(cents > 0)) return;
    const names = (it.discount && it.discount.names || []).filter(Boolean);
    discLines.push({ label: 'Discount' + (names.length > 1 ? 's' : '') + ' on ' + what +
      (names.length ? ' (' + names.join(', ') + ')' : '') + tag, amountCents: -cents, discount: true });
  };
  sorted.forEach((p) => {
    const it = p.item;
    const k = it.sub + ':' + it.phase;
    const tag = many && it.build ? ' — ' + it.build : '';
    const nm = many ? bareName(it.name) : it.name;
    /* One build: the promo is named on its phase. Several: the lines already
       carry the build, and Stripe's label budget is better spent on that. */
    /* The promo is no longer written into the phase name: it is a discount
       line at the end of the bill. */
    const head = 'Phase ' + p.g.phase + ': ' + nm;
    const less = (paidC) => (paidC > 0 ? ', less ' + usd(fromCents(paidC)) + ' already paid' : '');
    const partRate = (part) => {
      if (it.depositRate != null) return part === 'deposit' ? it.depositRate : (1 - it.depositRate);
      if (!(it.totalCents > 0)) return part === 'deposit' ? DEPOSIT_RATE : (1 - DEPOSIT_RATE);
      const amt = part === 'deposit' ? it.deposit.amountCents : it.remainder.amountCents;
      return amt / it.totalCents;
    };
    const cover = (part, cents) => covers.push(Object.assign(it.sub != null ? { sub: it.sub } : {},
                                                 { phase: it.phase, part, cents, deposit_rate: it.depositRate != null ? it.depositRate : (it.totalCents ? it.deposit.amountCents / it.totalCents : DEPOSIT_RATE) }));
    if (p.cents != null) {
      /* Partial: a progress payment toward the part. No discount line — the
         amount typed is exactly what is asked for. */
      const left = p.part === 'deposit' ? it.deposit.remainingCents : it.remainder.remainingCents;
      lines.push({ label: 'Progress payment toward ' + (p.part === 'deposit' ? head + ' deposit' : 'remainder of ' + head) + tag +
                   ' (' + usd(fromCents(p.cents)) + ' of ' + usd(fromCents(left)) + ' left)', amountCents: p.cents });
      cover(p.part, p.cents);
      return;
    }
    if (isBoth(p)) {
      if (done[k]) return;
      done[k] = 1;
      const cents = it.deposit.remainingCents + it.remainder.remainingCents;
      const dc = discOf(it, 'deposit') + discOf(it, 'remainder');
      lines.push({ label: head + ', full amount (deposit + remainder)' + tag +
                   less(it.deposit.paidCents + it.remainder.paidCents), amountCents: cents + dc });
      addDisc(it, 'all of Phase ' + p.g.phase, tag, dc);
      cover('deposit', it.deposit.remainingCents);
      cover('remainder', it.remainder.remainingCents);
      return;
    }
    if (p.part === 'deposit') {
      const dc = discOf(it, 'deposit');
      lines.push({ label: head + ' deposit (' + pct(partRate('deposit')) + '%)' + tag + less(it.deposit.paidCents), amountCents: it.deposit.remainingCents + dc });
      addDisc(it, 'Phase ' + p.g.phase + ' deposit', tag, dc);
      cover('deposit', it.deposit.remainingCents);
      return;
    }
    /* The rest of a phase whose deposit is in reads simply as what is left.
       If the deposit is still owed and not on this bill, say this is the 70%. */
    const restShare = it.deposit.remainingCents > 0 ? ' — ' + pct(partRate('remainder')) + '% of the phase' : '';
    const dcr = discOf(it, 'remainder');
    lines.push({ label: 'Remainder of ' + head + ', due after completion' + restShare + tag + less(it.remainder.paidCents),
                 amountCents: it.remainder.remainingCents + dcr });
    addDisc(it, 'the rest of Phase ' + p.g.phase, tag, dcr);
    cover('remainder', it.remainder.remainingCents);
  });
  discLines.forEach((l) => lines.push(l));
  /* A part on its own line twice would bill it twice; covers say it once. */
  const coverCents = covers.filter((c) => c.cents > 0);

  const totalCents = coverCents.reduce((t, c) => t + c.cents, 0);
  const sum = lines.reduce((t, l) => t + l.amountCents, 0);
  if (sum !== totalCents) throw new Error('phase invoice lines (' + sum + ') do not add up to ' + totalCents);
  if (totalCents <= 0) throw Object.assign(new Error('nothing left to bill on those phases'), { code: 'already_paid' });

  const what = describeTogether(ts, sorted, many);
  const allPayments = builds.reduce((a, b) => a.concat(b.payments || []), []);
  const jobTotalCents = builds.reduce((t, b) => t + toCents(b.bd.total), 0);
  const subs = builds.map((b) => b.sub).filter((x) => x != null);
  return {
    kind: 'phase',
    lines: lines.map((l) => ({ ...l, label: clip(l.label, LIMITS.label) })),
    totalCents,
    jobTotalCents,
    paidCents: allPayments.reduce((t, p) => t + Math.abs(toCents(p.amount)), 0),
    earnedDiscountCents: allPayments.reduce((t, p) => t + discountCentsOf(p), 0),
    covers: coverCents,
    builds: many ? subs : undefined,
    description: what,
    memo: togetherMemo(ts, sorted, what, builds, opts),
    /* Items included free are discount lines on the bill now (each "—
       included free"), so the footer no longer names them a second time. */
    footer: clip('All amounts include Utah sales tax (7.25%). Payments already received have been applied.' +
      (discLines.length ? ' Phase amounts are shown at regular prices; discounts are listed at the end.' : ''),
      LIMITS.footer),
    customFields: [
      [many ? 'Orders' : 'Order', many ? subs.map((x) => '#' + x).join(' + ') : (opts.submissionId ? '#' + opts.submissionId : null)],
      [many ? 'Builds' : 'Build', many ? builds.map((b) => b.summary || b.name).filter(Boolean).join(' + ') : (opts.summary || null)],
      ['This invoice', what],
      [many ? 'Total, all builds' : 'Job total', usd(fromCents(jobTotalCents))]
    ].filter(([, v]) => v).map(([name, value]) => ({ name: clip(name, LIMITS.fieldName), value: clip(value, LIMITS.fieldValue) }))
  };
}

/* One build — the original entry point, unchanged in what it accepts. */
export function buildPhaseInvoice(bd, payments, selected, opts = {}) {
  if (!bd || !Array.isArray(bd.rows) || !bd.rows.length) throw new Error('this submission has no priced phases to invoice');
  return buildTogetherInvoice([{ sub: opts.submissionId != null ? opts.submissionId : undefined, bd, payments,
                                 openParts: opts.openParts, summary: opts.summary }], selected, opts);
}

/* The size alone ("10x20") — enough to tell two sheds apart in a sentence. */
function shortBuild(name) {
  const m = /^\s*(\d+(?:\.\d+)?x\d+(?:\.\d+)?)/i.exec(String(name || ''));
  return m ? m[1] : String(name || '');
}

/* "Phase 2 deposit + rest of Phase 1"; with several builds, a part billed for
   only some of them names which ("Phase 1 deposit (8x16)"). */
function describeTogether(ts, picks, many) {
  const bits = [];
  const did = {};
  const label = (g, kind, items) => {
    const all = items.length === g.items.length;
    return kind + (many && !all ? ' (' + items.map((i) => shortBuild(i.build)).join(', ') + ')' : '');
  };
  const byGP = (gp, part) => picks.filter((p) => p.g.phase === gp && p.part === part).map((p) => p.item);
  const groupsIn = (part) => ts.groups.filter((g) => picks.some((p) => p.g === g && p.part === part));
  groupsIn('deposit').forEach((g) => {
    const d = byGP(g.phase, 'deposit'), r = byGP(g.phase, 'remainder');
    const whole = d.filter((i) => r.indexOf(i) > -1);
    if (whole.length) { bits.push(label(g, 'all of Phase ' + g.phase, whole)); did[g.phase] = whole; }
    const depOnly = d.filter((i) => whole.indexOf(i) === -1);
    if (depOnly.length) bits.push(label(g, (picks.some((p) => p.g === g && p.part === 'deposit' && p.cents != null) ? 'progress payment toward ' : '') + 'Phase ' + g.phase + ' deposit' + (many && depOnly.length > 1 ? 's' : ''), depOnly));
  });
  groupsIn('remainder').forEach((g) => {
    const r = byGP(g.phase, 'remainder').filter((i) => (did[g.phase] || []).indexOf(i) === -1);
    if (r.length) {
      const part = picks.some((p) => p.g === g && p.part === 'remainder' && p.cents != null);
      bits.push(label(g, (part ? 'progress payment toward the rest of Phase ' : 'rest of Phase ') + g.phase, r));
    }
  });
  return bits.join(' + ');
}

/* "Your $965.25 deposit (Invoice2go, 9/1/2026) has been applied." — the
   payments that went toward the phases on this bill, so a customer sees why
   a remainder is what it is without a minus line to reconcile. */
function appliedSentence(ts, picks, many) {
  const onBill = {};
  picks.forEach((p) => { onBill[p.item.sub + ':' + p.item.phase] = 1; });
  const hits = [];
  ts.byBuild.forEach((b) => {
    b.byPayment.forEach((e) => {
      const parts = e.parts.filter((x) => onBill[b.sub + ':' + x.phase]);
      if (!parts.length) return;
      const p = e.payment;
      const cents = Math.abs(toCents(p.amount));
      const disc = discountCentsOf(p);
      const how = [METHOD_TITLE[p.method] || p.method, SHORT_DATE(p.paid_at),
                   disc ? 'plus ' + usd(fromCents(disc)) + ' cash discount' : null].filter(Boolean).join(', ');
      const what = parts.every((x) => x.part === 'deposit') ? 'deposit' : 'payment';
      hits.push({ cents, how, what, build: many ? shortBuild(b.name) : '' });
    });
  });
  if (!hits.length) return '';
  if (hits.length <= 2) {
    return hits.map((h) => 'Your ' + usd(fromCents(h.cents)) + ' ' + h.what + (h.how ? ' (' + h.how + ')' : '') +
      (h.build ? ' on the ' + h.build : '') + ' has been applied.').join(' ');
  }
  return 'Your ' + hits.length + ' earlier payments (' + usd(fromCents(hits.reduce((t, h) => t + h.cents, 0))) +
    ') have been applied.';
}

/* The plain-words explanation, on every phase invoice. Under Stripe's 500:
   pieces are dropped, least useful first, until it fits. */
function togetherMemo(ts, picks, what, builds, opts) {
  const many = builds.length > 1;
  const head = many
    ? 'Orders ' + builds.map((b) => b.sub != null ? '#' + b.sub : null).filter(Boolean).join(' + ')
    : [opts.summary, opts.submissionId ? 'Order #' + opts.submissionId : null].filter(Boolean).join(' \u00b7 ');
  const list = () => ts.groups.map((g) => {
    const nm = bareName(g.name);
    const only = many && g.items.length < builds.length ? ' (' + g.items.map((i) => shortBuild(i.build)).join(', ') + ' only)' : '';
    return 'Phase ' + g.phase + ': ' + nm + only;
  }).join(', ');
  const intro = many
    ? 'How payment works: your ' + (builds.length === 2 ? 'two sheds' : builds.length + ' sheds') + ' (' +
      builds.map((b) => shortBuild(b.name)).filter(Boolean).join(' and ') + ') are billed together, in phases: ' + list() + '. '
    : 'How payment works: your build is done in phases (' + list() + '). ';
  const ruleRates = [];
  ts.groups.forEach((g) => g.items.forEach((i) => {
    const r = i.depositRate != null ? i.depositRate : DEPOSIT_RATE;
    if (ruleRates.indexOf(r) === -1) ruleRates.push(r);
  }));
  const rule = ruleRates.length <= 1
    ? ('Before each phase starts we collect a ' + pct(ruleRates[0] != null ? ruleRates[0] : DEPOSIT_RATE) + '% deposit on that phase. ' +
       'The rest of a phase is due once that phase is complete, and is added to the next invoice.')
    : ('Before each phase starts we collect a deposit on that phase (the share shown for that phase). ' +
       'The rest of a phase is due once that phase is complete, and is added to the next invoice.');
  const applied = appliedSentence(ts, picks, many);
  const tail = what ? 'This invoice: ' + what + '.' : '';
  const tries = [
    [head, intro + rule + (applied ? ' ' + applied : ''), tail],
    [intro + rule + (applied ? ' ' + applied : ''), tail],
    [intro + rule, applied, tail].filter(Boolean),
  ];
  for (const t of tries) {
    const text = t.filter(Boolean).join('\n\n');
    if (text.length <= LIMITS.memo) return text;
  }
  return clip([intro + rule, tail].join('\n\n'), LIMITS.memo);
}

/* ---------------------------------------------------------------------------
 * CREDIT CARD SURCHARGE.
 *
 * A Stripe invoice's amount is fixed when it is created; Stripe cannot add a
 * fee later for one payment method and not another. So when the surcharge is
 * on, the CRM sends one of two bills, never a mix:
 *
 *   bank — bank transfer (ACH) only, NO fee. Same lines as always.
 *   card — card only, with the surcharge as its own last line.
 *
 * The surcharge is worked out on the amount being billed — tax included,
 * since that is what the customer pays and what the card is charged for — and
 * it is not itself taxed or counted towards the job: recordInvoicePaid books
 * only the pre-fee part against the build and keeps the fee separately.
 * ------------------------------------------------------------------------- */
export function cardFeeLabel(rate) {
  return 'Credit card surcharge (' + pct(rate) + '%) \u2014 not applied to bank transfer (ACH), check or cashier\u2019s check';
}
export function cardFeeCents(baseCents, rate) {
  const r = Math.max(0, Math.min(0.03, Number(rate) || 0));
  return Math.round(Math.max(0, Number(baseCents) || 0) * r);
}
/* A new invoice object with the surcharge added. The original is not touched:
   the preview returns both, and the person sending picks. */
export function addCardFee(invoice, rate) {
  const fee = cardFeeCents(invoice.totalCents, rate);
  if (!fee) return Object.assign({}, invoice, { feeCents: 0, baseCents: invoice.totalCents });
  return Object.assign({}, invoice, {
    lines: invoice.lines.concat([{ label: cardFeeLabel(rate), amountCents: fee, fixed: true, fee: true }]),
    totalCents: invoice.totalCents + fee,
    baseCents: invoice.totalCents,
    feeCents: fee,
    footer: clip(cardFeeFooter(rate) + (invoice.footer ? ' ' + invoice.footer : ''), LIMITS.footer)
  });
}
export function cardFeeFooter(rate) {
  return 'This bill is for payment by credit card and includes a ' + pct(rate) + '% surcharge, which is not more than our cost of card acceptance. Debit and prepaid cards cannot be used. To pay with no fee, ask us for a bank-transfer (ACH) bill, or pay by check or cashier\u2019s check.';
}
export function bankFooterNote(rate) {
  return 'Pay by bank transfer (ACH) with no fee. Paying by credit card adds a ' + pct(rate) + '% surcharge; ask us for a card bill if you prefer.';
}
/* What part of a Stripe payment belongs to the job, and what is the fee.
   A partial payment splits in proportion, so a half-paid card bill credits
   half the base and half the fee. */
export function splitFee(paidCents, totalCents, feeCents) {
  const paid = Math.max(0, Math.round(Number(paidCents) || 0));
  const fee = Math.max(0, Math.round(Number(feeCents) || 0));
  const tot = Math.max(0, Math.round(Number(totalCents) || 0));
  if (!fee || !tot) return { creditCents: paid, feeCents: 0 };
  const feePart = paid >= tot ? fee : Math.round(paid * fee / tot);
  return { creditCents: paid - feePart, feeCents: feePart };
}

/* ---------------------------------------------------------------------------
 * CASH, CHECK & BANK TRANSFER DISCOUNT (replaces the card surcharge above,
 * which Stripe-hosted invoices cannot carry).
 *
 * A quote priced while the switch was on is at REGULAR (card) prices
 * (quoteLines: redline.cardUplift). Every bill, phase and balance stays in
 * those prices. Paying by anything but a card earns a discount of
 * uplift / (1 + uplift) of what that payment covers, so a non-card payer pays
 * exactly what the job cost before the switch:
 *
 *   card  bill: regular price, card only.
 *   ACH   bill: regular price less the discount line, bank transfer only.
 *   check/cash: recorded as typed; the discount it earned is stored beside it
 *               (payments.discount_amount) and shown as its own line.
 *
 * The discount is a REDUCTION OF THE JOB for the part paid that way, never a
 * payment: creditCentsOf() above adds it to what the payment covers, so a
 * check on the deposit and a card on the balance each settle their own part.
 * A build without cardUplift (every quote priced before the switch) earns no
 * discount anywhere and bills exactly as it always has.
 * ------------------------------------------------------------------------- */
export function cashDiscountCents(cardCents, uplift) {
  return Math.round(Math.max(0, Number(cardCents) || 0) * cashDiscountFraction(uplift));
}

/* Methods typed in the CRM that earn the discount. "card" never does, and
   Venmo is left out because it can be card-funded; staff can untick the
   discount on any single payment. */
export const DISCOUNT_METHODS = ['cash', 'check', 'cashiers_check', 'invoice2go', 'zelle', 'other'];

/* The discount a manual (check / cash ...) payment earns on a regular-price
   job: payment x uplift, never more than what is left of the job beyond the
   payment itself, and snapped to close the job exactly when the payment is
   the full cash price of what was owed. */
export function manualDiscountCents(payCents, uplift, remainingCardCents) {
  const u = Number(uplift) || 0;
  const pay = Math.max(0, Math.round(Number(payCents) || 0));
  if (!(u > 0) || !pay) return 0;
  const room = Math.max(0, Math.round(Number(remainingCardCents) || 0) - pay);
  let d = Math.round(pay * u);
  if (Math.abs(room - d) <= 2) d = room;
  return Math.max(0, Math.min(d, room));
}

/* The ACH version of a bill: the same lines plus the discount line. upliftFor
   (sub) gives each build's uplift (0 = priced before the switch), because a
   combined bill can hold one build of each kind; each cover carries the
   discount it earned (disc) so the payment can be booked per build. Returns
   null when nothing on the bill earns a discount. */
export function addCashDiscount(invoice, upliftFor, defaultSub) {
  const covers = Array.isArray(invoice.covers) && invoice.covers.length
    ? invoice.covers.map((c) => ({ ...c })) : null;
  let disc = 0;
  const pcts = {};
  if (covers) {
    covers.forEach((c) => {
      /* A custom amount is a fixed figure someone typed: no cash discount. */
      if (c.custom) return;
      const u = upliftFor(c.sub != null ? c.sub : defaultSub);
      const d = cashDiscountCents(c.cents, u);
      if (d) { c.disc = d; disc += d; pcts[cashDiscountPctLabel(u)] = 1; }
    });
  } else {
    const u = upliftFor(defaultSub);
    disc = cashDiscountCents(invoice.totalCents, u);
    if (disc) pcts[cashDiscountPctLabel(u)] = 1;
  }
  if (!disc) return null;
  const pl = Object.keys(pcts);
  const label = CASH_DISCOUNT_LABEL + (pl.length === 1 ? ' (' + pl[0] + '%)' : '') + ' \u2014 paying by bank transfer (ACH)';
  return {
    ...invoice,
    covers: covers || invoice.covers,
    lines: invoice.lines.concat([{ label: clip(label, LIMITS.label), amountCents: -disc, fixed: true, discount: true }]),
    totalCents: invoice.totalCents - disc,
    discountCents: disc,
    discountPct: pl.length === 1 ? pl[0] : null
  };
}

/* What part of an ACH bill's discount a payment earned: all of it when the
   bill is paid in full, in proportion when it is paid in part. */
export function paidDiscountCents(clearedCents, billedCents, discountCents) {
  const d = Math.max(0, Math.round(Number(discountCents) || 0));
  const billed = Math.max(0, Number(billedCents) || 0);
  if (!d || !billed) return 0;
  return Math.round(d * Math.min(1, Math.max(0, Number(clearedCents) || 0) / billed));
}

export function cardBillFooterNote(pctLabel, amount) {
  const amt = amount != null && Number(amount) > 0 ? ': ' + usd(amount) : '';
  return 'Prices shown are our regular prices. This bill is for payment by card. Pay by cash, check, cashier\u2019s check or bank transfer (ACH) and save ' +
    pctLabel + '%' + amt + ' \u2014 ask us for a bank-transfer bill.';
}
export function bankBillFooterNote(pctLabel, amount) {
  const amt = amount != null && Number(amount) > 0 ? ' of ' + usd(amount) : '';
  return 'This bill is for payment by bank transfer (ACH) and includes our ' + pctLabel +
    '% cash, check & bank transfer discount' + amt + '. Card payments are billed at our regular price.';
}

/* CONCRETE SCOPE OF WORK (Nando, 12 Oct 2026). Staff type the concrete job's
 * details on the order; the bill carries them on the concrete phase's own
 * line, so the Stripe invoice describes the pour the way the quote does.
 * Label only: no amount, total or line count changes. Nothing happens when
 * the text is empty or the order has no concrete. */
export function concreteRow(bd, config) {
  const rows = (bd && Array.isArray(bd.rows)) ? bd.rows : [];
  const f = rows.find((r) => r.kind === 'foundation');
  if (!f) return null;
  const isPad = (config && config.foundation === 'pad') || /concrete|slab|pad/i.test(String(f.label || ''));
  return isPad ? f : null;
}
export function addConcreteScope(inv, bd, textIn, config) {
  /* The stock scope says a 4" slab; with the 6" pad upgrade it says 6". */
  const text = scopeWithPadUpgrade(textIn, bd);
  const t = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
  const row = concreteRow(bd, config);
  if (!inv || !t || !row || !Array.isArray(inv.lines)) return inv;
  const re = new RegExp('\\bPhase ' + row.phase + '\\b');
  /* Itemised bills (deposit / balance): the scope is printed in full, as $0
     lines after the phase's items, one per line of the quote's scope — a 250
     character label cut it off mid-sentence. Phase bills keep it on the
     phase line. */
  const idx = inv.lines.map((l, i) => (!l.discount && re.test(String(l.label || '')) ? i : -1)).filter((i) => i > -1);
  if (!idx.length) return inv;
  const raw = String(text).split(/\n+/).map((x) => x.replace(/\s+/g, ' ').trim()).filter(Boolean);
  if (idx.length > 1 || inv.lines[idx[0]].note) {
    const scope = [{ label: row.label + ': Scope of work', amountCents: 0, fixed: true, note: true }]
      .concat(raw.map((x) => ({ label: clip('\u2014 ' + x, LIMITS.label), amountCents: 0, fixed: true, note: true })));
    const at = inv.lines[idx[0]].note ? idx[0] + 1 : idx[0];
    inv.lines.splice(at, 0, ...scope);
    return inv;
  }
  const line = inv.lines[idx[0]];
  line.label = clip(line.label + ' \u00b7 Scope of work: ' + t, LIMITS.label);
  return inv;
}


/* ---------------------------------------------------------------------------
 * CUSTOM AMOUNTS (SP-47).
 *
 * A one-off charge typed by an admin — "Relocation, extra concrete and an
 * awning" — billed on a phase invoice next to the preset phase parts, or on
 * its own. The amount is TAX-INCLUDED, exactly like every phase figure, and
 * Stripe still adds no tax.
 *
 * Each custom line belongs to one build (`sub`). It rides on the invoice as a
 * cover {sub, custom: true, cents, label}: when Stripe says the invoice is
 * paid, recordInvoicePaid books those cents to that build as plain money, and
 * allocatePhases folds it into the build's open phase parts like any other
 * untagged payment. So a custom line pays down the SAME balance the quote's
 * presets do, and can never be paid twice.
 * ------------------------------------------------------------------------- */
export const CUSTOM_MAX_LINES = 6;
export const CUSTOM_MAX_CENTS = 25000000;      // $250,000 — a typo guard, not a business rule

/* Raw request lines -> [{sub, label, cents}] or {error}. Amounts are dollars;
   anything that is not a positive whole number of cents is refused rather than
   rounded, because the figure on the invoice has to be the one typed. */
export function normalizeCustomLines(raw) {
  if (raw == null) return { list: [] };
  if (!Array.isArray(raw)) return { error: 'custom must be a list of {sub, label, amount}' };
  if (raw.length > CUSTOM_MAX_LINES) return { error: 'at most ' + CUSTOM_MAX_LINES + ' custom amounts on one bill' };
  const list = [];
  for (const r of raw) {
    const sub = Number(r && r.sub);
    const label = String((r && r.label) || '').replace(/\s+/g, ' ').trim();
    const dollars = Number(r && r.amount);
    if (!Number.isInteger(sub) || sub <= 0) return { error: 'each custom amount needs the job it belongs to' };
    if (!label) return { error: 'each custom amount needs a description' };
    if (label.length > 120) return { error: 'a custom description can be at most 120 characters' };
    if (!Number.isFinite(dollars) || dollars <= 0) return { error: 'each custom amount must be more than $0' };
    const cents = Math.round(dollars * 100);
    if (Math.abs(cents - dollars * 100) > 1e-6) return { error: 'custom amounts are in dollars and cents (two decimals at most)' };
    if (cents > CUSTOM_MAX_CENTS) return { error: 'a custom amount cannot be more than ' + usd(CUSTOM_MAX_CENTS / 100) };
    list.push({ sub, label, cents });
  }
  return { list };
}

/* The same invoice with custom lines added: after the phase lines, before any
   discount lines (which stay at the end of the bill), totals and covers
   updated, and the memo saying what the extra charges are for. */
export function addCustomLines(invoice, customs, names) {
  if (!customs || !customs.length) return invoice;
  const nameOf = (sub) => (names && names[sub]) || '';
  const add = customs.map((c) => ({ label: clip(c.label, LIMITS.label), amountCents: c.cents, custom: true }));
  const lines = invoice.lines.slice();
  let at = lines.findIndex((l) => l.discount);
  if (at < 0) at = lines.length;
  lines.splice(at, 0, ...add);
  const extra = customs.reduce((t, c) => t + c.cents, 0);
  const covers = (invoice.covers || []).concat(customs.map((c) => ({ sub: c.sub, custom: true, cents: c.cents, label: c.label })));
  const bits = customs.map((c) => c.label);
  const description = (invoice.description ? invoice.description + ' + ' : '') + 'additional charges: ' + bits.join('; ');
  const memoTail = 'Additional charges on this invoice: ' + customs.map((c) =>
    c.label + ' \u2014 ' + usd(fromCents(c.cents)) + (nameOf(c.sub) ? ' (' + nameOf(c.sub) + ')' : '')).join('; ') + '.';
  let memo = invoice.memo ? invoice.memo + '\n\n' + memoTail : memoTail;
  if (memo.length > LIMITS.memo) memo = clip(memoTail, LIMITS.memo);
  return Object.assign({}, invoice, {
    lines: lines.map((l) => (l.label ? { ...l, label: clip(l.label, LIMITS.label) } : l)),
    covers,
    totalCents: invoice.totalCents + extra,
    description: clip(description, LIMITS.fieldValue * 2),
    memo
  });
}

/* An invoice made only of custom amounts (nothing ticked from the phases). */
export function buildCustomOnlyInvoice(builds, customs, opts = {}) {
  if (!customs || !customs.length) throw Object.assign(new Error('nothing to bill'), { code: 'nothing_to_bill' });
  const many = builds.length > 1;
  const subs = builds.map((b) => b.sub).filter((x) => x != null);
  const allPayments = builds.reduce((a, b) => a.concat(b.payments || []), []);
  const jobTotalCents = builds.reduce((t, b) => t + toCents(b.bd.total), 0);
  const base = {
    kind: 'phase',
    lines: [],
    totalCents: 0,
    jobTotalCents,
    paidCents: allPayments.reduce((t, p) => t + Math.abs(toCents(p.amount)), 0),
    earnedDiscountCents: allPayments.reduce((t, p) => t + discountCentsOf(p), 0),
    covers: [],
    builds: many ? subs : undefined,
    description: '',
    memo: '',
    footer: clip('All amounts include Utah sales tax (7.25%). Payments already received have been applied.', LIMITS.footer),
    customFields: [
      [many ? 'Orders' : 'Order', many ? subs.map((x) => '#' + x).join(' + ') : (subs[0] != null ? '#' + subs[0] : null)],
      ['This invoice', 'Additional charges'],
      [many ? 'Total, all builds' : 'Job total', usd(fromCents(jobTotalCents))]
    ].filter(([, v]) => v).map(([name, value]) => ({ name: clip(name, LIMITS.fieldName), value: clip(value, LIMITS.fieldValue) }))
  };
  const names = {};
  builds.forEach((b) => { names[b.sub] = b.name || ('Order #' + b.sub); });
  return addCustomLines(base, customs, names);
}
