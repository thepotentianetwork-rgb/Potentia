/* Pluggable ShedPro customer mailer (info@shedpro-utah.com).
 *
 * Tests and local previews MUST inject env.sendShedProEmail and never hit a
 * live provider. Production stays silent unless that hook (or a future
 * explicit SHEDPRO_MAILER binding) is configured — we do not fall through to
 * Resend, Gmail, or Stripe just because a key happens to be on the worker.
 */

export async function sendShedProEmail(env, msg) {
  if (!msg || !msg.to || !msg.subject) {
    return { ok: false, error: "to and subject required" };
  }
  if (typeof env.sendShedProEmail === "function") {
    return env.sendShedProEmail(msg);
  }
  return { ok: false, skipped: true, error: "mailer_unconfigured" };
}
