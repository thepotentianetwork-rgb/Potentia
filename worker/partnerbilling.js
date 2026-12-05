/* Partner quote + invoice + payment tools.
 *
 * Reuses the admin invoice/payment/quote-math helpers passed in as deps,
 * after checking the lead is still shared with this partner's team on every
 * call. Never voids or refunds. Partner cannot edit prices or discounts —
 * invoices and quotes use CRM standard pricing, automatic rules, and the
 * limited partner incentives in partnerincentives.js (free allow-listed
 * items up to $250 and up to 5% off, with approval beyond those caps).
 * Existing discounts already stored on a quote are kept and shown as-is.
 * The 2.9% cash/check discount may be chosen on an invoice or recorded
 * payment; it is not an incentive and is not counted in the caps. Default
 * pay_by stays card unless cash/check/bank is chosen. PARTNER_ALLOWED_DISCOUNTS
 * (default none) remains the switch for any other discount kinds.
 */

import { quoteLines } from "./quotelines.js";
import { partnerAllowsCashCheck, handlePartnerIncentiveRoutes, ensureAutoLocalJobDiscount } from "./partnerincentives.js";
import { partnerQuoteEmail, SHEDPRO_FROM, PARTNER_EMAIL_SIGNATORY, NANDO_NOTIFY_BCC, quoteLockedBlock, stripLockedLinks, ensureLockedLinks } from "./quoteemail.js";
import { sendShedProEmail } from "./shedpromail.js";
import { closerSignatory, findCloserFor, publicClosers, saveCloser, defaultCloserId, ensureCloserColumns, closersFor, ownSignatory, savedCloserSignatory } from "./closers.js";

const QUOTE_PAGE = "https://www.potentianetwork.com/quote.html";
const DOC_TTL_SEC = 90 * 24 * 3600;

/* Discount kinds a partner may apply on top of standard CRM pricing.
 * Empty means none. Existing discounts already on the quote still apply
 * read-only. Later entries might include "cash" (cash/check/ACH discount). */
export const PARTNER_ALLOWED_DISCOUNTS = Object.freeze([]);

export const PARTNER_INVOICE_KINDS = Object.freeze(["deposit", "balance"]);

const ALWAYS_FORBIDDEN_PRICE_KEYS = Object.freeze([
  "discount", "discounts", "discount_amount", "discount_cents",
  "adjustments", "adjustment", "price_adjustment", "adjustment_note",
  "effective_price", "deposit_rate", "deposit_percent", "deposit_total",
  "promo", "promo_code", "loyalty", "loyalty_discount",
  "copy_adjustments", "copy_from",
  "price", "total", "subtotal", "override", "uplift", "cardUplift",
  "card_uplift", "quoted_price", "quotedPrice", "custom_amount",
  "percent", "rate"
]);
const QUOTE_INVOICE_FORBIDDEN_KEYS = Object.freeze(["amount", "lines", "parts"]);

export function partnerAllowsDiscount(kind) {
  return PARTNER_ALLOWED_DISCOUNTS.indexOf(String(kind || "").toLowerCase()) !== -1;
}

/* Returns the first body field that would let a partner change price or
 * apply a discount they are not allowed to use. surface is "quote",
 * "invoice", or "payment" (payments may set amount, but not discounts). */
export function partnerPriceOverrideField(body, surface) {
  if (!body || typeof body !== "object") return null;
  const keys = surface === "payment"
    ? ALWAYS_FORBIDDEN_PRICE_KEYS
    : ALWAYS_FORBIDDEN_PRICE_KEYS.concat(QUOTE_INVOICE_FORBIDDEN_KEYS);
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(body, key) && body[key] !== undefined) return key;
  }
  if (Object.prototype.hasOwnProperty.call(body, "cash_discount") && body.cash_discount !== undefined) {
    if (body.cash_discount === false || body.cash_discount === "false") return null;
    if (!(partnerAllowsCashCheck() || partnerAllowsDiscount("cash"))) return "cash_discount";
  }
  if (Object.prototype.hasOwnProperty.call(body, "pay_by") && body.pay_by != null && String(body.pay_by) !== "") {
    const v = String(body.pay_by).toLowerCase();
    if (v === "card") return null;
    if ((partnerAllowsCashCheck() || partnerAllowsDiscount("cash")) && (v === "bank" || v === "check" || v === "cash")) return null;
    if (!partnerAllowsDiscount("cash")) return "pay_by";
  }
  return null;
}

function partnerPricingDenied(field, json, origin) {
  return json({
    error: "Partners cannot apply or change discounts or prices. Quotes and invoices use standard CRM pricing. Existing discounts already on the quote are kept as-is.",
    code: "partner_discounts_forbidden",
    field
  }, 403, origin);
}

function partnerKindDenied(json, origin) {
  return json({
    error: "Partners can send a deposit or balance invoice only, at the quote's standard amounts.",
    code: "partner_invoice_kind"
  }, 403, origin);
}

export async function ensurePartnerSends(env) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS partner_sends (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      submission_id INTEGER,
      kind TEXT NOT NULL,
      partner_user_id INTEGER,
      partner_name TEXT,
      team TEXT,
      to_email TEXT,
      bcc TEXT,
      subject TEXT,
      signatory TEXT,
      meta TEXT,
      created_at TEXT NOT NULL
    )`
  ).run();
}

export async function sharedCustomer(env, team, customerId) {
  const id = Number(customerId);
  if (!id || !team) return null;
  return env.DB.prepare(
    "SELECT id, name, email, phone, address, city, state, zip, shared_team, shared_at FROM customers WHERE id = ? AND shared_team = ? AND shared_team IS NOT NULL"
  ).bind(id, team).first();
}

export async function sharedSubmission(env, team, submissionId, customerId) {
  const sid = Number(submissionId);
  if (!sid) return null;
  const row = await env.DB.prepare(
    `SELECT s.id, s.customer_id, s.status, s.details, s.adjustments, s.price_adjustment, s.adjustment_note, s.created_at
     FROM submissions s JOIN customers c ON c.id = s.customer_id
     WHERE s.id = ? AND c.shared_team = ? AND c.shared_team IS NOT NULL`
  ).bind(sid, team).first();
  if (!row) return null;
  if (customerId && Number(row.customer_id) !== Number(customerId)) return null;
  return row;
}

function b64url(bytes) {
  const bin = typeof bytes === "string" ? bytes : String.fromCharCode(...new Uint8Array(bytes));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}
function unb64url(s) {
  const pad = s + "=".repeat((4 - (s.length % 4)) % 4);
  return atob(pad.replace(/-/g, "+").replace(/_/g, "/"));
}

async function hmac(secret, text) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(text));
  return b64url(sig);
}

export async function mintQuoteDocToken(env, { submissionId, customerId }) {
  const secret = env.ADMIN_SESSION_SECRET || env.SHEDPRO_DOC_SECRET;
  if (!secret) return null;
  const payload = { sid: Number(submissionId), cid: Number(customerId), exp: Math.floor(Date.now() / 1000) + DOC_TTL_SEC };
  const body = b64url(JSON.stringify(payload));
  const sig = await hmac(secret, body);
  return body + "." + sig;
}

export async function readQuoteDocToken(env, token) {
  const secret = env.ADMIN_SESSION_SECRET || env.SHEDPRO_DOC_SECRET;
  if (!secret || !token || String(token).indexOf(".") < 0) return null;
  const [body, sig] = String(token).split(".");
  if (!body || !sig) return null;
  const expect = await hmac(secret, body);
  if (expect.length !== sig.length) return null;
  let diff = 0;
  for (let i = 0; i < expect.length; i++) diff |= expect.charCodeAt(i) ^ sig.charCodeAt(i);
  if (diff) return null;
  let payload;
  try { payload = JSON.parse(unb64url(body)); } catch (e) { return null; }
  if (!payload || !payload.sid || !payload.exp || payload.exp < Math.floor(Date.now() / 1000)) return null;
  return payload;
}

function parseSubmissionDetails(raw) {
  try { return JSON.parse(raw || "{}") || {}; } catch (e) { return {}; }
}

function partnerAdjustmentsOf(sub) {
  try {
    if (sub.adjustment_list) return sub.adjustment_list;
    if (sub.adjustments) {
      const a = typeof sub.adjustments === "string" ? JSON.parse(sub.adjustments) : sub.adjustments;
      return a;
    }
  } catch (e) {}
  return [];
}

function quoteBreakdown(sub) {
  const details = parseSubmissionDetails(sub.details);
  let bd = null;
  try { bd = quoteLines(details.redline, partnerAdjustmentsOf(sub)); } catch (e) { bd = null; }
  return { details, bd };
}

function lineSummary(bd) {
  if (!bd || !Array.isArray(bd.rows)) return [];
  return bd.rows.map((r) => ({
    label: r.label || r.name || ("Phase " + r.phase),
    amount: r.total
  }));
}

async function logSend(env, row) {
  await ensurePartnerSends(env);
  await env.DB.prepare(
    `INSERT INTO partner_sends (customer_id, submission_id, kind, partner_user_id, partner_name, team, to_email, bcc, subject, signatory, meta, created_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`
  ).bind(
    row.customer_id, row.submission_id || null, row.kind, row.partner_user_id || null,
    row.partner_name || null, row.team || null, row.to_email || null, row.bcc || NANDO_NOTIFY_BCC,
    row.subject || null, row.signatory || PARTNER_EMAIL_SIGNATORY,
    row.meta ? JSON.stringify(row.meta) : null, new Date().toISOString()
  ).run();
}

export function jsonReq(path, body) {
  return new Request("https://api.test" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {})
  });
}
function getReq(path) {
  return new Request("https://api.test" + path, { method: "GET" });
}

export async function handlePartnerBilling(request, env, origin, path, method, ctx) {
  const { team, sess, json, deps } = ctx;
  const forbidden = () => json({ error: "Forbidden" }, 403, origin);
  if (/\/incentives/.test(path)) {
    const inc = await handlePartnerIncentiveRoutes(request, env, origin, path, method, {
      team, sess, json, sharedCustomer, sharedSubmission, readBody, setPadUpgrade: deps && deps.setPadUpgrade
    });
    if (inc) return inc;
  }

  /* Public, tokenized native quote (no partner session). Used by the email link. */
  if (path === "/portal/quote-doc" && method === "GET") {
    const url = new URL(request.url);
    const token = url.searchParams.get("doc") || url.searchParams.get("token");
    const payload = await readQuoteDocToken(env, token);
    if (!payload) return json({ error: "Not found" }, 404, origin);
    if (!deps.getSubmission) return json({ error: "Not available" }, 501, origin);
    const sub = await env.DB.prepare("SELECT id, customer_id FROM submissions WHERE id = ?").bind(payload.sid).first();
    if (!sub || (payload.cid && Number(sub.customer_id) !== Number(payload.cid))) {
      return json({ error: "Not found" }, 404, origin);
    }
    return deps.getSubmission(request, env, origin, payload.sid);
  }

  const quoteDoc = path.match(/^\/portal\/partner\/quotes\/(\d+)$/);
  if (quoteDoc && method === "GET") {
    const sub = await sharedSubmission(env, team, Number(quoteDoc[1]));
    if (!sub) return forbidden();
    if (!deps.getSubmission) return json({ error: "Not available" }, 501, origin);
    return deps.getSubmission(request, env, origin, sub.id);
  }

  const bill = path.match(/^\/portal\/partner\/leads\/(\d+)\/billing$/);
  if (bill && method === "GET") {
    const c = await sharedCustomer(env, team, Number(bill[1]));
    if (!c) return forbidden();
    return billingGet(env, origin, c, json, deps);
  }

  const qPrev = path.match(/^\/portal\/partner\/leads\/(\d+)\/quote\/preview$/);
  if (qPrev && method === "POST") {
    const c = await sharedCustomer(env, team, Number(qPrev[1]));
    if (!c) return forbidden();
    return quotePreview(env, origin, c, await readBody(request), json, deps, sess);
  }
  const qSend = path.match(/^\/portal\/partner\/leads\/(\d+)\/quote\/send$/);
  if (qSend && method === "POST") {
    const c = await sharedCustomer(env, team, Number(qSend[1]));
    if (!c) return forbidden();
    return quoteSend(env, origin, c, await readBody(request), json, deps, sess, team);
  }

  const invPrev = path.match(/^\/portal\/partner\/leads\/(\d+)\/invoices\/preview$/);
  if (invPrev && method === "POST") {
    const c = await sharedCustomer(env, team, Number(invPrev[1]));
    if (!c) return forbidden();
    return invoicePreview(env, origin, c, await readBody(request), json, deps);
  }
  const invSend = path.match(/^\/portal\/partner\/leads\/(\d+)\/invoices$/);
  if (invSend && method === "POST") {
    const c = await sharedCustomer(env, team, Number(invSend[1]));
    if (!c) return forbidden();
    return invoiceSend(env, origin, c, await readBody(request), json, deps, sess, team);
  }
  const invSync = path.match(/^\/portal\/partner\/leads\/(\d+)\/invoices\/(\d+)\/sync$/);
  if (invSync && method === "POST") {
    const c = await sharedCustomer(env, team, Number(invSync[1]));
    if (!c) return forbidden();
    return invoiceSync(env, origin, c, Number(invSync[2]), json, deps);
  }
  const pay = path.match(/^\/portal\/partner\/leads\/(\d+)\/payments$/);
  if (pay && method === "POST") {
    const c = await sharedCustomer(env, team, Number(pay[1]));
    if (!c) return forbidden();
    return markPaid(env, origin, c, await readBody(request), json, deps, sess, team);
  }
  return null;
}

export async function readBody(request) {
  try { return await request.json(); } catch (e) { return {}; }
}

async function billingGet(env, origin, customer, json, deps) {
  await ensurePartnerSends(env);
  await ensureCloserColumns(env);
  const actor = { kind: "partner", team: customer.shared_team };
  const { results: subs } = await env.DB.prepare(
    "SELECT id, status, details, adjustments, price_adjustment, adjustment_note, created_at, closer, closer_name FROM submissions WHERE customer_id = ? ORDER BY created_at DESC, id DESC"
  ).bind(customer.id).all();
  const list = subs || [];
  for (const s of list) await ensureAutoLocalJobDiscount(env, customer, s);
  const closerDefault = await defaultCloserId(env, actor, null, customer.id);
  const quotes = list.map((s) => {
    const { details, bd } = quoteBreakdown(s);
    return {
      submission_id: s.id,
      closer: s.closer || null,
      closer_name: s.closer_name || null,
      status: s.status || "new",
      created_at: s.created_at,
      total: bd ? bd.total : null,
      deposit_total: bd ? bd.depositTotal : null,
      summary: (bd && bd.rows) ? bd.rows.map((r) => r.label || r.name).filter(Boolean) : [],
      lines: lineSummary(bd),
      design_url: details && details.permalink ? details.permalink : null,
      quote_path: "quote.html?id=" + s.id + "&portal=partner",
      billable: !!(bd && bd.rows && bd.rows.length)
    };
  });
  let invoices = { invoices: [] }, balances = {};
  if (deps.listInvoices) {
    const r = await deps.listInvoices(getReq("/admin/customers/" + customer.id + "/invoices"), env, origin, customer.id);
    invoices = await cloneJson(r);
  }
  if (deps.customerBalances) {
    const r = await deps.customerBalances(getReq("/admin/customers/" + customer.id + "/balances"), env, origin, customer.id);
    balances = await cloneJson(r);
  }
  const hidden = new Set(["void", "refunded", "refund", "draft_failed"]);
  const shown = (invoices.invoices || []).filter((i) => !hidden.has(String(i.status || "").toLowerCase()));
  return json({
    ok: true,
    customer: { id: customer.id, name: customer.name, email: customer.email || null },
    from: SHEDPRO_FROM,
    signatory: PARTNER_EMAIL_SIGNATORY,
    closers: publicClosers(actor),
    closer_default: closerDefault,
    nando_copied: NANDO_NOTIFY_BCC,
    quotes,
    invoices: shown,
    balances
  }, 200, origin);
}

async function cloneJson(res) {
  try { return await res.clone().json(); } catch (e) {
    try { return await res.json(); } catch (e2) { return {}; }
  }
}

async function pickSubmission(env, team, customer, body) {
  const sid = Number(body.submission_id || body.id);
  if (sid) return sharedSubmission(env, team, sid, customer.id);
  const latest = await env.DB.prepare(
    "SELECT id FROM submissions WHERE customer_id = ? ORDER BY created_at DESC, id DESC LIMIT 1"
  ).bind(customer.id).first();
  if (!latest) return null;
  return sharedSubmission(env, team, latest.id, customer.id);
}

function designUrlOf(details, deps) {
  if (deps && deps.designLinkFor) {
    try { return deps.designLinkFor(details) || null; } catch (e) {}
  }
  return details && details.permalink ? details.permalink : null;
}

async function buildQuoteDraft(env, customer, sub, deps, signatory) {
  await ensureAutoLocalJobDiscount(env, customer, sub);
  const { details, bd } = quoteBreakdown(sub);
  const token = await mintQuoteDocToken(env, { submissionId: sub.id, customerId: customer.id });
  const quoteUrl = token ? (QUOTE_PAGE + "?id=" + sub.id + "&doc=" + encodeURIComponent(token)) : null;
  const designUrl = designUrlOf(details, deps);
  const draft = partnerQuoteEmail({
    customer,
    config: details.config || {},
    totalDue: bd && bd.total != null ? bd.total : null,
    designUrl,
    quoteUrl,
    lines: lineSummary(bd),
    signatory
  });
  return { draft, details, bd, token, quoteUrl, designUrl };
}

/* The closer the body names, if this actor may pick them. Required before a
   quote email can be previewed or sent. */
function pickedCloser(actor, body) {
  return findCloserFor(actor, body && body.closer);
}
/* { closer, signatory } for this send, or null when a pick is required and
   missing. A team with no closers on the list skips the picker: signed with
   the rep's own first name, nothing stored. */
function resolveSigner(actor, body, sess) {
  if (!closersFor(actor).length) return { closer: null, signatory: ownSignatory(sess && sess.name) };
  const closer = pickedCloser(actor, body);
  return closer ? { closer, signatory: closerSignatory(closer) } : null;
}
function closerRequired(json, origin, actor, body) {
  const given = body && body.closer != null && String(body.closer).trim() !== "";
  return json({
    error: given
      ? "That person is not on the list of closers for this team. Pick who worked with this customer."
      : "Pick who worked with this customer before sending the quote.",
    code: "closer_required",
    closers: publicClosers(actor)
  }, 400, origin);
}

/* ADMIN MAILER TEST. Sends one sample partner-style quote email to
   info@shedpro-utah.com ONLY (the recipient is fixed here, never read from
   the request). Optionally uses a real quote's numbers and a real tokenized
   quote link so the links in it can be clicked. Writes nothing: no status
   change, no send log, no adjustments. */
export async function sendMailerTest(env, origin, submissionId, json, deps, editsBody) {
  const edited = readQuoteEdits(editsBody || {});
  if (edited.error) return json({ error: edited.error, code: edited.code }, 400, origin);
  const sid = Number(submissionId);
  const sub = sid ? await env.DB.prepare("SELECT id, status, details, adjustments, price_adjustment, adjustment_note, customer_id FROM submissions WHERE id = ?").bind(sid).first() : null;
  const { details, bd } = sub ? quoteBreakdown(sub) : { details: { config: { w: 12, l: 20, style: "gable" } }, bd: null };
  const token = sub ? await mintQuoteDocToken(env, { submissionId: sub.id, customerId: sub.customer_id }) : null;
  const quoteUrl = token ? (QUOTE_PAGE + "?id=" + sub.id + "&doc=" + encodeURIComponent(token)) : null;
  const draft = partnerQuoteEmail({
    customer: { name: "Test", email: SHEDPRO_FROM },
    config: details.config || {},
    totalDue: bd && bd.total != null ? bd.total : null,
    designUrl: designUrlOf(details, deps),
    quoteUrl,
    lines: lineSummary(bd),
    signatory: ownSignatory("Fernando")
  });
  draft.to = SHEDPRO_FROM;
  if (edited.edits && edited.edits.subject) draft.subject = edited.edits.subject;
  if (edited.edits && edited.edits.message) draft.body = edited.edits.message;
  draft.subject = "[TEST] " + draft.subject;
  draft.body = "This is a mailer test sent to info@shedpro-utah.com only. No customer was emailed and no quote was changed.\n\n" + draft.body;
  const designUrl = designUrlOf(details, deps);
  draft.body = ensureLockedLinks(draft.body, { quoteUrl, designUrl, signatory: draft.signatory });
  const sent = await sendShedProEmail(env, draft);
  return json({ ok: !!(sent && sent.ok), sent_to: draft.to, bcc: draft.bcc, subject: draft.subject, quote_url: quoteUrl, design_url: designUrl, result: sent }, sent && sent.ok ? 200 : 503, origin);
}

/* The sender may edit the Subject and the message before the quote goes out.
   Only those two are taken from the request: To (the customer on file), From
   and BCC are always set here. The text is plain; shedpromail.js escapes it
   into the HTML copy, so nothing typed can inject markup. */
export const QUOTE_SUBJECT_MAX = 200;
export const QUOTE_MESSAGE_MAX = 8000;
export function readQuoteEdits(body) {
  const hasSubject = body && body.subject != null;
  const hasMessage = body && body.message != null;
  if (!hasSubject && !hasMessage) return { edits: null };
  const out = {};
  if (hasSubject) {
    const subject = String(body.subject).replace(/[\r\n]+/g, " ").trim();
    if (!subject) return { error: "The subject can't be empty.", code: "subject_required" };
    if (subject.length > QUOTE_SUBJECT_MAX) return { error: "The subject is too long (" + QUOTE_SUBJECT_MAX + " characters max).", code: "subject_too_long" };
    out.subject = subject;
  }
  if (hasMessage) {
    const message = String(body.message).replace(/\r\n?/g, "\n").replace(/\u0000/g, "").trim();
    if (!message) return { error: "The message can't be empty.", code: "message_required" };
    if (message.length > QUOTE_MESSAGE_MAX) return { error: "The message is too long (" + QUOTE_MESSAGE_MAX + " characters max).", code: "message_too_long" };
    out.message = message;
  }
  return { edits: out };
}

async function quotePreview(env, origin, customer, body, json, deps, sess) {
  const blocked = partnerPriceOverrideField(body, "quote");
  if (blocked) return partnerPricingDenied(blocked, json, origin);
  const team = customer.shared_team;
  const sub = await pickSubmission(env, team, customer, body);
  if (!sub) return json({ error: "No submission to quote" }, 400, origin);
  if (!customer.email) return json({ error: "This lead has no email address on file" }, 400, origin);
  const actor = { kind: "partner", team };
  const signer = resolveSigner(actor, body, sess);
  if (!signer) return closerRequired(json, origin, actor, body);
  const closer = signer.closer;
  const built = await buildQuoteDraft(env, customer, sub, deps, signer.signatory);
  if (!built.draft) return json({ error: "This lead has no email address on file" }, 400, origin);
  const locked = quoteLockedBlock({ quoteUrl: built.quoteUrl, designUrl: built.designUrl });
  const email = Object.assign({}, built.draft, {
    body: stripLockedLinks(built.draft.body, { quoteUrl: built.quoteUrl, designUrl: built.designUrl })
  });
  return json({
    ok: true, preview: true,
    submission_id: sub.id,
    confirm_required: true,
    closer: closer ? closer.id : null,
    signatory: built.draft.signatory,
    from: SHEDPRO_FROM,
    nando_copied: NANDO_NOTIFY_BCC,
    email,
    always_included: locked,
    quote_url: built.quoteUrl,
    design_url: built.designUrl || null,
    total: built.bd ? built.bd.total : null
  }, 200, origin);
}

async function quoteSend(env, origin, customer, body, json, deps, sess, team) {
  if (body.confirm !== true) return json({ error: "confirm required", code: "confirm_required" }, 400, origin);
  const blocked = partnerPriceOverrideField(body, "quote");
  if (blocked) return partnerPricingDenied(blocked, json, origin);
  const sub = await pickSubmission(env, team, customer, body);
  if (!sub) return json({ error: "No submission to quote" }, 400, origin);
  if (!customer.email) return json({ error: "This lead has no email address on file" }, 400, origin);
  const actor = { kind: "partner", team };
  const signer = resolveSigner(actor, body, sess);
  if (!signer) return closerRequired(json, origin, actor, body);
  const closer = signer.closer;
  const edited = readQuoteEdits(body);
  if (edited.error) return json({ error: edited.error, code: edited.code }, 400, origin);
  const built = await buildQuoteDraft(env, customer, sub, deps, signer.signatory);
  if (!built.draft) return json({ error: "This lead has no email address on file" }, 400, origin);
  if (edited.edits) {
    if (edited.edits.subject) built.draft.subject = edited.edits.subject;
    if (edited.edits.message) built.draft.body = edited.edits.message;
  }
  /* Official links come from this quote, never from the request. Inserted
     even when the closer deleted them from the message. Same URL already
     in the body is left alone (no duplicate). */
  built.draft.body = ensureLockedLinks(built.draft.body, {
    quoteUrl: built.quoteUrl,
    designUrl: built.designUrl,
    signatory: built.draft.signatory
  });
  const sent = await sendShedProEmail(env, built.draft);
  if (!sent || !sent.ok) {
    return json({
      ok: false,
      error: (sent && sent.error) || "mailer_unconfigured",
      code: "mailer_unconfigured",
      preview: built.draft
    }, 503, origin);
  }
  if (sub.status === "new" || sub.status === "contacted") {
    await env.DB.prepare("UPDATE submissions SET status = ? WHERE id = ? AND customer_id = ?")
      .bind("quoted", sub.id, customer.id).run();
  }
  /* The closer is recorded only once the email really went out, so the quote
     record never names someone for a send that did not happen. */
  if (closer) await saveCloser(env, actor, sub.id, closer.id);
  await logSend(env, {
    customer_id: customer.id, submission_id: sub.id, kind: "quote",
    partner_user_id: sess && sess.uid, partner_name: sess && sess.name, team,
    to_email: built.draft.to, bcc: built.draft.bcc, subject: built.draft.subject,
    signatory: built.draft.signatory, meta: { quote_url: built.quoteUrl, closer: closer ? closer.id : null, closer_name: closer ? closer.name : null, edited: !!edited.edits }
  });
  return json({
    ok: true,
    submission_id: sub.id,
    status: "quoted",
    closer: closer ? closer.id : null,
    closer_name: closer ? closer.name : null,
    signatory: built.draft.signatory,
    from: SHEDPRO_FROM,
    nando_copied: NANDO_NOTIFY_BCC,
    sent_to: built.draft.to,
    subject: built.draft.subject,
    edited: !!edited.edits,
    quote_url: built.quoteUrl
  }, 200, origin);
}

function invoiceBody(customer, body, extra) {
  /* Allow-list only. Denylisting a few price keys was not enough: createInvoice
     defaults pay_by to "bank" whenever a cash/check discount is available, which
     would apply that discount on a partner send that never mentioned it. */
  const kind = String(body.kind || "").toLowerCase();
  const out = {
    submission_id: Number(body.submission_id),
    kind,
    draft: false
  };
  if (body.due_date != null && body.due_date !== "") out.due_date = body.due_date;
  if (body.note != null && String(body.note).trim()) out.note = body.note;
  if (partnerAllowsCashCheck() || partnerAllowsDiscount("cash")) {
    const v = String(body.pay_by || "card").toLowerCase();
    out.pay_by = (v === "bank" || v === "check" || v === "cash") ? "bank" : "card";
  } else {
    out.pay_by = "card";
  }
  return Object.assign(out, extra || {});
}

function sanitizeInvoiceResult(data) {
  if (!data || typeof data !== "object") return data;
  if (!(partnerAllowsCashCheck() || partnerAllowsDiscount("cash"))) {
    delete data.cash_discount;
    if (data.pay_by && String(data.pay_by).toLowerCase() !== "card") data.pay_by = "card";
  }
  return data;
}

function paymentBody(body) {
  const out = {
    amount: body.amount,
    method: body.method,
    note: body.note,
    paid_at: body.paid_at,
    submission_id: body.submission_id,
    confirm: body.confirm
  };
  if (body.phase !== undefined) out.phase = body.phase;
  if (partnerAllowsCashCheck() || partnerAllowsDiscount("cash")) {
    const method = String(body.method || "").toLowerCase();
    if (method === "card") out.cash_discount = false;
    else if (body.cash_discount !== undefined) out.cash_discount = body.cash_discount;
  } else {
    out.cash_discount = false;
  }
  return out;
}

async function assertOwnedSubmission(env, team, customer, body) {
  const sid = Number(body.submission_id);
  if (!sid) return { error: "submission_id required", status: 400 };
  const sub = await sharedSubmission(env, team, sid, customer.id);
  if (!sub) return { error: "Forbidden", status: 403 };
  if (Array.isArray(body.builds)) {
    for (const b of body.builds) {
      const other = await sharedSubmission(env, team, Number(b), customer.id);
      if (!other) return { error: "Forbidden", status: 403 };
    }
  }
  return { sub };
}

async function invoicePreview(env, origin, customer, body, json, deps) {
  const kind = String(body.kind || "").toLowerCase();
  if (!PARTNER_INVOICE_KINDS.includes(kind)) return partnerKindDenied(json, origin);
  const blocked = partnerPriceOverrideField(body, "invoice");
  if (blocked) return partnerPricingDenied(blocked, json, origin);
  const gate = await assertOwnedSubmission(env, customer.shared_team, customer, body);
  if (gate.error) return json({ error: gate.error }, gate.status, origin);
  if (gate.sub) await ensureAutoLocalJobDiscount(env, customer, gate.sub);
  if (!deps.createInvoice) return json({ error: "Not available" }, 501, origin);
  const req = jsonReq("/admin/invoices", invoiceBody(customer, body, { preview: true }));
  const res = await deps.createInvoice(req, env, origin, { name: "partner:" + (customer.shared_team || "team") });
  const data = await cloneJson(res);
  const status = res.status || (data.error ? 400 : 200);
  if (data && !data.error) {
    sanitizeInvoiceResult(data);
    data.confirm_required = true;
    data.signatory = await savedCloserSignatory(env, gate.sub && gate.sub.id, PARTNER_EMAIL_SIGNATORY);
    data.from = SHEDPRO_FROM;
    data.nando_copied = NANDO_NOTIFY_BCC;
    data.sent_by_stripe = true;
  }
  return json(data, status, origin);
}

async function invoiceSend(env, origin, customer, body, json, deps, sess, team) {
  if (body.confirm !== true) return json({ error: "confirm required", code: "confirm_required" }, 400, origin);
  const kind = String(body.kind || "").toLowerCase();
  if (!PARTNER_INVOICE_KINDS.includes(kind)) return partnerKindDenied(json, origin);
  const blocked = partnerPriceOverrideField(body, "invoice");
  if (blocked) return partnerPricingDenied(blocked, json, origin);
  const gate = await assertOwnedSubmission(env, team, customer, body);
  if (gate.error) return json({ error: gate.error }, gate.status, origin);
  if (gate.sub) await ensureAutoLocalJobDiscount(env, customer, gate.sub);
  if (!deps.createInvoice) return json({ error: "Not available" }, 501, origin);
  const req = jsonReq("/admin/invoices", invoiceBody(customer, body, { preview: false, draft: false }));
  const res = await deps.createInvoice(req, env, origin, { name: "partner:" + ((sess && sess.name) || team) });
  const data = await cloneJson(res);
  const status = res.status || (data.error ? 400 : 200);
  if (data && data.ok) {
    sanitizeInvoiceResult(data);
    const invSignatory = await savedCloserSignatory(env, gate.sub && gate.sub.id, PARTNER_EMAIL_SIGNATORY);
    await logSend(env, {
      customer_id: customer.id, submission_id: gate.sub.id, kind: "invoice:" + (body.kind || "invoice"),
      partner_user_id: sess && sess.uid, partner_name: sess && sess.name, team,
      to_email: data.sent_to || customer.email, bcc: NANDO_NOTIFY_BCC,
      subject: "invoice " + (body.kind || ""), signatory: invSignatory,
      meta: { invoice_id: data.id, hosted_url: data.hosted_url, amount: data.amount, kind: body.kind }
    });
    data.signatory = invSignatory;
    data.from = SHEDPRO_FROM;
    data.nando_copied = NANDO_NOTIFY_BCC;
    data.sent_by_stripe = true;
  }
  return json(data, status, origin);
}

async function invoiceSync(env, origin, customer, invoiceId, json, deps) {
  const row = await env.DB.prepare("SELECT id, customer_id FROM invoices WHERE id = ?").bind(invoiceId).first();
  if (!row || Number(row.customer_id) !== Number(customer.id)) return json({ error: "Forbidden" }, 403, origin);
  if (!deps.syncInvoice) return json({ error: "Not available" }, 501, origin);
  return deps.syncInvoice(jsonReq("/admin/invoices/" + invoiceId + "/sync", {}), env, origin, invoiceId);
}

async function markPaid(env, origin, customer, body, json, deps, sess, team) {
  if (body.confirm !== true) return json({ error: "confirm required", code: "confirm_required" }, 400, origin);
  const blocked = partnerPriceOverrideField(body, "payment");
  if (blocked) return partnerPricingDenied(blocked, json, origin);
  if (body.submission_id) {
    const sub = await sharedSubmission(env, team, body.submission_id, customer.id);
    if (!sub) return json({ error: "Forbidden" }, 403, origin);
  }
  if (!deps.addPayment) return json({ error: "Not available" }, 501, origin);
  const res = await deps.addPayment(jsonReq("/admin/customers/" + customer.id + "/payments", paymentBody(body)), env, origin, customer.id);
  const data = await cloneJson(res);
  const status = res.status || (data.error ? 400 : 200);
  if (data && data.ok) {
    await logSend(env, {
      customer_id: customer.id, submission_id: body.submission_id || null, kind: "payment",
      partner_user_id: sess && sess.uid, partner_name: sess && sess.name, team,
      to_email: customer.email, bcc: NANDO_NOTIFY_BCC,
      subject: "payment recorded", signatory: PARTNER_EMAIL_SIGNATORY,
      meta: { amount: body.amount, method: body.method }
    });
  }
  return json(data, status, origin);
}
