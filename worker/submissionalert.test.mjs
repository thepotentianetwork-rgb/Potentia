/* Owner submission alerts (SP-37).
 *
 * Run: node --experimental-sqlite --test worker/submissionalert.test.mjs
 * Mail and ntfy are always mocked — this file must never call Resend, ntfy.sh,
 * or any live provider. Tests use a placeholder NTFY_TOPIC, never a real one.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import worker from "./index.js";
import {
  DEFAULT_SUBMISSION_ALERT_TO,
  DEFAULT_SUBMISSION_ALERT_FROM,
  DEFAULT_SUBMISSION_ALERT_FROM_NAME,
  submissionAlertFrom,
  submissionAlertFromHeader,
  buildSubmissionAlert,
  submissionAlertRecipients,
  parseSubmissionAlertRecipients,
  shouldSkipSubmissionAlert,
  deliverSubmissionAlert,
  scheduleSubmissionAlert,
  buildSubmissionAlertPush,
  submissionAlertNtfyEndpoint,
  DEFAULT_NTFY_URL
} from "./submissionalert.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const SCHEMA = fs.readFileSync(path.join(here, "schema.sql"), "utf8");

function makeD1(db) {
  function shape(sql) {
    const st = db.prepare(sql);
    const sel = /^\s*(select|pragma)/i.test(sql);
    return (a) => ({
      first() { return sel ? (st.get(...a) ?? null) : (st.run(...a), null); },
      all() { return { results: st.all(...a) }; },
      run() {
        if (sel) return { results: st.all(...a) };
        const r = st.run(...a);
        return { meta: { last_row_id: Number(r.lastInsertRowid), changes: Number(r.changes) } };
      }
    });
  }
  return { prepare(sql) { const m = shape(sql); return { ...m([]), bind: (...a) => m(a) }; },
           async batch(st) { return st.map((x) => x.run()); } };
}

function makeCtx() {
  const pending = [];
  return {
    ctx: { waitUntil(p) { pending.push(Promise.resolve(p)); } },
    async flush() { await Promise.all(pending.splice(0)); }
  };
}

function mkEnv(extra = {}) {
  const shed = new DatabaseSync(":memory:");
  const crm = new DatabaseSync(":memory:");
  shed.exec(SCHEMA);
  const sent = [];
  const env = {
    DB: makeD1(shed),
    CRM_DB: makeD1(crm),
    ADMIN_PASSWORD: "pw",
    CRM_PASSWORD: "c",
    ADMIN_SESSION_SECRET: "k",
    sendShedProEmail: async (msg) => { sent.push(msg); return { ok: true, id: "mock-" + sent.length }; },
    ...extra
  };
  return { shed, crm, env, sent };
}

async function call(env, method, path, { body, token, ctx } = {}) {
  const headers = { Origin: "https://potentianetwork.com" };
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers.Authorization = "Bearer " + token;
  const res = await worker.fetch(
    new Request("https://x" + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined }),
    env,
    ctx
  );
  let data = null;
  try { data = await res.json(); } catch (e) {}
  return { status: res.status, data };
}

const PRICEY_CONFIG = {
  style: "gable",
  w: 12,
  l: 20,
  quotedPrice: 12345,
  estimateAtRequest: 9876,
  redline: { customer: 12345, cost: 8000 }
};

test("default recipient is info@; From is alerts@ on the verified domain; env can override both", async () => {
  assert.equal(DEFAULT_SUBMISSION_ALERT_TO, "info@shedpro-utah.com");
  assert.equal(DEFAULT_SUBMISSION_ALERT_FROM, "alerts@potentianetwork.com");
  assert.equal(DEFAULT_SUBMISSION_ALERT_FROM_NAME, "ShedPro Alerts");
  assert.deepEqual(submissionAlertFrom({}), { email: DEFAULT_SUBMISSION_ALERT_FROM, name: DEFAULT_SUBMISSION_ALERT_FROM_NAME });
  assert.equal(submissionAlertFromHeader({}), "ShedPro Alerts <alerts@potentianetwork.com>");
  assert.deepEqual(submissionAlertFrom({ SUBMISSION_ALERT_FROM: "ops@potentianetwork.com" }), { email: "ops@potentianetwork.com", name: "ShedPro Alerts" });
  assert.equal(submissionAlertFromHeader({ SUBMISSION_ALERT_FROM: "Nando <nando@potentianetwork.com>" }), "Nando <nando@potentianetwork.com>");
  assert.deepEqual(parseSubmissionAlertRecipients("a@x.com, b@y.com;b@y.com"), ["a@x.com", "b@y.com"]);
  const { env, shed } = mkEnv();
  assert.deepEqual(await submissionAlertRecipients(env), [DEFAULT_SUBMISSION_ALERT_TO]);
  env.SUBMISSION_ALERT_TO = "info@shedpro-utah.com, katie@shedpro-utah.com";
  assert.deepEqual(await submissionAlertRecipients(env), ["info@shedpro-utah.com", "katie@shedpro-utah.com"]);
  delete env.SUBMISSION_ALERT_TO;
  shed.exec("CREATE TABLE app_settings (key TEXT PRIMARY KEY, value TEXT)");
  shed.exec("INSERT INTO app_settings (key, value) VALUES ('submission_alert_to', 'katie@shedpro-utah.com')");
  assert.deepEqual(await submissionAlertRecipients(env), ["katie@shedpro-utah.com"]);
});

test("when From is overridden to match To, the alert still sends", async () => {
  const { env, sent } = mkEnv();
  env.SUBMISSION_ALERT_FROM = DEFAULT_SUBMISSION_ALERT_TO;
  const hook = await deliverSubmissionAlert(env, {
    kind: "shed_submit",
    id: 11,
    actorKind: "public",
    customerId: 1,
    name: "Dana West",
    email: "dana@westfamily.com"
  });
  assert.equal(hook.ok, true);
  assert.equal(sent.length, 1);
  assert.equal(sent[0].from, DEFAULT_SUBMISSION_ALERT_TO);
  assert.deepEqual(sent[0].to, [DEFAULT_SUBMISSION_ALERT_TO]);

  delete env.sendShedProEmail;
  const calls = [];
  env.RESEND_API_KEY = "re_test_not_real";
  env.fetch = async (url, opts) => {
    calls.push({ url, opts });
    return { status: 200, json: async () => ({ id: "email_same" }) };
  };
  const viaResend = await deliverSubmissionAlert(env, {
    kind: "shed_consult",
    id: 12,
    actorKind: "public",
    customerId: 2,
    name: "Rene",
    email: "rene@westfamily.com"
  });
  assert.equal(viaResend.ok, true);
  assert.equal(calls.length, 1);
  const body = JSON.parse(calls[0].opts.body);
  assert.deepEqual(body.to, [DEFAULT_SUBMISSION_ALERT_TO]);
  assert.match(body.from, /info@shedpro-utah.com/);
  assert.match(body.from, /ShedPro Alerts/);
  assert.ok(!body.cc && !body.bcc);
});

test("alert body has name, source, style/size, phone, email, CRM link, and no prices", () => {
  const built = buildSubmissionAlert({}, {
    kind: "shed_submit",
    customerId: 42,
    name: "Dana <b>West</b>",
    email: "dana@westfamily.com",
    phone: "(435) 555-0101",
    source: "Designer quote",
    config: PRICEY_CONFIG
  });
  assert.match(built.subject, /Dana/);
  assert.match(built.subject, /Designer quote/);
  assert.match(built.text, /Dana <b>West<\/b>/);
  assert.match(built.text, /Designer quote/);
  assert.match(built.text, /12x20 ft/);
  assert.match(built.text, /Gable \/ A-Frame/);
  assert.match(built.text, /\(435\) 555-0101/);
  assert.match(built.text, /dana@westfamily.com/);
  assert.match(built.text, /admin-customer\.html\?id=42/);
  assert.match(built.html, /admin-customer\.html\?id=42/);
  assert.match(built.html, /Dana &lt;b&gt;West&lt;\/b&gt;/);
  assert.equal(built.from, DEFAULT_SUBMISSION_ALERT_FROM);
  assert.equal(built.from_name, DEFAULT_SUBMISSION_ALERT_FROM_NAME);
  const blob = built.subject + built.text + built.html;
  assert.doesNotMatch(blob, /12345|9876|8000|quotedPrice|redline|\$/);
});

test("website CRM leads link to the client page, not admin-customer", () => {
  const built = buildSubmissionAlert({}, { kind: "crm_lead", clientId: 9, name: "Pat", source: "Website inquiry" });
  assert.match(built.text, /crm-client\.html\?id=9/);
  assert.doesNotMatch(built.text, /admin-customer/);
});

test("admin, honeypot, and obvious test leads are skipped", () => {
  assert.equal(shouldSkipSubmissionAlert({ actorKind: "admin", name: "Dana", email: "dana@westfamily.com" }), true);
  assert.equal(shouldSkipSubmissionAlert({ actorKind: "public", honeypot: true, name: "Dana", email: "dana@westfamily.com" }), true);
  assert.equal(shouldSkipSubmissionAlert({ actorKind: "public", name: "Test User", email: "dana@westfamily.com" }), true);
  assert.equal(shouldSkipSubmissionAlert({ actorKind: "public", name: "Dana", email: "dana@example.com" }), true);
  assert.equal(shouldSkipSubmissionAlert({ actorKind: "public", name: "Dana", email: "dana@westfamily.com" }), false);
  assert.equal(shouldSkipSubmissionAlert({ actorKind: "partner", name: "Dana", email: "dana@westfamily.com" }), false);
});

test("public designer submit sends one owner alert via waitUntil", async () => {
  const { env, shed } = mkEnv();
  const sent = [];
  let release;
  const hold = new Promise((resolve) => { release = resolve; });
  env.sendShedProEmail = async (msg) => {
    sent.push(msg);
    await hold;
    return { ok: true, id: "mock-held" };
  };
  const { ctx, flush } = makeCtx();
  const res = await call(env, "POST", "/shed/submit", {
    ctx,
    body: {
      name: "Dana West",
      email: "dana@westfamily.com",
      phone: "4355550101",
      config: { style: "barn", w: 10, l: 16 },
      quotedPrice: 12345
    }
  });
  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  // The response must come back while mail is still held — waitUntil, not await.
  assert.equal(shed.prepare("SELECT COUNT(*) AS n FROM submissions").get().n, 1);
  release();
  await flush();
  assert.equal(sent.length, 1);
  const msg = sent[0];
  assert.deepEqual(msg.to, [DEFAULT_SUBMISSION_ALERT_TO]);
  assert.equal(msg.from, DEFAULT_SUBMISSION_ALERT_FROM);
  assert.equal(msg.from_name, DEFAULT_SUBMISSION_ALERT_FROM_NAME);
  assert.match(msg.subject, /Dana West/);
  assert.match(msg.body, /Designer quote/);
  assert.match(msg.body, /10x16 ft/);
  assert.match(msg.body, /Barn/);
  assert.match(msg.body, /4355550101/);
  assert.match(msg.body, /dana@westfamily.com/);
  assert.match(msg.body, /admin-customer\.html\?id=/);
  assert.doesNotMatch(msg.body + msg.html, /12345|\$/);
  assert.ok(!msg.cc && !msg.bcc, "customer must never be copied");
  assert.ok(!String(msg.to).includes("dana@westfamily.com"));
  const rows = shed.prepare("SELECT * FROM submissions").all();
  assert.equal(rows.length, 1);
});

test("honeypot submit stores nothing and sends no alert", async () => {
  const { env, sent, shed } = mkEnv();
  const { ctx, flush } = makeCtx();
  const res = await call(env, "POST", "/shed/submit", {
    ctx,
    body: { name: "Bot", email: "bot@westfamily.com", website: "https://spam.test" }
  });
  assert.equal(res.status, 200);
  await flush();
  assert.equal(sent.length, 0);
  assert.equal(shed.prepare("SELECT COUNT(*) AS n FROM submissions").get().n, 0);
});

test("example.com and 'Test User' submissions are stored but not alerted", async () => {
  const { env, sent } = mkEnv();
  const { ctx, flush } = makeCtx();
  assert.equal((await call(env, "POST", "/shed/submit", {
    ctx, body: { name: "Dana", email: "dana@example.com", phone: "4355550101" }
  })).status, 200);
  assert.equal((await call(env, "POST", "/shed/submit", {
    ctx, body: { name: "Test User", email: "real@westfamily.com", phone: "4355550202" }
  })).status, 200);
  await flush();
  assert.equal(sent.length, 0);
});

test("admin-created designer submit is stored but not alerted", async () => {
  const { env, sent, shed } = mkEnv();
  const { ctx, flush } = makeCtx();
  const tok = (await call(env, "POST", "/admin/login", { body: { password: "pw" } })).data.token;
  const res = await call(env, "POST", "/shed/submit", {
    ctx, token: tok,
    body: { name: "Walk-in", email: "walkin@westfamily.com", phone: "4355550303", config: { style: "hip", w: 8, l: 12 } }
  });
  assert.equal(res.status, 200);
  await flush();
  assert.equal(sent.length, 0);
  assert.equal(shed.prepare("SELECT COUNT(*) AS n FROM submissions").get().n, 1);
});

test("partner-created new lead is alerted", async () => {
  const { env, sent } = mkEnv();
  const { ctx, flush } = makeCtx();
  const admin = (await call(env, "POST", "/admin/login", { body: { password: "pw" } })).data.token;
  const created = (await call(env, "POST", "/portal/users", {
    token: admin,
    body: { role: "partner", login: "kayden@ab.com", name: "Kayden", sales_team: "absolute_built" }
  })).data;
  assert.equal(created.ok, true, created);
  const partner = (await call(env, "POST", "/portal/login", {
    body: { portal: "team", login: "kayden@ab.com", password: created.password }
  })).data.token;
  assert.ok(partner);
  const res = await call(env, "POST", "/shed/submit", {
    ctx, token: partner,
    body: { name: "Jordan Lee", email: "jordan@lee.com", phone: "4355550404", config: { style: "leanto", w: 8, l: 16 } }
  });
  assert.equal(res.status, 200);
  await flush();
  assert.equal(sent.length, 1, JSON.stringify(sent));
  assert.match(sent[0].subject + sent[0].body, /Partner lead/);
  assert.match(sent[0].body, /Kayden/);
  assert.match(sent[0].body, /Lean-To/);
});

test("consult request is alerted without the estimate in the email", async () => {
  const { env, sent } = mkEnv();
  const { ctx, flush } = makeCtx();
  const res = await call(env, "POST", "/shed/consult", {
    ctx,
    body: {
      name: "Rene",
      phone: "4355550202",
      email: "rene@westfamily.com",
      stepIndex: 2,
      config: { style: "gable", w: 12, l: 20 }
    }
  });
  assert.equal(res.status, 200);
  await flush();
  assert.equal(sent.length, 1);
  assert.match(sent[0].body, /Consult request/);
  assert.match(sent[0].body, /Rene/);
  assert.match(sent[0].body, /12x20 ft/);
  assert.doesNotMatch(sent[0].body + (sent[0].html || ""), /\$|estimateAtRequest/);
});

test("new website CRM lead is alerted; a repeat inquiry is not; honeypot is ignored", async () => {
  const { env, sent, crm } = mkEnv();
  const { ctx, flush } = makeCtx();
  const first = await call(env, "POST", "/crm/lead", {
    ctx, body: { name: "Pat Mora", email: "pat@mora.com", phone: "8015550111", service: "Website" }
  });
  assert.equal(first.status, 200);
  assert.ok(first.data.id);
  await flush();
  assert.equal(sent.length, 1);
  assert.match(sent[0].body, /Website inquiry/);
  assert.match(sent[0].body, /Pat Mora/);
  assert.match(sent[0].body, /crm-client\.html\?id=/);
  assert.match(sent[0].body, /Website/);

  const again = await call(env, "POST", "/crm/lead", {
    ctx, body: { name: "Pat Mora", email: "pat@mora.com", message: "Following up" }
  });
  assert.equal(again.status, 200);
  assert.equal(again.data.existing, true);
  await flush();
  assert.equal(sent.length, 1);

  const bot = await call(env, "POST", "/crm/lead", {
    ctx, body: { name: "Spam", email: "spam@mora.com", website: "http://bot" }
  });
  assert.equal(bot.status, 200);
  await flush();
  assert.equal(sent.length, 1);
  assert.equal(crm.prepare("SELECT COUNT(*) AS n FROM clients").get().n, 1);
});

test("a mailer throw does not fail the submission (fail open)", async () => {
  const { env, shed } = mkEnv();
  env.sendShedProEmail = async () => { throw new Error("provider down"); };
  const { ctx, flush } = makeCtx();
  const res = await call(env, "POST", "/shed/submit", {
    ctx, body: { name: "Dana West", email: "dana@westfamily.com" }
  });
  assert.equal(res.status, 200);
  assert.equal(res.data.ok, true);
  await flush();
  assert.equal(shed.prepare("SELECT COUNT(*) AS n FROM submissions").get().n, 1);
});

test("one submission is claimed once — a second deliver is a no-op", async () => {
  const { env, sent } = mkEnv();
  const payload = {
    kind: "shed_submit",
    id: 7,
    actorKind: "public",
    customerId: 1,
    name: "Dana",
    email: "dana@westfamily.com"
  };
  env.shedId = 7;
  // Insert a claim row by delivering once, then again.
  const first = await deliverSubmissionAlert(env, payload);
  const second = await deliverSubmissionAlert(env, payload);
  assert.equal(sent.length, 1);
  assert.equal(second.skipped, true);
  assert.ok(first.ok);
});

test("without the hook, alerts use Resend only — and never the customer address", async () => {
  const { env, sent } = mkEnv();
  delete env.sendShedProEmail;
  const calls = [];
  env.RESEND_API_KEY = "re_test_not_real";
  env.fetch = async (url, opts) => {
    calls.push({ url, opts });
    return { status: 200, json: async () => ({ id: "email_1" }) };
  };
  const { ctx, flush } = makeCtx();
  const res = await call(env, "POST", "/shed/consult", {
    ctx, body: { name: "Rene", phone: "4355550202", email: "rene@westfamily.com" }
  });
  assert.equal(res.status, 200);
  await flush();
  assert.equal(sent.length, 0);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.resend.com/emails");
  const body = JSON.parse(calls[0].opts.body);
  assert.deepEqual(body.to, [DEFAULT_SUBMISSION_ALERT_TO]);
  assert.match(body.from, /alerts@potentianetwork.com/);
  assert.match(body.from, /ShedPro Alerts/);
  assert.ok(!JSON.stringify(body).includes("rene@westfamily.com") || body.text.includes("rene@westfamily.com"),
    "customer email may appear as the lead's contact, not as a recipient");
  assert.deepEqual(body.to, [DEFAULT_SUBMISSION_ALERT_TO]);
  assert.ok(!body.cc && !body.bcc);
  assert.match(calls[0].opts.headers["Idempotency-Key"], /^submission-alert\/shed_consult\//);
});

test("SUBMISSION_ALERT_ENABLED=0 skips sending", async () => {
  const { env, sent } = mkEnv({ SUBMISSION_ALERT_ENABLED: "0" });
  const { ctx, flush } = makeCtx();
  assert.equal((await call(env, "POST", "/shed/submit", {
    ctx, body: { name: "Dana West", email: "dana@westfamily.com" }
  })).status, 200);
  await flush();
  assert.equal(sent.length, 0);
});

test("scheduleSubmissionAlert uses waitUntil when ctx is present", async () => {
  const { env, sent } = mkEnv();
  const { ctx, flush } = makeCtx();
  scheduleSubmissionAlert(ctx, env, {
    kind: "shed_submit", id: 3, actorKind: "public", customerId: 1,
    name: "Dana", email: "dana@westfamily.com"
  });
  assert.equal(sent.length, 0);
  await flush();
  assert.equal(sent.length, 1);
});

const TEST_NTFY_TOPIC = "test-ntfy-topic";
const TEST_NTFY_URL = "https://ntfy.example.test";

test("push payload is title + one-line source/shed, with a CRM click link and no PII prices", () => {
  const push = buildSubmissionAlertPush({}, {
    kind: "shed_submit",
    customerId: 42,
    name: "Dana West",
    email: "dana@westfamily.com",
    phone: "(435) 555-0101",
    source: "Designer quote",
    config: { style: "gable", w: 12, l: 20, quotedPrice: 12345, redline: { customer: 12345 } }
  });
  assert.equal(push.title, "New ShedPro lead: Dana West");
  assert.equal(push.body, "Designer quote, 12x20 Gable / A-Frame");
  assert.equal(push.click, "https://www.potentianetwork.com/admin-customer.html?id=42");
  const blob = push.title + " " + push.body + " " + push.click + " " + (push.tags || "");
  assert.doesNotMatch(blob, /12345|9876|quotedPrice|redline|\$|435|555-0101|dana@westfamily\.com/);
});

test("NTFY_TOPIC unset skips the push; a placeholder topic posts to NTFY_URL", () => {
  assert.equal(submissionAlertNtfyEndpoint({}), null);
  assert.equal(submissionAlertNtfyEndpoint({ NTFY_TOPIC: "" }), null);
  assert.equal(submissionAlertNtfyEndpoint({ NTFY_TOPIC: TEST_NTFY_TOPIC }), DEFAULT_NTFY_URL + "/" + TEST_NTFY_TOPIC);
  assert.equal(
    submissionAlertNtfyEndpoint({ NTFY_TOPIC: TEST_NTFY_TOPIC, NTFY_URL: TEST_NTFY_URL + "/" }),
    TEST_NTFY_URL + "/" + TEST_NTFY_TOPIC
  );
  assert.equal(submissionAlertNtfyEndpoint({ NTFY_TOPIC: "bad/topic" }), null);
});

test("a public submit sends email and ntfy independently on the same claim", async () => {
  const { env, sent } = mkEnv();
  const calls = [];
  env.NTFY_TOPIC = TEST_NTFY_TOPIC;
  env.NTFY_URL = TEST_NTFY_URL;
  env.fetch = async (url, opts) => {
    calls.push({ url, opts });
    return { status: 200, json: async () => ({}) };
  };
  const { ctx, flush } = makeCtx();
  const res = await call(env, "POST", "/shed/submit", {
    ctx,
    body: { name: "Dana West", email: "dana@westfamily.com", phone: "4355550101", config: { style: "barn", w: 10, l: 16 } }
  });
  assert.equal(res.status, 200);
  await flush();
  assert.equal(sent.length, 1);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, TEST_NTFY_URL + "/" + TEST_NTFY_TOPIC);
  assert.equal(calls[0].opts.method, "POST");
  assert.equal(calls[0].opts.headers.Title, "New ShedPro lead: Dana West");
  assert.match(calls[0].opts.headers.Click, /admin-customer\.html\?id=/);
  assert.equal(calls[0].opts.body, "Designer quote, 10x16 Barn");
  assert.doesNotMatch(JSON.stringify(calls[0]), /4355550101|dana@westfamily\.com|\$/);
});

test("a mailer failure does not stop the push, and a push failure does not stop email", async () => {
  const { env, sent } = mkEnv();
  env.sendShedProEmail = async () => { throw new Error("provider down"); };
  const calls = [];
  env.NTFY_TOPIC = TEST_NTFY_TOPIC;
  env.NTFY_URL = TEST_NTFY_URL;
  env.fetch = async (url, opts) => {
    calls.push({ url, opts });
    return { status: 200, json: async () => ({}) };
  };
  const first = await deliverSubmissionAlert(env, {
    kind: "shed_submit", id: 21, actorKind: "public", customerId: 1,
    name: "Dana West", email: "dana@westfamily.com", phone: "4355550101",
    source: "Designer quote", config: { style: "gable", w: 12, l: 20 }
  });
  assert.equal(first.email.ok, false);
  assert.equal(first.push.ok, true);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].opts.body, "Designer quote, 12x20 Gable / A-Frame");

  // Fresh env so the claim is new; push throws, email still records.
  const b = mkEnv();
  const pushCalls = [];
  b.env.NTFY_TOPIC = TEST_NTFY_TOPIC;
  b.env.NTFY_URL = TEST_NTFY_URL;
  b.env.fetch = async () => { pushCalls.push(1); throw new Error("ntfy down"); };
  const second = await deliverSubmissionAlert(b.env, {
    kind: "shed_submit", id: 22, actorKind: "public", customerId: 2,
    name: "Rene", email: "rene@westfamily.com", source: "Consult request"
  });
  assert.equal(second.email.ok, true);
  assert.equal(second.push.ok, false);
  assert.equal(b.sent.length, 1);
});

test("push is skipped when NTFY_TOPIC is unset, and a second deliver does not push again", async () => {
  const { env, sent } = mkEnv();
  const calls = [];
  env.fetch = async (url, opts) => { calls.push({ url, opts }); return { status: 200, json: async () => ({}) }; };
  const none = await deliverSubmissionAlert(env, {
    kind: "shed_submit", id: 31, actorKind: "public", customerId: 1,
    name: "Dana", email: "dana@westfamily.com"
  });
  assert.equal(sent.length, 1);
  assert.equal(none.push.skipped, true);
  assert.equal(calls.length, 0);

  env.NTFY_TOPIC = TEST_NTFY_TOPIC;
  env.NTFY_URL = TEST_NTFY_URL;
  const again = await deliverSubmissionAlert(env, {
    kind: "shed_submit", id: 31, actorKind: "public", customerId: 1,
    name: "Dana", email: "dana@westfamily.com"
  });
  assert.equal(again.skipped, true);
  assert.equal(calls.length, 0);
});

test("admin and honeypot events do not send a push", async () => {
  const { env, sent } = mkEnv();
  const calls = [];
  env.NTFY_TOPIC = TEST_NTFY_TOPIC;
  env.NTFY_URL = TEST_NTFY_URL;
  env.fetch = async (url, opts) => { calls.push({ url, opts }); return { status: 200, json: async () => ({}) }; };
  const { ctx, flush } = makeCtx();
  const tok = (await call(env, "POST", "/admin/login", { body: { password: "pw" } })).data.token;
  assert.equal((await call(env, "POST", "/shed/submit", {
    ctx, token: tok,
    body: { name: "Walk-in", email: "walkin@westfamily.com" }
  })).status, 200);
  assert.equal((await call(env, "POST", "/shed/submit", {
    ctx, body: { name: "Bot", email: "bot@westfamily.com", website: "https://spam.test" }
  })).status, 200);
  await flush();
  assert.equal(sent.length, 0);
  assert.equal(calls.length, 0);
});
