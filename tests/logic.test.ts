import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SUDAN_STATES } from '../src/lib/constants';
import { computeRings, statesUpToRing, symmetricGraph, clampRing } from '../src/lib/rings';
import { computeUnavailableUntil, availabilityOf, minDeferralDays, daysUntil } from '../src/lib/deferral';
import { normalizeSudanPhone, formatPhone, whatsappLink, publicDisplayName } from '../src/lib/phone';

test('18 states with unique codes and valid neighbors', () => {
  assert.equal(SUDAN_STATES.length, 18);
  const codes = new Set(SUDAN_STATES.map((s) => s.code));
  assert.equal(codes.size, 18);
  for (const s of SUDAN_STATES) for (const n of s.neighbors) assert.ok(codes.has(n), `${s.code} → ${n}`);
});

test('adjacency draft is already symmetric', () => {
  const g = symmetricGraph(SUDAN_STATES);
  for (const s of SUDAN_STATES) assert.equal(g.get(s.code)!.size, s.neighbors.length, s.code);
});

test('rings from Khartoum', () => {
  const r = computeRings(SUDAN_STATES, 'KH');
  assert.equal(r.get('KH'), 1);
  for (const c of ['GZ', 'NR', 'NW', 'KN', 'NO', 'KA']) assert.equal(r.get(c), 2, c);
  for (const c of ['SI', 'GD', 'RS', 'KS', 'GK', 'DN']) assert.equal(r.get(c), 3, c);
  for (const c of ['NB', 'DS', 'DW', 'DE', 'DC']) assert.equal(r.get(c), 4, c);
  assert.equal(r.size, 18);
});

test('rings are cumulative and ring 4 covers all Sudan', () => {
  assert.deepEqual(statesUpToRing(SUDAN_STATES, 'NB', 1), ['NB']);
  assert.deepEqual(statesUpToRing(SUDAN_STATES, 'NB', 2).sort(), ['NB', 'SI']);
  assert.equal(statesUpToRing(SUDAN_STATES, 'DW', 4).length, 18);
  assert.equal(statesUpToRing(SUDAN_STATES, 'XX', 4).length, 0);
});

test('clampRing', () => {
  assert.equal(clampRing('2'), 2);
  assert.equal(clampRing('9'), 4);
  assert.equal(clampRing('abc'), 1);
  assert.equal(clampRing(0), 1);
});

test('deferral minimums', () => {
  assert.equal(minDeferralDays('whole_blood', 'male'), 84);
  assert.equal(minDeferralDays('whole_blood', 'female'), 112);
  assert.equal(minDeferralDays('platelets', 'female'), 14);
  assert.equal(minDeferralDays('double_red', 'male'), 182);
});

test('computeUnavailableUntil base and custom dates', () => {
  const now = new Date('2026-12-11T10:00:00Z');
  const r = computeUnavailableUntil({ donatedAt: new Date('2026-12-11'), type: 'whole_blood', sex: 'male', now });
  assert.ok(r.ok);
  if (r.ok) assert.equal(r.until.toISOString().slice(0, 10), '2027-03-05');

  const later = computeUnavailableUntil({ donatedAt: new Date('2026-12-11'), type: 'whole_blood', sex: 'male', customUntil: new Date('2027-06-01'), now });
  assert.ok(later.ok && later.until.toISOString().startsWith('2027-06-01'));

  const tooSoon = computeUnavailableUntil({ donatedAt: new Date('2026-12-11'), type: 'whole_blood', sex: 'female', customUntil: new Date('2027-01-01'), now });
  assert.equal(tooSoon.ok, false);

  const future = computeUnavailableUntil({ donatedAt: new Date('2026-12-20'), type: 'plasma', sex: 'male', now });
  assert.equal(future.ok, false);

  const old = computeUnavailableUntil({ donatedAt: new Date('2025-01-01'), type: 'plasma', sex: 'male', now });
  assert.equal(old.ok, false);
});

test('availability state machine', () => {
  const now = new Date('2026-12-11');
  assert.equal(availabilityOf({}, now), 'available');
  assert.equal(availabilityOf({ unavailableUntil: new Date('2027-01-01'), awaitingConfirm: true }, now), 'resting');
  assert.equal(availabilityOf({ unavailableUntil: new Date('2026-12-01'), awaitingConfirm: true }, now), 'awaiting');
  assert.equal(availabilityOf({ unavailableUntil: new Date('2026-12-01'), awaitingConfirm: false }, now), 'available');
  assert.equal(daysUntil(new Date('2026-12-21'), now), 10);
});

test('Sudan phone normalization', () => {
  assert.equal(normalizeSudanPhone('0912345678'), '+249912345678');
  assert.equal(normalizeSudanPhone('+249 912 345 678'), '+249912345678');
  assert.equal(normalizeSudanPhone('00249123456789'), '+249123456789');
  assert.equal(normalizeSudanPhone('٠٩١٢٣٤٥٦٧٨'), '+249912345678');
  assert.equal(normalizeSudanPhone('912345678'), '+249912345678');
  assert.equal(normalizeSudanPhone('0812345678'), null);
  assert.equal(normalizeSudanPhone('12345'), null);
  assert.equal(normalizeSudanPhone('+20912345678'), null);
  assert.equal(formatPhone('+249912345678'), '+249 91 234 5678');
  assert.ok(whatsappLink('+249912345678', 'سلام').startsWith('https://wa.me/249912345678?text='));
});

test('public display name hides family name', () => {
  assert.equal(publicDisplayName('محمد أحمد علي'), 'محمد أ.');
  assert.equal(publicDisplayName('  سارة  '), 'سارة');
  assert.equal(publicDisplayName(''), 'متبرع');
});

import { halfThickness, VesselPath } from '../src/components/cinematic/geometry';

test('red blood cell profile matches Evans–Fung (no nucleus, biconcave)', () => {
  const R0 = 3.91; // ميكرومتر
  const center = 2 * halfThickness(0) * R0;
  let maxT = 0;
  for (let r = 0; r <= 1; r += 0.01) maxT = Math.max(maxT, 2 * halfThickness(r) * R0);
  assert.ok(center > 0.7 && center < 0.9, `center thickness ${center}`);
  assert.ok(maxT > 2.3 && maxT < 2.7, `rim thickness ${maxT}`);
  assert.ok(halfThickness(0) < halfThickness(0.7), 'center thinner than rim (biconcave)');
  assert.equal(halfThickness(1), 0);
});

test('vessel path passes through the origin where the cell forms', () => {
  const path = new VesselPath([[0, 0.2, 9], [0, 0, 4], [0, 0, 0], [0.4, -0.3, -7], [0, 0, -20]]);
  const s0 = path.arcAtZ(0);
  const p = path.at(s0).p;
  assert.ok(Math.hypot(...p) < 0.1, `origin offset ${p}`);
  assert.ok(path.at(s0 + 5).p[2] < -3, 'cell travels forward (−Z)');
});
