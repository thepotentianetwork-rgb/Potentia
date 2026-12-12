import test from "node:test";
import assert from "node:assert/strict";
import { matchJurisdiction, buildSize, buildFlags, dueDiligenceFor, ENGINEER_SQFT } from "./duediligence.js";
import { DD_JURISDICTIONS } from "./duediligence-data.js";

const cfg = (w, l, h, pitch, extra) => JSON.stringify({ config: Object.assign({ style: "gable", w, l, h, pitch, elec: "none" }, extra || {}) });

test("SLC alias matches Salt Lake City", () => {
  assert.equal(matchJurisdiction({ city: "SLC", state: "UT" }).jurisdiction.city, "Salt Lake City");
});
test("ZIP fallback is reported as a zip match", () => {
  const m = matchJurisdiction({ city: "", state: "UT", zip: "84321" });
  assert.equal(m.jurisdiction.city, "Logan"); assert.equal(m.matchedBy, "zip");
});
test("unknown city gets a no_rules flag", () => {
  const out = dueDiligenceFor({ id: 1, details: cfg(10, 12, 8, 6) }, { city: "Nowhere", state: "UT" }, DD_JURISDICTIONS);
  assert.equal(out.jurisdiction, null); assert.ok(out.flags.some(f => f.code === "no_rules"));
});
test("over 200 sq ft flags engineer plans and permit", () => {
  const out = dueDiligenceFor({ id: 2, details: cfg(18, 30, 10, 8) }, { city: "South Jordan", state: "UT" }, DD_JURISDICTIONS);
  assert.ok(out.flags.some(f => f.code === "engineer" && f.level === "alert"));
  assert.ok(out.flags.some(f => f.code === "permit" && f.level === "alert"));
});
test("exactly 200 sq ft: no engineer flag, threshold edge warning, lte city exempt", () => {
  const out = dueDiligenceFor({ id: 3, details: cfg(10, 20, 8, 6) }, { city: "Riverton", state: "UT" }, DD_JURISDICTIONS);
  assert.ok(!out.flags.some(f => f.code === "engineer"));
  assert.ok(out.flags.some(f => f.code === "threshold_edge"));
  assert.ok(out.flags.some(f => f.code === "permit" && f.level === "ok"));
});
test("strict-under city (Ogden) needs a permit at exactly 200", () => {
  const out = dueDiligenceFor({ id: 4, details: cfg(10, 20, 8, 6) }, { city: "Ogden", state: "UT" }, DD_JURISDICTIONS);
  assert.ok(out.flags.some(f => f.code === "permit" && f.level === "alert"));
});
test("Logan 160 sq ft uses the over-120 setbacks", () => {
  const out = dueDiligenceFor({ id: 5, details: cfg(10, 16, 8, 6) }, { city: "Logan", state: "UT" }, DD_JURISDICTIONS);
  const sb = out.flags.find(f => f.code === "setback");
  assert.match(sb.text, /8 ft side \/ 10 ft rear/);
});
test("peak estimate is wall plus gable rise", () => {
  assert.equal(buildSize(JSON.parse(cfg(16, 26, 8, 8))).peak_est_ft, 13.3);
});
test("every seeded fact has a source or says unverified", () => {
  for (const j of DD_JURISDICTIONS) for (const k of ["permit", "setbacks", "height", "size", "engineering", "utilities"]) {
    const f = j[k]; assert.ok(f, j.city + " " + k);
    assert.ok(f.src || f.unverified || /unverified/.test(f.text), j.city + " " + k + " has no source");
  }
});
test("engineer threshold is 200", () => assert.equal(ENGINEER_SQFT, 200));
