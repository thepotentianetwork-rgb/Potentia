import test from 'node:test';
import assert from 'node:assert/strict';
import { validateDiscoverySubmission } from './crmdiscovery.js';

const good = () => ({
  full_name: 'Carlos García', business_name: 'Call Center Demo', email: 'Carlos@Example.com',
  phone: '+52 55 1234 5678', location: 'México, Guadalajara', office_timezone: 'Centro (UTC-6)',
  current_tools: ['excel', 'bogus'], live_metrics: ['idle', 'online'], dialer_status: 'recommend',
  notes: 'Línea 1\nLínea 2'
});

test('a complete Spanish submission passes and is normalised', () => {
  const r = validateDiscoverySubmission(good());
  assert.equal(r.ok, true);
  assert.equal(r.value.email, 'carlos@example.com');
  assert.deepEqual(r.value.current_tools, ['excel']);
  assert.deepEqual(r.value.live_metrics, ['online', 'idle']);
  assert.equal(r.value.dialer_status, 'recommend');
  assert.equal(r.value.notes, 'Línea 1\nLínea 2');
});

test('required fields are reported in Spanish', () => {
  const r = validateDiscoverySubmission({ email: 'nope', phone: '12' });
  assert.equal(r.ok, false);
  for (const k of ['full_name', 'business_name', 'email', 'phone', 'location', 'office_timezone']) assert.ok(r.errors[k], k);
});

test('unknown dialer status is dropped, US and intl phones accepted', () => {
  const b = good(); b.dialer_status = 'x'; b.phone = '(435) 291-0979';
  const r = validateDiscoverySubmission(b);
  assert.equal(r.ok, true); assert.equal(r.value.dialer_status, '');
});
