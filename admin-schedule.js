/* SCHEDULE PAGE UI — shared by admin-schedule.html and portal-partner.html.
   Do not auto-start. The page calls SchedulePage.start({ mode, apiBase, ... }). */

/* Shared by admin-schedule.html and portal-partner.html.
   Call SchedulePage.start({ mode, apiBase, tokenKey, ... }) after this file. */
var API_BASE = (typeof API_BASE === "string") ? API_BASE : "https://potentia-assistant.thepotentianetwork.workers.dev";
var ScheduleOpts = {
  mode: "admin",
  apiBase: API_BASE,
  tokenKey: "potentia_admin_token",
  loginHref: "admin-login.html",
  logoutPath: "/admin/logout",
  schedulePath: "/admin/schedule",
  onOpenJob: null
};
var token = null;

function authFetch(path, options) {
  options = options || {};
  options.headers = Object.assign({}, options.headers, { 'Authorization': 'Bearer ' + token });
  return fetch(ScheduleOpts.apiBase + path, options).then(function (res) {
    if (res.status === 401) {
      localStorage.removeItem(ScheduleOpts.tokenKey);
      window.location.href = ScheduleOpts.loginHref;
      throw new Error('Session expired');
    }
    return res.json().then(function (data) { return { ok: res.ok, data: data }; });
  });
}

function bindLogout() {
  var btn = document.getElementById('logout-btn');
  if (!btn || btn.getAttribute('data-bound') === '1') return;
  btn.setAttribute('data-bound', '1');
  btn.addEventListener('click', function () {
    try { var t = localStorage.getItem(ScheduleOpts.tokenKey); if (t) fetch(ScheduleOpts.apiBase + ScheduleOpts.logoutPath, { method: 'POST', keepalive: true, headers: { 'Authorization': 'Bearer ' + t } }).catch(function () {}); } catch (e) {}
    localStorage.removeItem(ScheduleOpts.tokenKey);
    window.location.href = ScheduleOpts.loginHref;
  });
}

/* A stored install_date is a calendar day with no time in it. new Date('2026-10-15')
   parses that as UTC MIDNIGHT, which in Utah is the evening of the 14th — so the
   whole page would head a day early, every day, and nobody would think to
   question a date. Built from the parts in local time instead. */
function localDay(s) {
  var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}
function todayLocal() {
  var n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}
function isoDay(d) {
  function p(n) { return (n < 10 ? '0' : '') + n; }
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}
function addDays(d, n) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}
/* Whole days between two local midnights. Done on the calendar dates rather
   than by dividing milliseconds, which is off by an hour across a daylight
   saving change and can round "tomorrow" into "today". */
function daysBetween(a, b) {
  return Math.round((b - a) / 86400000);
}

/* Every stage a build can have. 'concrete' is the older single entry,
   kept so rows booked before the planner existed still read properly. */
var ITEM_LABEL = { prep: 'Site prep', pour: 'Pour', gravel: 'Gravel pad', materials: 'Materials', shop: 'Shop build',
  shed: 'Install', concrete: 'Concrete' };
/* Which colour a stage wears. Shop days are deliberately a different
   colour from site days: one is a day in the shop and one is a drive. */
function itemClass(item) {
  if (item === 'shed') return 'shed';
  if (item === 'shop') return 'shop';
  if (item === 'prep' || item === 'pour' || item === 'gravel' || item === 'concrete') return 'ground';
  return 'shed';
}

var RANGES = [
  { key: 'week',  label: 'Next 7 days',  from: 0,    to: 7 },
  { key: 'month', label: 'Next 30 days', from: 0,    to: 30 },
  { key: 'all',   label: 'Everything',   from: null, to: null },
  { key: 'past',  label: 'Past',         from: -3650, to: -1 }
];
var current = 'month';

/* Month grid or plain list. The grid answers "what does October look like",
   the list answers "what is next" — both are asked, neither replaces the
   other. Remembered per device, because whichever you prefer you will prefer
   it every time. */
var VIEWS = [{ key: 'cal', label: 'Month' }, { key: 'list', label: 'List' }];
var VIEW_KEY = 'shedpro_schedule_view';
var view = 'cal';
try { view = localStorage.getItem(VIEW_KEY) || 'cal'; } catch (e) {}
if (view !== 'cal' && view !== 'list') view = 'cal';

var today = todayLocal();
var viewY = today.getFullYear();
var viewM = today.getMonth();
var picked = null;          // iso day the user tapped in the grid
var LOADED = [];
var CREWS = [];
var CREW_FILTER = 'all';
var LOADED_ALL = [];

function rangeParams(r) {
  if (r.from === null) return '';
  var t = todayLocal();
  return '?from=' + isoDay(addDays(t, r.from)) + '&to=' + isoDay(addDays(t, r.to));
}

/* The 42 cells a month grid shows, starting on the Sunday on or before the
   1st. Fetching exactly this range means the leading and trailing days of the
   neighbouring months are populated too — an install on the 1st of next month
   is visible in this month's last row, which is where you would look for it. */
function gridStart(y, m) {
  var first = new Date(y, m, 1);
  return addDays(first, -first.getDay());
}
function gridDays(y, m) {
  var s = gridStart(y, m);
  var out = [];
  for (var i = 0; i < 42; i++) out.push(addDays(s, i));
  return out;
}
function monthParams() {
  var d = gridDays(viewY, viewM);
  return '?from=' + isoDay(d[0]) + '&to=' + isoDay(d[41]);
}

function renderViews() {
  var wrap = document.getElementById('views');
  wrap.innerHTML = '';
  VIEWS.forEach(function (v) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'range-btn' + (v.key === view ? ' on' : '');
    b.textContent = v.label;
    b.addEventListener('click', function () {
      if (view === v.key) return;
      view = v.key;
      try { localStorage.setItem(VIEW_KEY, view); } catch (e) {}
      picked = null;
      renderViews();
      applyView();
      load();
    });
    wrap.appendChild(b);
  });
}

/* Which controls belong to which view. The range buttons are meaningless in a
   month grid, and the month stepper is meaningless in a list. */
function applyView() {
  var cal = view === 'cal';
  document.getElementById('ranges').hidden = cal;
  document.getElementById('monthbar').hidden = !cal;
  document.getElementById('cal').hidden = !cal;
  var toggle = document.getElementById('ev-toggle');
  if (toggle && cal) toggle.hidden = true;
}

function renderRanges() {
  var wrap = document.getElementById('ranges');
  wrap.innerHTML = '';
  RANGES.forEach(function (r) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'range-btn' + (r.key === current ? ' on' : '');
    b.textContent = r.label;
    b.addEventListener('click', function () {
      current = r.key;
      renderRanges();
      load();
    });
    wrap.appendChild(b);
  });
}

function whenLabel(day, ref) {
  var n = daysBetween(ref, day);
  if (n === 0) return { text: 'Today', cls: 'when-today' };
  if (n === 1) return { text: 'Tomorrow', cls: 'when-soon' };
  if (n < 0) return { text: (-n) + (n === -1 ? ' day ago' : ' days ago'), cls: 'when-past' };
  if (n <= 7) return { text: 'In ' + n + ' days', cls: 'when-soon' };
  return { text: 'In ' + n + ' days', cls: 'when-later' };
}

function dayHeading(day) {
  return day.toLocaleDateString(undefined,
    { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
}

function jobRow(i) {
  var job = document.createElement('div');
  job.className = 'job';

  var tag = document.createElement('span');
  tag.className = 'job-item item-' + itemClass(i.item);
  tag.textContent = ITEM_LABEL[i.item] || i.item;
  job.appendChild(tag);

  var body = document.createElement('div');
  body.className = 'job-body';

  var name;
  if (ScheduleOpts.mode === 'partner') {
    name = document.createElement('button');
    name.type = 'button';
    name.className = 'job-name';
    name.textContent = i.customer_name || 'Job';
  } else {
    name = document.createElement('a');
    name.className = 'job-name';
    name.href = 'admin-customer.html?id=' + i.customer_id;
    name.textContent = i.customer_name || 'Unnamed customer';
  }
  body.appendChild(name);
  if (i.crew_label && ScheduleOpts.mode !== 'partner') {
    var tagc = document.createElement('span');
    tagc.className = 'crew-tag';
    tagc.style.borderColor = i.crew_color || 'var(--dim)';
    tagc.style.color = i.crew_color || 'var(--silver)';
    tagc.innerHTML = '<i style="background:' + (i.crew_color || '#888') + '"></i>' + schedEsc(i.crew_label);
    /* Its own line, not inside the name link: the link text stays just the name. */
    var crewLine = document.createElement('div');
    crewLine.className = 'job-crew';
    tagc.style.marginLeft = '0';
    crewLine.appendChild(tagc);
    body.appendChild(crewLine);
  }

  if (i.summary) {
    var sum = document.createElement('div');
    sum.className = 'job-line';
    sum.textContent = i.summary;
    body.appendChild(sum);
  }
  if (i.address && (ScheduleOpts.mode !== 'partner' || i.own)) {
    var addr = document.createElement('div');
    addr.className = 'job-line';
    addr.textContent = i.address;
    body.appendChild(addr);
  }
  if (i.note && (ScheduleOpts.mode !== 'partner' || i.own)) {
    var note = document.createElement('div');
    note.className = 'job-note';
    note.textContent = i.note;
    body.appendChild(note);
  }
  if (i.conflict) {
    job.className += ' conflict';
    var cw = document.createElement('div');
    cw.className = 'job-conflict';
    cw.textContent = i.conflict_message || ((i.crew_label || 'This crew') + ' already has another ' + (ITEM_LABEL[i.item] || i.item).toLowerCase() + ' on this day.');
    body.appendChild(cw);
  }

  var bits = [];
  var n = Number(i.days);
  if (isFinite(n) && n > 0) bits.push(n + (n === 1 ? ' day' : ' days'));
  if (ScheduleOpts.mode !== 'partner') bits.push('Order #' + i.submission_id);
  else bits.push(i.own ? 'Your lead' : 'Preview');
  if (i.order_status && i.order_status !== 'won') bits.push(i.order_status);
  var meta = document.createElement('div');
  meta.className = 'job-meta';
  meta.textContent = bits.join(' · ');
  body.appendChild(meta);

  var acts = document.createElement('div');
  acts.className = 'job-acts';

  if (ScheduleOpts.mode === 'partner') {
    var open = document.createElement('button');
    open.type = 'button';
    open.className = 'act';
    open.textContent = 'View details';
    acts.appendChild(open);
    if (i.design_url) {
      var td = document.createElement('a');
      td.className = 'act';
      td.href = i.design_url;
      td.target = '_blank';
      td.rel = 'noopener';
      td.textContent = '3D design ↗';
      td.addEventListener('click', function (ev) { ev.stopPropagation(); });
      acts.appendChild(td);
    }
    body.appendChild(acts);
    job.appendChild(body);
    job.style.cursor = 'pointer';
    job.addEventListener('click', function () {
      if (typeof ScheduleOpts.onOpenJob === 'function') ScheduleOpts.onOpenJob(i);
    });
    return job;
  }
  if (i.customer_phone) {
    /* Google Voice, not tel:/sms:. This shop works off the business line, so a
       tel: dialled from whatever SIM is in the phone and an sms: sent from the
       handset's own number were both the wrong number to the customer. The
       helpers are shared with the customer page — see admin-voice.js for the
       testing behind the two URLs. */
    var call = document.createElement('a');
    call.className = 'act';
    call.textContent = 'Call';
    if (AdminVoice.attach(call, i.customer_phone, 'call')) acts.appendChild(call);

    var text = document.createElement('a');
    text.className = 'act';
    text.textContent = 'Text';
    if (AdminVoice.attach(text, i.customer_phone, 'text')) acts.appendChild(text);
  }
  if (i.address) {
    var map = document.createElement('a');
    map.className = 'act quiet';
    map.href = 'https://maps.apple.com/?q=' + encodeURIComponent(i.address);
    map.target = '_blank';
    map.rel = 'noopener';
    map.textContent = 'Map ↗';
    acts.appendChild(map);
  }
  /* THE ONE CONTROL ON THIS PAGE THAT A CUSTOMER SEES THE RESULT OF.
     Their tracking page moves on when this is tapped and not before, so it has
     to be cheap enough to do standing in a yard — one tap, no dialog, and
     tappable again to undo, because the wrong row is the likeliest mistake. */
  if (i.done_at) job.className += ' is-done';
  var tick = document.createElement('button');
  tick.type = 'button';
  tick.className = 'tick' + (i.done_at ? ' is-done' : '');
  tick.textContent = i.done_at ? '✓ Done' : 'Mark done';
  tick.title = i.done_at
    ? 'Done. Tap to undo — the customer’s tracking page follows this.'
    : 'Tap when this is finished. The customer’s tracking page follows this.';
  tick.onclick = function () { markDone(i, tick); };
  acts.appendChild(tick);

  body.appendChild(acts);

  job.appendChild(body);
  return job;
}

/* Writes the tick, then reloads so every copy of this job agrees — a multi-day
   install is drawn into each of its days, so the row tapped is one of several
   showing the same install. Updating just the button would leave the others
   saying the opposite. */
function markDone(install, btn) {
  var next = !install.done_at;
  btn.disabled = true;
  btn.textContent = next ? 'Saving…' : 'Undoing…';
  authFetch('/admin/installs/' + install.id + '/done', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ done: next })
  }).then(function (res) {
    if (!res.ok) throw new Error('HTTP ' + res.status);
    load();
  }).catch(function () {
    /* Says so rather than reverting silently. A tick that did not save, on a
       page the customer is reading, is worth a word. */
    btn.disabled = false;
    btn.textContent = next ? 'Did not save' : 'Did not undo';
    btn.title = 'That did not save. Check your connection and try again.';
  });
}

/* A job spans its whole booked length, so a three-day install shows on all
   three days rather than only the day it starts — which is the difference
   between a calendar and a list of start dates. */
function daysOf(i) {
  var d = localDay(i.install_date);
  if (!d) return [];
  var n = Number(i.days);
  var span = (isFinite(n) && n > 0) ? Math.max(1, Math.ceil(n)) : 1;
  var out = [];
  for (var k = 0; k < span; k++) out.push(isoDay(addDays(d, k)));
  return out;
}

function byDay(installs) {
  var map = {};
  installs.forEach(function (i) {
    daysOf(i).forEach(function (key, idx) {
      (map[key] = map[key] || []).push({ job: i, first: idx === 0 });
    });
  });
  return map;
}

var KCOL = { shop: '#f6941f', shed: '#2cc0fd', prep: '#ffffff', pour: '#8a8f99', materials: '#a78bfa', other: '#555a63' };
var KLABEL = { shop: 'Shop', shed: 'Install', prep: 'Concrete prep', pour: 'Pour', materials: 'Materials' };
function calKind(item) {
  if (item === 'shop') return 'shop';
  if (item === 'shed') return 'shed';
  if (item === 'prep' || item === 'gravel') return 'prep';
  if (item === 'pour' || item === 'concrete') return 'pour';
  if (item === 'materials') return 'materials';
  return 'other';
}
function calFill(jobs) {
  var ks = [];
  jobs.forEach(function (e) { var k = calKind(e.job.item); if (ks.indexOf(k) < 0) ks.push(k); });
  if (ks.length === 1) return KCOL[ks[0]];
  var st = 100 / ks.length;
  return 'linear-gradient(90deg,' + ks.map(function (k, i) { return KCOL[k] + ' ' + (i * st) + '% ' + ((i + 1) * st) + '%'; }).join(',') + ')';
}

function renderCalendar(installs) {
  var host = document.getElementById('cal');
  host.innerHTML = '';
  var map = byDay(installs);
  var t = todayLocal();

  document.getElementById('month-name').textContent =
    new Date(viewY, viewM, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

  var legend = document.createElement('div');
  legend.className = 'cal-legend';
  legend.innerHTML = ['materials', 'shop', 'shed', 'prep', 'pour'].map(function (k) {
    return '<span><i style="background:' + KCOL[k] + '"></i>' + KLABEL[k] + '</span>';
  }).join('');
  host.appendChild(legend);

  var conflicts = installs.filter(function (i) { return i.conflict; });
  if (conflicts.length) {
    var ban = document.createElement('p');
    ban.className = 'conflict-banner';
    ban.textContent = 'Same-crew double-book on this month: two jobs of the same kind on the same day for the same crew. Two crews on one day is fine.';
    host.appendChild(ban);
  }

  var head = document.createElement('div');
  head.className = 'cal-head';
  ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].forEach(function (d) {
    var c = document.createElement('div');
    c.className = 'cal-dow';
    c.textContent = d;
    head.appendChild(c);
  });
  host.appendChild(head);

  var grid = document.createElement('div');
  grid.className = 'cal-grid';

  /* From every row loaded, not the crew-filtered ones, so filtering to one crew
     cannot make a taken Saturday look open. */
  var partnerCrew = (CREWS || []).filter(function (c) { return c.kind === 'partner'; })[0] || null;
  var partnerDays = {};
  if (partnerCrew && ScheduleOpts.mode !== 'partner') {
    var allMap = byDay(LOADED_ALL || []);
    Object.keys(allMap).forEach(function (k) {
      if (allMap[k].some(function (e) { return e.job.crew_kind === 'partner' && e.job.item !== 'shop' && e.job.item !== 'materials'; })) partnerDays[k] = true;
    });
  }
  gridDays(viewY, viewM).forEach(function (d) {
    var key = isoDay(d);
    var jobs = map[key] || [];
    var cell = document.createElement(jobs.length ? 'button' : 'div');
    if (jobs.length) cell.type = 'button';
    cell.className = 'cal-day' +
      (d.getMonth() === viewM ? '' : ' out') +
      (key === isoDay(t) ? ' today' : '') +
      (jobs.length ? ' has' : '') +
      (key === picked ? ' picked' : '');

    /* The cell's own date, so what is rendered can be checked against what
       was booked without counting squares. */
    cell.setAttribute('data-day', key);
    if (jobs.length) cell.style.background = calFill(jobs);
    if (jobs.some(function (e) { return e.job.conflict; })) cell.className += ' conflict';

    var num = document.createElement('span');
    num.className = 'cal-num';
    num.textContent = d.getDate();
    cell.appendChild(num);

    var dots = document.createElement('div');
    dots.className = 'cal-dots';
    jobs.slice(0, 3).forEach(function (entry) {
      var chip = document.createElement('span');
      chip.className = 'cal-chip chip-' + itemClass(entry.job.item);
      var who = (entry.job.customer_name || '').split(' ').slice(-1)[0] || '';
      /* A continuing day says so, rather than repeating the name as though a
         second job started. */
      chip.textContent = entry.first ? who : '· ' + who;
      chip.title = (ITEM_LABEL[entry.job.item] || '') + ' — ' + (entry.job.customer_name || '') +
        (entry.job.crew_label ? ' · ' + entry.job.crew_label : '') +
        (entry.job.conflict ? ' · ' + (entry.job.conflict_message || 'double-booked') : '');
      if (ScheduleOpts.mode === 'partner') {
        chip.style.cursor = 'pointer';
        chip.addEventListener('click', function (ev) {
          ev.stopPropagation();
          picked = key;
          renderCalendar(LOADED);
          if (typeof ScheduleOpts.onOpenJob === 'function') ScheduleOpts.onOpenJob(entry.job);
        });
      }
      dots.appendChild(chip);
    });
    if (jobs.length > 3) {
      var more = document.createElement('span');
      more.className = 'cal-more';
      more.textContent = '+' + (jobs.length - 3) + ' more';
      dots.appendChild(more);
    }
    cell.appendChild(dots);
    /* The second crew builds Saturdays only, one job per Saturday: every
       Saturday without a partner job is one open slot. */
    if (partnerCrew && d.getDay() === 6 && d.getMonth() === viewM && key >= isoDay(t) && !partnerDays[key]) {
      var slot = document.createElement('span');
      slot.className = 'cal-slot';
      slot.textContent = 'Open slot';
      slot.title = partnerCrew.label + ' has an open Saturday slot for a shed';
      cell.appendChild(slot);
    }

    if (jobs.length) {
      cell.addEventListener('click', function () {
        picked = (picked === key) ? null : key;
        renderCalendar(LOADED);
      });
    }
    grid.appendChild(cell);
  });
  host.appendChild(grid);

  if (picked && map[picked]) {
    var head2 = document.createElement('div');
    head2.className = 'picked-head';
    head2.textContent = dayHeading(localDay(picked));
    host.appendChild(head2);
    map[picked].forEach(function (entry) { host.appendChild(jobRow(entry.job)); });
  }

  var n = installs.length;
  document.getElementById('count').textContent =
    n ? n + (n === 1 ? ' job this month' : ' jobs this month') : 'Nothing booked this month';
}

/* ONE EVENT PER CUSTOMER (13 Oct 2026). The list opens on each customer's
   next upcoming stage (or their latest, if nothing is ahead in this range),
   so a shop hand sees one line per job site. "+N more" opens one customer's
   other stages; "Show all events" is the old full list. Calendar unchanged. */
var SHOW_ALL_EVENTS = false;
var EXPANDED_CUST = {};
function custKey(i) { return String(i.customer_id != null ? i.customer_id : 'sub' + i.submission_id); }
function onePerCustomer(installs) {
  var t = isoDay(todayLocal());
  var by = {};
  installs.forEach(function (i) { var k = custKey(i); (by[k] = by[k] || []).push(i); });
  var keep = [], more = {};
  Object.keys(by).forEach(function (k) {
    var rows = by[k].slice().sort(function (a, b) { return String(a.install_date).localeCompare(String(b.install_date)) || a.id - b.id; });
    var next = rows.filter(function (i) { return String(i.install_date).slice(0, 10) >= t; })[0] || rows[rows.length - 1];
    more[k] = rows.length - 1;
    if (EXPANDED_CUST[k]) keep = keep.concat(rows); else keep.push(next);
    next._lead = true;
  });
  return { rows: keep, more: more };
}
function renderList(installs, newestFirst) {
  var all = installs;
  var toggle = document.getElementById('ev-toggle');
  var picked1 = onePerCustomer(all);
  var hidden = all.length - picked1.rows.length;
  if (toggle) {
    if (ScheduleOpts.mode === 'partner') { toggle.hidden = true; }
    var extra = all.length - Object.keys(picked1.more).length;
    if (ScheduleOpts.mode !== 'partner') toggle.hidden = extra <= 0;
    toggle.textContent = SHOW_ALL_EVENTS ? 'Show one event per customer' : 'Show all events (' + all.length + ')';
    toggle.onclick = function () { SHOW_ALL_EVENTS = !SHOW_ALL_EVENTS; EXPANDED_CUST = {}; renderList(all, newestFirst); };
  }
  if (!SHOW_ALL_EVENTS) installs = picked1.rows;
  var MORE = SHOW_ALL_EVENTS ? {} : picked1.more;
  var list = document.getElementById('list');
  var count = document.getElementById('count');
  list.innerHTML = '';

  if (!installs.length) {
    count.textContent = '';
    list.innerHTML = '<p class="empty">Nothing booked in this range.<br>' +
      'Install dates are set on a customer\u2019s order, once it is marked won.</p>';
    return;
  }

  count.textContent = SHOW_ALL_EVENTS || !hidden ? all.length + (all.length === 1 ? ' job' : ' jobs')
    : Object.keys(picked1.more).length + ' customers \u00b7 ' + all.length + ' jobs in all';

  var t = todayLocal();
  var days = [];
  var map = {};
  installs.forEach(function (i) {
    var d = localDay(i.install_date);
    if (!d) return;
    var key = isoDay(d);
    if (!map[key]) { map[key] = { date: d, jobs: [] }; days.push(key); }
    map[key].jobs.push(i);
  });
  days.sort();
  if (newestFirst) days.reverse();

  days.forEach(function (key) {
    var group = map[key];
    var sec = document.createElement('div');
    sec.className = 'day';

    var h = document.createElement('div');
    h.className = 'day-head';
    var date = document.createElement('span');
    date.className = 'day-date';
    date.textContent = dayHeading(group.date);
    h.appendChild(date);

    var w = whenLabel(group.date, t);
    var when = document.createElement('span');
    when.className = 'day-when ' + w.cls;
    when.textContent = w.text;
    h.appendChild(when);
    sec.appendChild(h);

    group.jobs.forEach(function (i) {
      var row = jobRow(i);
      var k = custKey(i);
      if (i._lead && MORE[k] > 0) {
        var mb = document.createElement('button');
        mb.type = 'button';
        mb.className = 'ev-more';
        mb.textContent = EXPANDED_CUST[k] ? 'Show less' : '+' + MORE[k] + ' more for this customer';
        mb.addEventListener('click', function () { EXPANDED_CUST[k] = !EXPANDED_CUST[k]; renderList(all, newestFirst); });
        (row.querySelector('.job-body') || row).appendChild(mb);
      }
      sec.appendChild(row);
    });
    list.appendChild(sec);
  });
}

function stepMonth(n) {
  var d = new Date(viewY, viewM + n, 1);
  viewY = d.getFullYear();
  viewM = d.getMonth();
  picked = null;
  load();
}
document.getElementById('prev-month').addEventListener('click', function () { stepMonth(-1); });
document.getElementById('next-month').addEventListener('click', function () { stepMonth(1); });
document.getElementById('this-month').addEventListener('click', function () {
  var t = todayLocal();
  viewY = t.getFullYear();
  viewM = t.getMonth();
  picked = null;
  load();
});

function filteredInstalls(rows) {
  if (CREW_FILTER === 'all' || !CREW_FILTER) return rows.slice();
  return rows.filter(function (i) { return i.crew_key === CREW_FILTER; });
}
function schedEsc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function renderCrewFilters() {
  var el = document.getElementById('crew-filters');
  if (!el) return;
  if (!CREWS.length) { el.hidden = true; return; }
  el.hidden = false;
  var opts = [{ key: 'all', label: 'All crews', color: 'var(--silver)' }].concat(CREWS);
  el.innerHTML = opts.map(function (c) {
    var on = c.key === CREW_FILTER ? ' style="border-color:' + (c.color || 'var(--bright)') + ';color:var(--bright)"' : '';
    return '<button type="button" class="range-btn" data-crew="' + schedEsc(c.key) + '"' + on + '>' + schedEsc(c.label) + '</button>';
  }).join('');
  el.querySelectorAll('[data-crew]').forEach(function (b) {
    b.onclick = function () {
      CREW_FILTER = b.getAttribute('data-crew');
      renderCrewFilters();
      LOADED = filteredInstalls(LOADED_ALL);
      if (view === 'cal') { document.getElementById('list').innerHTML = ''; renderCalendar(LOADED); }
      else { document.getElementById('cal').innerHTML = ''; renderList(LOADED, current === 'past'); }
    };
  });
}

function load() {
  var cal = view === 'cal';
  var q = cal ? monthParams()
              : rangeParams(RANGES.filter(function (x) { return x.key === current; })[0]);
  if (!cal) document.getElementById('list').innerHTML = '<p class="empty">Loading…</p>';
  authFetch(ScheduleOpts.schedulePath + q).then(function (res) {
    if (!res.ok) {
      document.getElementById(cal ? 'cal' : 'list').innerHTML =
        '<p class="empty">Could not load the schedule.</p>';
      return;
    }
    LOADED_ALL = res.data.installs || [];
    CREWS = res.data.crews || CREWS;
    renderCrewFilters();
    LOADED = filteredInstalls(LOADED_ALL);
    if (cal) {
      document.getElementById('list').innerHTML = '';
      renderCalendar(LOADED);
    } else {
      document.getElementById('cal').innerHTML = '';
      renderList(LOADED, current === 'past');
    }
  }).catch(function () {
    document.getElementById(cal ? 'cal' : 'list').innerHTML =
      '<p class="empty">Could not reach the server.</p>';
  });
}

function start(opts) {
  ScheduleOpts = Object.assign({}, ScheduleOpts, opts || {});
  if (Object.prototype.hasOwnProperty.call(ScheduleOpts, "apiBase") && ScheduleOpts.apiBase != null) API_BASE = ScheduleOpts.apiBase;
  token = localStorage.getItem(ScheduleOpts.tokenKey);
  if (!token) {
    window.location.href = ScheduleOpts.loginHref;
    return;
  }
  bindLogout();
  renderViews();
  applyView();
  renderRanges();
  load();
}

window.SchedulePage = { start: start, authFetch: function () { return authFetch.apply(null, arguments); } };
