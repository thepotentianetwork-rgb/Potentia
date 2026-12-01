/* Partner quote + invoice + payment tools.
 *
 * Reuses the admin invoice/payment/quote-math helpers passed in as deps,
 * after checking the lead is still shared with this partner's team on every
 * call. Never voids or refunds. Partner cannot edit prices or discounts —
 * invoices are built from CRM pricing only.
 */

import { quoteLines } from "./quotelines.js";
import { partnerQuoteEmail, SHEDPRO_FROM, PARTNER_EMAIL_SIGNATORY, NANDO_NOTIFY_BCC } from "./quoteemail.js";
import { sendShedProEmail } from "./shedpromail.js";

const QUOTE_PAGE = "https://www.potentianetwork.com/quote.html";
const DOC_TTL_SEC = 90 * 24 * 3600;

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

function parseDetails(raw) {
  try { return JSON.parse(raw || "{}") || {}; } catch (e) { return {}; }
}

function adjustmentsOf(sub) {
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
  const details = parseDetails(sub.details);
  let bd = null;
  try { bd = quoteLines(details.redline, adjustmentsOf(sub)); } catch (e) { bd = null; }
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

function jsonReq(path, body) {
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
    return quotePreview(env, origin, c, await readBody(request), json, deps);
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

async function readBody(request) {
  try { return await request.json(); } catch (e) { return {}; }
}

async function billingGet(env, origin, customer, json, deps) {
  await ensurePartnerSends(env);
  const { results: subs } = await env.DB.prepare(
    "SELECT id, status, details, adjustments, price_adjustment, adjustment_note, created_at FROM submissions WHERE customer_id = ? ORDER BY created_at DESC, id DESC"
  ).bind(customer.id).all();
  const quotes = (subs || []).map((s) => {
    const { details, bd } = quoteBreakdown(s);
    return {
      submission_id: s.id,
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

async function buildQuoteDraft(env, customer, sub, deps) {
  const { details, bd } = quoteBreakdown(sub);
  const token = await mintQuoteDocToken(env, { submissionId: sub.id, customerId: customer.id });
  const quoteUrl = token ? (QUOTE_PAGE + "?id=" + sub.id + "&doc=" + encodeURIComponent(token)) : null;
  const draft = partnerQuoteEmail({
    customer,
    config: details.config || {},
    totalDue: bd && bd.total != null ? bd.total : null,
    designUrl: designUrlOf(details, deps),
    quoteUrl,
    lines: lineSummary(bd)
  });
  return { draft, details, bd, token, quoteUrl };
}

async function quotePreview(env, origin, customer, body, json, deps) {
  const team = customer.shared_team;
  const sub = await pickSubmission(env, team, customer, body);
  if (!sub) return json({ error: "No submission to quote" }, 400, origin);
  if (!customer.email) return json({ error: "This lead has no email address on file" }, 400, origin);
  const built = await buildQuoteDraft(env, customer, sub, deps);
  if (!built.draft) return json({ error: "This lead has no email address on file" }, 400, origin);
  return json({
    ok: true, preview: true,
    submission_id: sub.id,
    confirm_required: true,
    signatory: PARTNER_EMAIL_SIGNATORY,
    from: SHEDPRO_FROM,
    nando_copied: NANDO_NOTIFY_BCC,
    email: built.draft,
    quote_url: built.quoteUrl,
    total: built.bd ? built.bd.total : null
  }, 200, origin);
}

async function quoteSend(env, origin, customer, body, json, deps, sess, team) {
  if (body.confirm !== true) return json({ error: "confirm required", code: "confirm_required" }, 400, origin);
  const sub = await pickSubmission(env, team, customer, body);
  if (!sub) return json({ error: "No submission to quote" }, 400, origin);
  if (!customer.email) return json({ error: "This lead has no email address on file" }, 400, origin);
  const built = await buildQuoteDraft(env, customer, sub, deps);
  if (!built.draft) return json({ error: "This lead has no email address on file" }, 400, origin);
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
  await logSend(env, {
    customer_id: customer.id, submission_id: sub.id, kind: "quote",
    partner_user_id: sess && sess.uid, partner_name: sess && sess.name, team,
    to_email: built.draft.to, bcc: built.draft.bcc, subject: built.draft.subject,
    signatory: built.draft.signatory, meta: { quote_url: built.quoteUrl }
  });
  return json({
    ok: true,
    submission_id: sub.id,
    status: "quoted",
    signatory: PARTNER_EMAIL_SIGNATORY,
    from: SHEDPRO_FROM,
    nando_copied: NANDO_NOTIFY_BCC,
    sent_to: built.draft.to,
    quote_url: built.quoteUrl
  }, 200, origin);
}

function invoiceBody(customer, body, extra) {
  const out = Object.assign({}, body, extra || {});
  /* Partner cannot invent prices, void, or leave an unsent draft sitting. */
  delete out.replace_voided;
  delete out.lines;
  delete out.amount;
  delete out.discount;
  delete out.adjustments;
  out.draft = false;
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
  const gate = await assertOwnedSubmission(env, customer.shared_team, customer, body);
  if (gate.error) return json({ error: gate.error }, gate.status, origin);
  if (!deps.createInvoice) return json({ error: "Not available" }, 501, origin);
  const req = jsonReq("/admin/invoices", invoiceBody(customer, body, { preview: true }));
  const res = await deps.createInvoice(req, env, origin, { name: "partner:" + (customer.shared_team || "team") });
  const data = await cloneJson(res);
  const status = res.status || (data.error ? 400 : 200);
  if (data && !data.error) {
    data.confirm_required = true;
    data.signatory = PARTNER_EMAIL_SIGNATORY;
    data.from = SHEDPRO_FROM;
    data.nando_copied = NANDO_NOTIFY_BCC;
    data.sent_by_stripe = true;
  }
  return json(data, status, origin);
}

async function invoiceSend(env, origin, customer, body, json, deps, sess, team) {
  if (body.confirm !== true) return json({ error: "confirm required", code: "confirm_required" }, 400, origin);
  const gate = await assertOwnedSubmission(env, team, customer, body);
  if (gate.error) return json({ error: gate.error }, gate.status, origin);
  if (!deps.createInvoice) return json({ error: "Not available" }, 501, origin);
  const req = jsonReq("/admin/invoices", invoiceBody(customer, body, { preview: false, draft: false }));
  const res = await deps.createInvoice(req, env, origin, { name: "partner:" + ((sess && sess.name) || team) });
  const data = await cloneJson(res);
  const status = res.status || (data.error ? 400 : 200);
  if (data && data.ok) {
    await logSend(env, {
      customer_id: customer.id, submission_id: gate.sub.id, kind: "invoice:" + (body.kind || "invoice"),
      partner_user_id: sess && sess.uid, partner_name: sess && sess.name, team,
      to_email: data.sent_to || customer.email, bcc: NANDO_NOTIFY_BCC,
      subject: "invoice " + (body.kind || ""), signatory: PARTNER_EMAIL_SIGNATORY,
      meta: { invoice_id: data.id, hosted_url: data.hosted_url, amount: data.amount, kind: body.kind }
    });
    data.signatory = PARTNER_EMAIL_SIGNATORY;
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
  if (body.submission_id) {
    const sub = await sharedSubmission(env, team, body.submission_id, customer.id);
    if (!sub) return json({ error: "Forbidden" }, 403, origin);
  }
  if (!deps.addPayment) return json({ error: "Not available" }, 501, origin);
  const res = await deps.addPayment(jsonReq("/admin/customers/" + customer.id + "/payments", body), env, origin, customer.id);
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
