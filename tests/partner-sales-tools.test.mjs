/* Partner lead list + detail expose the same sales tools as admin
 * (follow-up, warmth, status, add note, log call, contact actions, filters)
 * without money, delete, or admin settings.
 * Run: node --test tests/partner-sales-tools.test.mjs
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

test("partner lead page has follow-up, add-note, log-call, and contact actions", () => {
  const html = read("portal-partner-lead.html");
  const badges = read("customer-header-badges.js");
  assert.match(html, /customer-header-badges\.js/);
  assert.match(html, /function paintHeaderBadges/);
  assert.equal(/id="fu-temp"/.test(html), false);
  assert.equal(/id="fu-date"/.test(html), false);
  assert.equal(/id="fu-save"/.test(html), false);
  assert.equal(/id="followup"/.test(html), false);
  assert.equal(/class="followup"/.test(html), false);
  assert.match(badges, /Follow up due/);
  assert.match(badges, /formatFollowUpLabel/);
  assert.match(badges, /bindFollowUpControl/);
  assert.match(badges, /leadPath|followupPath/);
  assert.match(html, /id="note-form"/);
  assert.match(html, /id="note-text"/);
  assert.match(html, />Add Note</);
  assert.match(html, /note-form['"]\)\.addEventListener\(\s*['"]submit['"]/);
  assert.match(html, /id="call-form"/);
  assert.match(html, />Log Call</);
  assert.match(html, /call-form['"]\)\.addEventListener\(\s*['"]submit['"]/);
  assert.match(html, /leadPath\('\/notes'\)/);
  assert.match(html, /leadPath\('\/calls'\)/);
  assert.match(html, /leadPath\('\/status'\)/);
  assert.match(html, /renderPhoneCell/);
  assert.match(html, /admin-voice\.js/);
  assert.match(html, /admin-lost\.js/);
  // 401 logs out; 403 on a write does not
  assert.match(html, /if\s*\(\s*r\.status\s*===\s*401\s*\)/);
  assert.equal(/if\s*\(\s*r\.status\s*===\s*401\s*\|\|\s*r\.status\s*===\s*403\s*\)/.test(html), false);
  // no money / delete / admin settings
  assert.equal(/\/admin\/payments/.test(html), false);
  assert.equal(/\/admin\/invoices/.test(html), false);
  assert.equal(/danger zone/i.test(html), false);
  assert.equal(/>Delete</.test(html), false);
  assert.equal(/Assign lead to Absolute Built/.test(html), false);
  // Same section order as admin-customer.html: info, notes, designs,
  // history, call log (billing follows the call log). Follow-up lives in the header.
  const info = html.indexOf('class="info-grid"');
  const notes = html.indexOf('id="notes-section"');
  const form = html.indexOf('id="note-form"');
  const quotes = html.indexOf('id="focus-builds"');
  const hist = html.indexOf('id="history-section"');
  const calls = html.indexOf(">Call Log<");
  const billing = html.indexOf('id="billing-section"');
  assert.ok(info > 0 && notes > info && form > notes && quotes > notes && hist > quotes && calls > hist && billing > calls);
});

test("partner list reuses admin filters and status dropdown, posts to partner endpoints", () => {
  const list = read("admin-customers.js");
  const page = read("portal-partner.html");
  assert.match(page, /id="cust-search"/);
  assert.match(page, /id="grp-jump"/);
  assert.match(page, /admin-customers\.js/);
  assert.match(page, /admin-lost\.js/);
  assert.match(list, /JUMP_LABELS/);
  assert.match(list, /Follow up due/);
  assert.match(list, /temp-hot/);
  assert.match(list, /\/portal\/partner\/leads\/' \+ c\.id \+ '\/status'/);
  assert.match(list, /\/admin\/submissions\/status/);
  // partner clicks must not navigate when changing status
  assert.match(list, /closest\('a, select, button, input, label, textarea'\)/);
  // money stays admin-only on the list
  const partnerQuote = list.indexOf("CustomersOpts.mode === 'partner'");
  assert.ok(partnerQuote > 0);
  assert.equal(/Shop Order/.test(page), false);
});
