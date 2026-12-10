// Run with: node --test tests/logic.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const DG = require('../js/logic.js');

const okPhoto = { ok: true, dataUrl: 'data:', hash: '0'.repeat(64), warnings: [] };
const areaPhotos = { tent: okPhoto, cooking: okPhoto, perimeter: okPhoto, ground: okPhoto };
const full = (over) => Object.assign({ photos: { before: okPhoto, after: okPhoto }, reviewedBefore: true, reviewedAfter: true,
  areaPhotos, areas: {}, fire: 'none', canister: 'none', before: { bag: 2 }, after: {} }, over);

test('ACCEPTANCE: reviewer example 165 -> 19, 28 -> 4 items, 88.48%, not successful', () => {
  const before = { bag: 6, rope: 3, bottle: 4, wrap: 5, butt: 10 }, after = { bag: 1, bottle: 1, butt: 2 };
  assert.equal(DG.chi(before), 165); assert.equal(DG.chi(after), 19);
  assert.equal(DG.totalItems(before), 28); assert.equal(DG.totalItems(after), 4);
  assert.equal(DG.reduction(28, 4).abs, 24);
  const r = DG.reduction(165, 19); assert.equal(r.abs, 146); assert.equal(r.pct, 88.48);
  const e = DG.evaluate(full({ before, after }));
  assert.equal(e.status, 'waste_remains'); assert.deepEqual(e.remaining.map(x => x.id), ['bag', 'bottle', 'butt']);
});
test('ACCEPTANCE: percentage reduction table, including negative and not-applicable cases', () => {
  assert.equal(DG.reduction(200, 100).pct, 50);
  assert.equal(DG.reduction(50, 0).pct, 100);
  assert.deepEqual(DG.reduction(0, 0), { abs: 0, pct: null, note: 'not_applicable' });
  assert.deepEqual(DG.reduction(10, 20), { abs: -10, pct: -100, note: 'increased' });
  assert.deepEqual(DG.reduction(0, 10), { abs: -10, pct: null, note: 'new_waste' });
  assert.match(DG.pctText(DG.reduction(0, 10)), /new waste/); assert.match(DG.pctText(DG.reduction(0, 0)), /nothing recorded before/);
});
test('CHI is the weighted sum and is not capped at 100', () => {
  assert.equal(DG.chi({ bag: 1, butt: 1 }), 12);
  assert.equal(DG.chi({ bag: 50 }), 500);
  assert.equal(DG.gauge(500), 100); // only the gauge is capped
});
test('counts must be finite, non-negative whole numbers', () => {
  assert.deepEqual(DG.validateCounts({ bag: 2, rope: 0 }), []);
  for (const bad of [{ bag: -1 }, { bag: 1.5 }, { bag: NaN }, { bag: Infinity }, { bag: '3' }, { ghost: 1 }]) assert.ok(DG.validateCounts(bad).length, JSON.stringify(bad));
  assert.equal(DG.evaluate(full({ after: { bag: -1 } })).status, 'incomplete');
  assert.equal(DG.evaluate(full({ before: { bag: 2.5 } })).status, 'incomplete');
});
test('chi() ignores invalid values instead of producing NaN (display safety)', () => {
  assert.equal(DG.chi({ bag: -3, rope: 'x', unknown: 9 }), 0);
});
test('missing before photo => incomplete', () => {
  assert.equal(DG.evaluate(full({ photos: { before: null, after: okPhoto } })).status, 'incomplete');
});
test('failed (not ok) after photo => incomplete', () => {
  assert.equal(DG.evaluate(full({ photos: { before: okPhoto, after: { ok: false } } })).status, 'incomplete');
});
test('categories not reviewed => incomplete', () => {
  assert.equal(DG.evaluate(full({ reviewedAfter: false })).status, 'incomplete');
  assert.equal(DG.evaluate(full({ reviewedBefore: false })).status, 'incomplete');
});
test('each area needs a photo or "not applicable" with a listed reason', () => {
  const three = { tent: okPhoto, cooking: okPhoto, perimeter: okPhoto };
  assert.equal(DG.evaluate(full({ areaPhotos: three })).status, 'incomplete');
  assert.equal(DG.evaluate(full({ areaPhotos: three, areas: { ground: { na: true, reason: '' } } })).status, 'incomplete');
  assert.equal(DG.evaluate(full({ areaPhotos: three, areas: { ground: { na: true, reason: 'made up' } } })).status, 'incomplete');
  assert.equal(DG.evaluate(full({ areaPhotos: three, areas: { ground: { na: true, reason: DG.CFG.areaNaReasons[0] } } })).status, 'complete');
  assert.equal(DG.evaluate(full({ areaPhotos: Object.assign({}, three, { ground: { ok: false } }) })).status, 'incomplete');
  // a ticked box alone (old version) is no longer enough
  assert.equal(DG.evaluate(full({ areaPhotos: three, areas: { ground: true } })).status, 'incomplete');
});
test('evidence summary separates user report, photos, AI and (never) verification', () => {
  const e = DG.evidenceSummary(full({ areaPhotos: { tent: okPhoto, cooking: okPhoto, perimeter: okPhoto }, areas: { ground: { na: true, reason: DG.CFG.areaNaReasons[1] } }, countingMethod: 'ai_assisted' }));
  assert.deepEqual(e, { userReported: true, beforePhoto: true, afterPhoto: true, areasPhotographed: 3, areasNotApplicable: 1, areasTotal: 4, aiAssisted: true, independentlyVerified: false });
});
test('remaining plastic bag blocks success', () => {
  const r = DG.evaluate(full({ after: { bag: 1 } }));
  assert.equal(r.status, 'waste_remains'); assert.equal(r.remaining[0].id, 'bag');
});
test('remaining glass or rope blocks success, most hazardous first', () => {
  const r = DG.evaluate(full({ after: { glass: 1, rope: 1 } }));
  assert.equal(r.status, 'waste_remains'); assert.deepEqual(r.remaining.map(x => x.id), ['rope', 'glass']);
});
test('one cigarette butt still blocks success (zero remaining waste rule)', () => {
  assert.equal(DG.evaluate(full({ after: { butt: 1 } })).status, 'waste_remains');
});
test('hot coals and damaged gas canisters are immediate safety hazards, separate from CHI', () => {
  const r = DG.evaluate(full({ fire: 'burning' }));
  assert.equal(r.status, 'waste_remains'); assert.deepEqual(r.safety.map(s => s.id), ['fire']);
  const c = DG.evaluate(full({ canister: 'damaged' }));
  assert.equal(c.status, 'waste_remains'); assert.deepEqual(c.safety.map(s => s.id), ['canister']);
  assert.equal(DG.chi({}), 0); // safety answers never change the weighted score
  assert.equal(DG.evaluate(full({ canister: null })).status, 'incomplete');
  assert.equal(DG.evaluate(full({ fire: null })).status, 'incomplete');
  assert.equal(DG.evaluate(full({ fire: 'maybe' })).status, 'incomplete');
});
test('complete only with all evidence, zero remaining and no safety hazard', () => {
  assert.equal(DG.evaluate(full({})).status, 'complete');
  assert.equal(DG.evaluate(full({ fire: 'out', canister: 'safe' })).status, 'complete');
});
test('zero waste before and after can still be complete', () => {
  assert.equal(DG.evaluate(full({ before: {}, after: {} })).status, 'complete');
});
test('manual location: coordinates are rounded and validated, place names kept', () => {
  assert.deepEqual([DG.parseManualLocation('23.04567, 53.81234').lat, DG.parseManualLocation('23.04567, 53.81234').lon], [23.05, 53.81]);
  assert.equal(DG.parseManualLocation('95, 10').ok, false);
  assert.equal(DG.parseManualLocation('Tal Moreeb').label, 'Tal Moreeb');
  assert.equal(DG.parseManualLocation('  ').ok, false);
});
test('wind summary picks the 24 h max and levels never say "safe"', () => {
  const now = Date.parse('2026-12-10T08:00:00+04:00');
  const json = { hourly: { time: ['2026-12-10T09:00', '2026-12-10T15:00', '2026-12-12T15:00'], wind_gusts_10m: [18, 44, 90], wind_speed_10m: [10, 25, 60] } };
  const s = DG.summariseWind(json, now);
  assert.equal(s.maxGust, 44); assert.equal(s.maxSpeed, 25);
  assert.equal(DG.windLevel(44), 'strong'); assert.equal(DG.windLevel(25), 'moderate'); assert.equal(DG.windLevel(5), 'lighter');
  assert.equal(DG.summariseWind({}, now), null);
});
test('stale forecast detection', () => {
  const now = Date.parse('2026-12-10T12:00:00Z');
  assert.equal(DG.isStale('2026-12-10T11:00:00Z', now), false);
  assert.equal(DG.isStale('2026-12-10T05:00:00Z', now), true);
  assert.equal(DG.isStale('garbage', now), true);
});
test('photo checks flag dark and flat (blurry) images; scene hash distance', () => {
  const w = 20, h = 20, dark = new Uint8Array(w * h).fill(10);
  const st = DG.photoStats(dark, w, h);
  assert.ok(DG.photoWarnings(st).some(x => /dark/.test(x)));
  assert.ok(DG.photoWarnings(st).some(x => /blurry/.test(x)));
  const a = '0'.repeat(64), b = '1'.repeat(64);
  assert.equal(DG.sceneWarning(a, a), null); assert.ok(DG.sceneWarning(a, b));
});
test('CSV escapes quotes, commas and spreadsheet formulas', () => {
  assert.equal(DG.toCSV([['a,b', 'say "hi"', '=cmd()']]), '"a,b","say ""hi""",\'=cmd()');
});

const DT = require('../js/detect.js');
test('AI: detections are grouped for human review, never turned into category counts', () => {
  const r = DT.toSuggestions([{ class: 'bottle', score: 0.9 }, { class: 'bottle', score: 0.5 }, { class: 'cup', score: 0.2 },
    { class: 'handbag', score: 0.95 }, { class: 'person', score: 0.99 }, { class: 'banana', score: 0.6 }]);
  assert.equal(r.counts, undefined);
  assert.deepEqual(r.groups.map(g => [g.raw, g.n]), [['bottle', 2], ['banana', 1]]);
  assert.deepEqual(r.groups[0].options, ['bottle', 'glass']); assert.match(r.groups[0].note, /plastic from glass/);
});
test('AI: only user-confirmed categories change counts, and never lower them', () => {
  const c = DT.applyConfirmed({ bottle: 3, glass: 0 }, [{ category: 'glass', n: 2 }, { category: 'bottle', n: 1 }, { category: '', n: 5 }, { category: 'bag', n: 4 }, { category: 'food', n: 1.5 }]);
  assert.deepEqual(c, { bottle: 3, glass: 2 });
});
test('AI never offers bags, rope, wrappers, caps, cans or coals (not supported by the baseline)', () => {
  for (const c of ['bag', 'rope', 'coal', 'wrap', 'can', 'cap']) assert.ok(!DT.SUPPORTED.includes(c), c);
  assert.deepEqual(DT.COCO_CLASSES, ['bottle', 'cup', 'wine glass', 'banana', 'apple', 'orange', 'sandwich', 'pizza', 'donut', 'cake', 'hot dog']);
});
