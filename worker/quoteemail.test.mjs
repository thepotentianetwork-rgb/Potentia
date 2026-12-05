/* THE EMAIL THAT SENDS A QUOTE.
 *
 * Sending one was: print it, go back to the CRM, copy the address, open Mail,
 * type it out, attach the PDF. This writes everything but the attaching —
 * which a browser genuinely cannot do, because mailto has no attachment field.
 * That limit is why the button prints FIRST: the body says the quote is
 * attached, so the file has to exist before the draft opens.
 *
 * Run: node --test worker/quoteemail.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PAGE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'quote.html');
const HTML = fs.readFileSync(PAGE, 'utf8');

function page(fetchStub) {
  const src = /<script>([\s\S]*?)<\/script>/.exec(HTML)[1];
  const btn = { textContent: '', title: '', disabled: false, style: {} };
  const ctx = {
    console, Math, JSON, Date, String, Number, Boolean, Array, Object, RegExp,
    isFinite, encodeURIComponent, URLSearchParams,
    localStorage: { getItem: () => 'tok' },
    document: { getElementById: (id) => (id === 'email-btn' ? btn : null), querySelector: () => null },
    fetch: fetchStub || (() => new Promise(() => {})),
    __btn: btn, __printed: 0
  };
  /* ORDER, not just occurrence. Both things happening says nothing about
     which happened first, and first is the whole point — swapping them left
     every assertion green. So each records itself in one list. */
  const seq = [];
  let href = '';
  ctx.location = { search: '?id=7',
    get href() { return href; },
    set href(v) { href = v; seq.push('mail'); } };
  ctx.__seq = seq;
  ctx.window = ctx;
  ctx.alert = () => {};
  ctx.print = () => { ctx.__printed += 1; seq.push('print'); };
  vm.createContext(ctx);
  /* The real page loads the shared quote math first (quotelines.browser.js —
     shedStyleName and friends), so this does too. */
  vm.runInContext(fs.readFileSync(path.join(path.dirname(PAGE), 'quotelines.browser.js'), 'utf8'), ctx);
  try { vm.runInContext(src, ctx); } catch (e) { /* the page's own boot work needs a DOM */ }
  return ctx;
}

const CUST = { name: 'Katie Nelson', email: 'katie@example.com' };
const CFG = { w: 12, l: 20, style: 'barn' };

test('the draft is addressed, titled and written', () => {
  const d = page().quoteEmailDraft(CUST, CFG, 18441.37);
  assert.equal(d.to, 'katie@example.com');
  assert.equal(d.subject, 'Your ShedPro quote — 12x20 ft barn');
  assert.match(d.body, /^Hi Katie,/);
  assert.match(d.body, /12x20 ft barn/);
  assert.match(d.body, /Total: \$18,441 \(including tax\)/);
  assert.match(d.body, /attached/);
  assert.match(d.body, /ShedPro$/);
});

test('the email carries no contact or call line; the number is written down once', () => {
  const d = page().quoteEmailDraft(CUST, CFG, 1000);
  /* Nando, 4 Dec 2026: no "Any questions, just reply / give us a call" line. */
  assert.doesNotMatch(d.body, /435-277-0764/);
  assert.doesNotMatch(d.body, /any questions/i);
  assert.doesNotMatch(d.body, /just reply/i);
  assert.doesNotMatch(d.body, /give us a call/i);
  /* The quote DOCUMENT still shows the number, from one constant. */
  assert.equal((HTML.match(/435-277-0764/g) || []).length, 1,
    'the number is written down more than once again');
  assert.equal((HTML.match(/shedprollc\.utah@gmail\.com/g) || []).length, 1,
    'the address is written down more than once again');
  assert.match(HTML, /var SHEDPRO_PHONE = '435-277-0764'/);
});

test('no email on file means no draft, not an empty one', () => {
  const p = page();
  assert.equal(p.quoteEmailDraft({ name: 'Katie' }, CFG, 100), null);
  assert.equal(p.quoteEmailDraft({ name: 'Katie', email: '   ' }, CFG, 100), null);
  assert.equal(p.quoteEmailDraft(null, CFG, 100), null);
  // And the button says so rather than vanishing.
  p.syncEmailBtn({ name: 'Katie' }, CFG, 100);
  assert.match(p.__btn.textContent, /No email on file/);
  assert.equal(p.__btn.disabled, true);
  assert.match(p.__btn.title, /customer page/);
});

const CLOSER_LIST = [
  { id: 'kayden', name: 'Kayden Carlos', first: 'Kayden', signatory: 'Kayden, ShedPro' },
  { id: 'cameron', name: 'Cameron Cornejo', first: 'Cameron', signatory: 'Cameron, ShedPro' },
  { id: 'jonathon', name: 'Jonathon Flaks', first: 'Jonathon', signatory: 'Jonathon, ShedPro' },
  { id: 'fernando', name: 'Fernando (owner)', first: 'Fernando', signatory: 'Fernando, ShedPro' }
];
/* A stub worker: answers the closer endpoints, records saves, leaves every
   other request hanging like the page's own boot fetch would. */
function closerStub(seqSink, extra = {}) {
  const saves = [];
  const fn = (url, opts) => {
    if (!/\/closer$/.test(url)) return new Promise(() => {});
    if (opts && opts.method === 'POST') {
      saves.push(JSON.parse(opts.body));
      if (seqSink) seqSink.push('save');
      return Promise.resolve({ ok: !extra.failSave, status: extra.failSave ? 500 : 200, json: async () => ({ ok: true }) });
    }
    return Promise.resolve({ ok: true, status: 200, json: async () => ({ closers: CLOSER_LIST, selected: extra.selected || null, default: extra.default || null }) });
  };
  fn.saves = saves;
  return fn;
}
const tick = () => new Promise((r) => setTimeout(r, 0));

test('with an address, the button waits for a closer, then offers to send', async () => {
  const p = page(closerStub());
  p.syncEmailBtn(CUST, CFG, 18441);
  await tick();
  assert.equal(p.__btn.textContent, 'Email quote');
  assert.equal(p.__btn.disabled, true, 'sending must be blocked until someone is picked');
  assert.match(p.__btn.title, /Pick who worked with this customer/);
  p.pickCloser('cameron');
  assert.equal(p.__btn.disabled, false);
  assert.match(p.__btn.title, /katie@example\.com/);
  assert.match(p.__btn.title, /Cameron, ShedPro/);
  assert.match(p.__btn.title, /attach the PDF/);
});

test('the email is signed "<First>, ShedPro" for whoever was picked', async () => {
  const p = page(closerStub());
  p.syncEmailBtn(CUST, CFG, 18441);
  await tick();
  for (const [id, sig] of [['kayden', 'Kayden, ShedPro'], ['cameron', 'Cameron, ShedPro'], ['jonathon', 'Jonathon, ShedPro'], ['fernando', 'Fernando, ShedPro']]) {
    p.pickCloser(id);
    assert.equal(p.EMAIL_DRAFT.signatory, sig);
    assert.ok(p.EMAIL_DRAFT.body.endsWith('\n\n' + sig), p.EMAIL_DRAFT.body);
    assert.ok(!/Cristian/.test(p.EMAIL_DRAFT.body));
  }
});

test('the picker pre-selects what the worker says to (customer or team default)', async () => {
  const p = page(closerStub(null, { default: 'jonathon' }));
  p.syncEmailBtn(CUST, CFG, 18441);
  await tick();
  assert.equal(p.CLOSER_ID, 'jonathon');
  assert.equal(p.__btn.disabled, false);
  const saved = page(closerStub(null, { selected: 'cameron', default: 'jonathon' }));
  saved.syncEmailBtn(CUST, CFG, 18441);
  await tick();
  assert.equal(saved.CLOSER_ID, 'cameron', 'what is saved on this quote wins over the default');
});

test('with no closer picked, the button does nothing', async () => {
  const p = page(closerStub());
  p.syncEmailBtn(CUST, CFG, 18441);
  await tick();
  p.emailQuote();
  await tick();
  assert.equal(p.__printed, 0);
  assert.equal(p.location.href, '');
});

test('a missing total or build does not produce a half-written sentence', () => {
  const p = page();
  const noTotal = p.quoteEmailDraft(CUST, CFG, null);
  assert.ok(!/Total:/.test(noTotal.body), noTotal.body);
  assert.match(noTotal.body, /here is your quote for the 12x20 ft barn\./);

  const noBuild = p.quoteEmailDraft(CUST, {}, 500);
  assert.equal(noBuild.subject, 'Your ShedPro quote');
  assert.match(noBuild.body, /here is your quote\./);
  assert.ok(!/for the \./.test(noBuild.body), noBuild.body);

  // A name that is not a name does not become "Hi 12345,".
  assert.match(p.quoteEmailDraft({ name: '12345', email: 'x@y.z' }, CFG, 1).body, /^Hi,/);
  assert.match(p.quoteEmailDraft({ email: 'x@y.z' }, CFG, 1).body, /^Hi,/);
});

test('the mailto carries all three parts, encoded', () => {
  const p = page();
  const href = p.mailtoHref(p.quoteEmailDraft(CUST, CFG, 18441));
  assert.match(href, /^mailto:katie%40example\.com\?subject=/);
  assert.match(href, /&body=/);
  // The em dash and the newlines survive encoding rather than truncating it.
  assert.ok(href.indexOf('%0A') > 0, 'the body lost its line breaks');
  assert.ok(!/\s/.test(href), 'the href has raw whitespace in it and will truncate');
  assert.equal(p.mailtoHref(null), '');
});

test('it saves the closer, then prints BEFORE it opens the draft', async () => {
  /* The body says the quote is attached, so the PDF has to exist first.
     Opening the mail client first puts the print dialog behind a window the
     operating system has just switched away from. The closer is saved before
     either, so a send never goes out with nobody recorded. */
  const seq = [];
  const stub = closerStub(seq);
  const p = page(stub);
  p.syncEmailBtn(CUST, CFG, 18441);
  await tick();
  p.pickCloser('jonathon');
  p.emailQuote();
  await tick();
  assert.equal(p.__printed, 1, 'the PDF was never saved');
  assert.match(p.location.href, /^mailto:katie%40example\.com/);
  assert.match(decodeURIComponent(p.location.href), /Jonathon, ShedPro$/);
  assert.deepEqual(stub.saves, [{ closer: 'jonathon' }]);
  assert.deepEqual(p.__seq, ['print', 'mail'],
    'the draft opened before the PDF was saved \u2014 the body says it is attached');
  assert.deepEqual(seq, ['save']);
});

test('if the closer cannot be saved, the email is not opened', async () => {
  const p = page(closerStub(null, { failSave: true }));
  p.syncEmailBtn(CUST, CFG, 18441);
  await tick();
  p.pickCloser('kayden');
  p.emailQuote();
  await tick();
  assert.equal(p.__printed, 0);
  assert.equal(p.location.href, '');
});

test('with no address, the button does nothing at all', () => {
  const p = page();
  p.syncEmailBtn({ name: 'Katie' }, CFG, 100);
  p.emailQuote();
  assert.equal(p.__printed, 0, 'it printed a PDF for an email it cannot send');
  assert.equal(p.location.href, '');
  assert.deepEqual(p.__seq, []);
});

import { quoteLockedBlock, stripLockedLinks, ensureLockedLinks, partnerQuoteEmail } from './quoteemail.js';

const Q = 'https://www.potentianetwork.com/quote.html?id=116&doc=abc.def_ghi';
const D = 'https://www.shedpro-utah.com/designer.html?d=5d9828fa78ed7dd60df19cb87b5f0704';

test('locked links: official quote and 3D design form a block, and strip leaves the sign-off', () => {
  const block = quoteLockedBlock({ quoteUrl: Q, designUrl: D });
  assert.match(block, /Your official itemised quote:\nhttps:\/\/www\.potentianetwork\.com\/quote\.html\?id=116&doc=abc\.def_ghi/);
  assert.match(block, /View your 3D design: https:\/\/www\.shedpro-utah\.com\/designer\.html\?d=5d9828fa78ed7dd60df19cb87b5f0704/);
  const full = partnerQuoteEmail({
    customer: { name: 'Jordan Example', email: 'jordan@example.com' },
    config: { w: 12, l: 20, style: 'barn' },
    totalDue: 18441,
    quoteUrl: Q, designUrl: D, signatory: 'Kayden, ShedPro'
  });
  const editable = stripLockedLinks(full.body, { quoteUrl: Q, designUrl: D });
  assert.doesNotMatch(editable, /potentianetwork\.com\/quote\.html/);
  assert.doesNotMatch(editable, /shedpro-utah\.com\/designer/);
  assert.doesNotMatch(editable, /official itemised quote/);
  assert.doesNotMatch(editable, /View your 3D design/);
  assert.match(editable, /Kayden, ShedPro$/);
  assert.match(editable, /Hi Jordan/);
});

test('locked links: a body with no links still gets both, before the sign-off, and URLs stay unique', () => {
  const omitted = 'Hi Jordan,\n\nHere is your quote in my own words.\n\nKayden, ShedPro';
  const out = ensureLockedLinks(omitted, { quoteUrl: Q, designUrl: D, signatory: 'Kayden, ShedPro' });
  assert.match(out, /Here is your quote in my own words\.\n\nYour official itemised quote:\nhttps:\/\/www\.potentianetwork\.com\/quote\.html\?id=116&doc=abc\.def_ghi\n\nView your 3D design: https:\/\/www\.shedpro-utah\.com\/designer\.html\?d=5d9828fa78ed7dd60df19cb87b5f0704\n\nKayden, ShedPro$/);
  const again = ensureLockedLinks(out, { quoteUrl: Q, designUrl: D, signatory: 'Kayden, ShedPro' });
  assert.equal(again, out);
  assert.equal(out.split(Q).length - 1, 1);
  assert.equal(out.split(D).length - 1, 1);
});

test('locked links: already-present URLs are not duplicated; a missing one is still added; no sign-off goes at the end', () => {
  const hasQuote = 'Hello.\n\nSee ' + Q + '\n\nThanks.';
  const out = ensureLockedLinks(hasQuote, { quoteUrl: Q, designUrl: D });
  assert.equal(out.split(Q).length - 1, 1);
  assert.match(out, /Thanks\.\n\nView your 3D design: /);
  assert.doesNotMatch(out, /Your official itemised quote:/);
  const noSig = ensureLockedLinks('Just the body.', { quoteUrl: Q, designUrl: D, signatory: 'Kayden, ShedPro' });
  assert.match(noSig, /Just the body\.\n\nYour official itemised quote:[\s\S]*designer\.html\?d=/);
  assert.doesNotMatch(noSig, /Kayden, ShedPro/);
});
