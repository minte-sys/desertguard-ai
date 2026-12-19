/*
 * DesertGuard v0.8: cinematic replay (about 12 s) and the completion finale.
 * Every caption and number comes from the saved record (DG.* helpers on the record). Nothing is invented.
 * The replay is an illustrated reconstruction, labelled as such, never evidence. Skip, Replay and Close are always there.
 * Reduced motion: no animation, the final frame and the full caption list are shown at once.
 */
(function (root) {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const T = (k, v) => DGI18n.T(k, v);
  const f1 = n => Math.round(n * 10) / 10;
  const CFG = () => DG.CFG;
  let box = null, timers = [], raf = 0, lastFocus = null, onClose = null;

  /** The replay script: a list of beats, each {cap, map?:{walk?, done:Set, zoom?}, land?, ms}. Pure: built from the record only. */
  function beats(rec) {
    const order = CFG().areas.map(a => a.id), quick = rec.mode === 'quick';
    const x = rec.extra || DG.extraSummary(rec), done = new Set(), out = [];
    out.push({ cap: T('rp_intro'), map: { done: new Set() }, ms: 1700 });
    if (!quick) order.forEach((id, i) => {
      const st = DG.areaState(rec, id);
      if (st) done.add(id);
      out.push({ cap: T('rp_stop', { n: i + 1, a: T('rp_area_' + id) }) + ' ' + T(st === 'photo' ? 'rp_photo' : st === 'na' ? 'rp_na' : 'rp_notDone'), map: { walk: id, done: new Set(done) }, ms: 1250 });
    });
    out.push({ cap: T('rp_before', { n: rec.itemsBefore, c: rec.chiBefore }), map: { done: new Set(done) }, ms: 1500 });
    out.push({ cap: T('rp_after', { n: rec.itemsAfter, c: rec.chiAfter }), map: { done: new Set(done) }, ms: 1500 });
    if (rec.mode === 'full') {
      const fst = DG.stageState(rec, 'fifth');
      out.push({ cap: fst === 'done' ? T('rp_fifth', { n: (x.byStage && x.byStage.fifth) || 0 }) : T('rp_fifthNot'), map: { done: new Set(done), zoom: true }, ms: 1500 });
      if (x.found) out.push({ cap: T('rp_extra', { n: x.found, p: x.pickedUp, s: x.stillThere }), map: { done: new Set(done), zoom: true }, ms: 1500 });
    }
    const finalChi = x.found ? x.finalChi : rec.chiAfter;
    out.push({ cap: T('rp_chi', { a: rec.chiBefore, b: finalChi }), land: true, ms: 1400 });
    out.push({ cap: T('rp_end_' + rec.status), land: true, last: true, ms: 0 });
    return out;
  }

  function ensureBox() {
    if (box) return box;
    box = document.createElement('div');
    box.id = 'cine'; box.className = 'cine'; box.hidden = true;
    box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-labelledby', 'cineTitle');
    box.innerHTML = `<div class="cine-frame">
      <div class="cine-top"><b id="cineTitle"></b><span class="cine-label" id="cineLabel"></span></div>
      <div class="cine-stage" id="cineStage"></div>
      <p class="cine-cap" id="cineCap" aria-live="polite"></p>
      <ol class="cine-list" id="cineList" hidden></ol>
      <div class="cine-bar"><button type="button" class="btn ghost" id="cineSkip"></button><button type="button" class="btn ghost" id="cineAgain"></button><button type="button" class="btn primary" id="cineClose"></button></div>
    </div>`;
    document.body.appendChild(box);
    box.addEventListener('keydown', e => {
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      if (e.key === 'Tab') { const f = [...box.querySelectorAll('button:not([hidden])')]; if (!f.length) return; const a = f[0], z = f[f.length - 1];
        if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
    });
    return box;
  }
  function clear() { timers.forEach(clearTimeout); timers = []; cancelAnimationFrame(raf); }
  /** setTimeout that waits while the tab is hidden (battery, and the story is not lost). */
  function later(fn, ms) { const id = setTimeout(function run() { if (document.hidden) { timers.push(setTimeout(run, 400)); return; } fn(); }, ms); timers.push(id); }
  function open(kind) {
    ensureBox(); if (box.hidden) lastFocus = document.activeElement; clear();
    box.hidden = false; box.dataset.kind = kind; document.body.classList.add('cine-open');
    $('cineSkip').textContent = T('rp_skip'); $('cineAgain').textContent = T('rp_again'); $('cineClose').textContent = T(kind === 'finale' ? 'fn_continue' : 'rp_close');
    $('cineList').hidden = true; $('cineList').innerHTML = ''; $('cineStage').classList.remove('wide');
  }
  /** quiet: closed because the person navigated away, so no focus move or follow-up. */
  function close(quiet) {
    if (!box || box.hidden) return; clear(); box.hidden = true; document.body.classList.remove('cine-open');
    const cb = onClose; onClose = null; if (quiet === true) return;
    if (cb) cb(); else if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  // Language switch while open: start the same story again in the new language.
  if (typeof document !== 'undefined') document.addEventListener('dg:lang', () => {
    if (!box || box.hidden || !current) return;
    const [kind, rec, done] = current; const cb = onClose; onClose = null;
    if (kind === 'finale') finale(rec, done); else replay(rec);
    if (kind === 'finale') onClose = cb;
  });
  let current = null;
  const $ = id => document.getElementById(id);

  /* ---------------- replay ---------------- */
  function mapFrame(m) {
    const svg = DGScene.mapArt(CFG().areas.map(a => a.id), m.done, { at: DGArt.MAP_START }, {});
    return `<div class="cine-map ${m.zoom ? 'zoom' : ''}">${svg}${m.zoom ? `<div class="cine-wind" aria-hidden="true"><span></span><span></span><span></span></div>` : ''}</div>`;
  }
  /** Puts extra SVG (in the 800 x 360 scene units) on top of the landscape, so it lines up at any screen shape. */
  function inScene(svg, extra) { const i = svg.lastIndexOf('</svg>'); return svg.slice(0, i) + extra + svg.slice(i); }
  function landFrame(rec) {
    const r = DGArt.ramlSvg(rec.status === 'complete' ? 'proud' : 'think', { cls: 'cine-raml', state: 'idle', look: 'right' }).replace('<svg ', '<svg x="400" y="250" width="110" height="94" ');
    return `<div class="cine-land">${inScene(DGScene.landscape(DGScene.current(), { raml: false }), r)}</div>`;
  }
  /** Moves the map walker along the real trail path (the same one the mission map uses). */
  function walkAlong(stage, id, ms) {
    const svg = stage.querySelector('.map-art'), w = svg && svg.querySelector('.walker'), path = svg && svg.querySelector(`[data-trail="${id}"]`);
    if (!w || !path || !path.getTotalLength) return;
    const L = path.getTotalLength(), t0 = performance.now(), rm = w.querySelector('.walker-raml');
    if (rm) { rm.classList.remove('st-idle'); rm.classList.add('st-walk'); }
    const step = t => { const k = Math.min(1, (t - t0) / ms), p = path.getPointAtLength(L * k);
      w.setAttribute('transform', `translate(${f1(p.x)} ${f1(p.y)})`);
      if (k < 1) raf = requestAnimationFrame(step); else if (rm) { rm.classList.remove('st-walk'); rm.classList.add('st-idle'); } };
    raf = requestAnimationFrame(step);
  }
  function placeAt(stage, id) {
    const w = stage.querySelector('.walker'); const p = id ? DGArt.MAP_POS[id] : DGArt.MAP_START;
    if (w && p) w.setAttribute('transform', `translate(${p[0]} ${p[1]})`);
  }
  function replay(rec) {
    open('replay'); current = ['replay', rec];
    $('cineTitle').textContent = T('rp_title'); $('cineLabel').textContent = T('rp_label');
    $('cineSkip').hidden = false; $('cineAgain').hidden = true;
    const bs = beats(rec), stage = $('cineStage'), cap = $('cineCap');
    $('cineSkip').onclick = () => finalFrame(); $('cineAgain').onclick = () => replay(rec); $('cineClose').onclick = close;
    const reduced = DGScene.REDUCED();
    let lastWalk = null;
    function show(i) {
      const b = bs[i]; if (!b) return;
      if (b.land) { if (!stage.querySelector('.cine-land')) stage.innerHTML = landFrame(rec); }
      else {
        const zoomChanged = !!stage.querySelector('.cine-map.zoom') !== !!b.map.zoom;
        if (!stage.querySelector('.cine-map') || b.map.walk || zoomChanged) { stage.innerHTML = mapFrame(b.map); placeAt(stage, lastWalk); }
        if (b.map.walk) { DGScene.decorateMap(stage.querySelector('.map-art'), new Set([...b.map.done].filter(id => id !== b.map.walk))); walkAlong(stage, b.map.walk, Math.min(1000, b.ms - 200)); lastWalk = b.map.walk; }
        else DGScene.decorateMap(stage.querySelector('.map-art'), b.map.done);
      }
      stage.classList.toggle('wide', !!b.land);
      stage.dataset.beat = i; cap.textContent = b.cap; cap.classList.remove('in'); void cap.offsetWidth; cap.classList.add('in');
      if (b.last) { $('cineSkip').hidden = true; $('cineAgain').hidden = false; return; }
      later(() => show(i + 1), b.ms);
    }
    function finalFrame() {
      clear(); stage.innerHTML = landFrame(rec); stage.classList.add('wide'); stage.dataset.beat = bs.length - 1;
      cap.textContent = bs[bs.length - 1].cap;
      const list = $('cineList'); list.innerHTML = bs.slice(1, -1).map(b => `<li>${esc(b.cap)}</li>`).join(''); list.hidden = false;
      $('cineSkip').hidden = true; $('cineAgain').hidden = false; $('cineClose').focus();
    }
    if (reduced) finalFrame(); else { show(0); $('cineSkip').focus(); }
    return bs;
  }

  /* ---------------- completion finale (only for an eligible Legacy Card; the caller checks DGLegacy.legacyData) ---------------- */
  function finale(rec, done) {
    const L = DGLegacy.legacyData(rec);
    if (!L.eligible) { if (done) done(false); return false; }
    open('finale'); current = ['finale', rec, done]; onClose = () => { if (done) done(true); };
    $('cineTitle').textContent = T('fn_title'); $('cineLabel').textContent = T('rp_labelShort');
    $('cineSkip').hidden = false; $('cineAgain').hidden = true;
    const stage = $('cineStage'), cap = $('cineCap');
    const tod = DGScene.current();
    // Raml's path in scene units: along the near dune in front of the camp, then up to the far dunes (matches the CSS keyframes).
    const P = [[120, 338, 1], [560, 322, .8], [705, 236, .3]], prints = [];
    for (let i = 0; i < 22; i++) {
      const t = i / 21, seg = t < .55 ? 0 : 1, k = seg ? (t - .55) / .45 : t / .55, a = P[seg], b = P[seg + 1];
      const x = a[0] + (b[0] - a[0]) * k, y = a[1] + (b[1] - a[1]) * k, sc = a[2] + (b[2] - a[2]) * k, side = i % 2 ? 2.4 : -2.4;
      prints.push(`<ellipse cx="${f1(x)}" cy="${f1(y + side * sc)}" rx="${f1(3.4 * sc)}" ry="${f1(1.6 * sc)}" style="--d:${f1(t * 6.4)}s"/>`);
    }
    const walker = DGArt.ramlSvg('proud', { cls: 'cine-raml', state: 'walk' }).replace('<svg ', '<svg x="65" y="248" width="110" height="94" ');
    const art = inScene(DGScene.landscape(tod, { raml: false }), `<g class="fn-prints">${prints.join('')}</g><g class="fn-walk">${walker}</g>`);
    stage.innerHTML = `<div class="cine-land finale">${art}<p class="fn-words"><span>${esc(T('fn_line1'))}</span><span>${esc(T('fn_line2'))}</span></p></div>`;
    cap.textContent = '';
    const end = () => { clear(); stage.querySelector('.cine-land').classList.add('end'); const w = stage.querySelector('.fn-walk .cine-raml'); if (w) { w.classList.remove('st-walk'); w.classList.add('st-idle'); }
      cap.textContent = T('fn_card'); $('cineSkip').hidden = true; $('cineClose').focus(); };
    $('cineSkip').onclick = end; $('cineClose').onclick = close;
    if (DGScene.REDUCED()) end();
    else { requestAnimationFrame(() => stage.querySelector('.cine-land').classList.add('go')); later(end, 7200); $('cineSkip').focus(); }
    return true;
  }

  root.DGReplay = { beats, replay, finale, close, get open() { return !!(box && !box.hidden); } };
})(typeof window !== 'undefined' ? window : globalThis);
