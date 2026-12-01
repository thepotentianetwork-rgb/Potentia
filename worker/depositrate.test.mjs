/* Deposit split: 50/50 going forward, grandfather already-billed 30% phases.
 * Run: node --test worker/depositrate.test.mjs
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computePricing } from './pricing.js';
import { quoteLines, DEPOSIT_RATE, LEGACY_DEPOSIT_RATE, TAX_RATE } from './quotelines.js';
import { phaseParts, phaseStatus, buildPhaseInvoice, toCents, fromCents, inferPhaseDepositRates, quoteLinesForBuild } from './invoices.js';

assert.equal(DEPOSIT_RATE, 0.50, 'the default deposit split going forward is 50%');
assert.equal(LEGACY_DEPOSIT_RATE, 0.30);

function pricedRedline(extra = {}) {
  return computePricing({
    style: 'gable', w: 10, l: 16, h: 9,
    foundation: 'pad', foundationFinish: 'coated', intFinish: 'painted',
    ...extra
  }).redline;
}

test('50/50: deposit + rest equals the phase total to the cent', () => {
  const cases = [
    pricedRedline(),
    pricedRedline({ w: 8, l: 12, h: 8, foundation: 'none', intFinish: 'none' }),
    pricedRedline({ w: 12, l: 20, h: 9, foundation: 'pad', intFinish: 'unfinished' }),
    pricedRedline({ w: 10, l: 14, h: 7 }),
  ];
  cases.forEach((redline, i) => {
    const bd = quoteLines(redline, []);
    assert.ok(bd && bd.rows.length, 'case ' + i + ' needs phases');
    const parts = phaseParts(bd);
    parts.forEach((p) => {
      assert.equal(p.depositCents + p.remainderCents, p.totalCents,
        `case ${i} phase ${p.phase}: ${p.depositCents}+${p.remainderCents} != ${p.totalCents}`);
      assert.equal(Math.abs(p.depositCents - Math.round(p.totalCents * DEPOSIT_RATE)) <= 1, true,
        `case ${i} phase ${p.phase} deposit is not ~50% (${p.depositCents} of ${p.totalCents})`);
    });
    const sum = parts.reduce((t, p) => t + p.totalCents, 0);
    assert.equal(sum, toCents(bd.total), 'phases must still add up to the job total');
  });
});

test('odd tax-inclusive totals still split without a leftover cent', () => {
  /* Synthetic phases whose totals are awkward after 7.25% tax. */
  const awkward = [100.01, 333.33, 1999.99, 12.47, 10001.00];
  awkward.forEach((amt) => {
    const total = amt * (1 + TAX_RATE);
    const bd = {
      rows: [{ phase: 1, label: 'Phase 1 — Odd', total, deposit: total * DEPOSIT_RATE }],
      total
    };
    const [p] = phaseParts(bd);
    assert.equal(p.depositCents + p.remainderCents, p.totalCents, 'odd ' + amt);
  });
});

test('a new quote with no bills uses 50/50 on every phase', () => {
  const bd = quoteLines(pricedRedline(), []);
  const rates = inferPhaseDepositRates(bd, { invoices: [], payments: [], submissionId: 101 });
  assert.deepEqual(rates, {});
  const st = phaseStatus(bd, [], []);
  assert.deepEqual(st.suggested, [{ phase: 1, part: 'deposit' }]);
  const inv = buildPhaseInvoice(bd, [], st.suggested);
  assert.equal(inv.totalCents, st.phases[0].deposit.amountCents);
  assert.match(inv.lines[0].label, /deposit \(50%\)/);
  assert.match(inv.memo, /50% deposit on that phase/);
});

test('a phase with a 30% deposit already billed stays on 30/70', () => {
  const fresh = quoteLines(pricedRedline(), []);
  /* What that phase would have been at the old rate. */
  const legacy = quoteLines(pricedRedline(), [], { depositRate: LEGACY_DEPOSIT_RATE });
  const phase1 = legacy.rows[0];
  const invoices = [{
    id: 11, submission_id: 101, kind: 'phase', status: 'paid',
    lines: [{
      label: 'Phase 1: Concrete Pad deposit (30%)',
      amountCents: toCents(phase1.deposit),
      covers: [{ phase: 1, part: 'deposit', cents: toCents(phase1.deposit) }]
    }]
  }];
  const rates = inferPhaseDepositRates(fresh, { invoices, payments: [], submissionId: 101 });
  assert.equal(rates[1], LEGACY_DEPOSIT_RATE);
  /* Later unbilled phases stay on the new default. */
  if (fresh.rows.length > 1) {
    assert.equal(rates[2], undefined);
  }
  const bd = quoteLinesForBuild(pricedRedline(), [], { invoices, payments: [], submissionId: 101 });
  const parts = phaseParts(bd);
  assert.equal(parts[0].depositCents, toCents(phase1.deposit));
  assert.equal(parts[0].depositCents + parts[0].remainderCents, parts[0].totalCents);
  if (parts[1]) {
    assert.equal(Math.abs(parts[1].depositCents - Math.round(parts[1].totalCents * DEPOSIT_RATE)) <= 1, true,
      'unbilled phase 2 should be 50/50');
  }
  const st = phaseStatus(bd, [{
    amount: phase1.deposit, method: 'stripe', phase_alloc: JSON.stringify({
      parts: [{ phase: 1, part: 'deposit', cents: toCents(phase1.deposit) }]
    })
  }], []);
  assert.ok(st.suggested.some((s) => s.phase === 1 && s.part === 'remainder') ||
            st.suggested.some((s) => s.part === 'deposit' && s.phase > 1),
    'after the 30% deposit is in, the next bill is the rest or the next deposit');
});

test('a whole-job 30% deposit invoice locks every phase of that build', () => {
  const fresh = quoteLines(pricedRedline(), []);
  const invoices = [{
    id: 6, submission_id: 49, kind: 'deposit', status: 'paid',
    lines: [
      { label: 'Phase 1 — Shed (Barn)' },
      { label: 'Less balance due on completion — 70% of each phase' }
    ]
  }];
  const rates = inferPhaseDepositRates(fresh, { invoices, payments: [], submissionId: 49 });
  fresh.rows.forEach((r) => assert.equal(rates[r.phase], LEGACY_DEPOSIT_RATE, 'phase ' + r.phase));
  const bd = quoteLinesForBuild(pricedRedline(), [], { invoices, payments: [], submissionId: 49 });
  phaseParts(bd).forEach((p) => {
    assert.equal(Math.abs(p.depositCents - Math.round(p.totalCents * LEGACY_DEPOSIT_RATE)) <= 1, true,
      'locked phase ' + p.phase + ' should stay ~30%');
    assert.equal(p.depositCents + p.remainderCents, p.totalCents);
  });
});

test('a whole-job 50% deposit invoice (depositAsQuote wording) locks every phase at 50%', () => {
  const fresh = quoteLines(pricedRedline(), []);
  const invoices = [{
    id: 20, submission_id: 101, kind: 'deposit', status: 'paid',
    lines: [
      { label: 'Phase 1 — Concrete Foundation: Estimate. Final price may vary based on site conditions.', amountCents: 0 },
      { label: 'Phase 1 Deposit (50%)', amountCents: 1000 },
      { label: 'Phase 2 Deposit (50%)', amountCents: 2000 },
      { label: 'Phase 3 Deposit (50%)', amountCents: 3000 }
    ]
  }];
  const rates = inferPhaseDepositRates(fresh, { invoices, payments: [], submissionId: 101 });
  fresh.rows.forEach((r) => assert.equal(rates[r.phase], DEPOSIT_RATE, 'phase ' + r.phase));
  const bd = quoteLinesForBuild(pricedRedline(), [], { invoices, payments: [], submissionId: 101 });
  const paid = { amount: fromCents(toCents(bd.depositTotal)), method: 'stripe' };
  const st = phaseStatus(bd, [paid], []);
  assert.deepEqual(st.suggested, [{ phase: 1, part: 'remainder' }], st.suggested);
  phaseParts(bd).forEach((p) => {
    assert.equal(p.depositCents + p.remainderCents, p.totalCents);
  });
});

test('a voided invoice does not lock the phase, so it moves to 50/50', () => {
  const fresh = quoteLines(pricedRedline(), []);
  const invoices = [{
    id: 5, submission_id: 52, kind: 'deposit', status: 'void',
    lines: [{ label: 'Less balance due on completion — 70% of each phase' }]
  }];
  const rates = inferPhaseDepositRates(fresh, { invoices, payments: [], submissionId: 52 });
  assert.deepEqual(rates, {});
});

test('dropdown amounts match what the old checkboxes would have ticked', () => {
  /* No payments: Phase 1 deposit. After that deposit is paid: either the
     rest of Phase 1, or Phase 2 deposit plus the rest of Phase 1, same as
     phaseStatus.suggested. */
  const bd = quoteLines(pricedRedline(), []);
  const none = phaseStatus(bd, [], []);
  const firstCents = none.suggested.reduce((t, s) => {
    const ph = none.phases.find((p) => p.phase === s.phase);
    return t + ph[s.part].remainingCents;
  }, 0);
  assert.equal(firstCents, none.phases[0].deposit.amountCents);

  const paidDeposit = [{ amount: bd.rows[0].deposit, method: 'check' }];
  const after = phaseStatus(bd, paidDeposit, []);
  const afterCents = after.suggested.reduce((t, s) => {
    const ph = after.phases.find((p) => p.phase === s.phase);
    return t + ph[s.part].remainingCents;
  }, 0);
  assert.ok(afterCents > 0);
  after.suggested.forEach((s) => {
    const ph = after.phases.find((p) => p.phase === s.phase);
    assert.ok(ph[s.part].remainingCents > 0, 'suggested part still has a remaining amount');
  });

  /* Partial invoice: only some of the Phase 1 deposit was billed. */
  const half = Math.round(none.phases[0].deposit.amountCents / 2);
  const partialPay = [{
    amount: half / 100, method: 'stripe',
    phase_alloc: JSON.stringify({ parts: [{ phase: 1, part: 'deposit', cents: half }] })
  }];
  const part = phaseStatus(bd, partialPay, []);
  assert.equal(part.phases[0].deposit.remainingCents, none.phases[0].deposit.amountCents - half);
  assert.deepEqual(part.suggested, [{ phase: 1, part: 'deposit' }]);
});

test('a stamped deposit_rate on a new invoice is what later bills read back', () => {
  const bd = quoteLines(pricedRedline(), []);
  const inv = buildPhaseInvoice(bd, [], [{ phase: 1, part: 'deposit' }], { submissionId: 200 });
  assert.ok(inv.covers.length);
  inv.covers.forEach((c) => {
    assert.equal(c.deposit_rate, bd.rows[0].depositRate);
    assert.equal(c.deposit_rate, DEPOSIT_RATE);
  });
  const rates = inferPhaseDepositRates(quoteLines(pricedRedline(), []), {
    invoices: [{ id: 1, submission_id: 200, kind: 'phase', status: 'open', lines: [{ label: inv.lines[0].label, covers: inv.covers }] }],
    payments: [],
    submissionId: 200
  });
  assert.equal(rates[1], DEPOSIT_RATE);
});

test('a tagged payment only grandfathers the phase if the amount looks like 30%', () => {
  const fresh = quoteLines(pricedRedline(), []);
  const phase1 = fresh.rows[0];
  const pay50 = [{ amount: phase1.deposit, method: 'check', phase_alloc: '{"phase":1}' }];
  assert.deepEqual(inferPhaseDepositRates(fresh, { invoices: [], payments: pay50, submissionId: 101 }), {});
  const legacy = quoteLines(pricedRedline(), [], { depositRate: LEGACY_DEPOSIT_RATE });
  const pay30 = [{ amount: legacy.rows[0].deposit, method: 'invoice2go', phase_alloc: '{"phase":1}' }];
  const rates = inferPhaseDepositRates(fresh, { invoices: [], payments: pay30, submissionId: 101 });
  assert.equal(rates[1], LEGACY_DEPOSIT_RATE);
});
