/* Partner lead detail: an unshared lead must not show a 404 or error message.
 * The server may still refuse; the page quietly returns to the leads list.
 * Schedule preview panels are unchanged (covered by schedule-page tests).
 *
 * Run: node --test tests/partner-lead-page.test.mjs
 * Browser cases need Chrome; they skip if none is found.
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, "..");
const htmlPath = path.join(root, "portal-partner-lead.html");

test("partner lead page has no 404/error copy and silently returns to the list", () => {
  const html = fs.readFileSync(htmlPath, "utf8");
  assert.equal(/Lead not found/i.test(html), false);
  assert.equal(/Could not load this lead/i.test(html), false);
  /* Unshared / missing leads return to the list. "Could not reach the server"
     is only a form/network error on notes, calls, and billing — not a 404 page. */
  assert.match(html, /if \(r\.status === 403 \|\| r\.status === 404\)/);
  assert.match(html, /location\.replace\(\s*['"]portal-partner\.html#leads['"]\s*\)/);
  assert.match(html, /if\s*\(\s*!res\.ok\s*\)/);
  assert.match(html, /if\s*\(\s*!id\s*\)/);
  assert.match(html, /Requested a call back/);
  assert.match(html, /No design details captured/);
  assert.match(html, /Current request/);
  assert.match(html, /No earlier designs on file/);
});

test("admin-schedule.js does not auto-start (would 401 partners onto admin-login)", () => {
  const src = fs.readFileSync(path.join(root, "admin-schedule.js"), "utf8");
  const startAt = src.indexOf("function start(opts)");
  assert.ok(startAt > 0);
  const before = src.slice(0, startAt);
  assert.equal(/\nload\(\);\s*$/m.test(before.trimEnd()), false);
  assert.match(src.slice(startAt), /\bload\(\);/);
  assert.match(src, /Do not auto-start/);
});

function chromePath() {
  const candidates = [
    process.env.CHROME_BIN,
    "/home/box/.cache/ms-playwright/chromium-1255/chrome-linux64/chrome",
    "/opt/pw-browsers/chromium-1194/chrome-linux/chrome"
  ].filter(Boolean);
  for (const c of candidates) {
    try { fs.accessSync(c, fs.constants.X_OK); return c; } catch {}
  }
  return null;
}

function serve() {
  const listPage = `<!DOCTYPE html><html><body><h1 id="leads-marker">Partner leads list</h1></body></html>`;
  const loginPage = `<!DOCTYPE html><html><body><h1 id="login-marker">Partner login</h1></body></html>`;
  let html = fs.readFileSync(htmlPath, "utf8");
  html = html.replace(/var API_BASE = "[^"]*";/, 'var API_BASE = "";');
  html = html.replace(/<link rel="preconnect"[^>]*>/g, "");
  html = html.replace(/<link href="https:\/\/fonts\.googleapis\.com[^"]*"[^>]*>/g, "");
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, "http://127.0.0.1");
    if (u.pathname === "/portal/partner/leads/58") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({
        customer: { id: 58, name: "Sierra Ransdell", email: "sierra.preview@example.com",
          phone: "555-010-0142", address: "100 Example Lane", city: "Preview", state: "UT", zip: "00000",
          created_at: "2026-10-01" },
        submissions: [{ id: 201, status: "quoted", build: { w: 10, l: 16, style_label: "Gable / A-Frame" },
          design_url: "https://example.com/designer.html?d=preview" }],
        notes: [{ text: "Park in the driveway (preview note)", created_at: "2026-11-17" }],
        calls: [],
        installs: []
      }));
      return;
    }
    if (u.pathname === "/portal/partner/leads/64") {
      res.writeHead(200, { "content-type": "application/json" });
      res.end(JSON.stringify({
        customer: { id: 64, name: "Jordan Example", phone: "555-010-0164",
          created_at: "2026-11-30T18:43:22.118-07:00" },
        submissions: [{
          id: 110, status: "new", created_at: "2026-12-01T01:43:22.118Z",
          consult: true, question: "When can we talk about a backyard shed? (preview question)",
          best_time: "", step: null, trigger: "button", summary: "", design_url: null, build: {}
        }],
        notes: [],
        calls: [],
        installs: []
      }));
      return;
    }
    if (u.pathname.startsWith("/portal/partner/leads/")) {
      res.writeHead(404, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "Not found" }));
      return;
    }
    if (u.pathname === "/portal-partner-lead.html") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(html);
      return;
    }
    if (u.pathname === "/portal-partner.html") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(listPage);
      return;
    }
    if (u.pathname === "/portal-login.html") {
      res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      res.end(loginPage);
      return;
    }
    if (/\.(css|js|png|svg)$/.test(u.pathname)) {
      const file = path.join(root, u.pathname.replace(/^\//, ""));
      if (fs.existsSync(file)) {
        const type = u.pathname.endsWith(".css") ? "text/css" : "application/javascript";
        res.writeHead(200, { "content-type": type });
        res.end(fs.readFileSync(file));
        return;
      }
    }
    res.writeHead(404);
    res.end("no");
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port }));
  });
}

test("unshared lead URL quietly returns to the list; assigned lead still opens", { timeout: 25000 }, async (t) => {
  const bin = chromePath();
  if (!bin) {
    t.skip("Chromium not present — browser case skipped");
    return;
  }
  let chromium;
  const pwSpecs = ["playwright", "/home/box/.npm/_npx/e41f203b7505f1fb/node_modules/playwright/index.js"];
  for (const spec of pwSpecs) {
    try {
      const pw = await import(spec);
      chromium = (pw.default || pw).chromium;
      if (chromium) break;
    } catch {}
  }
  if (!chromium) { t.skip("Playwright is not available — browser case skipped"); return; }
  const { server, port } = await serve();
  const base = "http://127.0.0.1:" + port;
  let browser;
  try {
    browser = await chromium.launch({ executablePath: bin, args: ["--hide-scrollbars"] });
    const page = await browser.newPage();
    await page.route("https://fonts.googleapis.com/**", (route) => route.abort());
    await page.route("https://fonts.gstatic.com/**", (route) => route.abort());
    await page.addInitScript(() => localStorage.setItem("potentia_portal_token", "test-token"));

    await page.goto(base + "/portal-partner-lead.html?id=99", { waitUntil: "domcontentloaded" });
    await page.waitForURL((url) => /portal-partner\.html/.test(url.href) && url.hash === "#leads", { timeout: 8000 });
    const unsharedText = await page.locator("body").innerText();
    assert.equal(/Lead not found|Could not load this lead|Could not reach the server/i.test(unsharedText), false);
    assert.match(unsharedText, /Partner leads list/);
    assert.ok(page.url().includes("portal-partner.html") && page.url().includes("#leads"), page.url());

    await page.goto(base + "/portal-partner-lead.html", { waitUntil: "domcontentloaded" });
    await page.waitForURL((url) => /portal-partner\.html/.test(url.href) && url.hash === "#leads", { timeout: 8000 });
    assert.match(await page.locator("body").innerText(), /Partner leads list/);

    await page.goto(base + "/portal-partner-lead.html?id=58", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("text=Sierra Ransdell", { timeout: 8000 });
    const okText = await page.locator("body").innerText();
    assert.match(okText, /Sierra Ransdell/);
    assert.match(okText, /100 Example Lane/);
    assert.match(okText, /Park in the driveway/);
    assert.equal(/Lead not found|Could not load this lead/i.test(okText), false);
    assert.match(page.url(), /portal-partner-lead\.html\?id=58/);
  } finally {
    if (browser) await browser.close().catch(() => {});
    await new Promise((resolve) => server.close(resolve));
  }
});

test("consult request shows call-back details and a no-design empty state", { timeout: 25000 }, async (t) => {
  const bin = chromePath();
  if (!bin) {
    t.skip("Chromium not present — browser case skipped");
    return;
  }
  let chromium;
  const pwSpecs = ["playwright", "/home/box/.npm/_npx/e41f203b7505f1fb/node_modules/playwright/index.js"];
  for (const spec of pwSpecs) {
    try {
      const pw = await import(spec);
      chromium = (pw.default || pw).chromium;
      if (chromium) break;
    } catch {}
  }
  if (!chromium) { t.skip("Playwright is not available — browser case skipped"); return; }
  const { server, port } = await serve();
  const base = "http://127.0.0.1:" + port;
  let browser;
  try {
    browser = await chromium.launch({ executablePath: bin, args: ["--hide-scrollbars"] });
    const page = await browser.newPage();
    await page.route("https://fonts.googleapis.com/**", (route) => route.abort());
    await page.route("https://fonts.gstatic.com/**", (route) => route.abort());
    await page.addInitScript(() => localStorage.setItem("potentia_portal_token", "test-token"));

    await page.goto(base + "/portal-partner-lead.html?id=64", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("text=Jordan Example", { timeout: 8000 });
    const text = await page.locator("body").innerText();
    assert.match(text, /Jordan Example/);
    assert.match(text, /Current request/i);
    assert.match(text, /Requested a call back/i);
    assert.match(text, /When can we talk about a backyard shed\? \(preview question\)/);
    assert.match(text, /No design details captured/);
    assert.match(text, /No earlier designs on file/);
    assert.equal(/This is the only design on file/i.test(text), false);
    assert.equal(/View 3D Design/i.test(text), false);
    assert.equal(/View full 3D design/i.test(text), false);
    assert.equal(/Lead not found|Could not load this lead/i.test(text), false);
    assert.match(page.url(), /portal-partner-lead\.html\?id=64/);
  } finally {
    if (browser) await browser.close().catch(() => {});
    await new Promise((resolve) => server.close(resolve));
  }
});
