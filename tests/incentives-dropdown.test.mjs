/* SP-64: Incentives moved into its own dropdown directly above the
 * "Show billing & order history" button, closed by default, with a gentle
 * pulse on the header while closed (off for prefers-reduced-motion).
 * Layout only: the incentive panels and controls inside are unchanged.
 * Run: node --test tests/incentives-dropdown.test.mjs
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

for (const file of ["portal-partner-lead.html", "admin-customer.html"]) {
  test(`${file}: Incentives dropdown sits right above the billing & order history button`, () => {
    const html = read(file);
    const focus = html.indexOf('<div id="focus-builds"></div>');
    const drop = html.indexOf('<div id="incentives-drop"');
    const showAll = html.indexOf('<button type="button" class="show-all-btn" id="show-all-btn"');
    const hist = html.indexOf('<section id="history-section">');
    assert.ok(focus > 0 && drop > 0 && showAll > 0 && hist > 0);
    assert.ok(focus < drop && drop < showAll && showAll < hist, "order: current design, Incentives dropdown, billing & order history button, Order History");
    assert.match(html, /id="incentives-drop" class="inc-drop" hidden/);
    assert.match(html, /id="incentives-drop-btn"[^>]*aria-expanded="false"/);
    assert.match(html, /id="incentives-drop-body" class="inc-drop-body" hidden/);
    assert.match(html, /<span class="inc-drop-label">Show incentives<\/span>/);
  });

  test(`${file}: gentle pulse while closed, stops when opened, respects reduced motion`, () => {
    const html = read(file);
    assert.match(html, /class="show-all-btn inc-drop-btn inc-pulse"/);
    assert.match(html, /@keyframes inc-pulse-ring/);
    assert.match(html, /@media \(prefers-reduced-motion:reduce\)\{\s*\.inc-pulse\{animation:none/);
    assert.match(html, /btn\.classList\.toggle\('inc-pulse', !SHOW_INCENTIVES\)/);
  });
}

test("portal-partner-lead.html: incentives panels render in the dropdown, not in the Billing quote cards", () => {
  const html = read("portal-partner-lead.html");
  assert.doesNotMatch(html, /^    renderIncentives\(card, q\);/m);
  assert.match(html, /renderIncentivesDrop\(incQuotes\)/);
  assert.match(html, /renderIncentives\(body, q\)/);
  // unchanged panel builder
  assert.match(html, /function paintIncentives\(panel, q, data\)/);
});

test("admin-customer.html: incentive controls and approvals moved out of the per-card Adjustments fold", () => {
  const html = read("admin-customer.html");
  assert.doesNotMatch(html, /block\.appendChild\(partnerIncentiveAdminBlock\(s\)\)/);
  assert.match(html, /var wrap = partnerIncentiveAdminBlock\(s\);/);
  assert.match(html, /renderIncentivesDrop\(submissions\);/);
});
