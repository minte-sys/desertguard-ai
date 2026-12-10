/*
 * DesertGuard AI: optional AI-suggested counts (beta).
 * Baseline: COCO-SSD (lite MobileNet v2) with TensorFlow.js, both Apache-2.0, running in the
 * browser so photos never leave the phone. Adapted from the earlier DesertGuard prototype.
 *
 * Honest scope: COCO-SSD was trained on everyday photos (COCO), not on desert litter. The only COCO
 * classes used are: bottle, cup, wine glass, and the food classes banana, apple, orange, sandwich,
 * pizza, donut, cake, hot dog. It cannot see plastic bags, rope, wrappers, coals, caps or cans.
 * A detection is NOT a waste category: a "bottle" may be plastic or glass, a "cup" may still be in
 * use, "food" may be someone's meal. So every detection is shown to the user, who must choose the
 * category (or "not litter") before anything is added. Nothing is applied automatically.
 * The model and TensorFlow.js are downloaded from jsDelivr / Google Storage on first use (about
 * 5 MB, needs signal once); after that the service worker caches them for offline use.
 * Manual counting works fully without the model. A desert-tuned model is planned (docs/ai-plan.md).
 */
(function (root) {
  const TFJS = 'https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js';
  const COCO = 'https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js';
  // COCO class -> categories the USER may choose from, plus what the detection cannot tell.
  const FOOD = { options: ['food'], note: 'Food may still be in use; count it only if it is left as waste.' };
  const MAP = {
    bottle: { options: ['bottle', 'glass'], note: 'The model cannot tell plastic from glass.' },
    cup: { options: ['foam'], note: 'Material unknown, and the cup may still be in use.' },
    'wine glass': { options: ['glass'], note: 'May still be in use.' },
    banana: FOOD, apple: FOOD, orange: FOOD, sandwich: FOOD, pizza: FOOD, donut: FOOD, cake: FOOD, 'hot dog': FOOD
  };
  const MIN_SCORE = 0.4;
  let modelP = null;

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      if (document.querySelector(`script[src="${src}"]`)) return resolve();
      const s = document.createElement('script'); s.src = src; s.crossOrigin = 'anonymous';
      s.onload = resolve; s.onerror = () => reject(new Error('Could not download ' + src));
      document.head.appendChild(s);
    });
  }
  function timeout(p, ms) { return Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error('timed out')), ms))]); }
  function load() {
    if (!modelP) modelP = timeout((async () => { await loadScript(TFJS); await loadScript(COCO); return root.cocoSsd.load({ base: 'lite_mobilenet_v2' }); })(), 60000)
      .catch(e => { modelP = null; throw e; });
    return modelP;
  }
  /** Group raw detections by COCO class for human review. Pure; unit-tested. Never returns counts per category. */
  function toSuggestions(dets) {
    const groups = {};
    for (const d of dets || []) {
      const m = MAP[d.class];
      if (!m || !(d.score >= MIN_SCORE)) continue;
      const g = groups[d.class] = groups[d.class] || { raw: d.class, n: 0, maxConf: 0, options: m.options.slice(), note: m.note };
      g.n++; g.maxConf = Math.max(g.maxConf, Math.round(d.score * 100) / 100);
    }
    return { groups: Object.values(groups) };
  }
  /** Apply what the user confirmed: [{category, n}] -> counts raised to at least n (never lowered). */
  function applyConfirmed(counts, confirmed) {
    const out = Object.assign({}, counts);
    for (const c of confirmed || []) {
      if (!c || !c.category || !(Number.isInteger(c.n) && c.n > 0)) continue;
      if (!Object.values(MAP).some(m => m.options.includes(c.category))) continue;
      out[c.category] = Math.max(out[c.category] || 0, c.n);
    }
    return out;
  }
  /** Run detection on an image data URL. Returns {ok, counts, items} or {ok:false, error}. */
  async function suggest(dataUrl) {
    let model;
    try { model = await load(); }
    catch (e) { return { ok: false, error: navigator.onLine ? 'The AI model could not be downloaded right now. Count manually.' : 'The AI model needs signal the first time it is used. Count manually for now.' }; }
    const img = new Image(); img.src = dataUrl; await img.decode();
    const dets = await model.detect(img, 30, MIN_SCORE);
    return Object.assign({ ok: true, model: 'COCO-SSD lite_mobilenet_v2 (baseline)' }, toSuggestions(dets));
  }
  const api = { suggest, toSuggestions, applyConfirmed, MAP, MIN_SCORE, COCO_CLASSES: Object.keys(MAP), SUPPORTED: [...new Set(Object.values(MAP).flatMap(m => m.options))] };
  if (typeof module !== 'undefined') module.exports = api; else root.DGDetect = api;
})(typeof window !== 'undefined' ? window : globalThis);
