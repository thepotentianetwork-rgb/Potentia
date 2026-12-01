import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");

function loadHelper() {
  const ctx = { console, Date, window: {} };
  ctx.window = ctx;
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(root, "customer-header-badges.js"), "utf8"), ctx);
  return ctx;
}

function elBag() {
  const bag = { kids: [] };
  Object.defineProperty(bag, "textContent", {
    set(v) { if (v === "") this.kids.length = 0; },
    get() { return ""; }
  });
  bag.appendChild = function (n) { this.kids.push(n); };
  return bag;
}

function setupDom(ctx) {
  function make(tag) {
    const kids = [];
    const node = {
      tagName: (tag || "SPAN").toUpperCase(),
      className: "",
      title: "",
      childNodes: kids
    };
    Object.defineProperty(node, "textContent", {
      get() { return this._t || kids.map((k) => k._text || k.textContent || "").join(""); },
      set(v) { this._t = v; if (v === "") kids.length = 0; },
      configurable: true
    });
    node.appendChild = function (n) {
      if (typeof n === "string") n = { _text: n, textContent: n };
      kids.push(n);
      return n;
    };
    return node;
  }
  ctx.document = {
    createElement: make,
    createTextNode(t) { return { _text: t, textContent: t, nodeType: 3 }; }
  };
}

test("helper labels and temperature thresholds match the CRM list", () => {
  const ctx = loadHelper();
  setupDom(ctx);
  assert.equal(ctx.statusLabel("new"), "New");
  assert.equal(ctx.statusLabel("contacted"), "Contacted");
  assert.equal(ctx.statusLabel("quoted"), "Quoted");
  assert.equal(ctx.statusLabel("dormant"), "Dormant");
  assert.equal(ctx.statusLabel("won"), "Won");
  assert.equal(ctx.statusLabel("lost"), "Lost");
  const eq = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b));
  eq(ctx.temperatureFor(0), { cls: "temp-hot", label: "Hot" });
  eq(ctx.temperatureFor(3), { cls: "temp-hot", label: "Hot" });
  eq(ctx.temperatureFor(4), { cls: "temp-warm", label: "Warm" });
  eq(ctx.temperatureFor(10), { cls: "temp-warm", label: "Warm" });
  eq(ctx.temperatureFor(11), { cls: "temp-cold", label: "Cold" });
  eq(ctx.temperatureFor(30), { cls: "temp-cold", label: "Cold" });
  eq(ctx.temperatureFor(31), { cls: "temp-dormant", label: "Dormant" });
});

test("pinned override and due-today outrank computed warmth; won/lost hide warmth", () => {
  const ctx = loadHelper();
  setupDom(ctx);
  const pinned = ctx.resolveTemperature({ temp_override: "cold", follow_up_at: null }, 1);
  assert.equal(pinned.label, "Cold");
  assert.equal(pinned.cls, "temp-cold");
  assert.equal(pinned.pinned, true);

  const due = ctx.resolveTemperature({ temp_override: "hot", follow_up_at: "2000-01-01" }, 1);
  assert.equal(due.label, "Follow up due");
  assert.equal(due.cls, "temp-due");
  assert.equal(due.pinned, true);

  const bag = elBag();
  ctx.renderCustHeaderBadges(bag, { latest_status: "quoted", latest_submission_at: new Date().toISOString(), temp_override: "hot" });
  assert.equal(bag.kids[0].className, "cust-status-badge");
  assert.ok(bag.kids.some((k) => /temp temp-hot/.test(k.className) && /pinned/.test(k.className)));

  bag.kids = [];
  ctx.renderCustHeaderBadges(bag, { latest_status: "won", temp_override: "hot" });
  assert.equal(bag.kids.length, 1);
  assert.equal(bag.kids[0].className, "cust-status-badge");

  bag.kids = [];
  ctx.renderCustHeaderBadges(bag, { latest_status: "lost" });
  assert.equal(bag.kids.length, 1);
});

test("leadFromDetail uses the latest non-superseded submission and never reads prices", () => {
  const ctx = loadHelper();
  const src = fs.readFileSync(path.join(root, "customer-header-badges.js"), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(src, /quotedPrice|quoted_price|deposit|invoice|balance|payment/i);
  assert.doesNotMatch(src, /\bprice\b/i);
  const lead = ctx.leadFromDetail(
    { temp_override: "warm", follow_up_at: "2027-01-15", quoted_price: 99999 },
    [
      { id: 1, status: "superseded", created_at: "2026-12-01T00:00:00.000Z", quoted_price: 12 },
      { id: 2, status: "quoted", created_at: "2026-11-20T00:00:00.000Z" }
    ]
  );
  assert.equal(lead.temp_override, "warm");
  assert.equal(lead.follow_up_at, "2027-01-15");
  assert.equal(lead.latest_status, "quoted");
  assert.equal(lead.latest_submission_at, "2026-11-20T00:00:00.000Z");
  assert.equal("quoted_price" in lead, false);
});

test("admin-customer and partner lead pages mount badges beside the name and load the shared helper", () => {
  for (const file of ["admin-customer.html", "portal-partner-lead.html"]) {
    const html = fs.readFileSync(path.join(root, file), "utf8");
    assert.match(html, /customer-header-badges\.css/);
    assert.match(html, /customer-header-badges\.js/);
    const name = html.indexOf('id="customer-name"');
    const badges = html.indexOf('id="cust-header-badges"');
    const title = html.indexOf('class="cust-title"');
    assert.ok(name > 0 && badges > 0 && title > 0, file + " missing title/badges markup");
    assert.ok(title < name && name < badges, file + " badges should sit with the name in cust-title");
    assert.match(html, /renderCustHeaderBadges/);
    assert.match(html, /leadFromDetail/);
  }
});

test("shared CSS reuses list temperature and status-dot classes", () => {
  const css = fs.readFileSync(path.join(root, "customer-header-badges.css"), "utf8");
  for (const cls of [".temp-hot", ".temp-warm", ".temp-cold", ".temp-dormant", ".temp-due", ".temp.pinned", ".status-dot", ".cust-status-badge"]) {
    assert.match(css, new RegExp(cls.replaceAll(".", "\\.")));
  }
});
