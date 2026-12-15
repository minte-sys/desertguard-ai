// Run with: node --test tests/raml.test.js
// Raml's rule-based messages and the Desert Legacy Card data (both pure functions).
const test = require('node:test');
const assert = require('node:assert/strict');
const DG = require('../js/logic.js');
const { say } = require('../js/raml.js');
const { legacyData, badges } = require('../js/legacy.js');

const okPhoto = { ok: true, dataUrl: 'data:', hash: '0'.repeat(64), warnings: [] };
const insp = over => Object.assign({ photos: { before: okPhoto, after: okPhoto }, areaPhotos: {}, areas: {}, before: DG.cleanCounts({}), after: DG.cleanCounts({}), fire: null, canister: null }, over);
function record(before, after, over) {
  const b = DG.cleanCounts(before), a = DG.cleanCounts(after);
  const r = Object.assign(insp({ before: b, after: a, reviewedBefore: true, reviewedAfter: true, fire: 'none', canister: 'none',
    areaPhotos: { tent: okPhoto, cooking: okPhoto, perimeter: okPhoto }, areas: { ground: { na: true, reason: DG.CFG.areaNaReasons[0] } } }), over);
  const e = DG.evaluate(r);
  return Object.assign(r, { id: 'DG-TEST-1', finished: '2026-12-13T10:00:00Z', status: e.status, remaining: e.remaining, safety: e.safety,
    chiBefore: DG.chi(b), chiAfter: DG.chi(a), itemsBefore: DG.totalItems(b), itemsAfter: DG.totalItems(a),
    chiReduction: DG.reduction(DG.chi(b), DG.chi(a)), itemReduction: DG.reduction(DG.totalItems(b), DG.totalItems(a)), evidence: DG.evidenceSummary(r) });
}

test('Raml: home greeting by default', () => {
  assert.equal(say({ view: 'home' }).text, 'Let’s protect our desert home together.');
});
test('Raml: hot coals give a serious safety warning that outranks everything else', () => {
  const m = say({ view: 'check', step: 3, insp: insp({ fire: 'burning' }), event: { type: 'add', cat: 'bag' }, wind: { level: 'strong', stale: false } });
  assert.equal(m.mood, 'alert'); assert.equal(m.key, 'fire'); assert.match(m.text, /Never bury hot coals/);
});
test('Raml: damaged canister is a safety warning', () => {
  assert.equal(say({ view: 'check', step: 3, insp: insp({ canister: 'damaged' }) }).key, 'canister');
});
test('Raml: reacts to a plastic bag and to rope with the wildlife hazard', () => {
  assert.match(say({ view: 'check', step: 1, insp: insp(), event: { type: 'add', cat: 'bag' } }).text, /Plastic bags can harm desert wildlife/);
  assert.match(say({ view: 'check', step: 1, insp: insp(), event: { type: 'add', cat: 'rope' } }).text, /tangle/);
});
test('Raml: strong wind only from a fresh forecast, never from a stale one', () => {
  assert.equal(say({ view: 'home', wind: { level: 'strong', stale: false } }).key, 'wind-strong');
  assert.equal(say({ view: 'home', wind: { level: 'strong', stale: true } }).key, 'home');
  assert.equal(say({ view: 'home', wind: { level: 'lighter', stale: false } }).key, 'home');
});
test('Raml: mission map names the next missing area from the real validation rule', () => {
  const i = insp({ areaPhotos: { tent: okPhoto } });
  const m = say({ view: 'check', step: 2, insp: i });
  assert.equal(m.key, 'areas-left'); assert.match(m.text, /3 of 4 areas left/); assert.match(m.text, /Fire Guardian/);
  const bad = insp({ areaPhotos: { tent: okPhoto, cooking: okPhoto, ground: okPhoto }, areas: { perimeter: { na: true, reason: '' } } });
  assert.match(say({ view: 'check', step: 2, insp: bad }).text, /Dune Explorer/, '"not applicable" without a reason is not done');
  const all = insp({ areaPhotos: { tent: okPhoto, cooking: okPhoto, ground: okPhoto, perimeter: okPhoto } });
  assert.equal(say({ view: 'check', step: 2, insp: all }).key, 'areas-done');
});
test('Raml: result messages follow the evaluated status', () => {
  assert.equal(say({ view: 'check', step: 4, insp: record({ bag: 2 }, {}) }).key, 'done');
  assert.equal(say({ view: 'check', step: 4, insp: record({}, {}) }).key, 'done-clean');
  const w = say({ view: 'check', step: 4, insp: record({ bag: 2, butt: 3 }, { bag: 1, butt: 3 }) });
  assert.equal(w.key, 'remains'); assert.match(w.text, /4 items still recorded/); assert.match(w.text, /plastic bag/);
  assert.equal(say({ view: 'check', step: 4, insp: record({}, {}, { photos: { before: okPhoto, after: null } }) }).key, 'incomplete');
});
test('Raml: "alert" mood is used only for real safety hazards', () => {
  const ctxs = [];
  for (const view of ['home', 'check', 'reports', 'history']) for (const step of [1, 2, 3, 4]) for (const cat of [null, ...DG.CFG.categories.map(c => c.id)])
    ctxs.push({ view, step, insp: record({ bag: 1 }, { bag: 1 }), event: cat ? { type: 'add', cat } : null, wind: { level: 'strong', stale: false } });
  for (const c of ctxs) assert.notEqual(say(c).mood, 'alert', JSON.stringify([c.view, c.step]));
});
test('Legacy Card: only a complete inspection is eligible', () => {
  assert.equal(legacyData(record({ bag: 2 }, { bag: 1 })).eligible, false);
  assert.equal(legacyData(record({ bag: 2 }, {}, { fire: 'burning' })).eligible, false);
  assert.equal(legacyData(record({}, {}, { photos: { before: okPhoto, after: null } })).eligible, false);
});
test('Legacy Card: every fact matches the saved record', () => {
  const r = record({ bag: 2, wrap: 1, butt: 3 }, {});
  const d = legacyData(r);
  assert.equal(d.eligible, true); assert.equal(d.ref, 'DG-TEST-1');
  assert.equal(d.items, '6 → 0'); assert.equal(d.itemsChange, '−6 items, 100%');
  assert.equal(d.chi, `${r.chiBefore} → 0`); assert.equal(r.chiBefore, 33); assert.equal(d.chiChange, '−33, 100%');
  assert.equal(d.areasLine, '4 of 4 inspected (3 photographed, 1 not applicable)');
  assert.equal(d.outcome, DG.STATUS_TEXT.complete);
  assert.match(d.limits, /Not independently verified/); assert.match(d.limits, /not an official certificate/);
  assert.doesNotMatch(JSON.stringify(d), /saved|lives|camels? (helped|protected)/i, 'no claim of animals saved');
});
test('Legacy Card: an already-clean camp gets positive recognition, not a zero score', () => {
  const d = legacyData(record({}, {}));
  assert.equal(d.eligible, true); assert.equal(d.clean, true); assert.equal(d.subtitle, 'Found it clean. Left it clean.');
  assert.equal(d.itemsChange, '0 items, n/a, nothing recorded before');
});

test('Badges: earned only by finished missions, never by the amount of waste', () => {
  const earned = recs => badges(recs).filter(b => b.earned).map(b => b.id).sort().join();
  assert.equal(earned([]), '');
  assert.equal(earned([record({ bag: 2 }, { bag: 1 })]), '', 'an unfinished mission earns nothing');
  assert.equal(earned([record({ bag: 1 }, {})]), 'first');
  assert.equal(earned([record({ bag: 50, rope: 40 }, {})]), 'first', 'lots of waste earns nothing extra');
  assert.equal(earned([record({}, {})]), 'clean,first');
  assert.equal(earned([record({ coal: 3 }, {}, { fire: 'out' })]), 'fire,first');
  const allPhotos = { areaPhotos: { tent: okPhoto, cooking: okPhoto, ground: okPhoto, perimeter: okPhoto }, areas: {} };
  assert.equal(earned([record({ bag: 1 }, {}, allPhotos)]), 'explorer,first');
  assert.equal(earned([record({ bag: 1 }, {}), record({ bag: 1 }, {}), record({ bag: 1 }, {})]), 'first,guardian');
  assert.equal(earned([Object.assign(record({}, {}), { demo: true })]), '', 'demo records never count');
});

test('Safety: damaged-canister advice says do not move or transport it, move away and call 997', () => {
  const adv = DG.CFG.safety.find(s => s.id === 'canister').advice;
  assert.match(adv, /Do not touch, move or transport it/); assert.match(adv, /Move everyone away/); assert.match(adv, /997/);
  assert.doesNotMatch(adv, /vehicle|take it away|drive/i);
  const m = say({ view: 'check', step: 3, insp: insp({ canister: 'damaged' }) });
  assert.match(m.text, /997/); assert.doesNotMatch(m.text, /vehicle|take it away|drive/i);
});
