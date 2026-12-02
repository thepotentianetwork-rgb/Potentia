/* Owner-only alerts when a new submission or lead lands.
 *
 * Nando gets a short email (name, source, style/size, phone, email, CRM
 * link — never a price) whenever a public quote, consult, website inquiry,
 * or partner-created lead is stored. Mail is fire-and-forget: a provider
 * failure must not change the submission response. Fail open everywhere.
 *
 * This module has its own send path on purpose. sendShedProEmail stays
 * hook-only (no Resend fallback) so customer/partner quote mail cannot
 * start sending just because RESEND_API_KEY is on the worker. Owner
 * alerts use the same hook when tests inject it, and otherwise Resend
 * with info@shedpro-utah.com as the from address.
 *
 * Recipients: env.SUBMISSION_ALERT_TO (comma-separated), else an optional
 * app_settings row (key submission_alert_to) if that table exists, else
 * info@shedpro-utah.com — the same address the mail is sent from. That
 * same-address case is intentional (shared inbox) and must still send.
 * A second recipient (e.g. Katie) can be added later via SUBMISSION_ALERT_TO.
 * Set SUBMISSION_ALERT_ENABLED=0 to disable.
 *
 * The same events also get a phone push via ntfy when env.NTFY_TOPIC is set
 * (Worker secret; never hardcoded). env.NTFY_URL defaults to https://ntfy.sh.
 * The push body is name-in-the-title plus source and shed style/size only —
 * no prices, phone, or email. Email and push are independent: one failing
 * must not stop the other. Push is skipped when NTFY_TOPIC is unset.
 *
 * No imports — the worker bundler inlines this file at top level.
 */

export const DEFAULT_SUBMISSION_ALERT_TO = "info@shedpro-utah.com";
export const DEFAULT_SUBMISSION_ALERT_FROM = "alerts@potentianetwork.com";
export const DEFAULT_SUBMISSION_ALERT_FROM_NAME = "ShedPro Alerts";
export const DEFAULT_NTFY_URL = "https://ntfy.sh";

const SUBMISSION_ALERT_STYLE = {
  gable: "Gable / A-Frame",
  barn: "Barn",
  leanto: "Lean-To",
  hip: "Hip",
  "3peak": "3-Peak",
  "4peak": "4-Peak"
};

const TEST_ALERT_DOMAINS = /@(example\.(com|org|net)|mailinator\.com|guerrillamail\.com)$/i;
const TEST_ALERT_NAMES = /^(test|testing|test user|dummy|honeypot)$/i;

export function parseSubmissionAlertRecipients(raw) {
  const parts = String(raw == null ? "" : raw).split(/[,\n;]+/);
  const out = [];
  const seen = {};
  for (let i = 0; i < parts.length; i++) {
    const addr = parts[i].trim();
    if (!addr) continue;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(addr)) continue;
    const key = addr.toLowerCase();
    if (seen[key]) continue;
    seen[key] = true;
    out.push(addr);
  }
  return out;
}


export function parseSubmissionAlertFrom(raw, fallbackEmail, fallbackName) {
  const email0 = fallbackEmail || DEFAULT_SUBMISSION_ALERT_FROM;
  const name0 = fallbackName || DEFAULT_SUBMISSION_ALERT_FROM_NAME;
  const s = String(raw == null ? "" : raw).trim();
  if (!s) return { email: email0, name: name0 };
  const angled = /^(.+?)\s*<([^>]+)>$/.exec(s);
  if (angled) {
    const email = angled[2].trim();
    const name = angled[1].trim().replace(/^["']|["']$/g, "");
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { email: email, name: name || name0 };
    return { email: email0, name: name0 };
  }
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) return { email: s, name: name0 };
  return { email: email0, name: name0 };
}

export function submissionAlertFrom(env) {
  return parseSubmissionAlertFrom(env && env.SUBMISSION_ALERT_FROM, DEFAULT_SUBMISSION_ALERT_FROM, DEFAULT_SUBMISSION_ALERT_FROM_NAME);
}

export function submissionAlertFromHeader(env) {
  const f = submissionAlertFrom(env);
  return f.name + " <" + f.email + ">";
}

export async function submissionAlertRecipients(env) {
  const fromEnv = parseSubmissionAlertRecipients(env && env.SUBMISSION_ALERT_TO);
  if (fromEnv.length) return fromEnv;
  const dbs = env ? [env.DB, env.CRM_DB] : [];
  for (let i = 0; i < dbs.length; i++) {
    const db = dbs[i];
    if (!db || typeof db.prepare !== "function") continue;
    try {
      const row = await db.prepare("SELECT value FROM app_settings WHERE key = ?")
        .bind("submission_alert_to").first();
      const fromRow = parseSubmissionAlertRecipients(row && row.value);
      if (fromRow.length) return fromRow;
    } catch (e) { /* table may not exist — fail open to the default */ }
  }
  return [DEFAULT_SUBMISSION_ALERT_TO];
}

export function submissionAlertCrmBase(env) {
  const raw = env && env.SUBMISSION_ALERT_CRM_BASE;
  const base = String(raw == null || String(raw).trim() === "" ? "https://www.potentianetwork.com" : raw).trim();
  return base.replace(/\/+$/, "");
}

export function submissionAlertLink(env, payload) {
  const base = submissionAlertCrmBase(env);
  if (payload && payload.clientId) return base + "/crm-client.html?id=" + encodeURIComponent(payload.clientId);
  if (payload && payload.customerId) return base + "/admin-customer.html?id=" + encodeURIComponent(payload.customerId);
  return base + "/admin-customers.html";
}

export function submissionAlertBuildLabel(config) {
  if (!config || typeof config !== "object") return "";
  const bits = [];
  const w = Number(config.w);
  const l = Number(config.l);
  if (w && l) bits.push(w + "x" + l + " ft");
  const style = String(config.style == null ? "" : config.style).trim();
  if (style) bits.push(SUBMISSION_ALERT_STYLE[style] || (/^(gable|a-?frame)$/i.test(style) ? "Gable / A-Frame" : style));
  return bits.join(" · ");
}


export function submissionAlertNtfyEndpoint(env) {
  const topic = String((env && env.NTFY_TOPIC) || "").trim();
  if (!topic) return null;
  /* Topics are path segments. Restrict the charset so a bad secret cannot
     turn the POST into a different host or path. */
  if (!/^[A-Za-z0-9_-]+$/.test(topic)) return null;
  const raw = env && env.NTFY_URL;
  const base = String(raw == null || String(raw).trim() === "" ? DEFAULT_NTFY_URL : raw).trim().replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(base)) return null;
  return base + "/" + encodeURIComponent(topic);
}

export function submissionAlertPushShed(config) {
  if (!config || typeof config !== "object") return "";
  const w = Number(config.w);
  const l = Number(config.l);
  const size = (w && l) ? (w + "x" + l) : "";
  const style = String(config.style == null ? "" : config.style).trim();
  const styleName = style
    ? (SUBMISSION_ALERT_STYLE[style] || (/^(gable|a-?frame)$/i.test(style) ? "Gable / A-Frame" : style))
    : "";
  return [size, styleName].filter(Boolean).join(" ");
}

export function buildSubmissionAlertPush(env, payload) {
  const name = String((payload && payload.name) || "").trim() || "Unknown";
  const source = submissionAlertSourceLabel(payload);
  const shed = submissionAlertPushShed(payload && payload.config);
  const body = shed ? (source + ", " + shed) : source;
  return {
    title: "New ShedPro lead: " + name.replace(/[\r\n]+/g, " ").slice(0, 80),
    body: body,
    click: submissionAlertLink(env, payload),
    tags: "hut"
  };
}

export function escapeSubmissionAlertHtml(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function isTestOrAutomatedLead(payload) {
  if (!payload) return true;
  if (payload.automated || payload.honeypot) return true;
  const email = String(payload.email || "").trim();
  const name = String(payload.name || "").trim();
  if (email && TEST_ALERT_DOMAINS.test(email)) return true;
  if (name && TEST_ALERT_NAMES.test(name)) return true;
  return false;
}

export function shouldSkipSubmissionAlert(payload) {
  if (!payload) return true;
  if (payload.actorKind === "admin") return true;
  if (isTestOrAutomatedLead(payload)) return true;
  return false;
}

function submissionAlertEnabled(env) {
  const v = String((env && env.SUBMISSION_ALERT_ENABLED) || "").trim().toLowerCase();
  return v !== "0" && v !== "false" && v !== "off" && v !== "no";
}

function submissionAlertSourceLabel(payload) {
  if (payload && payload.source) return String(payload.source);
  const kind = payload && payload.kind;
  if (kind === "shed_consult") return "Consult request";
  if (kind === "crm_lead") return "Website inquiry";
  if (payload && (payload.actorKind === "partner" || payload.actorKind === "sales")) {
    return payload.actorName ? ("Partner lead (" + payload.actorName + ")") : "Partner lead";
  }
  return "Designer quote";
}

export function buildSubmissionAlert(env, payload) {
  const name = String((payload && payload.name) || "").trim() || "Unknown";
  const source = submissionAlertSourceLabel(payload);
  const build = submissionAlertBuildLabel(payload && payload.config);
  const phone = String((payload && payload.phone) || "").trim();
  const email = String((payload && payload.email) || "").trim();
  const interest = String((payload && payload.service) || "").trim();
  const link = submissionAlertLink(env, payload);
  const subject = "New lead: " + name + " (" + source + ")";

  const lines = [
    "A new lead just came in.",
    "",
    "Name: " + name,
    "Source: " + source
  ];
  if (build) lines.push("Shed: " + build);
  if (interest) lines.push("Interest: " + interest);
  if (phone) lines.push("Phone: " + phone);
  if (email) lines.push("Email: " + email);
  lines.push("Open in admin CRM: " + link);
  const text = lines.join("\n");

  const row = function (label, value) {
    if (!value) return "";
    return '<tr><td style="padding:6px 0;width:120px;font-family:Arial,Helvetica,sans-serif;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#6b7280;vertical-align:top;">'
      + escapeSubmissionAlertHtml(label) + '</td><td style="padding:6px 0;font-family:Georgia,Times,serif;font-size:16px;color:#1a1f26;">'
      + escapeSubmissionAlertHtml(value) + "</td></tr>";
  };

  const html = '<!DOCTYPE html><html><body style="margin:0;background:#f4f4f2;">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f2;">'
    + '<tr><td align="center" style="padding:24px 12px;">'
    + '<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border:1px solid #e4e2dc;max-width:560px;width:100%;">'
    + '<tr><td style="background:#1a1f26;padding:18px 24px;">'
    + '<div style="font-family:Arial,Helvetica,sans-serif;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#2cc0fd;">ShedPro</div>'
    + '<div style="font-family:Georgia,Times,serif;font-size:22px;color:#ffffff;margin-top:4px;">New lead</div>'
    + "</td></tr>"
    + '<tr><td style="padding:24px;">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0">'
    + row("Name", name)
    + row("Source", source)
    + row("Shed", build)
    + row("Interest", interest)
    + row("Phone", phone)
    + row("Email", email)
    + "</table>"
    + '<p style="margin:24px 0 0;font-family:Arial,Helvetica,sans-serif;">'
    + '<a href="' + escapeSubmissionAlertHtml(link) + '" style="display:inline-block;background:#2cc0fd;color:#102028;text-decoration:none;font-size:13px;letter-spacing:.06em;text-transform:uppercase;padding:10px 16px;font-weight:700;">Open in admin CRM</a>'
    + "</p>"
    + '<p style="margin:16px 0 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;color:#6b7280;word-break:break-all;">'
    + escapeSubmissionAlertHtml(link) + "</p>"
    + "</td></tr></table></td></tr></table></body></html>";

  const from = submissionAlertFrom(env);
  return {
    from: from.email,
    from_name: from.name,
    subject,
    text,
    body: text,
    html,
    link
  };
}

async function ensureSubmissionAlertsTable(db) {
  await db.prepare(
    "CREATE TABLE IF NOT EXISTS submission_alerts ("
    + "kind TEXT NOT NULL, record_id INTEGER NOT NULL, sent_at TEXT NOT NULL, "
    + "PRIMARY KEY (kind, record_id))"
  ).run();
}

export async function claimSubmissionAlert(db, kind, recordId) {
  if (!db || !kind || !recordId) return false;
  const id = Number(recordId);
  if (!Number.isInteger(id) || id <= 0) return false;
  try {
    await ensureSubmissionAlertsTable(db);
    const res = await db.prepare(
      "INSERT OR IGNORE INTO submission_alerts (kind, record_id, sent_at) VALUES (?,?,?)"
    ).bind(kind, id, new Date().toISOString()).run();
    const changes = res && res.meta && Number(res.meta.changes);
    return changes > 0;
  } catch (e) {
    return false;
  }
}

async function sendSubmissionAlertViaResend(env, msg, recipients, idemKey) {
  if (!env || !env.RESEND_API_KEY) return { ok: false, skipped: true, error: "mailer_unconfigured" };
  const f = (typeof env.fetch === "function" ? env.fetch : fetch);
  const from = submissionAlertFromHeader(env);
  let res;
  try {
    res = await f("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + env.RESEND_API_KEY,
        "Content-Type": "application/json",
        "Idempotency-Key": idemKey
      },
      body: JSON.stringify({
        from,
        to: recipients,
        subject: msg.subject,
        text: msg.text,
        html: msg.html
      })
    });
  } catch (e) {
    return { ok: false, error: "network: " + String(e && e.message || e).slice(0, 200) };
  }
  if (res && res.status >= 200 && res.status < 300) return { ok: true };
  return { ok: false, error: "resend " + (res && res.status) };
}

async function sendSubmissionAlertEmail(env, payload) {
  const recipients = await submissionAlertRecipients(env);
  if (!recipients.length) return { ok: false, skipped: true, error: "no_recipients" };
  const built = buildSubmissionAlert(env, payload);
  const msg = {
    from: built.from,
    from_name: built.from_name,
    to: recipients,
    subject: built.subject,
    body: built.body,
    text: built.text,
    html: built.html
  };
  if (env && typeof env.sendShedProEmail === "function") {
    return env.sendShedProEmail(msg);
  }
  const idem = "submission-alert/" + payload.kind + "/" + payload.id;
  return sendSubmissionAlertViaResend(env, msg, recipients, idem);
}

export async function sendSubmissionAlertPush(env, payload) {
  const url = submissionAlertNtfyEndpoint(env);
  if (!url) return { ok: false, skipped: true, error: "ntfy_unconfigured" };
  const push = buildSubmissionAlertPush(env, payload);
  const f = (env && typeof env.fetch === "function") ? env.fetch : fetch;
  let res;
  try {
    res = await f(url, {
      method: "POST",
      headers: {
        "Title": push.title,
        "Click": push.click,
        "Tags": push.tags,
        "Content-Type": "text/plain; charset=utf-8"
      },
      body: push.body
    });
  } catch (e) {
    return { ok: false, error: "network: " + String(e && e.message || e).slice(0, 200) };
  }
  if (res && res.status >= 200 && res.status < 300) return { ok: true };
  return { ok: false, error: "ntfy " + (res && res.status) };
}

function submissionAlertChannelResult(p) {
  return Promise.resolve()
    .then(p)
    .catch(function (err) {
      return { ok: false, error: String(err && err.message || err).slice(0, 200) };
    });
}

export async function deliverSubmissionAlert(env, payload) {
  if (!submissionAlertEnabled(env)) return { ok: false, skipped: true, error: "disabled" };
  if (shouldSkipSubmissionAlert(payload)) return { ok: false, skipped: true, error: "skipped" };
  const db = payload && payload.store === "crm" ? (env && env.CRM_DB) : (env && env.DB);
  const claimed = await claimSubmissionAlert(db, payload.kind, payload.id);
  if (!claimed) return { ok: false, skipped: true, error: "duplicate_or_unclaimable" };
  /* Claim once for the event, then fire email and push independently so a
     mailer failure cannot block the phone push and vice versa. */
  const email = await submissionAlertChannelResult(function () { return sendSubmissionAlertEmail(env, payload); });
  const push = await submissionAlertChannelResult(function () { return sendSubmissionAlertPush(env, payload); });
  return {
    ok: !!(email.ok || push.ok || email.skipped || push.skipped),
    email: email,
    push: push
  };
}

export function scheduleSubmissionAlert(ctx, env, payload) {
  const work = Promise.resolve()
    .then(function () { return deliverSubmissionAlert(env, payload); })
    .catch(function (err) {
      try { console.log("submission alert failed", err && err.message); } catch (e) {}
    });
  if (ctx && typeof ctx.waitUntil === "function") {
    ctx.waitUntil(work);
    return work;
  }
  return work;
}
