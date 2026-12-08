/* SP-63: show/hide (eye) toggle for password fields on the login pages.
 *
 * Include once per page, before </body>:  <script src="password-toggle.js"></script>
 * Every <input type="password"> on the page gets a button inside the right
 * edge of the field. The button:
 *   - is type="button", so it never submits the login form
 *   - carries aria-label "Show password" / "Hide password" and aria-pressed
 *   - never takes focus: mouse presses are cancelled before focus moves,
 *     and keyboard activation puts focus back in the field, caret kept
 *   - only flips the input's type between password and text, so the id, name
 *     and autocomplete attributes (and password-manager behaviour) are untouched
 */
(function () {
  'use strict';
  if (window.__pwToggleLoaded) return;
  window.__pwToggleLoaded = true;

  var CSS =
    '.pw-toggle-wrap{position:relative;display:block}' +
    '.pw-toggle-wrap>input.pw-toggle-input{padding-right:48px}' +
    '.pw-toggle-btn{position:absolute;top:1px;right:1px;bottom:1px;width:44px;display:flex;align-items:center;justify-content:center;' +
      'margin:0;padding:0;border:0;background:transparent;color:var(--silver,#8a909e);cursor:pointer;-webkit-tap-highlight-color:transparent;touch-action:manipulation}' +
    '.pw-toggle-btn:hover{color:var(--bright,#e8ecf4)}' +
    '.pw-toggle-btn:focus-visible{outline:1px solid var(--sp-blue,var(--chrome,#c8cdd6));outline-offset:-5px}' +
    '.pw-toggle-btn[aria-pressed="true"]{color:var(--sp-blue,var(--bright,#e8ecf4))}' +
    '.pw-toggle-btn svg{width:20px;height:20px;display:block;pointer-events:none}' +
    /* Edge/IE draw their own reveal eye; hide it so there is only one. */
    '.pw-toggle-wrap>input::-ms-reveal,.pw-toggle-wrap>input::-ms-clear{display:none}';

  function svg(inner) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + inner + '</svg>';
  }
  var EYE = svg('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>');
  var EYE_OFF = svg('<path d="M3 3l18 18"/><path d="M10.6 10.6a3 3 0 0 0 4.2 4.2"/><path d="M9.9 5.1A10.9 10.9 0 0 1 12 5c6.4 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.1"/><path d="M6.1 6.1A17.9 17.9 0 0 0 2 12s3.6 7 10 7a10.9 10.9 0 0 0 4.2-.8"/>');

  function injectCss() {
    if (document.getElementById('pw-toggle-style')) return;
    var s = document.createElement('style');
    s.id = 'pw-toggle-style';
    s.textContent = CSS;
    (document.head || document.documentElement).appendChild(s);
  }

  function caret(input) {
    try { return [input.selectionStart, input.selectionEnd]; } catch (e) { return [null, null]; }
  }
  function restore(input, c) {
    try { input.focus({ preventScroll: true }); } catch (e) { input.focus(); }
    try { if (c[0] != null) input.setSelectionRange(c[0], c[1]); } catch (e) {}
  }

  function enhance(input) {
    if (input.dataset.pwToggle === '1') return;
    if (input.parentNode.classList && input.parentNode.classList.contains('pw-toggle-wrap')) return;
    input.dataset.pwToggle = '1';

    var wrap = document.createElement('div');
    wrap.className = 'pw-toggle-wrap';
    input.parentNode.insertBefore(wrap, input);
    wrap.appendChild(input);
    input.classList.add('pw-toggle-input');

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'pw-toggle-btn';
    btn.setAttribute('aria-label', 'Show password');
    btn.setAttribute('aria-pressed', 'false');
    if (input.id) btn.setAttribute('aria-controls', input.id);
    btn.innerHTML = EYE;
    wrap.appendChild(btn);

    /* Mouse/touch: stop the press from moving focus off the field. */
    btn.addEventListener('mousedown', function (e) { e.preventDefault(); });

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      var c = caret(input);
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
      btn.setAttribute('aria-pressed', show ? 'true' : 'false');
      btn.innerHTML = show ? EYE_OFF : EYE;
      /* Always hand focus back to the field (with the caret where it was), so
         mouse, touch and keyboard users can keep typing right away. */
      restore(input, c);
    });
  }

  function init() {
    injectCss();
    var list = document.querySelectorAll('input[type="password"]');
    for (var i = 0; i < list.length; i++) enhance(list[i]);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
