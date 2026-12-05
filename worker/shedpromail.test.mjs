/* The ShedPro mailer: Resend, from info@shedpro-utah.com. Never hits the
 * network — every case injects env.fetch.
 * Run: node --test worker/shedpromail.test.mjs
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { sendShedProEmail, shedProHtmlFromText, shedProResendPayload } from './shedpromail.js';
import { partnerQuoteEmail } from './quoteemail.js';

const DRAFT = partnerQuoteEmail({
  customer: { name: 'Stephen Ross', email: 'stephen@example.com' },
  config: { w: 10, l: 20, style: 'gable' },
  totalDue: 30125.59,
  designUrl: 'https://www.shedpro-utah.com/designer.html?d=5d9828fa78ed7dd60df19cb87b5f0704',
  quoteUrl: 'https://www.potentianetwork.com/quote.html?id=116&doc=abc.def_ghi',
  lines: [{ label: 'Phase 3 — Shed', amount: 15536 }],
  signatory: 'Cameron, ShedPro'
});

function stubFetch(status = 200, payload = { id: 'em_123' }) {
  const calls = [];
  const fn = async (url, opts) => { calls.push({ url, opts }); return { status, json: async () => payload }; };
  fn.calls = calls;
  return fn;
}

test('sends through Resend from ShedPro <info@>, reply-to and bcc info@, signed with the closer', async () => {
  const f = stubFetch();
  const r = await sendShedProEmail({ RESEND_API_KEY: 're_test', fetch: f }, DRAFT);
  assert.deepEqual(r, { ok: true, id: 'em_123' });
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].url, 'https://api.resend.com/emails');
  assert.equal(f.calls[0].opts.headers.Authorization, 'Bearer re_test');
  const body = JSON.parse(f.calls[0].opts.body);
  assert.equal(body.from, 'ShedPro <info@shedpro-utah.com>');
  assert.equal(body.reply_to, 'info@shedpro-utah.com');
  assert.deepEqual(body.to, ['stephen@example.com']);
  assert.deepEqual(body.bcc, ['info@shedpro-utah.com']);
  assert.equal(body.subject, DRAFT.subject);
  assert.equal(body.text, DRAFT.body);
  assert.match(body.text, /Cameron, ShedPro$/);
  assert.doesNotMatch(body.text, /Cristian/);
});

test('the HTML copy has clickable links for the quote page and the 3D design, and escapes the rest', () => {
  const html = shedProHtmlFromText(DRAFT.body);
  assert.match(html, /<a href="https:\/\/www\.potentianetwork\.com\/quote\.html\?id=116&amp;doc=abc\.def_ghi">/);
  assert.match(html, /<a href="https:\/\/www\.shedpro-utah\.com\/designer\.html\?d=5d9828fa78ed7dd60df19cb87b5f0704">/);
  assert.match(html, /Cameron, ShedPro/);
  assert.equal(shedProHtmlFromText('a <b> & "c"').includes('<b>'), false);
  // trailing punctuation stays out of the link
  assert.match(shedProHtmlFromText('see https://x.test/a.'), /<a href="https:\/\/x\.test\/a">https:\/\/x\.test\/a<\/a>\./);
});

test('a Resend refusal is reported, not swallowed, and nothing throws', async () => {
  const f = stubFetch(403, { message: 'The shedpro-utah.com domain is not verified.' });
  const r = await sendShedProEmail({ RESEND_API_KEY: 're_test', fetch: f }, DRAFT);
  assert.equal(r.ok, false);
  assert.match(r.error, /^resend 403: The shedpro-utah\.com domain is not verified/);
  const boom = await sendShedProEmail({ RESEND_API_KEY: 're_test', fetch: async () => { throw new Error('offline'); } }, DRAFT);
  assert.equal(boom.ok, false);
  assert.match(boom.error, /^network: offline/);
});

test('missing to or subject never reaches the provider', async () => {
  const f = stubFetch();
  assert.equal((await sendShedProEmail({ RESEND_API_KEY: 'k', fetch: f }, { subject: 's' })).ok, false);
  assert.equal((await sendShedProEmail({ RESEND_API_KEY: 'k', fetch: f }, { to: 'a@b.c' })).ok, false);
  assert.equal(f.calls.length, 0);
});

test('payload without bcc omits the field', () => {
  const p = shedProResendPayload({ to: 'a@b.c', subject: 's', body: 'hi' });
  assert.equal('bcc' in p, false);
  assert.deepEqual(p.to, ['a@b.c']);
});

test('a dedicated SHEDPRO_RESEND_API_KEY wins over the shared RESEND_API_KEY', async () => {
  const f = stubFetch();
  await sendShedProEmail({ RESEND_API_KEY: 're_shared', SHEDPRO_RESEND_API_KEY: 're_shedpro', fetch: f }, DRAFT);
  assert.equal(f.calls[0].opts.headers.Authorization, 'Bearer re_shedpro');
  const g = stubFetch();
  await sendShedProEmail({ SHEDPRO_RESEND_API_KEY: 're_only', fetch: g }, DRAFT);
  assert.equal(g.calls[0].opts.headers.Authorization, 'Bearer re_only');
});
