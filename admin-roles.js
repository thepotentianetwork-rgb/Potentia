/* Role-portal helpers for the admin CRM pages: the "Build partner" control on
   a won order. Works for the owner and for a sales login (same token key).
   Default is ShedPro (Nando's crew). The partner only does on-site work. */
(function (g) {
  'use strict';
  var API = "https://potentia-assistant.thepotentianetwork.workers.dev";
  function hdr() { return { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + (localStorage.getItem('potentia_admin_token') || '') }; }
  var crewsP = null;
  function crews() {
    if (!crewsP) crewsP = fetch(API + '/portal/crews', { headers: hdr() }).then(function (r) { return r.json(); }).then(function (d) { return d.crews || []; }).catch(function () { return []; });
    return crewsP;
  }
  function assignControl(subId) {
    var wrap = document.createElement('label');
    wrap.className = 'assign-builder';
    wrap.style.cssText = "display:inline-flex;align-items:center;gap:6px;font-family:'DM Mono',monospace;font-size:10px;letter-spacing:0.12em;text-transform:uppercase;color:var(--silver)";
    wrap.appendChild(document.createTextNode('Build partner'));
    var sel = document.createElement('select');
    sel.style.cssText = "background:rgba(255,255,255,0.03);border:1px solid var(--dim);color:var(--bright);font-family:'DM Mono',monospace;font-size:11px;padding:6px 8px";
    wrap.appendChild(sel);
    var msg = document.createElement('span');
    msg.style.cssText = "font-size:10px;letter-spacing:0.08em;text-transform:none";
    wrap.appendChild(msg);
    Promise.all([crews(), fetch(API + '/portal/jobs/' + subId + '/crew', { headers: hdr() }).then(function (r) { return r.json(); }).catch(function () { return {}; })])
      .then(function (res) {
        var list = res[0] || [];
        var current = res[1] && res[1].crew ? res[1].crew.key : 'shedpro';
        list.forEach(function (c) {
          var o = document.createElement('option');
          o.value = String(c.id);
          o.textContent = c.label + (c.kind === 'shedpro' ? ' (default)' : '');
          o.setAttribute('data-key', c.key);
          sel.appendChild(o);
          if (c.key === current || (res[1] && res[1].crew && String(res[1].crew.id) === String(c.id))) sel.value = String(c.id);
        });
        if (!sel.options.length) {
          var o = document.createElement('option');
          o.textContent = 'ShedPro (default)';
          sel.appendChild(o);
        }
      });
    sel.addEventListener('change', function () {
      sel.disabled = true;
      msg.textContent = '';
      fetch(API + '/portal/jobs/' + subId + '/crew', { method: 'POST', headers: hdr(), body: JSON.stringify({ crew_id: sel.value ? Number(sel.value) : null }) })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, data: d }; }); })
        .then(function (r) {
          if (!r.ok) { msg.textContent = (r.data && r.data.error) || 'Could not assign'; return; }
          msg.textContent = '· saved';
        })
        .finally(function () { sel.disabled = false; });
    });
    return wrap;
  }
  g.AdminRoles = { assignControl: assignControl };
})(window);
