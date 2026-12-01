/* Current Design card: a large saved render (details.renders, same
   source as the official quote and dashboard thumb), then the existing
   View-full-3D and Generate-quote actions, in SP-26 page order.
   Run: node --test tests/crm-current-design-render.test.mjs */
import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { renderThumb } from "../worker/dashboard.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "admin-customer.html"), "utf8");

function extract(name) {
  const start = html.indexOf("function " + name);
  assert.ok(start > 0, name + " should be defined");
  let i = html.indexOf("{", start), depth = 0;
  for (; i < html.length; i++) {
    if (html[i] === "{") depth++;
    else if (html[i] === "}") { depth--; if (depth === 0) return html.slice(start, i + 1); }
  }
  throw new Error("could not extract " + name);
}

const ctx = { window: {} };
vm.createContext(ctx);
vm.runInContext(extract("designRenderUrl"), ctx);

test("designRenderUrl matches dashboard renderThumb: perspective, then elevations, https only", () => {
  const cases = [
    { renders: { perspective: "https://r2.test/p.jpg", front: "https://r2.test/f.jpg" } },
    { renders: { front: "https://r2.test/f.jpg" } },
    { renders: { left: "https://r2.test/l.jpg" } },
    { renders: { right: "https://r2.test/r.jpg" } },
    { renders: { back: "https://r2.test/b.jpg" } },
    { renders: { perspective: "javascript:alert(1)" } },
    { renders: { perspective: "http://r2.test/p.jpg" } },
    { renders: { perspective: "/local/p.jpg" } },
    { renders: null },
    { renders: {} },
    { renders: "https://r2.test/x.jpg" },
    { renders: { perspective: 42 } },
    {},
    null
  ];
  for (const details of cases) {
    const got = ctx.designRenderUrl(details);
    const want = renderThumb(details) || "";
    assert.equal(got, want, JSON.stringify(details));
  }
});

test("admin-customer.html: hero sits in the Current Design card, buttons reuse existing handlers", () => {
  const info = html.indexOf('class="info-grid"');
  const cust = html.indexOf('id="customer-notes-section"');
  const notes = html.indexOf('id="notes-section"');
  const focus = html.indexOf('id="focus-builds"');
  const hist = html.indexOf('id="history-section"');
  assert.ok(info > 0 && cust > info && notes > cust && focus > notes && hist > focus,
    "SP-26 order: info, Customer Notes, team notes, current design, history");

  assert.match(html, /function designRenderUrl/);
  assert.match(html, /function renderDesignHero/);
  assert.match(html, /details\.renders/);
  assert.match(html, /card\.appendChild\(renderDesignHero\(s, details\)\)/);

  const top = html.indexOf("card.appendChild(top);");
  const hero = html.indexOf("card.appendChild(renderDesignHero(s, details));");
  const summary = html.indexOf("card.appendChild(summary);", top);
  const actions = html.indexOf("card.appendChild(actions);", top);
  assert.ok(top > 0 && hero > top && summary > hero, "render is directly under the card top, above the summary");
  assert.ok(actions > hero, "status actions stay after the hero");

  const heroFn = extract("renderDesignHero");
  assert.match(heroFn, /View full 3D design/);
  assert.match(heroFn, /Generate quote/);
  assert.match(heroFn, /appendContactParams\(designUrl, s, details, true\)/);
  assert.match(heroFn, /designUrlFor\(details\)/);
  assert.match(heroFn, /quote\.html\?id=' \+ s\.id/);
  assert.match(heroFn, /design-hero-actions/);
  assert.ok(heroFn.indexOf("design-hero-actions") > heroFn.indexOf("design-hero-img") || heroFn.indexOf("designHeroEmpty") < heroFn.indexOf("design-hero-actions"));

  assert.match(html, /No saved render for this design yet/);
  assert.match(html, /Re-render in 3D/);
  assert.match(html, /lbl\.textContent = 'Current design'/);

  // Old action-row copies of the links should be gone so the buttons aren't doubled
  const afterHero = html.slice(hero);
  assert.equal((html.match(/Generate quote/g) || []).length, 1);
  assert.equal((html.match(/View 3D Design/g) || []).length, 0);
  assert.doesNotMatch(afterHero, /quoteLink\.textContent = 'Generate Quote'/);
});
