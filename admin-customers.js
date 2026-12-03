/* Shared customers list renderer — admin.html and the partner Leads tab.
   Call CustomersList.start({ mode, apiBase, tokenKey, listPath, listKey, viewBase }). */

var CustomersOpts = {
  mode: "admin",
  apiBase: (typeof API_BASE === "string") ? API_BASE : "https://potentia-assistant.thepotentianetwork.workers.dev",
  tokenKey: "potentia_admin_token",
  loginHref: "admin-login.html",
  listPath: "/admin/customers",
  listKey: "customers",
  viewBase: "admin-customer.html"
};

function customersAuthFetch(path, options) {
  options = options || {};
  var token = localStorage.getItem(CustomersOpts.tokenKey);
  options.headers = Object.assign({}, options.headers, { "Authorization": "Bearer " + token });
  return fetch(CustomersOpts.apiBase + path, options).then(function (res) {
    if (res.status === 401) {
      localStorage.removeItem(CustomersOpts.tokenKey);
      window.location.href = CustomersOpts.loginHref;
      throw new Error("Session expired");
    }
    return res.json().then(function (data) { return { ok: res.ok, data: data }; });
  });
}

function loadCustomers() {
  customersAuthFetch(CustomersOpts.listPath).then(function (r) {
    if (r.ok) {
      ALL_CUSTOMERS = r.data[CustomersOpts.listKey] || r.data.customers || r.data.leads || [];
      applySearch();
    }
  }).catch(function () {
    var body = document.getElementById("customers-body");
    if (body) body.innerHTML = '<tr><td class="empty" colspan="8">Could not load leads.</td></tr>';
  });
}

function startCustomers(opts) {
  CustomersOpts = Object.assign({}, CustomersOpts, opts || {});
  if (Object.prototype.hasOwnProperty.call(CustomersOpts, "apiBase") && CustomersOpts.apiBase != null) {
    API_BASE = CustomersOpts.apiBase;
  }
  var box = document.getElementById("cust-search");
  if (box && box.getAttribute("data-bound") !== "1") {
    box.setAttribute("data-bound", "1");
    box.addEventListener("input", applySearch);
  }
  loadCustomers();
}

function quoteAgeMs(c) {
  if (!c.latest_submission_at) return null;
  var t = new Date(c.latest_submission_at).getTime();
  return isNaN(t) ? null : t;
}

// The most recent time anyone reached out, from either the call log or a note.
// Reported as contact, never folded into the temperature.
function lastContactMs(c) {
  var times = [c.latest_note_at, c.latest_call_at]
    .filter(Boolean)
    .map(function (t) { return new Date(t).getTime(); })
    .filter(function (n) { return !isNaN(n); });
  return times.length ? Math.max.apply(null, times) : null;
}

function daysSince(ms) {
  return Math.floor((Date.now() - ms) / 86400000);
}

// Thresholds are a quote-follow-up cadence, not arbitrary: a shed quote is
// live for about a week, worth one more push out to a month, and effectively
// dead after that.
function temperatureFor(days) {
  if (days <= 3) return { cls: 'temp-hot', label: 'Hot' };
  if (days <= 10) return { cls: 'temp-warm', label: 'Warm' };
  if (days <= 30) return { cls: 'temp-cold', label: 'Cold' };
  return { cls: 'temp-dormant', label: 'Dormant' };
}

function agoLabel(days) {
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 30) return days + ' days ago';
  var months = Math.floor(days / 30);
  return months === 1 ? '1 month ago' : months + ' months ago';
}

// Only open pipeline states get a temperature. A won or lost deal doesn't
// need chasing, and a superseded design isn't the live one.
var OPEN_STATUSES = ['new', 'contacted', 'quoted', 'scheduled'];

function todayISO() {
  var d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}

// Precedence, strongest first:
//   1. a revisit date that has arrived — the whole reason for setting one
//   2. a temperature pinned by hand — the customer told you their timeline,
//      which beats anything inferred from how long ago you spoke
//   3. computed from last activity
function resolveTemperature(c, days) {
  if (c.follow_up_at && c.follow_up_at <= todayISO()) {
    return { cls: 'temp-due', label: 'Follow up due', pinned: true,
             why: 'Revisit date was ' + c.follow_up_at };
  }
  if (c.temp_override) {
    return { cls: 'temp-' + c.temp_override, pinned: true,
             label: c.temp_override.charAt(0).toUpperCase() + c.temp_override.slice(1),
             why: 'Set by hand — not from activity' };
  }
  var t = temperatureFor(days);
  t.why = 'Quoted ' + agoLabel(days) + '. Based on how long they have sat on the quote, not on your follow-up.';
  return t;
}

function renderActivityCell(td, c) {
  var quoted = quoteAgeMs(c);
  if (!quoted) { td.textContent = '—'; return; }

  var date = document.createElement('span');
  date.className = 'act-date';
  date.textContent = new Date(quoted).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  td.appendChild(date);

  var days = daysSince(quoted);
  var ago = document.createElement('span');
  ago.className = 'act-ago';
  ago.textContent = 'quoted ' + agoLabel(days);
  td.appendChild(ago);

  // Your side of it, stated plainly rather than dressed up as the customer's
  // interest. Only shown when there IS contact: an absence of logged calls
  // usually means nobody wrote one down, not that nobody rang — so flagging
  // every such row in orange was accusing the record-keeping, not surfacing a
  // neglected lead.
  var contact = lastContactMs(c);
  if (contact) {
    var reach = document.createElement('span');
    reach.className = 'act-ago';
    reach.textContent = 'contacted ' + agoLabel(daysSince(contact));
    td.appendChild(reach);
  }

  if (OPEN_STATUSES.indexOf(c.latest_status || 'new') === -1) return;
  var t = resolveTemperature(c, days);
  var pill = document.createElement('span');
  pill.className = 'temp ' + t.cls + (t.pinned ? ' pinned' : '');
  pill.textContent = t.label;
  pill.title = t.why;
  td.appendChild(pill);

  // A revisit still in the future is worth showing — it's the answer to "why
  // is this one cold?" without opening the customer.
  if (c.follow_up_at && c.follow_up_at > todayISO()) {
    var rv = document.createElement('span');
    rv.className = 'revisit';
    rv.textContent = 'revisit ' + new Date(c.follow_up_at + 'T00:00:00')
      .toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    td.appendChild(rv);
  }
}

/* Priority sections (Nando, Nov 2026). The list is split into sections in
   this order, each with a header row:
     1. Fresh leads   - status new only (never contacted). Contacted does
                        NOT count as fresh (Nando). No logged call/note first.
     2. Contacted     - status contacted, not yet quoted.
     3. Quoted        - status quoted, newest quote first.
     4. Dormant       - status dormant (auto after 14 days only when a call was
                        logged with no answer; never-touched leads stay new).
     5. Won, then Lost at the very bottom.
   Superseded/unknown fall in with Fresh. Server order (newest first) is kept
   as the tie-breaker. Status is the customer's latest order, as in the
   Status column. */
var CUST_GROUPS = [
  { key: 'fresh', label: 'Fresh leads \u00b7 never contacted', sub: 'Newest first' },
  { key: 'scheduled', label: 'Scheduled', sub: 'Consult or build booked' },
  { key: 'contacted', label: 'Contacted', sub: 'Reached out, not yet quoted' },
  { key: 'quoted', label: 'Quoted', sub: 'Newest quote first' },
  { key: 'dormant', label: 'Dormant', sub: 'Called, no response for 2+ weeks' },
  { key: 'won', label: 'Won' },
  { key: 'lost', label: 'Lost' }
];
function custGroup(c) {
  var st = c.latest_status || 'new';
  if (st === 'scheduled' || st === 'contacted' || st === 'quoted' || st === 'dormant' || st === 'won' || st === 'lost') return st;
  return 'fresh';
}
function isLostCustomer(c) { return c.latest_status === 'lost'; }
function groupCustomers(list) {
  var by = {};
  CUST_GROUPS.forEach(function (g) { by[g.key] = []; });
  list.forEach(function (c, i) { c._ord = i; by[custGroup(c)].push(c); });
  by.fresh.sort(function (a, b) {
    var ua = lastContactMs(a) ? 1 : 0, ub = lastContactMs(b) ? 1 : 0;
    return ua - ub || a._ord - b._ord;
  });
  return CUST_GROUPS.map(function (g) { return { g: g, rows: by[g.key] }; })
    .filter(function (x) { return x.rows.length; });
}
function digits(v) { return String(v || '').replace(/\D/g, ''); }
function customerMatches(c, q) {
  q = q.trim().toLowerCase();
  if (!q) return true;
  var ids = (c.orders || []).map(function (o) { return String(o.id); });
  if (c.latest_submission_id != null) ids.push(String(c.latest_submission_id));
  var hay = [c.name, c.email, c.phone, c.address, c.city, c.state, c.zip].join(' ').toLowerCase();
  return q.split(/\s+/).every(function (w) {
    var num = w.replace(/^#/, '');
    if (/^\d+$/.test(num) && ids.indexOf(num) > -1) return true;
    if (hay.indexOf(w) > -1) return true;
    var d = digits(w);
    return d.length >= 3 && digits(c.phone).indexOf(d) > -1;
  });
}
var ALL_CUSTOMERS = [];
function applySearch() {
  var box = document.getElementById('cust-search');
  var q = box ? box.value : '';
  var shown = ALL_CUSTOMERS.filter(function (c) { return customerMatches(c, q); });
  var cnt = document.getElementById('search-count');
  if (cnt) cnt.textContent = q.trim() ? shown.length + ' of ' + ALL_CUSTOMERS.length + (CustomersOpts.mode === 'partner' ? ' leads' : ' customers') : '';
  renderCustomers(shown, !!q.trim());
}
(function () {
  var box = document.getElementById('cust-search');
  if (box) box.addEventListener('input', applySearch);
})();

/* Shop order: the quote for the build the shop is making, the same
   quote.html?id= link as "Generate Quote" on the customer page, picked the
   same way (chosen, else won, else newest). Several won builds open a picker. */
var SHOP_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><path d="M8 13h8M8 17h5"/></svg>';
function shopOrders(c) {
  var orders = c.orders || [];
  var chosen = orders.filter(function (o) { return o.chosen_at; });
  if (chosen.length) return chosen;
  var won = orders.filter(function (o) { return o.status === 'won'; });
  if (won.length) return won;
  if (orders.length) return [orders[0]];
  return c.latest_submission_id ? [{ id: c.latest_submission_id, status: c.latest_status }] : [];
}
function closeShopPicks() {
  document.querySelectorAll('.shop-pick').forEach(function (p) { p.remove(); });
}
document.addEventListener('click', function (e) { if (!e.target.closest('.shop-btn')) closeShopPicks(); });
function shopButton(c) {
  var picks = shopOrders(c);
  if (!picks.length) return null;
  var b = document.createElement(picks.length === 1 ? 'a' : 'span');
  b.className = 'shop-btn';
  b.title = picks.length === 1 ? 'Open the shop order (quote #' + picks[0].id + ')' : 'Open a shop order (' + picks.length + ' builds)';
  b.setAttribute('aria-label', b.title);
  b.innerHTML = SHOP_ICON + '<span>Shop order</span>';
  if (picks.length === 1) {
    b.href = 'quote.html?id=' + picks[0].id;
    b.target = '_blank';
  } else {
    b.setAttribute('role', 'button');
    b.tabIndex = 0;
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); b.click(); } });
    b.addEventListener('click', function (e) {
      if (e.target.closest('.shop-pick')) return;
      e.preventDefault();
      var open = b.querySelector('.shop-pick');
      closeShopPicks();
      if (open) return;
      var m = document.createElement('div');
      m.className = 'shop-pick';
      picks.forEach(function (o) {
        var a = document.createElement('a');
        a.href = 'quote.html?id=' + o.id;
        a.target = '_blank';
        a.textContent = 'Quote #' + o.id + (o.chosen_at ? ' \u2605 chosen' : o.status === 'won' ? ' \u00b7 won' : '');
        a.addEventListener('click', function (ev) { ev.stopPropagation(); setTimeout(closeShopPicks, 0); });
        m.appendChild(a);
      });
      b.appendChild(m);
    });
  }
  return b;
}

/* Sticky jump chips so Won/Lost are one tap away on mobile (Nando). */
var JUMP_LABELS = { fresh: 'Fresh', scheduled: 'Scheduled', contacted: 'Contacted', quoted: 'Quoted', dormant: 'Dormant', won: 'Won', lost: 'Lost' };
function renderJump(groups) {
  var nav = document.getElementById('grp-jump');
  if (!nav) return;
  var n = {};
  groups.forEach(function (x) { n[x.g.key] = x.rows.length; });
  nav.innerHTML = '';
  CUST_GROUPS.forEach(function (g) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'j-' + g.key;
    b.innerHTML = JUMP_LABELS[g.key] + '<b>' + (n[g.key] || 0) + '</b>';
    if (!n[g.key]) b.disabled = true;
    b.addEventListener('click', function () {
      var el = document.getElementById('grp-' + g.key);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
    nav.appendChild(b);
  });
}

function renderCustomers(list, searching) {
  var body = document.getElementById('customers-body');
  body.innerHTML = '';
  if (!list.length) {
    renderJump([]);
    body.innerHTML = '<tr><td class="empty" colspan="8">' + (searching ? 'No customers match that search.' : 'No customers yet.') + '</td></tr>';
    return;
  }
  var groups = groupCustomers(list);
  renderJump(groups);
  groups.forEach(function (grp) {
  var hr = document.createElement('tr');
  hr.className = 'grp-row grp-' + grp.g.key;
  hr.id = 'grp-' + grp.g.key;
  var htd = document.createElement('td');
  htd.colSpan = 8;
  htd.innerHTML = grp.g.label + '<span class="grp-n">' + grp.rows.length + '</span>' + (grp.g.sub ? '<span class="grp-sub">' + grp.g.sub + '</span>' : '');
  hr.appendChild(htd);
  body.appendChild(hr);
  grp.rows.forEach(function (c) {
    var tr = document.createElement('tr');
    var isNew = c.latest_status === 'new';
    if (isNew) tr.className = 'lead-new';

    var tdDate = document.createElement('td');
    tdDate.setAttribute('data-label', 'Last Activity');
    renderActivityCell(tdDate, c);

    var tdName = document.createElement('td');
    tdName.setAttribute('data-label', 'Name');
    var nameWrap = document.createElement('div');
    nameWrap.className = 'name-cell';
    var nameText = document.createElement('span');
    nameText.textContent = c.name || '—';
    nameWrap.appendChild(nameText);
    if (isNew) {
      var badge = document.createElement('span');
      badge.className = 'new-badge';
      badge.textContent = 'New Lead';
      nameWrap.appendChild(badge);
    }
    if (c.latest_is_consult) {
      var cb = document.createElement('span');
      cb.className = 'consult-badge';
      cb.textContent = 'Wants a call';
      nameWrap.appendChild(cb);
    }
    if (CustomersOpts.mode !== 'partner') {
      var shop = shopButton(c);
      if (shop) nameWrap.appendChild(shop);
    }
    tdName.appendChild(nameWrap);

    var tdEmail = document.createElement('td');
    tdEmail.setAttribute('data-label', 'Email');
    tdEmail.textContent = c.email || '—';

    var tdPhone = document.createElement('td');
    tdPhone.setAttribute('data-label', 'Phone');
    tdPhone.textContent = c.phone || '—';

    var tdQuote = document.createElement('td');
    tdQuote.setAttribute('data-label', CustomersOpts.mode === 'partner' ? 'Design' : 'Latest Quote');
    if (CustomersOpts.mode === 'partner') {
      var sum = c.latest_summary || '';
      tdQuote.textContent = sum || (c.latest_is_consult ? 'Requested a call back' : '—');
    } else if (c.latest_quoted_price != null) {
      // Math.round, because the pricing engine returns full floating-point
      // dollars: an $8,944.147 in this column is a rendering bug, not a price.
      tdQuote.textContent = '$' + Math.round(c.latest_quoted_price).toLocaleString();
    } else if (c.latest_consult_estimate != null) {
      // Dimmed and suffixed — this is where their unfinished design stood when
      // they asked to talk, not a price anyone has been given.
      tdQuote.textContent = '$' + Math.round(c.latest_consult_estimate).toLocaleString() + ' so far';
      tdQuote.style.color = 'var(--dim)';
    } else {
      tdQuote.textContent = '—';
    }
    if (c.submission_count > 1) {
      var countTag = document.createElement('span');
      countTag.style.display = 'block';
      countTag.style.fontFamily = "'DM Mono',monospace";
      countTag.style.fontSize = '10px';
      countTag.style.color = 'var(--dim)';
      countTag.textContent = c.submission_count + ' designs';
      tdQuote.appendChild(countTag);
    }

    var tdStatus = document.createElement('td');
    tdStatus.setAttribute('data-label', 'Status');
    var statusWrap = document.createElement('div');
    statusWrap.className = 'status-wrap';
    tdStatus.appendChild(statusWrap);
    if (c.latest_status === 'superseded') {
      var supTag = document.createElement('span');
      supTag.style.fontFamily = "'DM Mono',monospace";
      supTag.style.fontSize = '11px';
      supTag.style.color = 'var(--dim)';
      supTag.textContent = 'Replaced';
      statusWrap.appendChild(supTag);
    } else {
      var prevStatus = c.latest_status || 'new';
      var dot = document.createElement('span');
      dot.className = 'status-dot status-' + prevStatus;
      var select = document.createElement('select');
      ['new', 'contacted', 'quoted', 'scheduled', 'dormant', 'won', 'lost'].forEach(function (opt) {
        var o = document.createElement('option');
        o.value = opt;
        o.textContent = opt;
        if (opt === prevStatus) o.selected = true;
        select.appendChild(o);
      });
      select.addEventListener('change', function () {
        var revert = function () {
          select.value = prevStatus;
          dot.className = 'status-dot status-' + prevStatus;
        };
        dot.className = 'status-dot status-' + select.value;
        if (!c.latest_submission_id) { revert(); return; }
        var send = function (extra) {
          var partner = CustomersOpts.mode === 'partner';
          var path = partner
            ? ('/portal/partner/leads/' + c.id + '/status')
            : '/admin/submissions/status';
          var b = partner
            ? { submission_id: c.latest_submission_id, status: select.value }
            : { id: c.latest_submission_id, status: select.value };
          if (extra) { b.lost_reason = extra.lost_reason; b.lost_note = extra.lost_note; b.lost_competitor = extra.lost_competitor; }
          customersAuthFetch(path, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(b)
          }).then(function (r) {
            if (!r.ok) { revert(); return; }
            c.latest_status = select.value;
            prevStatus = select.value;
          }).catch(function () { revert(); });
        };
        if (select.value === 'lost' && window.askLostReason) {
          window.askLostReason(null, function (extra) { send(extra); });
        } else {
          send(null);
        }
      });
      statusWrap.appendChild(dot);
      statusWrap.appendChild(select);
    }

    var tdNote = document.createElement('td');
    tdNote.className = 'note-cell';
    tdNote.setAttribute('data-label', 'Latest Note');
    if (c.latest_note) {
      var noteText = document.createElement('span');
      noteText.textContent = c.latest_note.length > 80 ? c.latest_note.slice(0, 80) + '…' : c.latest_note;
      tdNote.appendChild(noteText);
      var noteTime = document.createElement('span');
      noteTime.className = 'note-time';
      noteTime.textContent = new Date(c.latest_note_at).toLocaleDateString();
      tdNote.appendChild(noteTime);
    } else {
      tdNote.textContent = '—';
    }

    var tdView = document.createElement('td');
    tdView.className = 'view-cell';
    var viewLink = document.createElement('a');
    viewLink.className = 'view-link';
    viewLink.href = (typeof CustomersOpts.viewHref === 'function')
      ? CustomersOpts.viewHref(c)
      : ((CustomersOpts.viewBase || 'admin-customer.html') + '?id=' + c.id);
    viewLink.textContent = 'View →';
    tdView.appendChild(viewLink);
    if (CustomersOpts.mode === 'partner') {
      tr.style.cursor = 'pointer';
      tr.addEventListener('click', function (ev) {
        if (ev.target.closest('a, select, button, input, label, textarea')) return;
        window.location.href = viewLink.href;
      });
    }

    tr.appendChild(tdDate);
    tr.appendChild(tdName);
    tr.appendChild(tdEmail);
    tr.appendChild(tdPhone);
    tr.appendChild(tdQuote);
    tr.appendChild(tdStatus);
    tr.appendChild(tdNote);
    tr.appendChild(tdView);
    body.appendChild(tr);
  });
  });
}

window.CustomersList = { start: startCustomers, load: loadCustomers, authFetch: customersAuthFetch };
