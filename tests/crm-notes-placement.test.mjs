/* Notes placement: customer info, then Customer Notes (what they
 * wrote/asked), then the team Notes + add-note form, then work-order
 * info, then history / calls / billing.
 * Run: node --test tests/crm-notes-placement.test.mjs
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

test("admin-customer.html: Customer Notes under info, team Notes next, then quotes and history", () => {
  const html = fs.readFileSync(path.join(root, "admin-customer.html"), "utf8");
  const info = html.indexOf('class="info-grid"');
  const cust = html.indexOf('id="customer-notes-section"');
  const notes = html.indexOf('id="notes-section"');
  const form = html.indexOf('id="note-form"');
  const quotes = html.indexOf('id="focus-builds"');
  const history = html.indexOf('id="history-section"');
  const calls = html.indexOf(">Call Log<");
  const payments = html.indexOf(">Payments<");
  assert.ok(info > 0 && cust > 0 && notes > 0 && form > 0);
  assert.ok(cust > info, "Customer Notes should follow the info grid");
  assert.ok(notes > cust, "team Notes should follow Customer Notes");
  assert.ok(form > notes, "Add Note form stays inside the Notes section");
  assert.ok(quotes > notes, "quotes/current design should follow Notes");
  assert.ok(history > notes && calls > notes && payments > notes);
  assert.equal((html.match(/id="note-form"/g) || []).length, 1);
  assert.match(html, /document\.getElementById\('note-form'\)\.addEventListener\('submit'/);
  assert.match(html, /id="customer-notes-list"/);
  assert.match(html, /renderCustomerNotesSection/);
  assert.match(html, /<h2>Customer Notes<\/h2>/);
  assert.match(html, /<h2>Team Notes<\/h2>/);
  assert.doesNotMatch(html, /id="notes-section"[\s\S]{0,200}<h2>Notes<\/h2>/);
});

test("portal-partner-lead.html: Customer Notes under info, team Notes next, then design and history", () => {
  const html = fs.readFileSync(path.join(root, "portal-partner-lead.html"), "utf8");
  const info = html.indexOf('class="info-grid"');
  const cust = html.indexOf('id="customer-notes-section"');
  const notes = html.indexOf('id="notes-section"');
  const form = html.indexOf('id="note-form"');
  const quotes = html.indexOf('id="focus-builds"');
  const history = html.indexOf('id="history-section"');
  const calls = html.indexOf(">Call Log<");
  assert.ok(info > 0 && cust > 0 && notes > 0);
  assert.ok(cust > info);
  assert.ok(notes > cust);
  assert.ok(form > notes);
  assert.ok(quotes > notes && history > notes && calls > notes);
  assert.match(html, /id="notes-list"/);
  assert.match(html, /id="customer-notes-list"/);
  assert.match(html, /renderCustomerNotesSection/);
  assert.match(html, /Requested a call back/);
  assert.match(html, /<h2>Customer Notes<\/h2>/);
  assert.match(html, /<h2>Team Notes<\/h2>/);
  assert.doesNotMatch(html, /id="notes-section"[\s\S]{0,200}<h2>Notes<\/h2>/);
});

test("crm-client.html: customer-origin blocks under Details, team Notes next, then work and billing", () => {
  const html = fs.readFileSync(path.join(root, "crm-client.html"), "utf8");
  const details = html.indexOf("<h3>Details</h3>");
  const inquiry = html.indexOf('id="inquiry-section"');
  const intake = html.indexOf("<h3>Onboarding Sheet</h3>");
  const notes = html.indexOf('id="notes-section"');
  const form = html.indexOf('id="note-form"');
  const work = html.indexOf("Work &amp; Edit Requests");
  const calls = html.indexOf("<h3>Call Log</h3>");
  const payments = html.indexOf("<h3>Payments</h3>");
  assert.ok(details > 0 && notes > details);
  assert.ok(inquiry > details && inquiry < notes, "Original Inquiry is a customer-origin block above team Notes");
  assert.ok(intake > details && intake < notes, "Onboarding Sheet is a customer-origin block above team Notes");
  assert.ok(form > notes);
  assert.ok(work > notes && calls > notes && payments > notes);
  assert.equal((html.match(/id="note-form"/g) || []).length, 1);
  assert.match(html, /el\('note-form'\)\.addEventListener\('submit'/);
  assert.match(html, /<h3>Team Notes<\/h3>/);
  assert.doesNotMatch(html, /id="notes-section"[\s\S]{0,80}<h3>Notes<\/h3>/);
});

test("portal-builder.html: contact, Customer Notes, team Notes + add-note, then work order info", () => {
  const html = fs.readFileSync(path.join(root, "portal-builder.html"), "utf8");
  const jbody = html.indexOf('<div class="jbody">');
  const contact = html.indexOf("j.address", jbody);
  const cust = html.indexOf("Customer Notes", jbody);
  const notes = html.indexOf(">Team Notes</p>", jbody);
  const add = html.indexOf("data-note", jbody);
  const spec = html.indexOf("j.spec&&j.spec.length", jbody);
  const quoteBtn = html.indexOf("Open quote / shop order", jbody);
  const dates = html.indexOf("Shop &amp; install dates", jbody);
  const expenses = html.indexOf(">Expenses</p>", jbody);
  const handler = html.indexOf("querySelector('[data-note]').onclick");
  assert.ok(jbody > 0 && contact > 0 && cust > 0 && notes > 0);
  assert.ok(cust > contact, "Customer Notes follow the job contact line");
  assert.ok(notes > cust, "team Notes follow Customer Notes");
  assert.ok(add > notes, "Add note control stays with team Notes");
  assert.ok(spec > notes && quoteBtn > notes, "build spec and quote follow Notes");
  assert.ok(dates > notes, "install dates follow Notes");
  assert.ok(expenses > dates, "expenses follow dates");
  assert.ok(handler > 0, "Add note handler remains");
  assert.match(html, /j\.customer_notes/);
  assert.match(html, /j\.consult_question/);
  assert.match(html, /n\.role==='customer'/);
  assert.match(html, /n\.role!=='customer'/);
  assert.equal((html.match(/data-note/g) || []).length, 2); // button attr + handler selector
  assert.match(html, />Customer Notes<\/p>/);
  assert.match(html, />Team Notes<\/p>/);
  assert.doesNotMatch(html, />Notes<\/p><div class="row"><textarea data-nt/);
});
