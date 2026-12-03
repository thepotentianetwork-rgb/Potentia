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

test("leadFromDetail includes latest_submission_id and payload helpers match existing endpoints", () => {
  const ctx = loadHelper();
  const lead = ctx.leadFromDetail(
    { temp_override: "warm", follow_up_at: "2027-01-15" },
    [
      { id: 1, status: "superseded", created_at: "2026-12-01T00:00:00.000Z" },
      { id: 22, status: "quoted", created_at: "2026-11-20T00:00:00.000Z" }
    ]
  );
  assert.equal(lead.latest_submission_id, 22);
  assert.equal(ctx.statusPath("admin", 9), "/admin/submissions/status");
  assert.equal(ctx.statusPath("partner", 9), "/portal/partner/leads/9/status");
  assert.equal(ctx.followupPath("admin", 9), "/admin/customers/9/followup");
  assert.equal(ctx.followupPath("partner", 9), "/portal/partner/leads/9/followup");
  const eq = (a, b) => assert.equal(JSON.stringify(a), JSON.stringify(b));
  eq(ctx.buildStatusBody("admin", lead, "contacted"), { id: 22, status: "contacted" });
  eq(ctx.buildStatusBody("partner", lead, "won"), { submission_id: 22, status: "won" });
  eq(ctx.buildStatusBody("admin", lead, "lost", { lost_reason: "timing", lost_note: "later", lost_competitor: "X" }), {
    id: 22, status: "lost", lost_reason: "timing", lost_note: "later", lost_competitor: "X"
  });
  eq(ctx.buildFollowupBody(lead, "hot"), { temperature: "hot", follow_up_at: "2027-01-15" });
  eq(ctx.buildFollowupBody(lead, ""), { temperature: null, follow_up_at: "2027-01-15" });
  eq(ctx.EDITABLE_STATUSES, ["new", "contacted", "quoted", "scheduled", "dormant", "won", "lost"]);
  eq(ctx.WARMTH_PINS, ["hot", "warm", "cold", "dormant"]);
});

function richDom(ctx) {
  const listeners = [];
  function make(tag) {
    const kids = [];
    const attrs = {};
    const evs = {};
    const node = {
      tagName: (tag || "SPAN").toUpperCase(),
      className: "",
      title: "",
      hidden: false,
      disabled: false,
      childNodes: kids,
      parentNode: null,
      ownerDocument: null,
      type: "",
      _attrs: attrs,
      _evs: evs
    };
    Object.defineProperty(node, "textContent", {
      get() { return this._t != null ? this._t : kids.map((k) => k._text || k.textContent || "").join(""); },
      set(v) { this._t = v; if (v === "") kids.length = 0; },
      configurable: true
    });
    node.setAttribute = function (k, v) { attrs[k] = String(v); };
    node.getAttribute = function (k) { return Object.prototype.hasOwnProperty.call(attrs, k) ? attrs[k] : null; };
    node.appendChild = function (n) {
      if (typeof n === "string") n = { _text: n, textContent: n, parentNode: node };
      n.parentNode = node;
      if (n.ownerDocument == null) n.ownerDocument = node.ownerDocument;
      kids.push(n);
      return n;
    };
    node.addEventListener = function (type, fn) {
      evs[type] = evs[type] || [];
      evs[type].push(fn);
    };
    node.click = function () {
      const ev = { type: "click", target: node, preventDefault() {}, stopPropagation() { this._stopped = true; } };
      let cur = node;
      while (cur) {
        const evs2 = cur._evs || (cur === node ? evs : null);
        if (evs2 && evs2.click) evs2.click.forEach((fn) => fn(ev));
        if (ev._stopped) break;
        cur = cur.parentNode;
      }
    };
    node.querySelector = function (sel) { return query(node, sel, false); };
    node.querySelectorAll = function (sel) { return query(node, sel, true); };
    return node;
  }
  function match(node, sel) {
    if (!node || !node.tagName) return false;
    if (sel.startsWith(".")) return (" " + (node.className || "") + " ").includes(" " + sel.slice(1).split(".")[0] + " ")
      && (sel.split(".").slice(2).every((c) => (" " + node.className + " ").includes(" " + c + " ")) || sel.split(".").length <= 2);
    if (sel.startsWith("[") && sel.includes("data-value")) {
      const want = sel.match(/data-value="?([^\]"]+)/);
      return node.getAttribute && node.getAttribute("data-value") === (want ? want[1] : "");
    }
    if (sel.startsWith("[data-kind")) {
      const want = sel.match(/data-kind="?([^\]"]+)/);
      return node.getAttribute && node.getAttribute("data-kind") === (want ? want[1] : "");
    }
    return (node.tagName === sel.toUpperCase());
  }
  function walk(node, acc) {
    acc.push(node);
    (node.childNodes || []).forEach((k) => walk(k, acc));
    return acc;
  }
  function query(root, sel, all) {
    const found = [];
    const list = [];
    (root.childNodes || []).forEach((k) => walk(k, list));
    // also include descendants more carefully
    const parts = sel.split(" ").filter(Boolean);
    const want = parts[parts.length - 1];
    for (const n of list) if (match(n, want)) found.push(n);
    return all ? found : (found[0] || null);
  }
  const doc = {
    _custHeaderDdBound: false,
    createElement: make,
    createTextNode(t) { return { _text: t, textContent: t, nodeType: 3 }; },
    addEventListener(type, fn) { listeners.push([type, fn]); },
    querySelectorAll(sel) { return query(doc.documentElement, sel, true); }
  };
  doc.documentElement = make("html");
  doc.documentElement.ownerDocument = doc;
  const host = make("div");
  host.ownerDocument = doc;
  host.id = "cust-header-badges";
  host.className = "cust-header-badges";
  ctx.document = doc;
  return { doc, host, query, listeners };
}

test("editable badges post through mocked APIs and show saved or error; Auto clears the pin", async () => {
  const ctx = loadHelper();
  const { host } = richDom(ctx);
  const calls = [];
  const fetchFn = (path, init) => {
    const body = JSON.parse(init.body);
    calls.push({ path, body });
    if (body.status === "quoted" && path.includes("/status")) return Promise.resolve({ ok: false, status: 500, data: { error: "Nope" } });
    return Promise.resolve({ ok: true, status: 200, data: { ok: true } });
  };
  const lead = {
    latest_status: "new",
    latest_submission_id: 22,
    latest_submission_at: new Date().toISOString(),
    temp_override: "warm",
    follow_up_at: "2027-02-01"
  };
  ctx.renderCustHeaderBadges(host, lead, { mode: "admin", customerId: 9, fetchFn });
  const statusBtn = host.querySelector(".cust-status-badge");
  assert.equal(statusBtn.tagName, "BUTTON");
  assert.match(statusBtn.className, /cust-dd-btn/);
  const warmthBtn = host.querySelector(".temp");
  assert.equal(warmthBtn.tagName, "BUTTON");
  assert.ok(host.querySelector("[data-kind=\"status\"]"));
  assert.ok(host.querySelector("[data-kind=\"warmth\"]"));

  statusBtn.click();
  const contacted = host.querySelector('[data-value="contacted"]');
  assert.ok(contacted);
  contacted.click();
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, "/admin/submissions/status");
  assert.deepEqual(calls[0].body, { id: 22, status: "contacted" });
  const msg = host.querySelector(".cust-header-badge-msg");
  assert.equal(msg.textContent, "Saved.");
  assert.match(msg.className, /is-ok/);

  // warmth Auto keeps the revisit date and sends null temperature
  const before = calls.length;
  const warmthWrap = host.querySelector('[data-kind="warmth"]');
  const warmBtn = warmthWrap && warmthWrap.querySelector(".cust-dd-btn");
  assert.ok(warmBtn, "warmth button after status save");
  warmBtn.click();
  const warmthOpts = (warmthWrap.querySelectorAll(".cust-dd-opt") || []);
  const auto = warmthOpts.find((n) => n.getAttribute("data-value") === "");
  assert.ok(auto, "auto option should exist, had " + warmthOpts.length + " opts, menuHidden=" + (warmthWrap.querySelector(".cust-dd-menu") && warmthWrap.querySelector(".cust-dd-menu").hidden));
  auto.click();
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(calls.length, before + 1, "expected followup POST, calls=" + JSON.stringify(calls));
  assert.equal(calls[before].path, "/admin/customers/9/followup");
  assert.equal(JSON.stringify(calls[before].body), JSON.stringify({ temperature: null, follow_up_at: "2027-02-01" }));
  assert.equal(lead.temp_override, null);

  // partner status payload + error state
  const { host: host2 } = richDom(ctx);
  const lead2 = { latest_status: "contacted", latest_submission_id: 7, latest_submission_at: new Date().toISOString(), temp_override: null, follow_up_at: null };
  ctx.renderCustHeaderBadges(host2, lead2, { mode: "partner", customerId: 58, fetchFn });
  host2.querySelector(".cust-status-badge").click();
  host2.querySelector('[data-value="quoted"]').click();
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
  const last = calls[calls.length - 1];
  assert.equal(last.path, "/portal/partner/leads/58/status");
  assert.deepEqual(last.body, { submission_id: 7, status: "quoted" });
  const err = host2.querySelector(".cust-header-badge-msg");
  assert.equal(err.textContent, "Nope");
  assert.match(err.className, /is-err/);
  // badge should still show contacted (not mutated on failure)
  assert.match(host2.querySelector(".cust-status-badge").textContent, /Contacted/);
});

test("lost uses askLostReason; won hides warmth after a successful change; no prices in helper", async () => {
  const ctx = loadHelper();
  const src = fs.readFileSync(path.join(root, "customer-header-badges.js"), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(src, /quotedPrice|quoted_price|deposit|invoice|balance|payment/i);
  assert.doesNotMatch(src, /\bprice\b/i);

  const { host } = richDom(ctx);
  const calls = [];
  const fetchFn = (path, init) => {
    calls.push({ path, body: JSON.parse(init.body) });
    return Promise.resolve({ ok: true, status: 200, data: { ok: true } });
  };
  let asked = 0;
  const lead = { latest_status: "quoted", latest_submission_id: 3, latest_submission_at: new Date().toISOString(), temp_override: "hot", follow_up_at: null };
  ctx.renderCustHeaderBadges(host, lead, {
    mode: "admin",
    customerId: 1,
    fetchFn,
    askLostReason(cur, cb) { asked += 1; cb({ lost_reason: "money" }); }
  });
  assert.ok(host.querySelector("[data-kind=\"warmth\"]"));
  host.querySelector(".cust-status-badge").click();
  host.querySelector('[data-value="lost"]').click();
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(asked, 1);
  assert.deepEqual(calls[0].body, { id: 3, status: "lost", lost_reason: "money" });
  assert.equal(lead.latest_status, "lost");
  assert.equal(host.querySelector("[data-kind=\"warmth\"]"), null);
  assert.match(host.querySelector(".cust-status-badge").textContent, /Lost/);
});

test("admin and partner pages wire paintHeaderBadges to the existing status and followup endpoints", () => {
  const helper = fs.readFileSync(path.join(root, "customer-header-badges.js"), "utf8");
  assert.match(helper, /function followupPath/);
  assert.match(helper, /\/admin\/customers\/' \+ encodeURIComponent\(customerId\) \+ '\/followup/);
  assert.match(helper, /\/portal\/partner\/leads\/' \+ encodeURIComponent\(customerId\) \+ '\/followup/);
  assert.match(helper, /function bindFollowUpControl/);
  for (const file of ["admin-customer.html", "portal-partner-lead.html"]) {
    const html = fs.readFileSync(path.join(root, file), "utf8");
    assert.match(html, /function paintHeaderBadges/);
    assert.match(html, /paintHeaderBadges\(/);
    assert.match(html, /customer-header-badges\.js/);
    assert.equal(/id="fu-temp"|id="fu-date"|id="fu-save"|class="followup"/.test(html), false);
    if (file.startsWith("admin")) {
      assert.match(html, /mode: 'admin'/);
      assert.match(html, /fetchFn: authFetch/);
      assert.match(html, /\/admin\/submissions\/status/);
    } else {
      assert.match(html, /mode: 'partner'/);
      assert.match(html, /silentWrite/);
      assert.match(html, /leadPath\('\/status'\)/);
    }
    assert.match(html, /askLostReason/);
  }
  const css = fs.readFileSync(path.join(root, "customer-header-badges.css"), "utf8");
  for (const cls of [".cust-dd-btn", ".cust-dd-menu", ".cust-dd-opt", ".cust-header-badge-msg", ".cust-dd-caret", ".cust-fu", ".cust-fu-when", ".cust-fu-input", ".cust-fu-clear"]) {
    assert.match(css, new RegExp(cls.replaceAll(".", "\\.")));
  }
});
test("formatFollowUpLabel shows Follow up Dec 8 and adds the year when it is not this year", () => {
  const ctx = loadHelper();
  const year = new Date().getFullYear();
  assert.equal(ctx.formatFollowUpLabel("2026-12-08"), year === 2026 ? "Follow up Dec 8" : "Follow up Dec 8, 2026");
  assert.equal(ctx.formatFollowUpLabel("2020-01-01"), "Follow up Jan 1, 2020");
  assert.equal(ctx.formatFollowUpLabel(null), "");
  assert.equal(ctx.formatFollowUpLabel(""), "");
  assert.equal(ctx.formatFollowUpLabel("not-a-date"), "");
  const withYear = ctx.buildFollowupBody({ temp_override: "warm", follow_up_at: "2026-01-01" }, "warm", "2026-12-08");
  assert.equal(JSON.stringify(withYear), JSON.stringify({ temperature: "warm", follow_up_at: "2026-12-08" }));
  const cleared = ctx.buildFollowupBody({ temp_override: "warm", follow_up_at: "2026-12-08" }, "warm", null);
  assert.equal(JSON.stringify(cleared), JSON.stringify({ temperature: "warm", follow_up_at: null }));
  const preserve = ctx.buildFollowupBody({ temp_override: "warm", follow_up_at: "2026-12-08" }, "hot");
  assert.equal(JSON.stringify(preserve), JSON.stringify({ temperature: "hot", follow_up_at: "2026-12-08" }));
});

test("header Follow up on control posts the date and Clear removes it, keeping the warmth pin", async () => {
  const ctx = loadHelper();
  const { host } = richDom(ctx);
  const calls = [];
  const fetchFn = (path, init) => {
    calls.push({ path, body: JSON.parse(init.body) });
    return Promise.resolve({ ok: true, status: 200, data: { ok: true } });
  };
  const lead = {
    latest_status: "quoted",
    latest_submission_id: 21,
    latest_submission_at: new Date().toISOString(),
    temp_override: "warm",
    follow_up_at: "2026-12-08"
  };
  ctx.renderCustHeaderBadges(host, lead, { mode: "admin", customerId: 9, fetchFn });
  const fu = host.querySelector('[data-kind="followup"]');
  assert.ok(fu, "follow-up control should sit in the header");
  const when = fu.querySelector(".cust-fu-when");
  const year = new Date().getFullYear();
  assert.equal(when.textContent, year === 2026 ? "Follow up Dec 8" : "Follow up Dec 8, 2026");
  assert.match(when.className, /has-date/);
  const input = fu.querySelector(".cust-fu-input");
  assert.ok(input);
  assert.equal(input.type, "date");
  assert.equal(input.value, "2026-12-08");
  const clear = fu.querySelector(".cust-fu-clear");
  assert.equal(clear.hidden, false);

  input.value = "2026-12-15";
  (input._evs.change || []).forEach((fn) => fn());
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(calls.length, 1);
  assert.equal(calls[0].path, "/admin/customers/9/followup");
  assert.equal(JSON.stringify(calls[0].body), JSON.stringify({ temperature: "warm", follow_up_at: "2026-12-15" }));

  const fu2 = host.querySelector('[data-kind="followup"]');
  fu2.querySelector(".cust-fu-clear").click();
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(calls.length, 2);
  assert.equal(JSON.stringify(calls[1].body), JSON.stringify({ temperature: "warm", follow_up_at: null }));
  const after = host.querySelector('[data-kind="followup"]');
  assert.equal(after.querySelector(".cust-fu-when").textContent, "Follow up on");
  assert.equal(after.querySelector(".cust-fu-clear").hidden, true);

  // still shown when warmth is hidden (won / dormant)
  const lostLead = {
    latest_status: "dormant",
    latest_submission_id: 61,
    latest_submission_at: new Date().toISOString(),
    temp_override: null,
    follow_up_at: null
  };
  ctx.renderCustHeaderBadges(host, lostLead, { mode: "partner", customerId: 4, fetchFn });
  assert.equal(host.querySelector("[data-kind=\"warmth\"]"), null);
  assert.ok(host.querySelector("[data-kind=\"followup\"]"));
});
