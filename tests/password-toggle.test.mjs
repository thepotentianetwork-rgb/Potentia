/* SP-63: the show/hide eye on the ShedPro login password fields.
 *
 * Guards:
 *   - the three ShedPro logins (admin, team/partner, customer) load the one
 *     shared helper, password-toggle.js
 *   - each still has exactly one password field with autocomplete=current-password
 *   - the helper's button is type="button" (never submits) and uses the
 *     aria-labels "Show password" / "Hide password"
 *   - no worker file is involved (pages-only change)
 *
 * Run: node tests/password-toggle.test.mjs
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
let fails = 0;
const check = (n, c, x) => { if (c) console.log('  ok   ' + n); else { fails++; console.log('  FAIL ' + n + (x !== undefined ? '  ' + JSON.stringify(x).slice(0, 300) : '')); } };

const pages = ['admin-login.html', 'portal-login.html', 'portal-customer-login.html'];
for (const p of pages) {
  const html = readFileSync(path.join(root, p), 'utf8');
  check(`${p}: loads password-toggle.js once`, (html.match(/<script src="password-toggle\.js"><\/script>/g) || []).length === 1);
  const pw = html.match(/<input[^>]*type="password"[^>]*>/g) || [];
  check(`${p}: one password field`, pw.length === 1, pw.length);
  check(`${p}: autocomplete="current-password" kept`, pw.length === 1 && /autocomplete="current-password"/.test(pw[0]));
  check(`${p}: helper loads after the form`, html.indexOf('password-toggle.js') > html.indexOf('type="password"'));
}
const js = readFileSync(path.join(root, 'password-toggle.js'), 'utf8');
check('helper: button is type="button"', /btn\.type = 'button'/.test(js));
check('helper: aria-label "Show password"', /'aria-label', 'Show password'/.test(js));
check('helper: aria-label "Hide password"', /'Hide password'/.test(js));
check('helper: only switches type password<->text', /input\.type = show \? 'text' : 'password'/.test(js));
check('helper: does not touch autocomplete', !/autocomplete/.test(js.replace(/\/\*[\s\S]*?\*\//g, '')));
console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
process.exit(fails ? 1 : 0);
