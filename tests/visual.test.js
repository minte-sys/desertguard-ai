// DesertGuard v0.8 visual layer: unit tests for the pure parts of js/scene.js (time of day, scene content).
// Run: node --test tests/visual.test.js
const test = require('node:test');
const assert = require('node:assert');
globalThis.DGArt = { ramlSvg: (mood, o) => `<svg class="raml2 m-${mood} st-${(o && o.state) || 'idle'}"></svg>`, MAP_POS: {}, MAP_START: [180, 418], TRAIL: {} };
require('../js/scene.js');
const S = globalThis.DGScene;
const uae = (h, m = 0) => Date.UTC(2026, 11, 19, h - 4, m); // UAE is UTC+4, no daylight saving

test('todFor: UAE clock picks morning, afternoon, sunset and night', () => {
  assert.equal(S.todFor(uae(6)), 'morning');
  assert.equal(S.todFor(uae(9, 59)), 'morning');
  assert.equal(S.todFor(uae(10)), 'afternoon');
  assert.equal(S.todFor(uae(16, 29)), 'afternoon');
  assert.equal(S.todFor(uae(16, 30)), 'sunset');
  assert.equal(S.todFor(uae(18, 29)), 'sunset');
  assert.equal(S.todFor(uae(18, 30)), 'night');
  assert.equal(S.todFor(uae(2)), 'night');
  assert.equal(S.todFor(uae(5, 10)), 'night');
  assert.equal(S.todFor(uae(5, 15)), 'morning');
});
test('todFor uses UAE time, not the device time zone (UTC 23:00 is 03:00 in the UAE)', () => {
  assert.equal(S.todFor(Date.UTC(2026, 11, 19, 23, 0)), 'night');
  assert.equal(S.todFor(Date.UTC(2026, 11, 19, 8, 0)), 'afternoon'); // 12:00 UAE
});
test('landscape: night has stars and a moon and Raml resting; day has no stars', () => {
  const n = S.landscape('night'), d = S.landscape('afternoon');
  assert.match(n, /class="stars"/); assert.match(n, /st-rest/); assert.match(n, /tod-night/);
  assert.doesNotMatch(d, /class="stars"/); assert.match(d, /tod-afternoon/);
});
test('landscape: four parallax depths, no photos or remote images, no mountains', () => {
  for (const t of S.TODS) {
    const s = S.landscape(t);
    assert.equal((s.match(/class="lay"/g) || []).length, 4, t);
    assert.doesNotMatch(s, /<image|https?:\/\/(?!www\.w3\.org)/, t);
    assert.doesNotMatch(s, /mountain/i, t);
  }
});
test('every light has a full palette', () => {
  for (const t of S.TODS) for (const k of ['sky', 'sun', 'sunAt', 'haze', 'far', 'mid', 'near']) assert.ok(S.PAL[t][k] != null, t + '.' + k);
});
