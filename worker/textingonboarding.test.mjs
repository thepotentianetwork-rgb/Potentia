import test from 'node:test';
import assert from 'node:assert/strict';
import { validateTextingSubmission, textingPhone, textingEin, textingToken, textingTokenShape, textingLooksLikeSensitive } from './textingonboarding.js';

const link = { business_name: "Juan's Auto Detailing" };
const good = () => ({
  owner_first: 'Juan', owner_last: 'Perez', entity_type: 'sole_prop',
  address_street: '12 Main St', address_city: 'Logan', address_state: 'UT', address_zip: '84321',
  email: 'Juan@Example.com', contact_phone: '(435) 555-0123', mobile_phone: '435-555-0199',
  website: 'juansautodetailing.com', message_types: ['reminders', 'bogus'],
  billing_name: 'Juan Perez', billing_email: 'billing@example.com', authorized: true
});

test('a complete sole-prop submission passes and is normalised', () => {
  const r = validateTextingSubmission(good(), link);
  assert.equal(r.ok, true);
  assert.equal(r.value.mobile_phone, '+14355550199');
  assert.equal(r.value.email, 'juan@example.com');
  assert.equal(r.value.website, 'https://juansautodetailing.com/');
  assert.deepEqual(r.value.message_types, ['reminders']);   // unknown keys dropped
});

test('the business name comes from the link, never the body', () => {
  const b = good(); b.business_name = 'Evil Co';
  assert.equal(validateTextingSubmission(b, link).value.business_name, "Juan's Auto Detailing");
});

test('missing authorization, bad mobile and no message type are all reported', () => {
  const b = good(); b.authorized = false; b.mobile_phone = '123'; b.message_types = [];
  const r = validateTextingSubmission(b, link);
  assert.equal(r.ok, false);
  assert.ok(r.errors.authorized && r.errors.mobile_phone && r.errors.message_types);
});

test('EIN / LLC route needs a legal name and a 9-digit EIN', () => {
  const b = good(); b.entity_type = 'ein_llc';
  assert.ok(validateTextingSubmission(b, link).errors.legal_name);
  b.legal_name = 'Perez Detailing LLC'; b.ein = '12-345';
  assert.ok(validateTextingSubmission(b, link).errors.ein);
  b.ein = '123456789';
  const r = validateTextingSubmission(b, link);
  assert.equal(r.ok, true); assert.equal(r.value.ein, '12-3456789');
});

test('sole prop never keeps an EIN or legal name that was typed then switched away', () => {
  const b = good(); b.legal_name = 'X LLC'; b.ein = '12-3456789';
  const r = validateTextingSubmission(b, link);
  assert.equal(r.value.ein, ''); assert.equal(r.value.legal_name, '');
});

test('an SSN, card number or password typed into free text is refused', () => {
  for (const bad of ['123-45-6789', '4111 1111 1111 1111', 'my password is hunter2']) {
    const b = good(); b.opt_in_note = bad;
    assert.ok(validateTextingSubmission(b, link).errors._sensitive, bad);
  }
  assert.equal(textingLooksLikeSensitive('call me at 435-555-0123'), null);
});

test('a link with no business is refused', () => {
  assert.ok(validateTextingSubmission(good(), null).errors._link);
});

test('phone, ein and token helpers', () => {
  assert.equal(textingPhone('+1 (435) 555-0123'), '+14355550123');
  assert.equal(textingPhone('155-555-0123'), null);
  assert.equal(textingEin('12-3456789'), '12-3456789');
  const t = textingToken();
  assert.ok(textingTokenShape(t)); assert.notEqual(t, textingToken()); assert.ok(t.length >= 22);
  assert.equal(textingTokenShape('shedpro'), false);
});
