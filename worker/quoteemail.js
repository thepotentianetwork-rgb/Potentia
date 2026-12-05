/* Official ShedPro customer quote email copy.
 *
 * Admin today still composes a mailto/Gmail draft from quote.html (signed as
 * that page already is). Partner sends go through the worker and MUST use
 * these helpers so the copy is easy to change in one place.
 *
 * From address is always info@shedpro-utah.com. A quote email is signed by
 * whoever worked with the customer ("<First>, ShedPro", chosen in the picker,
 * list in closers.js). PARTNER_EMAIL_SIGNATORY is only the fallback for
 * partner invoice notices on a quote with no closer saved. Admin compose is built
 * in quote.html from the same closers list.
 */

import { shedStyleName } from "./quotelines.js";

export const SHEDPRO_FROM = "info@shedpro-utah.com";
export const SHEDPRO_FROM_NAME = "ShedPro";
/** Sign-off on anything sent through the partner / Kayden flow. */
export const PARTNER_EMAIL_SIGNATORY = "Kayden, ShedPro";
/** Kept for reference; admin compose/copy is not changed by this module. */
export const ADMIN_EMAIL_SIGNATORY = "Fernando, ShedPro";
/** Default copy for Nando whenever a partner sends a quote or invoice. */
export const NANDO_NOTIFY_BCC = "info@shedpro-utah.com";

function quoteFirstName(full) {
  const n = String(full || "").trim().split(/\s+/)[0] || "";
  return /^[A-Za-z'\-]+$/.test(n) ? n : "";
}

function quotePorchAddsSize(c) {
  if (!c || typeof c !== "object") return null;
  if (!(c.porchAdds === 1 || c.porchAdds === true)) return null;
  const sw = Number(c.shedW), sl = Number(c.shedL), d = Number(c.porchDepth);
  const where = (c.porchLoc === "front" || c.porchLoc === "side") ? c.porchLoc : null;
  if (!(sw > 0 && sl > 0 && d > 0 && where)) return null;
  return { w: sw, l: sl, depth: d, loc: where, porch: d + "' " + where + " awning" };
}

export function buildPhrase(config) {
  const c = config || {};
  const pa = quotePorchAddsSize(c);
  const size = pa ? (pa.w + "x" + pa.l + " ft + " + pa.porch) : (c.w && c.l) ? (c.w + "x" + c.l + " ft") : "";
  const style = shedStyleName(c.style);
  return [size, style].filter(Boolean).join(" ");
}

function money(n) {
  return "$" + Math.round(Number(n)).toLocaleString();
}

/**
 * Partner quote email. No phone number, no "just reply / give us a call",
 * no contact lines. Not needy. Signed PARTNER_EMAIL_SIGNATORY.
 *
 * Does not claim a PDF is attached unless attachNote is provided (the worker
 * cannot render a PDF today). Prefer quoteUrl (tokenized native quote page)
 * and/or itemised lines from the same quote engine.
 */
export function partnerQuoteEmail({ customer, config, totalDue, designUrl, quoteUrl, lines, signatory } = {}) {
  const signedAs = String(signatory || "").trim() || PARTNER_EMAIL_SIGNATORY;
  const to = String((customer && customer.email) || "").trim();
  if (!to) return null;
  const who = quoteFirstName(customer && customer.name);
  const what = buildPhrase(config);
  const subject = "Your ShedPro quote" + (what ? " — " + what : "");
  const body = [];
  body.push(who ? ("Hi " + who + ",") : "Hi,");
  body.push("");
  body.push(what
    ? ("Thanks for your time — here is your quote for the " + what + ".")
    : "Thanks for your time — here is your quote.");
  if (totalDue != null && isFinite(Number(totalDue))) {
    body.push("");
    body.push("Total: " + money(totalDue) + " (including tax)");
  }
  if (Array.isArray(lines) && lines.length) {
    body.push("");
    body.push("Itemised quote:");
    lines.forEach((ln) => {
      const label = String(ln.label || "").trim();
      if (!label) return;
      const amt = ln.amount != null && isFinite(Number(ln.amount)) ? "  " + money(ln.amount) : "";
      body.push("• " + label + amt);
    });
  }
  if (quoteUrl) {
    body.push("");
    body.push("Your official itemised quote:");
    body.push(quoteUrl);
  }
  if (designUrl) {
    body.push("");
    body.push("View your 3D design: " + designUrl);
  }
  body.push("");
  body.push(signedAs);
  return {
    from: SHEDPRO_FROM,
    from_name: SHEDPRO_FROM_NAME,
    to,
    bcc: NANDO_NOTIFY_BCC,
    subject,
    body: body.join("\n"),
    signatory: signedAs
  };
}

/* Signed by the closer saved on that quote (pass signatory, e.g. from
   savedCloserSignatory); "Kayden, ShedPro" when none is saved. */
export function partnerInvoiceNoticeEmail({ customer, kind, amount, hostedUrl, dueDate, signatory } = {}) {
  const signedAs = String(signatory || "").trim() || PARTNER_EMAIL_SIGNATORY;
  const to = String((customer && customer.email) || "").trim();
  if (!to) return null;
  const who = quoteFirstName(customer && customer.name);
  const kindLabel = kind === "deposit" ? "deposit" : kind === "phase" ? "progress payment" : "invoice";
  const subject = "Your ShedPro " + kindLabel;
  const body = [];
  body.push(who ? ("Hi " + who + ",") : "Hi,");
  body.push("");
  body.push("A " + kindLabel + " for your shed is ready"
    + (amount != null && isFinite(Number(amount)) ? " for " + money(amount) : "") + ".");
  if (dueDate) body.push("Due " + dueDate + ".");
  if (hostedUrl) {
    body.push("");
    body.push("Pay securely here:");
    body.push(hostedUrl);
  }
  body.push("");
  body.push(signedAs);
  return {
    from: SHEDPRO_FROM,
    from_name: SHEDPRO_FROM_NAME,
    to,
    bcc: NANDO_NOTIFY_BCC,
    subject,
    body: body.join("\n"),
    signatory: signedAs
  };
}


/* Official quote + 3D design links the closer cannot remove. Built only from
   the quote itself (never from the request). Shown locked in the send dialog
   and always inserted into the outgoing body. */
export function quoteLockedBlock({ quoteUrl, designUrl } = {}) {
  const chunks = [];
  if (quoteUrl) chunks.push("Your official itemised quote:\n" + quoteUrl);
  if (designUrl) chunks.push("View your 3D design: " + designUrl);
  return chunks.join("\n\n");
}

function escapeRe(s) {
  return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/* Take the generated links out of the editable message so the dialog can
   show them in a separate, read-only block. */
export function stripLockedLinks(body, { quoteUrl, designUrl } = {}) {
  let out = String(body == null ? "" : body).replace(/\r\n?/g, "\n");
  const drop = (re) => { out = out.replace(re, "\n"); };
  if (quoteUrl) {
    drop(new RegExp("(?:^|\\n)[ \\t]*Your official itemised quote:[ \\t]*\\n" + escapeRe(quoteUrl) + "[ \\t]*", "g"));
    drop(new RegExp("(?:^|\\n)[ \\t]*" + escapeRe(quoteUrl) + "[ \\t]*", "g"));
  }
  if (designUrl) {
    drop(new RegExp("(?:^|\\n)[ \\t]*View your 3D design:[ \\t]*" + escapeRe(designUrl) + "[ \\t]*", "g"));
    drop(new RegExp("(?:^|\\n)[ \\t]*" + escapeRe(designUrl) + "[ \\t]*", "g"));
  }
  return out.replace(/\n{3,}/g, "\n\n").replace(/^[ \t]+\n/gm, "\n").replace(/^\n+/, "").replace(/\n+$/, "");
}

const SIGN_OFF = /^[A-Za-z'\-]+, ShedPro$|^ShedPro$/;

/* Insert the official links (from the quote, not the client) if they are not
   already in the body. Goes in before a detected sign-off, otherwise at the end. */
export function ensureLockedLinks(body, { quoteUrl, designUrl, signatory } = {}) {
  const text = String(body == null ? "" : body).replace(/\r\n?/g, "\n");
  const chunks = [];
  if (quoteUrl && !text.includes(quoteUrl)) chunks.push("Your official itemised quote:\n" + quoteUrl);
  if (designUrl && !text.includes(designUrl)) chunks.push("View your 3D design: " + designUrl);
  if (!chunks.length) return text.replace(/\s+$/, "");
  const block = chunks.join("\n\n");
  const lines = text.replace(/\s+$/, "").split("\n");
  let last = lines.length - 1;
  while (last >= 0 && lines[last].trim() === "") last--;
  const lastLine = last >= 0 ? lines[last].trim() : "";
  const sig = String(signatory || "").trim();
  if (last >= 0 && (lastLine === sig || SIGN_OFF.test(lastLine))) {
    let cut = last;
    while (cut > 0 && lines[cut - 1].trim() === "") cut--;
    const head = lines.slice(0, cut).join("\n").replace(/\s+$/, "");
    return (head ? head + "\n\n" : "") + block + "\n\n" + lines[last];
  }
  const head = text.replace(/\s+$/, "");
  return (head ? head + "\n\n" : "") + block;
}
