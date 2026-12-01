import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SHEDPRO_KEY, BUILD_PARTNER_KEY, crewStageKind, daysOccupied,
  effectiveCrewId, findCrewConflicts, shopOrderWithoutPrices, partnerSiteInstalls,
  annotateSchedule, isSiteItem
} from "./crews.js";

const SHEDPRO = 1, PARTNER = 2;

test("shop and materials always belong to ShedPro, even on a partner job", () => {
  assert.equal(effectiveCrewId("shop", PARTNER, SHEDPRO), SHEDPRO);
  assert.equal(effectiveCrewId("materials", PARTNER, SHEDPRO), SHEDPRO);
  assert.equal(effectiveCrewId("shed", PARTNER, SHEDPRO), PARTNER);
  assert.equal(effectiveCrewId("prep", null, SHEDPRO), SHEDPRO);
  assert.equal(effectiveCrewId("pour", PARTNER, SHEDPRO), PARTNER);
  assert.equal(effectiveCrewId("gravel", PARTNER, SHEDPRO), PARTNER);
});

test("daysOccupied spans multi-day installs in UTC calendar days", () => {
  assert.deepEqual(daysOccupied("2026-12-15", 1), ["2026-12-15"]);
  assert.deepEqual(daysOccupied("2026-12-15", 2), ["2026-12-15", "2026-12-16"]);
  assert.deepEqual(daysOccupied("bad", 2), []);
});

test("two crews may install on the same day; same crew + same stage warns", () => {
  const existing = [
    { id: 10, submission_id: 100, item: "shed", install_date: "2026-12-15", days: 2, assigned_crew_id: SHEDPRO },
    { id: 11, submission_id: 101, item: "shed", install_date: "2026-12-15", days: 1, assigned_crew_id: PARTNER }
  ];
  const partnerSameDay = { item: "shed", install_date: "2026-12-15", days: 1, assigned_crew_id: PARTNER };
  const shedproSameDay = { item: "shed", install_date: "2026-12-15", days: 1, assigned_crew_id: null };
  const partnerPour = { item: "pour", install_date: "2026-12-15", days: 1, assigned_crew_id: PARTNER };
  const partnerNext = { item: "shed", install_date: "2026-12-17", days: 1, assigned_crew_id: PARTNER };

  assert.equal(findCrewConflicts(existing, partnerSameDay, { shedproId: SHEDPRO, ignoreSubmissionId: 999 }).length, 1);
  assert.equal(findCrewConflicts(existing, shedproSameDay, { shedproId: SHEDPRO, ignoreSubmissionId: 999 }).length, 1);
  /* Different stage, same crew, same day: allowed. */
  assert.equal(findCrewConflicts(existing, partnerPour, { shedproId: SHEDPRO, ignoreSubmissionId: 999 }).length, 0);
  /* Day after a 2-day ShedPro install (15–16): the 17th is free. */
  assert.equal(findCrewConflicts(existing, partnerNext, { shedproId: SHEDPRO, ignoreSubmissionId: 999 }).length, 0);
  /* Re-planning the same job is not a conflict with itself. */
  assert.equal(findCrewConflicts(existing, shedproSameDay, { shedproId: SHEDPRO, ignoreSubmissionId: 100 }).length, 0);
});

test("two partner jobs whose multi-day installs overlap are a conflict", () => {
  const existing = [
    { id: 1, submission_id: 1, item: "shed", install_date: "2026-12-15", days: 2, assigned_crew_id: PARTNER }
  ];
  const other = { item: "shed", install_date: "2026-12-16", days: 1, assigned_crew_id: PARTNER };
  assert.equal(findCrewConflicts(existing, other, { shedproId: SHEDPRO, ignoreSubmissionId: 2 }).length, 1);
});

test("shop days conflict on ShedPro even when the jobs are assigned to different crews", () => {
  const existing = [
    { id: 1, submission_id: 1, item: "shop", install_date: "2026-12-14", days: 1, assigned_crew_id: PARTNER }
  ];
  const other = { item: "shop", install_date: "2026-12-14", days: 1, assigned_crew_id: SHEDPRO };
  assert.equal(findCrewConflicts(existing, other, { shedproId: SHEDPRO, ignoreSubmissionId: 2 }).length, 1);
});

test("partnerSiteInstalls hides materials and shop", () => {
  const rows = [
    { item: "materials" }, { item: "shop" }, { item: "prep" }, { item: "shed" }
  ];
  assert.deepEqual(partnerSiteInstalls(rows).map((r) => r.item), ["prep", "shed"]);
  assert.equal(isSiteItem("shop"), false);
  assert.equal(isSiteItem("shed"), true);
  assert.equal(crewStageKind("gravel"), "prep");
});

test("shopOrderWithoutPrices drops redline, totals, adjustments; keeps config", () => {
  const payload = {
    submission: {
      id: 10,
      details: JSON.stringify({
        config: { style: "aframe", w: 10, l: 16 },
        quotedPrice: 7200,
        redline: { sell: { base: 5000 }, cost: { base: 2000 } },
        design: "abc"
      }),
      adjustment_list: [{ amount: -100 }],
      adjustments: "[]",
      price_adjustment: -100,
      card_fee_percent: 2.9
    },
    customer: { id: 1, name: "Ana", stripe_customer_id: "cus_x" }
  };
  const out = shopOrderWithoutPrices(payload);
  const d = JSON.parse(out.submission.details);
  assert.deepEqual(d.config, { style: "aframe", w: 10, l: 16 });
  assert.equal(d.design, "abc");
  assert.equal("quotedPrice" in d, false);
  assert.equal("redline" in d, false);
  assert.equal(out.submission.adjustment_list, undefined);
  assert.equal(out.submission.card_fee_percent, undefined);
  assert.equal(out.customer.stripe_customer_id, undefined);
  assert.equal(out.customer.name, "Ana");
  const raw = JSON.stringify(out);
  assert.equal(raw.includes("7200"), false);
  assert.equal(raw.includes("redline"), false);
});

test("annotateSchedule tags shop as ShedPro and flags same-crew conflicts", () => {
  const crews = {
    shedpro: { id: 1, key: SHEDPRO_KEY, label: "ShedPro", kind: "shedpro", color: "#2cc0fd" },
    byId: {
      1: { id: 1, key: SHEDPRO_KEY, label: "ShedPro", kind: "shedpro", color: "#2cc0fd" },
      2: { id: 2, key: BUILD_PARTNER_KEY, label: "Build partner", kind: "partner", color: "#7dce82" }
    }
  };
  const rows = [
    { id: 1, submission_id: 10, item: "shop", install_date: "2026-12-14", days: 1, assigned_crew_id: 2, customer_name: "Pat" },
    { id: 2, submission_id: 10, item: "shed", install_date: "2026-12-15", days: 1, assigned_crew_id: 2, customer_name: "Pat" },
    { id: 3, submission_id: 11, item: "shed", install_date: "2026-12-15", days: 1, assigned_crew_id: 2, customer_name: "Sam" },
    { id: 4, submission_id: 12, item: "shed", install_date: "2026-12-15", days: 1, assigned_crew_id: null, customer_name: "Kim" }
  ];
  const out = annotateSchedule(rows, crews);
  assert.equal(out[0].crew_key, SHEDPRO_KEY); // shop stays ShedPro
  assert.equal(out[1].crew_key, BUILD_PARTNER_KEY);
  assert.equal(out[1].conflict, true);        // two partner installs the 15th
  assert.equal(out[2].conflict, true);
  assert.equal(out[3].crew_key, SHEDPRO_KEY);
  assert.equal(out[3].conflict, false);       // different crew, same day: ok
});
