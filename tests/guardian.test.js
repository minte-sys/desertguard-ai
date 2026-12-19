// v0.7 Guardian features. Run with: node --test tests/guardian.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const DG = require('../js/logic.js');

const okPhoto = { ok: true, dataUrl: 'data:', hash: '0'.repeat(64), warnings: [] };
const areaPhotos = { tent: okPhoto, cooking: okPhoto, perimeter: okPhoto, ground: okPhoto };
const base = (over) => Object.assign({ photos: { before: okPhoto, after: okPhoto }, reviewedBefore: true, reviewedAfter: true,
  areaPhotos, areas: {}, fire: 'none', canister: 'none', before: { bag: 2 }, after: {} }, over);
const liftDone = () => ({ items: Object.fromEntries(DG.CFG.lastLift.items.map(i => [i.id, 'unused'])) });
const fullDone = (over) => base(Object.assign({ mode: 'full', stages: { lift: liftDone(), fifth: { done: true } } }, over));

/* ---- wind ---- */
test('WIND: 8 compass points, 22.5 boundary rounds to NE, 360 = N, negative wraps', () => {
  assert.equal(DG.cardinal(0), 'N'); assert.equal(DG.cardinal(45), 'NE'); assert.equal(DG.cardinal(90), 'E');
  assert.equal(DG.cardinal(135), 'SE'); assert.equal(DG.cardinal(180), 'S'); assert.equal(DG.cardinal(225), 'SW');
  assert.equal(DG.cardinal(270), 'W'); assert.equal(DG.cardinal(315), 'NW');
  assert.equal(DG.cardinal(22.4), 'N'); assert.equal(DG.cardinal(22.5), 'NE'); assert.equal(DG.cardinal(337.5), 'N');
  assert.equal(DG.cardinal(360), 'N'); assert.equal(DG.cardinal(-90), 'W');
  assert.equal(DG.cardinal(null), null); assert.equal(DG.cardinal('x'), null);
});
test('WIND: forecast gives where wind comes FROM; rubbish goes TOWARD the opposite side', () => {
  const d = DG.windDir(315); // north-west wind (shamal)
  assert.equal(d.from, 'NW'); assert.equal(d.toward, 'SE'); assert.equal(d.towardDeg, 135);
  assert.equal(DG.windDir(200).toward, 'N'); assert.equal(DG.towardDeg(10), 190);
  assert.equal(DG.windDir(null), null);
});
test('WIND: current hour is picked by UAE time, not the first hour of the forecast', () => {
  const json = { hourly: { time: ['2026-12-19T09:00', '2026-12-19T10:00', '2026-12-19T11:00'],
    wind_direction_10m: [90, 315, 200], wind_speed_10m: [5, 18.4, 30], wind_gusts_10m: [9, 27, 41] } };
  const now = Date.parse('2026-12-19T10:35:00+04:00');
  const c = DG.currentWind(json, now);
  assert.equal(c.at, '2026-12-19T10:00'); assert.equal(c.from, 'NW'); assert.equal(c.toward, 'SE'); assert.equal(c.speed, 18); assert.equal(c.gust, 27);
  assert.equal(DG.currentWind(json, Date.parse('2026-12-19T12:30:00+04:00')), null, 'outside the forecast = no current wind');
  assert.equal(DG.currentWind({ hourly: { time: ['2026-12-19T10:00'] } }, now), null, 'missing direction field');
  assert.equal(DG.currentWind(null, now), null);
});
test('WIND: summariseWind keeps the hours so a saved forecast can be re-read offline', () => {
  const t0 = Date.parse('2026-12-19T10:00:00+04:00');
  const time = Array.from({ length: 12 }, (_, i) => new Date(t0 + i * 3600e3 + 4 * 3600e3).toISOString().slice(0, 16));
  const json = { hourly: { time, wind_direction_10m: time.map(() => 45), wind_speed_10m: time.map(() => 10), wind_gusts_10m: time.map(() => 20) } };
  const s = DG.summariseWind(json, t0 + 60e3);
  assert.ok(s.hours && s.hours.time.length === 12);
  const later = DG.savedCurrentWind(s, t0 + 3 * 3600e3 + 60e3);
  assert.equal(later.from, 'NE'); assert.equal(later.toward, 'SW');
  assert.equal(DG.savedCurrentWind(s, t0 + 30 * 3600e3), null, 'saved forecast no longer covers now');
});

/* ---- finds: no double counting ---- */
test('FINDS: setting the same bucket twice replaces it (never adds)', () => {
  let f = DG.setFind([], 'lift', 'cap', true, 2);
  f = DG.setFind(f, 'lift', 'cap', true, 2);
  assert.equal(DG.findsCount(f).cap, 2);
  f = DG.setFind(f, 'lift', 'cap', true, 0);
  assert.equal(f.length, 0);
  f = DG.setFind(f, 'nope', 'cap', true, 3); f = DG.setFind(f, 'lift', 'unicorn', true, 3);
  assert.equal(f.length, 0, 'unknown stage or category is ignored');
});
test('FINDS: later finds never inflate the baseline reduction', () => {
  const insp = base({ before: { bag: 2, butt: 4 }, after: {}, finds: [{ stage: 'lift', cat: 'cap', n: 3, removed: true }] });
  assert.equal(DG.chi(insp.before), 28); assert.equal(DG.chi(insp.after), 0);
  const x = DG.extraSummary(insp);
  assert.equal(x.found, 3); assert.equal(x.pickedUp, 3); assert.equal(x.stillThere, 0); assert.equal(x.foundChi, 18);
  assert.equal(DG.evaluate(insp).status, 'complete');
});
test('FINDS: a later find left on the ground means waste remains', () => {
  const insp = base({ finds: [{ stage: 'fifth', cat: 'bag', n: 1, removed: false }] });
  const r = DG.evaluate(insp);
  assert.equal(r.status, 'waste_remains'); assert.equal(r.remaining[0].id, 'bag');
  assert.equal(DG.finalCounts(insp).bag, 1);
});

/* ---- quick vs full ---- */
test('LEVEL: old records are "standard" and keep the old rules', () => {
  const r = DG.evaluate(base()); assert.equal(r.status, 'complete'); assert.equal(r.level, 'standard');
});
test('LEVEL: Quick Check skips the four area photos but is labelled quick', () => {
  const r = DG.evaluate(base({ mode: 'quick', areaPhotos: {} })); assert.equal(r.status, 'complete'); assert.equal(r.level, 'quick');
  assert.equal(DG.evaluate(base({ areaPhotos: {} })).status, 'incomplete', 'without quick mode the areas are still required');
});
test('LEVEL: Full Guardian needs the Last Lift and the fifth stop (done or skipped with a reason)', () => {
  assert.equal(DG.evaluate(base({ mode: 'full' })).status, 'incomplete');
  assert.equal(DG.evaluate(fullDone()).level, 'full');
  const skipNoReason = fullDone({ stages: { lift: liftDone(), fifth: { skipped: true } } });
  assert.equal(DG.evaluate(skipNoReason).status, 'incomplete');
  const skip = fullDone({ stages: { lift: liftDone(), fifth: { skipped: true, reason: 'Wind was calm today' } } });
  assert.equal(DG.evaluate(skip).status, 'complete');
  const halfLift = fullDone({ stages: { lift: { items: { mat: 'checked' } }, fifth: { done: true } } });
  assert.equal(DG.evaluate(halfLift).status, 'incomplete');
});

/* ---- second pair of eyes ---- */
test('EYES: counts are compared, not added; more seen by the second person must be resolved', () => {
  const insp = fullDone({ after: { bottle: 1 }, eyes: { done: true, counts: { bottle: 1, cap: 2 } } });
  const c = DG.eyesCompare(insp);
  assert.equal(c.find(x => x.id === 'bottle').agree, true);
  const cap = c.find(x => x.id === 'cap'); assert.equal(cap.needs, true); assert.equal(cap.resolved, false);
  assert.equal(DG.finalCounts(insp).cap, 0, 'second person counts are not added');
  assert.equal(DG.evaluate(insp).status, 'incomplete');
  insp.eyes.resolved = { cap: 'picked' };
  insp.finds = DG.setFind([], 'eyes', 'cap', true, 2);
  assert.equal(DG.evaluate(insp).status, 'waste_remains', 'bottle still recorded');
  insp.after = {}; insp.eyes.counts.bottle = 0;
  assert.equal(DG.evaluate(insp).status, 'complete');
});
test('EYES: a solo check never blocks and the second person seeing fewer is not a problem', () => {
  assert.equal(DG.evaluate(fullDone({ eyes: { done: true, solo: true } })).status, 'complete');
  const fewer = fullDone({ after: {}, eyes: { done: true, counts: {} } });
  assert.ok(DG.eyesCompare(fewer).every(x => !x.needs));
});

/* ---- challenge ---- */
const objs = [{ id: 'a', cat: 'bag', x: 20, y: 20, r: 4 }, { id: 'b', cat: 'cap', x: 26, y: 20, r: 3 }, { id: 'c', cat: 'butt', x: 80, y: 60, r: 3 }];
test('CHALLENGE: a tap scores the nearest object, once only', () => {
  const f = new Set();
  const h = DG.challengeHit(objs, f, 21, 20); assert.equal(h.id, 'a'); f.add('a');
  assert.equal(DG.challengeHit(objs, f, 21, 20), null, 'second tap on the same bag scores nothing');
  assert.equal(DG.challengeHit(objs, f, 50, 50), null, 'empty sand');
  assert.equal(DG.challengeHit(objs, f, 26, 20).id, 'b');
});
test('CHALLENGE: score counts found, missed, hazard weight and high-priority misses', () => {
  const s = DG.challengeScore(objs, ['b', 'c']);
  assert.equal(s.found, 2); assert.equal(s.missed, 1); assert.equal(s.pct, 67);
  assert.equal(s.weightPct, Math.round(8 / 18 * 100)); assert.equal(s.highMissed, 1); assert.equal(s.highTotal, 1);
  assert.deepEqual(s.missedIds, ['a']);
  assert.equal(DG.challengeScore(objs, ['a', 'a', 'a']).found, 1, 'duplicates count once');
});

/* ---- AI blind spot ---- */
test('AI: summary only reports user actions, and nothing when the model did not run', () => {
  assert.equal(DG.aiSummary(null), null); assert.equal(DG.aiSummary({ ran: false }), null);
  const s = DG.aiSummary({ ran: true, suggestions: [{ state: 'accepted' }, { state: 'rejected' }, { state: 'corrected' }, { state: 'pending' }],
    humanAdded: { bag: 1, butt: 3 }, blindChecked: ['bag', 'rope'] });
  assert.deepEqual(s, { suggested: 4, accepted: 1, rejected: 1, corrected: 1, humanAdded: 4, humanHigh: 1, blindChecked: 2 });
});
