/* SP-61 — THE CONSULTATION SCHEDULE PAGES (ADMIN + PARTNER PORTAL), IN A REAL BROWSER, AGAINST THE REAL WORKER.
 *
 * Checks that the separate Consultations page lists booked consults (date,
 * time, customer link, address, rep, status), splits upcoming from past,
 * draws the month grid, and that the work schedule page links across to it.
 * Local only: nothing here touches production.
 *
 * Run: CHROME_BIN=/usr/bin/google-chrome node --experimental-sqlite tests/consultations-page.test.mjs
 */
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { execFile } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import worker from '../worker/index.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const CHROME = process.env.CHROME_BIN || '/opt/pw-browsers/chromium-1194/chrome-linux/chrome';
let fails = 0;
const check = (n, c, x) => { if (c) console.log('  ok   ' + n); else { fails++; console.log('  FAIL ' + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 240) : '')); } };
try { readFileSync(CHROME); } catch { console.log('Chromium not present — skipping.'); process.exit(0); }

function makeD1(db) {
  function shape(sql) {
    const isSelect = /^\s*(select|pragma)/i.test(sql);
    return (args) => ({
      first() { const s = db.prepare(sql); return isSelect ? (s.get(...args) ?? null) : (s.run(...args), null); },
      all() { return { results: db.prepare(sql).all(...args) }; },
      run() { const s = db.prepare(sql); const r = s.run(...args); return { meta: { last_row_id: Number(r.lastInsertRowid), changes: Number(r.changes) } }; }
    });
  }
  return { prepare(sql) { const m = shape(sql); return { ...m([]), bind: (...a) => m(a) }; }, async batch(st) { return st.map((s) => s.run()); } };
}
const TZ = 'America/Denver';
function localDay(offset) {
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()).split('-');
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]) + offset);
  const p = (x) => (x < 10 ? '0' : '') + x;
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

const db = new DatabaseSync(':memory:');
db.exec(readFileSync(path.join(here, '..', 'worker', 'schema.sql'), 'utf8'));
const now = new Date().toISOString();
const CUST = [
  [64, 'Stephen Past', '1198 N Oxborrow Dr', 'Lehi', 'UT', '84043'],
  [42, 'Nicole Next', '3866 W Salinas Dr', 'Riverton', 'UT', '84065'],
  [58, 'Sierra Later', '4192 W Yorkshire Dr', 'South Jordan', 'UT', '84009'],
  [70, 'Chris Cancelled', '522 S 1380 E', 'Hyrum', 'UT', '84319']
];
for (const [id, name, a, c, s, z] of CUST) {
  db.prepare('INSERT INTO customers (id,name,email,address,city,state,zip,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)').run(id, name, 'x@x.test', a, c, s, z, now, now);
  db.prepare("INSERT INTO submissions (id,customer_id,name,email,details,status,created_at) VALUES (?,?,?,?,?,'scheduled',?)").run(id, id, name, 'x@x.test', '{}', now);
}
const env = { DB: makeD1(db), ADMIN_PASSWORD: 'pw', ADMIN_SESSION_SECRET: 'k' };

let report = null;
const read = (f) => readFileSync(path.join(here, '..', f));
const srv = http.createServer(async (req, res) => {
  const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Content-Type, Authorization' };
  if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
  if (req.method === 'POST' && req.url === '/__result') {
    let b = ''; req.on('data', (c) => b += c);
    req.on('end', () => { try { report = JSON.parse(b); } catch {} res.writeHead(204).end(); });
    return;
  }
  const p = req.url.split('?')[0];
  if (/^\/((admin|portal)-[a-z-]+\.(js|css)|shedpro-logo\.png|customer-header-badges\.(js|css))$/.test(p)) {
    res.writeHead(200, { 'Content-Type': p.endsWith('.css') ? 'text/css' : p.endsWith('.png') ? 'image/png' : 'text/javascript' });
    return res.end(read(p.slice(1)));
  }
  if (['/', '/admin-consultations.html', '/admin-schedule.html', '/portal-partner-consultations.html', '/portal-partner.html'].includes(p)) {
    const f = ({ '/admin-schedule.html': 'admin-schedule.html', '/portal-partner-consultations.html': 'portal-partner-consultations.html', '/portal-partner.html': 'portal-partner.html' })[p] || 'admin-consultations.html';
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end(pageFor(f));
  }
  const chunks = []; for await (const c of req) chunks.push(c);
  const out = await worker.fetch(new Request('https://local' + req.url, { method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined }), env);
  res.writeHead(out.status, { ...cors, 'Content-Type': 'application/json' });
  res.end(await out.text());
});
await new Promise((r) => srv.listen(0, '127.0.0.1', r));
const BASE = 'http://127.0.0.1:' + PORT_();
function PORT_() { return srv.address().port; }

const login = await worker.fetch(new Request('https://local/admin/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: 'pw' }) }), env);
const TOKEN = (await login.json()).token;
try { db.exec("ALTER TABLE customers ADD COLUMN shared_team TEXT"); } catch (e) {}
db.exec("UPDATE customers SET shared_team='absolute_built' WHERE id IN (42, 58)");   // Nicole, Sierra shared with Absolute Built
const pu = await (await worker.fetch(new Request('https://local/portal/users', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + TOKEN }, body: JSON.stringify({ role: 'partner', login: 'kayden@x.test', name: 'Kayden', sales_team: 'absolute_built' }) }), env)).json();
const PARTNER_TOKEN = (await (await worker.fetch(new Request('https://local/portal/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ portal: 'team', login: 'kayden@x.test', password: pu.password }) }), env)).json()).token;
async function book(cid, date, time, notes) {
  const r = await worker.fetch(new Request('https://local/admin/customers/' + cid + '/consults', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + TOKEN }, body: JSON.stringify({ date, time, notes }) }), env);
  return (await r.json());
}
await book(64, localDay(-3), '14:00', 'Katie Booked Appointment');
await book(42, localDay(1), '14:00', 'Katie Booked Appointment');
await book(58, localDay(2), '16:00', 'Katie Booked Appointment');
const cx = await book(70, localDay(7), '14:00', 'Katie Set Appointment');
await worker.fetch(new Request('https://local/admin/consults/' + cx.id + '/cancel', { method: 'POST', headers: { Authorization: 'Bearer ' + TOKEN } }), env);

function pageFor(f) {
  return read(f).toString()
    .replace(/var API_BASE = "[^"]*";/, `var API_BASE = "${BASE}";`)
    .replace('<head>', `<head><script>localStorage.setItem('potentia_admin_token', ${JSON.stringify(TOKEN)});localStorage.setItem('potentia_portal_token', ${JSON.stringify(PARTNER_TOKEN)});localStorage.removeItem('shedpro_consults_view');</script>`)
    .replace('</body>', `<script>
var R = {};
function sleep(ms){return new Promise(function(r){setTimeout(r,ms)})}
async function until(fn, ms){var t=Date.now();while(Date.now()-t<(ms||6000)){var v=fn();if(v)return v;await sleep(60)}return null}
function txt(el){return (el&&el.textContent||'').replace(/\\s+/g,' ').trim()}
function rows(){return [].slice.call(document.querySelectorAll('.consult-row')).map(function(j){return {
  name: txt(j.querySelector('.job-name')), href: j.querySelector('.job-name').getAttribute('href'),
  time: txt(j.querySelector('.consult-time-start')), addr: txt(j.querySelector('.job-line')),
  meta: txt(j.querySelector('.consult-meta')), status: txt(j.querySelector('.consult-status')), note: txt(j.querySelector('.job-note')) };})}
function press(label){var b=[].slice.call(document.querySelectorAll('.range-btn')).filter(function(x){return txt(x)===label && x.offsetParent !== null})[0]; if(b) b.click(); return !!b;}
(async function(){
  try{
    R.switchTabs = [].slice.call(document.querySelectorAll('.sched-switch a')).map(function(a){return txt(a)+(a.classList.contains('on')?'*':'')});
    R.partnerTabs = [].slice.call(document.querySelectorAll('.shell-tabs .shell-tab')).map(function(a){return txt(a)+(a.classList.contains('current')?'*':'')});
    R.hasConsultationsPage = !!window.ConsultationsPage;
    if (window.ConsultationsPage) {
      await until(function(){var l=document.getElementById('list');return document.querySelectorAll('.consult-row').length || (l && !/Loading/.test(l.textContent) && l.querySelector('.empty'))});
      R.defaultView = txt(document.querySelector('#views .range-btn.on'));
      R.upcoming = rows();
      R.heads = [].slice.call(document.querySelectorAll('.day-date')).map(txt);
      R.whens = [].slice.call(document.querySelectorAll('.day-when')).map(txt);
      R.count = txt(document.getElementById('count'));
      press('Past'); await sleep(200);
      R.past = rows();
      press('All'); await sleep(200);
      R.all = rows();
      press('Month'); await sleep(300);
      await until(function(){return document.querySelectorAll('.cal-day').length});
      R.cells = document.querySelectorAll('.cal-day').length;
      R.chips = [].slice.call(document.querySelectorAll('.cal-chip')).map(txt);
      R.filtersHiddenInMonth = document.getElementById('ranges').hidden;
    }
  }catch(e){R.threw=String((e&&e.stack)||e)}
  fetch('${BASE}/__result',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(R)});
})();
</script></body>`);
}

async function run(url) {
  report = null;
  await new Promise((resolve) => {
    execFile(CHROME, ['--headless=new', '--no-sandbox', '--disable-gpu-sandbox', '--virtual-time-budget=20000', '--dump-dom', BASE + url],
      { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 90000, env: { ...process.env, TZ } }, () => resolve());
  });
  return report || {};
}

console.log('\n-- consultations page --');
let R = await run('/admin-consultations.html');
check('the browser reported back', Object.keys(R).length > 0);
check('nothing threw', !R.threw, R.threw);
check('switcher shows Work schedule | Consultations, Consultations current',
  JSON.stringify(R.switchTabs) === '["Work schedule","Consultations*"]', R.switchTabs);
check('opens on the list', R.defaultView === 'List', R.defaultView);
check('Upcoming shows only the two future booked consults', (R.upcoming || []).map((r) => r.name).join('|') === 'Nicole Next|Sierra Later', R.upcoming);
check('names link to the customer record', (R.upcoming || [])[0] && R.upcoming[0].href === 'admin-customer.html?id=42', R.upcoming && R.upcoming[0]);
check('time shown in 12-hour clock', (R.upcoming || []).map((r) => r.time).join('|') === '2:00 PM|4:00 PM', (R.upcoming || []).map((r) => r.time));
check('address shown', (R.upcoming || [])[0] && R.upcoming[0].addr === '3866 W Salinas Dr, Riverton, UT 84065', R.upcoming && R.upcoming[0]);
check('rep shown as not assigned when no closer is stored; booked-by shown', (R.upcoming || [])[0] && /Rep: Not assigned/.test(R.upcoming[0].meta) && /Booked by: Owner/.test(R.upcoming[0].meta), R.upcoming && R.upcoming[0]);
check('status Upcoming', (R.upcoming || []).every((r) => r.status === 'Upcoming'), R.upcoming);
check('day headings say Tomorrow / In 2 days', JSON.stringify(R.whens) === '["Tomorrow","In 2 days"]', R.whens);
check('count line', R.count === '2 consultations · 2 upcoming', R.count);
check('Past shows the past consult and the cancelled one', (R.past || []).map((r) => r.name + ':' + r.status).sort().join('|') === 'Chris Cancelled:Cancelled|Stephen Past:Past', R.past);
check('All shows all four', (R.all || []).length === 4, R.all);
check('month grid has 42 cells', R.cells === 42, R.cells);
check('month grid chips carry time + name', (R.chips || []).length === 4 && R.chips.some((c) => c.startsWith('2:00 PM Nicole Next')), R.chips);
check('list filters hidden in month view', R.filtersHiddenInMonth === true);

console.log('\n-- work schedule page --');
R = await run('/admin-schedule.html');
check('work schedule has the switcher, Work schedule current',
  JSON.stringify(R.switchTabs) === '["Work schedule*","Consultations"]', R.switchTabs);
check('nothing threw', !R.threw, R.threw);

console.log('\n-- partner portal consultations page --');
R = await run('/portal-partner-consultations.html');
check('nothing threw', !R.threw, R.threw);
check('partner nav: Leads, Schedule, Consultations (current), Activity',
  JSON.stringify(R.partnerTabs) === '["Leads","Schedule","Consultations*","Activity"]', R.partnerTabs);
check('partner sees only consults for leads shared with Absolute Built (Nicole, Sierra)',
  (R.all || []).map((r) => r.name).sort().join('|') === 'Nicole Next|Sierra Later', R.all);
check('partner names link to the partner lead page', (R.all || []).every((r) => /^portal-partner-lead\.html\?id=/.test(r.href)), R.all);
check('partner rows show no booked-by / rep-not-assigned line', (R.all || []).every((r) => !/Booked by|Not assigned/.test(r.meta)), R.all);
check('partner month grid chips only for shared leads', (R.chips || []).length === 2, R.chips);

console.log('\n-- partner portal main page nav --');
R = await run('/portal-partner.html');
check('partner main page nav includes Consultations', (R.partnerTabs || []).some((t) => /^Consultations/.test(t)), R.partnerTabs);

srv.close();
console.log(fails ? '\n' + fails + ' FAILED' : '\nall passed');
process.exit(fails ? 1 : 0);
