/* SP-53: the 6" concrete pad upgrade, in the three places it shows.
 *   admin customer page  (Adjustments: "6" pad upgrade" box with Add / Remove)
 *   partner lead page    (Incentives panel: "Upgrades — 6" concrete pad")
 *   the quote itself     (own line in the Concrete phase; also printed as the PDF)
 * The admin page and the quote talk to the REAL worker code over an in-memory
 * database (page requests are answered by worker.fetch); the partner page is
 * served canned responses built from the same engine. Nothing leaves the box.
 *
 * Run: node --test tests/pad-upgrade-ui.test.mjs
 * SHOTS_DIR=/some/dir saves 390px and desktop screenshots (and the quote PDF).
 * Browser cases need Chrome; they skip if none is found.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { DatabaseSync } from "node:sqlite";
import worker from "../worker/index.js";
import { computePricing } from "../worker/pricing.js";
import { padUpgradeStatus, withPadUpgrade } from "../worker/padupgrade.js";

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
function design(cfg) {
  const config = Object.assign({ style: "gable", h: 9 }, cfg);
  const p = computePricing(config);
  return { config, redline: p.redline, quotedPrice: p.customer };
}
function seed() {
  const db = new DatabaseSync(":memory:");
  db.exec(SCHEMA);
  const now = new Date().toISOString();
  db.prepare("INSERT INTO customers (id,name,email,phone,created_at,updated_at) VALUES (1,'Jordan Example','jordan@example.com','435-555-0100',?,?)").run(now, now);
  const ins = db.prepare("INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (?,?,?,?,?,?,?)");
  ins.run(1, 1, "Jordan Example", "jordan@example.com", JSON.stringify(design({ w: 12, l: 20, foundation: "pad", elec: "essential" })), "quoted", now);
  ins.run(2, 1, "Jordan Example", "jordan@example.com", JSON.stringify(design({ w: 10, l: 16, foundation: "gravel" })), "quoted", now);
  return db;
}
async function boot() {
  const env = { DB: makeD1(seed()), CRM_DB: makeD1(new DatabaseSync(":memory:")), ADMIN_PASSWORD: "pw", CRM_PASSWORD: "c", ADMIN_SESSION_SECRET: "k" };
  const call = async (m, p, b) => {
    const h = { Origin: "https://potentianetwork.com" };
    if (b) h["Content-Type"] = "application/json";
    const res = await worker.fetch(new Request("https://x" + p, { method: m, headers: h, body: b ? JSON.stringify(b) : undefined }), env);
    return res.json().catch(() => null);
  };
  const tok = (await call("POST", "/admin/login", { password: "pw" })).token;
  return { env, tok };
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
  test("admin customer page: the upgrade box offers it on the pad quote only, Add puts it on the quote, Remove takes it off (" + label + ")", { timeout: 90000 }, async (t) => {
    const o = await open(t, viewport); if (!o) return;
    try {
      const { env, tok } = await boot();
      await proxyToWorker(o.page, env);
      await o.page.addInitScript((tk) => localStorage.setItem("potentia_admin_token", tk), tok);
      await o.page.goto(o.base + "/admin-customer.html?id=1", { waitUntil: "domcontentloaded" });
      /* Open the Adjustments fold of quote #1 (the pad quote). */
      const box = o.page.locator(".pad-upgrade");
      await o.page.locator(".adj-block").first().waitFor({ state: "attached", timeout: 20000 });
      const folds = o.page.locator("details", { has: o.page.locator(".adj-block") });
      for (let i = 0; i < await folds.count(); i++) { await folds.nth(i).evaluate((d) => { d.open = true; }); }
      await box.first().waitFor({ state: "visible", timeout: 20000 });
      assert.equal(await box.count(), 1, "offered on the pad quote only — the gravel quote has no box");
      const text = await box.first().innerText();
      assert.match(text, /6.? concrete pad upgrade \(thicker slab\): 240 sq ft . \$4\.50 = \$1,080 before tax/);
      await box.first().scrollIntoViewIfNeeded();
      await shot(o.page, "admin-" + tag + "-option", { fullPage: false });
      await box.locator("button").click();
      await o.page.locator(".adj-kind.adj-upgrade").first().waitFor({ state: "visible", timeout: 20000 });
      const row = await o.page.locator(".adj-item", { has: o.page.locator(".adj-upgrade") }).first().innerText();
      assert.match(row, /6" concrete pad upgrade \(thicker slab\) . 240 sq ft . \$4\.50 = \+\$1,080/);
      assert.match(row, /Concrete phase/);
      await o.page.locator(".adj-item", { has: o.page.locator(".adj-upgrade") }).first().scrollIntoViewIfNeeded();
      await shot(o.page, "admin-" + tag + "-added");
      assert.match(await o.page.locator(".pad-upgrade").first().locator("button").innerText(), /Remove upgrade/);
      /* Remove it again. */
      await o.page.locator(".pad-upgrade").first().locator("button").click();
      await o.page.waitForFunction(() => !document.querySelector(".adj-kind.adj-upgrade"), null, { timeout: 20000 });
      assert.match(await o.page.locator(".pad-upgrade").first().locator("button").innerText(), /Add upgrade/);
    } finally { await o.close(); }
  });

  test("the quote shows the upgrade as its own Concrete line, taxed and deposited with the concrete, and the printed PDF carries it (" + label + ")", { timeout: 90000 }, async (t) => {
    const o = await open(t, viewport); if (!o) return;
    try {
      const { env, tok } = await boot();
      const r = await worker.fetch(new Request("https://x/admin/submissions/1/pad-upgrade", { method: "POST", headers: { Origin: "https://potentianetwork.com", "Content-Type": "application/json", Authorization: "Bearer " + tok }, body: JSON.stringify({ on: true }) }), env);
      assert.equal(r.status, 200);
      await proxyToWorker(o.page, env);
      await o.page.addInitScript((tk) => localStorage.setItem("potentia_admin_token", tk), tok);
      await o.page.goto(o.base + "/quote.html?id=1", { waitUntil: "domcontentloaded" });
      await o.page.getByText("6\" concrete pad upgrade (thicker slab)").first().waitFor({ state: "visible", timeout: 20000 });
      const doc = await o.page.locator("#doc").innerText();
      assert.match(doc, /Phase 1 .{1,3}Concrete Foundation/);
      assert.match(doc, /Concrete Pad \(4" slab\)/);
      assert.match(doc, /6" concrete pad upgrade \(thicker slab\)/);
      assert.match(doc, /6" thick slab/, "the scope of work says 6\", not 4\"");
      assert.doesNotMatch(doc, /4" thick slab/);
      assert.match(doc, /6" Poured Concrete Pad/, "the spec table says 6\" too, not 4\"");
      assert.doesNotMatch(doc, /4" Poured Concrete Pad/);
      const line = o.page.getByText("6\" concrete pad upgrade (thicker slab)").first();
      await line.scrollIntoViewIfNeeded();
      await shot(o.page, "quote-" + tag, { fullPage: false });
      if (SHOTS && tag === "desktop") {
        await shot(o.page, "quote-" + tag + "-full", { fullPage: true });
        const pdf = path.join(SHOTS, "quote-pad-upgrade.pdf");
        await o.page.emulateMedia({ media: "print" });
        await o.page.pdf({ path: pdf, format: "Letter", printBackground: true });
        const txt = execFileSync("pdftotext", ["-layout", pdf, "-"], { encoding: "utf8" });
        fs.writeFileSync(path.join(SHOTS, "quote-pad-upgrade-pdf.txt"), txt);
        assert.match(txt, /6" concrete pad upgrade \(thicker slab\)/, "the PDF line");
        assert.match(txt, /6" thick slab/);
      }
    } finally { await o.close(); }
  });

  test("partner lead page: Upgrades section in the incentives panel, confirm dialog, Add and Remove (" + label + ")", { timeout: 90000 }, async (t) => {
    const o = await open(t, viewport); if (!o) return;
    try {
      const d = design({ w: 12, l: 20, foundation: "pad" });
      let list = [];
      const writes = [];
      const jsonRes = (route, data, status) => route.fulfill({ status: status || 200, contentType: "application/json", headers: { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*" }, body: JSON.stringify(data) });
      await o.page.route(PROD, async (route) => {
        const req = route.request();
        const p = new URL(req.url()).pathname;
        if (req.method() === "OPTIONS") return jsonRes(route, {});
        if (p === "/portal/partner/leads/7") return jsonRes(route, { customer: { id: 7, name: "Jordan Example", email: "jordan@example.com", phone: "555-010-0100", created_at: "2026-12-01" }, submissions: [{ id: 58, status: "quoted", build: { w: 12, l: 20, style_label: "Gable" }, design_url: null }], notes: [], calls: [], installs: [] });
        if (p === "/portal/partner/leads/7/billing") return jsonRes(route, { from: "info@shedpro-utah.com", nando_copied: "info@shedpro-utah.com", customer: { id: 7, name: "Jordan Example", email: "jordan@example.com" }, closers: [], closer_default: "", invoices: [], quotes: [{ submission_id: 58, status: "quoted", billable: true, total: 18441, deposit_total: 9221 }] });
        if (p === "/portal/partner/leads/7/incentives") {
          const st = padUpgradeStatus(d, list);
          return jsonRes(route, { ok: true, locked: null, caps: { freeCap: 250, percentCap: 5, localPercent: 2, localMaxMiles: 25, localOrigin: "Logan", cashCheckSeparate: true, cashCheckLabel: "2.9", cashCheckAllowed: true }, excluded_categories: [], catalog: [], on_quote: [], math: "", local_job: { eligible: false, wanted: false, apply: false, reason: "" }, current: list.filter((a) => a.kind !== "upgrade"), current_free: [], current_percent: [], other_adjustments: 0, pad_upgrade: st, submission_id: 58, requests: [], cash_check: { allowed: true, percent_label: "2.9", not_in_caps: true, default_pay_by: "card" } });
        }
        if (p === "/portal/partner/leads/7/incentives/pad-upgrade") {
          const body = JSON.parse(req.postData() || "{}");
          writes.push(body);
          const r = withPadUpgrade(d, list, !!body.on);
          list = r.list;
          return jsonRes(route, { ok: true, pad_upgrade: padUpgradeStatus(d, list) });
        }
        return jsonRes(route, {});
      });
      await o.page.addInitScript(() => localStorage.setItem("potentia_portal_token", "test-token"));
      await o.page.goto(o.base + "/portal-partner-lead.html?id=7", { waitUntil: "domcontentloaded" });
      const btn = o.page.locator("#pad-upgrade-btn");
      await btn.waitFor({ state: "attached", timeout: 20000 });
      /* SP-64: incentives now sit in a dropdown above "Show billing & order
         history", closed by default. Open it to reach the panel. */
      const incDrop = o.page.locator("#incentives-drop-btn");
      await incDrop.waitFor({ state: "visible", timeout: 20000 });
      await incDrop.click();
      await btn.scrollIntoViewIfNeeded();
      const sec = await o.page.locator("#pad-upgrade-section").innerText();
      assert.match(sec, /6.? concrete pad upgrade \(thicker slab\): 240 sq ft . \$4\.50 = \$1,080 before tax/);
      assert.match(await btn.innerText(), /^add 6.? pad upgrade$/i);
      await shot(o.page, "partner-" + tag + "-option");
      await btn.click();
      await o.page.getByRole("button", { name: "Add upgrade" }).waitFor();
      await shot(o.page, "partner-" + tag + "-confirm");
      await o.page.getByRole("button", { name: "Add upgrade" }).click();
      await o.page.waitForFunction(() => { const b = document.getElementById("pad-upgrade-btn"); return b && /Remove/.test(b.textContent); }, null, { timeout: 20000 });
      assert.deepEqual(writes, [{ submission_id: 58, on: true }]);
      await o.page.locator("#pad-upgrade-btn").scrollIntoViewIfNeeded();
      await shot(o.page, "partner-" + tag + "-added");
      assert.match(await o.page.locator("#pad-upgrade-section").innerText(), /On this quote now: 6.? concrete pad upgrade/);
    } finally { await o.close(); }
  });
}
