/* WHO WORKED WITH THE CUSTOMER — the closer on a quote, and the name an
 * emailed quote is signed with.
 *
 * ONE PLACE TO EDIT: the CLOSERS list below. Add, rename or remove a closer
 * here and every picker (admin quote page, partner lead page), the email
 * signature, and the server-side check all follow. Nothing else lists names.
 *
 *   id     stable key stored on the quote (submissions.closer). Never reuse
 *          an id for a different person.
 *   name   full name, for the picker and for commission reports.
 *   first  what the email is signed with: "<first>, ShedPro".
 *   teams  OPTIONAL. Partner teams (portals.js SALES_TEAMS keys) that may pick
 *          this closer. Leave it off and every team sees them. Admin and the
 *          sales role always see every closer.
 *
 * A partner team with NO closers on this list gets no picker and no
 * requirement: its quote emails are signed with the logged-in rep's own first
 * name ("<First>, ShedPro", plain "ShedPro" if the login has no name), and no
 * closer is stored. They are never signed as somebody from another team.
 *
 * The owner is a separate choice (OWNER_CLOSER): offered on the admin
 * (owner) login only, never to partner teams or the sales role.
 *
 * Emails always go from info@shedpro-utah.com; this only decides the sign-off.
 * No one is ever signed as Cristian Sandoval.
 */

export const CLOSERS = [
  { id: "kayden", name: "Kayden Carlos", first: "Kayden", teams: ["absolute_built"] },
  { id: "cameron", name: "Cameron Cornejo", first: "Cameron", teams: ["absolute_built"] },
  { id: "jonathon", name: "Jonathon Flaks", first: "Jonathon", teams: ["absolute_built"] }
];

export const OWNER_CLOSER = { id: "fernando", name: "Fernando (owner)", first: "Fernando", owner: true };

/* "<First>, ShedPro" — the one place the sign-off format is written. */
export function closerSignatory(closer) {
  return closer && closer.first ? closer.first + ", ShedPro" : "";
}

/* actor: { kind: "admin" | "sales" | "partner", team?: string } */
export function closersFor(actor) {
  const kind = actor && actor.kind;
  const team = actor && actor.team;
  const list = CLOSERS.filter((c) => !c.teams || kind !== "partner" || c.teams.indexOf(team) !== -1);
  return kind === "admin" ? list.concat([OWNER_CLOSER]) : list;
}

export function findCloserFor(actor, id) {
  const key = String(id == null ? "" : id).trim().toLowerCase();
  if (!key) return null;
  return closersFor(actor).filter((c) => c.id === key)[0] || null;
}

/* Looks a closer up across everyone (to label what is already stored). */
export function closerById(id) {
  const key = String(id == null ? "" : id).trim().toLowerCase();
  return CLOSERS.concat([OWNER_CLOSER]).filter((c) => c.id === key)[0] || null;
}

/* Who is choosing, as a short key kept on the quote: "admin", "sales" or
   "team:<team>". Used to default the picker to what this group used last. */
export function closerActorKey(actor) {
  const kind = actor && actor.kind;
  if (kind === "partner") return "team:" + ((actor && actor.team) || "");
  return kind === "sales" ? "sales" : "admin";
}

export function publicClosers(actor) {
  return closersFor(actor).map((c) => ({ id: c.id, name: c.name, first: c.first, signatory: closerSignatory(c) }));
}

const closerColsReady = new WeakSet();
export async function ensureCloserColumns(env) {
  if (closerColsReady.has(env.DB)) return;
  const { results } = await env.DB.prepare("PRAGMA table_info(submissions)").all();
  const have = new Set((results || []).map((r) => r.name));
  for (const c of ["closer", "closer_name", "closer_set_at", "closer_set_by"]) {
    if (!have.has(c)) await env.DB.prepare("ALTER TABLE submissions ADD COLUMN " + c + " TEXT").run();
  }
  closerColsReady.add(env.DB);
}

/* The closer to pre-select: the one already on this quote, else the last one
   chosen on any of this customer's quotes, else the last one this same group
   (admin / sales / partner team) chose. A stored closer who has since been
   removed from CLOSERS, or is not offered to this actor, is skipped. */
export async function defaultCloserId(env, actor, submissionId, customerId) {
  await ensureCloserColumns(env);
  const ok = (id) => (id && findCloserFor(actor, id) ? id : null);
  if (submissionId) {
    const own = await env.DB.prepare("SELECT closer FROM submissions WHERE id = ?").bind(Number(submissionId)).first();
    const hit = ok(own && own.closer);
    if (hit) return hit;
  }
  if (customerId) {
    const { results } = await env.DB.prepare(
      "SELECT closer FROM submissions WHERE customer_id = ? AND closer IS NOT NULL AND closer != '' ORDER BY closer_set_at DESC, id DESC LIMIT 10"
    ).bind(Number(customerId)).all();
    for (const r of results || []) { const hit = ok(r.closer); if (hit) return hit; }
  }
  const { results } = await env.DB.prepare(
    "SELECT closer FROM submissions WHERE closer_set_by = ? AND closer IS NOT NULL AND closer != '' ORDER BY closer_set_at DESC, id DESC LIMIT 10"
  ).bind(closerActorKey(actor)).all();
  for (const r of results || []) { const hit = ok(r.closer); if (hit) return hit; }
  return null;
}

/* Stores the closer on the quote. Returns the closer, or null when this actor
   may not pick that id (nothing is written then). */
export async function saveCloser(env, actor, submissionId, id) {
  const closer = findCloserFor(actor, id);
  if (!closer) return null;
  await ensureCloserColumns(env);
  await env.DB.prepare(
    "UPDATE submissions SET closer = ?, closer_name = ?, closer_set_at = ?, closer_set_by = ? WHERE id = ?"
  ).bind(closer.id, closer.name, new Date().toISOString(), closerActorKey(actor), Number(submissionId)).run();
  return closer;
}

/* Sign-off for a team with no closers: the logged-in rep's own first name. */
export function ownSignatory(sessName) {
  const first = String(sessName || "").trim().split(/\s+/)[0] || "";
  return /^[A-Za-z'\-]+$/.test(first) ? first.charAt(0).toUpperCase() + first.slice(1) + ", ShedPro" : "ShedPro";
}

/* "<First>, ShedPro" for the closer saved on a quote, else the fallback. */
export async function savedCloserSignatory(env, submissionId, fallback) {
  if (!submissionId) return fallback;
  await ensureCloserColumns(env);
  const row = await env.DB.prepare("SELECT closer FROM submissions WHERE id = ?").bind(Number(submissionId)).first();
  const c = closerById(row && row.closer);
  return c ? closerSignatory(c) : fallback;
}
