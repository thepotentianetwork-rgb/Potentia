/* Partner Current Design card: same large saved-render + View-full-3D /
   Generate-quote pattern as admin, using the share-checked partner payload
   (s.renders) and existing partner handlers (design_url + quote.html?id=
   &portal=partner). Run: node --test tests/partner-current-design-render.test.mjs */
import assert from "node:assert/strict";
import { test } from "node:test";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import { renderThumb } from "../worker/dashboard.js";
import { partnerSafeRenders } from "../worker/portals.js";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const html = fs.readFileSync(path.join(root, "portal-partner-lead.html"), "utf8");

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

test("partner designRenderUrl matches dashboard renderThumb on a payload already filtered to https", () => {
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
  for (const s of cases) {
    const got = ctx.designRenderUrl(s);
    const want = renderThumb({ renders: s && s.renders }) || "";
    assert.equal(got, want, JSON.stringify(s));
  }
});

test("partner payload helper and page both drop non-https renders and never take prices from details", () => {
  const details = {
    quotedPrice: 99999,
    renders: {
      perspective: "https://preview.example/p.jpg",
      front: "http://insecure.example/f.jpg",
      left: "javascript:alert(1)"
    }
  };
  const payload = partnerSafeRenders(details);
  assert.deepEqual(payload, { perspective: "https://preview.example/p.jpg" });
  assert.equal(ctx.designRenderUrl({ renders: payload }), "https://preview.example/p.jpg");
  assert.equal(ctx.designRenderUrl({ renders: { perspective: "javascript:alert(1)" } }), "");
});

test("portal-partner-lead.html: hero sits in the Current Design card, buttons reuse existing partner handlers", () => {
  const info = html.indexOf('class="info-grid"');
  const cust = html.indexOf('id="customer-notes-section"');
  const notes = html.indexOf('id="notes-section"');
  const focus = html.indexOf('id="focus-builds"');
  const hist = html.indexOf('id="history-section"');
  assert.ok(info > 0 && cust > info && notes > cust && focus > notes && hist > focus,
    "SP-26 order: info, Customer Notes, team notes, current design, history");

  assert.match(html, /function designRenderUrl/);
  assert.match(html, /function renderDesignHero/);
  assert.match(html, /s\.renders/);
  assert.match(html, /card\.appendChild\(renderDesignHero\(s\)\)/);

  const top = html.indexOf("card.appendChild(top);");
  const hero = html.indexOf("card.appendChild(renderDesignHero(s));");
  const summary = html.indexOf("card.appendChild(sum);", top);
  const actions = html.indexOf("card.appendChild(actions);", top);
  assert.ok(top > 0 && hero > top && summary > hero, "render is directly under the card top, above the summary");
  assert.ok(actions > hero, "status actions stay after the hero");

  const heroFn = extract("renderDesignHero");
  assert.match(heroFn, /View full 3D design/);
  assert.match(heroFn, /Generate quote/);
  assert.match(heroFn, /appendContactParams\(s\.design_url, Object\.assign\(\{\}, CUSTOMER_REC, \{ id: s\.id \}\), \{\}\)/);
  assert.match(heroFn, /quote\.html\?id=' \+ s\.id \+ '&portal=partner'/);
  assert.match(heroFn, /design-hero-actions/);
  assert.doesNotMatch(heroFn, /designUrlFor/);
  assert.doesNotMatch(heroFn, /quote\.html\?id=' \+ s\.id(?! \+ '&portal=partner')/);

  assert.match(html, /No saved render for this design yet/);
  assert.doesNotMatch(html, /Re-render in 3D/);
  assert.match(html, /'Current design'/);

  const afterHero = html.slice(hero);
  assert.equal((html.match(/Generate quote/g) || []).length, 1);
  assert.equal((html.match(/View 3D Design/g) || []).length, 0);
  assert.doesNotMatch(afterHero, /quoteLink\.textContent = 'Generate Quote'/);
});
