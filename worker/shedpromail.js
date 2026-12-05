/* ShedPro customer mailer (info@shedpro-utah.com), sent through Resend.
 *
 * Order of preference:
 *   1. env.sendShedProEmail(msg) — an injected hook. Tests and local previews
 *      MUST use this (or env.fetch) and never reach the live provider.
 *   2. Resend, when env.SHEDPRO_RESEND_API_KEY (a sending-only key on the
 *      Resend account that owns the verified shedpro-utah.com domain) or,
 *      failing that, env.RESEND_API_KEY is set. Domain verified with DKIM +
 *      return-path on send.shedpro-utah.com.
 *   3. Otherwise { ok:false, error:"mailer_unconfigured" } — nothing is sent
 *      and callers must not mark anything quoted.
 *
 * Kill switch: SHEDPRO_MAILER="off" turns step 2 off without a redeploy of code.
 *
 * From is always "ShedPro <info@shedpro-utah.com>", Reply-To info@, and the
 * message's own bcc (partner flow: info@) is passed through. Body is the
 * plain text the dialog shows; the HTML copy is the same text with URLs made
 * clickable, nothing added.
 */

export const SHEDPRO_MAIL_FROM = "ShedPro <info@shedpro-utah.com>";
export const SHEDPRO_MAIL_REPLY_TO = "info@shedpro-utah.com";

function escHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/* Plain text -> simple HTML. URLs become links; trailing sentence punctuation
   stays outside the link. Line breaks are kept. */
export function shedProHtmlFromText(text) {
  const lines = String(text == null ? "" : text).split("\n");
  const out = lines.map((line) => {
    let html = "";
    let last = 0;
    const re = /https?:\/\/[^\s<>"']+/g;
    let m;
    while ((m = re.exec(line))) {
      let url = m[0];
      let tail = "";
      while (/[.,;:!?)\]]$/.test(url)) { tail = url.slice(-1) + tail; url = url.slice(0, -1); }
      html += escHtml(line.slice(last, m.index));
      html += '<a href="' + escHtml(url) + '">' + escHtml(url) + "</a>" + escHtml(tail);
      last = m.index + m[0].length;
    }
    html += escHtml(line.slice(last));
    return html;
  });
  return '<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.5;color:#111">' +
    out.join("<br>\n") + "</div>";
}

export function shedProResendPayload(msg) {
  const to = Array.isArray(msg.to) ? msg.to : [msg.to];
  const text = String(msg.text != null ? msg.text : (msg.body || ""));
  const payload = {
    from: SHEDPRO_MAIL_FROM,
    to,
    reply_to: SHEDPRO_MAIL_REPLY_TO,
    subject: msg.subject,
    text,
    html: msg.html || shedProHtmlFromText(text)
  };
  if (msg.bcc) payload.bcc = Array.isArray(msg.bcc) ? msg.bcc : [msg.bcc];
  return payload;
}

export async function sendShedProEmail(env, msg) {
  if (!msg || !msg.to || !msg.subject) {
    return { ok: false, error: "to and subject required" };
  }
  if (typeof env.sendShedProEmail === "function") {
    return env.sendShedProEmail(msg);
  }
  const apiKey = env.SHEDPRO_RESEND_API_KEY || env.RESEND_API_KEY;
  if (!apiKey || String(env.SHEDPRO_MAILER || "").toLowerCase() === "off") {
    return { ok: false, skipped: true, error: "mailer_unconfigured" };
  }
  const f = typeof env.fetch === "function" ? env.fetch : fetch;
  let res;
  try {
    res = await f("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
      body: JSON.stringify(shedProResendPayload(msg))
    });
  } catch (e) {
    return { ok: false, error: "network: " + String((e && e.message) || e).slice(0, 200) };
  }
  let data = null;
  try { data = await res.json(); } catch (e) {}
  if (res && res.status >= 200 && res.status < 300) {
    return { ok: true, id: (data && data.id) || null };
  }
  const why = (data && (data.message || data.error)) ? String(data.message || data.error).slice(0, 200) : "";
  return { ok: false, error: "resend " + (res && res.status) + (why ? ": " + why : "") };
}
