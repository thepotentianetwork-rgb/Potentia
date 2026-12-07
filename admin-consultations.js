/* SP-61 — CONSULTATION SCHEDULE (admin).
 *
 * A separate schedule for consultation bookings, kept apart from the work
 * (build) schedule in admin-schedule.js. It reads GET /admin/consultations,
 * which lists the `consultations` table: consults booked from the Schedule
 * control on the customer record, each with a date and a time.
 *
 * Read-only page: nothing here books, moves or cancels a consult.
 * Times are the stored local (Mountain Time) clock times, shown as entered.
 */
(function (global) {
  'use strict';

  var API_BASE = "https://potentia-assistant.thepotentianetwork.workers.dev";
  var opts = { apiBase: API_BASE, tokenKey: 'potentia_admin_token', loginHref: 'admin-login.html', logoutPath: '/admin/logout',
    /* Partner portal passes its own endpoint and lead page. */
    consultsPath: '/admin/consultations', customerBase: 'admin-customer.html', viewKey: 'shedpro_consults_view', partner: false };
  var token = null;

  function authFetch(path) {
    return fetch(opts.apiBase + path, { headers: { 'Authorization': 'Bearer ' + token } }).then(function (res) {
      if (res.status === 401 || (opts.partner && res.status === 403)) {
        try { localStorage.removeItem(opts.tokenKey); } catch (e) {}
        window.location.href = opts.loginHref;
        throw new Error('Session expired');
      }
      return res.json().then(function (data) { return { ok: res.ok, status: res.status, data: data }; });
    });
  }

  function bindLogout() {
    var btn = document.getElementById('logout-btn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      try { var t = localStorage.getItem(opts.tokenKey); if (t) fetch(opts.apiBase + opts.logoutPath, { method: 'POST', keepalive: true, headers: { 'Authorization': 'Bearer ' + t } }).catch(function () {}); } catch (e) {}
      try { localStorage.removeItem(opts.tokenKey); } catch (e) {}
      window.location.href = opts.loginHref;
    });
  }

  /* Stored dates are calendar days with no zone: build them in local time so
     the page never heads a day early (same rule as the work schedule). */
  function localDay(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || ''));
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : null;
  }
  function todayLocal() { var n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function isoDay(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function daysBetween(a, b) { return Math.round((b - a) / 86400000); }
  /* End of the slot as HH:MM (start + length; 30 min when no length stored). */
  function endHHMM(t, mins) {
    var m = /^(\d{1,2}):(\d{2})/.exec(String(t || ''));
    if (!m) return '23:59';
    var total = Math.min(Number(m[1]) * 60 + Number(m[2]) + (Number(mins) || 30), 24 * 60 - 1);
    return pad(Math.floor(total / 60)) + ':' + pad(total % 60);
  }
  function nowHHMM() { var n = new Date(); return pad(n.getHours()) + ':' + pad(n.getMinutes()); }

  function fmtTime(t) {
    var m = /^(\d{1,2}):(\d{2})/.exec(String(t || ''));
    if (!m) return '';
    var h = Number(m[1]);
    var ap = h >= 12 ? 'PM' : 'AM';
    h = h % 12; if (h === 0) h = 12;
    return h + ':' + m[2] + ' ' + ap;
  }
  function endTime(t, mins) {
    var m = /^(\d{1,2}):(\d{2})/.exec(String(t || ''));
    if (!m || !mins) return '';
    var total = Number(m[1]) * 60 + Number(m[2]) + Number(mins);
    return fmtTime(pad(Math.floor(total / 60) % 24) + ':' + pad(total % 60));
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* Upcoming = booked and still ahead. Past = booked but the time has gone by.
     Cancelled is shown as cancelled wherever it falls. */
  function stateOf(c) {
    if (String(c.status) === 'cancelled') return 'cancelled';
    var t = todayLocal(), d = localDay(c.scheduled_date);
    if (!d) return 'upcoming';
    var diff = daysBetween(t, d);
    if (diff < 0) return 'past';
    if (diff === 0 && c.scheduled_time && endHHMM(c.scheduled_time, c.duration_minutes) <= nowHHMM()) return 'past';
    return 'upcoming';
  }
  var STATE_LABEL = { upcoming: 'Upcoming', past: 'Past', cancelled: 'Cancelled' };

  var today = todayLocal();
  var viewY = today.getFullYear(), viewM = today.getMonth();
  var picked = null;
  var ALL = [];

  var VIEWS = [{ key: 'list', label: 'List' }, { key: 'cal', label: 'Month' }];
  var VIEW_KEY = opts.viewKey || 'shedpro_consults_view';
  var view = 'list';

  var FILTERS = [
    { key: 'upcoming', label: 'Upcoming' },
    { key: 'past', label: 'Past' },
    { key: 'all', label: 'All' }
  ];
  var filter = 'upcoming';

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
        renderViews(); render();
      });
      wrap.appendChild(b);
    });
  }
  function renderFilters() {
    var wrap = document.getElementById('ranges');
    wrap.innerHTML = '';
    if (view === 'cal') { wrap.hidden = true; return; }
    wrap.hidden = false;
    FILTERS.forEach(function (f) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'range-btn' + (f.key === filter ? ' on' : '');
      b.textContent = f.label;
      b.addEventListener('click', function () { filter = f.key; renderFilters(); render(); });
      wrap.appendChild(b);
    });
  }

  function filtered() {
    if (filter === 'all') return ALL.slice();
    return ALL.filter(function (c) {
      var s = stateOf(c);
      if (filter === 'upcoming') return s === 'upcoming';
      return s === 'past' || s === 'cancelled';
    });
  }

  function whenLabel(day) {
    var n = daysBetween(todayLocal(), day);
    if (n === 0) return { text: 'Today', cls: 'when-today' };
    if (n === 1) return { text: 'Tomorrow', cls: 'when-soon' };
    if (n < 0) return { text: (-n) + (n === -1 ? ' day ago' : ' days ago'), cls: 'when-past' };
    if (n <= 7) return { text: 'In ' + n + ' days', cls: 'when-soon' };
    return { text: 'In ' + n + ' days', cls: 'when-later' };
  }
  function dayHeading(day) {
    return day.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
  }

  function consultRow(c) {
    var st = stateOf(c);
    var row = document.createElement('div');
    row.className = 'job consult-row is-' + st;

    var time = document.createElement('div');
    time.className = 'consult-time';
    var t1 = document.createElement('span');
    t1.className = 'consult-time-start';
    t1.textContent = fmtTime(c.scheduled_time) || 'No time';
    time.appendChild(t1);
    if (c.duration_minutes) {
      var t2 = document.createElement('span');
      t2.className = 'consult-time-dur';
      t2.textContent = c.duration_minutes + ' min';
      time.appendChild(t2);
    }
    row.appendChild(time);

    var body = document.createElement('div');
    body.className = 'job-body';

    var top = document.createElement('div');
    top.className = 'consult-top';
    var name = document.createElement('a');
    name.className = 'job-name';
    name.href = opts.customerBase + '?id=' + encodeURIComponent(c.customer_id);
    name.textContent = c.customer_name || 'Unnamed customer';
    top.appendChild(name);
    var badge = document.createElement('span');
    badge.className = 'consult-status st-' + st;
    badge.textContent = STATE_LABEL[st];
    top.appendChild(badge);
    body.appendChild(top);

    if (c.address) {
      var addr = document.createElement('div');
      addr.className = 'job-line';
      addr.textContent = c.address;
      body.appendChild(addr);
    }

    var meta = document.createElement('div');
    meta.className = 'consult-meta';
    var bits = [];
    if (c.rep || !opts.partner) bits.push('<span><b>Rep:</b> ' + esc(c.rep || 'Not assigned') + '</span>');
    if (c.booked_by && !opts.partner) bits.push('<span><b>Booked by:</b> ' + esc(c.booked_by) + '</span>');
    meta.innerHTML = bits.join('');
    if (meta.childNodes.length) body.appendChild(meta);

    if (c.notes) {
      var note = document.createElement('div');
      note.className = 'job-note';
      note.textContent = c.notes;
      body.appendChild(note);
    }
    row.appendChild(body);
    return row;
  }

  function renderList() {
    var list = document.getElementById('list');
    list.innerHTML = '';
    var rows = filtered();
    if (filter === 'past') rows = rows.slice().reverse();
    var up = ALL.filter(function (c) { return stateOf(c) === 'upcoming'; }).length;
    var count = document.getElementById('count');
    count.textContent = rows.length + (rows.length === 1 ? ' consultation' : ' consultations') +
      ' · ' + up + ' upcoming';
    if (!rows.length) {
      list.innerHTML = '<p class="empty">' + (filter === 'upcoming'
        ? 'No upcoming consultations booked.'
        : filter === 'past' ? 'No past consultations.' : 'No consultations booked yet.') +
        (opts.partner ? '' : '<br>Consults are booked from the Schedule control on a customer record.') + '</p>';
      return;
    }
    var by = {}, order = [];
    rows.forEach(function (c) {
      var k = String(c.scheduled_date).slice(0, 10);
      if (!by[k]) { by[k] = []; order.push(k); }
      by[k].push(c);
    });
    order.forEach(function (k) {
      var sec = document.createElement('section');
      sec.className = 'day';
      var h = document.createElement('div');
      h.className = 'day-head';
      var date = document.createElement('span');
      date.className = 'day-date';
      var d = localDay(k);
      date.textContent = d ? dayHeading(d) : k;
      h.appendChild(date);
      if (d) {
        var w = whenLabel(d);
        var when = document.createElement('span');
        when.className = 'day-when ' + w.cls;
        when.textContent = w.text;
        h.appendChild(when);
      }
      sec.appendChild(h);
      by[k].forEach(function (c) { sec.appendChild(consultRow(c)); });
      list.appendChild(sec);
    });
  }

  function gridStart(y, m) { var first = new Date(y, m, 1); return addDays(first, -first.getDay()); }
  function gridDays(y, m) { var s = gridStart(y, m), out = []; for (var i = 0; i < 42; i++) out.push(addDays(s, i)); return out; }

  function renderCalendar() {
    var host = document.getElementById('cal');
    var list = document.getElementById('list');
    host.innerHTML = '';
    list.innerHTML = '';
    document.getElementById('monthbar').hidden = false;
    document.getElementById('month-name').textContent =
      new Date(viewY, viewM, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

    var map = {};
    ALL.forEach(function (c) {
      var k = String(c.scheduled_date).slice(0, 10);
      (map[k] = map[k] || []).push(c);
    });
    var inMonth = ALL.filter(function (c) {
      var d = localDay(c.scheduled_date);
      return d && d.getFullYear() === viewY && d.getMonth() === viewM;
    }).length;
    document.getElementById('count').textContent = inMonth + (inMonth === 1 ? ' consultation' : ' consultations') + ' this month';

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
    var tIso = isoDay(todayLocal());
    gridDays(viewY, viewM).forEach(function (d) {
      var k = isoDay(d);
      var jobs = map[k] || [];
      var cell = document.createElement('div');
      cell.className = 'cal-day' + (jobs.length ? ' has has-consult' : '') +
        (d.getMonth() !== viewM ? ' out' : '') + (k === tIso ? ' today' : '') + (picked === k ? ' picked' : '');
      var num = document.createElement('div');
      num.className = 'cal-num';
      num.textContent = d.getDate();
      cell.appendChild(num);
      jobs.slice(0, 3).forEach(function (c) {
        var chip = document.createElement('div');
        chip.className = 'cal-chip chip-consult' + (stateOf(c) !== 'upcoming' ? ' chip-done' : '');
        var ct = document.createElement('span'); ct.className = 'cc-time'; ct.textContent = fmtTime(c.scheduled_time);
        var full = c.customer_name || '';
        var cn = document.createElement('span'); cn.className = 'cc-name'; cn.textContent = full;
        var cf = document.createElement('span'); cf.className = 'cc-first'; cf.textContent = full.split(/\s+/)[0] || '';
        chip.appendChild(ct); chip.appendChild(document.createTextNode(' ')); chip.appendChild(cn); chip.appendChild(cf);
        cell.appendChild(chip);
      });
      if (jobs.length > 3) {
        var more = document.createElement('div');
        more.className = 'cal-more';
        more.textContent = '+' + (jobs.length - 3) + ' more';
        cell.appendChild(more);
      }
      if (jobs.length) {
        cell.addEventListener('click', function () { picked = (picked === k ? null : k); renderCalendar(); });
      }
      grid.appendChild(cell);
    });
    host.appendChild(grid);

    if (picked && map[picked]) {
      var h2 = document.createElement('div');
      h2.className = 'picked-head';
      h2.textContent = dayHeading(localDay(picked));
      list.appendChild(h2);
      map[picked].forEach(function (c) { list.appendChild(consultRow(c)); });
    }
  }

  function stepMonth(n) {
    var d = new Date(viewY, viewM + n, 1);
    viewY = d.getFullYear(); viewM = d.getMonth();
    picked = null;
    renderCalendar();
  }

  function render() {
    var cal = view === 'cal';
    document.getElementById('monthbar').hidden = !cal;
    document.getElementById('cal').hidden = !cal;
    renderFilters();
    if (cal) renderCalendar(); else renderList();
  }

  function load() {
    return authFetch(opts.consultsPath).then(function (res) {
      var list = document.getElementById('list');
      if (!res.ok) {
        list.innerHTML = '<p class="empty">Could not load consultations' +
          (res.status === 404 ? ' (the consultation schedule needs the updated worker).' : '.') + '</p>';
        return;
      }
      ALL = (res.data && res.data.consults) || [];
      ALL.sort(function (a, b) {
        return String(a.scheduled_date).localeCompare(String(b.scheduled_date)) ||
          String(a.scheduled_time).localeCompare(String(b.scheduled_time)) || a.id - b.id;
      });
      render();
    }).catch(function (e) {
      if (String(e && e.message) === 'Session expired') return;
      document.getElementById('list').innerHTML = '<p class="empty">Could not load consultations.</p>';
    });
  }

  function start(o) {
    Object.assign(opts, o || {});
    VIEW_KEY = opts.viewKey || VIEW_KEY;
    try { view = localStorage.getItem(VIEW_KEY) || 'list'; } catch (e) { view = 'list'; }
    if (view !== 'cal' && view !== 'list') view = 'list';
    try { token = localStorage.getItem(opts.tokenKey); } catch (e) {}
    if (!token) { window.location.href = opts.loginHref; return; }
    bindLogout();
    document.getElementById('prev-month').addEventListener('click', function () { stepMonth(-1); });
    document.getElementById('next-month').addEventListener('click', function () { stepMonth(1); });
    document.getElementById('this-month').addEventListener('click', function () {
      var t = todayLocal(); viewY = t.getFullYear(); viewM = t.getMonth(); picked = null; renderCalendar();
    });
    renderViews();
    load();
  }

  global.ConsultationsPage = { start: start, _stateOf: stateOf, _fmtTime: fmtTime, authFetch: authFetch };
})(window);
