/* Partner CRM parity helpers — the sales-side tools on a shared lead
 * (notes edit/delete, call delete, choose quote, customer notes, install
 * scheduling, scoped activity). Every call re-checks the share. Pricing
 * adjustments, customer delete, void/refund, and admin settings stay out.
 */

import { sharedCustomer, sharedSubmission, partnerPriceOverrideField } from "./partnerbilling.js";

export async function handlePartnerCrm(request, env, origin, path, method, ctx) {
  const { team, sess, json, deps } = ctx;
  const forbidden = () => json({ error: "Forbidden" }, 403, origin);

  if (path === "/portal/partner/activity" && method === "GET") {
    const url = new URL(request.url);
    const out = await listPartnerActivity(env, team, { limit: url.searchParams.get("limit") });
    return json(out, 200, origin);
  }

  const noteEdits = path.match(/^\/portal\/partner\/leads\/(\d+)\/note-edits$/);
  if (noteEdits && method === "GET") {
    const c = await sharedCustomer(env, team, Number(noteEdits[1]));
    if (!c) return forbidden();
    if (!deps.listNoteEdits) return json({ error: "Not available" }, 501, origin);
    const r = await deps.listNoteEdits(env, c.id);
    return json(r.body || r, r.status || 200, origin);
  }

  const noteM = path.match(/^\/portal\/partner\/notes\/(\d+)$/);
  if (noteM && (method === "POST" || method === "DELETE")) {
    const noteId = Number(noteM[1]);
    const owned = await noteOnSharedLead(env, team, noteId);
    if (!owned) return forbidden();
    const body = await readBody(request);
    if (!body.editor) body.editor = (sess && sess.name) || "partner";
    if (method === "POST") {
      if (!deps.editCrmNote) return json({ error: "Not available" }, 501, origin);
      const r = await deps.editCrmNote(env, noteId, body);
      return json(r.body || r, r.status || 200, origin);
    }
    if (!deps.deleteCrmNote) return json({ error: "Not available" }, 501, origin);
    const r = await deps.deleteCrmNote(env, noteId, body);
    return json(r.body || r, r.status || 200, origin);
  }

  const callM = path.match(/^\/portal\/partner\/calls\/(\d+)$/);
  if (callM && method === "DELETE") {
    const callId = Number(callM[1]);
    const owned = await callOnSharedLead(env, team, callId);
    if (!owned) return forbidden();
    if (!deps.deleteCall) return json({ error: "Not available" }, 501, origin);
    return deps.deleteCall(request, env, origin, callId);
  }

  const subM = path.match(/^\/portal\/partner\/submissions\/(\d+)\/(choose|customer-notes|installs|plan|undelay)$/);
  if (subM && method === "POST") {
    const sub = await sharedSubmission(env, team, Number(subM[1]));
    if (!sub) return forbidden();
    const action = subM[2];
    const body = await readBody(request);
    if (action === "choose") {
      if (!deps.chooseQuote) return json({ error: "Not available" }, 501, origin);
      const r = await deps.chooseQuote(env, sub.id, body);
      return json(r.body || r, r.status || 200, origin);
    }
    if (action === "customer-notes") {
      if (!deps.editCustomerNotes) return json({ error: "Not available" }, 501, origin);
      const blocked = partnerPriceOverrideField(body, "quote");
      if (blocked) return json({
        error: "Partners cannot apply or change discounts or prices. Quotes and invoices use standard CRM pricing. Existing discounts already on the quote are kept as-is.",
        code: "partner_discounts_forbidden",
        field: blocked
      }, 403, origin);
      if (!body.editor) body.editor = (sess && sess.name) || "partner";
      const r = await deps.editCustomerNotes(env, sub.id, body);
      return json(r.body || r, r.status || 200, origin);
    }
    if (action === "installs") {
      if (!deps.addInstall) return json({ error: "Not available" }, 501, origin);
      const req = jsonReq("/admin/submissions/" + sub.id + "/installs", body);
      return deps.addInstall(req, env, origin, sub.id);
    }
    if (action === "plan") {
      if (!deps.planBuild) return json({ error: "Not available" }, 501, origin);
      const req = jsonReq("/admin/submissions/" + sub.id + "/plan", body);
      return deps.planBuild(req, env, origin, sub.id);
    }
    if (action === "undelay") {
      if (!deps.clearDelay) return json({ error: "Not available" }, 501, origin);
      const out = await deps.clearDelay(env, sub.id, Number(body.note_id), (sess && sess.name) || "partner", "partner");
      return json(out.error ? out : { ok: true, ...out }, out.error ? 400 : 200, origin);
    }
  }

  const instM = path.match(/^\/portal\/partner\/installs\/(\d+)(?:\/(edit|done))?$/);
  if (instM) {
    const instId = Number(instM[1]);
    const owned = await installOnSharedLead(env, team, instId);
    if (!owned) return forbidden();
    const action = instM[2] || (method === "DELETE" ? "delete" : null);
    if (action === "edit" && method === "POST") {
      if (!deps.editInstall) return json({ error: "Not available" }, 501, origin);
      const b = await readBody(request);
      const out = await deps.editInstall(env, {
        installId: instId, date: b.date, days: b.days, reason: b.reason, delay: !!b.delay,
        author: (sess && sess.name) || "partner", role: "partner"
      });
      return json(out.error ? out : { ok: true, ...out }, out.error ? 400 : 200, origin);
    }
    if (action === "done" && method === "POST") {
      if (!deps.installDone) return json({ error: "Not available" }, 501, origin);
      return deps.installDone(request, env, origin, instId);
    }
    if (action === "delete" && method === "DELETE") {
      if (!deps.deleteInstall) return json({ error: "Not available" }, 501, origin);
      return deps.deleteInstall(request, env, origin, instId);
    }
  }

  return null;
}

async function noteOnSharedLead(env, team, noteId) {
  if (!noteId || !team) return null;
  try {
    return await env.DB.prepare(
      "SELECT n.id, n.customer_id FROM notes n JOIN customers c ON c.id = n.customer_id WHERE n.id = ? AND c.shared_team = ? AND c.shared_team IS NOT NULL"
    ).bind(noteId, team).first();
  } catch (e) { return null; }
}

async function callOnSharedLead(env, team, callId) {
  if (!callId || !team) return null;
  try {
    return await env.DB.prepare(
      "SELECT k.id, k.customer_id FROM calls k JOIN customers c ON c.id = k.customer_id WHERE k.id = ? AND c.shared_team = ? AND c.shared_team IS NOT NULL"
    ).bind(callId, team).first();
  } catch (e) { return null; }
}

async function installOnSharedLead(env, team, installId) {
  if (!installId || !team) return null;
  try {
    return await env.DB.prepare(
      `SELECT i.id, s.customer_id, s.id AS submission_id
       FROM installs i JOIN submissions s ON s.id = i.submission_id
       JOIN customers c ON c.id = s.customer_id
       WHERE i.id = ? AND c.shared_team = ? AND c.shared_team IS NOT NULL`
    ).bind(installId, team).first();
  } catch (e) { return null; }
}

async function readBody(request) {
  try { return await request.json(); } catch (e) { return {}; }
}
function jsonReq(path, body) {
  return new Request("https://api.test" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {})
  });
}
async function cloneJson(res) {
  try { return await res.clone().json(); } catch (e) {
    try { return await res.json(); } catch (e2) { return {}; }
  }
}

/** Scoped activity for one partner team — same event shape as admin. */
export async function listPartnerActivity(env, team, { limit = 60 } = {}) {
  const cap = Math.min(Math.max(Number(limit) || 60, 1), 200);
  const run = async (sql, ...args) => {
    try { return await env.DB.prepare(sql).bind(...args).all(); }
    catch (e) { return { results: [] }; }
  };
  const [pays, invs, subs] = await Promise.all([
    run(
      `SELECT p.id, p.amount, p.method, p.note, p.paid_at, p.created_at, p.submission_id,
              c.id AS customer_id, c.name AS customer_name
       FROM payments p JOIN customers c ON p.customer_id = c.id
       WHERE c.shared_team = ? AND c.shared_team IS NOT NULL
       ORDER BY p.paid_at DESC, p.id DESC LIMIT ?`,
      team, cap),
    run(
      `SELECT i.id, i.kind, i.amount, i.status, i.created_at, i.paid_at, i.hosted_url,
              i.submission_id, c.id AS customer_id, c.name AS customer_name
       FROM invoices i JOIN customers c ON i.customer_id = c.id
       WHERE c.shared_team = ? AND c.shared_team IS NOT NULL
         AND i.status NOT IN ('void','refunded','draft_failed')
       ORDER BY i.created_at DESC, i.id DESC LIMIT ?`,
      team, cap),
    run(
      `SELECT s.id, s.details, s.created_at, s.status,
              c.id AS customer_id, c.name AS customer_name
       FROM submissions s JOIN customers c ON s.customer_id = c.id
       WHERE c.shared_team = ? AND c.shared_team IS NOT NULL
       ORDER BY s.created_at DESC, s.id DESC LIMIT ?`,
      team, cap)
  ]);
  const events = [];
  const at = (t) => String(t || "");
  (pays.results || []).forEach((p) => {
    events.push({
      kind: "payment", at: at(p.paid_at || p.created_at), id: "pay:" + p.id,
      customer_id: p.customer_id, customer_name: p.customer_name,
      submission_id: p.submission_id, amount: Number(p.amount),
      method: p.method, note: p.note || null
    });
  });
  (invs.results || []).forEach((i) => {
    events.push({
      kind: "invoice_sent", at: at(i.created_at), id: "inv:" + i.id,
      customer_id: i.customer_id, customer_name: i.customer_name,
      submission_id: i.submission_id, amount: Number(i.amount),
      invoice_kind: i.kind, status: i.status, hosted_url: i.hosted_url || null
    });
  });
  (subs.results || []).forEach((s) => {
    let details = {};
    try { details = JSON.parse(s.details) || {}; } catch (e) {}
    events.push({
      kind: details.consult ? "consult" : "order",
      at: at(s.created_at), id: "sub:" + s.id,
      customer_id: s.customer_id, customer_name: s.customer_name,
      submission_id: s.id,
      summary: details.config && (details.config.w && details.config.l)
        ? (details.config.w + "x" + details.config.l + (details.config.style ? " " + details.config.style : ""))
        : null,
      amount: details.quotedPrice != null ? Number(details.quotedPrice) : null,
      best_time: details.bestTime || null,
      question: details.question || null
    });
  });
  events.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  const sliced = events.slice(0, cap);
  const latest = sliced.length ? sliced[0].at : null;
  return { ok: true, events: sliced, latest, unseen: 0 };
}
