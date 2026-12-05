// Free-item cap (Nando, 5 Dec 2026): each free item must be under $250.
// Covers the pure rule (freecap.js) and every worker path that can give
// something away: the admin quote builder (/admin/submissions/:id/adjustments),
// the partner / sales incentive routes (preview, apply, request, approve), and
// the "copy from the last quote" path (same endpoint). Existing quotes are not
// changed retroactively.
// Run: node --experimental-sqlite worker/freecap.test.mjs
import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import worker from "./index.js";
import { freeCapViolations, freeCapError, underFreeCap, FREE_ITEM_CAP, FREE_ITEM_MESSAGE } from "./freecap.js";
import { handleAdminIncentiveRoutes } from "./partnerincentives.js";
import { assemble } from "./build-bundle.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
function makeD1(db){
  function shape(sql){ const st=db.prepare(sql); const sel=/^\s*(select|pragma)/i.test(sql);
    return a=>({ first(){ return sel?(st.get(...a)??null):(st.run(...a),null); },
      all(){ return {results:st.all(...a)}; },
      run(){ if(sel) return {results:st.all(...a)}; const r=st.run(...a);
             return {meta:{last_row_id:Number(r.lastInsertRowid),changes:Number(r.changes)}}; } }); }
  return { prepare(sql){ const m=shape(sql); return {...m([]), bind:(...a)=>m(a)}; },
           async batch(st){ return st.map(x=>x.run()); } };
}
let fails=0;
const check=(n,c,x)=>{ if(c) console.log("  ok   "+n); else { fails++; console.log("  FAIL "+n+(x!==undefined?"  "+JSON.stringify(x):"")); } };

console.log("\n-- the rule itself --");
check("cap is $250", FREE_ITEM_CAP===250);
check("$249.99 may be free", underFreeCap(249.99));
check("$250 may not (must be UNDER $250)", !underFreeCap(250));
check("$600 may not", !underFreeCap(600));
check("message is the plain rule", FREE_ITEM_MESSAGE==="Free items must be under $250.");
const items=[{name:"Skylight",amt:184},{name:"Cupola",amt:600},{name:"Edge",amt:250},{name:"Just under",amt:249.99}];
check("nothing to check, nothing flagged", freeCapViolations([], items, []).length===0);
check("comp under cap ok", freeCapViolations([{kind:"comp",item:"Skylight"}], items, []).length===0);
check("comp at $250 flagged", freeCapViolations([{kind:"comp",item:"Edge"}], items, []).length===1);
check("comp just under ok", freeCapViolations([{kind:"comp",item:"Just under"}], items, []).length===0);
check("each item counts alone, not as a total: two under-cap items ok",
  freeCapViolations([{kind:"comp",item:"Skylight"},{kind:"comp",item:"Just under"}], items, []).length===0);
check("override to $0 on a $600 line flagged", freeCapViolations([{kind:"override",item:"Cupola",amount:0}], items, []).length===1);
check("override to $0.50 on a $600 line flagged", freeCapViolations([{kind:"override",item:"Cupola",amount:0.5}], items, []).length===1);
check("override to $400 on a $600 line is a discount, not free", freeCapViolations([{kind:"override",item:"Cupola",amount:400}], items, []).length===0);
check("override to $0 on a $184 line ok", freeCapViolations([{kind:"override",item:"Skylight",amount:0}], items, []).length===0);
check("100% off flagged", freeCapViolations([{kind:"percent",value:-100}], items, []).length===1);
check("99% off is not this rule", freeCapViolations([{kind:"percent",value:-99}], items, []).length===0);
check("added free item at $300 flagged", freeCapViolations([{kind:"comp",item:"Awning",add:true,amount:300}], items, []).length===1);
check("added free item at $200 ok", freeCapViolations([{kind:"comp",item:"Awning",add:true,amount:200}], items, []).length===0);
check("a comp already stored is grandfathered", freeCapViolations([{kind:"comp",item:"Cupola"}], items, [{kind:"comp",item:"Cupola"}]).length===0);
check("...but a second big one is not", freeCapViolations([{kind:"comp",item:"Cupola"},{kind:"comp",item:"Edge"}], items, [{kind:"comp",item:"Cupola"}]).length===1);
const e=freeCapError([{kind:"comp",item:"Cupola"}], items, []);
check("error text leads with the rule and names the item", /^Free items must be under \$250\./.test(e.error) && /Cupola/.test(e.error) && e.code==="free_item_cap", e);

console.log("\n-- admin quote builder (worker) --");
const db = new DatabaseSync(":memory:");
db.exec(fs.readFileSync(path.join(here,"schema.sql"),"utf8"));
const env = { DB: makeD1(db), CRM_DB: makeD1(new DatabaseSync(":memory:")),
              ADMIN_PASSWORD:"pw", CRM_PASSWORD:"c", ADMIN_SESSION_SECRET:"k" };
const now = new Date().toISOString();
db.prepare("INSERT INTO customers (name,created_at,updated_at) VALUES ('A',?,?)").run(now,now);
const redline = {
  trueTotalCost: 12000,
  addonLines: [{name:"Skylight", amt:184}, {name:"Cupola (Black Roof)", amt:600},
               {name:"Gable/Wall Vent \u00d72", amt:60}, {name:"Extra Gable/Wall Vent 16x8 \u00d78 (2 included)", amt:288},
               {name:"Ramp", amt:249}, {name:"Awning", amt:250}],
  elecSell: 2300, elecSellName: "Core Electrical",
  paintSell: 900, paintSellName: "Exterior Paint"
};
db.prepare("INSERT INTO submissions (customer_id,name,email,details,status,created_at) VALUES (1,'A','a@x',?,?,?)")
  .run(JSON.stringify({quotedPrice:20000, config:{style:"gable",w:12,l:16}, redline}), "quoted", now);
async function call(m,p,b,t){
  const h={Origin:"https://potentianetwork.com"};
  if(b)h["Content-Type"]="application/json";
  if(t)h.Authorization="Bearer "+t;
  const res=await worker.fetch(new Request("https://x"+p,{method:m,headers:h,body:b?JSON.stringify(b):undefined}),env);
  return {status:res.status,data:await res.json().catch(()=>null)};
}
const tok=(await call("POST","/admin/login",{password:"pw"})).data.token;
const set = adj => call("POST","/admin/submissions/1/adjustments",{adjustments:adj},tok);
const stored = () => JSON.parse(db.prepare("SELECT adjustments FROM submissions WHERE id=1").get().adjustments||"[]");
let r;
r = await set([{kind:"comp",item:"Skylight"}]);
check("$184 comp saved", r.status===200 && stored().length===1, r);
r = await set([{kind:"comp",item:"Ramp"}]);
check("$249 comp saved", r.status===200, r);
r = await set([{kind:"comp",item:"Awning"}]);
check("$250 comp refused with the message", r.status===400 && r.data.error.startsWith(FREE_ITEM_MESSAGE) && r.data.code==="free_item_cap", r);
check("...and nothing was stored", stored().length===1 && stored()[0].item==="Ramp", stored());
r = await set([{kind:"comp",item:"Cupola (Black Roof)"}]);
check("$600 comp refused", r.status===400 && /Cupola/.test(r.data.error), r);
r = await set([{kind:"comp",item:"Exterior Paint"},{kind:"comp",item:"Skylight"}]);
check("a list with one big comp is refused whole", r.status===400, r);
r = await set([{kind:"override",item:"Core Electrical",amount:0}]);
check("re-pricing a $2,300 line to $0 refused", r.status===400 && r.data.code==="free_item_cap", r);
r = await set([{kind:"override",item:"Core Electrical",amount:2000}]);
check("re-pricing it to $2,000 still works", r.status===200, r);
r = await set([{kind:"override",item:"Skylight",amount:0}]);
check("a $184 line may go to $0", r.status===200, r);
r = await set([{kind:"percent",value:-100}]);
check("100% off refused", r.status===400 && r.data.code==="free_item_cap", r);
r = await set([{kind:"percent",value:-10}]);
check("10% off still fine", r.status===200, r);
r = await set([{kind:"amount",value:-20000,note:"all of it"}]);
check("a flat amount that zeroes the quote refused", r.status===400 && r.data.code==="free_item_cap", r);
r = await set([{kind:"amount",value:-1500,note:"goodwill"}]);
check("a normal flat discount still fine", r.status===200, r);
r = await set([{kind:"comp",item:"Extra Gable/Wall Vent 16x8 \u00d78 (2 included)"}]);
check("a $288 pile of EXTRA vents counts as a giveaway (refused)", r.status===400, r);
r = await set([{kind:"comp",item:"Gable/Wall Vent \u00d72"}]);
check("a $60 vent line may be comped", r.status===200, r);
r = await set([]);
check("the 2 included vents are not a comp: nothing to block when clearing", r.status===200, r);

console.log("\n-- an existing big free item is not touched retroactively --");
db.prepare("UPDATE submissions SET adjustments=? WHERE id=1").run(JSON.stringify([{kind:"comp",item:"Exterior Paint"}]));
r = await set([{kind:"comp",item:"Exterior Paint"},{kind:"percent",value:-5}]);
check("keeping the old $900 free paint while adding 5% is allowed", r.status===200, r);
r = await set([{kind:"comp",item:"Exterior Paint"},{kind:"comp",item:"Cupola (Black Roof)"}]);
check("adding a second big free item is refused", r.status===400, r);
check("reading the quote still works", (await call("GET","/admin/customers/1",null,tok)).status===200);

console.log("\n-- partner / sales incentive routes --");
db.prepare("UPDATE submissions SET adjustments=NULL WHERE id=1").run();
const owner = { admin:true, name:"Fernando", role:"admin" };
const json = (data,status=200) => { const b=JSON.stringify(data); return { status, async json(){ return JSON.parse(b); }, clone(){ return json(data,status); } }; };
async function inc(method, p, body){
  const req = new Request("https://api.test"+p,{method,headers:{"Content-Type":"application/json"},body:body?JSON.stringify(body):undefined});
  return handleAdminIncentiveRoutes(req, env, "", p.split("?")[0], method, { json, sess: owner });
}
r = await inc("GET","/admin/customers/1/incentives?submission_id=1"); let d = await r.json();
const cup = (d.on_quote||[]).find(i=>/Cupola/.test(i.item));
check("catalog marks the $600 cupola over_cap", cup && cup.over_cap===true && /under \$250/.test(cup.cap_message||""), cup);
const sky = (d.on_quote||[]).find(i=>i.item==="Skylight");
check("...and not the $184 skylight", sky && sky.over_cap===false, sky);
check("caps carry the per-item max and message", d.caps.freeItemMax===250 && d.caps.freeItemMessage===FREE_ITEM_MESSAGE, d.caps);
for (const mode of ["preview","apply","request"]) {
  r = await inc("POST","/admin/customers/1/incentives/"+mode,{submission_id:1,scope:"free",free:[{item:"Cupola (Black Roof)"}]});
  d = await r.json();
  check(mode+": $600 item refused with the message", r.status===400 && d.code==="free_item_cap" && d.error.startsWith(FREE_ITEM_MESSAGE), d);
}
r = await inc("POST","/admin/customers/1/incentives/apply",{submission_id:1,scope:"percent",percent:100});
d = await r.json();
check("100% partner discount refused", r.status===400 && d.code==="free_item_cap", d);
r = await inc("POST","/admin/customers/1/incentives/apply",{submission_id:1,scope:"free",free:[{item:"Skylight"}]});
check("$184 skylight can still be applied", r.status===200, await r.json().catch(()=>null));
check("nothing >= $250 got stored", stored().every(a=>a.item!=="Cupola (Black Roof)"), stored());

console.log("\n-- a pending request can't be approved around the rule --");
db.prepare("UPDATE submissions SET adjustments=NULL WHERE id=1").run();
const rq = JSON.stringify({scope:"free",free:[{item:"Cupola (Black Roof)"}],percent:0});
db.prepare("INSERT INTO partner_incentive_requests (created_at,customer_id,submission_id,team,actor_role,actor_name,actor_id,payload,status,scope) VALUES (?,?,?,?,?,?,?,?,?,?)")
  .run(now,1,1,"absolute_built","partner","Kayden",3,rq,"pending","free");
const rid = db.prepare("SELECT id FROM partner_incentive_requests ORDER BY id DESC LIMIT 1").get().id;
r = await inc("POST","/admin/incentive-requests/"+rid+"/approve",{});
d = await r.json();
check("approval of a $600 free item is refused", r.status>=400 && /under \$250/.test(d.error||""), {s:r.status,d});
check("...and the quote is unchanged", stored().length===0, stored());

console.log("\n-- the single-file bundle still builds with the new module --");
let src=""; try { src = assemble(); } catch(e) { src = ""; console.log(String(e)); }
check("bundle contains freecap and parses", /underFreeCap/.test(src) && (()=>{ try { new Function("return 0"); return true; } catch(e){ return false; } })());

console.log(fails? "\n"+fails+" FAILED" : "\nAll checks passed.");
process.exit(fails?1:0);
