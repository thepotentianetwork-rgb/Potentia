/* Shared lead warmth + pipeline status for the customer/lead page header.
   Same fields, labels, and temperature/status classes as the CRM list
   (admin-customers.js). Does not read commercial or billing fields.

   When renderCustHeaderBadges is given an opts bag (mode, customerId, fetchFn),
   both badges become dropdowns that POST to the existing list/detail
   endpoints: admin /admin/submissions/status and /admin/customers/:id/followup,
   or the share-checked partner /portal/partner/leads/:id/status and /followup.
   Changing status or warmth does not invent new side effects. */
(function (global) {
  var OPEN_STATUSES = ['new', 'contacted', 'quoted'];
  var EDITABLE_STATUSES = ['new', 'contacted', 'quoted', 'dormant', 'won', 'lost'];
  var WARMTH_PINS = ['hot', 'warm', 'cold', 'dormant'];
  var STATUS_LABELS = {
    new: 'New',
    contacted: 'Contacted',
    quoted: 'Quoted',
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

  function buildFollowupBody(lead, temperature) {
    return {
      temperature: temperature || null,
      follow_up_at: (lead && lead.follow_up_at) || null
    };
  }

  function closeAllMenus(root) {
    var doc = (root && root.ownerDocument) || (typeof document !== 'undefined' ? document : null);
    if (!doc || !doc.querySelectorAll) return;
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
      var msg = doc.createElement('span');
      msg.className = 'cust-header-badge-msg';
      msg.setAttribute('aria-live', 'polite');
      host.appendChild(msg);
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
  global.renderCustHeaderBadges = renderCustHeaderBadges;
})(typeof window !== 'undefined' ? window : globalThis);
