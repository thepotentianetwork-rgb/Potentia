/* Flooring tiers: customer sell rates per sq ft are the 5 Dec 2026 supplier
   sheet (Better $7.96, Best $9.09) marked up 30% (Better $10.35, Best $11.82),
   no minimum and no extra margin on top, and the same price whether the shed
   sits on plywood or concrete.
   Run: node --experimental-sqlite worker/flooring.test.mjs */
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs"; import path from "node:path";
import { fileURLToPath } from "node:url";
import worker from "./index.js";
import { FLOORING, FLOORING_NAMES, flooringSellRateCents, flooringPrice, applyPricingOverrides, pricingDefaults, SELL } from "./pricing.js";
const here = path.dirname(fileURLToPath(import.meta.url));
function makeD1(db){
  function shape(sql){ const st=db.prepare(sql); const sel=/^\s*(select|pragma)/i.test(sql);
    return a=>({ first(){ return sel?(st.get(...a)??null):(st.run(...a),null); },
      all(){ return {results:st.all(...a)}; },
      run(){ if(sel) return {results:st.all(...a)}; const r=st.run(...a);
             return {meta:{last_row_id:Number(r.lastInsertRowid),changes:Number(r.changes)}}; } }); }
  return { prepare(sql){ const m=shape(sql); return {...m([]), bind:(...a)=>m(a)}; }, async batch(st){ return st.map(x=>x.run()); } };
}
const db=new DatabaseSync(":memory:");
db.exec(fs.readFileSync(path.join(here,"schema.sql"),"utf8"));
const env={DB:makeD1(db),CRM_DB:makeD1(new DatabaseSync(":memory:")),
           ADMIN_PASSWORD:"pw",CRM_PASSWORD:"c",ADMIN_SESSION_SECRET:"k"};
let fails=0;
const check=(n,cond,x)=>{ if(cond) console.log("  ok   "+n); else { fails++; console.log("  FAIL "+n+(x!==undefined?"  "+JSON.stringify(x):"")); } };

console.log("\n-- the sell prices (sheet + 30%) --");
check("Better is $10.35 / sq ft", flooringSellRateCents("better")===1035, flooringSellRateCents("better"));
check("Best is $11.82 / sq ft",   flooringSellRateCents("best")===1182,   flooringSellRateCents("best"));
check("there is no job minimum any more", typeof (await import("./pricing.js")).flooringSellMinCents === "undefined");
check("and no cost or margin block is left to leak", FLOORING.tiers.better.costSqftCents===undefined && FLOORING.marginBp===undefined);

/* SEALING IS NOT SOLD HERE. It is sold on the Foundation step as
   SELL.foundationFinish.coated. It was briefly offered in both places at two
   different prices, and nothing stopped a customer buying both — $590 to seal
   one slab, on two quote lines. These are the checks that keep it in one
   place. */
console.log("\n-- sealing belongs to the Foundation step, not here --");
check("there is no sealed tier", FLOORING.tiers.good===undefined);
check("and asking for one costs nothing", flooringPrice("good", 160)===0, flooringPrice("good", 160));

/* The rates are already the customer price (material + install + markup), so
   a saved "flooring uplift" in the pricing config must not stack on top. */
console.log("\n-- no extra uplift on top of the sheet rate --");
{
  const before = pricingDefaults();
  try {
    applyPricingOverrides({ SELL: { upliftPct: { flooring: 15 } } });
    check("a 15% flooring uplift in saved pricing changes nothing", flooringSellRateCents("better")===1035 && flooringPrice("best",120)===1418,
      {better:flooringSellRateCents("better"), best120:flooringPrice("best",120)});
  } finally { Object.keys(SELL).forEach(k => delete SELL[k]); Object.assign(SELL, before.SELL); }
}

console.log("\n-- the spec's test-case table, exactly --");
const TABLE = [
  ["8x10",    80,   828,   946],
  ["10x12",  120,  1242,  1418],
  ["10x16",  160,  1656,  1891],
  ["12x16",  192,  1987,  2269],
  ["12x24",  288,  2981,  3404],
];
for (const [shed, area, better, best] of TABLE) {
  check(`${shed} (${area} sq ft) Better = $${better}`, flooringPrice("better", area)===better, flooringPrice("better", area));
  check(`${shed} (${area} sq ft) Best = $${best}`,   flooringPrice("best", area)===best,     flooringPrice("best", area));
}
check("Standard costs nothing at any size", [80,160,288,900].every(a=>flooringPrice("none",a)===0));
check("a small shed is not rounded up to a minimum", flooringPrice("better", 80)===828, flooringPrice("better", 80));

async function price(extra){
  const res=await worker.fetch(new Request("https://x/shed/quote",{method:"POST",
    headers:{Origin:"https://shedpro-utah.com","Content-Type":"application/json","CF-Connecting-IP":"5.5.5.5"},
    body:JSON.stringify({config:Object.assign({style:"gable",w:10,l:16,h:9},extra)})}),env);
  const j=await res.json(); return j;
}
console.log("\n-- it reaches the quote, and only when chosen --");
const qNone=await price({}), qBetter=await price({floor:"better"});
check("choosing Better adds exactly its price to the total",
  Math.round(qBetter.total-qNone.total)===1656, {none:Math.round(qNone.total), better:Math.round(qBetter.total)});
const qExplicitNone=await price({floor:"none"});
check("Standard adds nothing", Math.round(qExplicitNone.total)===Math.round(qNone.total));
const qJunk=await price({floor:"marble"});
check("a tier we do not sell adds nothing rather than throwing",
  Math.round(qJunk.total)===Math.round(qNone.total), {junk:Math.round(qJunk.total)});
const qOld=await price({floor:"good"});
check("and a preview link saved while the sealed tier existed prices as Standard",
  Math.round(qOld.total)===Math.round(qNone.total), {old:Math.round(qOld.total)});

/* The double-charge itself. Sealing a pad must cost the same whether or not a
   floor tier is also chosen. */
console.log("\n-- sealing a pad is billed once --");
const sealBase=await price({foundation:"pad"});
const sealed  =await price({foundation:"pad", foundationFinish:"coated"});
const sealedPlus=await price({foundation:"pad", foundationFinish:"coated", floor:"good"});
check("Stained & Sealed Coating costs $300", Math.round(sealed.total-sealBase.total)===300,
  Math.round(sealed.total-sealBase.total));
check("and asking for a sealed FLOOR on top adds nothing",
  Math.round(sealedPlus.total)===Math.round(sealed.total),
  {sealed:Math.round(sealed.total), both:Math.round(sealedPlus.total)});

console.log("\n-- the foundation does not change the flooring price --");
for (const f of ["blocks","gravel","pad","existing"]) {
  const a=await price({floor:"better",foundation:f}), b=await price({foundation:f});
  check(`on ${f}: Better still costs $1,656`, Math.round(a.total-b.total)===1656,
    {diff:Math.round(a.total-b.total)});
}

console.log("\n-- a porch is not floored --");
/* 12x16 with a 4ft front porch has a 12x12 room. Billing the footprint would
   charge 192 sq ft of plank for 144 sq ft of floor. */
async function priceWL(cfg){
  const res=await worker.fetch(new Request("https://x/shed/quote",{method:"POST",
    headers:{Origin:"https://shedpro-utah.com","Content-Type":"application/json","CF-Connecting-IP":"5.5.5.5"},
    body:JSON.stringify({config:cfg})}),env);
  return (await res.json()).total;
}
const base={style:"gable",w:12,l:16,h:9};
const porch={porchLoc:"front",porchDepth:4};
const pNo  = await priceWL(Object.assign({},base,porch));
const pYes = await priceWL(Object.assign({},base,porch,{floor:"better"}));
check("the 12x12 room is billed, not the 12x16 footprint",
  Math.round(pYes-pNo)===flooringPrice("better",144),
  {charged:Math.round(pYes-pNo), room:flooringPrice("better",144), footprint:flooringPrice("better",192)});

console.log("\n-- option prices for the cards --");
const op=(await price({})).optionPrices||{};
check("the client is handed a dollar amount per tier", op.flooring && op.flooring.better===1656 && op.flooring.best===1891, op.flooring);
check("and is offered no sealed tier to render", op.flooring && op.flooring.good===undefined, op.flooring);
check("and the area it was worked out from", op.flooring && op.flooring.areaSqft===160, op.flooring);
/* The whole reason pricing is server-side: the browser must never be able to
   read what we pay, or the rate we mark it up by. */
/* Scoped to the flooring block: other option prices legitimately contain
   numbers that would trip a whole-payload regex, and an assertion that fails
   for an unrelated reason is worse than no assertion. */
const fbody=JSON.stringify(op.flooring||{});
check("but never the cost per sq ft", !/555|695|125/.test(fbody), fbody);
check("and never the per-sq-ft rate itself", !/7\.96|9\.09|10\.35|11\.82|796|909|1035|1182/.test(fbody), fbody);
check("and never the margin", !/marginBp|3000|180/.test(fbody), fbody);
check("nothing anywhere in the response names the cost block",
  !/marginBp|sellSqftCents|costSqftCents|costMinCents|FLOORING/.test(JSON.stringify(op)));

console.log("\n-- the quote line names the tier and the area --");
const tok=await (await worker.fetch(new Request("https://x/admin/login",{method:"POST",
  headers:{Origin:"https://shedpro-utah.com","Content-Type":"application/json"},
  body:JSON.stringify({password:"pw"})}),env)).json();
const rl=await (await worker.fetch(new Request("https://x/shed/quote?redline=1",{method:"POST",
  headers:{Origin:"https://shedpro-utah.com","Content-Type":"application/json",Authorization:"Bearer "+tok.token,"CF-Connecting-IP":"5.5.5.5"},
  body:JSON.stringify({config:{style:"gable",w:10,l:16,h:9,floor:"better"}})}),env)).json();
const labels=JSON.stringify(rl.redline||{});
check("the line reads Flooring — Luxury Vinyl Plank (160 sq ft)",
  /Flooring\s*—\s*Luxury Vinyl Plank\s*\(160 sq ft\)/.test(labels), labels.slice(0,260));
const rlNone=await (await worker.fetch(new Request("https://x/shed/quote?redline=1",{method:"POST",
  headers:{Origin:"https://shedpro-utah.com","Content-Type":"application/json",Authorization:"Bearer "+tok.token,"CF-Connecting-IP":"5.5.5.5"},
  body:JSON.stringify({config:{style:"gable",w:10,l:16,h:9}})}),env)).json();
check("and there is no flooring line at all on a Standard floor",
  !/Flooring/.test(JSON.stringify(rlNone.redline||{})));


console.log("\n-- 10x12 and 12x16 through the real quote endpoint --");
{
  const q = async (w,l,f) => (await price({w,l,floor:f})).optionPrices.flooring;
  const a = await q(10,12,"best"), b = await q(12,16,"best");
  check("10x12 handed Better $1,242 / Best $1,418", a.better===1242 && a.best===1418 && a.areaSqft===120, a);
  check("12x16 handed Better $1,987 / Best $2,269", b.better===1987 && b.best===2269 && b.areaSqft===192, b);
  const n12 = await price({w:10,l:12}), b12 = await price({w:10,l:12,floor:"best"});
  check("choosing Best on a 10x12 adds exactly $1,418 to the total", Math.round(b12.total-n12.total)===1418, Math.round(b12.total-n12.total));
  const n16 = await price({w:12,l:16}), b16 = await price({w:12,l:16,floor:"better"});
  check("choosing Better on a 12x16 adds exactly $1,987 to the total", Math.round(b16.total-n16.total)===1987, Math.round(b16.total-n16.total));
}

console.log("\n-- colour and baseboard ride along, unpriced --");
{
  const base = await price({w:10,l:12,floor:"best"});
  for (const col of ["natural","blonde","greige","brown"]) for (const bs of ["white","wall"]) {
    const x = await price({w:10,l:12,floor:"best",floorColor:col,floorBase:bs});
    if (Math.round(x.total)!==Math.round(base.total)) { check("colour/base never change the price", false, {col,bs}); }
  }
  check("every colour and baseboard style prices the same", true);
  const junk = await price({w:10,l:12,floor:"best",floorColor:"neon",floorBase:"gold"});
  check("an unknown colour or baseboard is ignored, not an error", Math.round(junk.total)===Math.round(base.total));
}
console.log(fails?`\n${fails} FAILED\n`:"\nAll checks passed.\n");
process.exit(fails?1:0);
