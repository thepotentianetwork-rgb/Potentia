/* Partner "Send this quote?" dialog: Subject and message are editable.
 * Prefilled from the generated email, follow the closer until edited, Reset to
 * default, empty is refused in the dialog, and Send posts the edited text.
 * Never touches a real API or mailer — a local mock serves the page.
 *
 * Run: node --test tests/partner-quote-edit.test.mjs
 * SHOTS_DIR=/some/dir saves 390px phone and iPad screenshots of the dialog.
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

const NAMES = { kayden: "Kayden", cameron: "Cameron" };
const QUOTE_LINK = "https://www.potentianetwork.com/quote.html?id=58&doc=abc.def";
const DESIGN_LINK = "https://www.shedpro-utah.com/designer.html?d=testhash";
const ALWAYS = "Your official itemised quote:\n" + QUOTE_LINK + "\n\nView your 3D design: " + DESIGN_LINK;

function emailFor(closer) {
  const sig = (NAMES[closer] || "Sam") + ", ShedPro";
  return {
    from: "info@shedpro-utah.com", to: "jordan@example.com", bcc: "info@shedpro-utah.com", signatory: sig,
    subject: "Your ShedPro quote \u2014 12x20 ft Barn",
    body: "Hi Jordan,\n\nThanks for your time \u2014 here is your quote for the 12x20 ft Barn.\n\nTotal: $18,441 (including tax)\n\n" + sig
  };
}

function serve(sends) {
  let html = fs.readFileSync(htmlPath, "utf8");
  html = html.replace(/var API_BASE = "[^"]*";/, 'var API_BASE = "";');
  html = html.replace(/<link rel="preconnect"[^>]*>/g, "");
  html = html.replace(/<link href="https:\/\/fonts\.googleapis\.com[^"]*"[^>]*>/g, "");
  const json = (res, status, data) => { res.writeHead(status, { "content-type": "application/json" }); res.end(JSON.stringify(data)); };
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, "http://127.0.0.1");
    let raw = "";
    req.on("data", (c) => (raw += c));
    req.on("end", () => {
      if (u.pathname === "/portal/partner/leads/7") {
        return json(res, 200, {
          customer: { id: 7, name: "Jordan Example", email: "jordan@example.com", phone: "555-010-0100", created_at: "2026-10-01" },
          submissions: [{ id: 58, status: "contacted", build: { w: 12, l: 20, style_label: "Barn" }, design_url: null }],
          notes: [], calls: [], installs: []
        });
      }
      if (u.pathname === "/portal/partner/leads/7/billing") {
        return json(res, 200, {
          from: "info@shedpro-utah.com", nando_copied: "info@shedpro-utah.com",
          customer: { id: 7, name: "Jordan Example", email: "jordan@example.com" },
          closers: [{ id: "kayden", name: "Kayden Carlos" }, { id: "cameron", name: "Cameron Cornejo" }],
          closer_default: "", invoices: [],
          quotes: [{ submission_id: 58, status: "contacted", billable: true, total: 18441, deposit_total: 9221 }]
        });
      }
      if (u.pathname === "/portal/partner/leads/7/quote/preview") {
        const b = JSON.parse(raw || "{}");
        return json(res, 200, { ok: true, preview: true, from: "info@shedpro-utah.com", nando_copied: "info@shedpro-utah.com", email: emailFor(b.closer), always_included: ALWAYS, quote_url: QUOTE_LINK, design_url: DESIGN_LINK });
      }
      if (u.pathname === "/portal/partner/leads/7/quote/send") {
        sends.push(JSON.parse(raw || "{}"));
        return json(res, 200, { ok: true, status: "quoted" });
      }
      if (u.pathname === "/portal-partner-lead.html") {
        res.writeHead(200, { "content-type": "text/html; charset=utf-8" });
        return res.end(html);
      }
      if (/\.(css|js|png|svg)$/.test(u.pathname)) {
        const file = path.join(root, u.pathname.replace(/^\//, ""));
        if (fs.existsSync(file)) {
          res.writeHead(200, { "content-type": u.pathname.endsWith(".css") ? "text/css" : "application/javascript" });
          return res.end(fs.readFileSync(file));
        }
      }
      res.writeHead(404); res.end("no");
    });
  });
  return new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve({ server, port: server.address().port })));
}

async function loadPlaywright() {
  for (const spec of ["playwright", "playwright-core", "/workspace/sp52-mailer/pw/node_modules/playwright-core/index.js", "/home/box/.npm/_npx/e41f203b7505f1fb/node_modules/playwright/index.js"]) {
    try { const pw = await import(spec); const c = (pw.default || pw).chromium; if (c) return c; } catch {}
  }
  return null;
}

test("static: the dialog has Subject, Message, Reset to default and sends subject/message", () => {
  const html = fs.readFileSync(htmlPath, "utf8");
  assert.match(html, /id = 'quote-subject'/);
  assert.match(html, /id = 'quote-message'/);
  assert.match(html, /id = 'quote-locked'/);
  assert.match(html, /Always included/);
  assert.match(html, /Reset to default/);
  assert.match(html, /subject: subject, message: message/);
});

for (const [label, viewport, shot] of [
  ["390px phone", { width: 390, height: 844 }, "phone-390"],
  ["iPad-sized screen", { width: 820, height: 1180 }, "ipad-820"]
]) {
  test("editable quote dialog works on a " + label, { timeout: 40000 }, async (t) => {
    const bin = chromePath();
    const chromium = bin && (await loadPlaywright());
    if (!chromium) { t.skip("Chromium/Playwright not present"); return; }
    const sends = [];
    const { server, port } = await serve(sends);
    const base = "http://127.0.0.1:" + port;
    let browser;
    try {
      browser = await chromium.launch({ executablePath: bin, args: ["--hide-scrollbars"] });
      const page = await browser.newPage({ viewport });
      await page.route("https://fonts.googleapis.com/**", (r) => r.abort());
      await page.route("https://fonts.gstatic.com/**", (r) => r.abort());
      await page.addInitScript(() => localStorage.setItem("potentia_portal_token", "test-token"));
      await page.goto(base + "/portal-partner-lead.html?id=7", { waitUntil: "domcontentloaded" });
      await page.getByRole("button", { name: "Email quote" }).click();
      const subj = page.locator("#quote-subject");
      const msg = page.locator("#quote-message");
      const send = page.getByRole("button", { name: "Send quote" });
      const reset = page.locator("#quote-reset");
      await subj.waitFor();
      // nothing picked yet: empty fields, Send off
      assert.equal(await msg.inputValue(), "");
      assert.equal(await send.isDisabled(), true);

      // pick a closer: prefilled, signed with that name, Reset off
      await page.selectOption("#closer-select", "kayden");
      await page.waitForFunction(() => document.getElementById("quote-message").value.length > 0);
      assert.equal(await subj.inputValue(), "Your ShedPro quote \u2014 12x20 ft Barn");
      assert.match(await msg.inputValue(), /Kayden, ShedPro$/);
      assert.doesNotMatch(await msg.inputValue(), /quote\.html/);
      assert.doesNotMatch(await msg.inputValue(), /designer\.html/);
      const locked = page.locator("#quote-locked-body");
      assert.equal(await page.locator("#quote-locked").isHidden(), false);
      assert.match(await locked.innerText(), /Always included|official itemised quote/i);
      assert.match(await locked.innerText(), /quote\.html\?id=58&doc=abc\.def/);
      assert.match(await locked.innerText(), /designer\.html\?d=testhash/);
      assert.equal(await locked.evaluate((el) => el.tagName + ":" + el.isContentEditable), "PRE:false");
      assert.equal(await reset.isDisabled(), true);

      // switching closer before editing updates the text
      await page.selectOption("#closer-select", "cameron");
      await page.waitForFunction(() => /Cameron, ShedPro$/.test(document.getElementById("quote-message").value));
      assert.match(await msg.inputValue(), /Cameron, ShedPro$/);

      // edit: it sticks when the closer changes, and Reset comes back
      await msg.fill("Hi Jordan, my own words.\n\nCameron, ShedPro");
      await subj.fill("My subject");
      assert.equal(await reset.isDisabled(), false);
      await page.selectOption("#closer-select", "kayden");
      await page.waitForTimeout(400);
      assert.match(await msg.inputValue(), /^Hi Jordan, my own words\./);
      assert.equal(await subj.inputValue(), "My subject");
      await reset.click();
      assert.match(await msg.inputValue(), /Kayden, ShedPro$/);
      assert.equal(await subj.inputValue(), "Your ShedPro quote \u2014 12x20 ft Barn");
      assert.equal(await reset.isDisabled(), true);

      // an empty message is refused in the dialog, nothing is posted
      await msg.fill("   ");
      await send.click();
      await page.waitForTimeout(200);
      assert.match(await page.locator(".confirm-card .inv-err").innerText(), /message can.t be empty/);
      assert.equal(sends.length, 0);

      // no horizontal overflow, controls inside the viewport
      const fits = await page.evaluate(() => {
        const c = document.querySelector(".confirm-card").getBoundingClientRect();
        return { right: c.right, left: c.left, vw: window.innerWidth, sw: document.documentElement.scrollWidth };
      });
      assert.ok(fits.left >= 0 && fits.right <= fits.vw, JSON.stringify(fits));
      assert.ok(fits.sw <= fits.vw, JSON.stringify(fits));

      // edited text is what Send posts
      await msg.fill("Edited note. No links in this box.\n\nKayden, ShedPro");
      await subj.fill("Edited subject");
      if (process.env.SHOTS_DIR) {
        fs.mkdirSync(process.env.SHOTS_DIR, { recursive: true });
        await page.screenshot({ path: path.join(process.env.SHOTS_DIR, "quote-dialog-" + shot + ".png") });
      }
      await send.click();
      await page.waitForFunction(() => document.getElementById("confirm-root").hidden === true || !document.querySelector(".confirm-card"), null, { timeout: 8000 });
      assert.equal(sends.length, 1);
      assert.equal(sends[0].subject, "Edited subject");
      assert.match(sends[0].message, /^Edited note\. No links in this box\./);
      assert.doesNotMatch(sends[0].message, /quote\.html/);
      assert.equal(sends[0].closer, "kayden");
      assert.equal(sends[0].to, undefined);
    } finally {
      if (browser) await browser.close().catch(() => {});
      await new Promise((r) => server.close(r));
    }
  });
}
