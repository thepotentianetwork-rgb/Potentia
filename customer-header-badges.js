/* Shared lead warmth + pipeline status for the customer/lead page header.
   Same fields, labels, and temperature/status classes as the CRM list
   (admin-customers.js). Does not read commercial or billing fields. */
(function (global) {
  var OPEN_STATUSES = ['new', 'contacted', 'quoted'];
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
      latest_submission_at: (latest && (latest.created_at || latest.submitted_at)) || c.latest_submission_at || null
    };
  }

  function statusLabel(status) {
    var key = status || 'new';
    return STATUS_LABELS[key] || (key.charAt(0).toUpperCase() + key.slice(1));
  }

  function renderCustHeaderBadges(host, lead) {
    if (!host) return;
    host.textContent = '';
    var c = lead || {};
    var status = c.latest_status || 'new';

    var st = document.createElement('span');
    st.className = 'cust-status-badge';
    var dot = document.createElement('span');
    dot.className = 'status-dot status-' + status;
    st.appendChild(dot);
    st.appendChild(document.createTextNode(statusLabel(status)));
    st.title = 'Pipeline status';
    host.appendChild(st);

    if (OPEN_STATUSES.indexOf(status) === -1) return;
    var quoted = c.latest_submission_at ? new Date(c.latest_submission_at).getTime() : NaN;
    var days = isNaN(quoted) ? 0 : daysSince(quoted);
    var t = resolveTemperature(c, days);
    var pill = document.createElement('span');
    pill.className = 'temp ' + t.cls + (t.pinned ? ' pinned' : '');
    pill.textContent = t.label;
    if (t.why) pill.title = t.why;
    host.appendChild(pill);
  }

  global.OPEN_STATUSES = global.OPEN_STATUSES || OPEN_STATUSES;
  global.temperatureFor = temperatureFor;
  global.resolveTemperature = resolveTemperature;
  global.leadFromDetail = leadFromDetail;
  global.statusLabel = statusLabel;
  global.renderCustHeaderBadges = renderCustHeaderBadges;
})(typeof window !== 'undefined' ? window : globalThis);
