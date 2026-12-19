/*
 * DesertGuard: Desert Legacy Card (the shareable achievement card).
 * legacyData(rec) is PURE: it builds every fact on the card from the saved record using the
 * same functions as the result screen (DG.reduction, DG.pctText, DG.areaState, DG.STATUS_TEXT),
 * so the card can never show a number the record does not contain. Unit-tested in tests/raml.test.js.
 * Only a COMPLETE inspection gets a Legacy Card. It rewards completing the inspection honestly,
 * never the amount of waste: an already-clean camp gets the same card with its own wording.
 */
(function (root) {
  const DGL = (typeof DG !== 'undefined') ? DG : (typeof require !== 'undefined' ? require('./logic.js') : null);
  const CFG = DGL.CFG;
  const sign = v => (v < 0 ? '+' + (-v) : v === 0 ? '0' : '−' + v);
  const fmtDay = iso => { try { return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return String(iso || ''); } };

  function legacyData(rec) {
    if (!rec || rec.status !== 'complete') return { eligible: false };
    // v0.7: a Quick Check never earns the same card as a full mission
    if (rec.mode === 'quick') return { eligible: false, quick: true };
    const ev = rec.evidence || DGL.evidenceSummary(rec);
    const clean = (rec.itemsBefore || 0) === 0;
    const areas = CFG.areas.map(a => ({ id: a.id, mission: a.mission, en: a.en, state: DGL.areaState(rec, a.id) || (rec.demo ? 'demo' : null) }));
    return {
      eligible: true, demo: !!rec.demo, clean,
      title: 'Desert Guardian', level: rec.mode === 'full' ? 'Full Guardian Mission' : 'Four-stop mission',
      extra: rec.mode === 'full' ? DGL.extraSummary(rec) : null,
      subtitle: clean ? 'Found it clean. Left it clean.' : 'Leave only footprints.',
      outcome: DGL.STATUS_TEXT.complete,
      date: fmtDay(rec.finished), ref: rec.id,
      areas, areasLine: `${ev.areasPhotographed + ev.areasNotApplicable} of ${ev.areasTotal} inspected (${ev.areasPhotographed} photographed${ev.areasNotApplicable ? `, ${ev.areasNotApplicable} not applicable` : ''})`,
      items: `${rec.itemsBefore} → ${rec.itemsAfter}`, itemsChange: `${sign(rec.itemReduction.abs)} items, ${DGL.pctText(rec.itemReduction)}`,
      chi: `${rec.chiBefore} → ${rec.chiAfter}`, chiChange: `${sign(rec.chiReduction.abs)}, ${DGL.pctText(rec.chiReduction)}`,
      photos: { before: !!(rec.photos && rec.photos.before && rec.photos.before.ok), after: !!(rec.photos && rec.photos.after && rec.photos.after.ok) },
      limits: 'Self-reported by the camper. Not independently verified and not an official certificate. The Camel Hazard Index is a provisional hazard prioritisation index, not a prediction of harm to any animal.'
    };
  }

  /* ---------- canvas drawing (browser only) ---------- */
  function loadImg(src) { return new Promise(res => { if (!src) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; }); }
  function wrap(g, text, x, y, maxW, lh) {
    if (g.__ar && root.DGAr) text = root.DGAr.tr(text) || text;
    const words = String(text).split(' '); let line = '';
    for (const w of words) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); y += lh; line = w; } else line = t; }
    if (line) { g.fillText(line, x, y); y += lh; }
    return y;
  }
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

  async function drawLegacy(cv, rec) {
    const undo = root.DGAr ? root.DGAr.canvasAr(cv.getContext('2d')) : () => {};
    try { return await drawLegacyEn(cv, rec); } finally { undo(); }
  }
  async function drawLegacyEn(cv, rec) {
    const d = legacyData(rec); if (!d.eligible) return false;
    try { if (document.fonts) await Promise.race([Promise.all([document.fonts.load('800 60px Outfit'), document.fonts.load('400 20px Inter'), document.fonts.load('700 20px Inter')]), new Promise(r => setTimeout(r, 1500))]); } catch (e) {}
    const A = root.DGArt, C = A.C, g = cv.getContext('2d'), W = cv.width, H = cv.height;
    const HF = 'Outfit, system-ui, sans-serif', BF = 'Inter, system-ui, sans-serif';
    const [ib, ia] = await Promise.all([loadImg(rec.photos && rec.photos.before && rec.photos.before.dataUrl), loadImg(rec.photos && rec.photos.after && rec.photos.after.dataUrl)]);
    // sky + layered dunes
    const sky = g.createLinearGradient(0, 0, 0, 420); sky.addColorStop(0, '#F8F0E1'); sky.addColorStop(1, '#EBCF9F');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = '#E9C68A'; g.beginPath(); g.arc(840, 150, 78, 0, Math.PI * 2); g.fill();
    const dune = (pts, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, pts[0]); g.bezierCurveTo(W * .25, pts[1], W * .5, pts[2], W * .7, pts[3]); g.bezierCurveTo(W * .82, pts[4], W * .92, pts[5], W, pts[6]); g.lineTo(W, H); g.lineTo(0, H); g.closePath(); g.fill(); };
    dune([300, 250, 270, 290, 260, 262, 270], C.duneLight);
    dune([360, 320, 330, 350, 320, 320, 330], C.dune);
    g.strokeStyle = '#B48A54'; g.lineWidth = 2; g.globalAlpha = .6;
    for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(80, 372 + i * 14); g.bezierCurveTo(300, 345 + i * 14, 520, 360 + i * 14, 760, 380 + i * 14); g.stroke(); }
    g.globalAlpha = 1;
    A.drawRaml(g, 'proud', 690, 150, 2.6);
    // panel
    g.fillStyle = C.green; g.fillRect(0, 430, W, H - 430);
    // sadu band
    for (let x = 0; x < W; x += 48) { g.fillStyle = C.terra; g.beginPath(); g.moveTo(x, 446); g.lineTo(x + 12, 430); g.lineTo(x + 24, 446); g.fill(); g.fillStyle = C.sand; g.beginPath(); g.moveTo(x + 24, 446); g.lineTo(x + 36, 430); g.lineTo(x + 48, 446); g.fill(); }
    // title block on the sky
    g.fillStyle = C.terra; g.font = `700 26px ${BF}`; g.fillText((d.demo ? 'DEMO · ' : '') + 'DESERTGUARD · DESERT LEGACY CARD', 64, 92);
    g.fillStyle = C.green; g.font = `800 92px ${HF}`; g.fillText(d.title, 60, 188);
    g.fillStyle = C.ink; g.font = `500 40px ${HF}`; g.fillText(d.subtitle, 64, 244);
    // outcome
    g.fillStyle = C.sand; g.font = `700 34px ${HF}`; g.fillText(d.outcome, 64, 512);
    g.fillStyle = '#C9D6CC'; g.font = `400 26px ${BF}`; g.fillText(`${d.date}  ·  Ref ${d.ref}`, 64, 552);
    // photos
    const ph = (im, x, label) => {
      const y = 590, w = 460, h = 300;
      g.save(); roundRect(g, x, y, w, h, 10); g.clip(); g.fillStyle = '#33503F'; g.fillRect(x, y, w, h);
      if (im) { const k = Math.max(w / im.width, h / im.height), dw = im.width * k, dh = im.height * k; g.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); }
      else { g.fillStyle = '#C9D6CC'; g.font = `400 24px ${BF}`; g.fillText(d.demo ? 'Demo: no photo' : 'No photo', x + 24, y + h / 2); }
      g.restore();
      g.fillStyle = 'rgba(20,18,14,.75)'; roundRect(g, x + 14, y + h - 52, 120, 38, 6); g.fill();
      g.fillStyle = '#fff'; g.font = `700 22px ${BF}`; g.fillText(label, x + 30, y + h - 26);
    };
    ph(ib, 64, 'Before'); ph(ia, 556, 'After');
    // stats
    const stat = (x, big, small, sub) => { g.fillStyle = C.sand; g.font = `800 54px ${HF}`; g.fillText(big, x, 980); g.fillStyle = C.dune; g.font = `700 22px ${BF}`; g.fillText(small, x, 1014); g.fillStyle = '#C9D6CC'; g.font = `400 21px ${BF}`; g.fillText(sub, x, 1044); };
    stat(64, d.items, 'ITEMS RECORDED', d.itemsChange);
    stat(400, d.chi, 'CAMEL HAZARD INDEX', d.chiChange);
    stat(736, `${d.areas.filter(a => a.state).length}/${d.areas.length}`, 'AREAS INSPECTED', 'photo or n/a with reason');
    // areas
    let x = 64; g.font = `600 22px ${BF}`;
    for (const a of d.areas) {
      const t = (a.state ? '✓ ' : '· ') + a.mission; const w = g.measureText(t).width + 32;
      if (x + w > W - 64) break;
      g.fillStyle = a.state ? '#33503F' : '#4A3A2C'; roundRect(g, x, 1078, w, 44, 6); g.fill();
      g.fillStyle = C.sand; g.fillText(t, x + 16, 1108); x += w + 12;
    }
    // limits + brand
    g.fillStyle = '#C9D6CC'; g.font = `400 21px ${BF}`;
    wrap(g, d.limits, 64, 1176, W - 128, 30);
    g.fillStyle = C.sand; g.font = `700 28px ${HF}`; g.fillText('DesertGuard AI', 64, 1300);
    g.fillStyle = C.dune; g.font = `500 22px ${BF}`; g.fillText('Leave only footprints · github.com/minte-sys/desertguard-ai', 300, 1300);
    return true;
  }

  /**
   * Guardian badges, earned ONLY by how missions were completed, never by how much waste was found.
   * records: saved inspections (demo records are ignored). Pure; unit-tested.
   */
  const BADGES = [
    { id: 'first', name: 'First footprints', icon: 'journey', how: 'Finish one complete inspection.' },
    { id: 'clean', name: 'Clean camp keeper', icon: 'check', how: 'Finish a complete inspection of a camp where nothing was found.' },
    { id: 'fire', name: 'Fire Guardian', icon: 'flame', how: 'Finish a complete inspection after using a fire and putting it fully out.' },
    { id: 'explorer', name: 'Four-stop explorer', icon: 'camera', how: 'Finish a complete inspection with a photo at all four stops (no “not applicable”).' },
    { id: 'guardian', name: 'Desert Guardian ×3', icon: 'mission', how: 'Finish three complete inspections.' },
    { id: 'wind', name: 'Wind watcher', icon: 'wind', how: 'Finish a Full Guardian Mission and search the downwind stop (not skipped).' },
    { id: 'eyes', name: 'Second pair of eyes', icon: 'eye', how: 'Finish a complete inspection that a second person checked again.' }
  ];
  function badges(records) {
    // Quick Checks are not missions: they never earn badges.
    const done = (records || []).filter(r => r && !r.demo && r.status === 'complete' && r.mode !== 'quick');
    const photoAll = r => CFG.areas.every(a => DGL.areaState(r, a.id) === 'photo');
    const earned = {
      first: done.length >= 1,
      clean: done.some(r => (r.itemsBefore || 0) === 0),
      fire: done.some(r => r.fire === 'out'),
      explorer: done.some(photoAll),
      guardian: done.length >= 3,
      wind: done.some(r => r.mode === 'full' && DGL.stageState(r, 'fifth') === 'done'),
      eyes: done.some(r => r.eyes && r.eyes.done && !r.eyes.solo && !r.eyes.skipped)
    };
    return BADGES.map(b => Object.assign({}, b, { earned: !!earned[b.id] }));
  }

  const api = { legacyData, drawLegacy, badges, BADGES };
  if (typeof module !== 'undefined') module.exports = api; else root.DGLegacy = api;
})(typeof window !== 'undefined' ? window : globalThis);
