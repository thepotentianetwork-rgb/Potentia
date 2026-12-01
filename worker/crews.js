/* TWO-CREW SCHEDULING — ShedPro (default) and one on-site build partner.
 *
 * Shop work (materials + shop build) always belongs to ShedPro, even when the
 * won order is assigned to the partner. The partner only does on-site stages:
 * site prep, pour, gravel, and the install.
 *
 * A missing job_crew_assignments row, or a null crew_id, is ShedPro. Existing
 * quotes, prices, and install dates are never rewritten by this module.
 */

export const SHEDPRO_KEY = "shedpro";
export const BUILD_PARTNER_KEY = "build_partner";

export const SITE_ITEMS = ["prep", "pour", "gravel", "shed", "concrete"];
export const SHOP_ITEMS = ["materials", "shop"];

const SEED = [
  { id: 1, key: SHEDPRO_KEY, label: "ShedPro", kind: "shedpro", color: "#2cc0fd" },
  { id: 2, key: BUILD_PARTNER_KEY, label: "Build partner", kind: "partner", color: "#7dce82" }
];

/* Same kind names the Shop calendar already uses, so a warning lines up with
   the square the person is looking at. */
export function crewStageKind(item) {
  if (item === "shop") return "shop";
  if (item === "materials") return "materials";
  if (item === "prep" || item === "gravel") return "prep";
  if (item === "pour" || item === "concrete") return "pour";
  if (item === "shed") return "shed";
  return "other";
}

export function isSiteItem(item) {
  return SITE_ITEMS.indexOf(String(item || "")) !== -1;
}

export function isShopItem(item) {
  return SHOP_ITEMS.indexOf(String(item || "")) !== -1;
}

/* Calendar days a stage occupies. A 2-day install starting the 15th covers
   the 15th and the 16th. */
export function daysOccupied(installDate, days) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(installDate || ""));
  if (!m) return [];
  const start = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const n = Number(days);
  const span = Number.isFinite(n) && n > 0 ? Math.max(1, Math.ceil(n)) : 1;
  const out = [];
  for (let i = 0; i < span; i++) {
    const d = new Date(start + i * 86400000);
    const mm = String(d.getUTCMonth() + 1).padStart(2, "0");
    const dd = String(d.getUTCDate()).padStart(2, "0");
    out.push(d.getUTCFullYear() + "-" + mm + "-" + dd);
  }
  return out;
}

/* Shop/materials always resolve to ShedPro. Site stages use the assignment,
   defaulting to ShedPro when unassigned. */
export function effectiveCrewId(item, assignedCrewId, shedproId) {
  if (isShopItem(item)) return shedproId;
  return assignedCrewId != null ? Number(assignedCrewId) : shedproId;
}

/* Same-crew, same-day, same stage kind — the only conflict we warn about.
   Two crews on the same day is allowed. A different stage on the same day
   (install + pour) is allowed. ignoreSubmissionId skips the job being planned
   so a re-plan is not a conflict with itself. */
export function findCrewConflicts(existing, candidate, opts = {}) {
  const shedproId = opts.shedproId;
  const ignoreSid = opts.ignoreSubmissionId != null ? Number(opts.ignoreSubmissionId) : null;
  const ignoreInstallId = opts.ignoreInstallId != null ? Number(opts.ignoreInstallId) : null;
  const candKind = crewStageKind(candidate.item);
  if (candKind === "other") return [];
  const candCrew = effectiveCrewId(candidate.item, candidate.assigned_crew_id, shedproId);
  const candDays = new Set(daysOccupied(candidate.install_date, candidate.days));
  const hits = [];
  for (const ev of existing || []) {
    if (ignoreSid != null && Number(ev.submission_id) === ignoreSid) continue;
    if (ignoreInstallId != null && ev.id != null && Number(ev.id) === ignoreInstallId) continue;
    if (crewStageKind(ev.item) !== candKind) continue;
    const evCrew = effectiveCrewId(ev.item, ev.assigned_crew_id, shedproId);
    if (Number(evCrew) !== Number(candCrew)) continue;
    const overlap = daysOccupied(ev.install_date, ev.days).some((d) => candDays.has(d));
    if (overlap) hits.push(ev);
  }
  return hits;
}

export function conflictWarningText(hits, crewsById) {
  if (!hits || !hits.length) return null;
  const ev = hits[0];
  const crew = crewsById && ev ? crewsById[effectiveCrewId(ev.item, ev.assigned_crew_id)] : null;
  const who = (crew && crew.label) || "This crew";
  const kind = crewStageKind(ev.item);
  const label = kind === "shed" ? "install" : kind;
  const n = hits.length;
  return who + " already has " + (n === 1 ? "another " + label : n + " other " + label + "s") +
    " on that day.";
}

/* Strip money from the shop-order / quote payload a builder or build partner
   receives. Config and what is being built stay; prices, redlines, costs,
   adjustments, payments and invoices do not. */
export function shopOrderWithoutPrices(payload) {
  if (!payload || typeof payload !== "object") return payload;
  const sub = payload.submission ? { ...payload.submission } : null;
  const customer = payload.customer ? { ...payload.customer } : null;
  if (sub) {
    delete sub.adjustment_list;
    delete sub.adjustments;
    delete sub.price_adjustment;
    delete sub.adjustment_note;
    delete sub.card_fee_percent;
    delete sub.quoted_price;
    delete sub.quotedPrice;
    if (sub.details) {
      try {
        const d = typeof sub.details === "string" ? JSON.parse(sub.details) : { ...sub.details };
        const safe = {};
        if (d.config) safe.config = d.config;
        if (d.design) safe.design = d.design;
        if (d.saved_design_id) safe.saved_design_id = d.saved_design_id;
        if (d.colorNames) safe.colorNames = d.colorNames;
        if (d.colors) safe.colors = d.colors;
        sub.details = JSON.stringify(safe);
      } catch (e) {
        sub.details = "{}";
      }
    }
  }
  if (customer) {
    delete customer.stripe_customer_id;
    delete customer.total;
    delete customer.balance;
  }
  return { submission: sub, customer };
}

const MONEY_RE = /quotedPrice|quoted_price|"price"|redline|adjustment|margin|subtotal|tax|deposit|invoice|payment|cost|retail|sellPrice/i;
export function payloadHasMoney(obj) {
  try { return MONEY_RE.test(JSON.stringify(obj)); } catch (e) { return false; }
}

/* ---------- D1 helpers ---------- */

const crewTablesEnsured = new WeakSet();

export async function ensureCrewTables(env) {
  if (!env || !env.DB || crewTablesEnsured.has(env.DB)) return;
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS build_crews (
       id INTEGER PRIMARY KEY AUTOINCREMENT, key TEXT NOT NULL UNIQUE,
       label TEXT NOT NULL, kind TEXT NOT NULL, color TEXT, created_at TEXT NOT NULL)`
  ).run();
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS job_crew_assignments (
       submission_id INTEGER PRIMARY KEY, crew_id INTEGER NOT NULL,
       assigned_at TEXT NOT NULL, assigned_by TEXT)`
  ).run();
  try { await env.DB.prepare("ALTER TABLE portal_users ADD COLUMN crew_id INTEGER").run(); } catch (e) {}
  try { await env.DB.prepare("ALTER TABLE job_assignments ADD COLUMN crew_id INTEGER").run(); } catch (e) {}
  const now = "2026-11-30T00:00:00Z";
  for (const c of SEED) {
    await env.DB.prepare(
      "INSERT OR IGNORE INTO build_crews (id, key, label, kind, color, created_at) VALUES (?,?,?,?,?,?)"
    ).bind(c.id, c.key, c.label, c.kind, c.color, now).run();
  }
  crewTablesEnsured.add(env.DB);
}

export async function listCrews(env) {
  await ensureCrewTables(env);
  const { results } = await env.DB.prepare(
    "SELECT id, key, label, kind, color FROM build_crews ORDER BY id"
  ).all();
  return results || [];
}

export async function crewMap(env) {
  const list = await listCrews(env);
  const byId = {}, byKey = {};
  for (const c of list) { byId[c.id] = c; byKey[c.key] = c; }
  return { list, byId, byKey, shedpro: byKey[SHEDPRO_KEY] || list[0] };
}

export async function assignedCrewId(env, submissionId) {
  await ensureCrewTables(env);
  const row = await env.DB.prepare(
    "SELECT crew_id FROM job_crew_assignments WHERE submission_id=?"
  ).bind(Number(submissionId)).first();
  return row && row.crew_id != null ? Number(row.crew_id) : null;
}

export async function setJobCrew(env, submissionId, crewId, assignedBy) {
  await ensureCrewTables(env);
  const sid = Number(submissionId);
  const sub = await env.DB.prepare("SELECT id, status FROM submissions WHERE id=?").bind(sid).first();
  if (!sub) return { error: "no such order", status: 404 };
  if (sub.status !== "won") return { error: "Assign a build partner only once the job is won", status: 409 };
  const { byId, shedpro } = await crewMap(env);
  /* ShedPro (default) is stored as no row, so existing jobs stay unassigned
     and still count as Nando's crew. */
  if (crewId == null || Number(crewId) === Number(shedpro.id)) {
    await env.DB.prepare("DELETE FROM job_crew_assignments WHERE submission_id=?").bind(sid).run();
    return { ok: true, submission_id: sid, crew_id: null, crew: shedpro };
  }
  const crew = byId[Number(crewId)];
  if (!crew) return { error: "Unknown crew", status: 400 };
  const now = new Date().toISOString();
  await env.DB.prepare(
    `INSERT INTO job_crew_assignments (submission_id, crew_id, assigned_at, assigned_by)
     VALUES (?,?,?,?)
     ON CONFLICT(submission_id) DO UPDATE SET
       crew_id=excluded.crew_id, assigned_at=excluded.assigned_at, assigned_by=excluded.assigned_by`
  ).bind(sid, Number(crewId), now, assignedBy || null).run();
  return { ok: true, submission_id: sid, crew_id: Number(crewId), crew };
}

export async function assignmentOf(env, submissionId) {
  const { shedpro, byId } = await crewMap(env);
  const cid = await assignedCrewId(env, submissionId);
  const crew = cid != null && byId[cid] ? byId[cid] : shedpro;
  return { crew_id: cid, crew, defaulted: cid == null };
}

/* Load every won-order install in a date window, with assigned crew (null =
   ShedPro). Used by the Shop calendar and by conflict checks. */
export async function scheduleEvents(env, { from, to } = {}) {
  await ensureCrewTables(env);
  const where = ["s.status = 'won'"];
  const args = [];
  if (from) { where.push("i.install_date >= ?"); args.push(from); }
  if (to) { where.push("i.install_date <= ?"); args.push(to); }
  const sql =
    `SELECT i.id, i.submission_id, i.item, i.install_date, i.days,
            a.crew_id AS assigned_crew_id
     FROM installs i
     JOIN submissions s ON i.submission_id = s.id
     LEFT JOIN job_crew_assignments a ON a.submission_id = i.submission_id
     WHERE ` + where.join(" AND ");
  const { results } = await env.DB.prepare(sql).bind(...args).all();
  return results || [];
}

export async function warningsForStages(env, submissionId, stages) {
  if (!stages || !stages.length) return [];
  const { shedpro, byId } = await crewMap(env);
  const assigned = await assignedCrewId(env, submissionId);
  const existing = await scheduleEvents(env);
  const warnings = [];
  for (const st of stages) {
    const cand = { item: st.item, install_date: st.install_date, days: st.days, assigned_crew_id: assigned };
    const hits = findCrewConflicts(existing, cand, { shedproId: shedpro.id, ignoreSubmissionId: submissionId });
    if (!hits.length) continue;
    warnings.push({
      item: st.item,
      install_date: st.install_date,
      crew_id: effectiveCrewId(st.item, assigned, shedpro.id),
      message: conflictWarningText(hits, byId),
      conflicts_with: hits.map((h) => ({
        id: h.id, submission_id: h.submission_id, item: h.item, install_date: h.install_date
      }))
    });
  }
  return warnings;
}

/* Annotate calendar rows with the effective crew and a same-crew conflict flag. */
export function annotateSchedule(installs, crews) {
  const shedpro = crews.shedpro;
  const byId = crews.byId;
  const slim = (installs || []).map((r) => ({
    id: r.id,
    submission_id: r.submission_id,
    item: r.item,
    install_date: r.install_date,
    days: r.days,
    assigned_crew_id: r.assigned_crew_id != null ? r.assigned_crew_id : (r.crew_id != null ? r.crew_id : null)
  }));
  return (installs || []).map((r, idx) => {
    const assigned = slim[idx].assigned_crew_id;
    const eid = effectiveCrewId(r.item, assigned, shedpro.id);
    const crew = byId[eid] || shedpro;
    const hits = findCrewConflicts(slim, slim[idx], { shedproId: shedpro.id, ignoreInstallId: r.id });
    return {
      ...r,
      assigned_crew_id: assigned,
      crew_id: crew.id,
      crew_key: crew.key,
      crew_label: crew.label,
      crew_color: crew.color,
      crew_kind: crew.kind,
      conflict: hits.length > 0
    };
  });
}

export function partnerSiteInstalls(installs) {
  return (installs || []).filter((i) => isSiteItem(i.item));
}

export function isBuildPartnerRole(role) {
  return role === "build_partner";
}

export function isBuilderLikeRole(role) {
  return role === "builder" || role === "build_partner";
}
