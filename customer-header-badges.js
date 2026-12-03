/* Shared lead warmth + pipeline status for the customer/lead page header.
   Same fields, labels, and temperature/status classes as the CRM list
   (admin-customers.js). Does not read commercial or billing fields.

   When renderCustHeaderBadges is given an opts bag (mode, customerId, fetchFn),
   both badges become dropdowns that POST to the existing list/detail
   endpoints: admin /admin/submissions/status and /admin/customers/:id/followup,
   or the share-checked partner /portal/partner/leads/:id/status and /followup.
   Changing status or warmth does not invent new side effects. */
(function (global) {
  var OPEN_STATUSES = ['new', 'contacted', 'quoted', 'scheduled'];
  var EDITABLE_STATUSES = ['new', 'contacted', 'quoted', 'scheduled', 'dormant', 'won', 'lost'];
  var WARMTH_PINS = ['hot', 'warm', 'cold', 'dormant'];
  var STATUS_LABELS = {
    new: 'New',
    contacted: 'Contacted',
    quoted: 'Quoted',
    scheduled: 'Scheduled',
    dormant: 'Dormant',
    won: 'Won',
    lost: 'Lost',
    superseded: 'Replaced'
  };

  function todayISO() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function daysSince(ms) {
    return Math.floor((Date.now() - ms) / 86400000);
  }

  function agoLabel(days) {
    if (days <= 0) return 'today';
    if (days === 1) return 'yesterday';
    if (days < 30) return days + ' days ago';
    var months = Math.floor(days / 30);
    return months === 1 ? '1 month ago' : months + ' months ago';
  }

  function temperatureFor(days) {
    if (days <= 3) return { cls: 'temp-hot', label: 'Hot' };
    if (days <= 10) return { cls: 'temp-warm', label: 'Warm' };
    if (days <= 30) return { cls: 'temp-cold', label: 'Cold' };
    return { cls: 'temp-dormant', label: 'Dormant' };
  }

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

  function latestSubmission(submissions) {
    var list = submissions || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].status !== 'superseded') return list[i];
    }
    return list[0] || null;
  }

  function leadFromDetail(customer, submissions) {
    var c = customer || {};
    var latest = latestSubmission(submissions);
    return {
      temp_override: c.temp_override || null,
      follow_up_at: c.follow_up_at || null,
      latest_status: (latest && latest.status) || c.latest_status || 'new',
      latest_submission_at: (latest && (latest.created_at || latest.submitted_at)) || c.latest_submission_at || null,
      latest_submission_id: (latest && latest.id) || c.latest_submission_id || null
    };
  }

  function statusLabel(status) {
    var key = status || 'new';
    return STATUS_LABELS[key] || (key.charAt(0).toUpperCase() + key.slice(1));
  }

  function statusPath(mode, customerId) {
    if (mode === 'partner') return '/portal/partner/leads/' + encodeURIComponent(customerId) + '/status';
    return '/admin/submissions/status';
  }

  function followupPath(mode, customerId) {
    if (mode === 'partner') return '/portal/partner/leads/' + encodeURIComponent(customerId) + '/followup';
    return '/admin/customers/' + encodeURIComponent(customerId) + '/followup';
  }

  function buildStatusBody(mode, lead, status, extra) {
    var body = mode === 'partner'
      ? { submission_id: lead && lead.latest_submission_id, status: status }
      : { id: lead && lead.latest_submission_id, status: status };
    if (extra) {
      if (extra.lost_reason != null) body.lost_reason = extra.lost_reason;
      if (extra.lost_note != null) body.lost_note = extra.lost_note;
      if (extra.lost_competitor != null) body.lost_competitor = extra.lost_competitor;
    }
    return body;
  }

  function formatFollowUpLabel(iso) {
    if (!iso) return '';
    var raw = String(iso).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) return '';
    var d = new Date(raw + 'T00:00:00');
    if (isNaN(d.getTime())) return '';
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var s = 'Follow up ' + months[d.getMonth()] + ' ' + d.getDate();
    if (d.getFullYear() !== new Date().getFullYear()) s += ', ' + d.getFullYear();
    return s;
  }

  function buildFollowupBody(lead, temperature, followUpAt) {
    return {
      temperature: temperature || null,
      follow_up_at: (arguments.length >= 3) ? (followUpAt || null) : ((lead && lead.follow_up_at) || null)
    };
  }

  function closeAllMenus(root) {
    var doc = (root && root.ownerDocument) || (typeof document !== 'undefined' ? document : null);
    if (!doc || !doc.querySelectorAll) return;
    var panels = doc.querySelectorAll('.cust-sched-panel');
    for (var p = 0; p < panels.length; p++) {
      panels[p].hidden = true;
      var pb = panels[p].parentNode && panels[p].parentNode.querySelector('.cust-sched-btn');
      if (pb) pb.setAttribute('aria-expanded', 'false');
    }
    var nodes = doc.querySelectorAll('.cust-dd-menu');
    for (var i = 0; i < nodes.length; i++) {
      nodes[i].hidden = true;
      var btn = nodes[i].parentNode && nodes[i].parentNode.querySelector('.cust-dd-btn');
      if (btn) btn.setAttribute('aria-expanded', 'false');
    }
  }

  function setMsg(host, text, kind) {
    if (!host) return;
    var msg = host.querySelector('.cust-header-badge-msg');
    if (!msg) return;
    msg.textContent = text || '';
    msg.className = 'cust-header-badge-msg' + (kind ? ' is-' + kind : '');
  }

  function addCaret(btn, doc) {
    var caret = doc.createElement('span');
    caret.className = 'cust-dd-caret';
    caret.setAttribute('aria-hidden', 'true');
    btn.appendChild(caret);
  }

  function optionButton(doc, value, label, selected) {
    var b = doc.createElement('button');
    b.type = 'button';
    b.className = 'cust-dd-opt' + (selected ? ' is-selected' : '');
    b.setAttribute('role', 'option');
    b.setAttribute('data-value', value);
    b.textContent = label;
    if (selected) b.setAttribute('aria-selected', 'true');
    return b;
  }

  function attachToggle(wrap, btn, menu) {
    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      if (btn.disabled) return;
      var open = !menu.hidden;
      closeAllMenus(wrap);
      if (!open) {
        menu.hidden = false;
        btn.setAttribute('aria-expanded', 'true');
      }
    });
  }

  function ensureDocClose(doc) {
    if (!doc || doc._custHeaderDdBound) return;
    doc._custHeaderDdBound = true;
    doc.addEventListener('click', function () { closeAllMenus(doc.documentElement); });
    doc.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' || ev.keyCode === 27) closeAllMenus(doc.documentElement);
    });
  }

  function postChange(opts, path, body) {
    var init = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    };
    return Promise.resolve(opts.fetchFn(path, init));
  }

  function afterSave(host, opts, lead, kind) {
    host._pending = null;
    renderCustHeaderBadges(host, lead, opts);
    setMsg(host, 'Saved.', 'ok');
    var hide = function () {
      var msg = host.querySelector('.cust-header-badge-msg');
      if (msg && msg.textContent === 'Saved.') setMsg(host, '', '');
    };
    if (typeof setTimeout === 'function') setTimeout(hide, 2500);
    if (typeof opts.onSaved === 'function') opts.onSaved(kind, lead);
  }

  function failSave(host, opts, res, fallback) {
    var status = res && res.status;
    if ((status === 403 || status === 404) && typeof opts.onForbidden === 'function') {
      opts.onForbidden(res);
      return;
    }
    var err = (res && res.data && res.data.error) || fallback || 'Could not save.';
    setMsg(host, err, 'err');
    if (typeof opts.onError === 'function') opts.onError(res);
  }

  function bindStatusMenu(host, wrap, lead, opts, doc) {
    var status = lead.latest_status || 'new';
    if (status === 'superseded') return;
    var menu = doc.createElement('div');
    menu.className = 'cust-dd-menu';
    menu.setAttribute('role', 'listbox');
    menu.hidden = true;
    EDITABLE_STATUSES.forEach(function (opt) {
      menu.appendChild(optionButton(doc, opt, statusLabel(opt), opt === status));
    });
    wrap.appendChild(menu);
    var btn = wrap.querySelector('.cust-dd-btn');
    attachToggle(wrap, btn, menu);
    menu.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      var t = ev.target;
      while (t && t !== menu && !(t.getAttribute && t.getAttribute('data-value') != null)) t = t.parentNode;
      if (!t || t === menu) return;
      var next = t.getAttribute('data-value');
      closeAllMenus(host);
      if (next === status) return;
      if (!lead.latest_submission_id) {
        setMsg(host, 'No submission to update', 'err');
        return;
      }
      var send = function (extra) {
        setMsg(host, 'Saving…', 'busy');
        btn.disabled = true;
        postChange(opts, statusPath(opts.mode, opts.customerId), buildStatusBody(opts.mode, lead, next, extra)).then(function (r) {
          btn.disabled = false;
          if (!r || !r.ok) { failSave(host, opts, r, 'Could not save.'); return; }
          lead.latest_status = next;
          afterSave(host, opts, lead, 'status');
        }).catch(function () {
          btn.disabled = false;
          setMsg(host, 'Could not reach the server.', 'err');
        });
      };
      if (next === 'lost' && typeof opts.askLostReason === 'function') {
        opts.askLostReason({ id: lead.latest_submission_id, status: status }, send);
      } else {
        send(null);
      }
    });
  }

  function bindWarmthMenu(host, wrap, lead, opts, doc, currentPin) {
    var menu = doc.createElement('div');
    menu.className = 'cust-dd-menu';
    menu.setAttribute('role', 'listbox');
    menu.hidden = true;
    menu.appendChild(optionButton(doc, '', 'Auto (from activity)', !currentPin));
    WARMTH_PINS.forEach(function (opt) {
      var label = opt.charAt(0).toUpperCase() + opt.slice(1);
      menu.appendChild(optionButton(doc, opt, label, currentPin === opt));
    });
    wrap.appendChild(menu);
    var btn = wrap.querySelector('.cust-dd-btn');
    attachToggle(wrap, btn, menu);
    menu.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      var t = ev.target;
      while (t && t !== menu && !(t.getAttribute && t.getAttribute('data-value') != null)) t = t.parentNode;
      if (!t || t === menu) return;
      var next = t.getAttribute('data-value') || '';
      closeAllMenus(host);
      var cur = lead.temp_override || '';
      if (next === cur) return;
      setMsg(host, 'Saving…', 'busy');
      btn.disabled = true;
      postChange(opts, followupPath(opts.mode, opts.customerId), buildFollowupBody(lead, next)).then(function (r) {
        btn.disabled = false;
        if (!r || !r.ok) { failSave(host, opts, r, 'Could not save.'); return; }
        lead.temp_override = next || null;
        afterSave(host, opts, lead, 'warmth');
      }).catch(function () {
        btn.disabled = false;
        setMsg(host, 'Could not reach the server.', 'err');
      });
    });
  }


  function bindFollowUpControl(host, lead, opts, doc) {
    var wrap = doc.createElement('div');
    wrap.className = 'cust-fu';
    wrap.setAttribute('data-kind', 'followup');
    var due = !!(lead.follow_up_at && lead.follow_up_at <= todayISO());
    if (lead.follow_up_at) wrap.className += ' has-date';
    if (due) wrap.className += ' is-due';

    var when = doc.createElement('button');
    when.type = 'button';
    when.className = 'cust-fu-when' + (lead.follow_up_at ? ' has-date' : '');
    when.textContent = formatFollowUpLabel(lead.follow_up_at) || 'Follow up on';
    when.title = lead.follow_up_at ? ('Follow-up date ' + String(lead.follow_up_at).slice(0, 10)) : 'Set a follow-up date';
    when.setAttribute('aria-label', 'Follow up on');

    var input = doc.createElement('input');
    input.type = 'date';
    input.className = 'cust-fu-input';
    input.setAttribute('aria-label', 'Follow up on');
    if (lead.follow_up_at) input.value = String(lead.follow_up_at).slice(0, 10);

    var clear = doc.createElement('button');
    clear.type = 'button';
    clear.className = 'cust-fu-clear';
    clear.textContent = 'Clear';
    clear.title = 'Remove follow-up date';
    if (!lead.follow_up_at) clear.hidden = true;

    function saveDate(next) {
      setMsg(host, 'Saving…', 'busy');
      when.disabled = true;
      clear.disabled = true;
      input.disabled = true;
      postChange(opts, followupPath(opts.mode, opts.customerId), buildFollowupBody(lead, lead.temp_override, next)).then(function (r) {
        when.disabled = false;
        clear.disabled = false;
        input.disabled = false;
        if (!r || !r.ok) { failSave(host, opts, r, 'Could not save.'); return; }
        lead.follow_up_at = next || null;
        afterSave(host, opts, lead, 'followup');
      }).catch(function () {
        when.disabled = false;
        clear.disabled = false;
        input.disabled = false;
        setMsg(host, 'Could not reach the server.', 'err');
      });
    }

    when.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      closeAllMenus(host);
      if (typeof input.showPicker === 'function') {
        try { input.showPicker(); } catch (e) { input.focus(); }
      } else {
        input.focus();
      }
    });
    input.addEventListener('click', function (ev) { ev.stopPropagation(); });
    input.addEventListener('change', function () {
      var next = (input.value || '').trim() || null;
      if (next === (lead.follow_up_at || null)) return;
      saveDate(next);
    });
    clear.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      if (!lead.follow_up_at) return;
      saveDate(null);
    });

    wrap.appendChild(when);
    wrap.appendChild(input);
    wrap.appendChild(clear);
    host.appendChild(wrap);
  }


  /* ---- Schedule control: consult or build, right beside status + warmth ----
     Booking either one makes the worker set status "scheduled" (open orders
     only — never won/lost) and temperature "hot". Admin pages only. */
  var DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  var MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmtDay(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    if (!m) return String(iso || '');
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    return DAY_NAMES[d.getDay()] + ', ' + MONTH_NAMES[d.getMonth()] + ' ' + d.getDate();
  }
  function fmtTime(t) {
    var m = /^(\d{1,2}):(\d{2})/.exec(String(t || ''));
    if (!m) return String(t || '');
    var h = Number(m[1]);
    return ((h % 12) || 12) + ':' + m[2] + ' ' + (h < 12 ? 'AM' : 'PM');
  }
  function schedNote(view) {
    if (!view) return '';
    if (view.status === 'lost') return 'This lead is closed (Lost): a booking is saved, but status and temperature are left alone.';
    if (view.status === 'won') return 'Order is Won: status stays Won, temperature is set to Hot.';
    return 'Sets status to Scheduled and temperature to Hot. Nothing is sent to the customer.';
  }
  function el(doc, tag, cls, text) {
    var n = doc.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function upcomingConsults(view) {
    var today = todayISO();
    return ((view && view.consults) || []).filter(function (c) { return c.status === 'scheduled' && c.scheduled_date >= today; })
      .sort(function (a, b) { return (a.scheduled_date + a.scheduled_time) < (b.scheduled_date + b.scheduled_time) ? -1 : 1; });
  }

  function bindScheduleControl(host, lead, opts, doc) {
    var wrap = el(doc, 'div', 'cust-dd cust-sched');
    wrap.setAttribute('data-kind', 'schedule');
    var btn = el(doc, 'button', 'cust-sched-btn cust-dd-btn', 'Schedule');
    btn.type = 'button';
    btn.setAttribute('aria-haspopup', 'dialog');
    btn.setAttribute('aria-expanded', 'false');
    btn.title = 'Book a consult or a build';
    addCaret(btn, doc);
    var sum = el(doc, 'span', 'cust-sched-sum');
    var panel = el(doc, 'div', 'cust-sched-panel');
    panel.hidden = true;
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Schedule');
    wrap.appendChild(btn);
    wrap.appendChild(sum);
    wrap.appendChild(panel);
    host.appendChild(wrap);

    var base = '/admin/customers/' + encodeURIComponent(opts.customerId);
    var view = null;
    var kind = 'consult';
    var plan = null;

    function get(path) { return Promise.resolve(opts.fetchFn(path, { method: 'GET' })); }

    function paintSummary() {
      sum.textContent = '';
      var up = upcomingConsults(view);
      if (up.length) {
        var c = up[0];
        sum.textContent = 'Consult ' + fmtDay(c.scheduled_date) + ' \u00b7 ' + fmtTime(c.scheduled_time) + (up.length > 1 ? ' +' + (up.length - 1) : '');
        sum.title = c.notes || 'Upcoming consult';
      }
      var inst = (view && view.installs) || [];
      var shed = inst.filter(function (i) { return i.item === 'shed'; })[0];
      if (shed && shed.install_date >= todayISO()) {
        var b = el(doc, 'span', 'cust-sched-build', 'Build ' + fmtDay(shed.install_date));
        sum.appendChild(b);
      }
    }

    function reload() {
      return get(base + '/scheduling').then(function (r) {
        view = (r && r.ok && r.data) ? r.data : view;
        paintSummary();
        if (!panel.hidden) paintPanel();
      }).catch(function () {});
    }

    function booked(res, label) {
      var d = res.data || {};
      var m = d.marked || {};
      if (m.status) lead.latest_status = m.status;
      if (m.temperature_set || m.temperature === 'hot') { if (!m.skipped || m.skipped.indexOf('closed') !== 0) lead.temp_override = 'hot'; }
      var parts = [label];
      if (m.status_changed) parts.push('status Scheduled');
      if (m.temperature_set) parts.push('temperature Hot');
      if (m.skipped) parts.push(m.skipped);
      if (d.warnings && d.warnings.length) parts.push('\u26a0 ' + d.warnings.map(function (w) { return w.message; }).join(' '));
      host._pending = { text: parts.join(' \u00b7 '), kind: (d.warnings && d.warnings.length) ? 'err' : 'ok', at: Date.now() };
      renderCustHeaderBadges(host, lead, opts);
      if (typeof opts.onSaved === 'function') opts.onSaved('schedule', lead);
    }

    function paintPanel() {
      panel.textContent = '';
      var seg = el(doc, 'div', 'cust-sched-seg');
      [['consult', 'Consult'], ['build', 'Build']].forEach(function (k) {
        var b = el(doc, 'button', 'cust-sched-type' + (kind === k[0] ? ' is-on' : ''), k[1]);
        b.type = 'button';
        b.setAttribute('data-type', k[0]);
        b.addEventListener('click', function (ev) { ev.stopPropagation(); kind = k[0]; plan = null; paintPanel(); });
        seg.appendChild(b);
      });
      panel.appendChild(seg);

      var err = el(doc, 'div', 'cust-sched-err');
      err.hidden = true;
      function fail(text) { err.textContent = text; err.hidden = false; }

      if (kind === 'consult') {
        var row = el(doc, 'div', 'cust-sched-row');
        var date = el(doc, 'input', 'cust-sched-in'); date.type = 'date'; date.min = todayISO(); date.setAttribute('aria-label', 'Consult date');
        var time = el(doc, 'input', 'cust-sched-in'); time.type = 'time'; time.value = '10:00'; time.step = 900; time.setAttribute('aria-label', 'Consult time');
        row.appendChild(date); row.appendChild(time);
        panel.appendChild(row);
        var notes = el(doc, 'input', 'cust-sched-in cust-sched-notes'); notes.type = 'text'; notes.placeholder = 'Notes (optional)'; notes.maxLength = 500;
        panel.appendChild(notes);
        panel.appendChild(el(doc, 'div', 'cust-sched-hint', 'Consult length ' + ((view && view.default_consult_minutes) || 30) + ' min.'));
        var go = el(doc, 'button', 'cust-sched-go', 'Book consult'); go.type = 'button';
        go.addEventListener('click', function (ev) {
          ev.stopPropagation();
          err.hidden = true;
          if (!date.value) { fail('Pick a date.'); return; }
          if (!time.value) { fail('Pick a time.'); return; }
          go.disabled = true;
          postChange(opts, base + '/consults', { date: date.value, time: time.value, notes: notes.value || null }).then(function (r) {
            go.disabled = false;
            if (!r || !r.ok) { fail((r && r.data && r.data.error) || 'Could not save.'); return; }
            booked(r, 'Consult booked ' + fmtDay(date.value) + ' ' + fmtTime(time.value));
          }).catch(function () { go.disabled = false; fail('Could not reach the server.'); });
        });
        panel.appendChild(go);
      } else {
        var can = !!(view && view.can_plan_build && view.submission_id);
        var crew = view && view.crew;
        var satOnly = !!(crew && crew.kind === 'partner');
        if (!can) {
          panel.appendChild(el(doc, 'div', 'cust-sched-hint', 'Builds are scheduled once the order is Won. Mark it Won first.'));
        } else {
          panel.appendChild(el(doc, 'div', 'cust-sched-hint', satOnly
            ? (crew.label + ' builds on Saturdays only, one job per Saturday. Pick any date; the next open Saturday is used.')
            : 'Pick the first on-site date (pour date, pad date or install date). Shop days are worked out for you.'));
          var bdate = el(doc, 'input', 'cust-sched-in'); bdate.type = 'date'; bdate.min = todayISO(); bdate.setAttribute('aria-label', 'Build date');
          panel.appendChild(bdate);
          var slots = el(doc, 'div', 'cust-sched-slots');
          panel.appendChild(slots);
          if (satOnly) {
            get('/admin/crew-slots?from=' + todayISO() + '&weeks=8').then(function (r) {
              var list = (r && r.ok && r.data && r.data.slots) || [];
              slots.textContent = '';
              slots.appendChild(el(doc, 'span', 'cust-sched-slots-k', 'Saturdays'));
              list.forEach(function (sl) {
                var chip = el(doc, 'button', 'cust-sched-slot' + (sl.open ? ' open' : ' taken'), fmtDay(sl.date).replace(/^Sat, /, ''));
                chip.type = 'button';
                chip.title = sl.open ? 'Open slot \u2014 click to use' : 'Taken';
                chip.disabled = !sl.open;
                chip.addEventListener('click', function (ev) { ev.stopPropagation(); bdate.value = sl.date; previewPlan(); });
                slots.appendChild(chip);
              });
            }).catch(function () {});
          }
          var out = el(doc, 'div', 'cust-sched-plan');
          panel.appendChild(out);
          var prev = el(doc, 'button', 'cust-sched-alt', 'Preview dates'); prev.type = 'button';
          var go2 = el(doc, 'button', 'cust-sched-go', 'Book build'); go2.type = 'button'; go2.disabled = true;
          var previewPlan = function () {
            err.hidden = true; out.textContent = ''; go2.disabled = true;
            if (!bdate.value) { fail('Pick a date.'); return; }
            postChange(opts, '/admin/submissions/' + view.submission_id + '/plan', { anchor_date: bdate.value }).then(function (r) {
              if (!r || !r.ok) { fail((r && r.data && r.data.error) || 'Could not plan.'); return; }
              plan = r.data;
              var ul = el(doc, 'ul', 'cust-sched-stages');
              plan.stages.forEach(function (st) {
                ul.appendChild(el(doc, 'li', null, (st.label || st.item) + ' \u00b7 ' + fmtDay(st.install_date) + (st.days > 1 ? ' (' + st.days + ' days)' : '')));
              });
              out.appendChild(ul);
              if (plan.saturday_only && plan.saturday_only.note) out.appendChild(el(doc, 'div', 'cust-sched-hint', plan.saturday_only.note));
              if (plan.replaces) out.appendChild(el(doc, 'div', 'cust-sched-warn', 'This replaces ' + plan.replaces + ' date(s) already booked for this order.'));
              (plan.warnings || []).forEach(function (w) { out.appendChild(el(doc, 'div', 'cust-sched-warn', '\u26a0 ' + w.message)); });
              go2.disabled = false;
            }).catch(function () { fail('Could not reach the server.'); });
          };
          prev.addEventListener('click', function (ev) { ev.stopPropagation(); previewPlan(); });
          bdate.addEventListener('change', function () { plan = null; out.textContent = ''; go2.disabled = true; });
          go2.addEventListener('click', function (ev) {
            ev.stopPropagation();
            if (!plan) return;
            go2.disabled = true;
            postChange(opts, '/admin/submissions/' + view.submission_id + '/plan', { anchor_date: bdate.value, confirm: true, replace: !!plan.replaces }).then(function (r) {
              if (!r || !r.ok) { go2.disabled = false; fail((r && r.data && r.data.error) || 'Could not save.'); return; }
              var first = (r.data.stages || [])[0];
              booked(r, 'Build booked' + (first ? ' from ' + fmtDay(first.install_date) : ''));
            }).catch(function () { go2.disabled = false; fail('Could not reach the server.'); });
          });
          var acts = el(doc, 'div', 'cust-sched-acts');
          acts.appendChild(prev); acts.appendChild(go2);
          panel.appendChild(acts);
        }
      }
      panel.appendChild(err);
      panel.appendChild(el(doc, 'div', 'cust-sched-hint cust-sched-rule', schedNote(view)));

      var up = upcomingConsults(view);
      if (up.length) {
        var list = el(doc, 'div', 'cust-sched-up');
        list.appendChild(el(doc, 'div', 'cust-sched-up-k', 'Booked consults'));
        up.forEach(function (c) {
          var li = el(doc, 'div', 'cust-sched-up-row');
          li.appendChild(el(doc, 'span', null, fmtDay(c.scheduled_date) + ' \u00b7 ' + fmtTime(c.scheduled_time) + ' (' + c.duration_minutes + ' min)' + (c.notes ? ' \u2014 ' + c.notes : '')));
          var x = el(doc, 'button', 'cust-sched-cancel', 'Cancel'); x.type = 'button';
          x.title = 'Cancel this consult. Status and temperature are not changed.';
          x.addEventListener('click', function (ev) {
            ev.stopPropagation();
            x.disabled = true;
            postChange(opts, '/admin/consults/' + c.id + '/cancel', {}).then(function (r) {
              if (!r || !r.ok) { x.disabled = false; fail('Could not cancel.'); return; }
              c.status = 'cancelled';
              paintSummary(); paintPanel();
            }).catch(function () { x.disabled = false; fail('Could not reach the server.'); });
          });
          li.appendChild(x);
          list.appendChild(li);
        });
        panel.appendChild(list);
      }
    }

    btn.addEventListener('click', function (ev) {
      ev.preventDefault();
      ev.stopPropagation();
      var open = !panel.hidden;
      closeAllMenus(host);
      panel.hidden = open;
      btn.setAttribute('aria-expanded', open ? 'false' : 'true');
      if (!open) { plan = null; if (view) paintPanel(); else reload().then(function () { if (!panel.hidden) paintPanel(); }); }
    });
    panel.addEventListener('click', function (ev) { ev.stopPropagation(); });
    reload();
  }

  function renderCustHeaderBadges(host, lead, opts) {
    if (!host) return;
    host.textContent = '';
    var c = lead || {};
    var status = c.latest_status || 'new';
    var editable = !!(opts && opts.fetchFn && opts.customerId && opts.mode);
    var doc = host.ownerDocument || (typeof document !== 'undefined' ? document : null);
    if (editable && doc) ensureDocClose(doc);

    function statusBadge(el) {
      el.className = 'cust-status-badge' + (editable && status !== 'superseded' ? ' cust-dd-btn' : '');
      var dot = (doc || global.document).createElement('span');
      dot.className = 'status-dot status-' + status;
      el.appendChild(dot);
      el.appendChild((doc || global.document).createTextNode(statusLabel(status)));
      el.title = editable && status !== 'superseded' ? 'Change pipeline status' : 'Pipeline status';
      if (editable && status !== 'superseded') {
        el.type = 'button';
        el.setAttribute('aria-haspopup', 'listbox');
        el.setAttribute('aria-expanded', 'false');
        addCaret(el, doc);
      }
    }

    if (editable && doc && status !== 'superseded') {
      var stWrap = doc.createElement('div');
      stWrap.className = 'cust-dd';
      stWrap.setAttribute('data-kind', 'status');
      var stBtn = doc.createElement('button');
      statusBadge(stBtn);
      stWrap.appendChild(stBtn);
      host.appendChild(stWrap);
      bindStatusMenu(host, stWrap, c, opts, doc);
    } else {
      var st = (doc || global.document).createElement('span');
      statusBadge(st);
      host.appendChild(st);
    }

    if (OPEN_STATUSES.indexOf(status) !== -1) {
      var quoted = c.latest_submission_at ? new Date(c.latest_submission_at).getTime() : NaN;
      var days = isNaN(quoted) ? 0 : daysSince(quoted);
      var t = resolveTemperature(c, days);
      if (editable && doc) {
        var wWrap = doc.createElement('div');
        wWrap.className = 'cust-dd';
        wWrap.setAttribute('data-kind', 'warmth');
        var pill = doc.createElement('button');
        pill.type = 'button';
        pill.className = 'temp ' + t.cls + (t.pinned ? ' pinned' : '') + ' cust-dd-btn';
        pill.textContent = t.label;
        pill.title = (t.why ? t.why + ' ' : '') + 'Click to pin or return to auto.';
        pill.setAttribute('aria-haspopup', 'listbox');
        pill.setAttribute('aria-expanded', 'false');
        addCaret(pill, doc);
        wWrap.appendChild(pill);
        host.appendChild(wWrap);
        bindWarmthMenu(host, wWrap, c, opts, doc, c.temp_override || '');
      } else {
        var staticPill = (doc || global.document).createElement('span');
        staticPill.className = 'temp ' + t.cls + (t.pinned ? ' pinned' : '');
        staticPill.textContent = t.label;
        if (t.why) staticPill.title = t.why;
        host.appendChild(staticPill);
      }
    }

    if (editable && doc) {
      bindFollowUpControl(host, c, opts, doc);
      if (opts.schedule && opts.mode === 'admin') bindScheduleControl(host, c, opts, doc);
      var msg = doc.createElement('span');
      msg.className = 'cust-header-badge-msg';
      msg.setAttribute('aria-live', 'polite');
      host.appendChild(msg);
      if (host._pending && Date.now() - host._pending.at < 12000) setMsg(host, host._pending.text, host._pending.kind);
    } else if (c.follow_up_at && doc) {
      var staticFu = doc.createElement('span');
      staticFu.className = 'cust-fu-when has-date';
      staticFu.textContent = formatFollowUpLabel(c.follow_up_at);
      host.appendChild(staticFu);
    }
  }

  global.OPEN_STATUSES = global.OPEN_STATUSES || OPEN_STATUSES;
  global.EDITABLE_STATUSES = EDITABLE_STATUSES;
  global.WARMTH_PINS = WARMTH_PINS;
  global.temperatureFor = temperatureFor;
  global.resolveTemperature = resolveTemperature;
  global.leadFromDetail = leadFromDetail;
  global.statusLabel = statusLabel;
  global.statusPath = statusPath;
  global.followupPath = followupPath;
  global.buildStatusBody = buildStatusBody;
  global.buildFollowupBody = buildFollowupBody;
  global.formatFollowUpLabel = formatFollowUpLabel;
  global.renderCustHeaderBadges = renderCustHeaderBadges;
})(typeof window !== 'undefined' ? window : globalThis);
