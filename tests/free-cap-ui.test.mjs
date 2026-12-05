/* Free items must be under $250 each: what the admin quote builder and the
 * partner portal show. The admin page talks to the REAL worker over an
 * in-memory database; the partner page is served canned responses built from
 * the real incentive engine (quoteItemsForIncentives, caps).
 *
 * Run: node --test tests/free-cap-ui.test.mjs
 * SHOTS_DIR=/some/dir saves screenshots. Browser cases need Chrome; they skip
 * if none is found.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { DatabaseSync } from "node:sqlite";
import worker from "../worker/index.js";
import { computePricing } from "../worker/pricing.js";
import { quoteItemsForIncentives } from "../worker/partnerincentives.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const SCHEMA = fs.readFileSync(path.join(root, "worker/schema.sql"), "utf8");
const SHOTS = process.env.SHOTS_DIR || "";
const PROD = /^https:\/\/potentia-assistant\.thepotentianetwork\.workers\.dev/;

function chromePath() {
  for (const c of [process.env.CHROME_BIN, "/opt/google/chrome/chrome", "/home/box/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome", "/opt/pw-browsers/chromium-1194/chrome-linux/chrome"].filter(Boolean)) {
    try { fs.accessSync(c, fs.constants.X_OK); return c; } catch {}
  }
  return null;
}
async function loadPlaywright() {
  for (const spec of ["playwright", "playwright-core", "/workspace/sp52-mailer/pw/node_modules/playwright-core/index.js"]) {
    try { const pw = await import(spec); const c = (pw.default || pw).chromium; if (c) return c; } catch {}
  }
  return null;
}
function makeD1(db) {
  function shape(sql) {
    const st = db.prepare(sql); const sel = /^\s*(select|pragma)/i.test(sql);
    return (a) => ({
      first() { return sel ? (st.get(...a) ?? null) : (st.run(...a), null); },
      all() { return { results: st.all(...a) }; },
      run() { if (sel) return { results: st.all(...a) }; const r = st.run(...a); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: Number(r.changes) } }; }
    });
  }
  return { prepare(sql) { const m = shape(sql); return Object.assign({}, m([]), { bind: (...a) => m(a) }); }, async batch(s) { return s.map((x) => x.run()); } };
}
const CFG = { style: "gable", h: 9, w: 12, l: 20, foundation: "pad", elec: "essential", addons: { shutters: true, skylight: true, flowerboxes: true } };
function design() {
  const p = computePricing(CFG);
  return { config: CFG, redline: p.redline, quotedPrice: p.customer };
}
async function boot() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  const now = new Date().toISOString();
  db.prepare("INSERT INTO customers (id,name,email,phone,created_at,updated_at) VALUES (1,'Jordan Example','jordan@example.com','435-555-0100',?,?)").run(now, now);
  db.prepare("INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (1,1,'Jordan Example','jordan@example.com',?,?,?)").run(JSON.stringify(design()), "quoted", now);
  const env = { DB: makeD1(db), CRM_DB: makeD1(new DatabaseSync(":memory:")), ADMIN_PASSWORD: "pw", CRM_PASSWORD: "c", ADMIN_SESSION_SECRET: "k" };
  const res = await worker.fetch(new Request("https://x/admin/login", { method: "POST", headers: { Origin: "https://potentianetwork.com", "Content-Type": "application/json" }, body: JSON.stringify({ password: "pw" }) }), env);
  return { env, tok: (await res.json()).token };
}
function staticServer() {
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, "http://127.0.0.1");
    const file = path.join(root, u.pathname.replace(/^\//, ""));
    if (file.startsWith(root) && fs.existsSync(file) && fs.statSync(file).isFile()) {
      const ext = path.extname(file);
      res.writeHead(200, { "content-type": ext === ".html" ? "text/html; charset=utf-8" : ext === ".css" ? "text/css" : ext === ".js" ? "application/javascript" : "application/octet-stream" });
      return res.end(fs.readFileSync(file));
    }
    res.writeHead(404); res.end("no");
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port })));
}
async function open(t, viewport) {
  const bin = chromePath();
  const chromium = bin && (await loadPlaywright());
  if (!chromium) { t.skip("Chromium/Playwright not present"); return null; }
  const { server, port } = await staticServer();
  const browser = await chromium.launch({ executablePath: bin, args: ["--hide-scrollbars"] });
  const page = await browser.newPage({ viewport });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  return { page, browser, server, base: "http://127.0.0.1:" + port, close: async () => { await browser.close(); server.close(); } };
}
async function proxyToWorker(page, env) {
  await page.route(PROD, async (route) => {
    const req = route.request();
    const u = new URL(req.url());
    const headers = { Origin: "https://potentianetwork.com" };
    const h = await req.allHeaders();
    if (h.authorization) headers.Authorization = h.authorization;
    if (h["content-type"]) headers["Content-Type"] = h["content-type"];
    const body = req.method() === "GET" || req.method() === "HEAD" ? undefined : req.postData() || undefined;
    const res = await worker.fetch(new Request("https://x" + u.pathname + u.search, { method: req.method(), headers, body }), env);
    const text = await res.text();
    await route.fulfill({ status: res.status, headers: { "content-type": "application/json", "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" }, body: text });
  });
}
const shot = async (page, name, opts) => { if (SHOTS) await page.screenshot(Object.assign({ path: path.join(SHOTS, name + ".png") }, opts || {})); };

for (const [label, viewport, tag] of [["390px phone", { width: 390, height: 844 }, "390"], ["desktop", { width: 1280, height: 900 }, "desktop"]]) {
  test("admin quote builder: lines of $250+ are greyed out under Include free, with the message; forcing one through is refused (" + label + ")", { timeout: 90000 }, async (t) => {
    const o = await open(t, viewport); if (!o) return;
    try {
      const { env, tok } = await boot();
      await proxyToWorker(o.page, env);
      await o.page.addInitScript((tk) => localStorage.setItem("potentia_admin_token", tk), tok);
      await o.page.goto(o.base + "/admin-customer.html?id=1", { waitUntil: "domcontentloaded" });
      await o.page.locator(".adj-block").first().waitFor({ state: "attached", timeout: 20000 });
      const folds = o.page.locator("details", { has: o.page.locator(".adj-block") });
      for (let i = 0; i < await folds.count(); i++) { await folds.nth(i).evaluate((d) => { d.open = true; }); }
      const form = o.page.locator(".adj-form").first();
      await form.waitFor({ state: "visible", timeout: 20000 });
      const opts = await form.locator(".adj-item-sel option").evaluateAll((os) => os.map((o) => ({ v: o.value, t: o.textContent, d: o.disabled })));
      const big = opts.filter((x) => x.d);
      const small = opts.filter((x) => !x.d);
      assert.ok(big.length >= 1, "some line is $250 or more: " + JSON.stringify(opts));
      assert.ok(small.length >= 1, "and some lines are still free-able: " + JSON.stringify(opts));
      big.forEach((x) => assert.match(x.t, /Free items must be under \$250\./));
      assert.match(await form.locator(".adj-dir-hint").innerText(), /Free items must be under \$250\./);
      await form.scrollIntoViewIfNeeded();
      await shot(o.page, "admin-" + tag + "-blocked-option");
      /* Force a $250+ line through anyway (a stale page, a hand-edited form):
         the form says so in amber, and so does the worker. */
      await form.locator(".adj-item-sel").evaluate((sel, v) => { Array.from(sel.options).forEach((o) => { o.disabled = false; }); sel.value = v; }, big[0].v);
      await form.locator("button[type=submit]").click();
      const hint = await form.locator(".adj-dir-hint").innerText();
      assert.match(hint, /^Free items must be under \$250\. .+ is \$/);
      await form.locator(".adj-item-sel").evaluate((sel) => { Array.from(sel.options).forEach((o) => { if (o.getAttribute("data-label") && /can.t be free/.test(o.textContent)) o.disabled = true; }); sel.size = sel.options.length; });
      await shot(o.page, "admin-" + tag + "-blocked-message");
      await form.locator(".adj-item-sel").evaluate((sel) => { sel.size = 1; });
      const r = await o.page.evaluate(async ({ item, tk }) => {
        const res = await fetch("https://potentia-assistant.thepotentianetwork.workers.dev/admin/submissions/1/adjustments", { method: "POST", headers: { "Content-Type": "application/json", Authorization: "Bearer " + tk }, body: JSON.stringify({ adjustments: [{ kind: "comp", item }] }) });
        return { status: res.status, data: await res.json() };
      }, { item: big[0].v, tk: tok });
      assert.equal(r.status, 400);
      assert.match(r.data.error, /^Free items must be under \$250\./);
      assert.equal(r.data.code, "free_item_cap");
      /* a line under $250 still saves */
      await form.locator(".adj-item-sel").selectOption(small[0].v);
      await form.locator("button[type=submit]").click();
      await o.page.locator(".adj-kind.adj-comp").first().waitFor({ state: "visible", timeout: 20000 });
      await o.page.locator(".adj-item").first().scrollIntoViewIfNeeded();
      await shot(o.page, "admin-" + tag + "-small-saved");
    } finally { await o.close(); }
  });

  test("partner portal: free items of $250+ can't be ticked and say why; items under $250 can (" + label + ")", { timeout: 90000 }, async (t) => {
    const o = await open(t, viewport); if (!o) return;
    try {
      const d = design();
      const onQuote = quoteItemsForIncentives(d.redline).filter((i) => i.eligible);
      assert.ok(onQuote.some((i) => i.over_cap) && onQuote.some((i) => !i.over_cap), JSON.stringify(onQuote.map((i) => [i.item, i.amount, i.over_cap])));
      const jsonRes = (route, data, status) => route.fulfill({ status: status || 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" }, body: JSON.stringify(data) });
      await o.page.route(PROD, async (route) => {
        const req = route.request();
        const p = new URL(req.url()).pathname;
        if (req.method() === "OPTIONS") return jsonRes(route, {});
        if (p === "/portal/partner/leads/7") return jsonRes(route, { customer: { id: 7, name: "Jordan Example", email: "jordan@example.com", phone: "555-010-0100", created_at: "2026-12-01" }, submissions: [{ id: 58, status: "quoted", build: { w: 12, l: 20, style_label: "Gable" }, design_url: null }], notes: [], calls: [], installs: [] });
        if (p === "/portal/partner/leads/7/billing") return jsonRes(route, { from: "info@shedpro-utah.com", nando_copied: "info@shedpro-utah.com", customer: { id: 7, name: "Jordan Example", email: "jordan@example.com" }, closers: [], closer_default: "", invoices: [], quotes: [{ submission_id: 58, status: "quoted", billable: true, total: 18441, deposit_total: 9221 }] });
        if (p === "/portal/partner/leads/7/incentives") {
          return jsonRes(route, { ok: true, locked: null, caps: { freeCap: 250, freeItemMax: 250, freeItemMessage: "Free items must be under $250.", percentCap: 5, localPercent: 2, localMaxMiles: 25, localOrigin: "Logan", cashCheckSeparate: true, cashCheckLabel: "2.9", cashCheckAllowed: true }, excluded_categories: [], catalog: onQuote, on_quote: onQuote, math: "", local_job: { eligible: false, wanted: false, apply: false, reason: "" }, current: [], current_free: [], current_percent: [], other_adjustments: 0, pad_upgrade: null, submission_id: 58, requests: [], cash_check: { allowed: true, percent_label: "2.9", not_in_caps: true, default_pay_by: "card" } });
        }
        return jsonRes(route, {});
      });
      await o.page.addInitScript(() => localStorage.setItem("potentia_portal_token", "test-token"));
      await o.page.goto(o.base + "/portal-partner-lead.html?id=7", { waitUntil: "domcontentloaded" });
      await o.page.locator(".inc-item").first().waitFor({ state: "attached", timeout: 20000 });
      const rows = await o.page.locator(".inc-item").evaluateAll((ls) => ls.map((l) => ({ text: l.innerText, disabled: l.querySelector("input").disabled })));
      const blocked = rows.filter((r) => r.disabled);
      assert.ok(blocked.length >= 1 && rows.some((r) => !r.disabled));
      blocked.forEach((r) => assert.match(r.text, /Free items must be under \$250\./));
      assert.match(await o.page.locator(".inc-sec-head .inc-cap").first().innerText(), /each under \$250/);
      await o.page.locator(".inc-item.over-cap").first().scrollIntoViewIfNeeded();
      await shot(o.page, "partner-" + tag + "-blocked");
    } finally { await o.close(); }
  });
}
