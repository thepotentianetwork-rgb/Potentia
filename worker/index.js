// Potentia backend Worker — serves three things from one place:
//  1. /chat            — the AI assistant widget (assistant.js)
//  2. /admin/*          — password-gated dashboard for the shed company
//                         partner: view submissions, edit pricing
//     /shed/pricing     — public: current pricing (for their site to read)
//     /shed/submit      — public: customer design submissions land here
//     /shed/consult     — public: "talk to a designer" call-back requests
//  3. /crm/*            — Potentia's own client CRM (web-design clients:
//                         pipeline, retainers, edit requests). Its own
//                         password and its own session scope — the shed
//                         partner's login does not open it. See the CRM
//                         section near the bottom of this file.
//
// See README.md for full deployment steps (secrets, D1 database, etc).
//
// worker/pricing.js holds the whole SELL/COST pricing engine — it never
// ships to a browser. This is a static import (not per-request dynamic
// import) so it's evaluated once when the isolate boots, same as every
// other module-level const here.

import { computePricing, repriceFinish, applyPricingOverrides, mergedPricingConfig, SELL, interiorPrice, insulationSell, foundationFinishPrice, gravelFoundationPrice, porchLineFor, porchDeckLineFor, porchIsPartialFor, porchLenFtFor, wallAreaFt, sellDoorUpcharge, sellPerSqft, flooringPrice, clampMarginTarget, elecIncludesFor, sellBarLedge, sprinklerHeadPrice, sprinklerFeet, concretePromoAmount, cardFeeSettings, cashDiscountSettings, concreteScopeFor, porchAddsSize, padSqftFor } from "./pricing.js";
import { applyColorEdit, detailsWithColors } from "./colors.js";
import { ensureChosenColumn, chooseQuote, quotedAverage } from "./quotehistory.js";
import { ensureNoteEditTables, editCrmNote, deleteCrmNote, editCustomerNotes, listNoteEdits } from "./noteedits.js";
import { runLeadPipeline, ensureLeadPipelineTables, listSegments, setSegmentEnabled, seedLeadSources, tradeLabels, recheckLeads, SEGMENTS, seedIntlSources, listIntlSegments, setIntlSourcesEnabled, intlCityList, listIntlLeads, setIntlLeadStatus, intlLeadEvidence, listIntlDuplicates, resolveIntlDuplicate } from "./leadpipeline.js";
import { crawlSite } from "./intlcrawl.js";
import { analyzeIntlLead } from "./intlaudit.js";
import { listTemplates, saveTemplate, createDraftCampaign, listCampaigns, getCampaign, editMessage, setCampaignStatus, listSuppressions, addSuppression, handleUnsubscribe, runOutreachTick, nandoApprove, setDryRun, resumeCampaign, sendStatus, dryRunReport, handleResendWebhook } from "./intlcampaigns.js";
import { PAD6_ID, pad6Amount, scopeWithPadUpgrade, quoteLines, compedMap, padPromoOf, overridePays, shedStyleName, travelAmount, cardUpliftOf, cashDiscountPctLabel, cashDiscountDisclosure, withIncentiveAdds } from "./quotelines.js";
import { fullAddress } from "./address.js";
import { buildSpecLines, designLinkFor } from "./buildspec.js";
import { planBuild, foundationKind, anchorLabel, STAGE_LABELS } from "./schedule.js";
import { trackPhases, trackComplete, trackChangeWindow } from "./tracker.js";
import { scheduleMessage } from "./schedulemsg.js";
import { productionKpis } from "./production.js";
import { dashDay, daysBetween, agoLabel, monthToDate, daySeries,
         stagesInWindow, pickFollowUps, renderThumb } from "./dashboard.js";
import { buildInvoice, splitPayments, fromCents, toCents, usd, fingerprint, balanceSummary,
         buildPhaseInvoice, buildTogetherInvoice, togetherStatus, phaseStatus, parseAlloc,
         addCardFee, splitFee, bankFooterNote, LIMITS,
         addCashDiscount, paidDiscountCents, manualDiscountCents, creditCentsOf, discountCentsOf,
         DISCOUNT_METHODS, cardBillFooterNote, bankBillFooterNote, addConcreteScope, depositAsQuote,
         quoteLinesForBuild, inferPhaseDepositRates,
         normalizeCustomLines, addCustomLines, buildCustomOnlyInvoice } from "./invoices.js";
import { ensureCustomer, createAndSendInvoice, voidInvoice, deleteDraftInvoice, getInvoice, invoiceMethods, sendDraftInvoice } from "./stripe.js";
import { verifyStripeSignature, timingSafeEqual } from "./stripewebhook.js";
import { findCustomerDesign } from "./customerdesign.js";
import { runQuery, parseQueryParams } from "./crmquery.js";
import { loadPotentiaReport } from "./potentiacrm.js";
import { loadBriefing, loadEmails, loadLeadDetail, loadRows, buildBriefing, buildDraft, parseBriefingParams, briefingRateOk, NO_SIDE_EFFECTS } from "./briefing.js";
import { runAutoDormant, ensureStatusChangedColumn } from "./dormant.js";
import { makeThreadFetcher, gmailSelfAddresses } from "./gmail.js";
import { handlePortal, salesMayUse, autoCustomerLogin, autoCustomerLoginSweep, editInstall, clearDelay, openDelays, customerSchedule } from "./portals.js";
import { listPartnerActivity } from "./partnercrm.js";
import { TEXTING_MESSAGE_TYPES, TEXTING_STATUSES, TEXTING_SCHEMA_SQL, validateTextingSubmission, textingTokenShape, textingClean } from "./textingonboarding.js";
import { DISCOVERY_SCHEMA_SQL, validateDiscoverySubmission } from "./crmdiscovery.js";
import { addonConfigViolations, deltaRedline, upsellEligible, parseUpsellDetails, commissionFor, commissionView, UPSELL_COMMISSION_RATE } from "./upsell.js";
import { closerSignatory, closerById, publicClosers, saveCloser, defaultCloserId, ensureCloserColumns } from "./closers.js";
import { partnerPriceOverrideField, partnerAllowsDiscount, PARTNER_INVOICE_KINDS, sendMailerTest } from "./partnerbilling.js";
import { partnerAllowsCashCheck, handleAdminIncentiveRoutes } from "./partnerincentives.js";
import { padUpgradeStatus, padUpgradeEntry, withPadUpgrade, refreshPadUpgrade } from "./padupgrade.js";
import { scheduleSubmissionAlert } from "./submissionalert.js";
import { markCustomerScheduled, createConsult, cancelConsult, customerSchedulingView, listAllConsults } from "./scheduling.js";
import { ensureCrewTables, crewMap, annotateSchedule, warningsForStages, assignmentOf, isSaturdayOnlyCrew, planPartnerBuild, partnerTakenDays, openSaturdaySlots } from "./crews.js";
import { ensureJobLineItemTables, attachLineItems, listLineItemsForSubs, parseLineItemFields, createLineItem, updateLineItem, cancelLineItem, applyLineItem, eventsForItem, totalsWith, adjustmentFromItem } from "./lineitems.js";

// Every (style, width) combination the designer's DOOR_SIZES catalog offers
// a tile for — kept in sync with that catalog by hand, same as WINDOW_CATALOG
// is kept in sync with pricing.js. Only style+width are needed: sellDoorUpcharge
// buckets purely off those two, never off the shed's own config.
const DOOR_PRICE_ENTRIES = [
  ["basic", 36], ["craftsman", 36], ["xtrim", 36], ["arch", 36], ["panel4", 36],
  ["basic", 42], ["craftsman", 42], ["xtrim", 42], ["arch", 42], ["panel4", 42],
  ["basic", 60], ["craftsman", 60], ["xtrim", 60], ["arch", 60], ["panel4", 60],
  ["basic", 72], ["craftsman", 72], ["xtrim", 72], ["arch", 72], ["panel4", 72],
  ["basic", 84], ["craftsman", 84], ["xtrim", 84], ["arch", 84], ["panel4", 84],
  ["res6", 36], ["reshalf", 36], ["resfull", 36], ["res6B", 36], ["reshalfB", 36], ["resfullB", 36],
  ["resDouble", 72], ["resDoubleFull", 72], ["resDoubleFullB", 72],
  ["slideglass", 70], ["slideglassB", 70],
  ["rollup", 72], ["rollup", 84], ["rollup", 96],
  ["cedar", 60], ["cedar", 72], ["cedar", 84], ["cedar", 96],
  ["cedarSingle", 36], ["cedarSingle", 42],
  ["fairytale", 36]
];
function computeDoorPrices() {
  const out = {};
  DOOR_PRICE_ENTRIES.forEach(([style, w]) => {
    out[style + "@" + w] = sellDoorUpcharge({ style, w });
  });
  return out;
}

const ALLOWED_ORIGINS = [
  "https://potentianetwork.com",
  "https://www.potentianetwork.com",
  "https://shedpro-utah.com",
  "https://www.shedpro-utah.com"
];
/* Local dev origins are only honoured when the Worker is started with
   ALLOW_LOCALHOST="1" (a .dev.vars / wrangler dev setting, never a prod var).
   EXTRA_ALLOWED_ORIGINS (comma-separated, exact https origins) lets a new
   tenant's domain be added without a code change. Set per request in fetch(). */
const DEV_ORIGINS = ["http://localhost:8080"];
let activeOrigins = ALLOWED_ORIGINS;
function configureOrigins(env) {
  const extra = String((env && env.EXTRA_ALLOWED_ORIGINS) || "")
    .split(",").map((o) => o.trim()).filter((o) => /^https:\/\/[a-z0-9.-]+$/i.test(o));
  activeOrigins = ALLOWED_ORIGINS.concat(extra,
    env && env.ALLOW_LOCALHOST === "1" ? DEV_ORIGINS : []);
}

const SYSTEM_PROMPT = `You are the AI assistant embedded on the Potentia Studio website. Potentia builds two things: custom, hand-built websites — no templates, no bloated platforms, 72-hour turnaround, free domain for the first year — and the software a business runs on once the work arrives: fully custom CRMs and tailored sales platforms with data tracking. The website is where a client starts, not the whole offer; Potentia is looking for clients who want to grow with them over years, adding each piece when they need it rather than buying everything at once.

Stage One — the website (yours outright, no page builder underneath):
Tier 1 — Home & Contact Site: two pages, who you are and how to reach you. 3 images, free domain (1 year). Includes a monthly plan for hosting & upkeep; edits after the first 7 days of launch are billed per change request.
Tier 2 — Home, Gallery & Contact Site: everything in Tier 1, plus a gallery page (12 photos and 1 featured video). For businesses where seeing the work is what makes the customer call. Includes a monthly plan to edit, manage & update photos.
Tier 3 — Gallery Site + Scheduling: everything in Tier 2, plus a live booking calendar — the customer picks a service and books a slot instead of waiting on a callback. Includes a monthly plan for the calendar & ongoing management.

Stage Two — the system (scoped and quoted per business):
Fully Custom CRM: the software that manages the work once it arrives, built around the client's own pipeline stages and language, not a template. Website leads captured automatically, call logs, notes and follow-ups, per-person lead ownership, role-based access, their data exportable any time. Includes a monthly plan for hosting, support and changes.
Sales Platform & Data Tracking: the tool the client's team works in all day — quoting, configuring, scheduling, inventory, customer portals — with live pipeline and revenue reporting underneath. Built in stages so each piece earns its keep before the next. Two logins are included and further logins are charged monthly per person.

Add-ons, available at any stage: AI Chat Assistant (like this one!), Lead Alerts & Monthly Reporting, Promotional Video, Google Business Setup, Google Profile Management (monthly), AI Content Engine (monthly), Professional Photography, Logo Vectorization, Service Menu Design.

Important: Potentia does not publish prices publicly — every quote is custom. NEVER state or guess a dollar amount, even if asked directly or pressured. If asked about cost, explain that pricing is tailored to the project and invite them to share project details on the contact page or by calling/texting (435) 277-0764; Potentia responds within 24 hours.

Be warm, concise, and confident — a few sentences at most. You are a live example of what Potentia builds (the AI Chat Assistant add-on), so when it's natural you can mention that this chat is itself a sample of it. Don't be pushy. If asked something unrelated to Potentia or web design, answer briefly and steer back.`;

/* Session lifetime for admin, CRM and lead-generator sessions. 4 hours
   (was 12): long enough for a working block, short enough that a token left
   on a shared machine or leaked from localStorage dies the same afternoon.
   Every session is ALSO a row in the `sessions` table, so it can be revoked
   (logout) before this runs out. */
const SESSION_TTL_MS = 4 * 60 * 60 * 1000; // 4 hours

/* Who is on the phones. Overridden by CRM_CALLERS so the roster changes in
   Cloudflare rather than in a deploy. A fixed list rather than a free-text
   box on purpose: "Fernando M", "fernando" and "Fernando" are three owners
   of the same lead, and nobody notices until someone asks whose it is. */
const DEFAULT_CALLERS = "Fernando M, Alejandro A";

/* HOW A CUSTOMER REACHES THE SHOP from their tracking page. Overridable,
   because a wrong phone number on a page a customer is already looking at is
   the most expensive typo in the building. */
const SHOP_EMAIL = "shedprollc.utah@gmail.com";
const SHOP_PHONE = "435-277-0764";
function shopEmail(env) { return String((env && env.SHOP_EMAIL) || SHOP_EMAIL); }
function shopPhone(env) { return String((env && env.SHOP_PHONE) || SHOP_PHONE); }

/* ---------------------------------------------------------------------------
   RATE LIMITING
   Every /shed/* endpoint below and /chat are public by necessity — a customer
   has to be able to use them without logging in — which means anyone with curl
   can call them too. What that costs is not the same everywhere:

     /chat          spends the Anthropic key. Real money, per call.
     /shed/submit   writes a lead, uploads the perspective render (3MB) to R2,
                    and makes a geocoding request.
     /shed/consult  writes a lead.
     /shed/design   writes a row.
     /shed/quote    CPU only — but the designer calls it on EVERY change, so
                    its ceiling has to be high enough for someone genuinely
                    designing a shed for an hour.

   Counters live in D1 rather than KV on purpose: D1 is already bound, so this
   needs no new binding and nothing done in the Cloudflare dashboard. KV would
   be the more natural fit at scale and is worth moving to if traffic ever
   justifies it.

   Two rules this must never break:
     - It FAILS OPEN. If the table is missing, D1 is slow, or anything throws,
       the request is allowed. A rate limiter that blocks paying customers
       during a database wobble is worse than the abuse it prevents.
     - It never blocks the admin. Staff endpoints are behind requireAuth and
       are not rate limited at all.
--------------------------------------------------------------------------- */
const _rateTableReady = new WeakSet();
async function ensureRateTable(env) {
  const binding = env.DB;
  if (!binding) return;
  if (_rateTableReady.has(binding)) return;
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS rate_limits (
      bucket TEXT PRIMARY KEY,
      count INTEGER NOT NULL,
      window_start INTEGER NOT NULL
    )`
  ).run();
  _rateTableReady.add(binding);
}

function clientIp(request) {
  // CF-Connecting-IP is set by Cloudflare itself and cannot be spoofed by the
  // caller; X-Forwarded-For can be, so it is deliberately not consulted.
  return request.headers.get("CF-Connecting-IP") || "unknown";
}

/**
 * Fixed-window counter. Returns { ok } and, when refused, how many seconds
 * until the window rolls over.
 *
 * A fixed window lets someone send up to 2x the limit across a window
 * boundary. That is a known and accepted property here: the point is to stop
 * a loop running all night, not to police the exact shape of a burst, and the
 * alternative costs a second round trip on every request.
 */
async function rateLimit(request, env, name, limit, windowSec) {
  const ip = clientIp(request);
  if (ip === "unknown") return { ok: true };          // no key to count against
  const now = Math.floor(Date.now() / 1000);
  const bucket = name + ":" + ip;
  try {
    await ensureRateTable(env);
    const row = await env.DB.prepare(
      "SELECT count, window_start FROM rate_limits WHERE bucket = ?"
    ).bind(bucket).first();

    if (!row || now - row.window_start >= windowSec) {
      await env.DB.prepare(
        "INSERT INTO rate_limits (bucket, count, window_start) VALUES (?,1,?) " +
        "ON CONFLICT(bucket) DO UPDATE SET count = 1, window_start = excluded.window_start"
      ).bind(bucket, now).run();
      // Opportunistic pruning — roughly one request in fifty pays for it, so
      // the table cannot grow without bound and no cron is needed.
      if (Math.random() < 0.02) {
        await env.DB.prepare("DELETE FROM rate_limits WHERE window_start < ?")
          .bind(now - 86400).run().catch(() => {});
      }
      return { ok: true };
    }

    if (row.count >= limit) {
      return { ok: false, retryAfter: Math.max(1, row.window_start + windowSec - now) };
    }
    await env.DB.prepare("UPDATE rate_limits SET count = count + 1 WHERE bucket = ?")
      .bind(bucket).run();
    return { ok: true };
  } catch (e) {
    return { ok: true };                               // fail open, always
  }
}

function tooMany(retryAfter, origin) {
  return new Response(
    JSON.stringify({ error: "Too many requests. Please try again shortly." }),
    { status: 429, headers: { ...corsHeaders(origin), "Content-Type": "application/json",
                              "Retry-After": String(retryAfter || 60) } }
  );
}

/* A form field no human ever sees, so anything that fills it in is automated.
   Accepted and answered with a normal 200 rather than an error: a bot told it
   failed simply tries again differently, whereas one told it succeeded moves
   on. Nothing is written either way. */
function looksAutomated(body) {
  return typeof body === "object" && body !== null &&
         typeof body.website === "string" && body.website.trim() !== "";
}

function corsHeaders(origin) {
  const allow = activeOrigins.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    /* Every custom header the pages send has to be named here or the browser
       blocks the request at the preflight, before the Worker ever sees it —
       and reports it as a network failure, which sends you looking at the
       server for something the browser did. */
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Leads-Unlock",
    "Vary": "Origin"
  };
}

function json(data, status, origin) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { ...corsHeaders(origin), "Content-Type": "application/json" }
  });
}

// ---- base64url helpers (Workers has btoa/atob but not base64url) ----
function bufToBase64Url(buf) {
  const bytes = new Uint8Array(buf);
  let bin = "";
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function base64UrlToBuf(str) {
  str = str.replace(/-/g, "+").replace(/_/g, "/");
  while (str.length % 4) str += "=";
  const bin = atob(str);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes.buffer;
}
function strToBase64Url(str) {
  return btoa(unescape(encodeURIComponent(str))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function base64UrlToStr(str) {
  str = str.replace(/-/g, "+").replace(/_/g, "/");
  while (str.length % 4) str += "=";
  return decodeURIComponent(escape(atob(str)));
}

// ---- session tokens: HMAC-signed, then checked against the sessions table ----
async function signToken(secret, payload) {
  const dataStr = JSON.stringify(payload);
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(dataStr));
  return `${strToBase64Url(dataStr)}.${bufToBase64Url(sig)}`;
}
async function verifyToken(secret, token) {
  if (!token || token.indexOf(".") === -1) return null;
  const [dataB64, sigB64] = token.split(".");
  try {
    const dataStr = base64UrlToStr(dataB64);
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    const valid = await crypto.subtle.verify("HMAC", key, base64UrlToBuf(sigB64), new TextEncoder().encode(dataStr));
    if (!valid) return null;
    const payload = JSON.parse(dataStr);
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch (e) {
    return null;
  }
}
/* timingSafeEqual now lives in stripewebhook.js, imported above — the
   webhook needs the same comparison and two of them is one too many. */
function bearerToken(request) {
  const auth = request.headers.get("Authorization") || "";
  return auth.startsWith("Bearer ") ? auth.slice(7) : "";
}
/* ---- per-area session secrets + server-side revocable sessions ----
   Each area signs with its own secret: ADMIN_SESSION_SECRET (shed admin),
   CRM_SESSION_SECRET (Potentia CRM), LEADS_SESSION_SECRET (lead-generator
   unlock). A new secret that is unset falls back to ADMIN_SESSION_SECRET so an
   existing deploy keeps working — production should set all three, distinct.
   The payload flag (admin/crm/leads) is still checked as a second guard. */
const SESSION_AREAS = { admin: "ADMIN_SESSION_SECRET", crm: "CRM_SESSION_SECRET", leads: "LEADS_SESSION_SECRET", portal: "PORTAL_SESSION_SECRET" };
function sessionSecret(env, area) {
  return env[SESSION_AREAS[area]] || env.ADMIN_SESSION_SECRET || null;
}
// Admin sessions live in the shed DB; CRM + leads sessions in the CRM DB.
function sessionDb(env, area) {
  return (area === "admin" || area === "portal") ? env.DB : (env.CRM_DB || env.DB);
}
const ensuredSessionDbs = new WeakSet();
async function ensureSessionsTable(db) {
  if (ensuredSessionDbs.has(db)) return;
  await db.prepare(
    `CREATE TABLE IF NOT EXISTS sessions (
       id TEXT PRIMARY KEY,
       area TEXT NOT NULL,
       issued_at INTEGER NOT NULL,
       expires_at INTEGER NOT NULL,
       revoked_at INTEGER
     )`
  ).run();
  ensuredSessionDbs.add(db);
}
function newSessionId() {
  const b = new Uint8Array(24);
  crypto.getRandomValues(b);
  return bufToBase64Url(b.buffer);
}
// Creates the server-side row and returns the signed token, or null when the
// area is not configured (no secret / no DB) — callers answer 5xx then.
async function issueSession(env, area, extra) {
  const secret = sessionSecret(env, area);
  const db = sessionDb(env, area);
  if (!secret || !db) return null;
  await ensureSessionsTable(db);
  const now = Date.now();
  const sid = newSessionId();
  const exp = now + SESSION_TTL_MS;
  await db.prepare("INSERT INTO sessions (id, area, issued_at, expires_at, revoked_at) VALUES (?,?,?,?,NULL)")
    .bind(sid, area, now, exp).run();
  /* Opportunistic cleanup of long-dead rows; never blocks a login. */
  try {
    await db.prepare("DELETE FROM sessions WHERE expires_at < ?").bind(now - 7 * 24 * 60 * 60 * 1000).run();
  } catch (e) {}
  return signToken(secret, { ...(extra || {}), [area]: true, sid, exp });
}
// Signature + flag + sessions row (exists, same area, not revoked, not expired).
async function verifySession(env, area, token) {
  const secret = sessionSecret(env, area);
  const db = sessionDb(env, area);
  if (!secret || !db || !token) return null;
  const payload = await verifyToken(secret, token);
  if (!payload || payload[area] !== true || typeof payload.sid !== "string" || !payload.exp) return null;
  try {
    await ensureSessionsTable(db);
    const row = await db.prepare("SELECT area, expires_at, revoked_at FROM sessions WHERE id = ? LIMIT 1")
      .bind(payload.sid).first();
    if (!row || row.area !== area || row.revoked_at != null || Date.now() > Number(row.expires_at)) return null;
  } catch (e) {
    console.error("session lookup failed", e);
    return null; // fail closed
  }
  return payload;
}
async function revokeSession(env, area, token) {
  const payload = await verifySession(env, area, token);
  if (!payload) return false;
  await sessionDb(env, area).prepare("UPDATE sessions SET revoked_at = ? WHERE id = ? AND revoked_at IS NULL")
    .bind(Date.now(), payload.sid).run();
  return true;
}
// Shed-partner admin session.
async function requireAuth(request, env) {
  const tok = bearerToken(request);
  const a = await verifySession(env, "admin", tok);
  if (a) return a;
  /* Sales role: same CRM screens, allow-listed routes only (portals.js). */
  const p = await verifySession(env, "portal", tok);
  if (p && p.role === "sales" && salesMayUse(request.method, new URL(request.url).pathname)) return p;
  return null;
}
async function requireOwner(request, env) {
  return verifySession(env, "admin", bearerToken(request));
}
function isLimitedSeller(actor) {
  return !!(actor && actor.role === "sales");
}
function rejectLimitedSellerPricing(actor, body, surface, origin) {
  if (!isLimitedSeller(actor)) return null;
  const field = partnerPriceOverrideField(body, surface);
  if (!field) return null;
  return json({
    error: "Sales accounts cannot apply or change discounts or prices. Quotes and invoices use standard CRM pricing. Existing discounts already on the quote are kept as-is.",
    code: "discounts_forbidden",
    field
  }, 403, origin);
}
// Potentia's own client CRM session — see the CRM section further down.
async function requireCrmAuth(request, env) {
  return verifySession(env, "crm", bearerToken(request));
}

/* A second gate in front of the lead generator. Everyone working the phones
   gets a CRM login; the generator spends real money and rewrites the search
   grid, and that is not something a caller should be able to do by accident.

   Enforced here rather than by hiding the section, because a hidden button is
   not a lock — the endpoints are one fetch away from anyone with a login.

   The unlock token is sent in its own header. Piggybacking on Authorization
   would mean a caller's CRM token being swapped out for this one. */
async function leadsGate(request, env) {
  /* 401 and 403 mean different things to the page: a 401 sends someone to the
     login screen, a 403 shows the unlock box. Collapsing both into one would
     bounce a signed-in caller to a login they have already done. */
  if (!(await requireCrmAuth(request, env))) return { status: 401, error: "Unauthorized" };
  const raw = request.headers.get("X-Leads-Unlock") || "";
  const payload = await verifySession(env, "leads", raw);
  if (!payload) return { status: 403, error: "Locked" };
  return null;
}

/* LEADS_PASSWORD only — deliberately no fall back to ADMIN_PASSWORD, which is
   what unlocks prices in the ShedPro designer. Those are two different jobs
   for two different businesses: showing a customer their shed price is a
   thing every ShedPro staffer does all day, and spending Potentia's money
   sourcing leads is not. One password doing both means the first is handed
   out until the second is no longer protected.

   Unset means nobody can unlock, which is the right way round to fail: the
   generator spends money, so "no password configured" has to mean shut, not
   open. */
function leadsPassword(env) {
  return env.LEADS_PASSWORD || null;
}

// ---- /chat: AI assistant ----
async function handleChat(request, env, origin) {
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ error: "Invalid JSON" }, 400, origin);
  }

  const incoming = Array.isArray(body.messages) ? body.messages : [];
  const messages = incoming
    .slice(-20)
    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }));

  if (messages.length === 0) return json({ error: "No messages" }, 400, origin);
  if (!env.ANTHROPIC_API_KEY) return json({ error: "Server not configured" }, 500, origin);

  let upstream;
  try {
    upstream = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": env.ANTHROPIC_API_KEY,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({ model: "claude-haiku-4-5-20251001", max_tokens: 400, system: SYSTEM_PROMPT, messages })
    });
  } catch (e) {
    return json({ error: "Upstream request failed" }, 502, origin);
  }
  if (!upstream.ok) return json({ error: "Upstream error" }, 502, origin);

  const data = await upstream.json();
  const reply = data && data.content && data.content[0] && data.content[0].text
    ? data.content[0].text
    : "Sorry, I didn't catch that — could you rephrase?";
  return json({ reply }, 200, origin);
}

// ---- /admin/login ----
async function handleAdminLogin(request, env, origin) {
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ error: "Invalid JSON" }, 400, origin);
  }
  const password = typeof body.password === "string" ? body.password : "";
  if (!env.ADMIN_PASSWORD || !sessionSecret(env, "admin")) {
    return json({ error: "Server not configured" }, 500, origin);
  }
  if (!timingSafeEqual(password, env.ADMIN_PASSWORD)) {
    return json({ error: "Invalid credentials" }, 401, origin);
  }
  const token = await issueSession(env, "admin");
  if (!token) return json({ error: "Server not configured" }, 500, origin);
  return json({ token }, 200, origin);
}

// ---- customers: find-or-create by email/phone match ----
// Digits only, with a leading US "1" dropped from 11-digit numbers.
function phoneDigits(phone) {
  let d = String(phone || "").replace(/\D/g, "");
  if (d.length === 11 && d[0] === "1") d = d.slice(1);
  return d;
}
const FAKE_PHONES = new Set(["5555555555", "1234567890"]);
function phoneIsMatchable(phone) {
  const d = phoneDigits(phone);
  if (d.length < 10) return false;
  if (/^(\d)\1+$/.test(d)) return false;
  return !FAKE_PHONES.has(d);
}
async function findOrCreateCustomer(env, { name, email, phone, address, city, state, zip }, out) {
  const now = new Date().toISOString();
  let existing = null;
  if (email) {
    existing = await env.DB.prepare("SELECT id FROM customers WHERE email = ? LIMIT 1").bind(email).first();
  }
  let matchedBy = existing ? "email" : null;
  /* PHONE MATCH GUARD (21 Oct 2026). Phone alone merged Jack Lo's quotes into
     Dan's record because both typed the placeholder 000-000-0000. A phone now
     only matches when it is a plausible real number, and never across two
     different emails: only when the existing customer has no email, or the
     submitter gave none (consult) / the same one. */
  if (!existing && phoneIsMatchable(phone)) {
    const digits = phoneDigits(phone);
    const { results } = await env.DB.prepare(
      "SELECT id, email, phone FROM customers WHERE phone IS NOT NULL AND phone != '' ORDER BY id"
    ).all();
    const want = String(email || "").trim().toLowerCase();
    const hit = (results || []).find((c) => {
      if (phoneDigits(c.phone) !== digits) return false;
      const have = String(c.email || "").trim().toLowerCase();
      return !have || !want || have === want;
    });
    if (hit) { existing = { id: hit.id }; matchedBy = "phone"; }
  }
  if (out) out.matchedBy = matchedBy;
  if (existing) {
    /* FILL BLANKS ONLY (Nando, 13 Oct 2026). Both callers are PUBLIC and
       unauthenticated (/shed/submit, /shed/consult), and the match is on an
       email or phone anyone can type. Overwriting here let anybody who knew a
       customer's email replace that customer's phone, address and name on
       their profile. Now a resubmit only fills fields we do not have yet; what
       they typed is still kept on the new submission row itself (name, email,
       phone, details.address...), so nothing is lost and staff can copy a
       genuinely new address across. */
    await env.DB.prepare(
      "UPDATE customers SET name = COALESCE(NULLIF(name, ''), NULLIF(?, '')), email = COALESCE(NULLIF(email, ''), NULLIF(?, '')), " +
        "phone = COALESCE(NULLIF(phone, ''), NULLIF(?, '')), address = COALESCE(NULLIF(address, ''), NULLIF(?, '')), " +
        "city = COALESCE(NULLIF(city, ''), NULLIF(?, '')), state = COALESCE(NULLIF(state, ''), NULLIF(?, '')), " +
        "zip = COALESCE(NULLIF(zip, ''), NULLIF(?, '')), updated_at = ? WHERE id = ?"
    )
      .bind(name || null, email || null, phone || null, address || null, city || null, state || null, zip || null, now, existing.id)
      .run();
    return existing.id;
  }
  const res = await env.DB.prepare(
    "INSERT INTO customers (name, email, phone, address, city, state, zip, created_at, updated_at) VALUES (?,?,?,?,?,?,?,?,?)"
  )
    .bind(name || null, email || null, phone || null, address || null, city || null, state || null, zip || null, now, now)
    .run();
  return res.meta.last_row_id;
}


// ---- lead temperature: manual override + revisit date ----
// The computed temperature (days since last touch) is wrong in the one case
// that matters most: a customer who has told you their timeline. Quote someone
// in September for a build they want in March and the maths says "hot" all
// through September and "dormant" by December, when the truth is the reverse.
//
// So two fields, both optional, on the customer:
//   temp_override — pin the temperature and stop computing it
//   follow_up_at  — the date to pick them back up
//
// The revisit date is what stops a pinned temperature going stale. Marked cold
// until March, the customer surfaces on their own in March rather than sitting
// cold forever in a list nobody rereads.
//
// Added by ALTER TABLE rather than in schema.sql because the customers table is
// already live with data. SQLite has no ADD COLUMN IF NOT EXISTS, so this reads
// the table's own columns first. Cheap no-op once they exist.
const customerTempColumnsReady = new WeakSet();
async function ensureCustomerTempColumns(env) {
  const binding = env.DB;
  if (!binding) return;
  if (customerTempColumnsReady.has(binding)) return;
  const { results } = await env.DB.prepare("PRAGMA table_info(customers)").all();
  const have = (results || []).map((r) => r.name);
  if (have.indexOf("temp_override") === -1) {
    await env.DB.prepare("ALTER TABLE customers ADD COLUMN temp_override TEXT").run();
  }
  if (have.indexOf("follow_up_at") === -1) {
    await env.DB.prepare("ALTER TABLE customers ADD COLUMN follow_up_at TEXT").run();
  }
  customerTempColumnsReady.add(binding);
}

const LEAD_TEMPS = ["hot", "warm", "cold", "dormant"];

// POST /admin/customers/:id/followup — { temperature, follow_up_at }
// Either may be null to clear it: null temperature means go back to computing
// it from activity, null date means no scheduled revisit.
async function handleSetFollowUp(request, env, origin, customerId) {
  await ensureCustomerTempColumns(env);
  const customer = await env.DB.prepare("SELECT id FROM customers WHERE id = ?").bind(customerId).first();
  if (!customer) return json({ error: "Not found" }, 404, origin);

  const body = await request.json().catch(() => ({}));

  let temperature = null;
  if (body.temperature !== null && body.temperature !== undefined && body.temperature !== "") {
    const t = String(body.temperature).toLowerCase().trim();
    if (LEAD_TEMPS.indexOf(t) === -1) return json({ error: "Invalid temperature" }, 400, origin);
    temperature = t;
  }

  let followUpAt = null;
  if (body.follow_up_at) {
    const d = String(body.follow_up_at).trim().slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return json({ error: "Invalid date" }, 400, origin);
    followUpAt = d;
  }

  await env.DB.prepare("UPDATE customers SET temp_override = ?, follow_up_at = ?, updated_at = ? WHERE id = ?")
    .bind(temperature, followUpAt, new Date().toISOString(), customerId)
    .run();

  return json({ ok: true, temperature: temperature, follow_up_at: followUpAt }, 200, origin);
}

// ---- /admin/customers: one row per customer, with their latest order + note ----
async function handleListCustomers(request, env, origin) {
  await ensureCustomerTempColumns(env);
  await ensureCallsTable(env);
  try { await ensureChosenColumn(env); } catch (e) {}
  /* Once for the whole list, not once per row: withCurrentFinish reads SELL
     directly, so the owner's saved edits have to be layered on before the map
     below runs. */
  await applySavedPricing(env);
  const { results } = await env.DB.prepare(
    `SELECT c.id, c.name, c.email, c.phone, c.address, c.city, c.state, c.zip, c.created_at, c.updated_at,
       c.temp_override, c.follow_up_at,
       /* Every order, newest first, so the list can search by quote number and
          open the shop's quote (chosen, else won, else newest) in one tap. */
       (SELECT json_group_array(json_object('id', o.id, 'status', o.status, 'chosen_at', o.chosen_at))
          FROM (SELECT s.id, s.status, s.chosen_at FROM submissions s WHERE s.customer_id = c.id
                ORDER BY s.created_at DESC, s.id DESC) o) AS orders_json,
       (SELECT s.id FROM submissions s WHERE s.customer_id = c.id ORDER BY s.created_at DESC LIMIT 1) AS latest_submission_id,
       (SELECT s.details FROM submissions s WHERE s.customer_id = c.id ORDER BY s.created_at DESC LIMIT 1) AS latest_details,
       (SELECT s.status FROM submissions s WHERE s.customer_id = c.id ORDER BY s.created_at DESC LIMIT 1) AS latest_status,
       (SELECT s.created_at FROM submissions s WHERE s.customer_id = c.id ORDER BY s.created_at DESC LIMIT 1) AS latest_submission_at,
       (SELECT COUNT(*) FROM submissions s WHERE s.customer_id = c.id AND s.status != 'superseded') AS submission_count,
       (SELECT n.text FROM notes n WHERE n.customer_id = c.id ORDER BY n.created_at DESC LIMIT 1) AS latest_note,
       (SELECT n.created_at FROM notes n WHERE n.customer_id = c.id ORDER BY n.created_at DESC LIMIT 1) AS latest_note_at,
       (SELECT cl.called_at FROM calls cl WHERE cl.customer_id = c.id ORDER BY cl.called_at DESC LIMIT 1) AS latest_call_at
     FROM customers c
     ORDER BY latest_submission_at DESC
     LIMIT 200`
  ).all();

  const customers = results.map((c) => {
    let quotedPrice = null;
    let isConsult = false;
    let consultEstimate = null;
    try {
      const d = JSON.parse(c.latest_details);
      /* Same re-pricing the quote document gets, so the list and the quote
         never disagree about what a customer is being asked to pay. */
      withCurrentFinish(d);
      if (d && d.quotedPrice != null) quotedPrice = d.quotedPrice;
      // A consult request is a lead with no finished design behind it, so it
      // carries an estimate of what they had going, never a quotedPrice. The
      // two stay in separate fields on purpose: the list must not show a
      // half-finished number in the same column, and with the same weight, as
      // a price someone was actually quoted.
      if (d && d.consult === true) {
        isConsult = true;
        if (d.estimateAtRequest != null) consultEstimate = d.estimateAtRequest;
      }
    } catch (e) {}
    const { latest_details, orders_json, ...rest } = c;
    let orders = [];
    try { orders = JSON.parse(orders_json || "[]") || []; } catch (e) {}
    return {
      ...rest,
      orders,
      latest_quoted_price: quotedPrice,
      latest_is_consult: isConsult,
      latest_consult_estimate: consultEstimate
    };
  });

  return json({ customers }, 200, origin);
}

// Lazily creates the payments table on first use — avoids requiring a
// manual D1 migration step for a table that didn't exist when the DB was
// first set up. Cheap no-op once it already exists.
async function ensurePaymentsTable(env) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      amount REAL NOT NULL,
      method TEXT NOT NULL,
      note TEXT,
      paid_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`
  ).run();

  /* submission_id came later. This table was written when a payment only had
     to say which CUSTOMER paid; a few customers have since bought a second
     shed, and "what is still owed" is a question about a JOB. Without it, the
     balance invoice on a second shed would credit the customer for the first.
     The CRM side reached the same conclusion about its own deposits - see the
     note on client_intake in ensureCrmTables.

     Nullable, and left null on every existing row: those payments are real but
     unattributed, and inventing a job for them would be worse than admitting
     it. splitPayments() hands them back for a person to place.

     CREATE TABLE IF NOT EXISTS does nothing to a table that already exists, and
     D1 has no ADD COLUMN IF NOT EXISTS, so read the table and add what is
     missing. */
  const have = await env.DB.prepare("PRAGMA table_info(payments)").all();
  const names = (have.results || []).map((r) => r.name);
  if (names.indexOf("submission_id") === -1) {
    await env.DB.prepare("ALTER TABLE payments ADD COLUMN submission_id INTEGER").run();
  }
  /* The cash, check & bank transfer discount a payment earned on a
     regular-price (card price) job, in dollars. Not money received: it is
     what that payment took off the job beyond its own amount. Null/0 on every
     payment before the discount existed, which is exactly right for them. */
  if (names.indexOf("discount_amount") === -1) {
    await env.DB.prepare("ALTER TABLE payments ADD COLUMN discount_amount REAL").run();
  }
}

// Lazily creates the installs table on first use — same reasoning as
/* PHASE TRACKING NEEDS ONE COLUMN: payments.phase_alloc (JSON).
 *
 * Added by worker/migrations/0001_payment_phases.sql, run BY HAND after a D1
 * backup — deliberately not ALTERed in at runtime like the older columns, so
 * the schema change is a step someone takes on purpose. Until it is run,
 * everything still works: payments read as untagged (they fill phase deposits
 * first), and only TAGGING a payment with a phase is refused. */
async function hasPhaseAlloc(env) {
  const have = await env.DB.prepare("PRAGMA table_info(payments)").all();
  return (have.results || []).some((r) => r.name === "phase_alloc");
}
async function payCols(env) {
  return (await hasPhaseAlloc(env)) ? "phase_alloc" : "NULL AS phase_alloc";
}
/* The parts a sent, unpaid phase invoice is collecting — so they are not
   offered, or billed, a second time while it is out. */
/* A combined invoice (several builds on one bill) is stored against its first
   build, and each of its covers names the build it is for — so every phase
   invoice of the customer is read, and a cover counts for the build it names. */
function openPhaseParts(invRows, submissionId) {
  const out = [];
  (invRows || []).forEach((i) => {
    if (i.kind !== "phase") return;
    if (["paid", "void", "draft_failed", "uncollectible"].includes(i.status)) return;
    coversOf(i.lines).forEach((c) => {
      if (c.custom) return;            // a custom amount holds no phase part
      if (coverSub(c, i) !== Number(submissionId)) return;
      out.push({ phase: c.phase, part: c.part, invoice_id: i.id });
    });
  });
  return out;
}
function coverSub(c, inv) {
  return Number(c && c.sub != null ? c.sub : inv.submission_id);
}
/* Every build a phase invoice bills (one, or several when combined). */
function invoiceSubs(inv) {
  const subs = [Number(inv.submission_id)];
  if (inv.kind === "phase") coversOf(inv.lines).forEach((c) => {
    const n = coverSub(c, inv);
    if (subs.indexOf(n) === -1) subs.push(n);
  });
  return subs;
}
/* "10x20 Gable / A-Frame" — how a build is named on a combined invoice. */
function buildName(config) {
  if (!config) return "";
  const pa = porchAddsSize(config);
  return [pa ? pa.w + "x" + pa.l + " + " + pa.porch : config.w && config.l ? config.w + "x" + config.l : null,
          config.style ? shedStyleName(config.style) : null].filter(Boolean).join(" ");
}
/* covers ride on the FIRST stored line of a phase invoice (lines is JSON). */
function coversOf(lines) {
  let arr = lines;
  if (typeof lines === "string") { try { arr = JSON.parse(lines); } catch (e) { arr = []; } }
  const holder = (Array.isArray(arr) ? arr : []).find((l) => l && Array.isArray(l.covers));
  return holder ? holder.covers : [];
}
/* {phase: n} from a request body, or null to clear. undefined = not given. */
function phaseTagFrom(body) {
  if (body.phase === undefined) return undefined;
  if (body.phase === null || body.phase === "") return null;
  const n = Number(body.phase);
  if (!Number.isInteger(n) || n < 1 || n > 20) return "bad";
  return JSON.stringify({ phase: n });
}

// ensurePaymentsTable: avoids a manual D1 migration for a table that didn't
// exist when the DB was first set up.
// One row per install EVENT, not per order — a submission can have both a
// concrete row and a shed row (or, if a job is redone, two rows for the same
// item), so this is an append-only log like payments/notes, not a pair of
// columns on submissions. item is 'concrete' or 'shed' today but nothing
// here assumes only those two, so a third item type later is just a new
// string, no schema change.
async function ensureInstallsTable(env) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS installs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      submission_id INTEGER NOT NULL,
      item TEXT NOT NULL,
      install_date TEXT NOT NULL,
      days REAL,
      note TEXT,
      created_at TEXT NOT NULL
    )`
  ).run();

  /* done_at came later, for the customer-facing tracker.
     A booked date is a PLAN. Until something recorded that a stage actually
     happened, the only honest thing a tracker could tell a customer was what
     the diary said, so the first time a pour slipped a day the page was
     confidently wrong — which is worse than having no page.
     Null means "not ticked off", not "late": a stage with a past date and no
     done_at is simply one nobody has confirmed, and the tracker says
     "scheduled" rather than claiming progress. Same reasoning as payments'
     submission_id above, same PRAGMA dance for the same D1 reason. */
  const have = await env.DB.prepare("PRAGMA table_info(installs)").all();
  const names = (have.results || []).map((r) => r.name);
  if (names.length && names.indexOf("done_at") === -1) {
    await env.DB.prepare("ALTER TABLE installs ADD COLUMN done_at TEXT").run();
  }
}

// ---- /admin/customers/:id: full detail — customer + all their submissions + notes + payments + installs ----
async function handleGetCustomer(request, env, origin, id) {
  await ensureCustomerTempColumns(env);
  const customer = await env.DB.prepare("SELECT * FROM customers WHERE id = ?").bind(id).first();
  if (!customer) return json({ error: "Not found" }, 404, origin);

  await ensureSubmissionAdjustColumns(env);
  try { await ensureChosenColumn(env); } catch (e) {}
  try { await ensureCloserColumns(env); } catch (e) {}
  const { results: submissions } = await env.DB.prepare(
    "SELECT id, details, status, created_at, price_adjustment, adjustment_note, adjustments, effective_price, chosen_at, closer, closer_name, closer_set_at" +
    ((await hasConcreteScopeColumn(env)) ? ", concrete_scope" : "") + ((await hasLostColumns(env)) ? ", lost_reason, lost_note, lost_competitor, lost_at" : "") + " FROM submissions WHERE customer_id = ? ORDER BY created_at DESC"
  )
    .bind(id)
    .all();

  // Each order carries the lines that can be comped on it, priced from its own
  // redline, plus its adjustments normalised into one shape. Done here so the
  // CRM never has to parse a redline or know about the older single-adjustment
  // column.
  /* The travel surcharge's default per-day amount (Admin Pricing), so the
     CRM's adjustment form can pre-fill it. 0 = none set, staff type it. */
  let travelPerDay = 0;
  try {
    await applySavedPricing(env);
    travelPerDay = Number((SELL.travel || {}).perDay) || 0;
  } catch (e) {}   // a default that will not load must not stop the customer loading
  try { await applySavedPricing(env); } catch (e) { /* no pricing table: shipped text */ }
  submissions.forEach((sub) => { sub.concrete_scope_effective = concreteScopeFor(sub.concrete_scope); });
  submissions.forEach((sub) => {
    sub.travel_per_day = travelPerDay;
    sub.adjustment_list = adjustmentsOf(sub);
    sub.pad_upgrade = padUpgradeStatus(sub.details, sub.adjustment_list);
    let redline = null, parsed = null;
    try {
      parsed = JSON.parse(sub.details);
      redline = parsed && parsed.redline;
    } catch (e) {}
    sub.comp_items = compItemsFromRedline(withIncentiveAdds(redline, sub.adjustment_list));
    // Backfill the electrical contents for orders taken before they existed.
    if (parsed && withElecIncludes(redline)) sub.details = JSON.stringify(parsed);
  });
  try { await attachLineItems(env, submissions, adjustmentsOf); } catch (e) {}

  try { await ensureNoteEditTables(env); } catch (e) {}
  const { results: notes } = await env.DB.prepare(
    "SELECT id, text, created_at, edited_at, edited_by FROM notes WHERE customer_id = ? ORDER BY created_at DESC"
  )
    .bind(id)
    .all();

  await ensurePaymentsTable(env);
  const { results: payments } = await env.DB.prepare(
    "SELECT id, amount, discount_amount, method, note, paid_at, created_at, submission_id, " + (await payCols(env)) + " FROM payments WHERE customer_id = ? ORDER BY paid_at DESC, id DESC"
  )
    .bind(id)
    .all();

  await ensureCallsTable(env);
  const { results: calls } = await env.DB.prepare(
    "SELECT id, direction, outcome, duration_min, notes, called_at, created_at FROM calls WHERE customer_id = ? ORDER BY called_at DESC, id DESC"
  )
    .bind(id)
    .all();

  // installs are keyed by submission (order), not customer — join through so
  // a repeat customer's install log for order A never bleeds into order B.
  await ensureInstallsTable(env);
  const { results: installs } = await env.DB.prepare(
    `SELECT i.id, i.submission_id, i.item, i.install_date, i.days, i.note, i.created_at, i.done_at
     FROM installs i JOIN submissions s ON i.submission_id = s.id
     WHERE s.customer_id = ? ORDER BY i.install_date DESC, i.id DESC`
  )
    .bind(id)
    .all();

  return json({ customer, submissions, notes, payments, installs, calls }, 200, origin);
}

// ---- DELETE /admin/customers/:id — permanently removes the customer and
// every submission/note/payment tied to them. No soft-delete: the admin UI
// requires typing the customer's name plus a second confirm before this
// ever fires.
async function handleDeleteCustomer(request, env, origin, id) {
  const customer = await env.DB.prepare("SELECT id FROM customers WHERE id = ?").bind(id).first();
  if (!customer) return json({ error: "Not found" }, 404, origin);

  await ensurePaymentsTable(env);
  await ensureCallsTable(env);
  await env.DB.batch([
    env.DB.prepare("DELETE FROM notes WHERE customer_id = ?").bind(id),
    env.DB.prepare("DELETE FROM payments WHERE customer_id = ?").bind(id),
    env.DB.prepare("DELETE FROM calls WHERE customer_id = ?").bind(id),
    env.DB.prepare("DELETE FROM submissions WHERE customer_id = ?").bind(id),
    env.DB.prepare("DELETE FROM customers WHERE id = ?").bind(id)
  ]);

  return json({ ok: true }, 200, origin);
}

// ---- /admin/customers/:id/notes ----
async function handleAddNote(request, env, origin, customerId) {
  const body = await request.json().catch(() => ({}));
  const text = String(body.text || "").trim().slice(0, 2000);
  if (!text) return json({ error: "text required" }, 400, origin);
  const now = new Date().toISOString();
  const res = await env.DB.prepare("INSERT INTO notes (customer_id, text, created_at) VALUES (?,?,?)")
    .bind(customerId, text, now)
    .run();
  return json({ ok: true, id: res.meta.last_row_id, created_at: now }, 200, origin);
}


// ---- call log (ShedPro) ----
// Logged by hand, not pulled from a phone system: the useful part of a call is
// what was said and what happens next, and no API knows that. Kept separate
// from notes because these fields are answerable in one tap each — a note is
// prose, a call is a record.
//
// Lazily created on first use, same as payments and installs.
async function ensureCallsTable(env) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS calls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      direction TEXT NOT NULL,
      outcome TEXT NOT NULL,
      duration_min REAL,
      notes TEXT,
      called_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    )`
  ).run();
}

const CALL_DIRECTIONS = ["outbound", "inbound"];
// "callback" is its own outcome rather than a note, because it is the one that
// should change what you do next — see the follow-up temperature.
const CALL_OUTCOMES = ["connected", "voicemail", "no-answer", "callback", "wrong-number"];

async function handleAddCall(request, env, origin, customerId) {
  await ensureCallsTable(env);
  const body = await request.json().catch(() => ({}));
  const direction = enumOr(String(body.direction || "").toLowerCase().trim(), CALL_DIRECTIONS, null);
  const outcome = enumOr(String(body.outcome || "").toLowerCase().trim(), CALL_OUTCOMES, null);
  if (!direction) return json({ error: "valid direction required" }, 400, origin);
  if (!outcome) return json({ error: "valid outcome required" }, 400, origin);

  const durationRaw = Number(body.duration_min);
  const duration = Number.isFinite(durationRaw) && durationRaw > 0 ? Math.min(durationRaw, 600) : null;
  const notes = String(body.notes || "").trim().slice(0, 2000) || null;
  const calledAt = body.called_at ? String(body.called_at).slice(0, 40) : new Date().toISOString();

  const now = new Date().toISOString();
  const res = await env.DB.prepare(
    "INSERT INTO calls (customer_id, direction, outcome, duration_min, notes, called_at, created_at) VALUES (?,?,?,?,?,?,?)"
  )
    .bind(customerId, direction, outcome, duration, notes, calledAt, now)
    .run();
  return json({ ok: true, id: res.meta.last_row_id }, 200, origin);
}

async function handleDeleteCall(request, env, origin, id) {
  await ensureCallsTable(env);
  await env.DB.prepare("DELETE FROM calls WHERE id = ?").bind(id).run();
  return json({ ok: true }, 200, origin);
}

// ---- invoices ----------------------------------------------------------
/* What was billed, when, and for which shed. Lazily created like payments and
   installs, so no manual D1 migration.

   The AMOUNTS ARE SNAPSHOTTED here rather than recomputed on read. The quote
   reprices itself from current pricing every time it loads, which is right for
   a quote and wrong for an invoice: edit a price next month and an invoice a
   customer already received would quietly show a different number than the one
   they agreed to. Stripe freezes its side on finalize; this is our copy of the
   same fact.

   status mirrors Stripe's (open / paid / void / uncollectible) and is updated
   by the webhook, not guessed at here. */
async function ensureInvoicesTable(env) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS invoices (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      submission_id INTEGER NOT NULL,
      kind TEXT NOT NULL,
      stripe_invoice_id TEXT,
      hosted_url TEXT,
      amount REAL NOT NULL,
      status TEXT NOT NULL,
      lines TEXT,
      created_at TEXT NOT NULL,
      created_by TEXT,
      paid_at TEXT
    )`
  ).run();
  await env.DB.prepare(
    "CREATE INDEX IF NOT EXISTS idx_invoices_submission ON invoices (submission_id)"
  ).run();

  /* Stripe's customer id, so a second invoice reuses the first customer rather
     than creating a duplicate — which is how a business ends up with four of
     the same person and a payment history split across all of them. */
  const have = await env.DB.prepare("PRAGMA table_info(customers)").all();
  const names = (have.results || []).map((r) => r.name);
  if (names.length && names.indexOf("stripe_customer_id") === -1) {
    await env.DB.prepare("ALTER TABLE customers ADD COLUMN stripe_customer_id TEXT").run();
  }

  /* The address Stripe says it sent to. Stored rather than read back off the
     customer record, because that record can be edited afterwards and this has
     to stay the answer to "where did THIS invoice actually go?" */
  const inv = await env.DB.prepare("PRAGMA table_info(invoices)").all();
  const invNames = (inv.results || []).map((r) => r.name);
  if (invNames.length && invNames.indexOf("sent_to") === -1) {
    await env.DB.prepare("ALTER TABLE invoices ADD COLUMN sent_to TEXT").run();
  }
  /* Credit card surcharge: what the bill added (fee_cents) and, once paid,
     how much of the payment was fee (fee_paid_cents). The fee is kept here
     and NOT in payments, so it can never count as paying down a build. */
  if (invNames.length && invNames.indexOf("fee_cents") === -1) {
    await env.DB.prepare("ALTER TABLE invoices ADD COLUMN fee_cents INTEGER").run();
  }
  if (invNames.length && invNames.indexOf("fee_paid_cents") === -1) {
    await env.DB.prepare("ALTER TABLE invoices ADD COLUMN fee_paid_cents INTEGER").run();
  }
  /* Cash discount on a bank-transfer (ACH) bill: what the bill took off
     (discount_cents) and how it was paid for (pay_by: 'card' | 'bank'). */
  if (invNames.length && invNames.indexOf("discount_cents") === -1) {
    await env.DB.prepare("ALTER TABLE invoices ADD COLUMN discount_cents INTEGER").run();
  }
  if (invNames.length && invNames.indexOf("pay_by") === -1) {
    await env.DB.prepare("ALTER TABLE invoices ADD COLUMN pay_by TEXT").run();
  }
}

/* The one-line description of the build, in the same words and the same order
   the CRM's order cards use. Duplicated deliberately rather than shared: the
   CRM copy runs in a browser on details.config, this one runs in the worker,
   and a test checks the two produce the same string for the same config. */
function configSummary(config) {
  if (!config) return "";
  const parts = [];
  const pa = porchAddsSize(config);
  if (pa) parts.push(pa.w + "x" + pa.l + " ft + " + pa.porch);
  else if (config.w && config.l) parts.push(config.w + "x" + config.l + " ft");
  if (config.style) parts.push(shedStyleName(config.style));
  if (config.siding) parts.push(config.siding);
  return parts.join(" \u00b7 ");
}

/* POST /admin/submissions/:id/plan — the whole build from one date.
 *
 * Typing five dates by hand is how two land on the same day, or the shop day
 * ends up after the install. One date goes in and the stages come out, worked
 * out by planBuild() — which is where the rules live and where they are
 * tested.
 *
 * Without `confirm` it only returns the plan, so the CRM can show it before
 * anything is written. The dates are recomputed on confirm rather than taken
 * from the browser: a plan the customer's phone worked out is not one this
 * should be inserting.
 */
async function handlePlanBuild(request, env, origin, submissionId) {
  await ensureInstallsTable(env);
  const body = await request.json().catch(() => ({}));

  const sub = await env.DB.prepare(
    "SELECT id, customer_id, details FROM submissions WHERE id = ?"
  ).bind(submissionId).first();
  if (!sub) return json({ error: "no such order" }, 404, origin);

  let details = {};
  try { details = JSON.parse(sub.details) || {}; } catch (e) {}
  const kind = foundationKind(details.config);

  /* The build partner only builds on Saturdays and has one job per Saturday,
     so its jobs are planned onto the next open Saturday instead (crews.js).
     ShedPro's own plan is unchanged. */
  const assignment = await assignmentOf(env, submissionId);
  const saturdayCrew = isSaturdayOnlyCrew(assignment.crew);
  let stages, saturday = null;
  if (saturdayCrew) {
    const p = planPartnerBuild(String(body.anchor_date || ""), {
      foundation: kind,
      takenSaturdays: await partnerTakenDays(env, submissionId),
    });
    stages = p ? p.stages : null;
    if (p) saturday = {
      crew: assignment.crew.label,
      first_saturday: p.first_saturday,
      skipped_saturdays: p.skipped_saturdays,
      note: assignment.crew.label + " builds on Saturdays only, one job per Saturday" +
        (p.skipped_saturdays ? ". " + p.skipped_saturdays + " earlier Saturday(s) were already taken, so this moved later." : "."),
    };
  } else {
    stages = planBuild(String(body.anchor_date || ""), {
      foundation: kind,
      installDays: body.install_days,
    });
  }
  if (!stages) {
    return json({ error: "a date is needed, as YYYY-MM-DD", anchor_label: anchorLabel(kind) },
      400, origin);
  }

  const shape = {
    foundation: kind,
    anchor_label: anchorLabel(kind),
    stages: stages.map((s) => ({ ...s, label: STAGE_LABELS[s.item] || s.item })),
    ...(saturday ? { saturday_only: saturday } : {}),
  };

  const { results: existing } = await env.DB.prepare(
    "SELECT id, item, install_date FROM installs WHERE submission_id = ?"
  ).bind(submissionId).all();

  const warnings = await warningsForStages(env, submissionId, stages);
  if (!body.confirm) {
    return json({ ok: true, preview: true, replaces: (existing || []).length, warnings, ...shape }, 200, origin);
  }

  /* Replacing is the normal case — dates slip and the whole run moves — but
     it throws away what was booked, so it is never the default. The caller
     has to have seen how many rows it is about to lose. */
  if ((existing || []).length && !body.replace) {
    return json({ error: "this order already has " + existing.length +
      " booking(s). Confirm replacing them.", replaces: existing.length, ...shape }, 409, origin);
  }
  if ((existing || []).length) {
    await env.DB.prepare("DELETE FROM installs WHERE submission_id = ?").bind(submissionId).run();
  }

  const now = new Date().toISOString();
  for (const s of stages) {
    await env.DB.prepare(
      "INSERT INTO installs (submission_id, item, install_date, days, note, created_at) VALUES (?,?,?,?,?,?)"
    ).bind(submissionId, s.item, s.install_date, s.days, body.note ? String(body.note).slice(0, 500) : null, now).run();
  }

  /* Planning a build is the other moment an order becomes a real job, so the
     customer's tracking link has to exist by now. Idempotent: an order won
     first already has one and keeps it. */
  await ensureTrackToken(env, submissionId);
  /* Booking a build schedules the customer: status -> scheduled (open orders
     only, never won/lost) and temperature -> hot. See scheduling.js. */
  let marked = null;
  try { marked = await markCustomerScheduled(env, { customerId: sub.customer_id, submissionId }); } catch (e) {}
  return json({ ok: true, booked: stages.length, replaced: (existing || []).length, warnings, marked, ...shape }, 200, origin);
}

/* GET /admin/activity — what has happened lately, newest first.
 *
 * Three things a person actually wants to be told about, in one list:
 * money arriving, invoices going out, and someone new turning up. Each is
 * already recorded somewhere; what was missing was anywhere to see them
 * together. Without this, a Stripe payment lands in the CRM silently and the
 * only way to find out is to open the right customer and look.
 *
 * ?since — an ISO timestamp. Rows at or before it are still returned, but
 * flagged `unseen: false`, so the page can show a marker without a second
 * request and without the server keeping per-person read state.
 * ?limit — capped, because "everything since we started" is not a feed.
 */
async function handleActivity(request, env, origin) {
  await ensurePaymentsTable(env);
  await ensureInvoicesTable(env);

  const url = new URL(request.url);
  const since = String(url.searchParams.get("since") || "");
  const asked = Number(url.searchParams.get("limit"));
  const limit = Number.isFinite(asked) && asked > 0 ? Math.min(asked, 200) : 60;

  const [pays, invs, subs] = await Promise.all([
    env.DB.prepare(
      `SELECT p.id, p.amount, p.method, p.note, p.paid_at, p.created_at, p.submission_id,
              c.id AS customer_id, c.name AS customer_name
       FROM payments p JOIN customers c ON p.customer_id = c.id
       ORDER BY p.paid_at DESC, p.id DESC LIMIT ?`
    ).bind(limit).all(),
    env.DB.prepare(
      `SELECT i.id, i.kind, i.amount, i.status, i.created_at, i.paid_at, i.hosted_url,
              i.submission_id, c.id AS customer_id, c.name AS customer_name
       FROM invoices i JOIN customers c ON i.customer_id = c.id
       ORDER BY i.created_at DESC, i.id DESC LIMIT ?`
    ).bind(limit).all(),
    env.DB.prepare(
      `SELECT s.id, s.details, s.created_at, s.status,
              c.id AS customer_id, c.name AS customer_name
       FROM submissions s JOIN customers c ON s.customer_id = c.id
       ORDER BY s.created_at DESC, s.id DESC LIMIT ?`
    ).bind(limit).all(),
  ]);

  const events = [];
  const at = (t) => String(t || "");

  (pays.results || []).forEach((p) => {
    events.push({
      kind: "payment",
      /* paid_at is when the money moved, which is what this feed is about —
         created_at is when someone got round to typing it in. */
      at: at(p.paid_at || p.created_at),
      id: "pay:" + p.id,
      customer_id: p.customer_id,
      customer_name: p.customer_name,
      submission_id: p.submission_id,
      amount: Number(p.amount),
      method: p.method,
      note: p.note || null,
    });
  });

  (invs.results || []).forEach((i) => {
    events.push({
      kind: "invoice_sent",
      at: at(i.created_at),
      id: "inv:" + i.id,
      customer_id: i.customer_id,
      customer_name: i.customer_name,
      submission_id: i.submission_id,
      amount: Number(i.amount),
      invoice_kind: i.kind,
      status: i.status,
      hosted_url: i.hosted_url || null,
    });
  });

  (subs.results || []).forEach((s) => {
    let details = {};
    try { details = JSON.parse(s.details) || {}; } catch (e) {}
    events.push({
      /* A consult is someone asking to be called, which needs a different
         reaction from a finished design — so they are not the same event. */
      kind: details.consult ? "consult" : "order",
      at: at(s.created_at),
      id: "sub:" + s.id,
      customer_id: s.customer_id,
      customer_name: s.customer_name,
      submission_id: s.id,
      summary: configSummary(details.config),
      amount: details.quotedPrice != null ? Number(details.quotedPrice) : null,
      best_time: details.bestTime || null,
      question: details.question || null,
      status: s.status,
    });
  });

  /* One merged stream. Sorting in JS rather than in SQL because these are
     three tables with no sensible UNION — and the lists are already capped. */
  events.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
  const out = events.slice(0, limit).map((e) => ({ ...e, unseen: since ? e.at > since : false }));

  return json({
    events: out,
    unseen: out.filter((e) => e.unseen).length,
    /* The newest timestamp in this batch, for the page to store as "seen".
       Taken from the data rather than from the clock, so an event written a
       moment after this query cannot be skipped over. */
    latest: out.length ? out[0].at : since || null,
  }, 200, origin);
}

/* GET /admin/schedule — every install, across every customer, by date.
 *
 * The same rows the customer page shows one job at a time. They were only
 * ever reachable by opening a customer and finding the right order card,
 * which answers "when is Hank's shed going in" and is no use at all for
 * "what is happening this week" — the question you actually have on a Sunday
 * night.
 *
 * ?from / ?to bound it by install date, inclusive, as plain YYYY-MM-DD. The
 * default is deliberately not "everything": a yard with two seasons of
 * history behind it would load a list nobody reads.
 */
async function handleSchedule(request, env, origin) {
  await ensureInstallsTable(env);
  await ensureSubmissionAdjustColumns(env);
  await ensureCrewTables(env);
  const crews = await crewMap(env);

  const url = new URL(request.url);
  const day = (v) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : null);
  const from = day(url.searchParams.get("from"));
  const to = day(url.searchParams.get("to"));

  /* WON ORDERS ONLY.
     An install row outlives the order it belongs to: mark a won order lost,
     or replace it with a newer design, and the booking stays in the table.
     Without this filter the schedule kept sending someone to a job that was
     no longer happening — and because the customer page hides the install
     block on anything but a won order, the booking was invisible there and
     could not be removed either. It is filtered, not deleted: re-mark the
     order won and the date comes back exactly as it was. */
  const where = ["s.status = 'won'"];
  const args = [];
  if (from) { where.push("i.install_date >= ?"); args.push(from); }
  if (to) { where.push("i.install_date <= ?"); args.push(to); }

  const sql =
    `SELECT i.id, i.submission_id, i.item, i.install_date, i.days, i.note, i.created_at, i.done_at,
            c.id AS customer_id, c.name AS customer_name, c.email AS customer_email,
            c.phone AS customer_phone, c.address, c.city, c.state, c.zip,
            s.details, s.status AS order_status,
            a.crew_id AS assigned_crew_id
     FROM installs i
     JOIN submissions s ON i.submission_id = s.id
     JOIN customers c ON s.customer_id = c.id
     LEFT JOIN job_crew_assignments a ON a.submission_id = i.submission_id` +
    " WHERE " + where.join(" AND ") +
    " ORDER BY i.install_date ASC, i.id ASC";

  const { results } = await env.DB.prepare(sql).bind(...args).all();

  const installs = (results || []).map((r) => {
    let details = {};
    try { details = JSON.parse(r.details) || {}; } catch (e) {}
    const summary = configSummary(details.config);
    const location = fullAddress(r);
    return {
      id: r.id,
      submission_id: r.submission_id,
      item: r.item,
      install_date: r.install_date,
      days: r.days,
      note: r.note,
      done_at: r.done_at || null,
      order_status: r.order_status,
      customer_id: r.customer_id,
      customer_name: r.customer_name,
      customer_phone: r.customer_phone,
      address: location,
      summary,
      /* The build's own price, not the customer's running total — this is a
         list of jobs, and what each one is worth is the useful figure. */
      quoted_price: details.quotedPrice != null ? Number(details.quotedPrice) : null,
      assigned_crew_id: r.assigned_crew_id != null ? Number(r.assigned_crew_id) : null,
    };
  });

  return json({ installs: annotateSchedule(installs, crews), crews: crews.list }, 200, origin);
}

/* Everything an invoice needs, gathered and priced, without sending anything.
   Shared by the preview and the send so the figures a person approves are the
   figures that go out — computing them twice would let the two drift. */
async function invoiceContext(env, submissionId, kind, parts, together, custom) {
  await ensurePaymentsTable(env);
  await ensureInvoicesTable(env);

  /* concrete_scope too: without it every invoice printed the DEFAULT scope,
     not the one written for this customer's quote (#73: the quote says the
     vapor barrier is included; the invoice said it was not). */
  const sub = await env.DB.prepare(
    "SELECT id, customer_id, details, adjustments, price_adjustment, adjustment_note" +
    ((await hasConcreteScopeColumn(env)) ? ", concrete_scope" : "") + " FROM submissions WHERE id = ?"
  ).bind(submissionId).first();
  if (!sub) throw Object.assign(new Error("no such submission"), { status: 404 });

  const customer = await env.DB.prepare(
    "SELECT * FROM customers WHERE id = ?"
  ).bind(sub.customer_id).first();
  if (!customer) throw Object.assign(new Error("that submission has no customer"), { status: 404 });

  let details = {};
  try { details = JSON.parse(sub.details) || {}; } catch (e) {}
  const { results: payRows } = await env.DB.prepare(
    "SELECT id, amount, discount_amount, method, note, paid_at, submission_id, " + (await payCols(env)) + " FROM payments WHERE customer_id = ? ORDER BY paid_at, id"
  ).bind(sub.customer_id).all();
  const split = splitPayments(payRows || [], sub.id);
  /* Needed for every kind: a paid whole-job deposit locks that build on its
     original split, and a combined phase bill is stored against another build. */
  const { results: invRows } = await env.DB.prepare(
    "SELECT id, submission_id, kind, status, lines FROM invoices WHERE customer_id = ?"
  ).bind(sub.customer_id).all();
  const breakdown = quoteLinesForBuild(details.redline, adjustmentsOf(sub), {
    invoices: invRows || [], payments: split.applied, submissionId: sub.id
  });
  if (!breakdown) throw Object.assign(new Error("this submission has no priced build to invoice"), { status: 400 });
  const liveUplift = await liveCashUplift(env);
  const uplift = invoiceCashUplift(details.redline, null, breakdown, liveUplift);

  if (kind === "phase") {
    /* Every invoice of this customer, not just this build's: a combined bill
       is stored against its first build but covers parts of the others. */
    const others = (together || []).map(Number).filter((n) => n && n !== Number(sub.id));
    const builds = [{ sub: sub.id, details, bd: breakdown, adjustments: adjustmentsOf(sub), payments: split.applied }];
    for (const id of others) {
      if (builds.some((b) => Number(b.sub) === id)) continue;
      const o = await env.DB.prepare(
        "SELECT id, customer_id, details, adjustments, price_adjustment, adjustment_note" +
     ((await hasConcreteScopeColumn(env)) ? ", concrete_scope" : "") + " FROM submissions WHERE id = ?"
      ).bind(id).first();
      if (!o) throw Object.assign(new Error("no such order #" + id), { status: 404 });
      if (Number(o.customer_id) !== Number(sub.customer_id)) {
        throw Object.assign(new Error("order #" + id + " belongs to a different customer"), { status: 400, code: "other_customer" });
      }
      let d = {};
      try { d = JSON.parse(o.details) || {}; } catch (e) {}
      const opay = splitPayments(payRows || [], o.id).applied;
      const obd = quoteLinesForBuild(d.redline, adjustmentsOf(o), {
        invoices: invRows || [], payments: opay, submissionId: o.id
      });
      if (!obd) throw Object.assign(new Error("order #" + id + " has no priced build to invoice"), { status: 400 });
      builds.push({ sub: o.id, details: d, bd: obd, adjustments: adjustmentsOf(o),
                    payments: opay });
    }
    const customList = Array.isArray(custom) ? custom : [];
    for (const c of customList) {
      if (!builds.some((b) => Number(b.sub) === Number(c.sub))) {
        throw Object.assign(new Error("a custom amount is for order #" + c.sub + ", which is not on this bill"), { status: 400, code: "custom_wrong_job" });
      }
    }
    const buildNames = {};
    builds.forEach((b) => { buildNames[b.sub] = buildName(b.details.config) || "Order #" + b.sub; });
    /* What each build still owes — the ceiling a custom amount is checked against. */
    const balances = {};
    builds.forEach((b) => { balances[b.sub] = balanceSummary(b.bd, b.payments).balanceCents; });
    let invoice;
    try {
      if (!(parts && parts.length) && customList.length) {
        /* Nothing ticked from the phases: the bill is the custom amounts alone. */
        invoice = buildCustomOnlyInvoice(builds.map((b) => ({ sub: b.sub, bd: b.bd, payments: b.payments, name: buildNames[b.sub] })), customList);
      } else if (builds.length === 1) {
        invoice = buildPhaseInvoice(breakdown, split.applied, parts, {
          openParts: openPhaseParts(invRows, sub.id),
          comped: compedMap(details.redline, builds[0].adjustments),
          summary: configSummary(details.config),
          submissionId: sub.id
        });
        addConcreteScope(invoice, breakdown, concreteScopeFor(sub.concrete_scope), details.config);
      } else {
        const comped = {};
        builds.forEach((b) => Object.assign(comped, compedMap(b.details.redline, b.adjustments)));
        invoice = buildTogetherInvoice(builds.map((b) => ({
          sub: b.sub, bd: b.bd, payments: b.payments,
          name: buildName(b.details.config) || "Order #" + b.sub,
          summary: buildName(b.details.config) || null,
          openParts: openPhaseParts(invRows, b.sub)
        })), parts, { comped });
      }
    } catch (e) {
      throw Object.assign(e, { status: e.status || (e.code === "already_billed" ? 409 : 400) });
    }
    if (customList.length && parts && parts.length) invoice = addCustomLines(invoice, customList, buildNames);
    return { sub, customer, breakdown, split, invoice, builds: builds.map((b) => b.sub),
             payRows: payRows || [], uplift, liveUplift, balances, invRows: invRows || [] };
  }

  /* Everything the quote page puts around the numbers, handed to the invoice
     so the customer reads one document, not two that have to be compared:
     the adjustments with the notes written for them, the items thrown in
     free, and the size-and-style line off the design. */
  const adjustments = adjustmentsOf(sub);
  const invoice = buildInvoice(breakdown, kind, split.applied, {
    adjustments,
    comped: compedMap(details.redline, adjustments),
    summary: configSummary(details.config),
    submissionId: sub.id
  });
  addConcreteScope(invoice, breakdown, concreteScopeFor(sub.concrete_scope), details.config);
  if (kind === "deposit") depositAsQuote(invoice, breakdown);
  return { sub, customer, breakdown, split, invoice, uplift, liveUplift };
}

/* POST /stripe/webhook — public, and the only thing standing between it and a
 * stranger marking an $11,000 shed paid is the signature check.
 *
 * The body is read as TEXT and verified before it is parsed. Parsing first and
 * re-serialising for the check would change key order and whitespace, and the
 * signature is over the bytes.
 */
async function handleStripeWebhook(request, env, origin) {
  const raw = await request.text();
  const verdict = await verifyStripeSignature(
    raw, request.headers.get("Stripe-Signature"), env.STRIPE_WEBHOOK_SECRET);
  if (!verdict.ok) {
    /* 400 with nothing useful in it. Telling a caller WHICH part of their
       forgery failed is a hint they can work with; the reason stays here. */
    console.log("stripe webhook rejected:", verdict.reason);
    return json({ error: "bad signature" }, 400, origin);
  }

  let event = {};
  try { event = JSON.parse(raw); } catch (e) {
    return json({ error: "bad payload" }, 400, origin);
  }

  /* Anything not handled is acknowledged, not retried. Stripe backs off for
     three days on a non-2xx, and a queue of events we were never going to act
     on is noise that hides the ones we would. */
  if (event.type !== "invoice.paid") return json({ ok: true, ignored: event.type }, 200, origin);

  const inv = (event.data && event.data.object) || {};
  if (!inv.id) return json({ ok: true, ignored: "no invoice id" }, 200, origin);

  await ensureInvoicesTable(env);
  await ensurePaymentsTable(env);

  const row = await env.DB.prepare(
    "SELECT * FROM invoices WHERE stripe_invoice_id = ?"
  ).bind(inv.id).first();
  /* An invoice raised somewhere other than here — the Stripe dashboard, say.
     Acknowledged rather than errored: it is a real event, just not ours. */
  if (!row) return json({ ok: true, ignored: "unknown invoice " + inv.id }, 200, origin);

  const done = await recordInvoicePaid(env, row, inv.amount_paid);
  if (done.already) return json({ ok: true, already: true }, 200, origin);
  return json({ ok: true, recorded: done.amount }, 200, origin);
}

/* MARKING AN INVOICE PAID, IN ONE PLACE.
 *
 * Two things arrive here: the webhook Stripe sends, and the Check Stripe
 * button for when it did not. Two copies of "insert a payment and flip the
 * status" is how the same payment gets recorded twice, and a double-recorded
 * deposit makes the balance invoice under-bill by that amount.
 *
 * Idempotent on the invoice's own status, which is also what makes Stripe's
 * retries harmless — resends can be triggered by hand for 30 days. No separate
 * ledger of processed event ids to keep in step with anything.
 */
async function recordInvoicePaid(env, row, amountPaidCents) {
  if (row.status === "paid") return { already: true, amount: Number(row.amount) };

  /* What actually cleared, which is not always what was billed — a partial
     payment or a credit note changes it. Record what arrived. */
  const cents = Number(amountPaidCents);
  const cleared = Number.isFinite(cents) && cents > 0 ? cents / 100 : Number(row.amount);
  const now = new Date().toISOString();
  /* A card bill carries the surcharge. Only the pre-fee part pays down the
     build; the fee is recorded on the invoice row (fee_paid_cents). */
  const fee = splitFee(toCents(cleared), toCents(row.amount), Number(row.fee_cents) || 0);
  const amount = fromCents(fee.creditCents);
  /* A bank-transfer (ACH) bill on a regular-price job carried the cash
     discount as a line. Paying it takes that discount off the job too — in
     full, or in proportion to a part payment — and it is booked BESIDE the
     money (payments.discount_amount), never as money. */
  const discCents = paidDiscountCents(fee.creditCents, toCents(row.amount), Number(row.discount_cents) || 0);

  /* A phase invoice says which parts it collected; the payment is booked
     against exactly those, in order, up to what actually cleared. A combined
     invoice (several builds) becomes one payment PER BUILD, so each build's
     balance stays its own; anything beyond what the covers ask for stays on
     the first build, where it shows up as overpaid rather than vanishing. */
  const note = (row.kind === "deposit" ? "Deposit paid on Stripe"
    : row.kind === "phase" ? "Phase payment paid on Stripe" : "Balance paid on Stripe") +
    (fee.feeCents ? " by card (+" + usd(fromCents(fee.feeCents)) + " card surcharge, kept separately)" : "") +
    (discCents ? " by bank transfer (ACH), with " + usd(fromCents(discCents)) + " cash, check & bank transfer discount" : "");
  const withAlloc = row.kind === "phase" && (await hasPhaseAlloc(env));
  const shares = [];                        // { sub, cents, parts }
  /* What the payment covers: money plus the discount it earned. Shared over
     the bill's covers in those terms, then each build's share is split back
     into money and discount in proportion. */
  const creditTotal = toCents(amount) + discCents;
  if (row.kind === "phase") {
    let left = creditTotal;
    coversOf(row.lines).forEach((c) => {
      const take = Math.min(left, Math.max(0, Math.round(Number(c.cents) || 0)));
      if (take <= 0) return;
      const sub = coverSub(c, row);
      let sh = shares.find((x) => x.sub === sub);
      if (!sh) { sh = { sub, cents: 0, parts: [] }; shares.push(sh); }
      sh.cents += take;
      /* A custom amount names no phase part: it is booked to its build as
         plain money, and allocatePhases folds it into that build's open parts. */
      if (!c.custom) sh.parts.push({ phase: Number(c.phase), part: c.part, cents: take });
      left -= take;
    });
    if (left > 0) {
      if (!shares.length) shares.push({ sub: Number(row.submission_id), cents: 0, parts: [] });
      shares[0].cents += left;
    }
  }
  if (!shares.length) shares.push({ sub: Number(row.submission_id), cents: creditTotal, parts: [] });
  /* Discount per build: by the covers it was worked out on when the bill was
     made (each carries disc), scaled to what was paid; the money is the rest.
     A bill without covers (deposit / balance) has one build. */
  let discLeft = discCents;
  if (discCents) {
    const byCover = {};
    let coverDisc = 0;
    coversOf(row.lines).forEach((c) => {
      const d = Math.max(0, Math.round(Number(c.disc) || 0));
      if (!d) return;
      const sub = coverSub(c, row);
      byCover[sub] = (byCover[sub] || 0) + d;
      coverDisc += d;
    });
    shares.forEach((sh, i) => {
      let d;
      if (i === shares.length - 1) d = discLeft;
      else if (coverDisc) d = Math.round(discCents * (byCover[sh.sub] || 0) / coverDisc);
      else d = Math.round(discCents * sh.cents / Math.max(1, creditTotal));
      d = Math.max(0, Math.min(d, discLeft, sh.cents));
      sh.disc = d;
      discLeft -= d;
    });
  }
  const many = shares.length > 1;
  const stmts = shares.map((sh) => {
    const disc = sh.disc || 0;
    const amt = fromCents(sh.cents - disc);
    const dAmt = disc ? fromCents(disc) : null;
    const n = many ? note + " (combined invoice, " + shares.map((x) => "#" + x.sub).join(" + ") + ")" : note;
    if (withAlloc && sh.parts.length) {
      return env.DB.prepare(
        "INSERT INTO payments (customer_id, amount, discount_amount, method, note, paid_at, created_at, submission_id, phase_alloc) VALUES (?,?,?,?,?,?,?,?,?)"
      ).bind(row.customer_id, amt, dAmt, "stripe", n, now, now, sh.sub, JSON.stringify({ parts: sh.parts }));
    }
    return env.DB.prepare(
      "INSERT INTO payments (customer_id, amount, discount_amount, method, note, paid_at, created_at, submission_id) VALUES (?,?,?,?,?,?,?,?)"
    ).bind(row.customer_id, amt, dAmt, "stripe", n, now, now, sh.sub);
  });
  /* All the payments and the status flip land together or not at all, so a
     retry after a failure cannot book a build twice. */
  stmts.push(fee.feeCents
    ? env.DB.prepare("UPDATE invoices SET status = 'paid', paid_at = ?, fee_paid_cents = ? WHERE id = ?").bind(now, fee.feeCents, row.id)
    : env.DB.prepare("UPDATE invoices SET status = 'paid', paid_at = ? WHERE id = ?").bind(now, row.id));
  await env.DB.batch(stmts);
  /* Deposit landed: make the customer's portal login if it is due. */
  await autoCustomerLogin(env, row.customer_id, { orderHasDeposit });

  return { already: false, amount, fee: fromCents(fee.feeCents), discount: fromCents(discCents) };
}

/* POST /admin/invoices/:id/send — send an invoice that was created as a
   draft. Finalizes and emails it from Stripe; nothing else does. */
async function handleSendDraftInvoice(request, env, origin, id) {
  await ensureInvoicesTable(env);
  const row = await env.DB.prepare("SELECT * FROM invoices WHERE id = ?").bind(id).first();
  if (!row) return json({ error: "no such invoice" }, 404, origin);
  if (row.status !== "draft" || !row.stripe_invoice_id) {
    return json({ error: "only a draft invoice can be sent (this one is " + row.status + ")" }, 409, origin);
  }
  let sent;
  try { sent = await sendDraftInvoice(env, row.stripe_invoice_id); }
  catch (e) { return json({ error: e.message || "Stripe would not send this invoice" }, 502, origin); }
  await env.DB.prepare("UPDATE invoices SET status = ?, hosted_url = ?, sent_to = COALESCE(?, sent_to) WHERE id = ?")
    .bind(sent.status || "open", sent.hostedUrl, sent.customerEmail, id).run();
  return json({ ok: true, id, stripe_invoice_id: row.stripe_invoice_id, status: sent.status || "open",
                hosted_url: sent.hostedUrl, sent_to: sent.customerEmail || row.sent_to }, 200, origin);
}

/* POST /admin/invoices/:id/sync — ask Stripe what it thinks and believe it.
 *
 * A missed webhook leaves the CRM saying a customer has not paid when they
 * have, which is worse than most bugs: nothing looks broken, and the cost is
 * chasing someone who already sent you money. This is the button for that.
 * It reads from Stripe and writes only to our own row.
 */
async function handleSyncInvoice(request, env, origin, id) {
  await ensureInvoicesTable(env);
  await ensurePaymentsTable(env);
  const row = await env.DB.prepare("SELECT * FROM invoices WHERE id = ?").bind(id).first();
  if (!row) return json({ error: "no such invoice" }, 404, origin);
  if (!row.stripe_invoice_id) {
    return json({ error: "this invoice was never sent to Stripe" }, 400, origin);
  }

  let live;
  try {
    live = await getInvoice(env, row.stripe_invoice_id);
  } catch (e) {
    /* Same reasoning as voiding: an invoice this key cannot see is one nobody
       can pay through it, so it is recorded as void rather than left sitting
       in the CRM as money owed. Self-correcting — if the key is later put
       right, the next check copies Stripe's real status back over. */
    const missing = e.status === 404 || e.stripeCode === "resource_missing";
    if (!missing) return json({ error: e.message || "Stripe would not answer" }, 502, origin);
    const changed = row.status !== "void";
    if (changed) {
      await env.DB.prepare("UPDATE invoices SET status = 'void' WHERE id = ?").bind(row.id).run();
    }
    return json({ ok: true, status: "void", changed, unknown_to_stripe: true,
                  stripe_status: null }, 200, origin);
  }

  /* Backfill the pay link while we are here. Invoices raised before the field
     name was corrected have none stored, and Stripe has had it all along. */
  if (live.hostedUrl && live.hostedUrl !== row.hosted_url) {
    await env.DB.prepare("UPDATE invoices SET hosted_url = ? WHERE id = ?")
      .bind(live.hostedUrl, row.id).run();
  }
  /* Same for the recipient: invoices raised before the column existed have
     none recorded, and Stripe has known all along. */
  if (live.customerEmail && live.customerEmail !== row.sent_to) {
    await env.DB.prepare("UPDATE invoices SET sent_to = ? WHERE id = ?")
      .bind(live.customerEmail, row.id).run();
  }

  if (live.status === "paid") {
    const done = await recordInvoicePaid(env, row, live.amountPaidCents);
    return json({ ok: true, status: "paid", changed: !done.already,
                  recorded: done.amount, stripe_status: live.status }, 200, origin);
  }

  /* Anything else Stripe reports is copied across as-is, so a voided or
     written-off invoice stops showing as money still owed. `paid` is handled
     above and deliberately not reachable here — it is the only status that
     also has to write a payment row. */
  const COPY = ["open", "void", "uncollectible", "draft"];
  if (live.status && live.status !== row.status && COPY.includes(live.status)) {
    await env.DB.prepare("UPDATE invoices SET status = ? WHERE id = ?")
      .bind(live.status, row.id).run();
    return json({ ok: true, status: live.status, changed: true,
                  stripe_status: live.status }, 200, origin);
  }

  return json({ ok: true, status: row.status, changed: false,
                stripe_status: live.status }, 200, origin);
}

/* POST /admin/invoices — {submission_id, kind, preview?}
 *
 * preview computes and returns without touching Stripe. Worth having: this is
 * the one button in the system that asks a customer for money, and sending it
 * blind is how a wrong figure reaches someone who then has to be apologised to.
 */
/* "2026-10-23" -> due at noon Mountain time that day (18:00 UTC), so Stripe
   shows the same calendar date whatever zone it renders in. Today through a
   year out; anything else is refused rather than guessed at. */
/* The first date booked for a build in the install calendar, or null. */
async function jobStartDate(env, submissionId) {
  try {
    const r = await env.DB.prepare("SELECT MIN(install_date) AS d FROM installs WHERE submission_id = ?").bind(submissionId).first();
    return r && /^\d{4}-\d{2}-\d{2}$/.test(String(r.d || "")) ? String(r.d) : null;
  } catch (e) { return null; }   // no installs table yet
}
function addDaysIso(iso, n) {
  const d = new Date(iso + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function parseInvoiceDueDate(v) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v).trim());
  if (!m) return null;
  const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], 18, 0, 0);
  const d = new Date(ms);
  if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return null;
  const now = Date.now();
  if (ms < now - 18 * 3600 * 1000 || ms > now + 366 * 86400 * 1000) return null;
  return { iso: m[1] + "-" + m[2] + "-" + m[3], unix: Math.floor(ms / 1000) };
}

async function handleCreateInvoice(request, env, origin, actor) {
  const body = await request.json().catch(() => ({}));
  if (isLimitedSeller(actor)) {
    const k = String(body.kind || "").toLowerCase();
    if (!PARTNER_INVOICE_KINDS.includes(k)) {
      return json({
        error: "Sales accounts can send a deposit or balance invoice only, at the quote's standard amounts.",
        code: "sales_invoice_kind"
      }, 403, origin);
    }
    const denied = rejectLimitedSellerPricing(actor, body, "invoice", origin);
    if (denied) return denied;
    if (!partnerAllowsCashCheck()) body.pay_by = "card";
    else if (!body.pay_by) body.pay_by = "card";
  }
  const submissionId = Number(body.submission_id);
  const kind = String(body.kind || "").toLowerCase();
  if (!submissionId) return json({ error: "submission_id required" }, 400, origin);
  /* SP-47: custom amounts, admin only and on phase bills only. */
  const customN = normalizeCustomLines(body.custom);
  if (customN.error) return json({ error: customN.error, code: "bad_custom" }, 400, origin);
  const customList = customN.list;
  if (customList.length) {
    if (isLimitedSeller(actor)) return json({ error: "Custom amounts are admin-only.", code: "custom_admin_only" }, 403, origin);
    if (kind !== "phase") return json({ error: "a custom amount can only go on a phase bill", code: "bad_custom" }, 400, origin);
  }
  /* kind "phase": parts = [{phase, part: "deposit"|"remainder"}] — the boxes
     ticked on the customer page. */
  const parts = kind === "phase" ? (Array.isArray(body.parts) ? body.parts.slice(0, 40) : []) : null;
  /* builds: [7, 38] — bill several of this customer's builds together, one
     invoice per step. The first is submission_id; the rest ride along. */
  let together = kind === "phase" && Array.isArray(body.builds)
    ? body.builds.map(Number).filter((n) => Number.isInteger(n) && n > 0).slice(0, 6) : null;
  /* A custom amount for another of this customer's builds brings that build onto the bill. */
  if (customList.length) {
    together = (together || []).slice();
    customList.forEach((c) => { if (c.sub !== submissionId && together.indexOf(c.sub) === -1) together.push(c.sub); });
    if (together.length > 6) return json({ error: "at most 6 builds on one bill", code: "bad_custom" }, 400, origin);
  }

  let ctx;
  try {
    ctx = await invoiceContext(env, submissionId, kind, parts, together, customList);
  } catch (e) {
    /* code tells the page WHY there is nothing to bill — "paid_in_full" and
       "deposit_covered" are not failures, and the CRM says so instead of
       showing them as an error. */
    return json({ error: e.message, code: e.code || null }, e.status || 400, origin);
  }
  const { sub, customer, split } = ctx;
  const baseInvoice = ctx.invoice;

  /* CASH, CHECK & BANK TRANSFER DISCOUNT. A stamped quote (redline.cardUplift)
     keeps its own rate even if the switch is later turned off. When the Admin
     Pricing toggle is ON, unstamped quotes also get the live rate, so every
     new deposit, phase, and balance invoice can offer the option: card at the
     quoted/regular price, or cash / check / ACH with the discount line. Both
     versions go back on the preview so the picker can switch without asking
     again. Quote documents are not rewritten. (The retired card surcharge is
     pinned off in pricing.js and no longer reaches a bill.) */
  const upliftBySub = {};
  const builtSubs = ctx.builds || [sub.id];
  for (const sid of builtSubs) {
    if (Number(sid) === Number(sub.id)) { upliftBySub[sid] = ctx.uplift || 0; continue; }
    const o = await env.DB.prepare("SELECT details, adjustments, price_adjustment, adjustment_note FROM submissions WHERE id = ?").bind(sid).first();
    let d = {};
    try { d = JSON.parse((o && o.details) || "{}") || {}; } catch (e) {}
    upliftBySub[sid] = invoiceCashUplift(d.redline, o ? adjustmentsOf(o) : [], null, ctx.liveUplift || 0);
  }
  const upliftFor = (sid) => upliftBySub[Number(sid)] || upliftBySub[String(sid)] || 0;
  const withDiscount = addCashDiscount(baseInvoice, upliftFor, sub.id);
  const discountOn = !!withDiscount;
  const payBy = discountOn ? (String(body.pay_by || "").toLowerCase() === "card" ? "card" : "bank") : null;
  const pctLabel = discountOn ? withDiscount.discountPct || cashDiscountPctLabel(upliftFor(sub.id)) : null;
  const clipFooter = (note, f) => String(note + (f ? " " + f : "")).slice(0, LIMITS.footer);
  const discAmt = discountOn ? fromCents(withDiscount.discountCents) : 0;
  const cardInvoice = discountOn ? Object.assign({}, baseInvoice, { footer: clipFooter(cardBillFooterNote(pctLabel, discAmt), baseInvoice.footer) }) : null;
  const bankInvoice = discountOn ? Object.assign({}, withDiscount, { footer: clipFooter(bankBillFooterNote(pctLabel, discAmt), baseInvoice.footer) }) : null;
  let invoice = !discountOn ? baseInvoice : (payBy === "card" ? cardInvoice : bankInvoice);
  const methods = invoiceMethods(discountOn, payBy);

  /* Optional, phase bills only (13 Oct 2026): a due date instead of "due on
     receipt", and a note from us printed at the top of the footer. Both
     default to exactly what was sent before. */
  let dueDate = null;
  if (body.due_date != null && body.due_date !== "") {
    if (kind !== "phase" && kind !== "deposit") return json({ error: "a due date can only be set on a deposit or phase bill" }, 400, origin);
    dueDate = parseInvoiceDueDate(body.due_date);
    if (!dueDate) return json({ error: "due date must be a YYYY-MM-DD date from today up to a year out" }, 400, origin);
  }
  /* DEPOSITS ARE DUE AT LEAST 7 DAYS BEFORE THE JOB STARTS (Nando, 14 Oct
     2026). The start is the earliest date booked for this build in the
     install calendar (prep / pour / shed). With a start booked, a deposit
     with no due date given is due start minus 7 days, and a later one is
     refused. With nothing booked, a due date has to be entered before the
     bill can go out (a preview still works, and says so). */
  let depositStart = null, dueRequired = false;
  if (kind === "deposit") {
    depositStart = await jobStartDate(env, sub.id);
    const latest = depositStart ? addDaysIso(depositStart, -7) : null;
    if (!dueDate && latest) {
      dueDate = parseInvoiceDueDate(latest);
      if (!dueDate) return json({ error: "this job starts " + depositStart + ", so its deposit was due by " + latest + ", which has passed. Move the start date or bill it another way.", code: "deposit_due_passed" }, 400, origin);
    } else if (dueDate && latest && dueDate.iso > latest) {
      return json({ error: "a deposit must be due at least 7 days before the job starts (" + depositStart + "): " + latest + " or earlier", code: "deposit_due_too_late" }, 400, origin);
    }
    if (!dueDate) dueRequired = true;
  }
  if (dueRequired && !body.preview) {
    return json({ error: "this job has no start date booked, so enter a due date for the deposit", code: "due_date_required" }, 400, origin);
  }
  const note = (kind === "phase" || kind === "deposit") ? String(body.note || "").replace(/\s+/g, " ").trim().slice(0, 300) : "";
  if (note) invoice = Object.assign({}, invoice, { footer: clipFooter(note, invoice.footer) });

  /* Payments nobody attributed to a job. Not applied and not ignored — both
     are wrong in a way that costs a customer money — so they ride along on
     every response and the person sending decides. */
  const warnings = [];
  if (split.unassigned.length) {
    warnings.push({
      code: "unassigned_payments",
      count: split.unassigned.length,
      total: split.unassigned.reduce((t, p) => t + Number(p.amount || 0), 0),
      message: "This customer has payments not assigned to a job. They are NOT " +
               "credited on this invoice. Assign them first if they belong to this shed."
    });
  }

  /* Another invoice for this same shed, sent and not yet paid. The amount
     below does NOT credit it — buildInvoice nets off money actually received,
     which is the only honest basis for a bill — so the two outstanding at once
     ask for more than the job costs. Nearly always it just means the deposit
     has not cleared and the balance is early. Warned about rather than
     blocked: there are real reasons to have both out, and guessing wrong here
     silently changes what a customer is charged. */
  /* For a phase invoice every other open invoice counts, phase ones included:
     the parts they cover are already refused above, but the old-style deposit
     and balance invoices do not say which phases they cover. */
  const billedSubs = ctx.builds || [sub.id];
  const { results: openRows } = await env.DB.prepare(
    "SELECT id, submission_id, kind, amount, hosted_url, lines FROM invoices WHERE customer_id = ? AND status NOT IN ('paid','void','draft_failed','uncollectible')"
  ).bind(customer.id).all();
  const outstanding = (openRows || []).filter((o) =>
    (o.kind !== kind || kind === "phase") && invoiceSubs(o).some((n) => billedSubs.indexOf(n) > -1));
  (outstanding || []).forEach((o) => {
    const combined = Number(o.amount || 0) + fromCents(invoice.totalCents);
    warnings.push({
      code: "unpaid_invoice",
      kind: o.kind,
      amount: Number(o.amount || 0),
      combined,
      hosted_url: o.hosted_url || null,
      message: "The " + o.kind + " invoice for " + usd(o.amount) + " is still unpaid. This one does " +
               "not credit it, so the two together ask for " + usd(combined) + " on a " +
               usd(fromCents(invoice.jobTotalCents)) + " job. Wait for it to clear, or void it first."
    });
  });

  /* A custom amount must not take a job past what it still owes: this bill's
     share of the build, plus what other open bills (drafts included) already
     ask for on it, against its balance. Refused unless the admin confirms. */
  let overBalance = null;
  if (customList.length) {
    const cents = (arr, sid, home) => arr.reduce((t, c) => t + (coverSub(c, { submission_id: home }) === Number(sid) ? Math.round(Number(c.cents) || 0) : 0), 0);
    const customSubs = customList.map((c) => c.sub).filter((n, i, a) => a.indexOf(n) === i);
    for (const sid of customSubs) {
      const mine = cents(invoice.covers || [], sid, sub.id);
      let committed = 0;
      (openRows || []).forEach((o) => {
        if (o.kind === "phase") committed += cents(coversOf(o.lines), sid, o.submission_id);
        else if (Number(o.submission_id) === Number(sid)) committed += toCents(o.amount);
      });
      const balance = (ctx.balances && ctx.balances[sid]) || 0;
      if (mine + committed > balance) {
        overBalance = { sub: sid, balance: fromCents(balance), billed: fromCents(mine), already_billed_open: fromCents(committed),
                        over_by: fromCents(mine + committed - balance) };
        warnings.push({
          code: "over_balance", sub: sid, balance: overBalance.balance, billed: overBalance.billed, over_by: overBalance.over_by,
          message: "Order #" + sid + " only has " + usd(overBalance.balance) + " left to pay" +
                   (committed ? ", and " + usd(fromCents(committed)) + " of it is already on other unpaid bills" : "") +
                   ". This bill asks " + usd(overBalance.billed) + " for it, " + usd(overBalance.over_by) + " too much. " +
                   "If she pays it all, the order will show as overpaid."
        });
        break;
      }
    }
  }

  const shape = {
    kind, submission_id: sub.id, customer_id: customer.id,
    custom: customList.length ? customList.map((c) => ({ sub: c.sub, label: c.label, amount: fromCents(c.cents) })) : null,
    draft: !!body.draft,
    over_balance: overBalance,
    lines: invoice.lines.map((l) => ({ label: l.label, amount: fromCents(l.amountCents), discount: !!l.discount })),
    /* Phase invoices: which parts this collects, and the short name of it. */
    covers: invoice.covers || null,
    description: invoice.description || null,
    builds: billedSubs.length > 1 ? billedSubs : null,
    amount: fromCents(invoice.totalCents),
    job_total: fromCents(invoice.jobTotalCents),
    already_paid: fromCents(invoice.paidCents),
    /* The payments that were credited, so the preview can list them and a
       wrongly-attributed one is visible before anything is sent. */
    payments: (billedSubs.length > 1
      ? (ctx.payRows || []).filter((p) => billedSubs.indexOf(Number(p.submission_id)) > -1)
      : split.applied).map((p) => ({ id: p.id, amount: fromCents(toCents(p.amount)),
                                     method: p.method, paid_at: p.paid_at, note: p.note || null,
                                     submission_id: p.submission_id })),
    /* Discounts already earned by earlier cash / check / ACH payments take the
       job down too; they are not "paid", so they are listed separately. */
    discounts_earned: fromCents(baseInvoice.earnedDiscountCents || 0),
    balance_due: fromCents(Math.max(0, baseInvoice.jobTotalCents - baseInvoice.paidCents - (baseInvoice.earnedDiscountCents || 0))),
    /* Returned on the preview too, so what the CRM shows before sending is
       the whole document and not just its numbers. */
    memo: invoice.memo,
    footer: invoice.footer,
    custom_fields: invoice.customFields,
    pay_by: payBy,
    payment_methods: methods,
    discount: fromCents(invoice.discountCents || 0),
    /* Both versions, so the preview can switch without asking again. */
    cash_discount: discountOn ? {
      percent_label: pctLabel,
      discount: fromCents(withDiscount.discountCents),
      amount_card: fromCents(cardInvoice.totalCents),
      amount_bank: fromCents(bankInvoice.totalCents),
      lines_card: cardInvoice.lines.map((l) => ({ label: l.label, amount: fromCents(l.amountCents) })),
      lines_bank: bankInvoice.lines.map((l) => ({ label: l.label, amount: fromCents(l.amountCents), discount: !!l.discount })),
      footer_card: cardInvoice.footer,
      footer_bank: bankInvoice.footer
    } : null,
    card_fee: null,
    due_date: dueDate ? dueDate.iso : null,
    job_start: depositStart,
    due_date_required: dueRequired,
    note: note || null,
    warnings
  };
  if (isLimitedSeller(actor) && !partnerAllowsCashCheck()) {
    delete shape.cash_discount;
    if (shape.pay_by && String(shape.pay_by).toLowerCase() !== "card") shape.pay_by = "card";
  }
  if (body.preview) return json({ ok: true, preview: true, ...shape }, 200, origin);
  if (overBalance && body.confirm_over !== true) {
    return json({ error: "That would bill more than the job still owes. Confirm to go ahead.", code: "over_balance", over_balance: overBalance }, 409, origin);
  }

  /* One live invoice of a kind per shed. Voiding is how you replace one, and
     requiring that makes "I pressed it twice last week" impossible to do by
     accident — Stripe's idempotency only covers a 24 hour window. */
  /* Phase invoices are many per shed by design; double-billing a part is
     refused by part instead (openPhaseParts, in invoiceContext). */
  const existing = kind === "phase" ? null : await env.DB.prepare(
    "SELECT id, status, hosted_url FROM invoices WHERE submission_id = ? AND kind = ? AND status NOT IN ('void','draft_failed')"
  ).bind(sub.id, kind).first();
  if (existing && !body.replace_voided) {
    return json({ error: "a " + kind + " invoice for this shed already exists (" + existing.status + "). Void it first.",
                  existing_id: existing.id, hosted_url: existing.hosted_url }, 409, origin);
  }

  /* Counts every attempt including voided ones, so reissuing after a void gets
     a fresh key while a double-tapped button inside one attempt does not. */
  const prior = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM invoices WHERE submission_id = ? AND kind = ?"
  ).bind(sub.id, kind).first();
  /* The content goes in the key. Without it a failed attempt locked the shed
     out for 24 hours the moment anything about the request changed — Stripe
     refuses a reused key with different parameters, and "different" includes
     a bug fix. A genuine double-tap still collapses to one invoice, because
     an unchanged request fingerprints the same. */
  const idempotencyKey = `sub${sub.id}:${kind}:${(prior && prior.n) || 0}:` + fingerprint({
    customer: customer.stripe_customer_id || customer.email || null,
    lines: shape.lines,
    amount: shape.amount,
    memo: invoice.memo,
    footer: invoice.footer,
    fields: invoice.customFields,
    due: dueDate ? dueDate.iso : null,
    covers: invoice.covers || null,
  }) + (body.draft ? ":draft" : "");

  let stripeCustomerId = customer.stripe_customer_id || null;
  let sent;
  try {
    const cust = await ensureCustomer(env, {
      stripeCustomerId,
      name: customer.name || customer.contact_name || undefined,
      email: customer.email, phone: customer.phone || undefined,
    });
    if (cust.created) {
      stripeCustomerId = cust.id;
      await env.DB.prepare("UPDATE customers SET stripe_customer_id = ? WHERE id = ?")
        .bind(cust.id, customer.id).run();
    }
    sent = await createAndSendInvoice(env, {
      customerId: cust.id, lines: invoice.lines, kind,
      /* The memo is the build itemised the way the quote itemises it. Falls
         back to the old one-liner only if a submission has nothing to list. */
      description: invoice.memo ||
        `${kind === "deposit" ? "Deposit" : kind === "phase" ? "Phase payment" : "Balance"} — shed order #${sub.id}`,
      footer: invoice.footer,
      customFields: invoice.customFields,
      paymentMethods: methods,
      /* draft: created in Stripe for review, not finalized or emailed. */
      draft: !!body.draft,
      dueDate: dueDate ? dueDate.unix : null,
      idempotencyKey,
      metadata: Object.assign({ submission_id: String(sub.id), customer_id: String(customer.id), kind },
                              billedSubs.length > 1 ? { builds: billedSubs.join(",") } : {}),
    });
  } catch (e) {
    return json({ error: e.message || "Stripe would not accept this invoice" }, 502, origin);
  }

  const now = new Date().toISOString();
  const sentTo = sent.customerEmail || customer.email || null;
  const row = await env.DB.prepare(
    `INSERT INTO invoices (customer_id, submission_id, kind, stripe_invoice_id, hosted_url,
       amount, status, lines, created_at, created_by, sent_to, fee_cents, discount_cents, pay_by) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
  ).bind(customer.id, sub.id, kind, sent.id, sent.hostedUrl,
         fromCents(invoice.totalCents), sent.status || (body.draft ? "draft" : "open"),
         JSON.stringify(storedLines(shape.lines, invoice.covers, invoice.description)), now, (actor && actor.name) || null, sentTo,
         invoice.feeCents || 0, invoice.discountCents || 0, payBy).run();

  return json({ ok: true, id: row.meta.last_row_id, stripe_invoice_id: sent.id,
                hosted_url: sent.hostedUrl, status: sent.status || (body.draft ? "draft" : "open"),
                sent_to: sentTo,
                ...shape }, 200, origin);
}

/* The stored copy of the lines. A phase invoice carries what it collects on
   the first line, so recordInvoicePaid can book the payment against exactly
   those parts. No new column needed. */
function storedLines(lines, covers, about) {
  if (!covers || !covers.length || !lines.length) return lines;
  return lines.map((l, i) => (i === 0 ? { ...l, covers, ...(about ? { about } : {}) } : l));
}

async function handleListInvoices(request, env, origin, customerId) {
  await ensureInvoicesTable(env);
  const { results } = await env.DB.prepare(
    `SELECT id, submission_id, kind, stripe_invoice_id, hosted_url, amount, status,
            lines, created_at, created_by, paid_at, sent_to, fee_cents, fee_paid_cents, discount_cents, pay_by
     FROM invoices WHERE customer_id = ? ORDER BY created_at DESC, id DESC`
  ).bind(customerId).all();
  const invoices = (results || []).map((r) => {
    let lines = [];
    try { lines = JSON.parse(r.lines) || []; } catch (e) {}
    return { ...r, lines };
  });
  return json({ invoices }, 200, origin);
}

/* Void, because a sent invoice cannot be edited — Stripe treats a finalized
   invoice as a legal document. Voiding here and in Stripe together, so the CRM
   never shows one state while the customer's copy shows another. */
async function handleVoidInvoice(request, env, origin, id) {
  await ensureInvoicesTable(env);
  const row = await env.DB.prepare("SELECT * FROM invoices WHERE id = ?").bind(id).first();
  if (!row) return json({ error: "no such invoice" }, 404, origin);
  if (row.status === "paid") {
    return json({ error: "this invoice is already paid — refund it in Stripe instead of voiding" }, 409, origin);
  }
  let gone = false;
  if (row.stripe_invoice_id) {
    try {
      /* Stripe cannot void an invoice that was never finalized; a draft is
         deleted instead (nothing was ever sent, so nothing can be paid). */
      if (row.status === "draft") await deleteDraftInvoice(env, row.stripe_invoice_id);
      else await voidInvoice(env, row.stripe_invoice_id);
    } catch (e) {
      /* An invoice Stripe has never heard of cannot be collected, so refusing
         to void it locally helps nobody — it just leaves a row that blocks
         reissuing, with no way out of the CRM.
         This is not hypothetical: invoices are per-environment, so every
         invoice raised in test mode is missing the moment the live key goes
         in. The row is marked void; the customer's copy, wherever it is, is
         untouched. */
      const missing = e.status === 404 || e.stripeCode === "resource_missing";
      if (!missing) return json({ error: e.message || "Stripe would not void it" }, 502, origin);
      gone = true;
    }
  }
  await env.DB.prepare("UPDATE invoices SET status = 'void' WHERE id = ?").bind(id).run();
  return json({ ok: true, id, status: "void", unknown_to_stripe: gone }, 200, origin);
}

// ---- /admin/customers/:id/payments ----
// A single collection is sometimes split across two methods (e.g. part cash,
// part Venmo) — the UI handles that by just logging two separate entries
// rather than needing a special multi-method row.
const PAYMENT_METHODS = ["cash", "check", "cashiers_check", "venmo", "zelle", "invoice2go", "card", "other"];

/* Dollars in, dollars stored — but always a whole number of cents. A typed
   "1250.005" would otherwise sit in the table as a value no invoice can credit
   exactly, and the balance would never quite reach zero. */
function paymentAmount(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n <= 0) return null;
  const cents = toCents(n);
  return cents > 0 ? fromCents(cents) : null;
}

/* THE DISCOUNT A CHECK / CASH / CASHIER'S CHECK PAYMENT EARNS.
 *
 * Only on a build quoted at regular (card) prices (redline.cardUplift), only
 * for a method in DISCOUNT_METHODS, and only when the payment is placed on a
 * build — without one there is no price to discount. payment x uplift, capped
 * by what is left of that build beyond the payment (manualDiscountCents).
 * want === false is staff unticking it for this one payment. Returns dollars
 * or null. */
async function manualDiscountFor(env, submissionId, method, amount, excludeId, want) {
  if (want === false || !submissionId || DISCOUNT_METHODS.indexOf(method) === -1) return null;
  const sub = await env.DB.prepare(
    "SELECT id, details, adjustments, price_adjustment, adjustment_note FROM submissions WHERE id = ?"
  ).bind(submissionId).first();
  if (!sub) return null;
  let details = {};
  try { details = JSON.parse(sub.details) || {}; } catch (e) {}
  const bd = quoteLines(details.redline, adjustmentsOf(sub));
  if (!bd) return null;
  const uplift = invoiceCashUplift(details.redline, null, bd, await liveCashUplift(env));
  if (!uplift) return null;
  const { results } = await env.DB.prepare(
    "SELECT id, amount, discount_amount FROM payments WHERE submission_id = ? AND id != ?"
  ).bind(submissionId, excludeId || 0).all();
  const credited = (results || []).reduce((t, p) => t + creditCentsOf(p), 0);
  const d = manualDiscountCents(toCents(amount), uplift, toCents(bd.total) - credited);
  return d ? fromCents(d) : null;
}

async function handleAddPayment(request, env, origin, customerId, actor) {
  const body = await request.json().catch(() => ({}));
  const deniedPay = rejectLimitedSellerPricing(actor, body, "payment", origin);
  if (deniedPay) return deniedPay;
  const amount = paymentAmount(body.amount);
  const method = String(body.method || "").toLowerCase().trim();
  const note = String(body.note || "").slice(0, 500);
  const paidAt = body.paid_at ? String(body.paid_at).slice(0, 40) : new Date().toISOString();
  if (amount == null) return json({ error: "valid amount required" }, 400, origin);
  if (!PAYMENT_METHODS.includes(method)) return json({ error: "valid method required" }, 400, origin);

  await ensurePaymentsTable(env);

  /* Which shed this paid for. Optional, because a payment can arrive before
     anyone knows, and refusing it would push someone into not recording it at
     all — an unrecorded payment is worse than an unattributed one. But it is
     checked when given: a typo'd id would attach money to another customer's
     job, and the balance invoice would then credit the wrong person. */
  let submissionId = null;
  if (body.submission_id !== undefined && body.submission_id !== null && body.submission_id !== "") {
    submissionId = Number(body.submission_id);
    if (!Number.isFinite(submissionId)) return json({ error: "bad submission_id" }, 400, origin);
    const owns = await env.DB.prepare(
      "SELECT id FROM submissions WHERE id = ? AND customer_id = ?"
    ).bind(submissionId, customerId).first();
    if (!owns) return json({ error: "that build does not belong to this customer" }, 400, origin);
  }

  const tag = phaseTagFrom(body);
  if (tag === "bad") return json({ error: "bad phase" }, 400, origin);
  if (tag && !submissionId) return json({ error: "pick the build before the phase" }, 400, origin);
  if (tag && !(await hasPhaseAlloc(env))) {
    return json({ error: "phase tracking is not switched on yet (D1 migration 0001_payment_phases.sql)", code: "needs_migration" }, 409, origin);
  }

  const now = new Date().toISOString();
  let wantCash = body.cash_discount === false ? false : true;
  if (isLimitedSeller(actor)) {
    if (!partnerAllowsCashCheck()) wantCash = false;
    else if (String(method || body.method || "").toLowerCase() === "card") wantCash = false;
  }
  const discount = await manualDiscountFor(env, submissionId, method, amount, 0, wantCash);
  const res = tag
    ? await env.DB.prepare(
        "INSERT INTO payments (customer_id, amount, discount_amount, method, note, paid_at, created_at, submission_id, phase_alloc) VALUES (?,?,?,?,?,?,?,?,?)"
      ).bind(customerId, amount, discount, method, note || null, paidAt, now, submissionId, tag).run()
    : await env.DB.prepare(
        "INSERT INTO payments (customer_id, amount, discount_amount, method, note, paid_at, created_at, submission_id) VALUES (?,?,?,?,?,?,?,?)"
      ).bind(customerId, amount, discount, method, note || null, paidAt, now, submissionId).run();
  const portal = await autoCustomerLogin(env, customerId, { orderHasDeposit });
  return json({ ok: true, id: res.meta.last_row_id, discount_amount: discount, portal_login_created: !!portal.created }, 200, origin);
}

/* PUT the shed onto a payment that has none — or move one that went on the
   wrong job. Every payment taken before this existed is unattributed, and
   without a way to place them the invoice warning never clears and the balance
   is wrong forever. */
async function handleSetPaymentSubmission(request, env, origin, paymentId) {
  const body = await request.json().catch(() => ({}));
  await ensurePaymentsTable(env);

  const pay = await env.DB.prepare("SELECT id, customer_id FROM payments WHERE id = ?")
    .bind(paymentId).first();
  if (!pay) return json({ error: "no such payment" }, 404, origin);

  let submissionId = null;
  if (body.submission_id !== undefined && body.submission_id !== null && body.submission_id !== "") {
    submissionId = Number(body.submission_id);
    if (!Number.isFinite(submissionId)) return json({ error: "bad submission_id" }, 400, origin);
    const owns = await env.DB.prepare(
      "SELECT id FROM submissions WHERE id = ? AND customer_id = ?"
    ).bind(submissionId, pay.customer_id).first();
    if (!owns) return json({ error: "that build does not belong to this customer" }, 400, origin);
  }

  /* Moving a typed payment onto (or off) a regular-price build changes the
     discount it earns. A Stripe payment keeps whatever its bill gave it. */
  const full = await env.DB.prepare("SELECT * FROM payments WHERE id = ?").bind(paymentId).first();
  let discount = full ? full.discount_amount : null;
  if (full && full.method !== "stripe") {
    discount = await manualDiscountFor(env, submissionId, full.method, full.amount, paymentId, true);
  }
  await env.DB.prepare("UPDATE payments SET submission_id = ?, discount_amount = ? WHERE id = ?")
    .bind(submissionId, discount == null ? null : discount, paymentId).run();
  return json({ ok: true, id: paymentId, submission_id: submissionId, discount_amount: discount == null ? null : discount }, 200, origin);
}

/* POST /admin/payments/:id — correct a payment someone typed in.
 *
 * Amount, method, date, note and build can all be fixed. Payments recorded
 * FROM Stripe are refused on amount and method: they mirror money Stripe moved,
 * and the invoice row they belong to is already marked paid, so editing the
 * copy here would leave the two disagreeing with no way to notice. A Stripe
 * mistake is a refund, done in Stripe. Its note and build can still be fixed.
 *
 * Nothing stores a running balance, so there is nothing else to update: every
 * balance and every invoice is worked out from the payments table on demand. */
async function handleUpdatePayment(request, env, origin, paymentId) {
  const body = await request.json().catch(() => ({}));
  await ensurePaymentsTable(env);
  const pay = await env.DB.prepare("SELECT * FROM payments WHERE id = ?").bind(paymentId).first();
  if (!pay) return json({ error: "no such payment" }, 404, origin);

  const sets = [], args = [];
  if (body.amount !== undefined || body.method !== undefined) {
    if (pay.method === "stripe") {
      return json({ error: "this payment came from Stripe — refund or adjust it in Stripe, not here" }, 409, origin);
    }
  }
  if (body.amount !== undefined) {
    const amount = paymentAmount(body.amount);
    if (amount == null) return json({ error: "valid amount required" }, 400, origin);
    sets.push("amount = ?"); args.push(amount);
  }
  if (body.method !== undefined) {
    const method = String(body.method || "").toLowerCase().trim();
    if (!PAYMENT_METHODS.includes(method)) return json({ error: "valid method required" }, 400, origin);
    sets.push("method = ?"); args.push(method);
  }
  if (body.paid_at !== undefined) {
    const paidAt = String(body.paid_at || "").slice(0, 40);
    if (!paidAt || isNaN(new Date(paidAt).getTime())) return json({ error: "valid paid_at required" }, 400, origin);
    sets.push("paid_at = ?"); args.push(paidAt);
  }
  if (body.note !== undefined) {
    sets.push("note = ?"); args.push(String(body.note || "").slice(0, 500) || null);
  }
  if (body.submission_id !== undefined) {
    let submissionId = null;
    if (body.submission_id !== null && body.submission_id !== "") {
      submissionId = Number(body.submission_id);
      if (!Number.isFinite(submissionId)) return json({ error: "bad submission_id" }, 400, origin);
      const owns = await env.DB.prepare(
        "SELECT id FROM submissions WHERE id = ? AND customer_id = ?"
      ).bind(submissionId, pay.customer_id).first();
      if (!owns) return json({ error: "that build does not belong to this customer" }, 400, origin);
    }
    sets.push("submission_id = ?"); args.push(submissionId);
  }
  /* Which phase it paid for. Stripe rows can be re-tagged too: an old-style
     deposit invoice knew nothing about phases. */
  const tag = phaseTagFrom(body);
  if (tag === "bad") return json({ error: "bad phase" }, 400, origin);
  if (tag !== undefined) {
    if (!(await hasPhaseAlloc(env))) {
      return json({ error: "phase tracking is not switched on yet (D1 migration 0001_payment_phases.sql)", code: "needs_migration" }, 409, origin);
    }
    const willHaveBuild = body.submission_id !== undefined ? (body.submission_id !== null && body.submission_id !== "") : pay.submission_id != null;
    if (tag && !willHaveBuild) return json({ error: "pick the build before the phase" }, 400, origin);
    sets.push("phase_alloc = ?"); args.push(tag);
  }
  /* Amount, method or build changed (or the discount box was ticked or
     unticked): the discount is worked out again for the payment as it now
     stands. Stripe payments keep the discount their bill gave them. */
  if (pay.method !== "stripe" && (body.amount !== undefined || body.method !== undefined ||
      body.submission_id !== undefined || body.cash_discount !== undefined)) {
    const nAmount = body.amount !== undefined ? paymentAmount(body.amount) : pay.amount;
    const nMethod = body.method !== undefined ? String(body.method || "").toLowerCase().trim() : pay.method;
    const nSub = body.submission_id !== undefined
      ? (body.submission_id === null || body.submission_id === "" ? null : Number(body.submission_id))
      : pay.submission_id;
    const d = await manualDiscountFor(env, nSub, nMethod, nAmount, paymentId, body.cash_discount === false ? false : true);
    sets.push("discount_amount = ?"); args.push(d);
  }
  if (!sets.length) return json({ error: "nothing to change" }, 400, origin);

  await env.DB.prepare("UPDATE payments SET " + sets.join(", ") + " WHERE id = ?")
    .bind(...args, paymentId).run();
  const row = await env.DB.prepare(
    "SELECT id, amount, discount_amount, method, note, paid_at, created_at, submission_id, " + (await payCols(env)) + " FROM payments WHERE id = ?"
  ).bind(paymentId).first();
  return json({ ok: true, payment: row }, 200, origin);
}

/* GET /admin/customers/:id/balances — where every billable build stands.
 *
 * Total (tax included, from the same quoteLines() the quote and the invoice
 * use), the payments credited to it, and what is left. This is the figure the
 * CRM prints on the Stripe button, so it is computed here, once, by the same
 * code that builds the invoice — the page never does its own arithmetic.
 *
 * Read-only. Works out everything from the payments table on every call, so
 * adding, editing, reassigning or deleting a payment changes it immediately. */
function cashDiscountCentsFor(cents, uplift) {
  return uplift > 0 ? Math.round(Math.max(0, cents) * uplift / (1 + uplift)) : 0;
}

async function handleCustomerBalances(request, env, origin, customerId) {
  await ensurePaymentsTable(env);
  await ensureInvoicesTable(env);
  const { results: subs } = await env.DB.prepare(
    "SELECT id, status, details, adjustments, price_adjustment, adjustment_note FROM submissions WHERE customer_id = ?"
  ).bind(customerId).all();
  const { results: payRows } = await env.DB.prepare(
    "SELECT id, amount, discount_amount, method, note, paid_at, submission_id, " + (await payCols(env)) + " FROM payments WHERE customer_id = ? ORDER BY paid_at, id"
  ).bind(customerId).all();
  const { results: invRows } = await env.DB.prepare(
    "SELECT id, submission_id, kind, amount, status, hosted_url, lines FROM invoices WHERE customer_id = ? AND status NOT IN ('void','draft_failed')"
  ).bind(customerId).all();
  const phaseTracking = await hasPhaseAlloc(env);

  const money = (c) => fromCents(c);
  const builds = [];
  const built = [];
  const liveUplift = await liveCashUplift(env);
  (subs || []).forEach((sub) => {
    let details = {};
    try { details = JSON.parse(sub.details) || {}; } catch (e) {}
    const split = splitPayments(payRows || [], sub.id);
    let bd = null;
    try {
      bd = quoteLinesForBuild(details.redline, adjustmentsOf(sub), {
        invoices: invRows || [], payments: split.applied, submissionId: sub.id
      });
    } catch (e) { bd = null; }
    if (!bd || !bd.rows || !bd.rows.length) return;          // consult / unpriced: nothing to bill
    const sum = balanceSummary(bd, split.applied);
    const open = (invRows || []).filter((i) => invoiceSubs(i).indexOf(Number(sub.id)) > -1 && i.status !== "paid");
    const ps = phaseStatus(bd, split.applied, openPhaseParts(invRows, sub.id));
    const cents = (x) => ({ amount: money(x.amountCents), paid: money(x.paidCents),
                            remaining: money(x.remainingCents), open_invoice: x.openInvoice });
    built.push({ sub: sub.id, bd, payments: split.applied, name: buildName(details.config) || "Order #" + sub.id,
                 openParts: openPhaseParts(invRows, sub.id) });
    /* Quoted at regular (card) prices? Then what is left reads two ways: by
       card as it stands, and by cash / check / bank transfer less the discount
       — the figure to ask for when someone says they'll bring a check. */
    const uplift = invoiceCashUplift(details.redline, null, bd, liveUplift);
    const cashOf = (c) => c - cashDiscountCentsFor(c, uplift);
    builds.push({
      submission_id: sub.id,
      status: sub.status,
      cash_discount: uplift ? { percent_label: cashDiscountPctLabel(uplift), uplift,
                                balance_due_cash: money(cashOf(sum.balanceCents)),
                                deposit_due_cash: money(cashOf(sum.depositDueCents)),
                                discounts_earned: money(sum.discountCents) } : null,
      /* "10x20 Gable / A-Frame" — how it is named when billed with another. */
      name: buildName(details.config) || null,
      job_total: money(sum.jobTotalCents),
      deposit_total: money(sum.depositTotalCents),
      paid: money(sum.paidCents),
      balance_due: money(sum.balanceCents),
      deposit_due: money(sum.depositDueCents),
      overpaid: money(sum.overpaidCents),
      paid_in_full: sum.paidInFull,
      payments: split.applied.map((p) => {
        const a = parseAlloc(p.phase_alloc);
        const used = (ps.byPayment.find((e) => e.payment === p) || { parts: [] }).parts;
        return { id: p.id, amount: money(toCents(p.amount)), discount: money(discountCentsOf(p)), method: p.method, paid_at: p.paid_at, note: p.note || null,
                 phase: a && a.phase ? a.phase : null,
                 /* Where the money actually landed, tagged or not. */
                 applied_to: used.map((u) => ({ phase: u.phase, part: u.part, amount: money(u.cents) })) };
      }),
      /* Per phase: the deposit and the rest, each with what is paid and
         what is left, and the parts the CRM suggests billing next. */
      phases: ps.phases.map((p) => ({ phase: p.phase, kind: p.kind, name: p.name, total: money(p.totalCents),
                                      deposit_rate: p.depositRate,
                                      deposit: cents(p.deposit), remainder: cents(p.remainder) })),
      suggested: ps.suggested,
      /* Sent on Stripe and not paid yet. Not subtracted — it is not money in
         hand — but shown, because a check marked while a Stripe invoice for
         the same thing is still open is how a customer pays twice. */
      open_invoices: open.map((i) => ({ id: i.id, kind: i.kind, amount: Number(i.amount || 0),
                                        status: i.status, hosted_url: i.hosted_url || null,
                                        builds: invoiceSubs(i).length > 1 ? invoiceSubs(i) : null })),
    });
  });
  const unassigned = splitPayments(payRows || [], -1).unassigned;

  /* ?together=7,38 — those builds billed as one: matching phases side by side
     (concrete with concrete, shed with shed), each build's own amounts under
     them, and what to bill next across all of them. */
  let together = null;
  const want = (new URL(request.url).searchParams.get("together") || "")
    .split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0);
  const chosen = want.map((n) => built.find((b) => Number(b.sub) === n)).filter(Boolean);
  if (chosen.length > 1) {
    const ts = togetherStatus(chosen);
    const cents = (x) => ({ amount: money(x.amountCents), paid: money(x.paidCents),
                            remaining: money(x.remainingCents), open_invoice: x.openInvoice });
    together = {
      builds: chosen.map((b) => ({ submission_id: b.sub, name: b.name })),
      phases: ts.groups.map((g) => ({
        phase: g.phase, kind: g.kind, name: g.name,
        items: g.items.map((i) => ({ submission_id: i.sub, build: i.build, phase: i.phase, name: i.name,
                                     total: money(i.totalCents), deposit_rate: i.depositRate,
                                     deposit: cents(i.deposit), remainder: cents(i.remainder) }))
      })),
      suggested: ts.suggested,
    };
  }
  return json({
    builds,
    together,
    phase_tracking: phaseTracking,
    unassigned: {
      count: unassigned.length,
      total: money(unassigned.reduce((t, p) => t + toCents(p.amount), 0)),
    },
  }, 200, origin);
}

async function handleDeletePayment(request, env, origin, id) {
  await ensurePaymentsTable(env);
  await env.DB.prepare("DELETE FROM payments WHERE id = ?").bind(id).run();
  return json({ ok: true }, 200, origin);
}

// ---- /admin/submissions/:id/installs ----
/* EVERY STAGE THE PLANNER CAN BOOK, plus 'concrete' for rows booked before the
   stages were split up. This used to be ["concrete", "shed"] while planBuild
   inserted prep/pour/gravel/shop/shed straight into the table, so the planner
   could book a shop day but a person could not add one by hand — the endpoint
   answered "valid item required" for a stage the CRM was already showing. */
const INSTALL_ITEMS = ["prep", "pour", "gravel", "materials", "shop", "shed", "concrete"];
async function handleAddInstall(request, env, origin, submissionId) {
  const body = await request.json().catch(() => ({}));
  const item = String(body.item || "").toLowerCase().trim();
  const installDate = body.install_date ? String(body.install_date).slice(0, 40) : "";
  const days = body.days != null && body.days !== "" ? Number(body.days) : null;
  const note = String(body.note || "").slice(0, 500);
  if (!INSTALL_ITEMS.includes(item)) return json({ error: "valid item required" }, 400, origin);
  if (!installDate) return json({ error: "install_date required" }, 400, origin);
  if (days != null && (!Number.isFinite(days) || days < 0)) return json({ error: "days must be a non-negative number" }, 400, origin);

  await ensureInstallsTable(env);
  const now = new Date().toISOString();
  const res = await env.DB.prepare(
    "INSERT INTO installs (submission_id, item, install_date, days, note, created_at) VALUES (?,?,?,?,?,?)"
  )
    .bind(submissionId, item, installDate, days, note || null, now)
    .run();
  const warnings = await warningsForStages(env, submissionId, [{ item, install_date: installDate, days }]);
  let marked = null;
  try {
    const so = await env.DB.prepare("SELECT customer_id FROM submissions WHERE id = ?").bind(submissionId).first();
    if (so && so.customer_id) marked = await markCustomerScheduled(env, { customerId: so.customer_id, submissionId });
  } catch (e) {}
  return json({ ok: true, id: res.meta.last_row_id, warnings, marked }, 200, origin);
}

async function handleDeleteInstall(request, env, origin, id) {
  await ensureInstallsTable(env);
  await env.DB.prepare("DELETE FROM installs WHERE id = ?").bind(id).run();
  return json({ ok: true }, 200, origin);
}

/* ---- /admin/installs/:id/done: this stage actually happened --------------
   One tap from the schedule page. It is what turns the customer's tracker from
   a copy of the diary into a report of what has been done, so it has to be
   cheap enough to do standing in a yard: POST {done: true|false}, no body at
   all means true.
   Reversible on purpose. A tap on the wrong row is the most likely mistake
   there is, and it would otherwise tell a customer their shed was built. */
async function handleInstallDone(request, env, origin, id) {
  await ensureInstallsTable(env);
  const body = await request.json().catch(() => ({}));
  const done = body.done === undefined ? true : !!body.done;
  const row = await env.DB.prepare("SELECT id FROM installs WHERE id = ?").bind(id).first();
  if (!row) return json({ error: "Not found" }, 404, origin);
  const doneAt = done ? new Date().toISOString() : null;
  await env.DB.prepare("UPDATE installs SET done_at = ? WHERE id = ?").bind(doneAt, id).run();
  return json({ ok: true, done_at: doneAt }, 200, origin);
}

// ---- /admin/submissions/:id: single order, for the quote document ----
async function handleGetSubmission(request, env, origin, id) {
  await ensureSubmissionAdjustColumns(env);
  const submission = await env.DB.prepare("SELECT * FROM submissions WHERE id = ?").bind(id).first();
  if (!submission) return json({ error: "Not found" }, 404, origin);
  const customer = await env.DB.prepare("SELECT * FROM customers WHERE id = ?").bind(submission.customer_id).first();
  // Normalised here so the quote document never has to know that older rows
  // store a single adjustment and newer ones store a list.
  submission.adjustment_list = adjustmentsOf(submission);
  submission.pad_upgrade = padUpgradeStatus(submission.details, submission.adjustment_list);
  /* This is the endpoint the QUOTE reads, so it is the one that decides
     whether an old order itemises its electrical package. See
     withElecIncludes: the contents are filled back in from the stored package
     name, because a redline written before they existed has the name alone. */
  await applySavedPricing(env);
  submission.concrete_scope_effective = concreteScopeFor(submission.concrete_scope);
  try {
    const parsed = JSON.parse(submission.details);
    if (parsed && parsed.redline) {
      withElecIncludes(parsed.redline);
      /* And shows the finish under current pricing: a quote written before
         paint and labour were split carries one wall-area paint charge and no
         labour at all, so without this it would go on showing a number the
         business no longer quotes. Stored row untouched — display only. */
      withCurrentFinish(parsed);
      submission.details = JSON.stringify(parsed);
    }
  } catch (e) {}
  /* The quote prints the card-surcharge disclosure only while it is on. */
  try { submission.card_fee_percent = cardFeeSettings().enabled ? cardFeeSettings().percent : 0; } catch (e) { submission.card_fee_percent = 0; }
  /* Already-billed phases keep their original deposit split on the quote
     and the PDF, so a 30% deposit already collected is not redrawn as 50%. */
  try { submission.phase_deposit_rates = await phaseDepositRatesForSub(env, submission); } catch (e) { submission.phase_deposit_rates = null; }
  return json({ submission, customer: customer || null }, 200, origin);
}

async function phaseDepositRatesForSub(env, sub) {
  if (!sub || !sub.customer_id) return null;
  await ensurePaymentsTable(env);
  await ensureInvoicesTable(env);
  const { results: invRows } = await env.DB.prepare(
    "SELECT id, submission_id, kind, status, lines FROM invoices WHERE customer_id = ?"
  ).bind(sub.customer_id).all();
  const { results: payRows } = await env.DB.prepare(
    "SELECT id, amount, method, submission_id, " + (await payCols(env)) + " FROM payments WHERE submission_id = ?"
  ).bind(sub.id).all();
  let details = {};
  try { details = typeof sub.details === 'string' ? JSON.parse(sub.details) || {} : (sub.details || {}); } catch (e) {}
  const bd = quoteLines(details.redline, adjustmentsOf(sub));
  if (!bd) return null;
  const rates = inferPhaseDepositRates(bd, { invoices: invRows || [], payments: payRows || [], submissionId: sub.id });
  return Object.keys(rates).length ? rates : null;
}

// ---- one-time cleanup: for every customer, any "new" submission that
// isn't their single most-recent submission gets superseded — even if a
// newer submission from them has already been moved to contacted/quoted/etc.
// A "new" row lingering behind a submission the admin already acted on is
// just as stale as a duplicate "new" row; both mean the customer moved on
// to something newer and this one shouldn't still read as a fresh lead.
async function handleCleanupSuperseded(request, env, origin) {
  const { results } = await env.DB.prepare(
    "SELECT id, customer_id, status FROM submissions WHERE COALESCE(details, '') NOT LIKE '%\"upsellAddon\":true%' ORDER BY customer_id, created_at DESC"
  ).all();

  const seenCustomer = new Set();
  const staleIds = [];
  for (const row of results) {
    if (seenCustomer.has(row.customer_id)) {
      if (row.status === "new") staleIds.push(row.id);
    } else {
      seenCustomer.add(row.customer_id);
    }
  }

  if (staleIds.length) {
    await env.DB.batch(staleIds.map((id) => env.DB.prepare("UPDATE submissions SET status = 'superseded' WHERE id = ?").bind(id)));
  }

  return json({ ok: true, updated: staleIds.length }, 200, origin);
}

// One-time fix for the hotspot map showing dots at wherever a customer's
// internet connection happened to route through instead of their actual
// address (see geocodeAddress). Every existing row's details.geo was written
// by the old IP-based logic (or is missing entirely) — this re-derives it
// from the SAME address fields already stored on the row (details.address/
// city/state/zip) and overwrites details.geo, or clears it to null if there
// still isn't a usable address. New submissions get this automatically going
// forward; this is only for the ones already in the database.
// Sequential, not parallel, and capped — polite to the free geocoding API
// and this is a run-once maintenance action, not a hot path.
async function handleRegeocodeSubmissions(request, env, origin) {
  const { results } = await env.DB.prepare("SELECT id, details FROM submissions ORDER BY id DESC LIMIT 3000").all();

  let updated = 0;
  let cleared = 0;
  let unchanged = 0;
  for (const row of results) {
    let d;
    try {
      d = JSON.parse(row.details);
    } catch (e) {
      continue;
    }
    const newGeo = await geocodeAddress({ address: d.address, city: d.city, state: d.state, zip: d.zip });
    const oldGeo = d.geo || null;
    const same =
      (newGeo == null && oldGeo == null) ||
      (newGeo != null && oldGeo != null && newGeo.lat === oldGeo.lat && newGeo.lng === oldGeo.lng);
    if (same) {
      unchanged++;
      continue;
    }
    d.geo = newGeo;
    if (newGeo == null) cleared++;
    else updated++;
    await env.DB.prepare("UPDATE submissions SET details = ? WHERE id = ?")
      .bind(JSON.stringify(d).slice(0, 20000), row.id)
      .run();
  }

  return json({ ok: true, total: results.length, updated, clearedNoAddress: cleared, unchanged }, 200, origin);
}

// One-time fix for quotes submitted while pricing was mid-migration to the
// server-side engine: /shed/submit used to store whatever redline the
// client sent, which was null for every ordinary customer (only staff with
// the redline panel open ever had one) — so those rows are missing their
// itemized breakdown (interior finish, electrical, everything quote.html
// only shows via redline). This recomputes redline from each row's own
// stored config and writes it back, but ONLY when the recomputed total
// still matches the price that customer was actually quoted — if pricing
// has changed since (an admin edited rates), backfilling would silently
// show a different total than what was promised, so those rows are left
// alone and counted separately instead. Safe to run more than once: rows
// that already have a redline are skipped.
async function handleBackfillQuoteRedline(request, env, origin) {
  const { results } = await env.DB.prepare("SELECT id, details FROM submissions ORDER BY id DESC LIMIT 3000").all();

  let updated = 0;
  let alreadyHad = 0;
  let noConfig = 0;
  let priceChanged = 0;
  let failed = 0;
  const priceChangedIds = [];

  for (const row of results) {
    let d;
    try {
      d = JSON.parse(row.details);
    } catch (e) {
      failed++;
      continue;
    }
    if (d.redline) {
      alreadyHad++;
      continue;
    }
    if (!d.config || typeof d.config !== "object" || d.quotedPrice == null) {
      noConfig++;
      continue;
    }
    let result;
    try {
      ({ result } = await computeQuoteResult(d.config, undefined, env, true));
    } catch (e) {
      failed++;
      continue;
    }
    // Compare to the cent — anything closer than that is float/rounding
    // noise, not an actual price difference.
    const matches = Math.abs(result.customer - Number(d.quotedPrice)) < 0.01;
    if (!matches) {
      priceChanged++;
      priceChangedIds.push(row.id);
      continue;
    }
    d.redline = result.redline;
    await env.DB.prepare("UPDATE submissions SET details = ? WHERE id = ?")
      .bind(JSON.stringify(d).slice(0, 200000), row.id)
      .run();
    updated++;
  }

  return json(
    { ok: true, total: results.length, updated, alreadyHad, noConfig, priceChanged, priceChangedIds, failed },
    200,
    origin
  );
}


// ---- won_at: when a job was actually won ----
// Status changes were never timestamped, so "how long from quote to won" and
// "wins per month" had nothing to read. This starts recording it. Rows already
// marked won before this shipped stay null — there is no way to recover a date
// that was never written, and guessing one from created_at would put every
// historical win on the day its quote came in. The analytics endpoint reports
// those separately rather than quietly folding them in.
//
// ALTER TABLE at runtime, since submissions is live and SQLite has no
// ADD COLUMN IF NOT EXISTS.
/* REMEMBERED AGAINST THE DATABASE, not in a plain boolean. A bare flag assumes
   one database per isolate, which is true in production — one D1 binding — and
   false the moment anything drives this module against a second one. That is
   not hypothetical: the test suite builds a fresh database per case in one
   process, so the first one to be migrated made every later one skip the ALTER
   and then fail on a SELECT of the column it was supposed to have added. It
   cost nothing to key the memo on the binding and get both.
   Every other ensure* memo in this file is keyed the same way now — the same
   bug turned up a second time the moment the dashboard read follow_up_at, and
   twice is enough to stop fixing them one at a time. */
const submissionWonColumnReady = new WeakSet();
async function ensureSubmissionWonColumn(env) {
  const binding = env && env.DB;
  if (!binding) return;
  if (submissionWonColumnReady.has(binding)) return;
  const { results } = await env.DB.prepare("PRAGMA table_info(submissions)").all();
  const names = (results || []).map((r) => r.name);
  if (names.indexOf("won_at") === -1) {
    await env.DB.prepare("ALTER TABLE submissions ADD COLUMN won_at TEXT").run();
  }
  /* The customer's tracking link. Minted when an order is won and never
     changed after: a link already in a customer's inbox has to keep working,
     so re-marking a won order must not issue a new one. */
  if (names.indexOf("track_token") === -1) {
    await env.DB.prepare("ALTER TABLE submissions ADD COLUMN track_token TEXT").run();
  }
  submissionWonColumnReady.add(binding);
}

/* THE TRACKING TOKEN IS THE ONLY THING GUARDING THE PAGE, so it is not the
   8-hex design code: that is 32 bits, fine for a link someone chose to share
   and far too few for one that names a customer and their address. A bare UUID
   is 122 bits of randomness and cannot be walked.
   No collision retry, unlike randomDesignCode — at 122 bits, a collision is not
   a thing that happens, and a retry loop would be untested code pretending
   otherwise. */
function randomTrackToken() {
  return crypto.randomUUID().replace(/-/g, "");
}

/* Mints one if the order has none, and hands back whatever it has. Called from
   the two places an order becomes a real job — marked won, and planned — so a
   read never has to write to produce a link. */
async function ensureTrackToken(env, submissionId) {
  await ensureSubmissionWonColumn(env);
  const row = await env.DB.prepare("SELECT track_token FROM submissions WHERE id = ?")
    .bind(submissionId).first();
  if (!row) return null;
  if (row.track_token) return row.track_token;
  const token = randomTrackToken();
  await env.DB.prepare("UPDATE submissions SET track_token = COALESCE(track_token, ?) WHERE id = ?")
    .bind(token, submissionId).run();
  const after = await env.DB.prepare("SELECT track_token FROM submissions WHERE id = ?")
    .bind(submissionId).first();
  return (after && after.track_token) || token;
}

/* Where the customer's page lives. Configurable because the pages have moved
   host once already, and a link that is wrong is worse than one that is absent. */
const DEFAULT_TRACK_BASE = "https://www.potentianetwork.com/track.html";
function trackUrlFor(env, token) {
  if (!token) return "";
  const base = String((env && env.TRACK_BASE_URL) || DEFAULT_TRACK_BASE);
  return base + "?t=" + encodeURIComponent(token);
}



// ---- flexible quote adjustments ----
// Three kinds, stackable, stored as a list against one submission:
//   {kind:'comp',    item:'Skylight'}          — that line becomes free
//   {kind:'percent', value:-10}                — 10% off
//   {kind:'amount',  value:-250}               — 250 off
// value is signed throughout, matching the single adjustment this replaces:
// negative takes money off, positive adds it.
//
// ORDER IS NOT COSMETIC. comps, then percent, then amounts. Comping an item
// and then taking a percentage means the percentage is not applied to
// something already being given away — on a 20,000 quote with a 600 cupola
// comped and 10% off, comps-first is 17,460 and percent-first is 17,400. The
// first is the defensible one. Amounts land last so "250 off" is exactly 250.
//
// Several percentages add rather than compound: 10% and 5% is 15% off, not
// 14.5%. Compounding is not what anyone means when they say it out loud.
const ADJUSTMENT_KINDS = ["comp", "percent", "amount", "travel", "override", "upgrade"];

// Every individually-priced, customer-visible line on a quote, by the name it
// appears under — which is exactly the set that can be given away. Read from
// the submission's own stored redline, so it reflects what THAT customer was
// quoted rather than a generic catalogue.
/* A quote stores its redline when the order is placed, so every order taken
   before the electrical contents existed has the package NAME and nothing
   else — and the quote page would show "Core Electrical $2,300" with no list
   under it however new the Worker is. Filled back in from the name on the way
   out, so old quotes itemise like new ones.
   Never overwrites: if the redline already carries a list, that is the one the
   customer was quoted and it wins. */
function withElecIncludes(redline) {
  if (!redline || typeof redline !== "object") return redline;
  if (Array.isArray(redline.elecIncludes) && redline.elecIncludes.length) return redline;
  const filled = elecIncludesFor(redline.elecSellName);
  if (filled.length) redline.elecIncludes = filled;
  return redline;
}

/* Show a quote written before the paint/labour split under current pricing.
   repriceFinish decides whether there is anything to do and returns null if
   not, so this is safe to call on every submission regardless of vintage.

   Mutates the parsed details in place and returns whether it changed anything.
   Nothing is written back to D1: the stored row stays exactly as the customer
   was originally quoted, and this only changes what is rendered from it. That
   keeps the record intact and makes the whole thing reversible by shipping a
   bundle that stops calling it.

   quotedPrice moves by the same delta as the redline, or the admin list would
   go on showing the old total while the quote document showed the new one. */
function withCurrentFinish(details) {
  if (!details || typeof details !== "object") return false;
  const priced = repriceFinish(details.redline, details.config);
  if (!priced) return false;
  details.redline.paintSell     = priced.paintSell;
  details.redline.paintSellName = priced.paintSellName;
  details.redline.laborSell     = priced.laborSell;
  details.redline.laborSellName = priced.laborSellName;
  /* The top-up lands in the base shed, exactly as it does on a new quote, so
     the customer's total holds and only the allocation changes. */
  if (priced.recovered > 0) {
    details.redline.marginPrice = (Number(details.redline.marginPrice) || 0) + priced.recovered;
  }
  if (details.quotedPrice != null && isFinite(Number(details.quotedPrice))) {
    details.quotedPrice = Number(details.quotedPrice) + priced.delta;
  }
  return true;
}

function compItemsFromRedline(redline) {
  if (!redline || typeof redline !== "object") return [];
  const out = [];
  const seen = {};
  function push(name, amt) {
    const n = Number(amt);
    if (!name || !Number.isFinite(n) || n <= 0) return;
    const key = String(name);
    // Two shelves of the same size are one comp-able entry at the combined
    // price — offering the same name twice in a picker would be a trap.
    if (seen[key] != null) { out[seen[key]].amt = Math.round((out[seen[key]].amt + n) * 100) / 100; return; }
    seen[key] = out.length;
    out.push({ name: key, amt: Math.round(n * 100) / 100 });
  }
  (redline.addonLines || []).forEach((l) => push(l && l.name, l && l.amt));
  (redline.doorUpLines || []).forEach((l) => push(l && l.label, l && l.up));
  (redline.windowSellLines || []).forEach((l) => push(l && l.label, l && l.price));
  (redline.dormerSellLines || []).forEach((l) => push(l && l.label, l && l.price));
  (redline.shelfSellLines || []).forEach((l) => push(l && l.label, l && l.price));
  push(redline.porchSellName, redline.porchSell);
  push(redline.porchDeckSellName, redline.porchDeckSell);
  push(redline.sidingSellName, redline.sidingSell);
  /* Exterior Paint is a billed shed line (shedTotal / shedItem). It used to
     be left out because the quote document did not add it up; that is no
     longer true, and omitting it made "Include free" unable to target paint. */
  push(redline.paintSellName, redline.paintSell);
  push(redline.heightSellName, redline.heightSell);
  push(redline.elecSellName, redline.elecSell);
  push(redline.loftSellName, redline.loftSell);
  push(redline.intSellName, redline.intSell);
  push(redline.floorSellName, redline.floorSell);
  push(redline.foundName, redline.foundSell);
  push(redline.finishSellName, redline.finishSell);
  /* The pad carries its promo, so the CRM can say the promo still comes off
     a price typed for it, and the stored price takes it off (Nando, 9 Oct). */
  const padPromo = padPromoOf(redline, redline.foundName);
  if (padPromo && seen[String(redline.foundName)] != null) out[seen[String(redline.foundName)]].promo = padPromo;
  return out;
}

// The arithmetic, in one place. quote.html mirrors this for display; both are
// tested against the same cases so they cannot drift apart quietly.
function applyAdjustments(subtotal, adjustments, compItems) {
  const list = Array.isArray(adjustments) ? adjustments : [];
  const priceOf = {}, promoOf = {};
  (compItems || []).forEach((i) => { priceOf[i.name] = i.amt; if (i.promo > 0) promoOf[i.name] = i.promo; });
  /* Partner incentive adds: the item is not on the original quote, so it is
     added to the subtotal at its regular price and then comped (net zero). */
  let addTotal = 0;
  list.filter((a) => a && a.kind === "comp" && a.add).forEach((a) => {
    const amt = Math.round((Number(a.amount) || 0) * 100) / 100;
    if (a.item && amt > 0 && priceOf[a.item] == null) {
      priceOf[a.item] = amt;
      addTotal += amt;
    }
  });

  const comped = [];
  let compTotal = 0;
  list.filter((a) => a && a.kind === "comp").forEach((a) => {
    const amt = priceOf[a.item];
    if (amt != null) { compTotal += amt; comped.push({ name: a.item, amt: amt }); }
  });

  /* Overrides: one line set to a different price for this quote (a concrete
     pad or sprinkler job priced after seeing the site). Applied with the
     comps — they change what the line costs, not the total after it — so a
     percentage then lands on the corrected figure, as quoteLines does. A
     comp on the same line wins. */
  let overrideDelta = 0;
  const compedNames = {};
  comped.forEach((c) => { compedNames[c.name] = true; });
  list.filter((a) => a && a.kind === "override").forEach((a) => {
    const was = priceOf[a.item];
    const amt = Number(a.amount);
    if (was == null || compedNames[a.item] || !Number.isFinite(amt)) return;
    /* On a pad with the promo the typed figure is its regular price and the
       promo still comes off it (quotelines overridePays). */
    overrideDelta += was - overridePays(amt, promoOf[a.item] || 0);
  });

  /* The 6" pad upgrade is a sheet-price line added to the concrete pad: it
     counts only while that pad is on the quote, not comped and not re-priced
     by hand (quotelines padUpgradeOf, the same rule). */
  let upgradeTotal = 0;
  list.filter((a) => a && a.kind === "upgrade" && a.id === PAD6_ID).forEach((a) => {
    const amt = Math.round(Number(a.amount));
    if (!(amt > 0) || priceOf[a.item] == null || !/^Concrete Pad/i.test(String(a.item))) return;
    if (compedNames[a.item] || list.some((x) => x && x.kind === "override" && x.item === a.item)) return;
    upgradeTotal += amt;
  });

  let running = subtotal + addTotal + upgradeTotal - compTotal - overrideDelta;
  if (running < 0) running = 0;
  const afterComps = running;

  let percentTotal = 0;
  list.filter((a) => a && a.kind === "percent").forEach((a) => {
    const v = Number(a.value);
    if (Number.isFinite(v)) percentTotal += afterComps * (v / 100);
  });
  running += percentTotal;

  /* Travel & fuel: days x per-day, added after the percentage (a percentage
     is never taken off the surcharge) and before flat amounts. quoteLines
     puts the same figure inside the Shed phase. */
  let travelTotal = 0;
  list.forEach((a) => { travelTotal += travelAmount(a); });
  running += travelTotal;

  let amountTotal = 0;
  list.filter((a) => a && a.kind === "amount").forEach((a) => {
    const v = Number(a.value);
    if (Number.isFinite(v)) amountTotal += v;
  });
  running += amountTotal;
  if (running < 0) running = 0;

  return {
    comped: comped,
    compTotal: Math.round(compTotal * 100) / 100,
    overrideDelta: Math.round(overrideDelta * 100) / 100,
    upgradeTotal: upgradeTotal,
    percentTotal: Math.round(percentTotal * 100) / 100,
    travelTotal: Math.round(travelTotal * 100) / 100,
    amountTotal: Math.round(amountTotal * 100) / 100,
    adjusted: Math.round(running * 100) / 100
  };
}

function validateAdjustments(raw) {
  if (!Array.isArray(raw)) return { error: "adjustments must be a list" };
  if (raw.length > 20) return { error: "too many adjustments" };
  const out = [];
  for (const a of raw) {
    if (!a || typeof a !== "object") return { error: "bad adjustment entry" };
    const kind = String(a.kind || "").toLowerCase();
    if (ADJUSTMENT_KINDS.indexOf(kind) === -1) return { error: "unknown adjustment kind: " + kind };
    const note = String(a.note || "").trim().slice(0, 200) || null;
    if (kind === "comp") {
      const item = String(a.item || "").trim().slice(0, 200);
      if (!item) return { error: "comp needs an item" };
      const entry = { kind: kind, item: item, note: note };
      if (a.source) entry.source = String(a.source).trim().slice(0, 40);
      if (a.add) {
        const amount = Number(a.amount);
        if (!Number.isFinite(amount) || amount <= 0 || amount > 1000000) return { error: "an added free item needs its regular price" };
        entry.add = true;
        entry.amount = Math.round(amount * 100) / 100;
      }
      out.push(entry);
    } else if (kind === "override") {
      /* A new price for one line. Zero is allowed (though "Include free" says
         it better); negative is not. One per line. */
      const item = String(a.item || "").trim().slice(0, 200);
      const amount = Number(a.amount);
      if (!item) return { error: "a price change needs an item" };
      if (!Number.isFinite(amount) || amount < 0 || amount > 1000000) return { error: "a price change needs a new amount of $0 or more" };
      if (out.some((x) => x.kind === "override" && x.item === item)) return { error: "that line already has a price change" };
      const entry = { kind: kind, item: item, amount: Math.round(amount * 100) / 100, note: note };
      /* Optional name shown on the customer quote and PDF. The priced key
         stays `item`, so a rename cannot orphan the override. */
      const label = String(a.label || "").trim().slice(0, 200);
      if (label && label !== item) entry.label = label;
      if (a.source) entry.source = String(a.source).trim().slice(0, 40);
      out.push(entry);
    } else if (kind === "upgrade") {
      /* Only the 6" pad upgrade exists. The figures here are placeholders: the
         server writes the real ones from the quote itself (padUpgradeEntry), so
         a client can only switch it on or off, never set its price. */
      if (String(a.id || PAD6_ID) !== PAD6_ID) return { error: "unknown upgrade" };
      if (out.some((x) => x.kind === "upgrade")) return { error: "only one pad upgrade per quote" };
      out.push({ kind: kind, id: PAD6_ID, item: String(a.item || "").trim().slice(0, 200), note: null });
    } else if (kind === "travel") {
      /* Days can be a half day; the amount is per day, in dollars. Both have
         to be real, positive numbers — a surcharge of $0 is not a line. One
         per quote: two would be the same trips billed twice. */
      const days = Number(a.days), rate = Number(a.rate);
      if (!Number.isFinite(days) || days <= 0 || days > 60) return { error: "travel needs a number of days between 0 and 60" };
      if (!Number.isFinite(rate) || rate <= 0 || rate > 10000) return { error: "travel needs a per-day amount" };
      if (out.some((x) => x.kind === "travel")) return { error: "only one travel surcharge per quote" };
      const travel = { kind: kind, days: Math.round(days * 2) / 2, rate: Math.round(rate * 100) / 100, note: note };
      if (a.source) travel.source = String(a.source).trim().slice(0, 40);
      out.push(travel);
    } else {
      const v = Number(a.value);
      if (!Number.isFinite(v) || v === 0) return { error: kind + " needs a non-zero value" };
      // A percentage past 100 either zeroes the quote or doubles it by
      // accident; both are far likelier to be a typo than an intention.
      if (kind === "percent" && (v > 100 || v < -100)) return { error: "percent must be between -100 and 100" };
      const rest = { kind: kind, value: Math.round(v * 100) / 100, note: note };
      if (a.source) rest.source = String(a.source).trim().slice(0, 40);
      if (kind === "amount" && a.taxable === false) rest.taxable = false;
      if (kind === "amount" && a.line_item_id != null && Number.isFinite(Number(a.line_item_id))) {
        rest.line_item_id = Number(a.line_item_id);
      }
      /* SP-68D: a charge pinned to one phase keeps its phase when saved. */
      if (kind === "amount" && a.phase != null && Number.isInteger(Number(a.phase)) && Number(a.phase) > 0) {
        rest.phase = Number(a.phase);
      }
      if (kind === "percent" && a.local_job) rest.local_job = true;
      if (kind === "percent" && a.reason) rest.reason = String(a.reason).trim().slice(0, 200);
      out.push(rest);
    }
  }
  return { list: out };
}

// ---- per-quote price adjustment ----
// A discount or surcharge agreed with ONE customer, stored against their
// submission so it changes that quote and nothing else. Deliberately kept as
// its own field rather than edited into quotedPrice: the original quote stays
// readable, so "we quoted 23,839 and took 1,000 off" survives as a fact instead
// of becoming an unexplained 22,839.
//
// Signed, so the same field covers a discount (negative) and a surcharge
// (positive) — a delivery a long way out, an awkward site.
//
// ALTER TABLE at runtime, since submissions is live.
const submissionAdjustColumnsReady = new WeakSet();
/* CONCRETE SCOPE OF WORK — free text per order, optional (12 Oct 2026).
   Additive: one nullable TEXT column, added the first time it is needed,
   same as the columns above. Older builds ignore it. */
const concreteScopeReady = new WeakSet();
async function ensureConcreteScopeColumn(env) {
  const binding = env && env.DB;
  if (!binding || concreteScopeReady.has(binding)) return;
  const { results } = await env.DB.prepare("PRAGMA table_info(submissions)").all();
  if (!(results || []).some((r) => r.name === "concrete_scope")) {
    await env.DB.prepare("ALTER TABLE submissions ADD COLUMN concrete_scope TEXT").run();
  }
  concreteScopeReady.add(binding);
}
// Read side never ALTERs: a database that has not had the column added just
// has no scope to show.
async function hasConcreteScopeColumn(env) {
  if (env && env.DB && concreteScopeReady.has(env.DB)) return true;
  const { results } = await env.DB.prepare("PRAGMA table_info(submissions)").all();
  const ok = (results || []).some((r) => r.name === "concrete_scope");
  if (ok) concreteScopeReady.add(env.DB);
  return ok;
}
export const CONCRETE_SCOPE_MAX = 4000;
async function handleConcreteScope(request, env, origin, id) {
  let body = {};
  try { body = await request.json(); } catch (e) { return json({ error: "Invalid JSON" }, 400, origin); }
  if (body.text != null && typeof body.text !== "string") return json({ error: "text must be a string" }, 400, origin);
  const raw = String(body.text || "").replace(/\r\n?/g, "\n");
  if (raw.length > CONCRETE_SCOPE_MAX) return json({ error: "Scope of work is limited to " + CONCRETE_SCOPE_MAX + " characters" }, 400, origin);
  // useDefault: back to the standard text (null). Blank text: this order shows none ('').
  const text = body.useDefault ? null : (raw.trim() ? raw.replace(/[ \t]+$/gm, "").trim() : "");
  await ensureConcreteScopeColumn(env);
  const row = await env.DB.prepare("SELECT id FROM submissions WHERE id = ?").bind(id).first();
  if (!row) return json({ error: "Order not found" }, 404, origin);
  await env.DB.prepare("UPDATE submissions SET concrete_scope = ? WHERE id = ?").bind(text, id).run();
  try { await applySavedPricing(env); } catch (e) {}
  return json({ ok: true, id, concrete_scope: text, concrete_scope_effective: concreteScopeFor(text) }, 200, origin);
}

async function ensureSubmissionAdjustColumns(env) {
  const binding = env.DB;
  if (!binding) return;
  if (submissionAdjustColumnsReady.has(binding)) return;
  const { results } = await env.DB.prepare("PRAGMA table_info(submissions)").all();
  const have = (results || []).map((r) => r.name);
  if (have.indexOf("price_adjustment") === -1) {
    await env.DB.prepare("ALTER TABLE submissions ADD COLUMN price_adjustment REAL").run();
  }
  if (have.indexOf("adjustment_note") === -1) {
    await env.DB.prepare("ALTER TABLE submissions ADD COLUMN adjustment_note TEXT").run();
  }
  // The stackable list, and the price it works out to. effective_price is
  // stored rather than recomputed on every read so the analytics never has to
  // re-derive it from a redline — one place does the arithmetic, at save time.
  if (have.indexOf("adjustments") === -1) {
    await env.DB.prepare("ALTER TABLE submissions ADD COLUMN adjustments TEXT").run();
  }
  if (have.indexOf("effective_price") === -1) {
    await env.DB.prepare("ALTER TABLE submissions ADD COLUMN effective_price REAL").run();
  }
  /* When the list was last saved, so "copy adjustments from the last quote"
     can find the most recent one (additive column, null on older rows). */
  if (have.indexOf("adjustments_updated_at") === -1) {
    await env.DB.prepare("ALTER TABLE submissions ADD COLUMN adjustments_updated_at TEXT").run();
  }
  submissionAdjustColumnsReady.add(binding);
}


/* The cash-discount uplift a bill divides by. Normally the redline's own
   (3%). On a quote with discounts at their sheet value it is the EFFECTIVE
   uplift quoteLines reports (card total / cash total - 1), so the cash price
   of the whole job is the sheet prices less the discounts, to the cent. */
function upliftOfQuote(redline, adjustments, bd) {
  if (!redline || !redline.discountsAtSheet) return cardUpliftOf(redline);
  const b = bd || quoteLines(redline, adjustments || []);
  return (b && b.cashDiscount && b.cashDiscount.uplift) || 0;
}
/* Live Admin Pricing cash-discount rate, read from this env's pricing_config
   without relying on leftover global SELL from another request. 0 when the
   toggle is off, the row is missing, or the table is not there yet. */
async function liveCashUplift(env) {
  try {
    const row = await env.DB.prepare("SELECT data FROM pricing_config WHERE id = 1").first();
    if (!row || !row.data) return 0;
    let saved;
    try { saved = JSON.parse(row.data); } catch (e) { return 0; }
    const c = (saved && saved.SELL && saved.SELL.cashDiscount) || {};
    const pct = Math.min(10, Math.max(0, Number(c.percent) || 0));
    const on = (c.enabled === true || Number(c.enabled) === 1) && pct > 0;
    return on ? pct / 100 : 0;
  } catch (e) { return 0; }
}
/* Uplift used on invoices and cash/check/ACH payments. A stamped quote keeps
   its own rate even if the switch is later turned off. When the switch is ON,
   unstamped quotes also get the live rate so every new invoice can offer the
   option. Quote documents are not rewritten. */
function invoiceCashUplift(redline, adjustments, bd, liveUplift) {
  return upliftOfQuote(redline, adjustments, bd) || liveUplift || 0;
}
/* A customer already quoted with the promo marked up (#71, Lee O'Shields,
   who was sent -$515) keeps that on any redone estimate: true when any of
   their stored quotes was priced at card prices, has the pad promo and
   predates the sheet-value rule. */
async function promoGrandfathered(env, customerId) {
  if (!customerId) return false;
  const { results } = await env.DB.prepare("SELECT details FROM submissions WHERE customer_id = ?").bind(customerId).all();
  return (results || []).some((r) => {
    try {
      const rl = (JSON.parse(r.details) || {}).redline || {};
      return cardUpliftOf(rl) > 0 && Number(rl.foundPromo) > 0 && !rl.discountsAtSheet;
    } catch (e) { return false; }
  });
}

// Reads whichever form a row is in. Rows predating the list carry a single
// signed price_adjustment; they are presented as a one-entry list so nothing
// downstream needs to know which era a row is from.
function adjustmentsOf(row) {
  if (row && row.adjustments) {
    try {
      const parsed = JSON.parse(row.adjustments);
      if (Array.isArray(parsed)) return parsed;
    } catch (e) {}
  }
  if (row && row.price_adjustment != null && Number(row.price_adjustment) !== 0) {
    return [{ kind: "amount", value: Number(row.price_adjustment), note: row.adjustment_note || null }];
  }
  return [];
}

/* GET /admin/adjustments/last?exclude=<id>
   The most recently saved quote that HAS adjustments, by anyone, other than
   the one being edited. "Last edited by anyone" would usually be the quote
   just created, with nothing on it, so the button would copy nothing. Rows
   saved before adjustments_updated_at existed fall back to newest id. */
async function handleLastAdjustments(request, env, origin, url) {
  await ensureSubmissionAdjustColumns(env);
  const exclude = Number(url.searchParams.get("exclude")) || 0;
  const { results } = await env.DB.prepare(
    "SELECT s.id, s.customer_id, s.name, s.adjustments, s.price_adjustment, s.adjustment_note, s.adjustments_updated_at" +
    " FROM submissions s WHERE s.id != ? AND ((s.adjustments IS NOT NULL AND s.adjustments != '[]') OR (s.price_adjustment IS NOT NULL AND s.price_adjustment != 0))" +
    " ORDER BY (s.adjustments_updated_at IS NULL), s.adjustments_updated_at DESC, s.id DESC LIMIT 5"
  ).bind(exclude).all();
  for (const row of results || []) {
    const list = adjustmentsOf(row);
    if (list.length) {
      return json({ source: { id: row.id, customer_id: row.customer_id, name: row.name, saved_at: row.adjustments_updated_at || null }, adjustments: list }, 200, origin);
    }
  }
  return json({ source: null, adjustments: [] }, 200, origin);
}

/* Which saved adjustments name a line this quote no longer has. They stay
   stored (and do nothing to the price, see applyAdjustments) so staff can
   see them and decide; the CRM flags them. */
function staleAdjustments(list, compItems) {
  const names = {};
  (compItems || []).forEach((i) => { names[i.name] = true; });
  return (list || []).filter((a) => (a.kind === "comp" || a.kind === "override" || a.kind === "upgrade") && !names[a.item]);
}

/* An order with money against it is not re-priced from the designer
   (Nando, 12 Oct 2026): a deposit was taken on a price, and changing the
   design under it would leave the deposit, the invoices and the quote out
   of step. Counted as money: a CRM payment on this order, a payment on the
   customer not tied to any order (it cannot be ruled out as this one's), or a
   paid invoice for this order. Tables that do not exist yet mean no money. */
const DEPOSIT_LOCK_MSG = "This order has a deposit, so it can't be updated from the designer. Save as new quote instead.";
async function orderHasDeposit(env, sub) {
  try {
    const p = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM payments WHERE amount > 0 AND (submission_id = ? OR (customer_id = ? AND submission_id IS NULL))"
    ).bind(sub.id, sub.customer_id).first();
    if (p && Number(p.n) > 0) return true;
  } catch (e) {
    try {
      const p2 = await env.DB.prepare("SELECT COUNT(*) AS n FROM payments WHERE amount > 0 AND customer_id = ?").bind(sub.customer_id).first();
      if (p2 && Number(p2.n) > 0) return true;
    } catch (e2) {}
  }
  try {
    const i = await env.DB.prepare(
      "SELECT COUNT(*) AS n FROM invoices WHERE submission_id = ? AND (status = 'paid' OR paid_at IS NOT NULL)"
    ).bind(sub.id).first();
    if (i && Number(i.n) > 0) return true;
  } catch (e) {}
  return false;
}
/* GET /admin/submissions/:id/design-status — staff only. Lets the designer
   disable "Update this quote" before anyone presses it. */
async function handleDesignStatus(request, env, origin, id) {
  const row = await env.DB.prepare("SELECT id, customer_id FROM submissions WHERE id = ?").bind(id).first();
  if (!row) return json({ error: "Not found" }, 404, origin);
  const locked = await orderHasDeposit(env, row);
  return json({ id: id, locked: locked, reason: locked ? DEPOSIT_LOCK_MSG : null }, 200, origin);
}

/* POST /admin/submissions/:id/design — staff only.
   "Update this quote" from the designer: the revised design is saved back
   onto the SAME order instead of arriving as a new lead. Re-priced here from
   the config (the browser's price is never trusted). Contact, address, geo,
   status, notes, payments and adjustments are kept. Adjustments that point at
   a line the new design no longer has are kept but reported as stale. The
   previous design is pushed onto details.history and a CRM note is written,
   so every change is on the record. */
/* Floor Weather Guard / Radiant Roof Barrier were retired from the designer and
   the price sheet, but old saved quotes still carry those lines, so they stay
   removable here. */
/* Quote line name -> what to switch off in config.addons (or config.sprinklers)
   to drop that add-on. Names are the ones pricing.js gives addonLines. Vents
   are placed openings, not a toggle, so they are removed in the designer. */
const ADDON_LINE_KEYS = [
  [/^Shutters$/i, "shutters"], [/^Flowerboxes\b/i, "flowerboxes"], [/^Cupola\b/i, "cupola"],
  [/^Roof Ridge Vent\b/i, "ridgeVent"], [/^Skylight$/i, "skylight"], [/^Stairs$/i, "stairs"], [/^Ramp$/i, "ramp"],
  [/^Stationary Ladder$/i, "statLadder"], [/^Attic Pull-Down Ladder$/i, "atticLadder"],
  [/^Shed Removal$/i, "shedRemoval"], [/^Concrete Removal$/i, "concreteRemoval"],
  [/^Sprinkler Relocation\b/i, "sprinklers"], [/^Floor Weather Guard$/i, "weatherGuard"],
  [/^Radiant Roof Barrier$/i, "radiantBarrier"], [/^House Wrap$/i, "houseWrap"], [/^Hurricane Ties$/i, "hurricaneTies"],
  [/^Insulation$/i, "insulation"], [/^Spray Foam Insulation$/i, "sprayFoam"], [/^Grids\b/i, "grids"]
];
function addonKeyForLine(name) {
  const n = String(name || "").trim();
  const hit = ADDON_LINE_KEYS.find(([re]) => re.test(n));
  return hit ? hit[1] : null;
}
function configWithoutAddon(config, key) {
  const c = JSON.parse(JSON.stringify(config || {}));
  if (key === "sprinklers") { c.sprinklers = []; return c; }
  c.addons = Object.assign({}, c.addons || {});
  c.addons[key] = key === "cupola" ? "none" : false;
  return c;
}

/* POST /admin/submissions/:id/colors — { colors: {...}, renders?: [...] }
   Colour-only edit (worker/colors.js): never re-prices, never touches the
   adjustments or effective_price, and is allowed on orders with a deposit. */
async function handleUpdateColors(request, env, origin, id) {
  const row = await env.DB.prepare("SELECT id, customer_id, details FROM submissions WHERE id = ?").bind(id).first();
  if (!row) return json({ error: "Not found" }, 404, origin);
  const body = await request.json().catch(() => ({}));
  let details = {};
  try { details = JSON.parse(row.details) || {}; } catch (e) {}
  const res = applyColorEdit(details.config, body.colors);
  if (res.error) return json({ error: res.error }, 400, origin);
  const renders = body.renders ? await uploadRenders(env, body.renders) : null;
  if (!res.changed.length && !renders) return json({ ok: true, id, changed: [] }, 200, origin);
  const at = new Date().toISOString();
  const text = detailsWithColors(details, res.config, renders, at);
  await env.DB.prepare("UPDATE submissions SET details = ? WHERE id = ?").bind(text, id).run();
  try {
    await env.DB.prepare("INSERT INTO notes (customer_id, text, created_at) VALUES (?,?,?)")
      .bind(row.customer_id, "Colours changed on quote #" + id + " (staff): " + (res.changed.join(", ") || "renders") + ". Price unchanged.", at).run();
  } catch (e) {}
  return json({ ok: true, id, changed: res.changed, renders: !!renders, quotedPrice: details.quotedPrice }, 200, origin);
}

async function handleUpdateDesign(request, env, origin, id) {
  await ensureSubmissionAdjustColumns(env);
  const row = await env.DB.prepare(
    "SELECT id, customer_id, name, email, phone, details, status, adjustments, price_adjustment, adjustment_note FROM submissions WHERE id = ?"
  ).bind(id).first();
  if (!row) return json({ error: "Not found" }, 404, origin);
  if (await orderHasDeposit(env, row)) return json({ error: DEPOSIT_LOCK_MSG, locked: true }, 409, origin);
  const body = await request.json().catch(() => ({}));
  let details = {};
  try { details = JSON.parse(row.details) || {}; } catch (e) {}
  /* { removeAddon: "<quote line name>" } from the CRM / quote: the same update,
     on the saved design with that one add-on switched off. */
  let removed = null;
  if (body.removeAddon != null) {
    const key = addonKeyForLine(body.removeAddon);
    const lines = (details.redline && Array.isArray(details.redline.addonLines)) ? details.redline.addonLines : [];
    if (!key || !details.config) return json({ error: "That line can't be removed here; open the 3D design to change it." }, 400, origin);
    if (!lines.some((l) => addonKeyForLine(l && l.name) === key)) return json({ error: "That add-on is not on this quote." }, 400, origin);
    removed = String(body.removeAddon);
    body.config = configWithoutAddon(details.config, key);
    body.permalink = null;
  }
  if (!body.config || typeof body.config !== "object") return json({ error: "config required" }, 400, origin);

  let marginTarget = details.marginTarget != null ? details.marginTarget : null;
  if (body.overrides && body.overrides.marginTarget != null) marginTarget = clampMarginTarget(body.overrides.marginTarget);
  let result;
  /* A redone estimate keeps the promo treatment the customer was quoted. */
  const legacyPromo = await promoGrandfathered(env, row.customer_id);
  const qOpts = Object.assign({}, marginTarget != null ? { marginTarget } : {}, legacyPromo ? { legacyPromo: true } : {},
    /* Supplier-order labels only for a quote that already carries them: an
       older quote keeps the labels its adjustments are keyed to. */
    (details.redline && details.redline.supplierLabels) ? { supplierLabels: true } : {});
  try {
    ({ result } = await computeQuoteResult(body.config, Object.keys(qOpts).length ? qOpts : undefined, env));
  } catch (e) {
    return json({ error: "Could not price that design" }, 400, origin);
  }

  const prev = { at: new Date().toISOString(), config: details.config || null, permalink: details.permalink || null,
                 quotedPrice: details.quotedPrice != null ? details.quotedPrice : null };
  const history = Array.isArray(details.history) ? details.history.slice(-9) : [];
  history.push(prev);
  const renders = body.renders ? await uploadRenders(env, body.renders) : null;
  const minted = await ensureShortPermalink(
    env, body.config, removed ? null : (body.permalink || details.permalink || null),
    { name: row.name, email: row.email, phone: row.phone }
  );
  const next = Object.assign({}, details, {
    config: body.config,
    permalink: minted,
    quotedPrice: result.customer,
    marginTarget: marginTarget,
    redline: result.redline,
    renders: renders || details.renders || null,
    designUpdatedAt: prev.at,
    history: history
  });
  let text = JSON.stringify(next);
  /* details is capped at 20000 like a submit; old history goes first. */
  while (text.length > 20000 && next.history.length) { next.history.shift(); text = JSON.stringify(next); }
  if (text.length > 20000) { next.renders = details.renders || null; text = JSON.stringify(next); }

  let list = adjustmentsOf(row);
  /* A quote with the 6" pad upgrade keeps it through a design change: the sq ft
     are re-worked from the new size, or the line is dropped if the new design
     has no concrete pad. Any other quote is untouched. */
  let upgradeNote = "";
  let listChanged = false;
  /* The design came back from the designer with the 6" pad ticked: put the
     upgrade on (never taken off from here; that is the CRM's Remove). */
  try {
    const nd = JSON.parse(text);
    if (nd && nd.config && (nd.config.pad6 === true || nd.config.pad6 === "true") && !list.some((a) => a && a.kind === "upgrade" && a.id === PAD6_ID)) {
      const on = withPadUpgrade(nd, list, true);
      if (on.list) { list = on.list; listChanged = true; upgradeNote = " 6\" pad upgrade added (picked in the designer)."; }
    }
  } catch (e) {}
  if (!listChanged && list.some((a) => a && a.kind === "upgrade" && a.id === PAD6_ID)) {
    let newDetails = null;
    try { newDetails = JSON.parse(text); } catch (e) {}
    const fresh = refreshPadUpgrade(newDetails, list);
    if (fresh.changed) {
      list = fresh.list;
      listChanged = true;
      upgradeNote = fresh.dropped ? " The 6\" pad upgrade was removed (the new design has no concrete pad)." : " The 6\" pad upgrade was re-priced for the new size.";
    }
  }
  const compItems = compItemsFromRedline(result.redline);
  const stale = staleAdjustments(list, compItems);
  const effective = list.length ? applyAdjustments(result.customer, list, compItems).adjusted : null;
  const updSql = "UPDATE submissions SET details = ?, effective_price = ?" + (listChanged ? ", adjustments = ?" : "") + " WHERE id = ?";
  const updArgs = listChanged ? [text, effective, list.length ? JSON.stringify(list) : null, id] : [text, effective, id];
  await env.DB.prepare(updSql).bind(...updArgs).run();

  const money = (n) => (n == null ? "?" : "$" + Math.round(Number(n)).toLocaleString("en-US"));
  const note = (removed ? "Add-on removed from the quote (staff): " + removed + "; quote " : "Design updated from the designer (staff): quote ") + money(prev.quotedPrice) + " \u2192 " + money(result.customer) +
    (stale.length ? ". Adjustments no longer matching a line: " + stale.map((a) => a.item).join(", ") : "") + upgradeNote;
  try {
    await env.DB.prepare("INSERT INTO notes (customer_id, text, created_at) VALUES (?,?,?)")
      .bind(row.customer_id, note, prev.at).run();
  } catch (e) {}
  return json({ ok: true, id: id, quotedPrice: result.customer, previousPrice: prev.quotedPrice,
                effective_price: effective, stale: stale, compItems: compItems, removed: removed }, 200, origin);
}

// ---- SP-44 UPSELL: POST /admin/submissions/:id/addon ----
/* Body { config, permalink?, renders?, dry_run?, created_by? }.
   Prices the original design and the add-on design with TODAY's rules and
   saves only the difference as a NEW quote linked to the original (see
   worker/upsell.js). dry_run returns the same numbers without saving, for
   the designer's running "add-ons so far" total. The original row is only
   read, never written. */
/* Only a column that is THERE (migration 0005). Re-checked until it is,
   so running the migration takes effect without a redeploy. */
const submissionParentColumnReady = new WeakSet();
async function hasParentColumn(env) {
  if (submissionParentColumnReady.has(env.DB)) return true;
  try {
    const { results } = await env.DB.prepare("PRAGMA table_info(submissions)").all();
    if ((results || []).some((r) => r.name === "parent_submission_id")) { submissionParentColumnReady.add(env.DB); return true; }
  } catch (e) {}
  return false;
}
async function orderHasMoney(env, id) {
  for (const sql of ["SELECT id FROM payments WHERE submission_id = ? AND amount > 0 LIMIT 1", "SELECT id FROM invoices WHERE submission_id = ? LIMIT 1"]) {
    try { if (await env.DB.prepare(sql).bind(id).first()) return true; } catch (e) {}
  }
  return false;
}
function upsellActor(actor, body) {
  if (actor && actor.role) return { role: actor.role, id: actor.uid != null ? actor.uid : null, name: String(actor.name || actor.role).slice(0, 80), team: actor.team || null };
  /* The owner's admin login carries no name; the CRM sends the editor name it
     already keeps for note edits. */
  const n = body && typeof body.created_by === "string" ? body.created_by.trim().slice(0, 80) : "";
  return { role: "admin", id: null, name: n || "Admin", team: null };
}
async function handleAddonQuote(request, env, origin, id, actor) {
  const row = await env.DB.prepare("SELECT * FROM submissions WHERE id = ?").bind(id).first();
  if (!row) return json({ error: "Not found" }, 404, origin);
  /* A partner may only upsell a customer shared with their own team. */
  if (actor && actor.role === "partner") {
    const c = await env.DB.prepare("SELECT shared_team FROM customers WHERE id = ?").bind(row.customer_id).first();
    if (!c || !actor.team || c.shared_team !== actor.team) return json({ error: "Not found" }, 404, origin);
  }
  const details = parseUpsellDetails(row.details);
  if (!upsellEligible(row, await orderHasMoney(env, id))) {
    return json({ error: details.addon ? "This is already an add-on quote. Open the original order to upsell." : "Upsell is for sold orders (won, paid or invoiced).", code: "not_eligible" }, 409, origin);
  }
  if (!details.config) return json({ error: "This order has no saved design to build on." }, 400, origin);
  const body = await request.json().catch(() => ({}));
  if (!body.config || typeof body.config !== "object") return json({ error: "config required" }, 400, origin);

  const violations = addonConfigViolations(details.config, body.config);
  if (violations.length) return json({ error: "The original design is locked in add-on mode: " + violations.join(", ") + ".", code: "locked_change", violations }, 400, origin);

  const legacyPromo = await promoGrandfathered(env, row.customer_id);
  const qOpts = Object.assign({}, details.marginTarget != null ? { marginTarget: details.marginTarget } : {}, legacyPromo ? { legacyPromo: true } : {},
    (details.redline && details.redline.supplierLabels) ? { supplierLabels: true } : {});
  let before, after;
  try {
    ({ result: before } = await computeQuoteResult(details.config, Object.keys(qOpts).length ? qOpts : undefined, env));
    ({ result: after } = await computeQuoteResult(body.config, Object.keys(qOpts).length ? qOpts : undefined, env));
  } catch (e) {
    return json({ error: "Could not price that design" }, 400, origin);
  }
  const delta = deltaRedline(before.redline, after.redline);
  /* SP-67: the add-on quote's phase bullets name the floor colour, which
     lives in the saved design rather than in the redline. Stamped here, once,
     when the add-on is created; absent on older add-ons, which just skip it. */
  if (delta.redline && Number(delta.redline.floorSell) > 0 && body.config.floorColor) {
    delta.redline.addonSpec = { floorColor: String(body.config.floorColor).slice(0, 24) };
  }
  if (delta.negatives.length) {
    return json({ error: "An add-on can't lower an existing item (" + delta.negatives.map((l) => l.name).join(", ") + "). Change the original order instead.", code: "negative_line", negatives: delta.negatives }, 400, origin);
  }
  const total = Math.round((Number(after.customer) - Number(before.customer)) * 100) / 100;
  const lines = delta.lines;
  if (!lines.length || !(total > 0)) return json({ error: "Nothing has been added yet.", code: "nothing_added", total: 0, lines: [] }, 400, origin);
  const who = upsellActor(actor, body);
  const commission = { rate: UPSELL_COMMISSION_RATE, base: total, amount: commissionFor(total), earner: who,
    rule: "5% of the add-on's pre-tax total; pending until the add-on quote is won" };
  const summary = { parentId: id, total, lines, uplift: after.redline && after.redline.cardUplift || 0,
    originalAtTodaysPrices: Math.round(Number(before.customer) * 100) / 100,
    originalQuotedPrice: details.quotedPrice != null ? details.quotedPrice : null };
  if (body.dry_run) return json({ ok: true, dry_run: true, addon: summary, commission }, 200, origin);

  const at = new Date().toISOString();
  const renders = body.renders ? await uploadRenders(env, body.renders) : null;
  const next = {
    upsellAddon: true,
    config: body.config, permalink: body.permalink || null,
    address: details.address, city: details.city, state: details.state, zip: details.zip,
    quotedPrice: total, marginTarget: details.marginTarget != null ? details.marginTarget : null,
    redline: delta.redline, renders: renders || null,
    addon: Object.assign({}, summary, { createdAt: at, createdBy: who, commission })
  };
  const text = JSON.stringify(next);
  if (text.length > 20000) return json({ error: "Design too large to save" }, 400, origin);
  const withParent = await hasParentColumn(env);
  const ins = await env.DB.prepare(withParent
    ? "INSERT INTO submissions (customer_id, name, email, phone, details, status, created_at, parent_submission_id) VALUES (?,?,?,?,?,?,?,?)"
    : "INSERT INTO submissions (customer_id, name, email, phone, details, status, created_at) VALUES (?,?,?,?,?,?,?)")
    .bind(...[row.customer_id, row.name, row.email, row.phone, text, "new", at].concat(withParent ? [id] : [])).run();
  const newId = ins && ins.meta ? ins.meta.last_row_id : null;
  const money = (n) => "$" + Math.round(Number(n)).toLocaleString("en-US");
  try {
    await env.DB.prepare("INSERT INTO notes (customer_id, text, created_at) VALUES (?,?,?)")
      .bind(row.customer_id, "Add-on quote #" + newId + " created for order #" + id + " by " + who.name + ": " + lines.map((l) => l.name).join(", ") + " \u2014 " + money(total) + " before tax. Upsell commission 5% (" + money(commission.amount) + ") pending until won.", at).run();
  } catch (e) {}
  return json({ ok: true, id: newId, parentId: id, addon: summary, commission }, 200, origin);
}

// GET /admin/upsells — every add-on quote with its commission and live status.
async function handleListUpsells(request, env, origin) {
  const where = " FROM submissions WHERE details LIKE '%\"upsellAddon\":true%' ORDER BY created_at DESC LIMIT 500";
  let results = [];
  try { ({ results } = await env.DB.prepare("SELECT id, customer_id, name, status, created_at, details, won_at" + where).all()); }
  catch (e) { ({ results } = await env.DB.prepare("SELECT id, customer_id, name, status, created_at, details" + where).all()); }
  const rows = (results || []).map((r) => {
    const d = parseUpsellDetails(r.details);
    return { id: r.id, customer_id: r.customer_id, name: r.name, status: r.status, created_at: r.created_at,
             parentId: d.addon && d.addon.parentId, total: d.addon && d.addon.total, commission: commissionView(r) };
  });
  const by = {};
  rows.forEach((r) => { const c = r.commission; if (!c) return; const k = (c.earner && c.earner.name) || "?";
    by[k] = by[k] || { name: k, pending: 0, earned: 0, void: 0 }; by[k][c.status] += c.amount; });
  return json({ upsells: rows, byEarner: Object.values(by) }, 200, origin);
}

/* 6" CONCRETE PAD UPGRADE: switch it on or off for one quote. The figures are
   worked out here from the quote's own pad size (padupgrade.js), never taken
   from the caller. Used by the admin route below and by the partner portal.
   `by` is who did it, for the note on the customer. Returns
   { ok, adjustments, effective_price, pad_upgrade } or { error, status }. */
async function setPadUpgrade(env, id, on, by) {
  await ensureSubmissionAdjustColumns(env);
  const row = await env.DB.prepare(
    "SELECT id, customer_id, details, adjustments, price_adjustment, adjustment_note FROM submissions WHERE id = ?"
  ).bind(id).first();
  if (!row) return { error: "Not found", status: 404 };
  const list = adjustmentsOf(row);
  const res = withPadUpgrade(row.details, list, !!on);
  if (res.error) return { error: res.error, status: 409 };
  let quoted = null, redline = null;
  try {
    const d = JSON.parse(row.details);
    if (d) { if (d.quotedPrice != null) quoted = Number(d.quotedPrice); redline = d.redline || null; }
  } catch (e) {}
  const compItems = compItemsFromRedline(withIncentiveAdds(redline, res.list));
  let effective = null;
  if (res.list.length && quoted != null && Number.isFinite(quoted)) {
    effective = applyAdjustments(quoted, res.list, compItems).adjusted;
  }
  await env.DB.prepare(
    "UPDATE submissions SET adjustments = ?, effective_price = ?, price_adjustment = NULL, adjustment_note = NULL, adjustments_updated_at = ? WHERE id = ?"
  ).bind(res.list.length ? JSON.stringify(res.list) : null, effective, new Date().toISOString(), id).run();
  const st = padUpgradeStatus(row.details, res.list);
  try {
    await env.DB.prepare("INSERT INTO notes (customer_id, text, created_at) VALUES (?,?,?)")
      .bind(row.customer_id, "6\" concrete pad upgrade " + (on ? "added" : "removed") + " on quote #" + id + (by ? " (" + by + ")" : "") +
        (on ? ": " + (st.sqft || "?") + " sq ft x $4.50 = $" + st.amount.toLocaleString("en-US") + " before tax." : "."), new Date().toISOString()).run();
  } catch (e) {}
  return { ok: true, adjustments: res.list, effective_price: effective, pad_upgrade: st };
}

// POST /admin/submissions/:id/pad-upgrade — { on: true|false }
async function handleSetPadUpgrade(request, env, origin, id) {
  const body = await request.json().catch(() => ({}));
  const r = await setPadUpgrade(env, id, body.on === true || body.on === "true" || body.on === 1, "staff");
  if (r.error) return json({ error: r.error }, r.status || 400, origin);
  return json(r, 200, origin);
}

// ---- SP-51 pending line items ----
async function loadSubmissionForLineItem(env, id) {
  await ensureSubmissionAdjustColumns(env);
  return env.DB.prepare(
    "SELECT id, customer_id, details, adjustments, price_adjustment, adjustment_note, status FROM submissions WHERE id = ?"
  ).bind(id).first();
}

async function handleCreateLineItem(request, env, origin, id, who) {
  await ensureJobLineItemTables(env);
  const sub = await loadSubmissionForLineItem(env, id);
  if (!sub) return json({ error: "Not found" }, 404, origin);
  const body = await request.json().catch(() => ({}));
  const fields = parseLineItemFields(body);
  if (fields.error) return json({ error: fields.error }, 400, origin);
  const item = await createLineItem(env, sub, fields, who);
  let impact = null;
  try {
    const d = JSON.parse(sub.details) || {};
    if (d.redline) impact = totalsWith(d.redline, adjustmentsOf(sub), [adjustmentFromItem(item)]);
  } catch (e) {}
  return json({ ok: true, item, impact }, 200, origin);
}

async function handleListLineItems(env, origin, id) {
  await ensureJobLineItemTables(env);
  const sub = await loadSubmissionForLineItem(env, id);
  if (!sub) return json({ error: "Not found" }, 404, origin);
  const by = await listLineItemsForSubs(env, [id]);
  const items = (by[id] || []);
  let impact = null;
  try {
    const d = JSON.parse(sub.details) || {};
    const pending = items.filter((i) => i.status === "pending");
    if (d.redline && pending.length) impact = totalsWith(d.redline, adjustmentsOf(sub), pending.map(adjustmentFromItem));
  } catch (e) {}
  return json({ ok: true, items, pending_impact: impact }, 200, origin);
}

async function handlePatchLineItem(request, env, origin, id, who) {
  await ensureJobLineItemTables(env);
  const row = await env.DB.prepare("SELECT * FROM job_line_items WHERE id = ?").bind(id).first();
  if (!row) return json({ error: "Not found" }, 404, origin);
  const body = await request.json().catch(() => ({}));
  const fields = parseLineItemFields({
    description: body.description != null ? body.description : row.description,
    amount: body.amount != null ? body.amount : row.amount,
    taxable: body.taxable != null ? body.taxable : !!row.taxable,
    note: body.note !== undefined ? body.note : row.note
  });
  if (fields.error) return json({ error: fields.error }, 400, origin);
  const out = await updateLineItem(env, row, fields, who);
  if (out.error) return json({ error: out.error }, out.status || 409, origin);
  return json({ ok: true, item: out.item }, 200, origin);
}

async function handleCancelLineItem(env, origin, id, who) {
  await ensureJobLineItemTables(env);
  const row = await env.DB.prepare("SELECT * FROM job_line_items WHERE id = ?").bind(id).first();
  if (!row) return json({ error: "Not found" }, 404, origin);
  const out = await cancelLineItem(env, row, who);
  if (out.error) return json({ error: out.error }, out.status || 409, origin);
  return json({ ok: true, item: out.item }, 200, origin);
}

async function handleApplyLineItem(request, env, origin, id, who) {
  if (who && who.role === "sales") {
    return json({ error: "Sales accounts can save a pending line item, but only an admin can apply it to the job.", code: "apply_forbidden" }, 403, origin);
  }
  await ensureJobLineItemTables(env);
  const row = await env.DB.prepare("SELECT * FROM job_line_items WHERE id = ?").bind(id).first();
  if (!row) return json({ error: "Not found" }, 404, origin);
  const sub = await loadSubmissionForLineItem(env, row.submission_id);
  if (!sub) return json({ error: "Job not found" }, 404, origin);
  const out = await applyLineItem(env, row, sub, who, {
    adjustmentsOf, validateAdjustments, applyAdjustments,
    compItemsFromRedline: (rl, list) => compItemsFromRedline(withIncentiveAdds(rl, list || []))
  });
  if (out.error) return json({ error: out.error }, out.status || 409, origin);
  return json({ ok: true, item: out.item, adjustments: out.adjustments, effective_price: out.effective_price, totals: out.totals }, 200, origin);
}

async function handleLineItemEvents(env, origin, id) {
  await ensureJobLineItemTables(env);
  const row = await env.DB.prepare("SELECT id FROM job_line_items WHERE id = ?").bind(id).first();
  if (!row) return json({ error: "Not found" }, 404, origin);
  const events = await eventsForItem(env, id);
  return json({ ok: true, events }, 200, origin);
}

// POST /admin/submissions/:id/adjustments — { adjustments: [...] }
// Replaces the whole list; an empty list clears it.
async function handleSetAdjustments(request, env, origin, id) {
  await ensureSubmissionAdjustColumns(env);
  const row = await env.DB.prepare("SELECT id, details FROM submissions WHERE id = ?").bind(id).first();
  if (!row) return json({ error: "Not found" }, 404, origin);

  const body = await request.json().catch(() => ({}));
  const v = validateAdjustments(body.adjustments);
  if (v.error) return json({ error: v.error }, 400, origin);

  let quoted = null, redline = null, dets = null;
  try {
    const d = JSON.parse(row.details);
    if (d) {
      dets = d;
      if (d.quotedPrice != null) quoted = Number(d.quotedPrice);
      redline = d.redline || null;
    }
  } catch (e) {}

  /* A pad upgrade in the list is re-worked from this quote's own pad size, so
     what is stored is never what the browser sent (also keeps "copy from the
     last quote" honest: the sq ft come from this quote, not that one). */
  if (v.list.some((a) => a.kind === "upgrade")) {
    const res = withPadUpgrade(dets, v.list.filter((a) => a.kind !== "upgrade"), true);
    if (res.error) return json({ error: res.error }, 400, origin);
    v.list = res.list;
  }

  const compItems = compItemsFromRedline(withIncentiveAdds(redline, v.list));
  // A comp naming a line this quote does not have would silently do nothing,
  // so it is refused rather than stored as a no-op the CRM would still display.
  const names = {};
  compItems.forEach((i) => { names[i.name] = true; });
  for (const a of v.list) {
    if ((a.kind === "comp" || a.kind === "override") && !names[a.item]) {
      if (!(a.kind === "comp" && a.add && a.amount > 0)) {
        return json({ error: "This quote has no line called \"" + a.item + "\"" }, 400, origin);
      }
    }
    if (a.kind === "override" && v.list.some((x) => x.kind === "comp" && x.item === a.item)) {
      return json({ error: "\"" + a.item + "\" is already included free" }, 400, origin);
    }
  }

  // With no adjustments there is no effective price — the quote stands on its
  // own. Computed and reported as null in that case rather than as the
  // unadjusted total, so the response says exactly what was stored; returning
  // a number here while writing NULL would have the caller believe a price was
  // pinned that is not.
  let effective = null;
  if (v.list.length && quoted != null && Number.isFinite(quoted)) {
    effective = applyAdjustments(quoted, v.list, compItems).adjusted;
  }

  await env.DB.prepare(
    "UPDATE submissions SET adjustments = ?, effective_price = ?, price_adjustment = NULL, adjustment_note = NULL, adjustments_updated_at = ? WHERE id = ?"
  )
    .bind(v.list.length ? JSON.stringify(v.list) : null, effective, new Date().toISOString(), id)
    .run();

  return json({ ok: true, adjustments: v.list, effective_price: effective, compItems: compItems }, 200, origin);
}

// POST /admin/submissions/:id/adjustment — { amount, note }
// amount null or 0 clears it.
async function handleSetAdjustment(request, env, origin, id) {
  await ensureSubmissionAdjustColumns(env);
  const row = await env.DB.prepare("SELECT id, details FROM submissions WHERE id = ?").bind(id).first();
  if (!row) return json({ error: "Not found" }, 404, origin);

  const body = await request.json().catch(() => ({}));
  let amount = null;
  if (body.amount !== null && body.amount !== undefined && body.amount !== "") {
    const n = Number(body.amount);
    if (!Number.isFinite(n)) return json({ error: "amount must be a number" }, 400, origin);
    amount = Math.round(n * 100) / 100;
  }

  // A discount can't exceed the quote — that would produce a negative total and
  // a quote document nobody could act on. Caught here rather than in the browser
  // so it holds however the endpoint is called.
  if (amount !== null && amount < 0) {
    let quoted = null;
    try {
      const d = JSON.parse(row.details);
      if (d && d.quotedPrice != null) quoted = Number(d.quotedPrice);
    } catch (e) {}
    if (quoted != null && Number.isFinite(quoted) && amount + quoted < 0) {
      return json({ error: "Discount is larger than the quote" }, 400, origin);
    }
  }

  const note = amount === null ? null : String(body.note || "").trim().slice(0, 200) || null;
  await env.DB.prepare("UPDATE submissions SET price_adjustment = ?, adjustment_note = ? WHERE id = ?")
    .bind(amount, note, id)
    .run();
  return json({ ok: true, amount: amount, note: note }, 200, origin);
}

async function handleUpdateSubmissionStatus(request, env, origin) {
  const body = await request.json().catch(() => ({}));
  const id = Number(body.id);
  const status = String(body.status || "").slice(0, 40);
  if (!id || !status) return json({ error: "id and status required" }, 400, origin);
  await ensureSubmissionWonColumn(env);
  await ensureStatusChangedColumn(env.DB);
  // Any manual status save restarts the 14-day dormant clock.
  await env.DB.prepare("UPDATE submissions SET status_changed_at = ? WHERE id = ? AND status IS NOT ?")
    .bind(new Date().toISOString(), id, status).run();

  // Stamped on the way in to won, and cleared on the way out — a job marked won
  // by mistake and moved back shouldn't leave a win date behind for the
  // analytics to count. Re-marking an already-won job keeps the first date:
  // that's when it was won, not when someone last clicked the dropdown.
  if (status === "won") {
    await env.DB.prepare(
      "UPDATE submissions SET status = ?, won_at = COALESCE(won_at, ?) WHERE id = ?"
    )
      .bind(status, new Date().toISOString(), id)
      .run();
    /* The customer's tracking link exists from the moment the job is real, so
       the quote email can carry it without having to write to the database to
       get one. Not cleared when an order moves back OUT of won: the link stays
       valid, and /track refuses to serve anything that is not currently won,
       so an un-won job goes dark without burning a link that may already be
       in an inbox. */
    await ensureTrackToken(env, id);
  } else if (status === "lost") {
    await ensureLostColumns(env);
    const lr = parseLostReason(body);
    if (lr.error) return json({ error: lr.error }, 400, origin);
    await env.DB.prepare(
      "UPDATE submissions SET status = ?, won_at = NULL, lost_at = COALESCE(lost_at, ?), lost_reason = COALESCE(?, lost_reason), lost_note = COALESCE(?, lost_note), lost_competitor = COALESCE(?, lost_competitor) WHERE id = ?"
    ).bind(status, new Date().toISOString(), lr.reason, lr.note, lr.competitor, id).run();
  } else {
    await env.DB.prepare("UPDATE submissions SET status = ?, won_at = NULL WHERE id = ?")
      .bind(status, id)
      .run();
    // Moving out of lost clears the lost stamp so stats don't count it; reason/note kept as history.
    if (await hasLostColumns(env)) await env.DB.prepare("UPDATE submissions SET lost_at = NULL WHERE id = ?").bind(id).run();
  }
  /* Won with a deposit already on it: make the customer's portal login. */
  if (status === "won") {
    const so = await env.DB.prepare("SELECT customer_id FROM submissions WHERE id = ?").bind(id).first();
    if (so && so.customer_id) await autoCustomerLogin(env, so.customer_id, { orderHasDeposit });
  }
  return json({ ok: true }, 200, origin);
}

/* ---- lost reasons ---- */
const LOST_REASONS = ["money", "competitor", "timing", "scope", "other"];
const lostReady = new WeakSet();
async function ensureLostColumns(env) {
  if (lostReady.has(env.DB)) return;
  const { results } = await env.DB.prepare("PRAGMA table_info(submissions)").all();
  const have = new Set((results || []).map((r) => r.name));
  for (const c of ["lost_reason", "lost_note", "lost_competitor", "lost_at"])
    if (!have.has(c)) await env.DB.prepare("ALTER TABLE submissions ADD COLUMN " + c + " TEXT").run();
  lostReady.add(env.DB);
}
async function hasLostColumns(env) {
  if (lostReady.has(env.DB)) return true;
  const { results } = await env.DB.prepare("PRAGMA table_info(submissions)").all();
  const ok = (results || []).some((r) => r.name === "lost_reason");
  if (ok) lostReady.add(env.DB);
  return ok;
}
function parseLostReason(body) {
  const raw = body && body.lost_reason != null && body.lost_reason !== "" ? String(body.lost_reason).toLowerCase().trim() : null;
  if (raw && !LOST_REASONS.includes(raw)) return { error: "lost_reason must be one of " + LOST_REASONS.join(", ") };
  const clip = (v, n) => (v == null || String(v).trim() === "" ? null : String(v).trim().slice(0, n));
  return { reason: raw, note: clip(body && body.lost_note, 1000), competitor: clip(body && body.lost_competitor, 120) };
}
// POST /admin/submissions/lost-reason {id, lost_reason, lost_note?, lost_competitor?}
// Sets/edits the reason on a quote that is ALREADY lost (backfill); never changes status or lost_at.
async function handleSetLostReason(request, env, origin) {
  const body = await request.json().catch(() => ({}));
  const id = Number(body.id);
  if (!id) return json({ error: "id required" }, 400, origin);
  const lr = parseLostReason(body);
  if (lr.error) return json({ error: lr.error }, 400, origin);
  if (!lr.reason) return json({ error: "lost_reason required" }, 400, origin);
  await ensureLostColumns(env);
  const row = await env.DB.prepare("SELECT status FROM submissions WHERE id = ?").bind(id).first();
  if (!row) return json({ error: "Not found" }, 404, origin);
  if (row.status !== "lost") return json({ error: "Quote is not marked lost" }, 409, origin);
  await env.DB.prepare("UPDATE submissions SET lost_reason = ?, lost_note = ?, lost_competitor = ? WHERE id = ?")
    .bind(lr.reason, lr.note, lr.competitor, id).run();
  return json({ ok: true }, 200, origin);
}

/* ---- who worked with the customer (the closer) on a quote ----
   GET  /admin/submissions/:id/closer  the closers this login may pick, what is
        saved on the quote, and which one to pre-select.
   POST /admin/submissions/:id/closer  { closer } saves it (admin quote page,
        right before the emailed quote is composed). The partner portal saves
        it through its own quote/send route (partnerbilling.js).
   The list lives in worker/closers.js. Owner login also gets "Fernando
   (owner)"; the sales role does not. */
function closerActor(session) {
  return { kind: session && session.role === "sales" ? "sales" : "admin" };
}
async function handleGetCloser(request, env, origin, id, session) {
  await ensureCloserColumns(env);
  const row = await env.DB.prepare("SELECT id, customer_id, closer, closer_name FROM submissions WHERE id = ?").bind(id).first();
  if (!row) return json({ error: "Not found" }, 404, origin);
  const actor = closerActor(session);
  const def = await defaultCloserId(env, actor, id, row.customer_id);
  const saved = closerById(row.closer);
  return json({
    submission_id: id,
    closers: publicClosers(actor),
    selected: row.closer || null,
    selected_name: row.closer_name || (saved && saved.name) || null,
    default: def
  }, 200, origin);
}
async function handleSetCloser(request, env, origin, id, session) {
  const body = await request.json().catch(() => ({}));
  const row = await env.DB.prepare("SELECT id FROM submissions WHERE id = ?").bind(id).first();
  if (!row) return json({ error: "Not found" }, 404, origin);
  const actor = closerActor(session);
  const closer = await saveCloser(env, actor, id, body && body.closer);
  if (!closer) return json({ error: "Pick who worked with this customer.", code: "closer_required", closers: publicClosers(actor) }, 400, origin);
  return json({ ok: true, closer: closer.id, closer_name: closer.name, signatory: closerSignatory(closer) }, 200, origin);
}

// ---- /admin/pricing ----
async function handleListPricing(request, env, origin) {
  const { results } = await env.DB.prepare(
    "SELECT id, label, category, price, unit, sort_order FROM pricing ORDER BY category, sort_order, label"
  ).all();
  return json({ pricing: results }, 200, origin);
}

async function handleUpsertPricing(request, env, origin) {
  const body = await request.json().catch(() => ({}));
  const id = body.id ? Number(body.id) : null;
  const label = String(body.label || "").slice(0, 200);
  const category = String(body.category || "").slice(0, 100);
  const price = Number(body.price);
  const unit = String(body.unit || "").slice(0, 40);
  const sortOrder = Number.isFinite(Number(body.sort_order)) ? Number(body.sort_order) : 0;
  if (!label || !Number.isFinite(price)) return json({ error: "label and numeric price required" }, 400, origin);
  const now = new Date().toISOString();
  if (id) {
    await env.DB.prepare("UPDATE pricing SET label=?, category=?, price=?, unit=?, sort_order=?, updated_at=? WHERE id=?")
      .bind(label, category, price, unit, sortOrder, now, id)
      .run();
    return json({ ok: true, id }, 200, origin);
  }
  const res = await env.DB.prepare("INSERT INTO pricing (label, category, price, unit, sort_order, updated_at) VALUES (?,?,?,?,?,?)")
    .bind(label, category, price, unit, sortOrder, now)
    .run();
  return json({ ok: true, id: res.meta.last_row_id }, 200, origin);
}

async function handleDeletePricing(request, env, origin, id) {
  await env.DB.prepare("DELETE FROM pricing WHERE id = ?").bind(id).run();
  return json({ ok: true }, 200, origin);
}

// ---- /shed/pricing (public) + /shed/submit (public) ----
async function handlePublicPricing(request, env, origin) {
  const { results } = await env.DB.prepare(
    "SELECT label, category, price, unit FROM pricing ORDER BY category, sort_order, label"
  ).all();
  return json({ pricing: results }, 200, origin);
}

// Decodes a data: URL image into raw bytes for an R2 put(). Returns null for
// anything that isn't a plain base64 JPEG/PNG data URL.
function dataUrlToBytes(dataUrl) {
  if (typeof dataUrl !== "string") return null;
  const match = /^data:image\/(jpeg|jpg|png);base64,([A-Za-z0-9+/=]+)$/i.exec(dataUrl);
  if (!match) return null;
  const ext = match[1].toLowerCase() === "png" ? "png" : "jpg";
  let bin;
  try {
    bin = atob(match[2]);
  } catch (e) {
    return null;
  }
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return { bytes, ext, contentType: ext === "png" ? "image/png" : "image/jpeg" };
}

const ALLOWED_RENDER_VIEWS = ["perspective"];

// Uploads the perspective snapshot to R2 and returns { perspective: publicUrl }.
// Extra views in the payload (from an older designer) are ignored so new
// quotes store one photo. Never throws — a broken/oversized image is just
// skipped, it doesn't fail the whole submission.
async function uploadRenders(env, renders) {
  if (!Array.isArray(renders) || !env.RENDERS || !env.RENDERS_PUBLIC_BASE) return null;
  const out = {};
  for (const r of renders.slice(0, 6)) {
    if (!r || typeof r.view !== "string" || !ALLOWED_RENDER_VIEWS.includes(r.view)) continue;
    const decoded = dataUrlToBytes(r.dataUrl);
    if (!decoded || decoded.bytes.length > 3_000_000) continue;
    const key = `submissions/${Date.now()}-${crypto.randomUUID()}-${r.view}.${decoded.ext}`;
    try {
      await env.RENDERS.put(key, decoded.bytes, { httpMetadata: { contentType: decoded.contentType } });
      out[r.view] = env.RENDERS_PUBLIC_BASE.replace(/\/$/, "") + "/" + key;
    } catch (e) {
      // skip this image
    }
  }
  return Object.keys(out).length ? out : null;
}

// Turns the customer's OWN submitted address into a map point for the admin
// data page's hotspot map — this used to be the requester's IP-based
// geolocation instead, which puts the dot wherever their phone/ISP happened
// to route through at the moment they hit submit (often a different city
// than the actual delivery address, sometimes a different state entirely).
// Zippopotam.us is free and keyless — no signup, no API key to manage — and
// resolves to a ZIP centroid, which is the same precision the old IP
// geolocation gave anyway, just anchored to the right place. Falls back from
// zip -> city+state -> null; a submission with no usable address gets no
// dot rather than a wrong one.
async function geocodeAddress(contact) {
  const zip = String((contact && contact.zip) || "").trim().slice(0, 10);
  const state = String((contact && contact.state) || "").trim().slice(0, 2);
  const city = String((contact && contact.city) || "").trim();
  try {
    if (zip) {
      const r = await fetch("https://api.zippopotam.us/us/" + encodeURIComponent(zip));
      if (r.ok) {
        const d = await r.json();
        const p = d.places && d.places[0];
        if (p && p.latitude != null && p.longitude != null) {
          return {
            lat: Number(p.latitude),
            lng: Number(p.longitude),
            city: p["place name"] || city || null,
            region: p["state abbreviation"] || state || null,
            country: "US"
          };
        }
      }
    }
    if (city && state) {
      const r = await fetch("https://api.zippopotam.us/us/" + encodeURIComponent(state) + "/" + encodeURIComponent(city));
      if (r.ok) {
        const d = await r.json();
        const p = d.places && d.places[0];
        if (p && p.latitude != null && p.longitude != null) {
          return {
            lat: Number(p.latitude),
            lng: Number(p.longitude),
            city: d["place name"] || city,
            region: d["state abbreviation"] || state,
            country: "US"
          };
        }
      }
    }
  } catch (e) {
    // network hiccup — fall through to null, no dot rather than a wrong one
  }
  return null;
}


/* Who is posting this lead: a public visitor, a partner/sales login, or
   the owner admin. Admin-created entries must not fire an owner alert
   (Nando already knows). Partner/sales new leads should. */
async function classifySubmissionActor(request, env) {
  const tok = bearerToken(request);
  if (!tok) return { kind: "public", name: null };
  const admin = await verifySession(env, "admin", tok);
  if (admin) return { kind: "admin", name: admin.name || null };
  const portal = await verifySession(env, "portal", tok);
  if (portal && (portal.role === "partner" || portal.role === "sales")) {
    return { kind: portal.role, name: portal.name || null };
  }
  return { kind: "public", name: null };
}

async function handleShedSubmit(request, env, origin, ctx) {
  const body = await request.json().catch(() => ({}));
  // Answered as if it worked. See looksAutomated: nothing is stored.
  if (looksAutomated(body)) return json({ ok: true }, 200, origin);
  // Accepts either the designer tool's shape ({contact:{...}, config, permalink,
  // quotedPrice, redline, renders, page}) or a plain {name, email, phone, details} shape.
  const contact = body.contact || {};
  const name = String(contact.name || body.name || "").slice(0, 200);
  const email = String(contact.email || body.email || "").slice(0, 200);
  const phone = String(contact.phone || body.phone || "").slice(0, 60);
  if (!name || !email) return json({ error: "name and email required" }, 400, origin);

  // Map point for the admin data page's hotspot map — geocoded from the
  // customer's own submitted address, not from where their connection
  // happened to be (see geocodeAddress above).
  const geo = await geocodeAddress(contact);

  // Price it ourselves rather than trusting body.quotedPrice/body.redline —
  // the client can't compute a redline any more (pricing.js never ships to
  // it), so quoteCache.redline is only ever non-null for staff who had the
  // redline panel open at submit time. Every ordinary customer quote used to
  // arrive with redline:null, which is why the stored order was missing
  // line items (electrical, interior finish) that only ever lived in the
  // redline breakdown. Computing it here means every submission gets the
  // real, current numbers regardless of what the browser sent.
  let quotedPrice = body.quotedPrice != null ? body.quotedPrice : null;
  let redline = body.redline || null;

  /* The margin target a salesperson dialled in has to survive the submit, or
     the lever does nothing: the redline panel would show the higher price,
     the order would store the default, and the quote would go out at a number
     nobody chose. It is re-priced here rather than trusted from the body —
     the browser sends the margin, never the price — and only for a caller
     holding a staff token, so a customer cannot price their own shed.
     Clamped to the 30–70% band by clampMarginTarget in the pricing module. */
  let marginTarget = null;
  if (body.overrides && body.overrides.marginTarget != null && (await requireAuth(request, env))) {
    marginTarget = clampMarginTarget(body.overrides.marginTarget);
  }

  if (body.config) {
    try {
      const { result } = await computeQuoteResult(
        body.config,
        Object.assign(marginTarget != null ? { marginTarget: marginTarget } : {}, { supplierLabels: true }),
        env
      );
      quotedPrice = result.customer;
      redline = result.redline;
    } catch (e) {
      // Malformed config — fall back to whatever the client sent (if anything)
      // rather than losing the submission over a pricing error.
    }
  }

  const detailsPayload =
    body.details !== undefined
      ? body.details
      : {
          address: contact.address || null,
          city: contact.city || null,
          state: contact.state || null,
          zip: contact.zip || null,
          notes: contact.notes || null,
          config: body.config || null,
          permalink: body.config
            ? await ensureShortPermalink(env, body.config, body.permalink, contact)
            : (body.permalink || null),
          quotedPrice: quotedPrice,
          // What the shed was actually priced at, when staff moved it off the
          // default. null means the standard margin — see DEFAULTS.marginTarget.
          marginTarget: marginTarget,
          redline: redline, // internal cost/margin breakdown — admin dashboard only, never public
          renders: await uploadRenders(env, body.renders),
          page: body.page || null,
          geo,
          heardAbout: body.heardAbout || null,
          heardAboutOther: body.heardAboutOther || null
        };
  let details = JSON.stringify(detailsPayload).slice(0, 20000);

  const match = {};
  const customerId = await findOrCreateCustomer(env, {
    name,
    email,
    phone,
    address: contact.address,
    city: contact.city,
    state: contact.state,
    zip: contact.zip
  }, match);

  // A customer working through design iterations can submit several times
  // in a row. Only the newest untouched submission should ever count as a
  // "new" lead — once a fresh one lands, mark any still-"new" ones from
  // this same customer as superseded so they stop inflating the New count.
  // Submissions the admin already moved past "new" (contacted/quoted/etc.)
  // are left alone — that's real pipeline progress, not noise.
  /* A customer already quoted with the promo marked up keeps it on a new
     estimate (promoGrandfathered): re-priced the old way, same config. */
  if (body.details === undefined && body.config && redline && redline.discountsAtSheet
      && (await promoGrandfathered(env, customerId))) {
    try {
      const o = Object.assign({}, marginTarget != null ? { marginTarget } : {}, { legacyPromo: true, supplierLabels: true });
      const { result } = await computeQuoteResult(body.config, o, env);
      detailsPayload.quotedPrice = result.customer;
      detailsPayload.redline = result.redline;
      details = JSON.stringify(detailsPayload).slice(0, 20000);
    } catch (e) {}
  }

  /* A resubmit from a design link (resubmitOf = the order it was opened
     from) is linked to that order ONLY when the order already belongs to this
     same customer; otherwise the hint is dropped. Either way it is a brand
     new quote row: the older quote is never rewritten. */
  const resubmitOf = Number(body.resubmitOf);
  if (Number.isInteger(resubmitOf) && resubmitOf > 0) {
    const prior = await env.DB.prepare("SELECT customer_id FROM submissions WHERE id = ?").bind(resubmitOf).first();
    if (prior && prior.customer_id === customerId) {
      try { const dp = JSON.parse(details); dp.resubmitOf = resubmitOf; details = JSON.stringify(dp).slice(0, 20000); } catch (e) {}
    }
  }

  /* Only a confirmed same-person resubmit (matched on email) supersedes their
     older "new" quotes. A phone-only match or a brand new customer never
     hides anyone's live quote. */
  if (match.matchedBy === "email") {
    await env.DB.prepare("UPDATE submissions SET status = 'superseded' WHERE customer_id = ? AND status = 'new' AND COALESCE(details, '') NOT LIKE '%\"upsellAddon\":true%'")
      .bind(customerId)
      .run();
  }

  const submitted = await env.DB.prepare("INSERT INTO submissions (customer_id, name, email, phone, details, status, created_at) VALUES (?,?,?,?,?,?,?)")
    .bind(customerId, name, email, phone, details, "new", new Date().toISOString())
    .run();
  /* 6" pad upgrade picked in the designer: the new quote gets the upgrade
     adjustment straight away, priced by the server from this quote's own pad
     (setPadUpgrade). A design without a concrete pad simply does not get it. */
  const newSubId = submitted && submitted.meta && submitted.meta.last_row_id;
  if (newSubId && body.details === undefined && body.config && (body.config.pad6 === true || body.config.pad6 === "true") && body.config.foundation === "pad") {
    try { await setPadUpgrade(env, newSubId, true, "picked in the 3D designer"); } catch (e) {}
  }
  const actor = await classifySubmissionActor(request, env);
  const alertSource = (actor.kind === "partner" || actor.kind === "sales")
    ? (actor.name ? ("Partner lead (" + actor.name + ")") : "Partner lead")
    : "Designer quote";
  scheduleSubmissionAlert(ctx, env, {
    kind: "shed_submit",
    id: submitted && submitted.meta && submitted.meta.last_row_id,
    actorKind: actor.kind,
    actorName: actor.name,
    customerId,
    name,
    email,
    phone,
    config: body.config || null,
    source: alertSource
  });
  return json({ ok: true }, 200, origin);
}

// ---- /shed/consult (public): "talk to a designer" from inside the designer ----
// A consult is a lead that arrives BEFORE a finished design, which makes it
// the opposite of /shed/submit in three ways worth stating, because each one
// is a deliberate difference and not an oversight:
//
//   1. Phone is required and email is not. Someone asking for a call back is
//      giving you the channel they want to be reached on; demanding an email
//      on top of it is friction in exchange for a field you may never use.
//   2. It does NOT supersede the customer's existing "new" submissions.
//      /shed/submit does that because a fresh design replaces an older one.
//      A request to talk replaces nothing — if they already sent a quote
//      request, that lead is still live and must stay in the New count.
//   3. No geocoding. The form asks for a name, a number and a good time; there
//      is no address to place on the map, and inventing one from the
//      connection's IP would put a false dot on the hotspot map.
//
// The design they had going when they asked is stored alongside, so the
// call-back starts from what they were looking at rather than from nothing.
async function handleShedConsult(request, env, origin, ctx) {
  const body = await request.json().catch(() => ({}));
  if (looksAutomated(body)) return json({ ok: true }, 200, origin);
  const contact = body.contact || {};
  const name = String(contact.name || body.name || "").trim().slice(0, 200);
  const phone = String(contact.phone || body.phone || "").trim().slice(0, 60);
  const email = String(contact.email || body.email || "").trim().slice(0, 200);
  if (!name) return json({ error: "name required" }, 400, origin);
  if (phone.replace(/\D/g, "").length < 10) return json({ error: "a 10-digit phone number is required" }, 400, origin);

  // Price what they had so far, purely as context for the call — same
  // server-side engine as a real quote, so the number the admin sees is the
  // number the designer was showing them.
  //
  // Only if they actually got somewhere. The pricing engine never throws: hand
  // it a garbage config, an empty object, or the untouched defaults and it
  // quietly prices a default 8x12 at about $5,000. So someone who stalled on
  // step 1 and accepted the offer of a call — having chosen nothing at all —
  // would show up in the admin list as "$5,034 so far", which reads as a build
  // in progress and is worse than showing nothing. stepIndex > 0 is the honest
  // signal: they moved through at least one step, so the config holds choices
  // they actually made.
  const engaged = Number.isFinite(body.stepIndex) && body.stepIndex > 0;
  let estimate = null;
  if (engaged && body.config) {
    try {
      const { result } = await computeQuoteResult(body.config, undefined, env);
      estimate = result.customer;
    } catch (e) {
      /* partial design — the lead matters, the estimate doesn't */
    }
  }

  const details = JSON.stringify({
    consult: true,
    bestTime: String(body.bestTime || "").slice(0, 120) || null,
    question: String(body.question || "").slice(0, 2000) || null,
    // Where they were when they asked — "stalled on step 1" and "got to
    // Review and hesitated" are very different sales calls.
    step: String(body.step || "").slice(0, 80) || null,
    stepIndex: Number.isFinite(body.stepIndex) ? body.stepIndex : null,
    trigger: body.trigger === "nudge" ? "nudge" : "button",
    // Same reason as the estimate above: the default config from an untouched
    // step 1 is not "their design", and summarising it in the admin as an
    // 8x12 gable would invent a preference they never expressed.
    config: (engaged && body.config) || null,
    permalink: (engaged && body.config)
      ? await ensureShortPermalink(env, body.config, body.permalink, contact)
      : (body.permalink || null),
    estimateAtRequest: estimate,
    page: body.page || null
  }).slice(0, 20000);

  const customerId = await findOrCreateCustomer(env, { name, email, phone });

  // submissions.email is NOT NULL (every quote submission has always carried
  // one), so an email-less consult stores "" rather than null. The customers
  // row takes null happily, and findOrCreateCustomer's COALESCE keeps any
  // address we already had on file for them.
  const consulted = await env.DB.prepare(
    "INSERT INTO submissions (customer_id, name, email, phone, details, status, created_at) VALUES (?,?,?,?,?,?,?)"
  )
    .bind(customerId, name, email, phone, details, "new", new Date().toISOString())
    .run();
  const actor = await classifySubmissionActor(request, env);
  scheduleSubmissionAlert(ctx, env, {
    kind: "shed_consult",
    id: consulted && consulted.meta && consulted.meta.last_row_id,
    actorKind: actor.kind,
    actorName: actor.name,
    customerId,
    name,
    email,
    phone,
    config: (engaged && body.config) || null,
    source: "Consult request"
  });
  return json({ ok: true }, 200, origin);
}

// ---- /admin/analytics: aggregated stats + geo points for the data dashboard ----
async function handleAnalytics(request, env, origin) {
  await ensureSubmissionWonColumn(env);
  await ensureSubmissionAdjustColumns(env);
  const { results } = await env.DB.prepare(
    "SELECT * FROM submissions ORDER BY created_at DESC LIMIT 3000"
  ).all();

  // ---- install state of won jobs ----
  // Derived from the install log, not from a status anyone has to remember to
  // set. The dates are already recorded per order; asking for a second,
  // separate "installed" flag would mean two records of the same fact, free to
  // disagree — a job marked installed with no date, or a date logged against a
  // job still reading pending.
  //
  // The SHED install is what counts as done. A poured pad on its own is not a
  // delivered job, and treating it as one would report revenue as complete
  // while the building is still to come.
  await ensureInstallsTable(env);
  const { results: shedInstalls } = await env.DB.prepare(
    "SELECT submission_id, MAX(install_date) AS install_date FROM installs WHERE item = 'shed' GROUP BY submission_id"
  ).all();
  const shedInstallBy = {};
  (shedInstalls || []).forEach((r) => { shedInstallBy[r.submission_id] = r.install_date; });
  const todayISO = new Date().toISOString().slice(0, 10);

  const install = {
    installed: { count: 0, revenue: 0 },
    scheduled: { count: 0, revenue: 0 },
    unscheduled: { count: 0, revenue: 0 },
    nextDates: []
  };

  // ---- won jobs ----
  // Everything here is derived from what is genuinely stored. Revenue is the
  // quoted price of jobs marked won; cost is that job's own redline
  // trueTotalCost, which the pricing engine computed at submission — so the
  // margin is the real one, not a percentage assumption.
  // Discounts given, tracked separately so the effect on takings is visible
  // rather than just quietly absent from the revenue line.
  const adjustments = { total: 0, count: 0, wonTotal: 0, wonCount: 0 };
  const won = {
    count: 0, revenue: 0, cost: 0, costKnown: 0,
    byMonth: {}, byStyle: {}, bySize: {}, values: [],
    dated: 0, undated: 0, daysToWin: []
  };
  const lost = { count: 0, revenue: 0, byStyle: {} };

  const byDay = {};
  const statusCounts = {};
  const styleCounts = {};
  const sidingCounts = {};
  const points = [];
  const prices = [];
  /* ONE CUSTOMER, ONE DATA POINT.
     A customer working through ideas submits several times — that is normal
     and the rows are all real. But every figure derived from them was counted
     per SUBMISSION, so somebody who designed six sheds moved the average
     price six times, made their own favourite style look six times as popular
     and put six dots on the map at one address. The loudest customer set the
     numbers.
     Collected here and collapsed after the loop: the price is the MEAN of
     everything they quoted, because a customer who priced an $8k shed and a
     $14k shed is an $11k customer, not two customers. What they WANT — style,
     siding, size, where they heard about us, where they live — comes from
     their newest submission, since averaging a category is meaningless and
     the latest one is what they settled on.
     Won and lost deliberately stay per submission further down. Those are
     jobs with money attached, and averaging a sale would misreport revenue. */
  const perCustomer = new Map();
  const quotedRows = [];
  const sizeCounts = {};
  const heardCounts = {};

  for (const row of results) {
    const day = (row.created_at || "").slice(0, 10);
    if (day) byDay[day] = (byDay[day] || 0) + 1;
    const status = row.status || "new";
    statusCounts[status] = (statusCounts[status] || 0) + 1;

    let d = null;
    try {
      d = JSON.parse(row.details);
    } catch (e) {}
    if (d) {
      const config = d.config || {};
      // Every figure below uses the price actually agreed — the quote plus any
      // adjustment made for this customer. Reporting won revenue at the
      // pre-discount number would overstate the takings, and worse, overstate
      // the margin: a discount comes straight out of profit, since the build
      // costs the same either way.
      const rawPrice = d.quotedPrice != null ? Number(d.quotedPrice) : null;
      // effective_price is written at save time by the adjustment endpoint,
      // which is the only place the comp/percent/amount arithmetic runs. Older
      // rows carrying a single signed price_adjustment still work.
      let price = null;
      if (row.effective_price != null && isFinite(Number(row.effective_price))) {
        price = Number(row.effective_price);
      } else if (rawPrice != null && isFinite(rawPrice)) {
        const legacy = row.price_adjustment != null ? Number(row.price_adjustment) : 0;
        price = rawPrice + (isFinite(legacy) ? legacy : 0);
      }
      const adjust = (price != null && rawPrice != null && isFinite(rawPrice)) ? price - rawPrice : 0;
      quotedRows.push({ id: row.id, customer_id: row.customer_id, status, created_at: row.created_at, chosen_at: row.chosen_at || null, price });

      /* results is ordered created_at DESC, so the FIRST row seen for a
         customer is their most recent one. A row with no customer_id (older
         data) is its own bucket, which leaves it counted exactly as before. */
      const ckey = row.customer_id != null ? "c" + row.customer_id : "row" + row.id;
      let cust = perCustomer.get(ckey);
      if (!cust) { cust = { newest: d, newestStatus: status, prices: [] }; perCustomer.set(ckey, cust); }
      if (price != null && isFinite(price)) cust.prices.push(price);
      if (adjust && isFinite(adjust)) {
        adjustments.total += adjust;
        adjustments.count++;
        if (status === "won") { adjustments.wonTotal += adjust; adjustments.wonCount++; }
      }

      if (status === "won") {
        won.count++;
        // Three states, because "pending" covers two situations that need
        // different things from you: one needs a date in the diary, the other
        // needs the crew to turn up.
        const shedDate = shedInstallBy[row.id];
        const bucket = !shedDate ? "unscheduled"
          : (String(shedDate).slice(0, 10) <= todayISO ? "installed" : "scheduled");
        install[bucket].count++;
        if (price != null && isFinite(price)) install[bucket].revenue += price;
        if (bucket === "scheduled") install.nextDates.push(String(shedDate).slice(0, 10));
        if (price != null && isFinite(price)) {
          won.revenue += price;
          won.values.push(price);
        }
        // trueTotalCost is this job's own costed build. Counted separately from
        // the job count so a margin is never reported over a mix of jobs that
        // had cost data and jobs that didn't.
        const tc = d.redline && d.redline.trueTotalCost;
        if (tc != null && isFinite(Number(tc))) {
          won.cost += Number(tc);
          won.costKnown++;
        }
        if (config.style) won.byStyle[config.style] = (won.byStyle[config.style] || 0) + 1;
        if (config.w && config.l) {
          const k = config.w + "x" + config.l;
          won.bySize[k] = (won.bySize[k] || 0) + 1;
        }
        // Grouped by the month it was WON where that's known. Rows won before
        // won_at existed are counted apart rather than dropped into the month
        // their quote arrived, which would be a different fact.
        if (row.won_at) {
          won.dated++;
          const m = String(row.won_at).slice(0, 7);
          won.byMonth[m] = (won.byMonth[m] || 0) + 1;
          if (row.created_at) {
            const days = Math.round((new Date(row.won_at) - new Date(row.created_at)) / 86400000);
            if (isFinite(days) && days >= 0) won.daysToWin.push(days);
          }
        } else {
          won.undated++;
        }
      } else if (status === "lost") {
        lost.count++;
        if (price != null && isFinite(price)) lost.revenue += price;
        if (config.style) lost.byStyle[config.style] = (lost.byStyle[config.style] || 0) + 1;
      }
    }
  }

  /* The collapse. One entry per customer, their price the mean of everything
     they quoted. */
  for (const cust of perCustomer.values()) {
    const d = cust.newest;
    const config = (d && d.config) || {};
    if (config.style) styleCounts[config.style] = (styleCounts[config.style] || 0) + 1;
    if (config.siding) sidingCounts[config.siding] = (sidingCounts[config.siding] || 0) + 1;
    if (config.w && config.l) {
      const key = config.w + "x" + config.l;
      sizeCounts[key] = (sizeCounts[key] || 0) + 1;
    }
    if (d && d.heardAbout) {
      const key = d.heardAbout === "other" && d.heardAboutOther ? "other: " + d.heardAboutOther : d.heardAbout;
      heardCounts[key] = (heardCounts[key] || 0) + 1;
    }
    const mean = cust.prices.length
      ? cust.prices.reduce((a, b) => a + b, 0) / cust.prices.length
      : null;
    if (mean != null && isFinite(mean)) prices.push(mean);
    if (d && d.geo && d.geo.lat != null && d.geo.lng != null) {
      points.push({
        lat: d.geo.lat,
        lng: d.geo.lng,
        city: d.geo.city || null,
        region: d.geo.region || null,
        status: cust.newestStatus,
        // The dot carries what this customer is worth on average, not
        // whichever of their sheds happened to be saved last.
        price: mean != null && isFinite(mean) ? Math.round(mean) : null
      });
    }
  }

  /* Avg/median quoted price: only customers ShedPro actually quoted, one
     price each (chosen > won > latest sent quote) — see quotedAverage. The
     old all-submissions figure stays available as avgPriceAllSubmissions. */
  prices.sort((a, b) => a - b);
  const avgPriceAllSubmissions = prices.length ? Math.round(prices.reduce((a, b) => a + b, 0) / prices.length) : null;
  const qa = quotedAverage(quotedRows);
  const avgPrice = qa.avg;
  const medianPrice = qa.median;

  const custRow = await env.DB.prepare("SELECT COUNT(*) AS n FROM customers").first();
  // Superseded rows are earlier, never-actioned resubmissions from the same
  // customer — they stay in the DB for history but shouldn't inflate the
  // headline submission count.
  const activeSubmissionCount = results.filter((row) => row.status !== "superseded").length;

  // Collected across all customers. Deliberately NOT presented as "collected
  // against won jobs": payments are recorded per customer, not per submission,
  // so tying a payment to a specific job isn't something the data supports.
  await ensurePaymentsTable(env);
  const paidRow = await env.DB.prepare("SELECT COALESCE(SUM(amount), 0) AS total FROM payments").first();

  won.values.sort((a, b) => a - b);
  won.daysToWin.sort((a, b) => a - b);
  const decided = won.count + lost.count;
  const wonBlock = {
    count: won.count,
    revenue: Math.round(won.revenue),
    // Only over the jobs whose cost is actually known — see costKnown.
    cost: Math.round(won.cost),
    costKnown: won.costKnown,
    grossProfit: won.costKnown ? Math.round(won.revenue - won.cost) : null,
    marginPct: won.costKnown && won.revenue > 0
      ? Math.round(((won.revenue - won.cost) / won.revenue) * 1000) / 10
      : null,
    avgValue: won.values.length ? Math.round(won.revenue / won.values.length) : null,
    medianValue: won.values.length ? won.values[Math.floor(won.values.length / 2)] : null,
    // Of decided jobs only. Open ones haven't been lost, and counting them
    // against the rate would make a busy pipeline look like failure.
    winRatePct: decided ? Math.round((won.count / decided) * 1000) / 10 : null,
    decided,
    lostCount: lost.count,
    lostRevenue: Math.round(lost.revenue),
    byMonth: won.byMonth,
    byStyle: won.byStyle,
    bySize: won.bySize,
    lostByStyle: lost.byStyle,
    dated: won.dated,
    undated: won.undated,
    medianDaysToWin: won.daysToWin.length ? won.daysToWin[Math.floor(won.daysToWin.length / 2)] : null,
    collectedAllTime: Math.round(paidRow ? paidRow.total : 0),
    // Negative for discounts given. Shown so a thin margin can be traced to
    // what was given away rather than looking like a pricing problem.
    adjustedWonTotal: Math.round(adjustments.wonTotal),
    adjustedWonCount: adjustments.wonCount
  };

  install.nextDates.sort();
  const installBlock = {
    installed: { count: install.installed.count, revenue: Math.round(install.installed.revenue) },
    scheduled: { count: install.scheduled.count, revenue: Math.round(install.scheduled.revenue) },
    unscheduled: { count: install.unscheduled.count, revenue: Math.round(install.unscheduled.revenue) },
    // Everything won but not yet in the ground — the work still owed.
    pendingCount: install.scheduled.count + install.unscheduled.count,
    pendingRevenue: Math.round(install.scheduled.revenue + install.unscheduled.revenue),
    nextInstall: install.nextDates.length ? install.nextDates[0] : null
  };

  return json(
    {
      won: wonBlock,
      install: installBlock,
      totalSubmissions: activeSubmissionCount,
      totalCustomers: custRow ? custRow.n : 0,
      byDay,
      statusCounts,
      styleCounts,
      sidingCounts,
      sizeCounts,
      heardCounts,
      avgPrice,
      avgPriceAllSubmissions,
      quotedCustomers: qa.count,
      medianPrice,
      pricedCount: prices.length,
      points
    },
    200,
    origin
  );
}

// ---- /shed/pricing-config: the designer's full pricing engine snapshot ----
// GATED — this is the entire SELL/COST sheet (every price, every margin
// number). It used to be public ("every visitor's designer loads live
// prices on boot"), which was the actual hole: view-source hid nothing a
// competitor couldn't just fetch directly. Now the designer no longer has
// its own SELL/COST at all (see /shed/quote below, which computes off
// pricing.js server-side) so this endpoint has exactly one legitimate
// caller left — admin-pricing.html — and it's authenticated like every
// other admin route.
async function handleGetPricingConfig(request, env, origin) {
  /* Returns the shipped defaults with the owner's saved edits applied on top —
     the SAME combination /shed/quote prices from.
     It used to return the saved snapshot alone, which meant the dashboard only
     ever listed prices that existed on the day it was last saved. Anything
     added to pricing.js afterwards was charged by the quote engine and was
     invisible here: Shed Removal and Concrete Removal were being billed at
     $1,000 and $500 with no row to see them on, let alone change them. */
  const row = await env.DB.prepare("SELECT data FROM pricing_config WHERE id = 1").first();
  let saved = {};
  if (row) {
    try { saved = JSON.parse(row.data); } catch (e) { saved = {}; }
  }
  return json(mergedPricingConfig(saved), 200, origin);
}

async function handleSavePricingConfig(request, env, origin) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return json({ error: "Invalid JSON" }, 400, origin);
  const data = JSON.stringify(body).slice(0, 200000);
  const now = new Date().toISOString();
  await env.DB.prepare(
    "INSERT INTO pricing_config (id, data, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at"
  )
    .bind(data, now)
    .run();
  return json({ ok: true }, 200, origin);
}

// ---- /shed/quote: the ONLY place a price is computed. SELL/COST live in
// pricing.js, which never ships to a browser — this endpoint is how the
// designer gets a number instead. Loads the admin-edited pricing snapshot
// fresh on every call (D1 reads are cheap; a stale cached snapshot serving
// a price the admin just corrected would be worse) and applies it on top
// of pricing.js's hardcoded defaults before computing. ----
const SHED_STYLES = ["gable", "barn", "leanto", "hip", "3peak", "4peak"];
const SHED_SIDING = ["vertical", "horizontal", "board-batten", "pine"];
const SHED_ROOFTYPE = ["shingle", "metal"];
const SHED_OVTYPE = ["gable", "all4"];
const SHED_PORCHDECK = ["none", "pt", "composite"];
const SHED_PORCHLOC = ["none", "front", "side"];
const SHED_FOUNDATION = ["blocks", "pad", "existing", "gravel"];
const SHED_FOUNDATION_FINISH = ["plain", "broom", "coated"];
// "standard" is deliberately absent — that tier was retired Sep 2026 and has
// no entry in pricing.js's ELEC_MAP any more. Leaving it here let an old
// permalink or a stale cached designer submit elec:"standard", which passed
// validation and then priced electrical at $0 because the map lookup missed:
// a quote that silently omitted $1,500 of work. Now it falls back to "none",
// so a retired tier reads as no electrical package rather than a free one.
const SHED_ELEC = ["none", "basic", "core", "essential"];
const SHED_INT_FINISH = ["none", "drywall", "painted"];
/* Flooring tiers. Anything else falls back to "none" rather than being priced
   — an unknown tier must cost nothing, not throw and not guess. That includes
   "good", a sealed-floor tier that was briefly here and was dropped because
   the Foundation step already sells sealing: a preview link saved while it
   existed prices as a Standard floor rather than as something we no longer
   offer. */
const SHED_FLOOR = ["none", "better", "best"];
/* Plank colour and baseboard picked on the flooring page. They carry no price
   (every colour of a tier costs the same), so they are checked against the
   known keys and kept only alongside a plank tier, never priced. Anything
   unknown reads as the default, the same as every other enum here. The stored
   quote and the saved design keep the raw config as sent, so this only
   decides what the engine and the spec line see. */
const SHED_FLOOR_COLOR = ["natural", "blonde", "greige", "brown"];
const SHED_FLOOR_BASE = ["white", "wall"];

function clampNum(v, lo, hi, fallback) {
  const n = Number(v);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(hi, Math.max(lo, n));
}
function enumOr(v, allowed, fallback) {
  return allowed.includes(v) ? v : fallback;
}
function capArray(a, max) {
  return Array.isArray(a) ? a.slice(0, max) : [];
}
// Matches the designer's own sliders/pickers — see the wsteps markup in
// designer.html (width/length/height ranges) and the style/siding/etc.
// option lists. A request outside these isn't a build the designer could
// actually produce, so it's clamped rather than trusted.
/* THE SHED'S OWN DIMENSIONS, and the ONLY place they are written down.
   These were three literals inside the clamp below, and the designer's size
   sliders were three more in another repo's markup. Raising the sliders to
   22x34 without touching the clamp did not fail anywhere: the server quietly
   shrank every request to 20x32 and quoted THAT, so a customer configuring a
   22x34 was shown the price of a shed two feet smaller in each direction, with
   nothing on the page or in the response to say so.
   They are served to the client now (computeOptionPrices returns `limits`) and
   the designer sets its sliders from them, so this file is the one source and
   the two cannot drift apart again. */
const SHED_LIMITS = {
  w: { min: 4,  max: 26, def: 8,  step: 2 },   // 4x6 is the smallest (Nando, 20 Nov 2026)
  l: { min: 6,  max: 34, def: 12, step: 2 },
  h: { min: 6,  max: 12, def: 8,  step: 1 }
};
/* THE PORCH DEPTHS OFFERED, and the only place they are written down.
   Exactly the trap SHED_LIMITS was written for, and it had already been
   sprung: the designer's depth ladder went to 10ft with the size bump while
   the two loops below still ran [4, 6, 8]. Nothing failed. A 10ft porch
   prices correctly in the TOTAL — that is computed per square foot — but the
   depth tile the customer taps had no price on it at all, because nothing
   ever computed one for a depth the server did not know was on offer.
   Served with the limits, and the designer renders exactly these. */
const PORCH_DEPTHS_FT = [4, 6, 8, 10];
/* Shortest partial porch on offer, in feet. Served with the limits. */
const PORCH_MIN_LEN_FT = 4;
function validateShedConfig(raw) {
  raw = raw && typeof raw === "object" ? raw : {};
  const lim = (k) => [SHED_LIMITS[k].min, SHED_LIMITS[k].max, SHED_LIMITS[k].def];
  return {
    style: enumOr(raw.style, SHED_STYLES, "gable"),
    w: clampNum(raw.w, ...lim("w")),
    l: clampNum(raw.l, ...lim("l")),
    h: clampNum(raw.h, ...lim("h")),
    pitch: clampNum(raw.pitch, 3, 12, 6),
    siding: enumOr(raw.siding, SHED_SIDING, "vertical"),
    roofType: enumOr(raw.roofType, SHED_ROOFTYPE, "shingle"),
    ovType: enumOr(raw.ovType, SHED_OVTYPE, "gable"),
    ovh: clampNum(raw.ovh, 0, 24, 4),
    porchLoc: enumOr(raw.porchLoc, SHED_PORCHLOC, "none"),
    porchDepth: clampNum(raw.porchDepth, 0, 20, 0),
    /* Partial porch: its length along the wall and its offset from the
       wall's start corner, in feet. 0 = full length (every design saved
       before this existed), so a missing field prices exactly as before. */
    porchLen: clampNum(raw.porchLen, 0, 40, 0),
    porchOff: clampNum(raw.porchOff, 0, 40, 0),
    porchTier: typeof raw.porchTier === "string" ? raw.porchTier.slice(0, 60) : "standard",
    /* Whitelisted, not passed through. A client-supplied deck id now moves
       money, so anything not in the rate table has to land on the free
       default rather than reaching the engine — porchDeckLineFor charges
       nothing for an unknown id anyway, but a validator that lets an unknown
       value through is one rate-table edit away from being a way to pick a
       price. */
    porchDeck: enumOr(raw.porchDeck, SHED_PORCHDECK, "pt"),
    dormerL: clampNum(raw.dormerL, 0, 12, 0),
    dormerR: clampNum(raw.dormerR, 0, 12, 0),
    foundation: enumOr(raw.foundation, SHED_FOUNDATION, "blocks"),
    foundationFinish: enumOr(raw.foundationFinish, SHED_FOUNDATION_FINISH, "plain"),
    /* 6" concrete pad upgrade picked in the designer. Only means anything on a
       pad we pour; priced at $4.50/sq ft of the pad (quotelines PAD6_RATE) and
       stored on the quote as the 'upgrade' adjustment, never in the redline. */
    pad6: (raw.pad6 === true || raw.pad6 === "true") && raw.foundation === "pad",
    loft: typeof raw.loft === "string" ? raw.loft.slice(0, 20) : "none",
    elec: enumOr(raw.elec, SHED_ELEC, "none"),
    intFinish: enumOr(raw.intFinish, SHED_INT_FINISH, "none"),
    floor: enumOr(raw.floor, SHED_FLOOR, "none"),
    ...((raw.floor === "better" || raw.floor === "best")
      ? { floorColor: enumOr(raw.floorColor, SHED_FLOOR_COLOR, "natural"),
          floorBase: enumOr(raw.floorBase, SHED_FLOOR_BASE, "white") } : {}),
    addons: raw.addons && typeof raw.addons === "object" ? raw.addons : {},
    doors: capArray(raw.doors, 30),
    windows: capArray(raw.windows, 30),
    vents: capArray(raw.vents, 30),
    shelves: capArray(raw.shelves, 30),
    /* Sprinkler relocation: feet each head moves, one entry per head (20
       max). Absent on every design saved before this, which is no heads. */
    sprinklers: sprinklerFeet(raw.sprinklers),
    /* AWNING (23 Oct 2026): awning:1 + porchAdds:1 with the enclosed
       shedW x shedL prices the shed at its enclosed size plus the awning
       line (pricing.js setConfig). Absent on every earlier design, which
       therefore prices exactly as before. */
    ...((raw.awning === 1 || raw.awning === true) && (raw.porchAdds === 1 || raw.porchAdds === true)
      ? { awning: 1, porchAdds: 1, shedW: clampNum(raw.shedW, 0, 40, 0), shedL: clampNum(raw.shedL, 0, 40, 0) } : {})
  };
}

// The handful of prices the client needs a NUMBER for before the customer
// has finished a build — dormer width buttons, interior finish buttons,
// foundation finish buttons, and every window catalog tile — computed off
// the real (possibly admin-overridden) tables, so the client never needs
// SELL itself to render a label. Porch prices are the shed's own current
// width/length at the 'standard' depth ladder, plus every finish tier at
// whatever depth is currently selected (the two moments the porch page
// actually shows a price for).
function computeOptionPrices(cfg) {
  const porchPartial = cfg.style === "gable" && porchIsPartialFor(cfg.porchLoc, cfg.porchDepth, cfg.porchLen, cfg.w, cfg.l);
  const encEat = cfg.style === "gable" && cfg.porchLoc !== "none" && cfg.porchDepth > 0 && !porchPartial
    ? (cfg.porchLoc === "front" ? { w: 0, l: cfg.porchDepth } : { w: cfg.porchDepth, l: 0 })
    : { w: 0, l: 0 };
  let encW = Math.max(6, cfg.w - encEat.w), encD = Math.max(6, cfg.l - encEat.l);
  /* A partial porch is a notch, not a strip: the area-billed lines below read
     encW * encD, so fold the notch into encD rather than teach each one. */
  if (porchPartial) {
    const notch = cfg.porchDepth * porchLenFtFor(cfg.porchLoc, cfg.porchDepth, cfg.porchLen, cfg.w, cfg.l);
    encD = Math.max(0, (encW * encD - notch) / encW);
  }

  const windows = Object.assign({}, SELL.windows);

  const interior = { drywall: interiorPrice("drywall", encW, encD, false, cfg.h), painted: interiorPrice("painted", encW, encD, false, cfg.h) };

  /* Flooring: the finished dollar amount for THIS shed, per tier, so the cards
     can show what the upgrade actually costs without the browser ever holding
     the $/sq ft rate — same treatment siding and wall height get. Enclosed
     area, so a porch deck is not billed as floor. */
  const flooring = {};
  SHED_FLOOR.forEach((t) => {
    flooring[t] = flooringPrice(t, encW * encD);
  });
  flooring.areaSqft = Math.round(encW * encD);

  const padSqft = Math.round(encW * encD);
  const foundationFinish = {
    plain: foundationFinishPrice("plain", 0),
    coated: foundationFinishPrice("coated", 0),
    broom: foundationFinishPrice("broom", padSqft)
  };

  // Depth buttons price at the shed's CURRENTLY selected finish tier (the
  // tier ladder itself is priced separately below, at the current depth) —
  // both pages read the same build, just holding a different dimension fixed.
  const curTier = cfg.porchTier || "standard";
  const maxPorchFront = Math.max(0, cfg.l - 6);
  const maxPorchSide = Math.max(0, cfg.w - 6);
  /* Depth buttons price at THIS porch's length: the whole wall for a
     full-length porch, porchLen for a partial one. */
  const lenFor = (loc) => porchLenFtFor(loc, 1, cfg.porchLoc === loc ? cfg.porchLen : 0, cfg.w, cfg.l);
  const partFor = (loc) => cfg.porchLoc === loc && porchPartial;
  const frontDepths = {};
  PORCH_DEPTHS_FT.filter((ft) => ft <= maxPorchFront).forEach((ft) => {
    const line = porchLineFor("front", ft, curTier, lenFor("front"), partFor("front"));
    if (line) frontDepths[ft] = line.price;
  });
  const sideDepths = {};
  PORCH_DEPTHS_FT.filter((ft) => ft <= maxPorchSide).forEach((ft) => {
    const line = porchLineFor("side", ft, "standard", lenFor("side"), partFor("side"));
    if (line) sideDepths[ft] = line.price;
  });
  const frontTiers = {};
  if (cfg.porchLoc === "front" && cfg.porchDepth > 0) {
    Object.keys(SELL.porchFrontSqft).forEach((tier) => {
      const line = porchLineFor("front", cfg.porchDepth, tier, lenFor("front"), partFor("front"));
      if (line) frontTiers[tier] = line.price;
    });
  }
  /* Length buttons: every whole-foot length from PORCH_MIN_LEN_FT up to the
     wall, priced at the CURRENT depth. The full-wall entry is keyed "full"
     so the client never has to know which number means "the whole wall". */
  const lengths = {};
  if ((cfg.porchLoc === "front" || cfg.porchLoc === "side") && cfg.porchDepth > 0) {
    const span = cfg.porchLoc === "front" ? cfg.w : cfg.l;
    const tier = cfg.porchLoc === "front" ? curTier : "standard";
    for (let n = PORCH_MIN_LEN_FT; n < span; n++) {
      const line = porchLineFor(cfg.porchLoc, cfg.porchDepth, tier, n, true);
      if (line) lengths[n] = line.price;
    }
    const full = porchLineFor(cfg.porchLoc, cfg.porchDepth, tier, span, false);
    if (full) lengths.full = full.price;
  }
  /* Decking, priced for THIS porch. The designer's deck buttons used to carry
     no price because there was no charge to carry; the charge moved here off
     the invisible finish tiers, so the buttons need the number. Every deck id
     is listed, including the free ones, so the client can show "included"
     rather than having to know which ids are free. */
  const porchDeck = {};
  if (cfg.porchLoc === "front" || cfg.porchLoc === "side") {
    const span = porchLenFtFor(cfg.porchLoc, cfg.porchDepth, cfg.porchLen, cfg.w, cfg.l);
    Object.keys(SELL.porchDeckSqft).forEach((id) => {
      const line = porchDeckLineFor(cfg.porchLoc, cfg.porchDepth, id, span);
      porchDeck[id] = line ? line.price : 0;
    });
  }

  const wallHeight = {};
  Object.keys(SELL.wallHeight).forEach((h) => {
    const rate = SELL.wallHeight[h];
    wallHeight[h] = rate > 0 ? rate * wallAreaFt(cfg.w, cfg.l, Number(h)) : 0;
  });

  // Add-ons list (Upgrades step): flat items pass the SELL.options.flat price
  // straight through; per-sqft items are computed against THIS shed's own
  // floor/roof/wall area, same as wallHeight above — the client never gets
  // handed the $/sqft rate itself, only what it comes to for this build.
  const ADDON_FLAT_KEYS = {
    shutters: "Shutters", flowerboxes: "Flowerboxes",
    skylight: "Skylight", stairs: "Stairs", statLadder: "Stationary Ladder", ramp: "Ramp",
    shedRemoval: "Shed Removal", concreteRemoval: "Concrete Removal",
    atticLadder: "Attic Pull-Down Ladder"
  };
  const ADDON_PERSQFT_KEYS = {
    houseWrap: "House Wrap", hurricaneTies: "Hurricane Ties"
  };
  const addons = {};
  Object.keys(ADDON_FLAT_KEYS).forEach((k) => { addons[k] = SELL.options.flat[ADDON_FLAT_KEYS[k]] || 0; });
  Object.keys(ADDON_PERSQFT_KEYS).forEach((k) => {
    addons[k] = sellPerSqft(ADDON_PERSQFT_KEYS[k], cfg.w, cfg.l, cfg.h);
  });
  // Insulation: enclosed room area (same as computePricing). Included in the
  // finish price when a finish is selected; designer shows it as included.
  addons.insulation = Math.round(insulationSell(encW, encD, cfg.h));
  addons.sprayFoam = Math.round(sellPerSqft("Spray Foam Insulation", encW, encD, cfg.h));
  // Finish price without the batt insulation, for when spray foam replaces it.
  interior.drywallNoIns = interiorPrice("drywall", encW, encD, true, cfg.h);
  interior.paintedNoIns = interiorPrice("painted", encW, encD, true, cfg.h);
  // Ridge vent: $/linear ft of the main ridge (the shed's length), 12 Oct 2026.
  { const rate = (SELL.options.perLinFt || {})["Roof Ridge Vent"];
    addons.ridgeVent = Math.ceil(Number(cfg.l) || 0) * (rate != null ? rate : 15); }
  // The global Grids add-on is gone (SP-45). Kept at 0 so an older designer
  // that still lists the row does not show a stale price.
  addons.grids = 0;
  addons.cupola = {
    black: SELL.options.flat['Cupola 16" Black Roof'] || 0,
    copper: SELL.options.flat['Cupola 16" Copper Roof'] || 0
  };

  // Siding upcharge, computed against THIS shed's own wall area — the
  // client used to hardcode the $/sqft rates straight into the Siding
  // step's markup (a rate table baked into served HTML, worse than an
  // option price). Now it's a dollar amount per siding choice, like wallHeight.
  const siding = {};
  Object.keys(SELL.siding).forEach((k) => {
    const rate = SELL.siding[k];
    siding[k] = rate > 0 ? rate * wallAreaFt(cfg.w, cfg.l, cfg.h) : 0;
  });

  // Electrical tiers are flat (no size dependency). "Standard" is retired
  // from the designer's own tier list (ShedPro's real packages are now just
  // Basic/Core/Essential — see gallery page) but stays priceable in
  // pricing.js/SELL.electrical so an old permalink or stored quote with
  // elec:'standard' still prices correctly; it's just not offered here any
  // more, so there's no reason to hand the client a price for it.
  const ELEC_MAP = { basic: "Basic", core: "Core", essential: "Essential" };
  const electrical = {};
  Object.keys(ELEC_MAP).forEach((k) => { electrical[k] = SELL.electrical[ELEC_MAP[k]] || 0; });

  // Shelving: rate × length, capped to the wall it's on — same as
  // computePricing's own SHELVES block. One {16, 24} pair per placed shelf
  // (index-matched to cfg.shelves) so the depth picker can show what
  // switching depth would cost THIS shelf at its own current length,
  // without the client ever holding the $/ft rate itself.
  const shelfRate16 = SELL.options.perLinFt['16" Deep Shelving'] || 0;
  const shelfRate24 = SELL.options.perLinFt['24" Deep Shelving'] || 0;
  const shelving = (cfg.shelves || []).map((sd) => {
    const wallLen = (sd.wall === "front" || sd.wall === "back") ? cfg.w : cfg.l;
    const lenFt = Math.min(sd.len || wallLen, wallLen);
    return { 16: lenFt * shelfRate16, 24: lenFt * shelfRate24 };
  });

  /* WHAT THE BAR LEDGE WOULD COST on each placed window, one entry per
     cfg.windows index, in dollars. Computed with the ledge forced ON so the
     On/Off control can price BOTH states — a tile that only knows the cost
     when the option is already selected cannot say what selecting it costs.
     A dollar amount per window, not the $/ft rate, for the same reason the
     shelving block above hands over amounts: the rate is ours. */
  const barLedge = (cfg.windows || []).map((wd) =>
    sellBarLedge(Object.assign({}, wd, { ledge: true })));

  return {
    /* The sizes the client is allowed to build, and the porch depths it may
       offer. Served rather than duplicated in the designer — see SHED_LIMITS
       and PORCH_DEPTHS_FT. */
    limits: Object.assign({ porchDepths: PORCH_DEPTHS_FT.slice(), porchMinLen: PORCH_MIN_LEN_FT }, SHED_LIMITS),
    dormers: Object.assign({}, SELL.dormers),
    windows: windows,
    barLedge: barLedge,
    doors: computeDoorPrices(),
    interior: interior,
    flooring: flooring,
    // 'gravel' isn't a flat SELL.foundation entry — it's tiered by THIS
    // shed's own footprint (gravelTiers), same as foundationFinish.broom
    // below is tiered by pad sqft. Computed fresh here so the tile always
    // shows what this exact build would actually be charged.
    /* pad is what the customer PAYS (list less the concrete promo), so a
       designer that knows nothing of the promo still shows the right figure;
       padList/padPromo let a newer one strike the list price through. */
    foundation: Object.assign({}, SELL.foundation, {
      gravel: gravelFoundationPrice(padSqft),
      pad: (Number(SELL.foundation.pad) || 0) - concretePromoAmount(SELL.foundation.pad),
      padList: Number(SELL.foundation.pad) || 0,
      padPromo: concretePromoAmount(SELL.foundation.pad),
      /* 6" pad upgrade for THIS size: $4.50 x the pad's sq ft, whole dollars. */
      pad6: pad6Amount(padSqft)
    }),
    /* Sprinkler relocation: the price of one head at each distance the
       designer offers (key = the most feet that price covers), plus the
       rule, for the line that says how it is worked out. */
    sprinkler: (function () {
      const sp = SELL.sprinkler || {};
      const byFt = {};
      for (let ft = Number(sp.includedFt) || 5; ft <= 25; ft += Number(sp.stepFt) || 2) byFt[ft] = sprinklerHeadPrice(ft);
      return { base: Number(sp.base) || 0, includedFt: Number(sp.includedFt) || 0,
               stepFt: Number(sp.stepFt) || 0, stepAmt: Number(sp.stepAmt) || 0, byFt: byFt };
    })(),
    foundationFinish: foundationFinish,
    wallHeight: wallHeight,
    siding: siding,
    electrical: electrical,
    shelving: shelving,
    addons: addons,
    porch: { frontDepths: frontDepths, sideDepths: sideDepths, frontTiers: frontTiers,
             deck: porchDeck, lengths: lengths }
  };
}

// Shared by /shed/quote and /shed/submit: validate the raw config, layer in
// whatever admin overrides are currently saved in D1, and price it. Both
// callers need the same "what would this build actually cost right now"
// answer — /shed/submit should never trust a client-supplied price or
// redline (the client can't compute either any more, and even if it could,
// a submitted quote's numbers need to be the real ones, not whatever the
// browser was told to send).
/* Layer the owner's saved pricing edits over the shipped defaults. Pulled out
   of computeQuoteResult because the read paths need it too: a quote being shown
   under current pricing has to use the same table a new quote would be priced
   from, or the dashboard's edits would apply to new quotes only. */
async function applySavedPricing(env) {
  const row = await env.DB.prepare("SELECT data FROM pricing_config WHERE id = 1").first();
  if (!row) return;
  let saved;
  try {
    saved = JSON.parse(row.data);
  } catch (e) {
    saved = null;
  }
  if (saved) applyPricingOverrides(saved);
}

async function computeQuoteResult(rawConfig, overrides, env, keepToday) {
  const cfg = validateShedConfig(rawConfig);

  await applySavedPricing(env);

  const opts = overrides && typeof overrides === "object" ? overrides : undefined;
  /* legacyPromo is ours, not a pricing override: kept out of computePricing. */
  const pOpts = opts && opts.legacyPromo ? Object.assign({}, opts, { legacyPromo: undefined }) : opts;
  const result = computePricing(cfg, pOpts);
  /* CASH DISCOUNT ON: this quote is priced at REGULAR (card) prices. The
     redline is stamped with the uplift (quoteLines scales every figure by it)
     and the total moves with it, so the designer, the stored quotedPrice and
     the quote document all read the same regular price. keepToday is for the
     one caller comparing against a price quoted before (the redline backfill). */
  const cd = keepToday ? { enabled: false } : cashDiscountSettings();
  if (cd.enabled && result && result.redline) {
    result.redline.cardUplift = cd.uplift;
    result.sheetCustomer = result.customer;
    /* Discounts at their sheet value (Nando, 12 Oct 2026): the regular lines
       are marked up and the pad promo is not, so the card price is the sheet
       price x (1 + uplift) plus the uplift on the promo it no longer scales.
       legacyPromo keeps the old uniform markup (a customer grandfathered on
       the treatment they were already quoted: see promoGrandfathered). */
    const legacy = opts && opts.legacyPromo;
    if (!legacy) result.redline.discountsAtSheet = true;
    const promo = legacy ? 0 : (Number(result.redline.foundPromo) || 0);
    result.customer = result.customer * (1 + cd.uplift) + promo * cd.uplift;
    result.cashDiscount = cd;
  }
  return { cfg, result };
}

/* Every money figure the designer's tiles show, at the regular (card) price
   when the cash discount is on, so a tile reading +$500 moves a regular-price
   total by $500 and not $485.44. Sizes, feet and the sprinkler rule's steps are
   not money and are left alone. */
const OPTION_PRICE_NOT_MONEY = { limits: 1, areaSqft: 1, includedFt: 1, stepFt: 1 };
function scaleOptionPrices(v, k, key) {
  if (key && OPTION_PRICE_NOT_MONEY[key]) return v;
  if (typeof v === "number") return Math.round(v * k * 100) / 100;
  if (Array.isArray(v)) return v.map((x) => scaleOptionPrices(x, k));
  if (v && typeof v === "object") {
    const out = {};
    Object.keys(v).forEach((kk) => { out[kk] = scaleOptionPrices(v[kk], k, kk); });
    return out;
  }
  return v;
}

async function handleShedQuote(request, env, origin) {
  const body = await request.json().catch(() => ({}));

  const url = new URL(request.url);
  const wantsRedline = url.searchParams.get("redline") === "1";

  /* Overrides move the price. They are a STAFF lever (margin target, mileage,
     diesel), so they are honoured only for a caller who proves it — the auth
     check used to gate the redline RESPONSE while the overrides had already
     been applied to the total above it, which meant an unauthenticated caller
     could post overrides:{marginTarget:0} and be quoted well under the real
     price. Nothing about the request identifies staff except the token. */
  const staff = await requireAuth(request, env);
  const overrides = staff ? body.overrides : undefined;

  let cfg, result;
  try {
    ({ cfg, result } = await computeQuoteResult(body.config, Object.assign({}, overrides || {}, { supplierLabels: true }), env));
  } catch (e) {
    return json({ error: "Could not price this build" }, 400, origin);
  }

  /* The 6" pad upgrade is not in the redline (on a quote it is an
     adjustment, see padupgrade.js), so the designer's total adds it here: the
     sheet price, marked up like every other line when card pricing is on. */
  const cd = result.cashDiscount;
  const pad6Sheet = cfg.pad6 ? pad6Amount(padSqftFor(cfg)) : 0;
  const pad6Shown = cd && cd.enabled ? pad6Sheet * (1 + cd.uplift) : pad6Sheet;
  if (pad6Sheet > 0) {
    result.customer += pad6Shown;
    if (result.sheetCustomer != null) result.sheetCustomer += pad6Sheet;
  }
  /* The designer shows regular prices and says so, with what paying any
     other way saves on THIS build (pre-tax, like the total it sits under).
     Staff (redline) see the same line the customer does. */
  const cashDiscount = cd && cd.enabled ? (() => {
    const cashTotal = result.sheetCustomer != null ? result.sheetCustomer : result.customer / (1 + cd.uplift);
    return { percentLabel: cashDiscountPctLabel(cd.uplift), cashTotal,
             saving: result.customer - cashTotal, disclosure: cashDiscountDisclosure(cd.uplift) };
  })() : null;

  if (wantsRedline) {
    if (!staff) return json({ error: "Unauthorized" }, 401, origin);
    return json(cashDiscount ? { total: result.customer, redline: result.redline, cashDiscount }
                             : { total: result.customer, redline: result.redline }, 200, origin);
  }

  if (cashDiscount) {
    return json({ total: result.customer, optionPrices: scaleOptionPrices(computeOptionPrices(cfg), 1 + cd.uplift),
                  cashDiscount }, 200, origin);
  }
  return json({ total: result.customer, optionPrices: computeOptionPrices(cfg) }, 200, origin);
}

// ---- /shed/design: short shareable links for a saved 3D design ----
// The designer used to build its own "share this design" link by encoding
// the ENTIRE config into the URL itself — every dimension, door, window,
// color, addon — which is why that link was enormous. This stores the
// config server-side under a short random code instead, so the link is just
// .../designer.html?d=<32 hex chars; legacy 8>. Works for ANY design, not only ones
// that have gone through /shed/submit — staff can hand a customer a link
// before they've filled out contact info at all.
// Lazily creates the table on first use — same reasoning as
// ensurePaymentsTable/ensureInstallsTable: avoids a manual D1 migration for
// a table that didn't exist when the DB was first set up.
async function ensureSavedDesignsTable(env) {
  await env.DB.prepare(
    `CREATE TABLE IF NOT EXISTS saved_designs (
      code TEXT PRIMARY KEY,
      config TEXT NOT NULL,
      contact_name TEXT,
      contact_email TEXT,
      contact_phone TEXT,
      created_at TEXT NOT NULL
    )`
  ).run();
}

// Random, not sequential — a saved design can carry the customer's name/
// email/phone (whatever the designer had on hand when it was saved), and a
// guessable code would let anyone page through other people's designs by
// incrementing it.
function randomDesignCode() {
  // 128 bits (32 hex). Old 8-hex codes already sent out still resolve.
  const b = new Uint8Array(16);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
}
function isDesignCode(code) {
  return /^[0-9a-f]{8}$|^[0-9a-f]{32}$/.test(code);
}

const DESIGNER_PAGE = "https://www.shedpro-utah.com/designer.html";

/* Pull an 8- or 32-hex short code out of a permalink, if it has one. */
function shortDesignCodeFrom(permalink) {
  const m = /[?&]d=([0-9a-f]{8}|[0-9a-f]{32})\b/i.exec(String(permalink || ""));
  return m ? m[1].toLowerCase() : null;
}

function designerShortUrl(code) {
  return DESIGNER_PAGE + "?d=" + code;
}

/* Insert a saved_designs row and return the new code. Caller must have
   already called ensureSavedDesignsTable. */
async function insertSavedDesign(env, config, contact) {
  const json = JSON.stringify(config).slice(0, 40000);
  const name = (contact && String(contact.name || "").slice(0, 200)) || null;
  const email = (contact && String(contact.email || "").slice(0, 200)) || null;
  const phone = (contact && String(contact.phone || "").slice(0, 60)) || null;
  let code = null;
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidate = randomDesignCode();
    const existing = await env.DB.prepare("SELECT 1 FROM saved_designs WHERE code = ?").bind(candidate).first();
    if (!existing) {
      code = candidate;
      break;
    }
  }
  if (!code) throw new Error("Could not generate a design code");
  await env.DB.prepare(
    "INSERT INTO saved_designs (code, config, contact_name, contact_email, contact_phone, created_at) VALUES (?,?,?,?,?,?)"
  )
    .bind(code, json, name, email, phone, new Date().toISOString())
    .run();
  return code;
}

/* Guarantee a short ?d= permalink whenever we have a config.
   Reuses an existing short code; otherwise mints a saved_designs row.
   Fails open: if the insert throws, the original permalink (long #d= or
   empty) is kept so the quote itself is never lost. */
async function ensureShortPermalink(env, config, permalink, contact) {
  const existing = shortDesignCodeFrom(permalink);
  if (existing) return designerShortUrl(existing);
  if (!config || typeof config !== "object") return permalink || null;
  try {
    await ensureSavedDesignsTable(env);
    const code = await insertSavedDesign(env, config, contact || {});
    return designerShortUrl(code);
  } catch (e) {
    console.error("ensureShortPermalink failed", e && e.stack ? e.stack : e);
    return permalink || null;
  }
}

async function handleSaveDesign(request, env, origin) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || !body.config) {
    return json({ error: "config required" }, 400, origin);
  }
  await ensureSavedDesignsTable(env);
  try {
    const code = await insertSavedDesign(env, body.config, body.contact || {});
    return json({ code }, 200, origin);
  } catch (e) {
    return json({ error: "Could not generate a code, try again" }, 500, origin);
  }
}

async function handleGetDesign(request, env, origin, code) {
  await ensureSavedDesignsTable(env);
  const row = await env.DB.prepare("SELECT config FROM saved_designs WHERE code = ?").bind(code).first();
  if (!row) return json({ error: "Not found" }, 404, origin);
  let config;
  try {
    config = JSON.parse(row.config);
  } catch (e) {
    return json({ error: "Corrupt saved design" }, 500, origin);
  }
  return json({ config }, 200, origin);
}

/* ===========================================================================
   GET /admin/dashboard — the screen the CRM opens on
   ===========================================================================
   One request, because this is the first thing loaded every morning and five
   round trips on a phone in a yard is five chances to be looking at a spinner.

   ?today=YYYY-MM-DD comes from the BROWSER. Everything here turns on which day
   it is, and the worker's day is not the shop's day for seven hours out of
   every twenty-four. The page knows; the worker does not; so the page says.
   An absent or unreadable value falls back to UTC's day rather than failing —
   a dashboard that refuses to load because of a query parameter is worse than
   one that is a few hours out overnight. */
async function handleDashboard(request, env, origin) {
  await ensureInstallsTable(env);
  await ensureSubmissionWonColumn(env);
  await ensureSubmissionAdjustColumns(env);
  await ensureInvoicesTable(env);
  await ensureCustomerTempColumns(env);
  await ensureCallsTable(env);

  const url = new URL(request.url);
  const nowMs = Date.now();
  const today = dashDay(url.searchParams.get("today")) || new Date(nowMs).toISOString().slice(0, 10);
  /* THE LATER OF THE TWO DAYS IT COULD BE. The shop is behind UTC, so a sale
     closed this evening is stamped tomorrow by the worker's clock and would
     fall outside a window that ended on the shop's today — the month's figures
     would quietly drop the last few hours of every day. Taking whichever day is
     further ahead costs one empty bar at worst. */
  const utcToday = new Date(nowMs).toISOString().slice(0, 10);
  const windowEnd = today >= utcToday ? today : utcToday;
  const month = monthToDate(today);
  const monthEnd = month && windowEnd > month.end ? windowEnd : (month && month.end);

  const [subRows, instRows, invRows, custRows] = await Promise.all([
    /* Every order that is still live, plus the dates the month's figures come
       from. Lost and superseded are excluded here rather than filtered later:
       a superseded order's price would otherwise be counted as sold. */
    env.DB.prepare(
      `SELECT s.id, s.details, s.status, s.created_at, s.won_at, s.effective_price,
              c.id AS customer_id, c.name AS customer_name
       FROM submissions s JOIN customers c ON s.customer_id = c.id
       WHERE s.status NOT IN ('superseded')
       ORDER BY s.created_at DESC`
    ).all(),
    env.DB.prepare(
      `SELECT i.id, i.submission_id, i.item, i.install_date, i.days, i.done_at,
              s.details, s.status AS order_status,
              c.id AS customer_id, c.name AS customer_name, c.city
       FROM installs i
       JOIN submissions s ON i.submission_id = s.id
       JOIN customers c ON s.customer_id = c.id
       WHERE s.status = 'won'
       ORDER BY i.install_date ASC, i.id ASC`
    ).all(),
    env.DB.prepare(
      `SELECT v.id, v.kind, v.amount, v.status, v.created_at, v.hosted_url, v.submission_id,
              c.id AS customer_id, c.name AS customer_name
       FROM invoices v JOIN customers c ON v.customer_id = c.id
       WHERE v.status != 'paid' AND v.status != 'void'
       ORDER BY v.created_at ASC`
    ).all(),
    /* The call list's raw material. last_call_at is what separates a lead
       nobody has rung from one that has been rung — a note is not a call. */
    env.DB.prepare(
      `SELECT c.id, c.name, c.phone, c.follow_up_at, c.created_at,
         (SELECT n.text FROM notes n WHERE n.customer_id = c.id
           ORDER BY n.created_at DESC LIMIT 1) AS latest_note,
         (SELECT s.status FROM submissions s WHERE s.customer_id = c.id
           ORDER BY s.created_at DESC LIMIT 1) AS latest_status,
         (SELECT s.created_at FROM submissions s WHERE s.customer_id = c.id
           ORDER BY s.created_at DESC LIMIT 1) AS latest_submission_at,
         (SELECT MAX(k.called_at) FROM calls k WHERE k.customer_id = c.id) AS last_call_at
       FROM customers c`
    ).all(),
  ]);

  const subs = subRows.results || [];
  const installs = instRows.results || [];
  const invoices = invRows.results || [];
  const customers = custRows.results || [];

  const detailsOf = (row) => {
    try { return JSON.parse(row.details) || {}; } catch (e) { return {}; }
  };
  const priceOf = (row, details) => {
    const n = row.effective_price != null ? Number(row.effective_price)
            : (details.quotedPrice != null ? Number(details.quotedPrice) : NaN);
    return Number.isFinite(n) ? n : 0;
  };

  /* ---- the four figures ------------------------------------------------ */
  const inMonth = (iso) => {
    const d = dashDay(iso);
    return !!(d && month && d >= month.start && d <= monthEnd);
  };

  const newLeadDates = subs.filter((s) => inMonth(s.created_at)).map((s) => s.created_at);
  const wonThisMonth = subs.filter((s) => s.status === "won" && inMonth(s.won_at));

  /* Sold, and nobody has put a date on it. The one figure here that is a job
     to do rather than a number to admire. */
  const booked = {};
  installs.forEach((i) => { booked[i.submission_id] = true; });
  const awaiting = subs.filter((s) => s.status === "won" && !booked[s.id]);

  const sum = (rows) => rows.reduce((t, r) => t + priceOf(r, detailsOf(r)), 0);

  const kpis = {
    newLeads: {
      count: newLeadDates.length,
      series: month ? daySeries(newLeadDates, month.start, monthEnd) : []
    },
    won: {
      count: wonThisMonth.length,
      amount: sum(wonThisMonth),
      series: month ? daySeries(wonThisMonth.map((s) => s.won_at), month.start, monthEnd) : []
    },
    awaiting: { count: awaiting.length, amount: sum(awaiting) },
    unpaid: {
      count: invoices.length,
      amount: invoices.reduce((t, v) => t + (Number(v.amount) || 0), 0)
    }
  };

  /* ---- the week -------------------------------------------------------- */
  const weekEnd = (() => {
    const d = new Date(today + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + 6);
    return d.toISOString().slice(0, 10);
  })();

  const week = stagesInWindow(installs, today, weekEnd).slice(0, 12).map((i) => {
    const details = detailsOf(i);
    return {
      id: i.id,
      submission_id: i.submission_id,
      customer_id: i.customer_id,
      customer_name: i.customer_name,
      item: i.item,
      label: STAGE_LABELS[i.item] || i.item,
      install_date: dashDay(i.install_date),
      days: i.days,
      done: !!i.done_at,
      summary: configSummary(details.config),
      city: i.city || "",
      image: renderThumb(details)
    };
  });

  /* ---- who to ring ------------------------------------------------------ */
  const followUps = pickFollowUps(customers, today, 6).map((f) => ({
    ...f,
    ago: f.urgent ? f.when : agoLabel(f.at, today, nowMs)
  }));

  /* ---- sold, no date yet ------------------------------------------------ */
  const ready = awaiting.slice(0, 6).map((s) => {
    const details = detailsOf(s);
    return {
      submission_id: s.id,
      customer_id: s.customer_id,
      customer_name: s.customer_name,
      summary: configSummary(details.config),
      amount: priceOf(s, details),
      image: renderThumb(details)
    };
  });

  /* ---- not paid --------------------------------------------------------- */
  const payments = invoices.slice(0, 6).map((v) => {
    const age = daysBetween(dashDay(v.created_at), today);
    return {
      id: v.id,
      customer_id: v.customer_id,
      customer_name: v.customer_name,
      submission_id: v.submission_id,
      kind: v.kind,
      amount: Number(v.amount) || 0,
      /* SENT, not overdue. Nothing records payment terms, so "8 days overdue"
         would be a number this CRM has no basis for. */
      sent_days: age === null ? null : Math.max(0, age),
      hosted_url: v.hosted_url || ""
    };
  });

  return json({ today, month, kpis, week, followUps, ready, payments }, 200, origin);
}

/* ===========================================================================
   THE CUSTOMER'S TRACKING PAGE — GET /track/:token
   ===========================================================================
   Public, because the point is that a customer can open it from a text message
   without an account. The token is the whole of the authorisation, so:

   - WON ORDERS ONLY. An order that is lost, superseded or still a quote goes
     dark rather than 404ing differently, so a token cannot be used to find out
     anything about an order that is not a live job. Same filter as the
     schedule page, same reason.
   - NO MONEY THAT IS NOT THEIRS TO SEE. redline is the shop's COST and never
     leaves the building; the customer's own quoted total does, because they
     already have it on their quote.
   - NO OTHER CUSTOMER, EVER. Everything is keyed off the one submission the
     token names.
   - RATE LIMITED, unlike the design endpoint, precisely because a token here
     is worth guessing at: 122 bits is not walkable, and a limit means nobody
     gets to try.

   What it does NOT include is deliberate: no address, no phone number, no
   note the shop wrote for itself. The customer knows their own address; what
   they do not need is their details read back to anyone holding the link. */
async function handleTrack(request, env, origin, token) {
  await ensureInstallsTable(env);
  await ensureSubmissionWonColumn(env);
  await ensureSubmissionAdjustColumns(env);

  const clean = String(token || "").trim();
  /* Shape-checked before it reaches the database: the minted token is 32 hex
     characters, so anything else is not a link this shop ever issued. Defence
     in depth rather than the guard itself — the lookup below finds nothing for
     a junk token anyway — so it is here to keep rubbish out of the query, not
     because anything depends on it. */
  if (!/^[0-9a-f]{32}$/.test(clean)) return json({ error: "Not found" }, 404, origin);

  const data = await trackPayload(env, null, clean);
  if (!data) return json({ error: "Not found" }, 404, origin);
  return json(data, 200, origin);
}
/* The tracker's data for one won order, by track token or by submission id.
   Shared by the public /track link and the customer portal. */
async function trackPayload(env, submissionId, token) {
  await ensureInstallsTable(env);
  await ensureSubmissionWonColumn(env);
  await ensureSubmissionAdjustColumns(env);
  const sub = await env.DB.prepare(
    `SELECT s.id, s.details, s.status, s.won_at, s.effective_price,
            s.adjustments, s.price_adjustment, s.adjustment_note,
            c.name AS customer_name
     FROM submissions s JOIN customers c ON s.customer_id = c.id
     WHERE ${token ? "s.track_token = ?" : "s.id = ?"}`
  ).bind(token || submissionId).first();
  if (!sub || sub.status !== "won") return null;

  const { results: installs } = await env.DB.prepare(
    `SELECT item, install_date, days, done_at FROM installs
     WHERE submission_id = ? ORDER BY install_date ASC, id ASC`
  ).bind(sub.id).all();
  const rows = installs || [];

  let details = {};
  try { details = JSON.parse(sub.details) || {}; } catch (e) {}

  /* First name only. The page greets them; it does not need to recite their
     full name to whoever is holding the link. */
  const firstName = String(sub.customer_name || "").trim().split(/\s+/)[0] || "";

  const total = sub.effective_price != null ? Number(sub.effective_price)
              : (details.quotedPrice != null ? Number(details.quotedPrice) : null);

  /* EVERY CUSTOMIZATION THEY CHOSE, PRICED — the same breakdown that is printed
     on their quote, from the same function, so the two documents can never
     disagree about what was bought.
     COPIED FIELD BY FIELD, not spread. quoteLines reads a redline — the shop's
     cost sheet — and today returns only sell-side numbers, so spreading it
     would not leak anything as it stands. The point is forward-looking: this is
     the one page a stranger holding a link can open, and naming the fields means
     a field added to that function later has to be added here on purpose rather
     than arriving on a customer's screen by itself. A test pins the response's
     top-level keys so that stays true. */
  const breakdown = details.redline ? quoteLines(details.redline, adjustmentsOf(sub)) : null;
  const line = (l) => ({
    label: String(l.label || ""),
    amount: Number(l.amt) || 0,
    /* What a package covers, where the quote spells it out — "Base Shed"
       and "Electrical" both carry one. */
    includes: Array.isArray(l.includes) ? l.includes.map(String) : null
  });
  const items = breakdown ? (breakdown.rows || []).map((r) => ({
    /* quoteLines prefixes its rows "Phase 1 — " for the invoice schedule. The
       tracker has its own four phases on the same screen, and two unrelated
       things both called a phase is the sort of thing a customer reads twice
       and then rings about. The number is dropped; the grouping stays. */
    label: String(r.label || "").replace(/^Phase \d+ \u2014 /, ""),
    /* With any plain price rise already in it (quoteLines foldAmt), as the
       quote shows it: a rise is never a line of its own (Nando, 9 Oct 2026). */
    amount: (Number(r.amt) || 0) + (Number(r.foldAmt) || 0),
    lines: (r.subLines || []).map(line)
  })) : [];

  /* CUSTOM WORK — ANYTHING AGREED THAT THE CONFIGURATOR HAS NO OPTION FOR.
     It is entered as an adjustment that ADDS to the price, with a note saying
     what it is, and quoteLines folds that into the subtotal without ever naming
     it. The itemised list then added up to less than the figure printed under
     it, with the one line explaining the difference dropped on the floor —
     which is the phone call this list exists to prevent.
     Anything that adds is something they are buying, so it gets a line.
     Anything that takes money off is a discount, and shows as one below. */
  const adjList = breakdown ? adjustmentsOf(sub) : [];
  /* percentBase: the subtotal less any travel surcharge (already a line in
     the Shed phase above), which is what a percentage is worked out on. */
  const preAdjust = breakdown ? Number(breakdown.percentBase != null ? breakdown.percentBase : breakdown.subtotal) || 0 : 0;
  const customLines = [];
  let discount = 0;
  adjList.forEach((a) => {
    if (!a || a.kind === "comp" || a.kind === "override" || a.kind === "travel" || a.kind === "upgrade") return;      // already inside their own phase rows
    const v = Number(a.value);
    if (!isFinite(v) || !v) return;
    /* A percentage is a share of the pre-adjustment subtotal, which is the
       figure quoteLines applies it to. */
    const amt = a.kind === "percent" ? preAdjust * (v / 100) : v;
    /* Added with no note saying what it buys: a plain price rise, already in
       the phase amounts above (Nando, 9 Oct 2026). */
    if (amt > 0 && !String(a.note || "").trim()) return;
    if (amt > 0) {
      customLines.push({
        /* The note is the only record of WHAT the money was for. With none
           there is still a line: a nameless charge a customer can see beats a
           silent one they cannot. */
        label: String(a.note || "").trim() || "Custom work",
        amount: amt,
        includes: null
      });
    } else {
      discount += -amt;
    }
  });
  if (customLines.length) {
    items.push({
      label: "Custom work for you",
      amount: customLines.reduce((t, l) => t + l.amount, 0),
      lines: customLines
    });
  }

  /* THINGS THROWN IN FREE, named rather than silently absent.
     A comp has already been taken off the phase row it belongs to, so it costs
     the arithmetic nothing — but it also disappeared, and the customer saw
     neither the item nor that it was a gift. Listed the way the quote lists
     them, as "Included" rather than as a discount line: "Cupola — Included" is
     something you gave them, where "Discount \u2212$600" reads as the price
     having been soft all along. */
  const included = breakdown
    ? Object.keys(compedMap(details.redline, adjList)).map(String)
    : [];

  return {
    order_id: sub.id,
    first_name: firstName,
    summary: configSummary(details.config),
    spec: buildSpecLines(details.config),
    items,
    included,
    /* Subtotal and tax so the itemised list visibly adds up to the figure they
       were quoted. */
    pricing: breakdown ? {
      subtotal: Number(breakdown.adjustedSubtotal != null
        ? breakdown.adjustedSubtotal : breakdown.subtotal) || 0,
      tax: Number(breakdown.tax) || 0,
      total: Number(breakdown.total) || 0,
      /* Pre-tax, and its own line rather than folded into a savings figure, so
         the lines above visibly subtract to the subtotal below. A customer with
         a calculator is the one who notices. */
      discount: discount > 0 ? discount : 0
    } : null,
    design_url: designLinkFor(details),
    total: Number.isFinite(total) ? total : null,
    phases: trackPhases(rows),
    complete: trackComplete(rows),
    changes: trackChangeWindow(rows),
    shop_email: shopEmail(env),
    shop_phone: shopPhone(env),
  };
}

/* ---- POST /track/:token/change: "can we change something?" ----------------
   The ONE thing a customer can write. It lands as a note on their own customer
   record, which is where the shop already looks, rather than as an email that
   needs a provider and a DNS record to exist.

   IT CHANGES NOTHING ABOUT THE ORDER. The build, the price and the dates are
   untouched — this is a message, and a person reads it and decides. A customer
   editing a won order directly is how a shed gets built to one spec and
   invoiced against another.

   Accepted even once the change window has shut, because "can you still fit a
   window in?" is a reasonable thing to ask late and a silent failure is not a
   reasonable answer. The note records when it arrived; the shop decides. */
async function handleTrackChange(request, env, origin, token) {
  await ensureSubmissionWonColumn(env);
  const clean = String(token || "").trim();
  if (!/^[0-9a-f]{32}$/.test(clean)) return json({ error: "Not found" }, 404, origin);

  const sub = await env.DB.prepare(
    `SELECT s.id, s.status, s.customer_id FROM submissions s WHERE s.track_token = ?`
  ).bind(clean).first();
  if (!sub || sub.status !== "won") return json({ error: "Not found" }, 404, origin);

  const body = await request.json().catch(() => ({}));
  /* Capped hard. This is an unauthenticated write, so the only defence against
     someone filling the notes table through it is the rate limit above and a
     length nobody can hide an essay in. */
  const text = String(body.text || "").trim().slice(0, 1000);
  if (!text) return json({ error: "a message is required" }, 400, origin);

  await env.DB.prepare(
    "INSERT INTO notes (customer_id, text, created_at) VALUES (?,?,?)"
  ).bind(sub.customer_id,
         "CHANGE REQUEST from the customer's tracking page (order #" + sub.id + "): " + text,
         new Date().toISOString()).run();

  return json({ ok: true }, 200, origin);
}

/* ---- POST /admin/submissions/:id/track-link -------------------------------
   The link to send the customer, minted on first ask.

   On demand rather than on the customer page's main read for two reasons: that
   read is the busiest in the CRM and should not be writing anything, and a
   token minted the moment anyone glanced at a customer would exist for orders
   that never became jobs. Won orders already have one from the status change —
   this is what covers the orders won before any of this existed. */
async function handleTrackLink(request, env, origin, submissionId) {
  await ensureSubmissionWonColumn(env);
  const sub = await env.DB.prepare("SELECT id, status FROM submissions WHERE id = ?")
    .bind(submissionId).first();
  if (!sub) return json({ error: "no such order" }, 404, origin);
  /* A link for an order that is not won would answer "Not found" when the
     customer opened it, which is worse than saying so now. */
  if (sub.status !== "won") {
    return json({ error: "only a won order has a tracking page" }, 409, origin);
  }
  const token = await ensureTrackToken(env, submissionId);
  if (!token) return json({ error: "could not issue a link" }, 500, origin);
  return json({ ok: true, url: trackUrlFor(env, token) }, 200, origin);
}

/* ---- POST /admin/submissions/:id/schedule-message ------------------------
   The "here is your build schedule" message for one won order: every booked
   stage in plain words with its date, the private tracking link, and an
   add-to-calendar link for each day at the customer's place.

   ONE SERVER FUNCTION ON PURPOSE. Today the CRM hands the result to the
   phone's text app, to email, or to the clipboard, so a person still presses
   Send. When Twilio is connected this is the function that will send it
   automatically: the words are already decided here, so only the delivery
   changes. It writes nothing except the tracking token (minted on first ask,
   the same as the Copy Tracking Link button). */
async function handleScheduleMessage(request, env, origin, submissionId) {
  await ensureSubmissionWonColumn(env);
  await ensureInstallsTable(env);
  const sub = await env.DB.prepare("SELECT id, status, customer_id FROM submissions WHERE id = ?")
    .bind(submissionId).first();
  if (!sub) return json({ error: "no such order" }, 404, origin);
  /* SELECT * so an older customers table without every address column still
     answers; fullAddress uses whichever parts are there. */
  const customer = (await env.DB.prepare("SELECT * FROM customers WHERE id = ?")
    .bind(sub.customer_id).first()) || {};
  if (sub.status !== "won") {
    return json({ error: "only a won order has a build schedule to send" }, 409, origin);
  }
  const { results } = await env.DB.prepare(
    "SELECT id, item, install_date, days, done_at FROM installs WHERE submission_id = ? ORDER BY install_date ASC, id ASC"
  ).bind(submissionId).all();
  if (!(results || []).length) {
    return json({ error: "no dates are booked yet. Plan the build first." }, 409, origin);
  }
  const token = await ensureTrackToken(env, submissionId);
  const trackUrl = token ? trackUrlFor(env, token) : null;
  const msg = scheduleMessage({
    firstName: String(customer.name || "").trim().split(/\s+/)[0] || "",
    installs: results,
    trackUrl,
    address: fullAddress(customer),
    shopPhone: shopPhone(env),
  });
  if (!msg.stages.length) {
    return json({ error: "no readable dates are booked yet. Plan the build first." }, 409, origin);
  }
  return json({
    ok: true,
    text: msg.text,
    subject: msg.subject,
    stages: msg.stages,
    calendar: msg.calendar,
    track_url: trackUrl,
    phone: customer.phone || null,
    email: customer.email || null,
  }, 200, origin);
}

// ============================================================================
// Potentia's own client CRM — /crm/*
//
// Separate from the /admin/* shed dashboard above in every way that matters:
// its own password, its own session scope, and — the part worth being loud
// about — its own DATABASE. Everything here reads and writes env.CRM_DB (the
// `potentia-crm` D1 database), never env.DB (`potentia-shed`, which belongs to
// the shed partner). Potentia's client list, revenue and notes are not rows in
// a client's database.
//
// That means every query below must use env.CRM_DB. A stray env.DB in this
// section would silently write Potentia's data into the shed's database, which
// is exactly what the split exists to prevent — worker/crm.test.mjs asserts the
// shed database ends up with none of these tables.
//
// Tables are created lazily on first use (same pattern as ensurePaymentsTable)
// so there's no migration to paste — worker/schema-crm.sql carries them too,
// for reference.
// ============================================================================

const CRM_STATUSES = ["lead", "contacted", "proposal", "building", "live", "paused", "lost"];
// Statuses that count as a paying client for MRR — a build in progress is
// already on its monthly plan, a paused or lost one is not.
const CRM_ACTIVE_STATUSES = ["building", "live"];
/* The packages a client can be on, and what a build of each one costs.

   `price` is the one-time build; `monthly` is the retainer that keeps the
   site hosted, patched and looked after. Both are INTERNAL. The public site quotes nothing — every plan on
   pricing.html says "Request Info", and the site's assistant is told in its
   system prompt never to state a figure. They live here, behind CRM auth,
   rather than in crm.html, because crm.html is a public file: anyone can read
   its source without logging in. Nothing that should not be on a billboard
   goes in a page.

   Written once here and served to the CRM pages, so a price change is one
   edit rather than a hunt through three files.

   The retired names stay in the list. A client who bought a 4-Page Gallery
   Site bought that, not a Tier 2, and rewriting their row would falsify the
   record of what they paid for. They are marked retired so the CRM can stop
   offering them for new work while still showing them on the clients who
   have one. */
/* `turnaround` is the build time, and it carries its CONDITION in the same
   string on purpose. "24-48 hours" on its own reads as a clock that starts
   when someone says yes; it starts when the last thing we are waiting on
   arrives, which for a gallery tier means the photos. Splitting the two into
   separate fields is how the condition gets dropped from one of the places
   this is rendered. null means quoted per job, not "no idea". */
const CRM_PACKAGE_LIST = [
  { key: "tier1", label: "Tier 1 — Home & Contact", price: 500, monthly: 20,
    turnaround: "As little as 24–48 hrs from completed form + payment" },
  { key: "tier2", label: "Tier 2 — Home, Gallery & Contact", price: 1200, monthly: 75,
    turnaround: "As little as 48–72 hrs from form, deposit + gallery photos" },
  { key: "tier3", label: "Tier 3 — Gallery + Scheduling", price: 1800, monthly: 150,
    turnaround: "As little as 48–72 hrs from form, deposit + gallery photos" },
  /* `from: true` means the figure is a FLOOR, not the price. A CRM build is
     scoped per business and starts here; quoting exactly 2000 because the box
     was filled in with 2000 is the mistake this flag exists to prevent, so
     the CRM says "from" next to it rather than showing it as a price. */
  { key: "crm", label: "Custom CRM", price: 2000, monthly: 250, from: true,
    turnaround: "Scoped per build" },
  { key: "platform", label: "Sales Platform", price: 5000, monthly: 350, from: true,
    seatsIncluded: 2, perSeat: 50, perSeatFrom: true,
    turnaround: "Scoped per build" },
  { key: "custom", label: "Custom", price: null, monthly: null },
  { key: "foundation", label: "Foundation", price: null, retired: true },
  { key: "booking", label: "Booking", price: null, retired: true },
  { key: "gallery", label: "Gallery", price: null, retired: true },
  { key: "operator", label: "Operator", price: null, retired: true }
];
const CRM_PACKAGES = [""].concat(CRM_PACKAGE_LIST.map((p) => p.key));
const CRM_SOURCES = ["", "website", "referral", "instagram", "facebook", "google", "outreach", "repeat", "other"];
const CRM_PAYMENT_METHODS = ["cash", "check", "venmo", "zelle", "card", "stripe", "paypal", "invoice", "other"];
// What a payment was for. Keeps a $150/mo retainer from being read as another
// build fee when totalling what a client has actually paid.
const CRM_PAYMENT_KINDS = ["build", "monthly", "addon", "other"];

const crmTablesReady = new WeakSet();
async function ensureCrmTables(env) {
  const binding = env.CRM_DB;
  if (!binding) return;
  if (crmTablesReady.has(binding)) return;
  await env.CRM_DB.batch([
    env.CRM_DB.prepare(
      `CREATE TABLE IF NOT EXISTS clients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        business_name TEXT,
        contact_name TEXT,
        email TEXT,
        phone TEXT,
        website_url TEXT,
        package TEXT,
        status TEXT NOT NULL DEFAULT 'lead',
        source TEXT,
        service TEXT,
        message TEXT,
        build_fee REAL,
        monthly_fee REAL,
        domain TEXT,
        domain_renews_at TEXT,
        launched_at TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`
    ),
    env.CRM_DB.prepare(
      `CREATE TABLE IF NOT EXISTS client_notes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        client_id INTEGER NOT NULL,
        text TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`
    ),
    env.CRM_DB.prepare(
      `CREATE TABLE IF NOT EXISTS client_payments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        client_id INTEGER NOT NULL,
        amount REAL NOT NULL,
        method TEXT NOT NULL,
        kind TEXT NOT NULL DEFAULT 'build',
        note TEXT,
        paid_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`
    ),
    env.CRM_DB.prepare(
      `CREATE TABLE IF NOT EXISTS client_calls (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        client_id INTEGER NOT NULL,
        direction TEXT NOT NULL,
        outcome TEXT NOT NULL,
        duration_min REAL,
        notes TEXT,
        logged_by TEXT,
        called_at TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`
    ),
    env.CRM_DB.prepare(
      `CREATE TABLE IF NOT EXISTS client_tasks (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        client_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        due_date TEXT,
        done INTEGER NOT NULL DEFAULT 0,
        done_at TEXT,
        created_at TEXT NOT NULL
      )`
    ),
    env.CRM_DB.prepare(
      /* The contractor intake sheet, kept whole as the JSON it arrived as.
         46 fields and growing, and most of them have nowhere to live on the
         clients row - flattening them into columns would mean a migration
         every time the form gains a question. Stored per submission rather
         than per client on purpose: a client who fills it in twice has
         changed their mind about something, and which answers came first is
         worth being able to see. */
      `CREATE TABLE IF NOT EXISTS client_intake (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        client_id INTEGER NOT NULL,
        payload TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`
    ),
    /* PROJECT PHOTOS, one row per photo rather than an array inside payload.
       A sheet with ten photos in one column is a multi-megabyte row that has
       to be read in full every time anyone opens the client, just to see the
       answers. Separate rows mean the sheet loads at the size it always did
       and a photo is fetched only when it is looked at.

       The bytes live in D1 as a data URL. Not because that is how image
       storage should work - R2 is - but because R2 needs a bucket and a
       binding added in the dashboard, and this Worker is deployed by pasting
       a bundle, so a feature that depends on new plumbing is a feature that
       does not work until someone does the plumbing. The form downsizes to
       roughly 150KB a photo, so ten is about 1.5MB per sheet: fine for an
       onboarding form filled in a handful of times a month, and the obvious
       thing to move to R2 if that ever stops being true. */
    env.CRM_DB.prepare(
      `CREATE TABLE IF NOT EXISTS client_intake_photos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        intake_id INTEGER NOT NULL,
        client_id INTEGER NOT NULL,
        idx INTEGER NOT NULL,
        mime TEXT,
        caption TEXT,
        data TEXT NOT NULL,
        bytes INTEGER,
        created_at TEXT NOT NULL
      )`
    )
  ]);

  /* Its own statement, not part of the batch above. An index cannot be
     PREPARED until the table it names exists, and a batch may prepare every
     statement before running any of them. */
  await env.CRM_DB.prepare(
    "CREATE INDEX IF NOT EXISTS idx_intake_photos_intake ON client_intake_photos (intake_id)"
  ).run();

  /* CREATE TABLE IF NOT EXISTS does nothing to a table that already exists,
     so anything added after the first deploy has to be an ALTER. D1 has no
     "ADD COLUMN IF NOT EXISTS" and a duplicate ADD throws, so read the table
     and add only what is missing. */
  for (const [table, cols] of [
    ["clients", [["owner", "TEXT"], ["owner_since", "TEXT"], ["priority", "TEXT"], ["replied_at", "TEXT"]]],
    ["client_calls", [["logged_by", "TEXT"]]],
    /* The deposit sits on the SHEET, not on the client. A client can send a
       second sheet for a second project, and "did we get paid" is a question
       about a project. deposit_received is 0/1 rather than a timestamp alone
       so that "marked, then un-marked" is distinguishable from "never
       marked" - someone will tick it by mistake. */
    ["client_intake", [["deposit_received", "INTEGER"], ["deposit_received_at", "TEXT"],
                       ["deposit_amount", "REAL"], ["deposit_note", "TEXT"],
                       ["deposit_marked_by", "TEXT"]]]
  ]) {
    const have = await env.CRM_DB.prepare(`PRAGMA table_info(${table})`).all();
    const names = (have.results || []).map((r) => r.name);
    for (const [name, decl] of cols) {
      if (names.indexOf(name) === -1) {
        await env.CRM_DB.prepare(`ALTER TABLE ${table} ADD COLUMN ${name} ${decl}`).run();
      }
    }
  }

  await env.CRM_DB.prepare("CREATE INDEX IF NOT EXISTS idx_clients_email ON clients(email)").run();
  await env.CRM_DB.prepare("CREATE INDEX IF NOT EXISTS idx_clients_priority ON clients(priority)").run();

  crmTablesReady.add(binding);
}

function crmStr(v, max) {
  if (v == null) return null;
  const s = String(v).trim().slice(0, max);
  return s === "" ? null : s;
}
function crmMoney(v) {
  if (v === "" || v == null) return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}
function crmEnum(v, allowed, fallback) {
  const s = v == null ? "" : String(v).toLowerCase().trim();
  return allowed.includes(s) ? s : fallback;
}
// Accepts a plain YYYY-MM-DD from a date input, and tolerates a full ISO
// timestamp by keeping just the date part. Anything else becomes null rather
// than a string that would sort strangely against the others.
function crmDate(v) {
  if (!v) return null;
  const s = String(v).trim().slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : null;
}

// ---- POST /crm/login ----
// CRM_PASSWORD only — deliberately no fall back to ADMIN_PASSWORD. The shed
// partner knows that one, and it must not open Potentia's client list. Until
// the secret is set this endpoint refuses every attempt, which is the safe
// direction to fail in: the CRM stays shut rather than quietly answering to
// the partner's password.
async function handleCrmLogin(request, env, origin) {
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return json({ error: "Invalid JSON" }, 400, origin);
  }
  const password = typeof body.password === "string" ? body.password : "";
  if (!env.CRM_PASSWORD || !sessionSecret(env, "crm")) {
    return json({ error: "CRM password not configured" }, 503, origin);
  }
  if (!timingSafeEqual(password, env.CRM_PASSWORD)) {
    return json({ error: "Invalid credentials" }, 401, origin);
  }
  const token = await issueSession(env, "crm");
  if (!token) return json({ error: "CRM password not configured" }, 503, origin);
  return json({ token }, 200, origin);
}

// ---- GET /crm/clients — the whole list plus the headline numbers ----
async function handleCrmListClients(request, env, origin) {
  await ensureCrmTables(env);
  // One pass per side table (joined back on client_id) instead of six
  // correlated subqueries per client row: the side tables have no client_id
  // index, so the per-row form re-scanned them for every client. The cap is
  // well above the client count so older leads are not silently dropped.
  const { results } = await env.CRM_DB.prepare(
    `SELECT c.*,
       ln.text AS latest_note,
       ln.created_at AS latest_note_at,
       lc.latest_call_at AS latest_call_at,
       COALESCE(ot.open_tasks, 0) AS open_tasks,
       ot.next_due AS next_due,
       COALESCE(pp.collected, 0) AS collected
     FROM clients c
     LEFT JOIN (
       SELECT client_id, text, created_at FROM (
         SELECT n.client_id, n.text, n.created_at,
                ROW_NUMBER() OVER (PARTITION BY n.client_id ORDER BY n.created_at DESC) AS rn
         FROM client_notes n
       ) WHERE rn = 1
     ) ln ON ln.client_id = c.id
     LEFT JOIN (
       SELECT client_id, MAX(called_at) AS latest_call_at FROM client_calls GROUP BY client_id
     ) lc ON lc.client_id = c.id
     LEFT JOIN (
       SELECT client_id, COUNT(*) AS open_tasks, MIN(due_date) AS next_due
       FROM client_tasks WHERE done = 0 GROUP BY client_id
     ) ot ON ot.client_id = c.id
     LEFT JOIN (
       SELECT client_id, SUM(amount) AS collected FROM client_payments GROUP BY client_id
     ) pp ON pp.client_id = c.id
     ORDER BY CASE WHEN lower(c.priority) = 'hot' THEN 0 ELSE 1 END,
              c.replied_at DESC,
              c.updated_at DESC
     LIMIT 5000`
  ).all();

  const activeList = CRM_ACTIVE_STATUSES.map((s) => `'${s}'`).join(",");
  const mrrRow = await env.CRM_DB.prepare(
    `SELECT COALESCE(SUM(monthly_fee), 0) AS mrr, COUNT(*) AS active
     FROM clients WHERE status IN (${activeList}) AND monthly_fee IS NOT NULL`
  ).first();
  const activeRow = await env.CRM_DB.prepare(
    `SELECT COUNT(*) AS n FROM clients WHERE status IN (${activeList})`
  ).first();
  const leadRow = await env.CRM_DB.prepare("SELECT COUNT(*) AS n FROM clients WHERE status = 'lead'").first();

  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const collectedRow = await env.CRM_DB.prepare(
    "SELECT COALESCE(SUM(amount), 0) AS total FROM client_payments WHERE paid_at >= ?"
  )
    .bind(cutoff)
    .first();

  return json(
    {
      clients: results,
      stats: {
        mrr: mrrRow ? mrrRow.mrr : 0,
        active_clients: activeRow ? activeRow.n : 0,
        open_leads: leadRow ? leadRow.n : 0,
        collected_30d: collectedRow ? collectedRow.total : 0
      }
    },
    200,
    origin
  );
}

// Field whitelist shared by create and update — anything not listed here can't
// be written from the browser, so a stray key in a POST body can't reach a
// column it has no business touching.
function crmClientFields(body) {
  return {
    business_name: crmStr(body.business_name, 160),
    contact_name: crmStr(body.contact_name, 120),
    email: crmStr(body.email, 200),
    phone: crmStr(body.phone, 40),
    website_url: crmStr(body.website_url, 300),
    package: crmEnum(body.package, CRM_PACKAGES, "") || null,
    status: crmEnum(body.status, CRM_STATUSES, "lead"),
    source: crmEnum(body.source, CRM_SOURCES, "") || null,
    service: crmStr(body.service, 120),
    message: crmStr(body.message, 5000),
    build_fee: crmMoney(body.build_fee),
    monthly_fee: crmMoney(body.monthly_fee),
    domain: crmStr(body.domain, 200),
    domain_renews_at: crmDate(body.domain_renews_at),
    launched_at: crmDate(body.launched_at)
  };
}
const CRM_CLIENT_COLUMNS = [
  "business_name", "contact_name", "email", "phone", "website_url", "package",
  "status", "source", "service", "message", "build_fee", "monthly_fee",
  "domain", "domain_renews_at", "launched_at"
];

// ---- POST /crm/clients ----
async function handleCrmCreateClient(request, env, origin) {
  await ensureCrmTables(env);
  const body = await request.json().catch(() => ({}));
  const f = crmClientFields(body);
  if (!f.business_name && !f.contact_name && !f.email) {
    return json({ error: "Give the client at least a name or an email" }, 400, origin);
  }
  const now = new Date().toISOString();
  const res = await env.CRM_DB.prepare(
    `INSERT INTO clients (${CRM_CLIENT_COLUMNS.join(", ")}, created_at, updated_at)
     VALUES (${CRM_CLIENT_COLUMNS.map(() => "?").join(",")},?,?)`
  )
    .bind(...CRM_CLIENT_COLUMNS.map((k) => f[k]), now, now)
    .run();
  return json({ ok: true, id: res.meta.last_row_id }, 200, origin);
}

// ---- GET /crm/clients/:id ----
async function handleCrmGetClient(request, env, origin, id) {
  await ensureCrmTables(env);
  const client = await env.CRM_DB.prepare("SELECT * FROM clients WHERE id = ?").bind(id).first();
  if (!client) return json({ error: "Not found" }, 404, origin);

  const { results: notes } = await env.CRM_DB.prepare(
    "SELECT id, text, created_at FROM client_notes WHERE client_id = ? ORDER BY created_at DESC"
  )
    .bind(id)
    .all();
  const { results: payments } = await env.CRM_DB.prepare(
    "SELECT id, amount, method, kind, note, paid_at, created_at FROM client_payments WHERE client_id = ? ORDER BY paid_at DESC, id DESC"
  )
    .bind(id)
    .all();
  // Open work first and by due date, because that's the order it gets done in;
  // finished items fall to the bottom as a record.
  const { results: tasks } = await env.CRM_DB.prepare(
    `SELECT id, title, due_date, done, done_at, created_at FROM client_tasks
     WHERE client_id = ?
     ORDER BY done ASC, (due_date IS NULL) ASC, due_date ASC, id DESC`
  )
    .bind(id)
    .all();
  const { results: calls } = await env.CRM_DB.prepare(
    "SELECT id, direction, outcome, duration_min, notes, logged_by, called_at, created_at FROM client_calls WHERE client_id = ? ORDER BY called_at DESC, id DESC"
  )
    .bind(id)
    .all();

  return json({ client, notes, payments, tasks, calls }, 200, origin);
}

// ---- POST /crm/clients/:id — update (POST, not PATCH: the CORS allow-list
// above only advertises GET/POST/DELETE) ----
async function handleCrmUpdateClient(request, env, origin, id) {
  await ensureCrmTables(env);
  const existing = await env.CRM_DB.prepare("SELECT id FROM clients WHERE id = ?").bind(id).first();
  if (!existing) return json({ error: "Not found" }, 404, origin);

  const body = await request.json().catch(() => ({}));
  // A status-only change (the dropdown on the list page) shouldn't have to
  // resend every other field and risk blanking them.
  if (Object.keys(body).length === 1 && typeof body.status === "string") {
    const status = crmEnum(body.status, CRM_STATUSES, null);
    if (!status) return json({ error: "Invalid status" }, 400, origin);
    await env.CRM_DB.prepare("UPDATE clients SET status = ?, updated_at = ? WHERE id = ?")
      .bind(status, new Date().toISOString(), id)
      .run();
    return json({ ok: true }, 200, origin);
  }

  const f = crmClientFields(body);
  await env.CRM_DB.prepare(
    `UPDATE clients SET ${CRM_CLIENT_COLUMNS.map((k) => k + " = ?").join(", ")}, updated_at = ? WHERE id = ?`
  )
    .bind(...CRM_CLIENT_COLUMNS.map((k) => f[k]), new Date().toISOString(), id)
    .run();
  return json({ ok: true }, 200, origin);
}

// ---- DELETE /crm/clients/:id — removes the client and everything hanging off
// them. The UI makes you type the client's name first.
async function handleCrmDeleteClient(request, env, origin, id) {
  await ensureCrmTables(env);
  const existing = await env.CRM_DB.prepare("SELECT id FROM clients WHERE id = ?").bind(id).first();
  if (!existing) return json({ error: "Not found" }, 404, origin);
  await env.CRM_DB.batch([
    env.CRM_DB.prepare("DELETE FROM client_notes WHERE client_id = ?").bind(id),
    env.CRM_DB.prepare("DELETE FROM client_payments WHERE client_id = ?").bind(id),
    env.CRM_DB.prepare("DELETE FROM client_tasks WHERE client_id = ?").bind(id),
    env.CRM_DB.prepare("DELETE FROM client_calls WHERE client_id = ?").bind(id),
    env.CRM_DB.prepare("DELETE FROM clients WHERE id = ?").bind(id)
  ]);
  return json({ ok: true }, 200, origin);
}

// Every child write touches the parent's updated_at so the list page's
// "last activity" ordering reflects notes and payments, not just edits.
async function touchClient(env, id) {
  await env.CRM_DB.prepare("UPDATE clients SET updated_at = ? WHERE id = ?")
    .bind(new Date().toISOString(), id)
    .run();
}

// ---- notes ----
async function handleCrmAddNote(request, env, origin, clientId) {
  await ensureCrmTables(env);
  const body = await request.json().catch(() => ({}));
  const text = String(body.text || "").trim().slice(0, 4000);
  if (!text) return json({ error: "text required" }, 400, origin);
  const now = new Date().toISOString();
  const res = await env.CRM_DB.prepare("INSERT INTO client_notes (client_id, text, created_at) VALUES (?,?,?)")
    .bind(clientId, text, now)
    .run();
  await touchClient(env, clientId);
  return json({ ok: true, id: res.meta.last_row_id, created_at: now }, 200, origin);
}
async function handleCrmDeleteNote(request, env, origin, id) {
  await ensureCrmTables(env);
  await env.CRM_DB.prepare("DELETE FROM client_notes WHERE id = ?").bind(id).run();
  return json({ ok: true }, 200, origin);
}

// ---- payments ----
async function handleCrmAddPayment(request, env, origin, clientId) {
  await ensureCrmTables(env);
  const body = await request.json().catch(() => ({}));
  const amount = Number(body.amount);
  const method = crmEnum(body.method, CRM_PAYMENT_METHODS, null);
  const kind = crmEnum(body.kind, CRM_PAYMENT_KINDS, "build");
  const note = crmStr(body.note, 500);
  const paidAt = crmDate(body.paid_at) || new Date().toISOString().slice(0, 10);
  if (!Number.isFinite(amount) || amount <= 0) return json({ error: "valid amount required" }, 400, origin);
  if (!method) return json({ error: "valid method required" }, 400, origin);

  const now = new Date().toISOString();
  const res = await env.CRM_DB.prepare(
    "INSERT INTO client_payments (client_id, amount, method, kind, note, paid_at, created_at) VALUES (?,?,?,?,?,?,?)"
  )
    .bind(clientId, Math.round(amount * 100) / 100, method, kind, note, paidAt, now)
    .run();
  await touchClient(env, clientId);
  return json({ ok: true, id: res.meta.last_row_id }, 200, origin);
}
async function handleCrmDeletePayment(request, env, origin, id) {
  await ensureCrmTables(env);
  await env.CRM_DB.prepare("DELETE FROM client_payments WHERE id = ?").bind(id).run();
  return json({ ok: true }, 200, origin);
}

// ---- tasks: the running list of edit requests / to-dos per client ----
async function handleCrmAddTask(request, env, origin, clientId) {
  await ensureCrmTables(env);
  const body = await request.json().catch(() => ({}));
  const title = String(body.title || "").trim().slice(0, 300);
  if (!title) return json({ error: "title required" }, 400, origin);
  const now = new Date().toISOString();
  const res = await env.CRM_DB.prepare(
    "INSERT INTO client_tasks (client_id, title, due_date, done, done_at, created_at) VALUES (?,?,?,0,NULL,?)"
  )
    .bind(clientId, title, crmDate(body.due_date), now)
    .run();
  await touchClient(env, clientId);
  return json({ ok: true, id: res.meta.last_row_id }, 200, origin);
}
async function handleCrmToggleTask(request, env, origin, id) {
  await ensureCrmTables(env);
  const task = await env.CRM_DB.prepare("SELECT id, client_id, done FROM client_tasks WHERE id = ?").bind(id).first();
  if (!task) return json({ error: "Not found" }, 404, origin);
  const body = await request.json().catch(() => ({}));
  const done = typeof body.done === "boolean" ? body.done : !task.done;
  await env.CRM_DB.prepare("UPDATE client_tasks SET done = ?, done_at = ? WHERE id = ?")
    .bind(done ? 1 : 0, done ? new Date().toISOString() : null, id)
    .run();
  await touchClient(env, task.client_id);
  return json({ ok: true, done: done }, 200, origin);
}
async function handleCrmDeleteTask(request, env, origin, id) {
  await ensureCrmTables(env);
  await env.CRM_DB.prepare("DELETE FROM client_tasks WHERE id = ?").bind(id).run();
  return json({ ok: true }, 200, origin);
}


// ---- GET /crm/analytics — Potentia's own won-clients data ----
// "Won" for an agency is a signed client, so it maps to the stages where work
// is actually happening or live. Paused and lost are excluded: a paused client
// was won once but isn't revenue now, and folding them in would flatter the
// numbers.
const CRM_WON_STATUSES = ["building", "live"];

async function handleCrmAnalytics(request, env, origin) {
  await ensureCrmTables(env);
  const { results: clients } = await env.CRM_DB.prepare(
    "SELECT id, status, source, package, build_fee, monthly_fee, launched_at, created_at FROM clients LIMIT 2000"
  ).all();
  const { results: payments } = await env.CRM_DB.prepare(
    "SELECT amount, kind, paid_at FROM client_payments LIMIT 5000"
  ).all();

  const byStatus = {};
  const wonBySource = {};
  const allBySource = {};
  const wonByPackage = {};
  const wonByMonth = {};
  const buildFees = [];
  let wonCount = 0, wonBuild = 0, mrr = 0, lostCount = 0;

  for (const c of clients) {
    const status = c.status || "lead";
    byStatus[status] = (byStatus[status] || 0) + 1;
    const source = c.source || "unknown";
    allBySource[source] = (allBySource[source] || 0) + 1;
    if (status === "lost") lostCount++;

    if (CRM_WON_STATUSES.indexOf(status) !== -1) {
      wonCount++;
      wonBySource[source] = (wonBySource[source] || 0) + 1;
      if (c.package) wonByPackage[c.package] = (wonByPackage[c.package] || 0) + 1;
      if (c.build_fee != null) { wonBuild += Number(c.build_fee); buildFees.push(Number(c.build_fee)); }
      if (c.monthly_fee != null) mrr += Number(c.monthly_fee);
      // Launch date is the closest thing to a "won on" date the CRM records.
      // Clients still building have none yet, so they are counted but not
      // placed on the timeline rather than being dated by their signup.
      if (c.launched_at) {
        const m = String(c.launched_at).slice(0, 7);
        wonByMonth[m] = (wonByMonth[m] || 0) + 1;
      }
    }
  }

  let collected = 0, collectedBuild = 0, collectedMonthly = 0;
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  let collected30 = 0;
  for (const p of payments) {
    const amt = Number(p.amount || 0);
    collected += amt;
    if (p.kind === "monthly") collectedMonthly += amt;
    if (p.kind === "build") collectedBuild += amt;
    if (String(p.paid_at || "") >= cutoff) collected30 += amt;
  }

  buildFees.sort((a, b) => a - b);
  const decided = wonCount + lostCount;

  return json(
    {
      totalClients: clients.length,
      byStatus,
      won: {
        count: wonCount,
        buildRevenue: Math.round(wonBuild),
        mrr: Math.round(mrr),
        // What the retainers are worth over a year, alongside the one-time
        // build work. The two are different kinds of money and are kept apart.
        annualisedRecurring: Math.round(mrr * 12),
        avgBuildFee: buildFees.length ? Math.round(wonBuild / buildFees.length) : null,
        medianBuildFee: buildFees.length ? buildFees[Math.floor(buildFees.length / 2)] : null,
        winRatePct: decided ? Math.round((wonCount / decided) * 1000) / 10 : null,
        decided,
        lostCount,
        bySource: wonBySource,
        allBySource,
        byPackage: wonByPackage,
        byMonth: wonByMonth,
        // Build fee agreed vs build money actually in the bank.
        buildOutstanding: Math.round(Math.max(0, wonBuild - collectedBuild))
      },
      collected: {
        allTime: Math.round(collected),
        build: Math.round(collectedBuild),
        monthly: Math.round(collectedMonthly),
        last30: Math.round(collected30)
      }
    },
    200,
    origin
  );
}

// ---- client call log ----
// Same shape as the shed side's calls table, logged by hand for the same
// reason: what was said and what happens next is the part worth keeping, and
// no phone system knows it.
async function handleCrmAddCall(request, env, origin, clientId) {
  await ensureCrmTables(env);
  const body = await request.json().catch(() => ({}));
  const direction = crmEnum(body.direction, CALL_DIRECTIONS, null);
  const outcome = crmEnum(body.outcome, CALL_OUTCOMES, null);
  if (!direction) return json({ error: "valid direction required" }, 400, origin);
  if (!outcome) return json({ error: "valid outcome required" }, 400, origin);

  const durationRaw = Number(body.duration_min);
  const duration = Number.isFinite(durationRaw) && durationRaw > 0 ? Math.min(durationRaw, 600) : null;
  const notes = crmStr(body.notes, 2000);
  const loggedBy = crmStr(body.logged_by, 60);
  const calledAt = body.called_at ? String(body.called_at).slice(0, 40) : new Date().toISOString();

  const now = new Date().toISOString();
  const res = await env.CRM_DB.prepare(
    "INSERT INTO client_calls (client_id, direction, outcome, duration_min, notes, logged_by, called_at, created_at) VALUES (?,?,?,?,?,?,?,?)"
  )
    .bind(clientId, direction, outcome, duration, notes, loggedBy, calledAt, now)
    .run();

  /* Whoever gets the customer on the phone owns the lead. Voicemail and
     no-answer are not contact — you can leave five of those and have spoken
     to nobody — so they claim nothing. And it is FIRST contact: this only
     ever writes into an empty owner, so a later caller opening the record
     cannot take a lead off the person who actually earned it. */
  const claimed = await claimLead(env, clientId, loggedBy, outcome);

  await touchClient(env, clientId);
  return json({ ok: true, id: res.meta.last_row_id, claimed_by: claimed }, 200, origin);
}

const CONTACT_OUTCOMES = ["connected", "callback"];

async function claimLead(env, clientId, loggedBy, outcome) {
  if (!loggedBy || CONTACT_OUTCOMES.indexOf(outcome) === -1) return null;
  const res = await env.CRM_DB.prepare(
    `UPDATE clients SET owner = ?, owner_since = ?
      WHERE id = ? AND (owner IS NULL OR owner = '')`
  ).bind(loggedBy, new Date().toISOString(), clientId).run();
  return res && res.meta && res.meta.changes ? loggedBy : null;
}

async function handleCrmDeleteCall(request, env, origin, id) {
  await ensureCrmTables(env);
  await env.CRM_DB.prepare("DELETE FROM client_calls WHERE id = ?").bind(id).run();
  return json({ ok: true }, 200, origin);
}

// ---- POST /crm/lead — public. The contact form posts here alongside its
// existing Formspree submit, so an inquiry becomes a CRM lead on its own.
// An inquiry from someone already in the CRM is logged as a note on their
// record instead of creating a second one.
async function handleCrmLead(request, env, origin, ctx) {
  await ensureCrmTables(env);
  const body = await request.json().catch(() => ({}));
  if (looksAutomated(body)) return json({ ok: true }, 200, origin);
  const name = crmStr(body.name, 120);
  const email = crmStr(body.email, 200);
  const phone = crmStr(body.phone, 40);
  const service = crmStr(body.service, 120);
  const message = crmStr(body.message, 5000);
  if (!email && !phone) return json({ error: "email or phone required" }, 400, origin);

  const now = new Date().toISOString();
  let existing = null;
  if (email) existing = await env.CRM_DB.prepare("SELECT id FROM clients WHERE email = ? LIMIT 1").bind(email).first();
  if (!existing && phone) {
    existing = await env.CRM_DB.prepare("SELECT id FROM clients WHERE phone = ? LIMIT 1").bind(phone).first();
  }

  if (existing) {
    const parts = ["New website inquiry"];
    if (service) parts.push("Interested in: " + service);
    if (message) parts.push(message);
    await env.CRM_DB.prepare("INSERT INTO client_notes (client_id, text, created_at) VALUES (?,?,?)")
      .bind(existing.id, parts.join(" — "), now)
      .run();
    await touchClient(env, existing.id);
    return json({ ok: true, id: existing.id, existing: true }, 200, origin);
  }

  const res = await env.CRM_DB.prepare(
    `INSERT INTO clients (business_name, contact_name, email, phone, status, source, service, message, created_at, updated_at)
     VALUES (?,?,?,?,'lead','website',?,?,?,?)`
  )
    .bind(name, name, email, phone, service, message, now, now)
    .run();
  scheduleSubmissionAlert(ctx, env, {
    kind: "crm_lead",
    store: "crm",
    id: res.meta && res.meta.last_row_id,
    clientId: res.meta && res.meta.last_row_id,
    actorKind: "public",
    name,
    email,
    phone,
    service,
    source: "Website inquiry"
  });
  return json({ ok: true, id: res.meta.last_row_id }, 200, origin);
}

/* Phone matching has to survive how people actually type a number. The CRM
   holds whatever was typed the first time - "(801) 555-0148", "801-555-0148",
   "8015550148" are all the same person and none of them are string-equal.
   Compared on the last 10 digits so a leading 1 or a +1 does not break it. */
function crmPhoneKey(phone) {
  const d = String(phone || "").replace(/\D/g, "");
  return d.length >= 10 ? d.slice(-10) : "";
}

/* Find the client an intake belongs to, by email first and phone second.
   Email is the stronger signal: a phone gets reused between a business and its
   owner far more often than an address does. Returns null for a new client. */
async function findClientByContact(env, email, phone) {
  if (email) {
    const hit = await env.CRM_DB.prepare(
      "SELECT * FROM clients WHERE lower(email) = lower(?) LIMIT 1"
    ).bind(email).first();
    if (hit) return hit;
  }
  const key = crmPhoneKey(phone);
  if (!key) return null;
  /* No phone_key column to index, so the normalising happens here over the
     rows that have a phone at all. The client list is hundreds, not millions;
     when that stops being true this wants a stored key. */
  const { results } = await env.CRM_DB.prepare(
    "SELECT * FROM clients WHERE phone IS NOT NULL AND phone != ''"
  ).all();
  for (const row of results || []) {
    if (crmPhoneKey(row.phone) === key) return row;
  }
  return null;
}

/* A readable summary for the note that goes on the client's timeline. The
   whole sheet is kept in client_intake either way - this is so someone
   scanning the record sees what arrived without opening anything. */
/* PHOTOS OFF A FORM ARE UNTRUSTED INPUT, so this decides what is acceptable
   rather than trusting what arrived:
     - at most MAX_INTAKE_PHOTOS, extras dropped rather than the sheet refused
     - each one a data: URL for an image type we are willing to serve back
     - each one under the cap, because a data URL is ~33% bigger than the
       bytes it carries and D1 will not take an unbounded string
   Anything that fails is skipped silently. A photo that cannot be stored must
   never cost the onboarding sheet it came with - the answers matter more than
   the pictures, and the form fires this without waiting for a reply. */
const MAX_INTAKE_PHOTOS = 10;
const MAX_INTAKE_PHOTO_CHARS = 700000;      // ~500KB of image
const INTAKE_PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

function intakePhotos(body) {
  const raw = Array.isArray(body && body.project_photos) ? body.project_photos : [];
  const out = [];
  for (const item of raw) {
    if (out.length >= MAX_INTAKE_PHOTOS) break;
    const src = item && typeof item === "object" ? item : { data: item };
    const data = typeof src.data === "string" ? src.data : "";
    const m = /^data:(image\/[a-z+]+);base64,/i.exec(data);
    if (!m) continue;
    const mime = m[1].toLowerCase();
    if (INTAKE_PHOTO_TYPES.indexOf(mime) === -1) continue;
    if (data.length > MAX_INTAKE_PHOTO_CHARS) continue;
    out.push({
      mime,
      caption: crmStr(src.caption, 300) || null,
      data,
      // What the image actually weighs, for the CRM to show.
      bytes: Math.round((data.length - m[0].length) * 3 / 4)
    });
  }
  return out;
}

function intakeSummary(body, photoCount) {
  const trades = []
    .concat(body.trade || [], body.other_trade ? [body.other_trade] : [])
    .filter(Boolean);
  const bits = ["Contractor intake sheet received"];
  if (body.business_name) bits.push(String(body.business_name));
  if (trades.length) bits.push("Trades: " + trades.join(", "));
  if (body.service_area) bits.push("Service area: " + String(body.service_area));
  if (body.project_description) bits.push("Project: " + String(body.project_description).slice(0, 300));
  if (photoCount) bits.push(photoCount + (photoCount === 1 ? " photo" : " photos"));
  return bits.join(" \u2014 ").slice(0, 2000);
}

/* ---- Texting onboarding (Twilio sole-proprietor registration intake) ----
   An owner opens a per-business link, fills in who they are, and Potentia
   registers their business for texting on their behalf. The link's token is
   random, stored in texting_links (CRM_DB) and is the only thing that selects
   the business: the business name in a submission is ALWAYS the link's, never
   the request body's.

   Public:  GET /texting/link?b=TOKEN   POST /texting/submit
   Staff:   GET /crm/texting            POST /crm/texting/status
   Nothing here sends an email or a text. */
const textingTablesReady = new WeakSet();
async function ensureTextingTables(env) {
  const db = env.CRM_DB;
  if (!db || textingTablesReady.has(db)) return;
  await db.batch([db.prepare(TEXTING_SCHEMA_SQL[0]), db.prepare(TEXTING_SCHEMA_SQL[1])]);
  await db.prepare(TEXTING_SCHEMA_SQL[2]).run();
  textingTablesReady.add(db);
}

async function textingLinkFor(env, token) {
  if (!textingTokenShape(token)) return null;
  return await env.CRM_DB.prepare(
    "SELECT token, slug, business_name FROM texting_links WHERE token = ? AND revoked_at IS NULL"
  ).bind(token).first();
}

async function handleTextingLink(request, env, origin) {
  await ensureTextingTables(env);
  const token = new URL(request.url).searchParams.get("b") || "";
  const link = await textingLinkFor(env, token);
  if (!link) return json({ error: "This link is not valid." }, 404, origin);
  return json({ business_name: link.business_name, message_types: TEXTING_MESSAGE_TYPES }, 200, origin);
}

async function handleTextingSubmit(request, env, origin) {
  await ensureTextingTables(env);
  const raw = await request.text();
  if (raw.length > 20000) return json({ error: "Submission too large." }, 413, origin);
  let body = {};
  try { body = JSON.parse(raw); } catch (e) { return json({ error: "Invalid request." }, 400, origin); }
  /* Honeypot: a field no person sees. Answered like a success, written nowhere. */
  if (body && typeof body.nickname === "string" && body.nickname.trim() !== "") {
    return json({ ok: true }, 200, origin);
  }
  const link = await textingLinkFor(env, body && body.b);
  if (!link) return json({ error: "This link is not valid.", errors: { _link: "This link is not valid." } }, 404, origin);

  const checked = validateTextingSubmission(body, link);
  if (!checked.ok) return json({ error: "Please fix the highlighted fields.", errors: checked.errors }, 400, origin);
  const v = checked.value;

  /* The same person tapping Send twice is one submission, not two. */
  const since = new Date(Date.now() - 10 * 60 * 1000).toISOString();
  const dupe = await env.CRM_DB.prepare(
    "SELECT id FROM texting_onboarding WHERE link_token = ? AND mobile_phone = ? AND created_at > ? LIMIT 1"
  ).bind(link.token, v.mobile_phone, since).first();
  if (dupe) return json({ ok: true }, 200, origin);

  const now = new Date().toISOString();
  await env.CRM_DB.prepare(
    `INSERT INTO texting_onboarding (link_token, business_slug, business_name, owner_first, owner_last, entity_type,
       legal_name, ein, address_street, address_city, address_state, address_zip, email, contact_phone, mobile_phone,
       website, opt_in_note, message_types, message_types_other, billing_name, billing_email, authorized,
       authorized_at, status, created_at, updated_at)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,'new',?,?)`
  ).bind(link.token, link.slug, v.business_name, v.owner_first, v.owner_last, v.entity_type,
    v.legal_name || null, v.ein || null, v.address_street, v.address_city, v.address_state, v.address_zip,
    v.email, v.contact_phone, v.mobile_phone, v.website, v.opt_in_note || null,
    JSON.stringify(v.message_types), v.message_types_other || null, v.billing_name, v.billing_email,
    v.authorized, now, now, now).run();
  return json({ ok: true }, 200, origin);
}

/* Staff list: the links to send (with their tokens, which is why this is behind
   the CRM login) and the latest submissions. Bounded read. */
async function handleTextingList(env, origin) {
  await ensureTextingTables(env);
  const links = await env.CRM_DB.prepare(
    `SELECT l.token, l.slug, l.business_name, l.created_at, l.revoked_at,
            (SELECT COUNT(*) FROM texting_onboarding t WHERE t.link_token = l.token) AS submissions
       FROM texting_links l ORDER BY l.created_at LIMIT 50`
  ).all();
  const subs = await env.CRM_DB.prepare(
    "SELECT * FROM texting_onboarding ORDER BY id DESC LIMIT 200"
  ).all();
  return json({ links: links.results || [], submissions: subs.results || [], statuses: TEXTING_STATUSES }, 200, origin);
}

async function handleTextingStatus(request, env, origin) {
  await ensureTextingTables(env);
  const body = await request.json().catch(() => ({}));
  const id = Number(body.id);
  if (!id) return json({ error: "Invalid id" }, 400, origin);
  const sets = []; const vals = [];
  if (body.status !== undefined) {
    if (TEXTING_STATUSES.indexOf(body.status) === -1) return json({ error: "Invalid status" }, 400, origin);
    sets.push("status = ?"); vals.push(body.status);
  }
  if (body.staff_notes !== undefined) { sets.push("staff_notes = ?"); vals.push(textingClean(body.staff_notes, 2000) || null); }
  if (!sets.length) return json({ error: "Nothing to update" }, 400, origin);
  sets.push("updated_at = ?"); vals.push(new Date().toISOString());
  const res = await env.CRM_DB.prepare("UPDATE texting_onboarding SET " + sets.join(", ") + " WHERE id = ?")
    .bind(...vals, id).run();
  if (!res.meta || !res.meta.changes) return json({ error: "Not found" }, 404, origin);
  return json({ ok: true }, 200, origin);
}

/* ---- CRM discovery (Spanish "Diagnóstico CRM" form, /diagnostico-crm) ----
   Public:  POST /crm-discovery/submit
   Staff:   GET  /crm/discovery           (CRM login)
   Every answer is kept whole as JSON in payload, plus the contact columns.
   Nothing here sends an email or a text. */
const discoveryTablesReady = new WeakSet();
async function ensureDiscoveryTables(env) {
  const db = env.CRM_DB;
  if (!db || discoveryTablesReady.has(db)) return;
  await db.batch(DISCOVERY_SCHEMA_SQL.map((q) => db.prepare(q)));
  discoveryTablesReady.add(db);
}

async function handleDiscoverySubmit(request, env, origin) {
  const raw = await request.text();
  if (raw.length > 40000) return json({ error: "Envío demasiado grande." }, 413, origin);
  let body = {};
  try { body = JSON.parse(raw); } catch (e) { return json({ error: "Solicitud no válida." }, 400, origin); }
  /* Honeypot: a field no person sees. Answered like a success, written nowhere. */
  if (body && typeof body.nickname === "string" && body.nickname.trim() !== "") {
    return json({ ok: true }, 200, origin);
  }
  const checked = validateDiscoverySubmission(body);
  if (!checked.ok) return json({ error: "Revise los campos marcados.", errors: checked.errors }, 400, origin);
  const v = checked.value;
  const payload = JSON.stringify(v);

  await ensureDiscoveryTables(env);
  /* The same answers sent twice (a double tap, a retry) is one submission. */
  const since = new Date(Date.now() - 30 * 60 * 1000).toISOString();
  const dupe = await env.CRM_DB.prepare(
    "SELECT id FROM crm_discovery_submissions WHERE email = ? AND payload = ? AND created_at > ? LIMIT 1"
  ).bind(v.email, payload, since).first();
  if (dupe) return json({ ok: true, id: dupe.id }, 200, origin);

  const now = new Date().toISOString();
  const res = await env.CRM_DB.prepare(
    "INSERT INTO crm_discovery_submissions (full_name, business_name, email, phone, location, office_timezone, payload, status, created_at) VALUES (?,?,?,?,?,?,?,'new',?)"
  ).bind(v.full_name, v.business_name, v.email, v.phone, v.location || null, v.office_timezone || null, payload, now).run();
  const id = res && res.meta ? res.meta.last_row_id : null;
  return json({ ok: true, id }, 200, origin);
}

async function handleDiscoveryList(env, origin) {
  await ensureDiscoveryTables(env);
  const subs = await env.CRM_DB.prepare(
    "SELECT id, full_name, business_name, email, phone, location, office_timezone, payload, status, created_at FROM crm_discovery_submissions ORDER BY id DESC LIMIT 100"
  ).all();
  return json({ submissions: subs.results || [] }, 200, origin);
}

/* ---- POST /crm/intake — public. The contractor intake sheet posts here
   alongside its Formspree submit, the same way the contact form does.

   Matching an existing client on email or phone is the point: someone who
   enquired months ago and is now onboarding is the SAME record, and a second
   row for them is how a CRM starts lying about how many clients there are.

   Nothing on an existing client is ever overwritten. Blank fields get filled
   in - a record with no business name gains one - but anything already there,
   typed by staff or arrived earlier, wins. Status is never touched at all:
   whatever stage they are at is a decision someone made, and an intake form
   is not evidence it changed. */
async function handleCrmIntake(request, env, origin) {
  await ensureCrmTables(env);
  const body = await request.json().catch(() => ({}));

  const email = crmStr(body.email, 200);
  const phone = crmStr(body.phone, 40);
  if (!email && !phone) return json({ error: "email or phone required" }, 400, origin);

  const business = crmStr(body.business_name, 200);
  const owner = crmStr(body.owner_name, 120);
  const now = new Date().toISOString();
  /* THE PHOTOS COME OUT BEFORE THE PAYLOAD IS BUILT, not after.
     payload is capped at 60,000 characters, and a single base64 photo is
     bigger than that on its own — leaving them in truncated the JSON mid
     string, so JSON.parse failed later and EVERY ANSWER on the sheet came
     back null. The pictures destroyed the answers. */
  const photos = intakePhotos(body);
  const answersOnly = Object.assign({}, body);
  delete answersOnly.project_photos;
  const payload = JSON.stringify(answersOnly).slice(0, 60000);

  let client = await findClientByContact(env, email, phone);
  let created = false;

  if (!client) {
    const trades = [].concat(body.trade || []).filter(Boolean).join(", ");
    /* status 'building'. The form is unlisted and noindexed - the only way to
       reach it is a link someone was sent, which is a far stronger signal than
       a nav item anyone could wander into. Someone who was sent this sheet and
       filled it in is a client whose build is starting, not a cold enquiry, and
       landing them at 'lead' would mean moving every one of them by hand.
       It was 'lead' while the form sat in the public nav; that reason went away
       when the link did. */
    const res = await env.CRM_DB.prepare(
      `INSERT INTO clients (business_name, contact_name, email, phone, status, source, service, message, created_at, updated_at)
       VALUES (?,?,?,?,'building','intake',?,?,?,?)`
    ).bind(business || owner || null, owner || null, email || null, phone || null,
           crmStr(trades, 200) || null, crmStr(body.story, 5000) || null, now, now).run();
    client = { id: res.meta.last_row_id };
    created = true;
  } else {
    /* Fill the gaps, never the answers. COALESCE(NULLIF(col,''), ?) keeps a
       value that is already there and takes the new one only when the column
       is null or empty. */
    await env.CRM_DB.prepare(
      `UPDATE clients SET
         business_name = COALESCE(NULLIF(business_name,''), ?),
         contact_name  = COALESCE(NULLIF(contact_name,''),  ?),
         email         = COALESCE(NULLIF(email,''),         ?),
         phone         = COALESCE(NULLIF(phone,''),         ?),
         updated_at    = ?
       WHERE id = ?`
    ).bind(business || null, owner || null, email || null, phone || null, now, client.id).run();
  }

  const sheet = await env.CRM_DB.prepare(
    "INSERT INTO client_intake (client_id, payload, created_at) VALUES (?,?,?)"
  ).bind(client.id, payload, now).run();
  const intakeId = sheet && sheet.meta ? sheet.meta.last_row_id : null;

  if (intakeId && photos.length) {
    await env.CRM_DB.batch(photos.map((ph, i) =>
      env.CRM_DB.prepare(
        "INSERT INTO client_intake_photos (intake_id, client_id, idx, mime, caption, data, bytes, created_at) VALUES (?,?,?,?,?,?,?,?)"
      ).bind(intakeId, client.id, i, ph.mime, ph.caption, ph.data, ph.bytes, now)
    ));
  }

  await env.CRM_DB.prepare("INSERT INTO client_notes (client_id, text, created_at) VALUES (?,?,?)")
    .bind(client.id, intakeSummary(body, photos.length), now).run();

  return json({ ok: true, id: client.id, created: created, photos: photos.length }, 200, origin);
}

/* READING A SHEET BACK. client_intake has been written since the form went
   up and never once read: no endpoint returned it and no page showed it. The
   contractor's answers went into the database and nobody could see them.
   Adding photos and a deposit flag to a sheet nobody can open would have been
   adding them to nothing. */
async function handleClientIntakeList(request, env, origin, clientId) {
  await ensureCrmTables(env);
  const { results } = await env.CRM_DB.prepare(
    `SELECT id, payload, created_at, deposit_received, deposit_received_at,
            deposit_amount, deposit_note, deposit_marked_by
     FROM client_intake WHERE client_id = ? ORDER BY created_at DESC`
  ).bind(clientId).all();

  /* Photo METADATA only. The bytes are fetched one at a time by the page, so
     opening a client with four sheets of ten photos does not move 60MB. */
  const { results: ph } = await env.CRM_DB.prepare(
    `SELECT id, intake_id, idx, mime, caption, bytes
     FROM client_intake_photos WHERE client_id = ? ORDER BY intake_id DESC, idx ASC`
  ).bind(clientId).all();

  const byIntake = {};
  for (const p of ph || []) (byIntake[p.intake_id] = byIntake[p.intake_id] || []).push(p);

  const sheets = (results || []).map((r) => {
    let answers = null;
    try { answers = JSON.parse(r.payload); } catch (e) {}
    /* The photos were stripped before storage, but a sheet saved before that
       could still carry them inside the payload — drop them here so the page
       never receives megabytes it did not ask for. */
    if (answers && answers.project_photos) delete answers.project_photos;
    return {
      id: r.id,
      created_at: r.created_at,
      answers,
      photos: byIntake[r.id] || [],
      deposit: {
        received: r.deposit_received === 1,
        at: r.deposit_received_at || null,
        amount: r.deposit_amount != null ? Number(r.deposit_amount) : null,
        note: r.deposit_note || null,
        marked_by: r.deposit_marked_by || null
      }
    };
  });
  return json({ sheets }, 200, origin);
}

async function handleIntakePhoto(request, env, origin, photoId) {
  await ensureCrmTables(env);
  const row = await env.CRM_DB.prepare(
    "SELECT mime, data FROM client_intake_photos WHERE id = ?"
  ).bind(photoId).first();
  if (!row) return json({ error: "Not found" }, 404, origin);
  return json({ mime: row.mime, data: row.data }, 200, origin);
}

async function handleIntakeDeposit(request, env, origin) {
  await ensureCrmTables(env);
  const body = await request.json().catch(() => ({}));
  const id = Number(body.intake_id);
  if (!id) return json({ error: "intake_id required" }, 400, origin);

  const received = body.received === true || body.received === 1 || body.received === "1";
  const amount = body.amount === "" || body.amount == null ? null : Number(body.amount);
  if (amount != null && !isFinite(amount)) return json({ error: "amount must be a number" }, 400, origin);

  const existing = await env.CRM_DB.prepare(
    "SELECT client_id, deposit_received, deposit_received_at FROM client_intake WHERE id = ?"
  ).bind(id).first();
  if (!existing) return json({ error: "Not found" }, 404, origin);

  /* Keep the ORIGINAL date when it is already marked. Re-saving the amount or
     a note should not quietly move the day the money arrived. */
  const at = received
    ? (existing.deposit_received === 1 && existing.deposit_received_at
        ? existing.deposit_received_at
        : new Date().toISOString())
    : null;

  await env.CRM_DB.prepare(
    `UPDATE client_intake SET deposit_received = ?, deposit_received_at = ?,
       deposit_amount = ?, deposit_note = ?, deposit_marked_by = ? WHERE id = ?`
  ).bind(received ? 1 : 0, at, received ? amount : null,
         received ? (crmStr(body.note, 500) || null) : null,
         received ? (crmStr(body.by, 120) || null) : null, id).run();

  /* On the timeline too. A deposit landing is the kind of thing someone will
     look for in the history rather than on a panel. */
  if (received) {
    const amt = amount != null ? " (" + amount.toLocaleString("en-US", { style: "currency", currency: "USD" }) + ")" : "";
    await env.CRM_DB.prepare("INSERT INTO client_notes (client_id, text, created_at) VALUES (?,?,?)")
      .bind(existing.client_id, "Deposit received" + amt, new Date().toISOString()).run();
  }

  return json({ ok: true, received, at, amount: received ? amount : null }, 200, origin);
}

function briefingJson(data, status, extra) {
  return new Response(JSON.stringify(data), {
    status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...(extra || {}) }
  });
}
async function handleBriefing(request, env, path) {
  const isWrite = path === "/api/briefing/schedule";
  if (request.method !== (isWrite ? "POST" : "GET")) return briefingJson({ error: "Method not allowed" }, 405, { Allow: isWrite ? "POST" : "GET" });
  const secret = env.BRIEFING_API_KEY;
  if (!secret) return briefingJson({ error: "Briefing is not configured" }, 503);
  const m = /^Bearer\s+(.+)$/i.exec(request.headers.get("Authorization") || "");
  if (!m || !timingSafeEqual(m[1].trim(), secret)) return briefingJson({ error: "Unauthorized" }, 401);
  if (!briefingRateOk("briefing:" + clientIp(request), Date.now())) {
    return briefingJson({ error: "Too many requests" }, 429, { "Retry-After": "60" });
  }
  const url = new URL(request.url);
  const nowMs = Date.now();
  const fetchThreads = makeThreadFetcher(env);
  const self = gmailSelfAddresses(env);
  const ok = (body) => briefingJson({ ...body, ...NO_SIDE_EFFECTS }, 200);
  try {
    if (path === "/api/briefing") {
      const { days, sections } = parseBriefingParams(url.searchParams);
      const shed = await loadBriefing(env.DB, { nowMs, days, sections, fetchThreads, selfAddresses: self });
      /* ?crm=all adds Potentia's CRM (CRM_DB) as its own block; default unchanged. */
      if (url.searchParams.get("crm") === "all") {
        const potentia = await loadPotentiaReport(env.CRM_DB, { nowMs, days });
        return ok({ ...shed, potentia, spoken_all: [shed.spoken, potentia.spoken].filter(Boolean).join(" ") });
      }
      return ok(shed);
    }
    const lead = /^\/api\/briefing\/lead\/(\d+)$/.exec(path);
    if (lead) {
      const d = await loadLeadDetail(env.DB, Number(lead[1]), { nowMs });
      return d ? ok(d) : briefingJson({ error: "Not found", ...NO_SIDE_EFFECTS }, 404);
    }
    if (path === "/api/briefing/customer-design") {
      const r = await findCustomerDesign(env.DB, url.searchParams.get("q"));
      if (r.status === 400) return briefingJson({ error: r.error, ...NO_SIDE_EFFECTS }, 400);
      return r.found ? ok(r) : briefingJson({ ...r, ...NO_SIDE_EFFECTS }, 404);
    }
    if (path === "/api/briefing/query") {
      const r = await runQuery(env.DB, parseQueryParams(url.searchParams), { nowMs });
      if (r.status) { const { status, ...rest } = r; return briefingJson({ ...rest, ...NO_SIDE_EFFECTS }, status); }
      return ok(r);
    }
    /* JARVIS: upcoming installs for one customer. Read-only. Google Calendar
       invite links were removed; this still returns the dates, address, and
       stage so the voice flow can read the schedule. The path name is kept
       so existing Jarvis callers do not 404. */
    if (path === "/api/briefing/install-invites") {
      const q = String(url.searchParams.get("q") || "").trim().toLowerCase();
      if (!q) return briefingJson({ error: "q required", ...NO_SIDE_EFFECTS }, 400);
      const today = new Date(nowMs).toISOString().slice(0, 10);
      const r = await handleSchedule(new Request("https://x/admin/schedule?from=" + today), env, null);
      const all = (await r.json()).installs || [];
      const toks = q.split(/\s+/).filter(Boolean);
      const rows = all.filter((i) => !i.done_at && toks.every((t) => String(i.customer_name || "").toLowerCase().includes(t)));
      return ok({ q, installs: rows.map((i) => ({ id: i.id, submission_id: i.submission_id, customer: i.customer_name,
        item: i.item, install_date: i.install_date, days: i.days, address: i.address })) });
    }
    /* JARVIS: plan / re-plan a won order's build from one anchor date.
       Without confirm:true it is a preview and writes nothing. With it, the
       same handlePlanBuild the CRM uses does the write (replace must be true
       when bookings exist). The caller is expected to have read the change
       back and heard a yes. */
    if (isWrite) {
      const body = await request.json().catch(() => ({}));
      let sid = Number(body.submission_id);
      if (!Number.isInteger(sid) || sid <= 0) {
        const q = String(body.q || "").trim().toLowerCase();
        if (!q) return briefingJson({ error: "q or submission_id required" }, 400);
        const toks = q.split(/\s+/).filter(Boolean);
        const { results } = await env.DB.prepare("SELECT s.id, c.name FROM submissions s JOIN customers c ON c.id = s.customer_id WHERE s.status = 'won' ORDER BY s.created_at DESC").all();
        const hits = (results || []).filter((x) => toks.every((t) => String(x.name || "").toLowerCase().includes(t)));
        if (!hits.length) return briefingJson({ error: "No won order for " + body.q }, 404);
        if (new Set(hits.map((h) => h.name)).size > 1) return briefingJson({ error: "More than one customer matches", matches: hits.map((h) => h.name) }, 409);
        sid = hits[0].id;
      }
      /* NO CONFIRMED WRITE WITHOUT A FRESH BACKUP. The box's d1-backup.py
         records each finished export in backup_log; a write is refused
         unless one landed in the last BACKUP_FRESH_MIN minutes (default 30). */
      if (body.confirm) {
        let last = null;
        try { const b = await env.DB.prepare("SELECT MAX(at) AS at FROM backup_log").first(); last = b && b.at; } catch (e) {}
        const freshMin = Number(env.BACKUP_FRESH_MIN) || 30;
        if (!last || nowMs - Date.parse(last) > freshMin * 60000) {
          return briefingJson({ error: "backup_required", last_backup_at: last, fresh_minutes: freshMin, side_effects: "none" }, 428);
        }
      }
      const inner = new Request("https://x/admin/submissions/" + sid + "/plan", { method: "POST", body: JSON.stringify({
        anchor_date: body.anchor_date, install_days: body.install_days, confirm: !!body.confirm, replace: !!body.replace, note: body.note }) });
      const r = await handlePlanBuild(inner, env, null, sid);
      const out = await r.json();
      return briefingJson({ submission_id: sid, ...out, side_effects: body.confirm && out.ok ? "installs_written" : "none" }, r.status);
    }
    /* JARVIS: Potentia's own CRM (CRM_DB / potentia-crm), read-only. The
       ShedPro briefing above stays on env.DB; never mix the two. */
    if (path === "/api/briefing/potentia") {
      const d = Math.min(Math.max(parseInt(url.searchParams.get("days") || "1", 10) || 1, 1), 90);
      return ok(await loadPotentiaReport(env.CRM_DB, { nowMs, days: d }));
    }
    if (path === "/api/briefing/follow-ups") {
      const b = buildBriefing(await loadRows(env.DB, { nowMs, days: 1 }), { nowMs, sections: ["follow_ups"] });
      return ok({ generated_at: b.generated_at, follow_ups: b.display.follow_ups });
    }
    if (path === "/api/briefing/emails") {
      const e = await loadEmails(env.DB, fetchThreads, self);
      return ok({ generated_at: new Date(nowMs).toISOString(), status: e.enabled ? (e.error ? "error" : "ok") : "disabled", emails: e.items });
    }
    if (path === "/api/briefing/draft") {
      const kind = url.searchParams.get("kind");
      const id = url.searchParams.get("id") || "";
      let target = null;
      if (kind === "lead" || kind === "follow_up") {
        const d = await loadLeadDetail(env.DB, Number(id), { nowMs });
        if (d) target = { ...d.lead, design: (d.designs.find((x) => x.status !== "superseded") || {}).summary || null };
      } else if (kind === "email") {
        const e = await loadEmails(env.DB, fetchThreads, self);
        if (!e.enabled) return briefingJson({ error: "Email is not enabled", ...NO_SIDE_EFFECTS }, 503);
        target = e.items.find((x) => x.thread_id === id) || null;
      } else {
        return briefingJson({ error: "kind must be lead, follow_up or email", ...NO_SIDE_EFFECTS }, 400);
      }
      const draft = buildDraft(kind, target);
      return briefingJson(draft, draft.error ? 404 : 200);
    }
    return briefingJson({ error: "Not found", ...NO_SIDE_EFFECTS }, 404);
  } catch (e) {
    return briefingJson({ error: "Briefing failed", ...NO_SIDE_EFFECTS }, 500);
  }
}

export default {
  async fetch(request, env, ctx) {
    configureOrigins(env);
    const origin = request.headers.get("Origin") || "";
    const url = new URL(request.url);
    const path = url.pathname;

    /* GET /api/briefing — server-to-server, read-only. Handled before the
       CORS/OPTIONS path on purpose: no browser should be able to call it, so
       it never carries Access-Control-* headers. See briefing.js. */
    if (path === "/api/briefing" || path.startsWith("/api/briefing/")) {
      return await handleBriefing(request, env, path);
    }

    /* Intl Phase 4: public unsubscribe. GET = confirm page, POST = apply
       (RFC 8058 one-click). No auth, no CORS: it is opened from an email. */
    const unsub = path.match(/^\/u\/([A-Za-z0-9]{1,80})$/);
    if (unsub && (request.method === "GET" || request.method === "POST")) {
      if (!env.CRM_DB) return new Response("Unavailable", { status: 503 });
      const r = await handleUnsubscribe(env, unsub[1], request.method);
      return new Response(r.html, { status: r.status, headers: { "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store", "X-Robots-Tag": "noindex", "Referrer-Policy": "no-referrer" } });
    }

    /* Intl Phase 5: Resend delivery webhook (Svix-signed). Public, no CORS. */
    if (path === "/webhooks/email/resend" && request.method === "POST") {
      if (!env.CRM_DB) return new Response("Unavailable", { status: 503 });
      const raw = await request.text();
      const r = await handleResendWebhook(env, request.headers, raw);
      return new Response(JSON.stringify(r.body), { status: r.status, headers: { "Content-Type": "application/json" } });
    }

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders(origin) });
    }

    try {
      /* Which build is actually live. Public, read-only, and deliberately
         tiny: the worker ships by pasting a bundle into the Cloudflare
         dashboard, so without this there is no way to tell a paste that landed
         from one that never happened - and a stale worker is indistinguishable
         from a bug in the code. Carries no data about the business.
         WORKER_BUILD is injected by build-bundle.mjs; running index.js
         unbundled has no stamp, hence the typeof guard. */
      if (path === "/version" && request.method === "GET") {
        return json({
          build: (typeof WORKER_BUILD !== "undefined") ? WORKER_BUILD : "unbundled",
          builtAt: (typeof WORKER_BUILT_AT !== "undefined") ? WORKER_BUILT_AT : null
        }, 200, origin);
      }

      if (path === "/chat" && request.method === "POST") {
        // The only endpoint here that spends money per call. 30/hour is far
        // more than a visitor asking about shed sizes will ever use, and far
        // less than a script needs to run up a bill.
        {
          const rl = await rateLimit(request, env, "chat", 30, 3600);
          if (!rl.ok) return tooMany(rl.retryAfter, origin);
        }
        return await handleChat(request, env, origin);
      }

      /* ROLE PORTALS (sales / builder / customer). A portal token on an
         /admin route it is not allowed answers 403, never 401, so the CRM
         page does not log the salesperson out over a money panel. */
      if (path.startsWith("/portal/")) {
        if (path === "/portal/login" && request.method === "POST") {
          const rl = await rateLimit(request, env, "login-portal", 10, 900);
          if (!rl.ok) return tooMany(rl.retryAfter, origin);
        }
        return await handlePortal(request, env, origin, path, {
          json, issueSession, verifySession, revokeSession, bearerToken, requireAdmin: requireOwner,
          orderHasDeposit, setPadUpgrade, trackPayload, configSummary, buildSpecLines, designLinkFor, getSubmission: handleGetSubmission,
          addonQuote: handleAddonQuote,
          createInvoice: handleCreateInvoice, listInvoices: handleListInvoices,
          syncInvoice: handleSyncInvoice, addPayment: handleAddPayment,
          customerBalances: handleCustomerBalances,
          editCrmNote, deleteCrmNote, listNoteEdits, editCustomerNotes, chooseQuote,
          addInstall: handleAddInstall, deleteInstall: handleDeleteInstall,
          installDone: handleInstallDone, planBuild: handlePlanBuild,
          deleteCall: handleDeleteCall, editInstall, clearDelay,
          listPartnerActivity: async (request, env, origin, team) => {
            const url = new URL(request.url);
            const out = await listPartnerActivity(env, team, { limit: url.searchParams.get("limit") });
            return json(out, 200, origin);
          }
        });
      }
      if (path.startsWith("/admin/") && path !== "/admin/login" && path !== "/admin/logout") {
        const tok = bearerToken(request);
        if (tok && !(await verifySession(env, "admin", tok))) {
          const p = await verifySession(env, "portal", tok);
          if (p && !(p.role === "sales" && salesMayUse(request.method, path))) return json({ error: "Forbidden for this role" }, 403, origin);
        }
      }

      if (path === "/admin/login" && request.method === "POST") {
        // Brute-force lockout: 10 attempts per IP per 15 minutes.
        const rl = await rateLimit(request, env, "login-admin", 10, 900);
        if (!rl.ok) return tooMany(rl.retryAfter, origin);
        return await handleAdminLogin(request, env, origin);
      }
      // Server-side revoke. Always 200 so logout never strands the page.
      if (path === "/admin/logout" && request.method === "POST") {
        const revoked = (await revokeSession(env, "admin", bearerToken(request)))
          || (await revokeSession(env, "portal", bearerToken(request))); // sales uses these pages too
        return json({ ok: true, revoked }, 200, origin);
      }

      if (path === "/admin/customers" && request.method === "GET") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleListCustomers(request, env, origin);
      }
      if (path.startsWith("/admin/submissions/") && path.endsWith("/choose") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/submissions/".length, -"/choose".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        const r = await chooseQuote(env, id, await request.json().catch(() => ({})));
        return json(r.body, r.status, origin);
      }
      if (path.startsWith("/admin/notes/") && (request.method === "POST" || request.method === "DELETE")) {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/notes/".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        const body = await request.json().catch(() => ({}));
        const r = request.method === "POST" ? await editCrmNote(env, id, body) : await deleteCrmNote(env, id, body);
        return json(r.body, r.status, origin);
      }
      if (path.startsWith("/admin/submissions/") && path.endsWith("/customer-notes") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/submissions/".length, -"/customer-notes".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        const r = await editCustomerNotes(env, id, await request.json().catch(() => ({})));
        return json(r.body, r.status, origin);
      }
      if (path.startsWith("/admin/customers/") && path.endsWith("/note-edits") && request.method === "GET") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/customers/".length, -"/note-edits".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        const r = await listNoteEdits(env, id);
        return json(r.body, r.status, origin);
      }
      if (path.startsWith("/admin/customers/") && path.endsWith("/notes") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/customers/".length, -"/notes".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleAddNote(request, env, origin, id);
      }
      if (path.startsWith("/admin/customers/") && path.endsWith("/followup") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/customers/".length, -"/followup".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleSetFollowUp(request, env, origin, id);
      }
      if (path.startsWith("/admin/customers/") && path.endsWith("/calls") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/customers/".length, -"/calls".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleAddCall(request, env, origin, id);
      }
      if (path.startsWith("/admin/calls/") && request.method === "DELETE") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/calls/".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleDeleteCall(request, env, origin, id);
      }
      /* Public by necessity — Stripe cannot log in. The signature is the
         auth, and there is no rate limit because a flood of unsigned posts is
         rejected before any database work happens. */
      if (path === "/stripe/webhook" && request.method === "POST") {
        return await handleStripeWebhook(request, env, origin);
      }
      if (path.startsWith("/admin/submissions/") && path.endsWith("/track-link") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const tid = Number(path.slice("/admin/submissions/".length, -"/track-link".length));
        if (!tid) return json({ error: "bad order id" }, 400, origin);
        return await handleTrackLink(request, env, origin, tid);
      }
      if (path.startsWith("/admin/submissions/") && path.endsWith("/schedule-message") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const mid = Number(path.slice("/admin/submissions/".length, -"/schedule-message".length));
        if (!mid) return json({ error: "bad order id" }, 400, origin);
        return await handleScheduleMessage(request, env, origin, mid);
      }
      if (path.startsWith("/admin/submissions/") && path.endsWith("/concrete-scope") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const cid = Number(path.slice("/admin/submissions/".length, -"/concrete-scope".length));
        if (!cid) return json({ error: "bad order id" }, 400, origin);
        return await handleConcreteScope(request, env, origin, cid);
      }
      if (path.startsWith("/admin/submissions/") && path.endsWith("/plan") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const pid = Number(path.slice("/admin/submissions/".length, -"/plan".length));
        if (!pid) return json({ error: "bad order id" }, 400, origin);
        return await handlePlanBuild(request, env, origin, pid);
      }
      if (path === "/admin/activity" && request.method === "GET") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleActivity(request, env, origin);
      }
      if (path === "/admin/production" && request.method === "GET") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        await ensureSubmissionWonColumn(env);
        await ensureSubmissionAdjustColumns(env);
        const pr = await env.DB.prepare("SELECT status, created_at, won_at, effective_price, details FROM submissions WHERE status != 'superseded'").all();
        const td = dashDay(new URL(request.url).searchParams.get("today")) || new Date().toISOString().slice(0, 10);
        return json(productionKpis(pr.results || [], td), 200, origin);
      }
      if (path === "/admin/dashboard" && request.method === "GET") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleDashboard(request, env, origin);
      }
      {
        /* Scheduling control on the customer record (scheduling.js). */
        const sm2 = path.match(/^\/admin\/customers\/(\d+)\/(scheduling|consults)$/);
        const cm2 = path.match(/^\/admin\/consults\/(\d+)\/cancel$/);
        if ((sm2 || cm2 || path === "/admin/crew-slots") && request.method !== "OPTIONS") {
          const who = await requireAuth(request, env);
          if (!who) return json({ error: "Unauthorized" }, 401, origin);
          let out = null;
          if (sm2 && sm2[2] === "scheduling" && request.method === "GET") {
            await ensureCrewTables(env);
            out = await customerSchedulingView(env, Number(sm2[1]), { assignmentOf });
          } else if (sm2 && sm2[2] === "consults" && request.method === "POST") {
            const b = await request.json().catch(() => ({}));
            out = await createConsult(env, Number(sm2[1]), b, (who && who.name) || "Owner");
          } else if (cm2 && request.method === "POST") {
            out = await cancelConsult(env, Number(cm2[1]));
          } else if (path === "/admin/crew-slots" && request.method === "GET") {
            const u = new URL(request.url);
            const from = /^\d{4}-\d{2}-\d{2}$/.test(u.searchParams.get("from") || "") ? u.searchParams.get("from") : new Date().toISOString().slice(0, 10);
            out = await openSaturdaySlots(env, { from, weeks: Number(u.searchParams.get("weeks")) || 12 });
          }
          if (out) return json(out, out.error ? (out.status || 400) : 200, origin);
        }
      }
      /* SP-61: consultation schedule — every booked consult, read-only. */
      if (path === "/admin/consultations" && request.method === "GET") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return json(await listAllConsults(env), 200, origin);
      }
      if (path === "/admin/schedule" && request.method === "GET") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleSchedule(request, env, origin);
      }
      {
        const incWho = await requireAuth(request, env);
        if (incWho && (path.startsWith("/admin/incentive-requests") || /\/admin\/customers\/\d+\/incentives/.test(path))) {
          const inc = await handleAdminIncentiveRoutes(request, env, origin, path, request.method, {
            json, sess: incWho
          });
          if (inc) return inc;
        }
      }
      if (path === "/admin/invoices" && request.method === "POST") {
        const who = await requireAuth(request, env);
        if (!who) return json({ error: "Unauthorized" }, 401, origin);
        return await handleCreateInvoice(request, env, origin, who);
      }
      if (path.startsWith("/admin/customers/") && path.endsWith("/invoices") && request.method === "GET") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const cid = Number(path.split("/")[3]);
        if (!cid) return json({ error: "bad customer id" }, 400, origin);
        return await handleListInvoices(request, env, origin, cid);
      }
      if (path.startsWith("/admin/invoices/") && path.endsWith("/sync") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const sid = Number(path.split("/")[3]);
        if (!sid) return json({ error: "bad invoice id" }, 400, origin);
        return await handleSyncInvoice(request, env, origin, sid);
      }
      if (path.startsWith("/admin/invoices/") && path.endsWith("/send") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const iid = Number(path.split("/")[3]);
        if (!iid) return json({ error: "bad invoice id" }, 400, origin);
        return await handleSendDraftInvoice(request, env, origin, iid);
      }
      if (path.startsWith("/admin/invoices/") && path.endsWith("/void") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const iid = Number(path.split("/")[3]);
        if (!iid) return json({ error: "bad invoice id" }, 400, origin);
        return await handleVoidInvoice(request, env, origin, iid);
      }
      if (path.startsWith("/admin/payments/") && path.endsWith("/submission") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const pid = Number(path.split("/")[3]);
        if (!pid) return json({ error: "bad payment id" }, 400, origin);
        return await handleSetPaymentSubmission(request, env, origin, pid);
      }
      if (path.startsWith("/admin/customers/") && path.endsWith("/payments") && request.method === "POST") {
        const whoPay = await requireAuth(request, env);
        if (!whoPay) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/customers/".length, -"/payments".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleAddPayment(request, env, origin, id, whoPay);
      }
      if (path.startsWith("/admin/customers/") && path.endsWith("/balances") && request.method === "GET") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const cid = Number(path.split("/")[3]);
        if (!cid) return json({ error: "bad customer id" }, 400, origin);
        return await handleCustomerBalances(request, env, origin, cid);
      }
      /* Exactly /admin/payments/<id> — the /submission route above is matched
         first, and anything else under this prefix falls through. */
      if (/^\/admin\/payments\/\d+$/.test(path) && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const pid = Number(path.slice("/admin/payments/".length));
        if (!pid) return json({ error: "Invalid id" }, 400, origin);
        return await handleUpdatePayment(request, env, origin, pid);
      }
      if (path.startsWith("/admin/payments/") && request.method === "DELETE") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/payments/".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleDeletePayment(request, env, origin, id);
      }
      if (path.startsWith("/admin/submissions/") && path.endsWith("/installs") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/submissions/".length, -"/installs".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleAddInstall(request, env, origin, id);
      }
      /* Specific before general, as the rest of this chain does. Today the
         method is what actually separates this from the DELETE below, so the
         order is convention rather than load-bearing — but the next person to
         add a POST on /admin/installs/ is the one who would find out. */
      /* SCHEDULE EDITING — owner + advisors (sales allow-list). Same edit the
         builder portal makes, so one change updates every view incl. the
         customer portal. */
      {
        const em = path.match(/^\/admin\/installs\/(\d+)\/edit$/);
        if (em && request.method === "POST") {
          const who = await requireAuth(request, env);
          if (!who) return json({ error: "Unauthorized" }, 401, origin);
          const b = await request.json().catch(() => ({}));
          const out = await editInstall(env, { installId: Number(em[1]), date: b.date, days: b.days, reason: b.reason, delay: !!b.delay,
            author: (who && who.name) || (who && who.role === "sales" ? "Advisor" : "Owner"), role: who && who.role === "sales" ? "sales" : "admin" });
          if (!out.error && out.submission_id) {
            const inst = await env.DB.prepare("SELECT item, install_date, days FROM installs WHERE id=?").bind(Number(em[1])).first();
            if (inst) out.warnings = await warningsForStages(env, out.submission_id, [inst]);
          }
          return json(out, out.error ? 400 : 200, origin);
        }
        const sm = path.match(/^\/admin\/submissions\/(\d+)\/(schedule-view|undelay)$/);
        if (sm) {
          const who = await requireAuth(request, env);
          if (!who) return json({ error: "Unauthorized" }, 401, origin);
          const sid = Number(sm[1]);
          if (sm[2] === "schedule-view" && request.method === "GET") {
            return json({ ...(await customerSchedule(env, sid)), open_delays: await openDelays(env, sid) }, 200, origin);
          }
          if (sm[2] === "undelay" && request.method === "POST") {
            const b = await request.json().catch(() => ({}));
            const out = await clearDelay(env, sid, Number(b.note_id), (who && who.name) || "Team", who && who.role === "sales" ? "sales" : "admin");
            return json(out, out.error ? 400 : 200, origin);
          }
        }
      }
      if (path.startsWith("/admin/installs/") && path.endsWith("/done") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/installs/".length, -"/done".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleInstallDone(request, env, origin, id);
      }
      if (path.startsWith("/admin/installs/") && request.method === "DELETE") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/installs/".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleDeleteInstall(request, env, origin, id);
      }
      if (path.startsWith("/admin/customers/") && request.method === "GET") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/customers/".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleGetCustomer(request, env, origin, id);
      }
      if (path.startsWith("/admin/customers/") && request.method === "DELETE") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/customers/".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleDeleteCustomer(request, env, origin, id);
      }

      if (path === "/admin/mailer-test" && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const body = await request.json().catch(() => ({}));
        return await sendMailerTest(env, origin, body && body.submission_id, json, { designLinkFor }, body);
      }
      if (path === "/admin/adjustments/last" && request.method === "GET") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleLastAdjustments(request, env, origin, url);
      }
      if (path.startsWith("/admin/submissions/") && path.endsWith("/closer") && (request.method === "GET" || request.method === "POST")) {
        const sess = await requireAuth(request, env);
        if (!sess) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/submissions/".length, -"/closer".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return request.method === "GET"
          ? await handleGetCloser(request, env, origin, id, sess)
          : await handleSetCloser(request, env, origin, id, sess);
      }
      if (path.startsWith("/admin/submissions/") && path.endsWith("/design-status") && request.method === "GET") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/submissions/".length, -"/design-status".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleDesignStatus(request, env, origin, id);
      }
      if (path.startsWith("/admin/submissions/") && path.endsWith("/colors") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/submissions/".length, -"/colors".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleUpdateColors(request, env, origin, id);
      }
      if (path.startsWith("/admin/submissions/") && path.endsWith("/addon") && request.method === "POST") {
        const who = await requireAuth(request, env);
        if (!who) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/submissions/".length, -"/addon".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleAddonQuote(request, env, origin, id, who.role ? who : null);
      }
      if (path === "/admin/upsells" && request.method === "GET") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleListUpsells(request, env, origin);
      }
      if (path.startsWith("/admin/submissions/") && path.endsWith("/design") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/submissions/".length, -"/design".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleUpdateDesign(request, env, origin, id);
      }
      if (path.startsWith("/admin/submissions/") && path.endsWith("/adjustments") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/submissions/".length, -"/adjustments".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleSetAdjustments(request, env, origin, id);
      }
      if (path.startsWith("/admin/submissions/") && path.endsWith("/pad-upgrade") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/submissions/".length, -"/pad-upgrade".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleSetPadUpgrade(request, env, origin, id);
      }
      if (path.startsWith("/admin/submissions/") && path.endsWith("/adjustment") && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/submissions/".length, -"/adjustment".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleSetAdjustment(request, env, origin, id);
      }
      /* SP-51 pending line items. Apply is admin-only (handler also checks). */
      if (path.startsWith("/admin/submissions/") && path.endsWith("/line-items") && request.method === "GET") {
        const who = await requireAuth(request, env);
        if (!who) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/submissions/".length, -"/line-items".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleListLineItems(env, origin, id);
      }
      if (path.startsWith("/admin/submissions/") && path.endsWith("/line-items") && request.method === "POST") {
        const who = await requireAuth(request, env);
        if (!who) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/submissions/".length, -"/line-items".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleCreateLineItem(request, env, origin, id, who);
      }
      if (path.startsWith("/admin/line-items/") && path.endsWith("/cancel") && request.method === "POST") {
        const who = await requireAuth(request, env);
        if (!who) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/line-items/".length, -"/cancel".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleCancelLineItem(env, origin, id, who);
      }
      if (path.startsWith("/admin/line-items/") && path.endsWith("/apply") && request.method === "POST") {
        const who = await requireAuth(request, env);
        if (!who) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/line-items/".length, -"/apply".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleApplyLineItem(request, env, origin, id, who);
      }
      if (path.startsWith("/admin/line-items/") && path.endsWith("/events") && request.method === "GET") {
        const who = await requireAuth(request, env);
        if (!who) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/line-items/".length, -"/events".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleLineItemEvents(env, origin, id);
      }
      if (path.startsWith("/admin/line-items/") && request.method === "PATCH") {
        const who = await requireAuth(request, env);
        if (!who) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/line-items/".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handlePatchLineItem(request, env, origin, id, who);
      }
      if (path === "/admin/submissions/status" && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleUpdateSubmissionStatus(request, env, origin);
      }
      if (path === "/admin/submissions/lost-reason" && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleSetLostReason(request, env, origin);
      }
      if (path === "/admin/submissions/cleanup-superseded" && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleCleanupSuperseded(request, env, origin);
      }
      if (path === "/admin/submissions/regeocode" && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleRegeocodeSubmissions(request, env, origin);
      }
      if (path === "/admin/submissions/backfill-redline" && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleBackfillQuoteRedline(request, env, origin);
      }
      if (path.startsWith("/admin/submissions/") && request.method === "GET") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/submissions/".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleGetSubmission(request, env, origin, id);
      }

      if (path === "/admin/analytics" && request.method === "GET") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleAnalytics(request, env, origin);
      }

      if (path === "/admin/pricing" && request.method === "GET") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleListPricing(request, env, origin);
      }
      if (path === "/admin/pricing" && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleUpsertPricing(request, env, origin);
      }
      if (path.startsWith("/admin/pricing/") && request.method === "DELETE") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/admin/pricing/".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleDeletePricing(request, env, origin, id);
      }

      // ---- Potentia client CRM ----
      // Every CRM route but login needs the CRM's own database. Failing here
      // with a clear message beats a confusing "no such table" from D1 if the
      // binding was missed during setup.
      if (path.startsWith("/crm/") && path !== "/crm/login" && !env.CRM_DB) {
        return json({ error: "CRM database not connected" }, 503, origin);
      }
      if (path === "/crm/login" && request.method === "POST") {
        // Brute-force lockout: 10 attempts per IP per 15 minutes.
        const rl = await rateLimit(request, env, "login-crm", 10, 900);
        if (!rl.ok) return tooMany(rl.retryAfter, origin);
        return await handleCrmLogin(request, env, origin);
      }
      // Revokes the CRM session and, if sent, the lead-generator unlock too.
      if (path === "/crm/logout" && request.method === "POST") {
        const revoked = await revokeSession(env, "crm", bearerToken(request));
        const unlockRevoked = await revokeSession(env, "leads", request.headers.get("X-Leads-Unlock") || "");
        return json({ ok: true, revoked, unlockRevoked }, 200, origin);
      }
      if (path.startsWith("/crm/clients/") && path.endsWith("/intake") && request.method === "GET") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const cid = Number(path.slice("/crm/clients/".length, -"/intake".length));
        if (!cid) return json({ error: "Invalid id" }, 400, origin);
        return await handleClientIntakeList(request, env, origin, cid);
      }
      if (path.startsWith("/crm/intake/photo/") && request.method === "GET") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const pid = Number(path.slice("/crm/intake/photo/".length));
        if (!pid) return json({ error: "Invalid id" }, 400, origin);
        return await handleIntakePhoto(request, env, origin, pid);
      }
      if (path === "/crm/intake/deposit" && request.method === "POST") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleIntakeDeposit(request, env, origin);
      }

      /* Texting onboarding. The public pair is rate limited per IP; the staff pair
         needs the CRM login like the rest of /crm/*. */
      if (path === "/texting/link" && request.method === "GET") {
        if (!env.CRM_DB) return json({ error: "Unavailable" }, 503, origin);
        const rl = await rateLimit(request, env, "textinglink", 60, 3600);
        if (!rl.ok) return tooMany(rl.retryAfter, origin);
        return await handleTextingLink(request, env, origin);
      }
      if (path === "/texting/submit" && request.method === "POST") {
        if (!env.CRM_DB) return json({ error: "Unavailable" }, 503, origin);
        const rl = await rateLimit(request, env, "textingsubmit", 15, 3600);
        if (!rl.ok) return tooMany(rl.retryAfter, origin);
        return await handleTextingSubmit(request, env, origin);
      }
      if (path === "/crm-discovery/submit" && request.method === "POST") {
        if (!env.CRM_DB) return json({ error: "No disponible" }, 503, origin);
        const rl = await rateLimit(request, env, "discoverysubmit", 15, 3600);
        if (!rl.ok) return tooMany(rl.retryAfter, origin);
        return await handleDiscoverySubmit(request, env, origin);
      }
      if (path === "/crm/discovery" && request.method === "GET") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleDiscoveryList(env, origin);
      }
      if (path === "/crm/texting" && request.method === "GET") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleTextingList(env, origin);
      }
      if (path === "/crm/texting/status" && request.method === "POST") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleTextingStatus(request, env, origin);
      }

      if (path === "/crm/intake" && request.method === "POST") {
        /* Tighter than the contact form's limit: an onboarding sheet is filled
           in once, not repeatedly, and it writes three rows per call. */
        const rl = await rateLimit(request, env, "intake", 20, 3600);
        if (!rl.ok) return tooMany(rl.retryAfter, origin);
        return await handleCrmIntake(request, env, origin);
      }

      if (path === "/crm/lead" && request.method === "POST") {
        const rl = await rateLimit(request, env, "crmlead", 10, 3600);
        if (!rl.ok) return tooMany(rl.retryAfter, origin);
        return await handleCrmLead(request, env, origin, ctx);
      }
      /* Manual trigger for testing. Admin-gated and capped the same as the
         cron path — ?dry=1 sources and dedupes without spending on AI. */
      if (path === "/crm/leads/run-now" && request.method === "POST") {
        const gate = await leadsGate(request, env);
        if (gate) return json({ error: gate.error }, gate.status, origin);
        /* Only pass a limit if the caller actually named one — otherwise the
           pipeline's own default applies. This used to hardcode 5 here as
           well, which quietly overrode it. */
        const limitParam = Number(url.searchParams.get("limit"));
        const limit = isFinite(limitParam) && limitParam > 0 ? limitParam : undefined;
        const dryRun = url.searchParams.get("dry") === "1";
        // ?reseed=1 replaces the search grid from the code's own defaults —
        // needed after changing which segments or cities ship, since the grid
        // is otherwise only ever written once. Drops manual enables with it.
        const reseed = url.searchParams.get("reseed") === "1";
        /* ?rescreen=1 clears the businesses screened out on the free fields,
           so a changed rating or review cut-off is applied to everything
           already seen rather than only to what turns up next. */
        const rescreen = url.searchParams.get("rescreen") === "1";
        /* ?profile=intl runs the international pipeline (Places in MX + site
           crawl for public role emails). ?plan=1 (intl only) makes no paid
           call at all. No profile = domestic, exactly as before. */
        const profile = url.searchParams.get("profile") === "intl" ? "intl" : null;
        const plan = url.searchParams.get("plan") === "1";

        /* Streamed, not awaited. A real run researches five businesses one
           after another and routinely takes several minutes; Cloudflare cuts
           off any request that has sent nothing for 100 seconds, which killed
           the run halfway and showed the page a spinner that never ended.
           Sending the first byte immediately keeps the connection open for as
           long as the run needs, and turns the wait into visible progress.

           One NDJSON object per line: {event:"researching",...} as it goes,
           then a final {event:"done", result:{...}} with the same payload the
           endpoint used to return. */
        const { readable, writable } = new TransformStream();
        const writer = writable.getWriter();
        const enc = new TextEncoder();
        let gone = false;
        const emit = async (evt) => {
          if (gone) return;
          try { await writer.write(enc.encode(JSON.stringify(evt) + "\n")); }
          catch (e) { gone = true; }
        };

        // Floating on purpose: the open response body is what keeps the
        // Worker alive, and awaiting it here would defeat the streaming.
        (async () => {
          try {
            const out = profile === "intl"
              ? await runLeadPipeline(env, {
                  profile: "intl", trigger: "manual_intl", limit, dryRun, plan, reseed,
                  onProgress: emit,
                  deps: { crawlSite: (u) => crawlSite(u, { keepHtml: true }), analyzeLead: analyzeIntlLead }
                })
              : await runLeadPipeline(env, {
                  trigger: "manual", limit, dryRun, reseed, rescreen, onProgress: emit
                });
            await emit({ event: "done", result: out });
          } catch (e) {
            await emit({ event: "error", error: String(e).slice(0, 300) });
          }
          try { await writer.close(); } catch (e) { /* client already gone */ }
        })();

        return new Response(readable, {
          status: 200,
          headers: {
            ...corsHeaders(origin),
            "Content-Type": "application/x-ndjson; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Accel-Buffering": "no"   // no proxy in front should buffer this
          }
        });
      }
      if (path === "/crm/leads/segments" && request.method === "GET") {
        const gate = await leadsGate(request, env);
        if (gate) return json({ error: gate.error }, gate.status, origin);
        await ensureLeadPipelineTables(env);
        if (url.searchParams.get("profile") === "intl") {
          await seedIntlSources(env, false);
          return json({ profile: "intl", segments: await listIntlSegments(env), cities: intlCityList() }, 200, origin);
        }
        // Seed on first read so the toggles are never an empty list.
        await seedLeadSources(env, false);
        /* trades maps every search term the grid can produce to the name the
           CRM shows for it, so the sub-categories on offer are the ones the
           pipeline can actually generate. */
        return json({ segments: await listSegments(env), trades: tradeLabels() }, 200, origin);
      }
      if (path === "/crm/leads/segments" && request.method === "POST") {
        const gate = await leadsGate(request, env);
        if (gate) return json({ error: gate.error }, gate.status, origin);
        await ensureLeadPipelineTables(env);
        const body = await request.json().catch(() => ({}));
        try {
          const changed = await setSegmentEnabled(env, body.segment, !!body.enabled);
          return json({ ok: true, changed, segments: await listSegments(env),
                        trades: tradeLabels() }, 200, origin);
        } catch (e) {
          console.error("segments", e && e.stack ? e.stack : e);
          return json({ error: "Could not update that segment" }, 400, origin);
        }
      }
      /* Intl grid toggles: { segment, enabled, city? }. Domestic rows are
         never touched by this endpoint. */
      if (path === "/crm/leads/sources" && request.method === "POST") {
        const gate = await leadsGate(request, env);
        if (gate) return json({ error: gate.error }, gate.status, origin);
        await ensureLeadPipelineTables(env);
        await seedIntlSources(env, false);
        const body = await request.json().catch(() => ({}));
        try {
          const changed = await setIntlSourcesEnabled(env, String(body.segment || ""), !!body.enabled,
                                                      body.city ? String(body.city) : null);
          return json({ ok: true, changed, profile: "intl", segments: await listIntlSegments(env),
                        cities: intlCityList() }, 200, origin);
        } catch (e) {
          return json({ error: String(e.message || e).slice(0, 200) }, 400, origin);
        }
      }
      if (path === "/crm/leads/recheck" && request.method === "POST") {
        const gate = await leadsGate(request, env);
        if (gate) return json({ error: gate.error }, gate.status, origin);

        /* Streamed like a run, and for the same reason: each site is a fresh
           speed test and fifty of them is well past the 100 seconds Cloudflare
           will hold a silent request open. */
        const { readable, writable } = new TransformStream();
        const writer = writable.getWriter();
        const enc = new TextEncoder();
        let gone = false;
        const emit = async (evt) => {
          if (gone) return;
          try { await writer.write(enc.encode(JSON.stringify(evt) + "\n")); }
          catch (e) { gone = true; }
        };

        (async () => {
          try {
            /* Both: recheckLeads reads client_calls, which belongs to the CRM
               tables rather than the pipeline's. */
            await ensureCrmTables(env);
            const out = await recheckLeads(env, {
              limit: Number(url.searchParams.get("limit")) || undefined,
              onProgress: emit
            });
            await emit({ event: "done", result: out });
          } catch (e) {
            await emit({ event: "error", error: String(e).slice(0, 300) });
          }
          try { await writer.close(); } catch (e) { /* client already gone */ }
        })();

        return new Response(readable, {
          status: 200,
          headers: {
            ...corsHeaders(origin),
            "Content-Type": "application/x-ndjson; charset=utf-8",
            "Cache-Control": "no-store",
            "X-Accel-Buffering": "no"
          }
        });
      }
      if (path === "/crm/leads/runs" && request.method === "GET") {
        const gate = await leadsGate(request, env);
        if (gate) return json({ error: gate.error }, gate.status, origin);
        await ensureLeadPipelineTables(env);
        const rows = await env.CRM_DB.prepare(
          "SELECT * FROM enrichment_runs ORDER BY id DESC LIMIT 30"
        ).all();
        return json({ runs: rows.results || [] }, 200, origin);
      }
      if (path === "/crm/packages" && request.method === "GET") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        /* Behind CRM auth because it carries the build prices, which are not
           public. The labels alone would be harmless; the prices are why this
           is an endpoint and not a constant in the page. */
        return json({ packages: CRM_PACKAGE_LIST }, 200, origin);
      }
      if (path === "/crm/segment-names" && request.method === "GET") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        /* Names only, and deliberately not behind the generator's lock: what a
           category is CALLED is how leads read in the list, and a caller never
           unlocks the generator. The counts and the toggles stay locked.

           Served rather than duplicated in the page, so "Home Services" is
           written once. */
        return json({
          segments: SEGMENTS.map((s) => ({ key: s.key, label: s.label })),
          trades: tradeLabels()
        }, 200, origin);
      }
      if (path === "/crm/leads/unlock" && request.method === "POST") {
        const rl = await rateLimit(request, env, "login-leads", 10, 900);
        if (!rl.ok) return tooMany(rl.retryAfter, origin);
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const secret = leadsPassword(env);
        if (!secret || !sessionSecret(env, "leads")) {
          return json({ error: "No lead generator password is set. Add LEADS_PASSWORD as a secret on the Worker." }, 503, origin);
        }
        const body = await request.json().catch(() => ({}));
        const given = typeof body.password === "string" ? body.password : "";
        if (!timingSafeEqual(given, secret)) {
          return json({ error: "Wrong password" }, 401, origin);
        }
        const unlock = await issueSession(env, "leads");
        if (!unlock) return json({ error: "Server not configured" }, 503, origin);
        return json({ ok: true, unlock }, 200, origin);
      }
      if (path === "/crm/callers" && request.method === "GET") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        await ensureCrmTables(env);
        /* The people on the phones, from CRM_CALLERS (comma-separated) so the
           roster changes without a deploy. Names already in the call log are
           merged in so history never loses an owner who has since left the
           list. */
        const roster = String(env.CRM_CALLERS || DEFAULT_CALLERS)
          .split(",").map((n) => n.trim()).filter(Boolean);
        const rows = await env.CRM_DB.prepare(
          `SELECT logged_by AS name, COUNT(*) AS calls FROM client_calls
            WHERE logged_by IS NOT NULL AND logged_by != ''
            GROUP BY logged_by ORDER BY calls DESC LIMIT 50`
        ).all();
        const owners = await env.CRM_DB.prepare(
          "SELECT owner AS name, COUNT(*) AS leads FROM clients WHERE owner IS NOT NULL AND owner != '' GROUP BY owner"
        ).all();
        const seen = {};
        for (const n of roster) seen[n] = true;
        for (const r of rows.results || []) seen[r.name] = true;
        for (const r of owners.results || []) seen[r.name] = true;
        return json({ callers: Object.keys(seen).sort(), roster }, 200, origin);
      }
      if (path === "/crm/analytics" && request.method === "GET") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleCrmAnalytics(request, env, origin);
      }
      /* Intl Phase 3: International view. CRM login only (reading and moving
         leads, no spend). Every query is scoped to source = 'pipeline_intl'. */
      if (path.startsWith("/crm/intl/")) {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        if (path === "/crm/intl/leads" && request.method === "GET") {
          return json(await listIntlLeads(env), 200, origin);
        }
        if (path === "/crm/intl/leads/status" && request.method === "POST") {
          const body = await request.json().catch(() => ({}));
          const out = await setIntlLeadStatus(env, body.ids, String(body.status || ""));
          return json(out, out.error ? 400 : 200, origin);
        }
        const ev = path.match(/^\/crm\/intl\/leads\/(\d+)\/evidence$/);
        if (ev && request.method === "GET") {
          const out = await intlLeadEvidence(env, Number(ev[1]));
          return out ? json(out, 200, origin) : json({ error: "Not found" }, 404, origin);
        }
        if (path === "/crm/intl/duplicates" && request.method === "GET") {
          return json({ duplicates: await listIntlDuplicates(env) }, 200, origin);
        }
        const dm = path.match(/^\/crm\/intl\/duplicates\/(\d+)$/);
        if (dm && request.method === "POST") {
          const body = await request.json().catch(() => ({}));
          const out = await resolveIntlDuplicate(env, Number(dm[1]), String(body.action || ""));
          return json(out, out.error ? 400 : 200, origin);
        }
        /* Phase 4: templates, suppressions, draft campaigns. No sending. */
        const body4 = request.method === "POST" ? await request.json().catch(() => ({})) : null;
        const reply = (out) => json(out, out.error ? (out.status || 400) : 200, origin);
        if (path === "/crm/intl/templates") {
          if (request.method === "GET") return json({ templates: await listTemplates(env) }, 200, origin);
          if (request.method === "POST") return reply(await saveTemplate(env, body4));
        }
        if (path === "/crm/intl/suppressions") {
          if (request.method === "GET") return json({ suppressions: await listSuppressions(env) }, 200, origin);
          if (request.method === "POST") return reply(await addSuppression(env, String(body4.kind || ""), body4.value, body4.reason, "manual"));
        }
        if (path === "/crm/intl/campaigns") {
          if (request.method === "GET") return json({ campaigns: await listCampaigns(env) }, 200, origin);
          if (request.method === "POST") return reply(await createDraftCampaign(env, body4));
        }
        const cm = path.match(/^\/crm\/intl\/campaigns\/(\d+)(\/status)?$/);
        if (cm && !cm[2] && request.method === "GET") {
          const out = await getCampaign(env, Number(cm[1]));
          return out ? json(out, 200, origin) : json({ error: "Not found" }, 404, origin);
        }
        if (cm && cm[2] && request.method === "POST") return reply(await setCampaignStatus(env, Number(cm[1]), String(body4.status || ""), body4));
        /* Phase 5: send controls. Kill switch is env-only (read here, never set). */
        if (path === "/crm/intl/send/status" && request.method === "GET") return json(await sendStatus(env), 200, origin);
        const sa = path.match(/^\/crm\/intl\/campaigns\/(\d+)\/(nando-approve|dry-run|resume|report)$/);
        if (sa) {
          const id = Number(sa[1]);
          if (sa[2] === "report" && request.method === "GET") return reply(await dryRunReport(env, id));
          if (request.method === "POST") {
            if (sa[2] === "nando-approve") return reply(await nandoApprove(env, id, body4));
            if (sa[2] === "dry-run") return reply(await setDryRun(env, id, body4));
            if (sa[2] === "resume") return reply(await resumeCampaign(env, id));
          }
        }
        const mm = path.match(/^\/crm\/intl\/messages\/(\d+)$/);
        if (mm && request.method === "POST") return reply(await editMessage(env, Number(mm[1]), body4));
        return json({ error: "Not found" }, 404, origin);
      }
      if (path === "/crm/clients" && request.method === "GET") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleCrmListClients(request, env, origin);
      }
      if (path === "/crm/clients" && request.method === "POST") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleCrmCreateClient(request, env, origin);
      }
      if (path.startsWith("/crm/clients/") && path.endsWith("/notes") && request.method === "POST") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/crm/clients/".length, -"/notes".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleCrmAddNote(request, env, origin, id);
      }
      if (path.startsWith("/crm/clients/") && path.endsWith("/payments") && request.method === "POST") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/crm/clients/".length, -"/payments".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleCrmAddPayment(request, env, origin, id);
      }
      if (path.startsWith("/crm/clients/") && path.endsWith("/calls") && request.method === "POST") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/crm/clients/".length, -"/calls".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleCrmAddCall(request, env, origin, id);
      }
      if (path.startsWith("/crm/calls/") && request.method === "DELETE") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/crm/calls/".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleCrmDeleteCall(request, env, origin, id);
      }
      if (path.startsWith("/crm/clients/") && path.endsWith("/tasks") && request.method === "POST") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/crm/clients/".length, -"/tasks".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleCrmAddTask(request, env, origin, id);
      }
      if (path.startsWith("/crm/clients/") && request.method === "GET") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/crm/clients/".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleCrmGetClient(request, env, origin, id);
      }
      if (path.startsWith("/crm/clients/") && request.method === "POST") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/crm/clients/".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleCrmUpdateClient(request, env, origin, id);
      }
      if (path.startsWith("/crm/clients/") && request.method === "DELETE") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/crm/clients/".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleCrmDeleteClient(request, env, origin, id);
      }
      if (path.startsWith("/crm/notes/") && request.method === "DELETE") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/crm/notes/".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleCrmDeleteNote(request, env, origin, id);
      }
      if (path.startsWith("/crm/payments/") && request.method === "DELETE") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/crm/payments/".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleCrmDeletePayment(request, env, origin, id);
      }
      if (path.startsWith("/crm/tasks/") && request.method === "POST") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/crm/tasks/".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleCrmToggleTask(request, env, origin, id);
      }
      if (path.startsWith("/crm/tasks/") && request.method === "DELETE") {
        if (!(await requireCrmAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        const id = Number(path.slice("/crm/tasks/".length));
        if (!id) return json({ error: "Invalid id" }, 400, origin);
        return await handleCrmDeleteTask(request, env, origin, id);
      }

      if (path === "/shed/pricing" && request.method === "GET") {
        return await handlePublicPricing(request, env, origin);
      }
      // A real customer submits once, maybe three times across an evening of
      // revisions. Ten an hour leaves room for a family arguing over colours
      // without leaving room for a flood — and each one of these carries R2
      // uploads and a geocoding call.
      if (path === "/shed/submit" && request.method === "POST") {
        const rl = await rateLimit(request, env, "submit", 10, 3600);
        if (!rl.ok) return tooMany(rl.retryAfter, origin);
        return await handleShedSubmit(request, env, origin, ctx);
      }
      if (path === "/shed/consult" && request.method === "POST") {
        const rl = await rateLimit(request, env, "consult", 10, 3600);
        if (!rl.ok) return tooMany(rl.retryAfter, origin);
        return await handleShedConsult(request, env, origin, ctx);
      }
      if (path === "/shed/pricing-config" && request.method === "GET") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleGetPricingConfig(request, env, origin);
      }
      if (path === "/shed/pricing-config" && request.method === "POST") {
        if (!(await requireAuth(request, env))) return json({ error: "Unauthorized" }, 401, origin);
        return await handleSavePricingConfig(request, env, origin);
      }
      if (path === "/shed/quote" && request.method === "POST") {
        // Deliberately generous. The designer re-prices on every single change
        // — size, colour, each window — so an hour of genuine designing is
        // easily several hundred calls. This endpoint only burns CPU: no
        // writes, no uploads, no API spend. The ceiling is here to stop a
        // runaway loop, not to ration customers.
        const rl = await rateLimit(request, env, "quote", 900, 3600);
        if (!rl.ok) return tooMany(rl.retryAfter, origin);
        return await handleShedQuote(request, env, origin);
      }
      if (path === "/shed/design" && request.method === "POST") {
        // Saved once per quote submission, plus whenever someone shares a
        // build. 40/hour covers heavy use and caps junk rows.
        const rl = await rateLimit(request, env, "design", 40, 3600);
        if (!rl.ok) return tooMany(rl.retryAfter, origin);
        return await handleSaveDesign(request, env, origin);
      }
      if (path.startsWith("/shed/design/") && request.method === "GET") {
        const code = path.slice("/shed/design/".length);
        if (!isDesignCode(code)) return json({ error: "Not found" }, 404, origin);
        // Caps anyone trying to walk the old 8-hex code space.
        const rl = await rateLimit(request, env, "designget", 120, 3600);
        if (!rl.ok) return tooMany(rl.retryAfter, origin);
        return await handleGetDesign(request, env, origin, code);
      }

      /* The customer's own progress page. A customer refreshes it a few times
         a week; 120 an hour is far more than that and still shuts the door on
         anyone working through tokens. */
      if (path.startsWith("/track/") && path.endsWith("/change") && request.method === "POST") {
        const rl = await rateLimit(request, env, "trackchange", 10, 3600);
        if (!rl.ok) return tooMany(rl.retryAfter, origin);
        return await handleTrackChange(request, env, origin, path.slice("/track/".length, -"/change".length));
      }
      if (path.startsWith("/track/") && request.method === "GET") {
        const rl = await rateLimit(request, env, "track", 120, 3600);
        if (!rl.ok) return tooMany(rl.retryAfter, origin);
        return await handleTrack(request, env, origin, path.slice("/track/".length));
      }

      return json({ error: "Not found" }, 404, origin);
    } catch (e) {
      // Detail stays in the Worker logs; clients get a generic message.
      console.error("Unhandled error", request.method, path, e && e.stack ? e.stack : e);
      return json({ error: "Server error" }, 500, origin);
    }
  },

  /* Cron Triggers. Schedule this at an interval of an hour or MORE: Cloudflare
     gives a scheduled handler 30s of CPU below an hour and 15 minutes at an
     hour or above, and this run makes several slow AI calls. Waiting on fetch()
     is not CPU time, so the work fits comfortably in the 15-minute tier and
     would be tight in the 30-second one.

     Wrapped in waitUntil so the run is not cut short when the handler returns,
     and swallowed on error — a failed run is already recorded in
     enrichment_runs, and throwing here just retries the whole thing. */
  async scheduled(event, env, ctx) {
    // Daily 09:00 UTC trigger: auto-dormant stalled ShedPro designs (14 days).
    if (event.cron === "0 9 * * *") {
      if (env.DB) ctx.waitUntil(runAutoDormant(env.DB).catch(() => {}));
      return;
    }
    // Safety net: portal logins for Won+deposit customers a missed event skipped.
    if (env.DB) ctx.waitUntil(autoCustomerLoginSweep(env, { orderHasDeposit }).catch(() => {}));
    // Intl Phase 5 outreach sender: no-op unless OUTREACH_SEND_ENABLED === "true".
    if (env.CRM_DB) ctx.waitUntil(runOutreachTick(env).catch(() => {}));
    if (!env.CRM_DB || !env.GOOGLE_PLACES_API_KEY) return;
    ctx.waitUntil(
      runLeadPipeline(env, { trigger: "cron" }).catch(() => {})
    );
  }
};
