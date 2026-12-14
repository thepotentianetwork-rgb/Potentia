/* Radiant Roof Barrier and Floor Weather Guard were retired (Nando, 14 Dec 2026).
   - a config that still carries radiantBarrier / weatherGuard prices exactly like
     one without them (no line, no dollars, no error),
   - the options list the designer is sent no longer offers them, and
   - a D1 pricing_config that still holds their rates neither prices them nor
     shows them in the admin price editor.
   Run: node --experimental-sqlite worker/retiredaddons.test.mjs */
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs"; import path from "node:path";
import { fileURLToPath } from "node:url";
import worker from "./index.js";
import { applyPricingOverrides, mergedPricingConfig, pricingDefaults } from "./pricing.js";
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
const env={DB:makeD1(db),CRM_DB:makeD1(new DatabaseSync(":memory:")),ADMIN_PASSWORD:"pw",CRM_PASSWORD:"c",ADMIN_SESSION_SECRET:"k"};
let fails=0;
const check=(n,c,x)=>{ if(c) console.log("  ok   "+n); else { fails++; console.log("  FAIL "+n+(x!==undefined?"  "+JSON.stringify(x):"")); } };
async function quote(config){
  const res = await worker.fetch(new Request("https://x/shed/quote",{method:"POST",
    headers:{Origin:"https://www.shedpro-utah.com","Content-Type":"application/json","User-Agent":"Mozilla/5.0"},
    body:JSON.stringify({config})}),env);
  return {status:res.status, data:await res.json().catch(()=>null)};
}
const base = {style:"gable",w:10,l:12,h:8,foundation:"pad",doors:[]};
const plain = await quote({...base, addons:{houseWrap:true}});
const legacy = await quote({...base, addons:{houseWrap:true, radiantBarrier:true, weatherGuard:true}});
check("plain quote works", plain.status===200 && plain.data && plain.data.total>0, plain.status);
check("legacy flags quote works", legacy.status===200, legacy.status);
check("legacy flags add no dollars", plain.data.total===legacy.data.total, [plain.data.total, legacy.data.total]);
const none = await quote({...base});
check("House Wrap itself is still priced", plain.data.total>none.data.total, [none.data.total, plain.data.total]);
check("quote response never names the retired add-ons", !/Radiant|Weather Guard|radiantBarrier|weatherGuard/.test(JSON.stringify(legacy.data)));
const addons = (legacy.data.optionPrices||{}).addons||{};
check("designer options no longer list them", !("radiantBarrier" in addons) && !("weatherGuard" in addons) && "houseWrap" in addons, Object.keys(addons));

console.log("\n-- a D1 row that still carries the two rates --");
const saved = {SELL:{options:{perSqft:{"Floor Weather Guard":{rate:6.04,basis:"floor"},"Radiant Roof Barrier":{rate:1.21,basis:"roof"}}}}};
const merged = mergedPricingConfig(saved);
check("admin price editor does not list them", !("Floor Weather Guard" in merged.SELL.options.perSqft) && !("Radiant Roof Barrier" in merged.SELL.options.perSqft) && "House Wrap" in merged.SELL.options.perSqft, Object.keys(merged.SELL.options.perSqft));
db.prepare("INSERT OR REPLACE INTO pricing_config (id,data,updated_at) VALUES (1,?,?)").run(JSON.stringify(saved), new Date().toISOString());
const withRow = await quote({...base, addons:{houseWrap:true, radiantBarrier:true, weatherGuard:true}});
check("quote with the D1 rates still present prices without them", withRow.status===200 && withRow.data.total===plain.data.total, [withRow.status, withRow.data&&withRow.data.total, plain.data.total]);
console.log(fails? "\n"+fails+" FAILED" : "\nall passed"); process.exit(fails?1:0);
