/* Notes must sit directly below the customer/client info block, above
 * quotes, payments, invoices, history, and the call log.
 * Run: node --test tests/crm-notes-placement.test.mjs
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

function idx(html, re) {
  const m = html.match(re);
  return m ? m.index : -1;
}

test("admin-customer.html: Notes sit under the info block and above quotes, history, calls, payments", () => {
  const html = fs.readFileSync(path.join(root, "admin-customer.html"), "utf8");
  const info = html.indexOf('class="info-grid"');
  const notes = html.indexOf('id="notes-section"');
  const form = html.indexOf('id="note-form"');
  const quotes = html.indexOf('id="focus-builds"');
  const history = html.indexOf('id="history-section"');
  const calls = html.indexOf(">Call Log<");
  const payments = html.indexOf(">Payments<");
  assert.ok(info > 0 && notes > 0 && form > 0);
  assert.ok(notes > info, "Notes should follow the info grid");
  assert.ok(form > notes, "Add Note form stays inside the Notes section");
  assert.ok(quotes > notes, "quotes/current design should follow Notes");
  assert.ok(history > notes && calls > notes && payments > notes);
  // still only one notes form
  assert.equal((html.match(/id="note-form"/g) || []).length, 1);
  assert.match(html, /document\.getElementById\('note-form'\)\.addEventListener\('submit'/);
});

test("portal-partner-lead.html: Notes sit under the info block and above design, history, call log", () => {
  const html = fs.readFileSync(path.join(root, "portal-partner-lead.html"), "utf8");
  const info = html.indexOf('class="info-grid"');
  const notes = html.indexOf('id="notes-section"');
  const quotes = html.indexOf('id="focus-builds"');
  const history = html.indexOf('id="history-section"');
  const calls = html.indexOf(">Call Log<");
  assert.ok(info > 0 && notes > 0);
  assert.ok(notes > info);
  assert.ok(quotes > notes && history > notes && calls > notes);
  assert.match(html, /id="notes-list"/);
});

test("crm-client.html: Notes sit under Details and above work, calls, payments", () => {
  const html = fs.readFileSync(path.join(root, "crm-client.html"), "utf8");
  const details = html.indexOf("<h3>Details</h3>");
  const notes = html.indexOf('id="notes-section"');
  const form = html.indexOf('id="note-form"');
  const work = html.indexOf("Work &amp; Edit Requests");
  const calls = html.indexOf("<h3>Call Log</h3>");
  const payments = html.indexOf("<h3>Payments</h3>");
  assert.ok(details > 0 && notes > details);
  assert.ok(form > notes);
  assert.ok(work > notes && calls > notes && payments > notes);
  assert.equal((html.match(/id="note-form"/g) || []).length, 1);
  assert.match(html, /el\('note-form'\)\.addEventListener\('submit'/);
});

test("portal-builder.html: Notes sit under job contact/spec, above dates and expenses, add-note still wired", () => {
  const html = fs.readFileSync(path.join(root, "portal-builder.html"), "utf8");
  const contact = html.indexOf("j.address");
  const notes = html.indexOf('>Notes</p>');
  const dates = html.indexOf("Shop &amp; install dates");
  const expenses = html.indexOf(">Expenses</p>");
  const add = html.indexOf('data-note');
  const handler = html.indexOf("querySelector('[data-note]').onclick");
  assert.ok(contact > 0 && notes > 0);
  assert.ok(notes > contact, "Notes follow the job contact line");
  assert.ok(dates > notes, "install dates follow Notes");
  assert.ok(expenses > notes, "expenses follow Notes");
  assert.ok(add > 0 && handler > 0, "Add note control and handler remain");
});
