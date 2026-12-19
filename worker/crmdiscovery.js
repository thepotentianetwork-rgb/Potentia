/* CRM discovery (Spanish): the "Diagnóstico CRM" form at
   potentianetwork.com/diagnostico-crm. A prospective client describes their
   operation so Potentia can design a custom CRM for them.

   Pure functions only — no imports, no env — so build-bundle.mjs can inline
   this file and a test can run it without a Worker. The handler that touches
   D1 lives in index.js. Nothing here sends an email or a text. */

export const DISCOVERY_TEXT_FIELDS = {
  full_name: 120, business_name: 160, email: 200, phone: 40,
  google_profile: 300, website: 300, location: 160, office_timezone: 120,
  current_tools_other: 600, lead_sources: 600, monthly_volume: 80, dialer_name: 200,
  customer_regions: 800, time_rules_note: 600,
  agents_now: 20, agents_planned: 20, hourly_pay_today: 800, live_metrics_other: 600,
  pipeline_stages: 1000, automations_other: 600, start_date: 120, notes: 2000
};
export const DISCOVERY_MULTI_FIELDS = {
  current_tools: ["excel", "sheets", "dialer", "voip", "email", "whatsapp", "sms", "crm", "other"],
  time_rules: ["show_local_time", "visual_alert", "block_8pm", "block_9pm", "block_10pm", "other"],
  live_metrics: ["online", "connected_time", "idle", "calls", "messages", "emails", "clock", "other"],
  automations: ["followups", "assignment", "reminders", "daily_reports", "weekly_reports", "other"]
};
export const DISCOVERY_DIALER_STATUS = ["have", "recommend", "unsure"];

export function discoveryClean(v, max) {
  if (v == null) return "";
  return String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, " ").replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim().slice(0, max);
}

export function discoveryEmail(v) {
  const s = discoveryClean(v, 200).toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s) ? s : null;
}

/* International numbers allowed: 7 to 15 digits, any formatting. */
export function discoveryPhone(v) {
  const s = discoveryClean(v, 40);
  const d = s.replace(/\D/g, "");
  return d.length >= 7 && d.length <= 15 ? s : null;
}

export function validateDiscoverySubmission(body) {
  const b = (body && typeof body === "object") ? body : {};
  const errors = {};
  const v = {};
  Object.keys(DISCOVERY_TEXT_FIELDS).forEach((k) => { v[k] = discoveryClean(b[k], DISCOVERY_TEXT_FIELDS[k]); });

  if (v.full_name.length < 2) errors.full_name = "Escriba su nombre completo.";
  if (v.business_name.length < 2) errors.business_name = "Escriba el nombre de su negocio o call center.";
  v.email = discoveryEmail(b.email) || "";
  if (!v.email) errors.email = "Escriba un correo electrónico válido.";
  v.phone = discoveryPhone(b.phone) || "";
  if (!v.phone) errors.phone = "Escriba un teléfono o WhatsApp válido, con código de país.";
  if (v.location.length < 2) errors.location = "Escriba su país y ciudad.";
  if (v.office_timezone.length < 2) errors.office_timezone = "Escriba la zona horaria de su oficina o equipo.";

  Object.keys(DISCOVERY_MULTI_FIELDS).forEach((k) => {
    const allowed = DISCOVERY_MULTI_FIELDS[k];
    const picked = [].concat(b[k] || []).map((x) => String(x));
    v[k] = allowed.filter((a) => picked.indexOf(a) !== -1);
  });
  const ds = discoveryClean(b.dialer_status, 20);
  v.dialer_status = DISCOVERY_DIALER_STATUS.indexOf(ds) !== -1 ? ds : "";

  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value: v };
}

export const DISCOVERY_SCHEMA_SQL = [
  "CREATE TABLE IF NOT EXISTS crm_discovery_submissions (id INTEGER PRIMARY KEY AUTOINCREMENT, full_name TEXT NOT NULL, business_name TEXT NOT NULL, email TEXT NOT NULL, phone TEXT NOT NULL, location TEXT, office_timezone TEXT, payload TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', created_at TEXT NOT NULL)",
  "CREATE INDEX IF NOT EXISTS idx_crm_discovery_created ON crm_discovery_submissions (created_at)"
];
