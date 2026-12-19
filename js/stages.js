/*
 * DesertGuard v0.7 Guardian stages: mission choice (Quick / Full), the invisible fifth stop (downwind search),
 * the Last Lift, and shared "found later" counters. Rules live in js/logic.js (stageState, setFind, extraReasons);
 * this file only draws the cards and records what the user taps. It reads and writes the inspection through
 * the small hook object that js/app.js exposes as window.__dgApp.
 */
(function (root) {
  const $ = id => document.getElementById(id);
  const T = (k, v) => DGI18n.T(k, v);
  const TX = s => DGI18n.TX(s);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CFG = DG.CFG;
  const app = () => root.__dgApp;
  const cur = () => app() && app().cur;
  const ic = (n, c) => DGArt.icon(n, c);
  const cat = id => CFG.categories.find(c => c.id === id);
  const cname = id => DGI18n.catName(cat(id));
  const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const lifting = new Set();     // items mid-animation (purely visual)

  function stages() { const c = cur(); if (!c.stages) c.stages = {}; return c.stages; }
  function save() { app().saveDraft(); }
  function areasDone(c) { return DG.missingAreas(c).length === 0; }

  /* ---------- mission choice (step 1) ---------- */
  function renderMode() {
    const c = cur(), box = $('modeCard'); if (!box || !c) return;
    if (!c.mode) { box.hidden = true; return; }      // a mission started before v0.7: keeps the four-stop rules
    box.hidden = false;
    box.innerHTML = `<h3>${esc(T('lv_title'))}</h3><div class="mode-pick" role="radiogroup" aria-label="${esc(T('lv_title'))}">
      ${['full', 'quick'].map(m => `<label class="mode-opt ${c.mode === m ? 'on' : ''}"><input type="radio" name="dgmode" value="${m}" ${c.mode === m ? 'checked' : ''}>
        <span class="mode-ic">${ic(m === 'full' ? 'mission' : 'camera')}</span><span><b>${esc(T(m === 'full' ? 'lv_full' : 'lv_quick'))}</b><small>${esc(T(m === 'full' ? 'lv_fullSub' : 'lv_quickSub'))}</small></span></label>`).join('')}
      </div>`;
    document.querySelectorAll('#steps li[data-s="2"]').forEach(li => li.classList.toggle('skip', c.mode === 'quick'));
  }

  /* ---------- shared "found later" counters ---------- */
  function findsWidget(stage, cats) {
    const c = cur(), f = c.finds || [];
    const get = (id, removed) => DG.cleanFinds(f).filter(x => x.stage === stage && x.cat === id && x.removed === removed).reduce((a, x) => a + x.n, 0);
    const btn = (id, removed, d, n) => `<button type="button" class="fb" data-find="${stage}|${id}|${removed ? 1 : 0}|${d}" aria-label="${esc(T(d > 0 ? 'f_add' : 'f_sub', { what: cname(id) }))} (${esc(T(removed ? 'f_pickedUp' : 'f_still'))})" ${d < 0 && !n ? 'disabled' : ''}>${d > 0 ? '+' : '−'}</button>`;
    const rows = cats.map(id => {
      const a = get(id, true), b = get(id, false), w = cat(id).weight;
      return `<div class="f-row ${a + b ? 'has' : ''}"><span class="f-cat w${w >= 8 ? 'hi' : w >= 5 ? 'mid' : 'lo'}">${ic(id)}<span>${esc(cname(id))}</span></span>
        <span class="f-ctr"><small>${esc(T('f_pickedUp'))}</small>${btn(id, true, -1, a)}<b aria-live="polite">${a}</b>${btn(id, true, 1, a)}</span>
        <span class="f-ctr still"><small>${esc(T('f_still'))}</small>${btn(id, false, -1, b)}<b aria-live="polite">${b}</b>${btn(id, false, 1, b)}</span></div>`;
    }).join('');
    return `<div class="finds" data-finds="${stage}">${rows}<p class="fine">${esc(T('f_note'))}</p></div>`;
  }
  function bumpFind(stage, id, removed, d) {
    const c = cur(); const now = DG.cleanFinds(c.finds).filter(x => x.stage === stage && x.cat === id && x.removed === removed).reduce((a, x) => a + x.n, 0);
    c.finds = DG.setFind(c.finds, stage, id, removed, Math.max(0, now + d));
    if (d > 0 && app().setEvent) app().setEvent({ type: 'add', cat: id });
    save(); renderStage(stage); app().updateRaml();
  }

  /* ---------- the invisible fifth stop ---------- */
  function fifthWind() {
    const s = stages().fifth || {};
    if (s.wind) return s.wind;
    const w = app().windDirNow;
    return w ? { fromDeg: w.fromDeg, source: 'forecast', at: w.at, stale: !!w.stale, place: w.place, fetchedAt: w.fetchedAt } : null;
  }
  function fifthAvailable(c) { return c && c.mode === 'full' && areasDone(c); }
  /** Map overlay for the fifth stop: returns { cls, html } that app.js adds to the mission map. */
  function mapExtra(c) {
    if (!fifthAvailable(c) || !stages().fifth) return null;
    const w = fifthWind(), d = w && w.fromDeg != null ? DG.windDir(w.fromDeg) : null;
    const st = DG.stageState(c, 'fifth');
    let html = '';
    if (d) html += DGArt2.windLayer(d.towardDeg, { still: REDUCED() });
    const pos = d ? DGArt2.fifthPos(d.towardDeg) : [180, 110];
    const label = d ? T('w_mapLabel', { toward: T('dir_' + d.toward) }) : T('w_title');
    html += `<button type="button" class="mk mk5 ${st ? 'done' : 'current'}" data-mk5="1" style="left:${(pos[0] / 360 * 100).toFixed(2)}%;top:${(pos[1] / 440 * 100).toFixed(2)}%" aria-label="${esc(label)}">
      <span class="pin">${st ? ic('check') : '5'}</span><span class="tag">${esc(T('w_tag'))}<small>${esc(d ? T('dir_' + d.toward) : T('w_unknown'))}</small></span></button>`;
    return { cls: 'expanded', html };
  }
  const REDUCED = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  function openFifthIfReady() {
    const c = cur(); if (!fifthAvailable(c)) return false;
    const s = stages();
    if (!s.fifth) { s.fifth = { opened: new Date().toISOString() }; app().setEvent({ type: 'line', key: 'fifth-wait', mood: 'think', textKey: 'w_raml' }); save(); return true; }
    return false;
  }
  function renderFifth() {
    const c = cur(), box = $('fifthCard'); if (!box) return;
    const show = fifthAvailable(c) && !app().activeArea;
    box.hidden = !show; if (!show) return;
    openFifthIfReady();
    const s = stages().fifth, st = DG.stageState(c, 'fifth');
    const w = fifthWind(), d = w && w.fromDeg != null ? DG.windDir(w.fromDeg) : null;
    let src = '';
    if (d && w.source === 'forecast') src = T('w_source_forecast', { place: w.place || CFG.forecastPoint.name, from: T('dir_' + d.from), fromDeg: d.fromDeg, toward: T('dir_' + d.toward) });
    else if (d && w.source === 'location') src = T('w_source_location', { from: T('dir_' + d.from), fromDeg: d.fromDeg, toward: T('dir_' + d.toward) });
    else if (d) src = T('w_source_manual', { from: T('dir_' + d.from), toward: T('dir_' + d.toward) });
    else if (w && w.unknown) src = T('w_unknownHelp');
    else src = T('w_noforecast');
    const stale = d && w.source === 'forecast' && w.stale ? `<p class="warn-note">${esc(T('w_stale', { when: app().fmtDate(w.fetchedAt) }))}</p>` : '';
    const pickFrom = d ? d.from : (w && w.unknown ? 'X' : '');
    const picker = `<fieldset class="wind-pick"><legend>${esc(T('w_pick'))}</legend><div class="dirs">
      ${DIRS.map(k => `<button type="button" class="dir ${pickFrom === k ? 'on' : ''}" data-wfrom="${k}" aria-pressed="${pickFrom === k}">${esc(T('dir_' + k))}</button>`).join('')}
      <button type="button" class="dir wide ${pickFrom === 'X' ? 'on' : ''}" data-wfrom="X" aria-pressed="${pickFrom === 'X'}">${esc(T('w_unknown'))}</button></div>
      ${navigator.geolocation ? `<button type="button" class="linkbtn" id="wLoc">${esc(T('w_useLoc'))}</button>` : ''}<p class="fine" id="wLocMsg" role="status"></p></fieldset>`;
    const look = CFG.fifthStop.lookFor.map(id => `<span>${ic(id)}${esc(cname(id))}</span>`).join('');
    const status = st === 'done' ? `<span class="area-state ok">${ic('check')}${esc(T('w_doneS'))}</span>` : st === 'skipped' ? `<span class="area-state ok">${esc(T('w_skippedS', { why: TX(s.reason) }))}</span>` : '';
    box.innerHTML = `<span class="eyebrow">${esc(T('w_eyebrow'))}</span><h3>${esc(T('w_title'))}</h3>
      <div class="w-hero">${d ? DGArt2.compass(d.towardDeg, 'big') : ''}<p class="w-src">${esc(src)}</p></div>${stale}
      <p>${esc(d ? T('w_help') : T('w_helpNoDir'))}</p>
      <p class="safety-note">${ic('alert')}<span>${esc(T('w_safety'))}</span></p>
      ${picker}
      <p class="fine">${esc(T('w_look'))}</p><div class="look">${look}</div>
      <h4>${esc(T('w_found'))}</h4>${findsWidget('fifth', CFG.fifthStop.lookFor)}
      ${status}
      <div class="row stage-actions"><button type="button" class="btn primary" data-fifth="done">${ic('check')}${esc(T('w_searched'))}</button>
        <button type="button" class="btn ghost" data-fifth="skip" aria-expanded="${!!(s.skipOpen)}">${esc(T('w_skip'))}</button></div>
      <div class="skip-box" ${s.skipOpen ? '' : 'hidden'}><label class="lbl" for="wSkipWhy">${esc(T('w_skipWhy'))}</label>
        <select id="wSkipWhy"><option value="">${esc(T('w_choose'))}</option>${CFG.fifthStop.skipReasons.map(r => `<option value="${esc(r)}" ${s.reason === r ? 'selected' : ''}>${esc(TX(r))}</option>`).join('')}</select>
        <button type="button" class="btn small ghost" data-fifth="skipok">${esc(T('w_skipOk'))}</button></div>
      <div class="block" id="fifthBlock" role="alert"></div>`;
  }
  function setWindFrom(k) {
    const s = stages().fifth || (stages().fifth = {});
    if (k === 'X') s.wind = { unknown: true, source: 'manual', fromDeg: null };
    else s.wind = { fromDeg: DIRS.indexOf(k) * 45, source: 'manual', at: new Date().toISOString() };
    save(); renderFifth(); app().renderMap();
  }
  async function windFromLocation() {
    const msg = $('wLocMsg'); msg.textContent = T('w_locAsk');
    const r = await app().gps();
    if (!r.ok) { msg.textContent = T('w_locFail'); return; }
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${r.lat}&longitude=${r.lon}&hourly=wind_speed_10m,wind_gusts_10m,wind_direction_10m&forecast_days=1&timezone=Asia%2FDubai&wind_speed_unit=kmh`;
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 10000);
      const res = await fetch(url, { signal: ctl.signal }); clearTimeout(t);
      const cw = DG.currentWind(await res.json(), Date.now());
      if (!cw) throw new Error('no hour');
      stages().fifth.wind = { fromDeg: cw.fromDeg, source: 'location', at: cw.at };
      save(); renderFifth(); app().renderMap();
    } catch (e) { msg.textContent = T('w_locFail'); }
  }
  function fifthAction(a) {
    const s = stages().fifth || (stages().fifth = {});
    if (a === 'done') { s.done = true; s.skipped = false; s.reason = ''; s.skipOpen = false; s.at = new Date().toISOString(); s.windUsed = fifthWind(); app().setEvent({ type: 'line', key: 'fifth-done', mood: 'happy', textKey: 'w_ramlDone' }); }
    if (a === 'skip') { s.skipOpen = !s.skipOpen; }
    if (a === 'skipok') {
      const why = $('wSkipWhy').value;
      if (!why) { app().showBlock('fifthBlock', [T('w_skipNeed')]); return; }
      s.skipped = true; s.done = false; s.reason = why; s.skipOpen = false; s.windUsed = fifthWind();
    }
    save(); renderAll(); app().renderMap(); app().updateRaml();
    if (a !== 'skip' && DG.stageState(cur(), 'fifth')) { const l = $('liftCard'); if (l && !l.hidden) l.scrollIntoView({ block: 'start', behavior: REDUCED() ? 'auto' : 'smooth' }); }
  }

  /* ---------- the Last Lift ---------- */
  function liftAvailable(c) { return fifthAvailable(c) && !!DG.stageState(c, 'fifth'); }
  function renderLift() {
    const c = cur(), box = $('liftCard'); if (!box) return;
    const show = liftAvailable(c) && !app().activeArea;
    box.hidden = !show; if (!show) return;
    const s = stages().lift || (stages().lift = { items: {} }), it = s.items || (s.items = {});
    const done = DG.stageState(c, 'lift') === 'done';
    const rows = CFG.lastLift.items.map(x => {
      const v = it[x.id] || '';
      return `<div class="lift-row ${v}" data-liftrow="${x.id}"><b>${esc(TX(x.en))}</b>
        ${v ? `<span class="lift-st">${v === 'checked' ? ic('check') + esc(T('lift_checked')) : esc(T('lift_unused'))}</span><button type="button" class="linkbtn" data-lift="${x.id}|undo">${esc(T('lift_undo'))}</button>`
            : `<button type="button" class="btn small primary" data-lift="${x.id}|checked">${esc(T('lift_lift'))}</button><button type="button" class="btn small ghost" data-lift="${x.id}|unused">${esc(T('lift_unused'))}</button>`}</div>`;
    }).join('');
    box.innerHTML = `<span class="eyebrow">${esc(T('lift_eyebrow'))}</span><h3>${esc(T('lift_title'))}</h3>
      <p>${esc(T('lift_help'))}</p>
      <div class="lift-stage">${DGArt2.liftScene(it, lifting)}${CFG.lastLift.items.map(x => { const L = DGArt2.LIFT[x.id];
        return `<button type="button" class="lift-hit" data-lift="${x.id}|checked" style="left:${((L.x - L.w / 2) / 400 * 100).toFixed(1)}%;top:${((L.y - L.h / 2) / 300 * 100).toFixed(1)}%;width:${(L.w / 400 * 100).toFixed(1)}%;height:${(L.h / 300 * 100).toFixed(1)}%" aria-label="${esc(T('lift_lift') + ': ' + TX(x.en))}" ${it[x.id] ? 'tabindex="-1"' : ''}></button>`; }).join('')}</div>
      <p class="fine">${esc(T('lift_example'))}</p>
      <div class="lift-list">${rows}</div>
      <h4>${esc(T('lift_found'))}</h4>${findsWidget('lift', CFG.lastLift.lookFor)}
      <span class="area-state ${done ? 'ok' : 'no'}">${done ? ic('check') + esc(T('lift_done')) : esc(T('lift_need'))}</span>`;
  }
  function liftAction(id, v) {
    const s = stages().lift || (stages().lift = { items: {} }); s.items = s.items || {};
    if (v === 'undo') delete s.items[id]; else s.items[id] = v;
    if (v === 'checked') { lifting.add(id); setTimeout(() => lifting.delete(id), 1200); }
    const done = DG.stageState(cur(), 'lift') === 'done';
    if (done) app().setEvent({ type: 'line', key: 'lift-done', mood: 'happy', textKey: 'lift_ramlDone' });
    else if (v === 'checked') app().setEvent({ type: 'line', key: 'lift-' + id, mood: 'think', textKey: 'lift_ramlLook' });
    save(); renderLift(); app().updateRaml();
  }

  /** Reasons that block leaving step 2 in a Full Guardian mission (same rule as the final evaluation). */
  function reasonsS2() {
    const c = cur(); if (!c || c.mode !== 'full' || !areasDone(c)) return [];
    const r = [];
    if (!DG.stageState(c, 'fifth')) r.push(T('w_need'));
    if (!DG.stageState(c, 'lift')) r.push(T('lift_need'));
    return r;
  }

  function renderStage(stage) { if (stage === 'fifth') renderFifth(); else if (stage === 'lift') renderLift(); else if (root.DGStagesExtra && DGStagesExtra.render) DGStagesExtra.render(stage); }
  function renderAll() { if (!cur()) return; renderMode(); renderFifth(); renderLift(); if (root.DGStagesExtra && DGStagesExtra.renderAll) DGStagesExtra.renderAll(); }

  function bind() {
    document.addEventListener('click', e => {
      if (!cur()) return;
      const f = e.target.closest('[data-find]');
      if (f) { const [st, id, rm, d] = f.dataset.find.split('|'); bumpFind(st, id, rm === '1', +d); const again = document.querySelector(`[data-find="${f.dataset.find}"]`); if (again && !again.disabled) again.focus(); return; }
      const w = e.target.closest('[data-wfrom]'); if (w) { setWindFrom(w.dataset.wfrom); return; }
      const fa = e.target.closest('[data-fifth]'); if (fa) { fifthAction(fa.dataset.fifth); return; }
      const l = e.target.closest('[data-lift]'); if (l) { const [id, v] = l.dataset.lift.split('|'); liftAction(id, v); const nx = document.querySelector(`[data-liftrow="${id}"] button`); if (nx) nx.focus(); return; }
      const m5 = e.target.closest('[data-mk5]'); if (m5) { const b = $('fifthCard'); if (b) { b.scrollIntoView({ block: 'start' }); const h = b.querySelector('h3'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } return; }
      if (e.target.id === 'wLoc') windFromLocation();
    });
    document.addEventListener('change', e => {
      if (e.target.name === 'dgmode' && cur()) { cur().mode = e.target.value; save(); renderMode(); app().updateRaml(); }
    });
  }

  root.DGStages = { bind, renderAll, renderMode, renderFifth, renderLift, renderStage, mapExtra, reasonsS2, findsWidget, openFifthIfReady };
})(typeof window !== 'undefined' ? window : globalThis);
