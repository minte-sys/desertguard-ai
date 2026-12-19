/*
 * Forgotten Object Challenge (v0.7). An educational game: it never touches inspection records,
 * badges or impact numbers. Scenes and their objects are hand-annotated (js/art2.js), not AI detections.
 */
(function (root) {
  const $ = id => document.getElementById(id);
  const T = (k, v) => DGI18n.T(k, v);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const REDUCED = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const SECONDS = 8;
  let st = null;            // current round: { n, scene, found:Set, running, ended, t0, timer, ret:[x,y] }
  let history = [];         // results of rounds played on this screen (never saved)
  let nextScene = 0;

  const catOf = id => DG.CFG.categories.find(c => c.id === id);
  function sceneFor(i) { return DGArt2.SCENES[i % DGArt2.SCENES.length]; }

  function open() {
    history = []; nextScene = 0; setup(1);
    if (root.__dgGoChallenge) root.__dgGoChallenge();
    setTimeout(() => { const s = $('chStart'); if (s) s.focus(); }, 50);
  }
  function setup(n) {
    stop();
    const sc = sceneFor(nextScene++);
    st = { n, scene: sc, found: new Set(), running: false, ended: false, ret: [50, 50] };
    $('chScene').innerHTML = DGArt2.sceneSvg(sc);
    $('chScene').classList.add('veiled');
    $('chMarks').innerHTML = '';
    $('chCover').hidden = false; $('chStart').textContent = T('ch_start', { n });
    $('chResult').innerHTML = ''; $('chResult').hidden = true;
    $('chDone').hidden = true; $('chMsg').textContent = '';
    $('chStage').setAttribute('aria-label', T('ch_sceneLabel', { n }));
    $('chRet').hidden = true;
    bar(1); $('chTimer').textContent = $('chUntimed').checked ? '' : T('ch_time', { s: SECONDS }); $('chFound').textContent = T('ch_found', { n: 0 });
    $('chIntro').textContent = n === 1 ? T('ch_intro') : T('ch_strategyTitle') + ': ' + [T('ch_s1'), T('ch_s2'), T('ch_s3'), T('ch_s4')].join(' ');
  }
  function bar(f) { $('chTimeBar').style.transform = `scaleX(${Math.max(0, f)})`; }
  function start() {
    if (!st || st.running) return;
    st.running = true; st.t0 = performance.now();
    $('chCover').hidden = true; $('chScene').classList.remove('veiled');
    $('chStage').focus({ preventScroll: true });
    if ($('chUntimed').checked) { $('chDone').hidden = false; $('chTimer').textContent = ''; return; }
    const tick = () => {
      if (!st || !st.running) return;
      const left = SECONDS - (performance.now() - st.t0) / 1000;
      bar(left / SECONDS); $('chTimer').textContent = T('ch_time', { s: Math.max(0, Math.ceil(left)) });
      if (left <= 0) return end();
      st.timer = requestAnimationFrame(tick);
    };
    st.timer = requestAnimationFrame(tick);
  }
  function stop() { if (st && st.timer) cancelAnimationFrame(st.timer); }

  /** One tap at (px, py) in percent of the scene. Each object scores once; repeated taps do nothing. */
  function tapAt(px, py) {
    if (!st || !st.running || st.ended) return null;
    const o = DG.challengeHit(st.scene.objects, st.found, px, py, .75);
    const y = py * .75;
    if (o) {
      st.found.add(o.id);
      $('chMarks').insertAdjacentHTML('beforeend', `<g class="ch-hit"><circle cx="${o.x}" cy="${o.y * .75}" r="${o.r}"/><path d="M${o.x - 1.4} ${o.y * .75} l1 1 l2 -2.2"/></g>`);
      $('chFound').textContent = T('ch_found', { n: st.found.size });
      $('chMsg').textContent = T('ch_hit', { what: DGI18n.catName(catOf(o.cat)) });
      if (st.found.size === st.scene.objects.length) end();
      return o.id;
    }
    // already found nearby?
    const near = st.scene.objects.find(x => st.found.has(x.id) && Math.hypot(px - x.x, (py - x.y) * .75) <= x.r + 2.5);
    $('chMarks').insertAdjacentHTML('beforeend', `<circle class="ch-miss" cx="${px.toFixed(1)}" cy="${y.toFixed(1)}" r="2"/>`);
    $('chMsg').textContent = near ? T('ch_already') : T('ch_miss');
    return null;
  }
  function onPointer(e) {
    if (!st || !st.running) return;
    const r = $('chStage').getBoundingClientRect();
    tapAt((e.clientX - r.left) / r.width * 100, (e.clientY - r.top) / r.height * 100);
  }
  function onKey(e) {
    if (!st || !st.running) return;
    const step = e.shiftKey ? 8 : 2.5, k = e.key;
    const mv = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[k];
    if (mv) {
      e.preventDefault();
      const rtl = document.documentElement.dir === 'rtl' && (k === 'ArrowLeft' || k === 'ArrowRight') ? -1 : 1;
      st.ret = [Math.max(0, Math.min(100, st.ret[0] + mv[0] * rtl)), Math.max(0, Math.min(100, st.ret[1] + mv[1]))];
      const ret = $('chRet'); ret.hidden = false; ret.style.left = st.ret[0] + '%'; ret.style.top = st.ret[1] + '%';
    } else if (k === 'Enter' || k === ' ') { e.preventDefault(); $('chRet').hidden = false; tapAt(st.ret[0], st.ret[1]); }
  }

  function end() {
    if (!st || st.ended) return;
    stop(); st.running = false; st.ended = true; bar(0); $('chDone').hidden = true; $('chRet').hidden = true;
    const sc = st.scene, score = DG.challengeScore(sc.objects, [...st.found]);
    // reveal what was missed, one after another
    const missed = sc.objects.filter(o => !st.found.has(o.id));
    $('chMarks').insertAdjacentHTML('beforeend', missed.map((o, i) => {
      const cy = o.y * .75, above = o.y > 20, lx = Math.max(10, Math.min(90, o.x));
      return `<g class="ch-reveal" style="animation-delay:${REDUCED() ? 0 : i * 180}ms"><circle cx="${o.x}" cy="${o.y * .75}" r="${o.r + .6}" pathLength="100"/>
        <text x="${lx}" y="${above ? cy - o.r - 1.4 : cy + o.r + 3.4}" text-anchor="middle">${esc(T('sh_' + o.cat))}</text></g>`;
    }).join(''));
    history.push(Object.assign({ n: st.n, scene: sc.id }, score));
    renderResult(score, missed);
  }
  function renderResult(score, missed) {
    const cats = [...new Set(missed.map(o => o.cat))].map(catOf).sort((a, b) => b.weight - a.weight).slice(0, 3);
    const why = missed.length ? `<h4>${esc(T('ch_why'))}</h4><ul class="ch-why">${cats.map(c => `<li><b>${esc(DGI18n.catName(c))}</b>: ${esc(DGI18n.rationale(c))}</li>`).join('')}</ul>` : `<p>${esc(T('ch_noneMissed'))}</p>`;
    let html = `<h3>${esc(T('ch_resultTitle', { n: st.n, f: score.found, t: score.total }))}</h3>
      <div class="facts ch-facts"><div><b>${score.found}</b><span>${esc(T('ch_r_found'))}</span></div><div><b>${score.missed}</b><span>${esc(T('ch_r_missed'))}</span></div>
      <div><b>${score.pct}%</b><span>${esc(T('ch_r_pct'))}</span></div><div><b>${score.weightPct}%</b><span>${esc(T('ch_r_w'))}</span></div>
      <div class="wide"><b>${score.highMissed} / ${score.highTotal}</b><span>${esc(T('ch_r_hi'))}</span></div></div>${why}`;
    if (history.length === 1) {
      html += `<div class="ch-strategy"><h4>${esc(T('ch_strategyTitle'))}</h4><ol><li>${esc(T('ch_s1'))}</li><li>${esc(T('ch_s2'))}</li><li>${esc(T('ch_s3'))}</li><li>${esc(T('ch_s4'))}</li></ol></div>
        <button class="btn primary" type="button" data-ch="round2">${esc(T('ch_round2'))}</button>`;
    } else {
      const a = history[history.length - 2], b = history[history.length - 1];
      html += `<div class="ch-compare"><h4>${esc(T('ch_compareTitle'))}</h4>
        <div class="ch-bars">${[a, b].map((h, i) => `<div><span>${i ? 2 : 1}</span><span class="track"><span class="fill ${i ? 'a' : 'b'}" style="width:${h.weightPct}%"></span></span><b>${h.found}/${h.total}</b></div>`).join('')}</div>
        <p>${esc(T('ch_compare', { f1: a.found, t1: a.total, w1: a.weightPct, f2: b.found, t2: b.total, w2: b.weightPct }))}</p>
        <p class="fine">${esc(T('ch_compareNote'))}</p></div>
        <button class="btn primary" type="button" data-ch="mission">${esc(T('ch_toMission'))}</button>
        <button class="btn ghost" type="button" data-ch="again">${esc(T('ch_again'))}</button>`;
    }
    html += `<p class="fine">${esc(T('ch_legend'))} ${esc(T('ch_eyebrow'))}.</p>`;
    $('chResult').innerHTML = html; $('chResult').hidden = false;
    const h = $('chResult').querySelector('h3'); if (h) { h.tabIndex = -1; setTimeout(() => h.focus({ preventScroll: false }), REDUCED() ? 0 : 400); }
  }
  function action(a) {
    if (a === 'round2') { setup(2); $('chStage').scrollIntoView({ block: 'center' }); $('chStart').focus(); }
    if (a === 'again') { history = []; setup(1); $('chStart').focus(); }
    if (a === 'mission') { stop(); if (root.__dgStartMission) root.__dgStartMission(); }
    if (a === 'close') { stop(); st = null; if (root.__dgGoHome) root.__dgGoHome(); }
  }
  function bind() {
    $('chStart').addEventListener('click', start);
    $('chDone').addEventListener('click', end);
    $('chStage').addEventListener('pointerdown', onPointer);
    $('chStage').addEventListener('keydown', onKey);
    document.addEventListener('click', e => { const t = e.target.closest('[data-ch]'); if (t) action(t.dataset.ch); });
    document.addEventListener('dg:lang', () => { if (st && !st.running && !st.ended) setup(st.n); });
  }
  root.DGChallenge = { open, bind, tapAt, end, start, get state() { return st; }, get history() { return history; }, SECONDS };
})(typeof window !== 'undefined' ? window : globalThis);
