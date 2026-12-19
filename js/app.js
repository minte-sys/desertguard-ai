/* DesertGuard AI: user interface. Rules live in js/logic.js; storage in js/store.js. */
(function () {
  'use strict';
  const CFG = DG.CFG;
  const $ = id => document.getElementById(id);
  const T = (k, v) => DGI18n.T(k, v);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = iso => { try { return new Date(iso).toLocaleString(DGI18n.lang === 'ar' ? 'ar-AE-u-nu-latn' : 'en-GB', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Dubai' }); } catch (e) { return iso; } };
  const newId = p => p + '-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  const FORECAST = CFG.forecastPoint;

  let cur = null;          // inspection in progress
  let viewing = null;      // finished record being shown
  let recordReady = false;
  let legacyReady = false;
  let reportLoc = null;
  let activeArea = null;   // mission stop whose task panel is open (step 2)
  let justDone = null;     // mission stop just completed (for the stamp animation)
  let ramlEvent = null;    // last recorded action Raml reacts to
  let windNow = null;
  let windDirNow = null;  // { fromDeg, towardDeg, from, toward, stale, ... } for the current forecast hour      // { level, stale } from the last forecast shown
  let currentView = 'home';
  const ic = (n, c) => DGArt.icon(n, c);
  const REDUCED = () => !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const buzz = p => { try { const ua = navigator.userActivation; if (!REDUCED() && navigator.vibrate && (!ua || ua.hasBeenActive)) navigator.vibrate(p); } catch (e) {} };
  const HIGH = 8;
  const HI_NOTE = { bag: 'main material in camel stomach plastic masses (2021 study).', rope: 'found with bags in those masses; can also tangle legs.', glass: 'cuts paws, hooves and feet; sand hides it.' };          // weight at or above which a category is a high-priority wildlife hazard

  /* ---------------- helpers ---------------- */
  function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 3200); }
  function showBlock(id, reasons) {
    const el = $(id);
    if (!reasons || !reasons.length) { el.innerHTML = ''; return; }
    el.innerHTML = 'You can’t continue yet:<ul>' + reasons.map(r => '<li>' + esc(r) + '</li>').join('') + '</ul>';
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  /* ---------------- navigation ---------------- */
  function go(view) {
    if (window.DGReplay && DGReplay.open) DGReplay.close(true); // leaving the page ends any replay or finale
    ['home', 'check', 'reports', 'history', 'challenge'].forEach(v => {
      $('v-' + v).hidden = v !== view;
      const n = $('n-' + v); if (n) n.setAttribute('aria-current', v === view ? 'page' : 'false');
    });
    if (view === 'home') renderHome();
    if (view === 'reports') renderReports();
    if (view === 'history') { renderHistory(); renderHome(); }
    currentView = view; updateRaml();
    window.scrollTo(0, 0);
  }
  function step(n) {
    [1, 2, 3, 4].forEach(i => { $('s' + i).hidden = i !== n; });
    document.querySelectorAll('#steps li').forEach(li => { const s = +li.dataset.s; li.classList.toggle('on', s === n); li.classList.toggle('done', s < n); });
    if (cur) { cur.step = n; saveDraft(); }
    ramlEvent = null;
    if (n !== 2) activeArea = null;
    if (n === 2) renderAreas();
    if (n === 3) { renderAfterRef(); renderScene(); }
    const hz = $('hazardCard'), slot = document.querySelector(`[data-hzslot="${n}"]`); if (hz && slot && hz.parentNode !== slot) slot.appendChild(hz);
    if (window.DGStages) DGStages.renderAll();
    updateRaml();
    window.scrollTo(0, 0);
  }

  /* ---------------- draft ---------------- */
  let draftTimer = null;
  function saveDraft() { clearTimeout(draftTimer); draftTimer = setTimeout(async () => {
    if (!cur || cur.finished) return;
    const r = await DGStore.put('kv', { id: 'draft', value: cur });
    if (!r.ok) { const b = $('storageBanner'); b.hidden = false; b.textContent = 'Could not save your unfinished checkout on this phone: ' + r.error + ' Keep this page open until you finish.'; }
  }, 300); }
  async function clearDraft() { clearTimeout(draftTimer); await DGStore.del('kv', 'draft'); }

  function blankInspection() {
    return {
      id: newId('DG'), started: new Date().toISOString(), finished: null, step: 1, demo: false,
      photos: { before: null, after: null }, areaPhotos: {},
      before: DG.cleanCounts({}), after: DG.cleanCounts({}),
      reviewedBefore: false, reviewedAfter: false, areas: {}, fire: null, canister: null,
      location: null, locationConsent: false, countingMethod: 'manual',
      exportedAt: null, sharedAt: null,
      mode: 'full', stages: {}, finds: [], appVersion: '0.7'
    };
  }

  function startCheck(resume) {
    cur = resume || blankInspection();
    viewing = null; activeArea = null; justDone = null; ramlEvent = null;
    $('legacyCard').hidden = true;
    // reset UI from state
    setPhotoUI('before', cur.photos.before); setPhotoUI('after', cur.photos.after);
    $('revBefore').checked = !!cur.reviewedBefore; $('revAfter').checked = !!cur.reviewedAfter;
    document.querySelectorAll('input[name=fire]').forEach(r => { r.checked = r.value === cur.fire; });
    document.querySelectorAll('input[name=canister]').forEach(r => { r.checked = r.value === cur.canister; });
    // records from the earlier version stored areas as true/false; they no longer count as evidence
    for (const k of Object.keys(cur.areas || {})) if (typeof cur.areas[k] !== 'object') delete cur.areas[k];
    $('locConsent').checked = !!cur.locationConsent; $('locBox').hidden = !cur.locationConsent;
    $('locStatus').textContent = cur.location ? 'Location: ' + cur.location.label : 'No location yet.';
    ['s1Block', 's2Block', 's3Block'].forEach(b => showBlock(b, null));
    $('btnDownload').disabled = true; $('btnShare').disabled = true; recordReady = false; $('aiOut').textContent = ''; $('privOk').checked = false;
    DGStagesExtra.resetForNew(); renderCats('before'); renderCats('after'); renderAreas(); DGStages.renderAll();
    go('check'); step(Math.min(cur.step || 1, 3));
  }

  /* ---------------- photos ---------------- */
  function loadPhoto(file) {
    return new Promise(resolve => {
      if (!file) return resolve({ ok: false, error: 'No file was selected.' });
      if (file.type && !/^image\//.test(file.type)) return resolve({ ok: false, error: 'That file is not an image. Choose a photo.' });
      const url = URL.createObjectURL(file);
      const img = new Image();
      const timer = setTimeout(() => { URL.revokeObjectURL(url); resolve({ ok: false, error: 'The photo took too long to open. Try again.' }); }, 20000);
      img.onload = () => {
        clearTimeout(timer);
        try {
          if (!img.naturalWidth || !img.naturalHeight) throw new Error('empty image');
          const max = 640, k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
          const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
          const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height);
          const dataUrl = c.toDataURL('image/jpeg', 0.72);
          // quality stats on a small grayscale copy
          const sw = 160, sh = Math.max(1, Math.round(160 * c.height / c.width));
          const s = document.createElement('canvas'); s.width = sw; s.height = sh; const sg = s.getContext('2d'); sg.drawImage(c, 0, 0, sw, sh);
          const px = sg.getImageData(0, 0, sw, sh).data; const gray = new Uint8Array(sw * sh);
          for (let i = 0; i < gray.length; i++) gray[i] = (px[i * 4] * 299 + px[i * 4 + 1] * 587 + px[i * 4 + 2] * 114) / 1000;
          const stats = DG.photoStats(gray, sw, sh);
          const h = document.createElement('canvas'); h.width = 8; h.height = 8; const hg = h.getContext('2d'); hg.drawImage(c, 0, 0, 8, 8);
          const hp = hg.getImageData(0, 0, 8, 8).data; const g8 = new Uint8Array(64);
          for (let i = 0; i < 64; i++) g8[i] = (hp[i * 4] * 299 + hp[i * 4 + 1] * 587 + hp[i * 4 + 2] * 114) / 1000;
          URL.revokeObjectURL(url);
          resolve({ ok: true, dataUrl, w: c.width, h: c.height, stats: { mean: Math.round(stats.mean), blurVar: Math.round(stats.blurVar) }, hash: DG.aHash(g8), warnings: DG.photoWarnings(stats), takenAt: new Date().toISOString(), fileTime: file.lastModified ? new Date(file.lastModified).toISOString() : null });
        } catch (e) { URL.revokeObjectURL(url); resolve({ ok: false, error: 'The photo could not be processed. Try another photo.' }); }
      };
      img.onerror = () => { clearTimeout(timer); URL.revokeObjectURL(url); resolve({ ok: false, error: 'This photo could not be opened (unsupported format?). Try again or choose another photo.' }); };
      img.src = url;
    });
  }
  function setPhotoUI(which, ph) {
    const box = $(which === 'before' ? 'pBefore' : 'pAfter'), msg = $(which === 'before' ? 'pBeforeMsg' : 'pAfterMsg');
    if (ph && ph.ok) {
      box.style.backgroundImage = `url(${ph.dataUrl})`; box.classList.add('has');
      box.querySelector('.ph-txt').innerHTML = ic('camera') + 'Tap to retake';
      const warn = ph.warnings.slice();
      if (which === 'after' && cur && cur.photos.before) { const sw = DG.sceneWarning(cur.photos.before.hash, ph.hash); if (sw) warn.push(sw); }
      msg.innerHTML = '<span class="ok">Photo saved.</span>' + warn.map(w => '<br><span class="warn">Check: ' + esc(w) + '</span>').join('');
    } else {
      box.style.backgroundImage = ''; box.classList.remove('has');
      box.querySelector('.ph-txt').textContent = which === 'before' ? 'Tap to take or choose the “before” photo' : 'Tap to take or choose the “after” photo';
      msg.innerHTML = ph && ph.error ? '<span class="err">' + esc(ph.error) + '</span>' : '';
    }
  }
  async function onPhotoInput(e) {
    const input = e.target, which = input.dataset.photo, area = input.dataset.area;
    const file = input.files && input.files[0];
    input.value = '';
    if (!cur) return;
    if (area) {
      const msg = $('am-' + area); msg.textContent = 'Opening photo…';
      const ph = await loadPhoto(file);
      if (ph.ok) { cur.areaPhotos[area] = ph; } else { delete cur.areaPhotos[area]; }
      renderAreas(); updateRaml(); if (!ph.ok) $('am-' + area).innerHTML = '<span class="err">' + esc(ph.error) + '</span>';
      saveDraft(); return;
    }
    $(which === 'before' ? 'pBeforeMsg' : 'pAfterMsg').textContent = 'Opening photo…';
    const ph = await loadPhoto(file);
    cur.photos[which] = ph.ok ? ph : null;
    setPhotoUI(which, ph); saveDraft();
    if (which === 'before') renderAfterRef();
    if (window.DGStagesExtra) DGStagesExtra.renderHazard();
  }
  /** Step 3: show the before photo as a framing reference for a comparable after photo. */
  function renderAfterRef() {
    const ph = cur && cur.photos.before;
    $('afterRef').hidden = !(ph && ph.ok);
    $('afterRefImg').style.backgroundImage = ph && ph.ok ? `url(${ph.dataUrl})` : '';
    $('btnGuide').hidden = !(ph && ph.ok && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
  }

  /* ---------------- v0.6 camera line-up guide (after photo) ----------------
   * Live camera with the before photo faintly on top, so the after photo matches the before
   * photo's spot and angle. The camera stream stays on the phone and stops when the guide closes.
   * The captured frame goes through the same loadPhoto() path as a normal photo, so every check
   * (quality, scene similarity) still applies. If the camera is unavailable or refused, the
   * normal photo button still works. */
  let guideStream = null;
  function stopGuide() {
    if (guideStream) { guideStream.getTracks().forEach(tr => tr.stop()); guideStream = null; }
    const v = $('guideVideo'); if (v) v.srcObject = null;
  }
  function closeGuide() { stopGuide(); const d = $('guideDlg'); if (d.open) d.close(); }
  async function openGuide() {
    const ph = cur && cur.photos.before; if (!(ph && ph.ok)) return;
    const d = $('guideDlg'), msg = $('guideMsg'), shoot = $('guideShoot');
    $('guideGhost').style.backgroundImage = `url(${ph.dataUrl})`;
    $('guideGhost').style.opacity = $('guideFade').value / 100;
    shoot.disabled = true; msg.textContent = 'Starting the camera…';
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    try {
      guideStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
      const v = $('guideVideo'); v.srcObject = guideStream; await v.play().catch(() => {});
      msg.textContent = ''; shoot.disabled = false;
    } catch (e) {
      stopGuide();
      msg.innerHTML = '<span class="err">The camera could not start (permission refused or not available). Close this and use “Tap to take the after photo” instead.</span>';
    }
  }
  async function shootGuide() {
    const v = $('guideVideo'); if (!guideStream || !v.videoWidth) return;
    const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext('2d').drawImage(v, 0, 0);   // the camera frame only: the guide is not drawn into the photo
    const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.9));
    closeGuide();
    if (!blob || !cur) return;
    $('pAfterMsg').textContent = 'Opening photo…';
    const res = await loadPhoto(new File([blob], 'after.jpg', { type: 'image/jpeg', lastModified: Date.now() }));
    cur.photos.after = res.ok ? res : null;
    setPhotoUI('after', res); saveDraft(); if (window.DGStagesExtra) DGStagesExtra.renderHazard();
  }

  /* ---------------- counts ---------------- */
  /** Colour per category for the hazard bar (highest hazard = darkest terracotta). */
  const CAT_COL = { bag: '#6F4329', rope: '#7E4B2C', glass: '#8B5836', wrap: '#9C6740', foam: '#A9774B', cap: '#B07D4F', peg: '#B8875A', can: '#C29A62', bottle: '#CDA972', tray: '#D3B27F', coal: '#4A443B', food: '#7E8C5A', butt: '#9A8F80' };
  function renderChi(which) {
    const counts = cur[which], raw = DG.chi(counts), n = DG.totalItems(counts), c = DG.cleanCounts(counts);
    const el = $(which === 'before' ? 'chiBefore' : 'chiAfter');
    const parts = CFG.categories.filter(k => c[k.id] > 0).map(k => ({ id: k.id, en: k.en, v: c[k.id] * k.weight }));
    if (which === 'before') {
      const scale = Math.max(raw, 100);
      el.innerHTML = `<div class="chi-top"><span class="big">${raw}</span><span class="lab"><b>Camel Hazard Index</b> before cleanup · ${n} item${n === 1 ? '' : 's'} counted</span></div>
        <div class="chi-bar" role="img" aria-label="Hazard index made up of ${parts.length} categories">${parts.map(p => `<i style="width:${(p.v / scale * 100).toFixed(2)}%;background:${CAT_COL[p.id]}" title="${esc(p.en)}: ${p.v}"></i>`).join('')}</div>
        ${parts.length ? `<div class="chi-legend">${parts.map(p => `<span style="--c:${CAT_COL[p.id]}">${esc(p.en)} ${p.v}</span>`).join('')}</div>` : ''}
        <p class="chi-note">Sum of count × provisional weight. Not capped${raw > 100 ? ': the bar is rescaled above 100' : ''}. A way to decide what to pick up first, not a prediction of harm.</p>`;
    } else {
      const b = DG.chi(cur.before), scale = Math.max(b, raw, 1), red = DG.reduction(b, raw);
      el.innerHTML = `<div class="chi-top"><span class="big">${raw}</span><span class="lab"><b>Camel Hazard Index</b> still on the ground · ${n} item${n === 1 ? '' : 's'}</span></div>
        <div class="chi-row"><span>Before</span><span class="track"><span class="fill b" style="display:block;width:${(b / scale * 100).toFixed(2)}%"></span></span><b>${b}</b></div>
        <div class="chi-row"><span>Now</span><span class="track"><span class="fill a" style="display:block;width:${(raw / scale * 100).toFixed(2)}%"></span></span><b>${raw}</b></div>
        <p class="chi-note">Change: ${red.abs < 0 ? '+' + (-red.abs) : '−' + red.abs} (${esc(DG.pctText(red))}). Uncapped, provisional; not a prediction of harm.</p>`;
    }
  }
  function renderCats(which) {
    const el = $(which === 'before' ? 'catsBefore' : 'catsAfter');
    const ai = new Set(((cur && cur.aiConfirmed) || []).map(x => x.category).concat(((cur && cur.ai && cur.ai.suggestions) || []).filter(x => x.state === 'accepted' || x.state === 'corrected').map(x => x.cat)));
    el.innerHTML = CFG.categories.map(c => {
      const hi = c.weight >= HIGH, v = cur[which][c.id];
      return `<div class="cat ${hi ? 'hi' : ''} ${v ? 'has' : ''}" data-cat="${which}:${c.id}"><span class="cat-ic">${ic(c.id)}</span>
      <div class="nm">${esc(c.en)}<span class="w" title="Provisional hazard weight">×${c.weight}</span>${which === 'before' && ai.has(c.id) ? '<span class="src" title="Includes an AI suggestion that you confirmed">AI-confirmed</span>' : ''}
        <small dir="rtl" lang="ar">${esc(c.ar)}</small>${hi ? `<span class="hi-note">High wildlife hazard: ${esc(HI_NOTE[c.id] || '')}</span>` : ''}</div>
      <div class="ctr">${which === 'after' ? `<button type="button" data-zero="${c.id}" aria-label="Set ${esc(c.en)} to zero" title="All removed">0</button>` : ''}
        <button type="button" data-bump="${which}:${c.id}:-1" aria-label="Fewer ${esc(c.en)}">−</button>
        <output id="${which}_${c.id}" aria-live="polite">${v}</output>
        <button type="button" data-bump="${which}:${c.id}:1" aria-label="More ${esc(c.en)}">+</button></div></div>`;
    }).join('');
    renderChi(which);
  }
  function bump(which, id, d) {
    const prev = cur[which][id] || 0;
    let v = Math.max(0, Math.min(999, prev + d));
    // a "before" count can't go below the markers placed on the photo for that type (hazard view)
    const mk = which === 'before' && cur.markers ? cur.markers.filter(m => m.cat === id).length : 0;
    if (v < mk) { v = mk; if (prev === mk) toast(T('hv_minMarkers', { n: mk })); }
    cur[which][id] = v; const out = $(which + '_' + id); out.textContent = v; renderChi(which); saveDraft();
    if (v !== prev) { out.classList.remove('pop'); void out.offsetWidth; out.classList.add('pop'); }
    const row = document.querySelector(`[data-cat="${which}:${id}"]`); if (row) row.classList.toggle('has', v > 0);
    if (which === 'before' && v > prev) ramlEvent = { type: 'add', cat: id };
    if (which === 'after' && v === 0 && prev > 0) ramlEvent = { type: 'cleared', cat: id };
    if (which === 'after') renderScene();
    if (window.DGStagesExtra && (which === 'after' || mk)) { DGStagesExtra.renderHazard(); if (which === 'after') DGStagesExtra.renderEyes(); }
    updateRaml();
  }

  /* ---------------- recovery scene (illustration of the recorded counts only) ---------------- */
  // Fixed pseudo-random spots so the same counts always draw the same picture.
  const SPOTS = Array.from({ length: 24 }, (_, i) => [20 + ((i * 73) % 330), 96 + ((i * 37) % 52)]);
  function renderScene() {
    const el = $('scene'); if (!el || !cur) return;
    const b = DG.cleanCounts(cur.before), a = DG.cleanCounts(cur.after);
    const items = []; // one marker per item recorded before (max 24), faded when it is no longer recorded after
    for (const c of CFG.categories.slice().sort((x, y) => y.weight - x.weight)) for (let i = 0; i < b[c.id]; i++) items.push({ id: c.id, gone: i >= a[c.id] });
    const shown = items.slice(0, SPOTS.length), extra = items.length - shown.length;
    el.innerHTML = `<svg viewBox="0 0 370 160"><rect width="370" height="160" fill="#F1DEBA"/><path d="M0 70 C80 50 160 56 230 70 C290 82 330 66 370 64 V160 H0 Z" fill="#DDBB86"/><path d="M0 110 C90 92 190 100 260 112 C310 120 350 112 370 108 V160 H0 Z" fill="#C29A62"/>
      ${shown.map((it, i) => `<g class="lit ${it.gone ? 'gone' : ''}" ${it.gone ? '' : `data-collect="${it.id}"`} transform="translate(${SPOTS[i][0]} ${SPOTS[i][1]}) scale(.8)" color="#5B3B24"><circle cx="12" cy="12" r="17" fill="transparent"/><path d="${DGArt.ICON[it.id]}" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>`).join('')}
      ${DGArt.ramlSvg(DG.totalItems(a) ? 'think' : 'happy', { cls: 'scene-raml', look: DG.totalItems(a) ? 'down' : null }).replace('<svg ', '<svg x="292" y="6" width="74" height="64" ')}
      ${items.length ? '' : '<text x="20" y="40" font-size="13" fill="#5A4F43">Nothing was recorded before cleanup.</text>'}${extra > 0 ? `<text x="20" y="150" font-size="12" fill="#29251F">+${extra} more item${extra === 1 ? '' : 's'} recorded</text>` : ''}</svg>`;
  }

  /* ---------------- areas ---------------- */
  function areaProgress() {
    const done = CFG.areas.filter(a => DG.areaState(cur, a.id)).length;
    $('areaBar').style.width = (done / CFG.areas.length * 100) + '%';
    $('areaCount').textContent = `${done} of ${CFG.areas.length} areas done`;
    renderMap();
  }
  /** Mission map: every marker state is read from DG.areaState (the validation rule), never from clicks. */
  function renderMap() {
    if (!cur) return;
    const order = CFG.areas.map(a => a.id), doneSet = new Set(order.filter(id => DG.areaState(cur, id)));
    const next = order.find(id => !doneSet.has(id));
    const mk = CFG.areas.map((a, i) => {
      const [x, y] = DGArt.MAP_POS[a.id], st = doneSet.has(a.id) ? 'done' : a.id === next ? 'current' : 'todo';
      const label = `Stop ${i + 1}: ${a.mission}, ${a.en}. ${st === 'done' ? (DG.areaState(cur, a.id) === 'na' ? 'Done, marked not applicable.' : 'Done, photo added.') : st === 'current' ? 'Next stop, not done yet.' : 'Not done yet.'}`;
      return `<button type="button" class="mk ${st} ${justDone === a.id ? 'just' : ''}" data-mk="${a.id}" style="left:${(x / 360 * 100).toFixed(2)}%;top:${(y / 440 * 100).toFixed(2)}%" aria-label="${esc(label)}">
        <span class="pin">${st === 'done' ? ic('check') : i + 1}</span><span class="tag">${esc(a.mission)}<small>${esc(a.en)}</small></span></button>`;
    }).join('');
    // Raml walks the trail to the stop you just completed; otherwise he waits at the last stop before the next one.
    let walker;
    if (justDone && !REDUCED()) walker = { along: justDone };
    else if (justDone) walker = { at: DGArt.MAP_POS[justDone] };
    else { const k = next ? order.indexOf(next) : order.length; walker = { at: k <= 0 ? DGArt.MAP_START : DGArt.MAP_POS[order[k - 1]] }; }
    const extra = window.DGStages ? DGStages.mapExtra(cur) : null;
    $('missionMap').classList.toggle('expanded', !!extra);
    const shownDone = new Set([...doneSet].filter(id => id !== justDone));
    $('missionMap').innerHTML = `<div class="map-inner">${DGScene.mapArt(order, shownDone, walker, { next }) + mk}</div>` + (extra ? extra.html : '');
    DGScene.decorateMap($('missionMap'), shownDone);
    if (justDone) { const id = justDone; requestAnimationFrame(() => requestAnimationFrame(() => { const t = document.querySelector(`[data-trail="${id}"]`); if (t) t.classList.add('on'); }));
      setTimeout(() => DGScene.decorateMap($('missionMap'), doneSet), REDUCED() ? 0 : 1300); justDone = null; }
  }
  function renderAreas() {
    const recorded = DG.cleanCounts(cur.before);
    $('areas').innerHTML = CFG.areas.map((a, i) => {
      const ph = cur.areaPhotos[a.id], na = cur.areas[a.id] && cur.areas[a.id].na, reason = na ? cur.areas[a.id].reason : '';
      const st = DG.areaState(cur, a.id);
      const look = (a.lookFor || []).map(id => { const c = CFG.categories.find(k => k.id === id); return `<span class="${recorded[id] ? 'rec' : ''}">${ic(id)}${esc(c.en)}${recorded[id] ? ` · ${recorded[id]} counted` : ''}</span>`; }).join('');
      return `<div class="card area area-panel ${st ? 'done' : ''}" data-area-card="${a.id}" ${activeArea === a.id ? '' : 'hidden'}>
        <button type="button" class="back" data-areaback="1">${ic('back')}Mission map</button>
        <span class="eyebrow">Stop ${i + 1} of ${CFG.areas.length} · ${esc(a.mission)}</span>
        <h3>${esc(a.en)}</h3>
        <p class="hint">${esc(a.hint)} Pick up everything you can see here, then photograph the area.</p>
        <p class="fine">Look for:</p><div class="look">${look}</div>
        <p class="fine">Highlighted items were counted in your survey. What is still on the ground is recorded at the final sweep.</p>
        <span class="area-state ${st ? 'ok' : 'no'}">${st === 'photo' ? 'Photo added' : st === 'na' ? 'Not applicable: ' + esc(reason) : 'Needs a photo, or “not applicable” with a reason'}</span>
        <label class="photo small ${ph ? 'has' : ''}" style="${ph ? `background-image:url(${ph.dataUrl})` : ''}" ${na ? 'hidden' : ''}>${ph ? '' : ic('camera')}<span class="ph-txt">${ph ? ic('camera') + 'Tap to retake' : 'Photo of this area (required)'}</span>
          <input type="file" accept="image/*" capture="environment" data-area="${a.id}" aria-label="Photo of ${esc(a.en)}"></label>
        <div class="msg" id="am-${a.id}">${ph ? '<span class="ok">Photo saved.</span>' + (ph.warnings.length ? ' <span class="warn">Check: ' + esc(ph.warnings[0]) + '</span>' : '') : ''}</div>
        <label class="check"><input type="checkbox" data-areana="${a.id}" ${na ? 'checked' : ''}> Not applicable</label>
        <div ${na ? '' : 'hidden'} id="nar-${a.id}"><label class="lbl" for="nas-${a.id}">Why?</label>
          <select id="nas-${a.id}" data-areareason="${a.id}"><option value="">Choose a reason</option>${CFG.areaNaReasons.map(r => `<option value="${esc(r)}" ${r === reason ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></div>
        <div class="block" id="ad-${a.id}" role="alert"></div>
        <button type="button" class="btn primary" data-areadone="${a.id}">${ic('check')}Stop complete: back to the map</button>
      </div>`;
    }).join('');
    $('mapCard').hidden = !!activeArea; $('s2Nav').hidden = !!activeArea; $('s2Hint').hidden = !!activeArea;
    if (window.DGStages) { DGStages.renderFifth(); DGStages.renderLift(); }
    areaProgress();
  }
  function openArea(id, deferFocus) {
    activeArea = id; showBlock('s2Block', null); renderAreas(); updateRaml();
    if (!deferFocus) focusArea(id);
  }
  /** Raml walks to the chosen stop on the map, then its task opens. The task is ready at once (state, inputs);
   *  only the view waits for the short walk, and reduced motion skips it. */
  function walkAndOpen(id) {
    const s2 = $('s2'); s2.classList.add('arriving');
    const from = document.querySelector('#missionMap .walker');
    const at = from ? from.getAttribute('transform') : null;
    openArea(id, true);
    const w = document.querySelector('#missionMap .walker'); if (w && at) w.setAttribute('transform', at);
    DGScene.walkTo($('missionMap'), DGArt.MAP_POS[id], () => { s2.classList.remove('arriving'); focusArea(id); });
  }
  function focusArea(id) { const p = document.querySelector(`[data-area-card="${id}"]`); if (p) { p.scrollIntoView({ block: 'start' }); const h = p.querySelector('h3'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } } }
  /** "Stop complete" only closes the panel if the SAME rule as the final evaluation says the area is done. */
  function confirmArea(id) {
    if (!DG.areaState(cur, id)) { showBlock('ad-' + id, ['Add a photo of this area, or tick “not applicable” and choose why.']); return false; }
    activeArea = null; justDone = id; renderAreas(); updateRaml(); buzz(25);
    const m = document.querySelector(`[data-mk="${id}"]`); if (m) { $('mapCard').scrollIntoView({ block: 'start' }); m.focus({ preventScroll: true }); }
    return true;
  }
  function closeArea() { const id = activeArea; activeArea = null; renderAreas(); updateRaml(); const m = id && document.querySelector(`[data-mk="${id}"]`); if (m) m.focus(); }

  /* ---------------- AI suggestions (beta) ---------------- */
  async function runAi() {
    const out = $('aiOut');
    if (!cur || !cur.photos.before || !cur.photos.before.ok) { out.textContent = 'Add the "before" photo first.'; return; }
    out.textContent = 'Looking at the photo… (first use downloads about 5 MB and needs signal)';
    const r = await DGDetect.suggest(cur.photos.before.dataUrl);
    out.textContent = r.ok ? (r.groups.length ? '' : 'The model found none of the objects it knows (bottles, cups, wine glasses, some foods). Count manually, and use the blind-spot checklist below.') : r.error;
    DGStagesExtra.onAiResult(r);
  }

  /* ---------------- step guards ---------------- */
  function reasonsS1() {
    const r = [];
    if (!cur.photos.before || !cur.photos.before.ok) r.push('Add the “before” photo.');
    if (!cur.reviewedBefore) r.push('Tick the box to confirm you reviewed every waste category.');
    return r;
  }
  function reasonsS2() { const miss = DG.missingAreas(cur); return miss.length ? ['Add a photo of each area, or mark it “not applicable” and choose why: ' + miss.map(a => a.en).join(', ') + '.'] : []; }
  function reasonsS3() {
    const r = [];
    if (!cur.photos.after || !cur.photos.after.ok) r.push('Add the “after” photo.');
    if (!cur.fire) r.push('Answer the fire and coals question.');
    if (!cur.canister) r.push('Answer the gas canister question.');
    if (!cur.reviewedAfter) r.push('Tick the box to confirm you recorded anything still on the ground.');
    const un = DG.eyesCompare(cur).filter(x => x.needs && !x.resolved).length;
    if (cur.eyes && cur.eyes.done && !cur.eyes.solo && !cur.eyes.skipped && un) r.push(T('e_unresolvedN', { n: un }));
    return r;
  }

  function enterS3() {
    // "after" counts start from "before" counts unless the user already edited them
    if (!cur.afterInitialised) { cur.after = Object.assign({}, cur.before); cur.afterInitialised = true; renderCats('after'); }
    step(3);
  }

  /** How the Second Pair of Eyes went, for the record (never adds counts). */
  function eyesSummary(insp) {
    const e = insp && insp.eyes;
    if (!e || !e.done) return { kind: 'none' };
    if (e.skipped) return { kind: 'skipped' };
    if (e.solo) return { kind: 'solo' };
    const c = DG.eyesCompare(insp);
    return { kind: 'group', differences: c.filter(x => !x.agree).length, unresolved: c.filter(x => x.needs && !x.resolved).length, seconds: e.seconds || null };
  }
  /** v0.7 record section: inspection level, baseline vs found later, extra stages, second check, AI. */
  /** Before/after slider: the two real photos, untouched, with counts taken from the record. */
  function compareHtml(rec) {
    const b = rec.photos && rec.photos.before, a = rec.photos && rec.photos.after;
    if (!(b && b.dataUrl && a && a.dataUrl) || !window.DGCompare) return '';
    const x = rec.extra || DG.extraSummary(rec);
    const stats = [{ label: T('cmp_items'), before: rec.itemsBefore, after: rec.itemsAfter }, { label: T('cmp_chi'), before: rec.chiBefore, after: rec.chiAfter }];
    if (x.found) stats.push({ label: T('cmp_later'), before: x.found, after: x.stillThere });
    return DGCompare.html(b.dataUrl, a.dataUrl, { stats });
  }
  /** "What you almost missed": only from recorded later finds. Names only the searches that were really done. */
  /** Arabic wording of a config/logic string when Arabic is on (js/i18n-ar.js), else the English. */
  function arT(en) { return (DGI18n.lang === 'ar' && window.DGAr && DGAr.tr(en)) || en; }
  function almostMissedHtml(rec, x) {
    if (rec.mode !== 'full' && !x.found) return '';
    const parts = ['fifth', 'lift', 'eyes', 'blind'].filter(k => x.byStage && x.byStage[k] > 0).map(k => T('am_where_' + k, { n: x.byStage[k] }));
    const searched = [];
    if (DG.stageState(rec, 'fifth') === 'done') searched.push(T('am_s_fifth'));
    if (DG.stageState(rec, 'lift') === 'done') searched.push(T('am_s_lift'));
    let body;
    if (x.found) body = `<p class="am-lead">${esc(T(x.found === 1 ? 'am_missed1' : 'am_missed', { n: x.found }))}</p><p>${esc(T('am_found', { list: parts.join(T('am_sep')) }))}</p>
      <p class="fine">${esc(T('am_split', { p: x.pickedUp, s: x.stillThere }))}</p>`;
    else if (searched.length) body = `<p class="am-lead">${esc(T('am_none', { list: searched.join(T('am_or')) }))}</p>`;
    else body = `<p class="am-lead">${esc(T('am_noSearch'))}</p>`;
    if (DG.stageState(rec, 'fifth') === 'skipped') body += `<p class="fine">${esc(T('am_skipped'))}</p>`;
    return `<section class="almost" aria-labelledby="amH"><h3 id="amH">${esc(T('am_title'))}</h3>${body}</section>`;
  }
  /** Constructive next steps when there is no Legacy Card. Reasons come from the record itself. */
  function guidanceHtml(rec) {
    const L = DGLegacy.legacyData(rec); if (L.eligible) return '';
    const tips = [];
    if (rec.mode === 'quick') tips.push(T('gd_quick'));
    if ((rec.safety || DG.safetyHazards(rec)).length) tips.push(T('gd_safety'));
    if (rec.status === 'waste_remains') tips.push(T('gd_waste'));
    if (rec.status === 'incomplete') tips.push(T('gd_incomplete'));
    if (!tips.length) return '';
    return `<div class="guide-next" id="guideNext"><b>${esc(T('gd_title'))}</b><ul>${tips.map(t => `<li>${esc(t)}</li>`).join('')}</ul></div>`;
  }
  function guardianHtml(rec) {
    const lv = rec.level || DG.inspectionLevel(rec), x = rec.extra || DG.extraSummary(rec);
    const lvName = T(lv === 'quick' ? 'lv_badgeQuick' : lv === 'full' ? 'lv_badgeFull' : 'lv_badgeStd');
    const rows = [[T('r_level'), lvName]];
    rows.push([T('r_baseline'), `${rec.itemsBefore} → ${rec.itemsAfter} · CHI ${rec.chiBefore} → ${rec.chiAfter}`]);
    if (x.found) rows.push([T('r_extra'), T('r_extraLine', { n: x.found, p: x.pickedUp, s: x.stillThere })]);
    if (x.found) rows.push([T('r_final'), `${x.finalItems} · CHI ${x.finalChi}`]);
    if (lv === 'full') {
      const f = rec.stages && rec.stages.fifth, fst = DG.stageState(rec, 'fifth');
      const st = [];
      if (DG.stageState(rec, 'lift')) st.push(T('r_liftDone'));
      if (fst === 'done') st.push(T('r_fifthDone')); else if (fst === 'skipped') st.push(T('r_fifthSkip', { why: DGI18n.TX(f.reason) }));
      if (st.length) rows.push([T('r_stages'), st.join(' · ')]);
    }
    const es = rec.eyesSummary || eyesSummary(rec);
    rows.push([T('e_title'), es.kind === 'group' ? T('r_eyesGroup', { n: es.differences, u: es.unresolved }) : es.kind === 'solo' ? T('r_eyesSolo') + ' · ' + T('e_reportSingle') : T('e_reportSingle')]);
    const ai = rec.aiSummary || DG.aiSummary(rec.ai);
    if (ai) rows.push(['AI', T('ai_summary', { s: ai.suggested, a: ai.accepted, r: ai.rejected, c: ai.corrected, h: ai.humanAdded, hh: ai.humanHigh })]);
    else if (rec.ai && rec.ai.blindChecked && rec.ai.blindChecked.length) rows.push(['AI', T('ai_bCount', { n: rec.ai.blindChecked.length, t: CFG.aiBlindSpots.length })]);
    return `<div class="guardian-sum"><span class="lv-badge ${lv}">${esc(lvName)}</span><dl class="kv">${rows.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      ${x.found ? `<p class="fine">${esc(T('r_noBaseline'))}</p>` : ''}</div>`;
  }

  /* ---------------- finish ---------------- */
  async function finish(forceIncomplete) {
    const res = DG.evaluate(cur);
    if (res.status === 'incomplete' && !forceIncomplete) { showBlock('s3Block', reasonsS3()); return; }
    const chiB = DG.chi(cur.before), chiA = DG.chi(cur.after), nB = DG.totalItems(cur.before), nA = DG.totalItems(cur.after);
    const rec = Object.assign({}, cur, {
      finished: new Date().toISOString(), status: res.status, reasons: res.reasons, remaining: res.remaining,
      chiBefore: chiB, chiAfter: chiA, itemsBefore: nB, itemsAfter: nA,
      chiReduction: DG.reduction(chiB, chiA), itemReduction: DG.reduction(nB, nA),
      safety: res.safety, evidence: DG.evidenceSummary(cur),
      areasChecked: CFG.areas.filter(a => DG.areaState(cur, a.id)).length, configVersion: CFG.version,
      level: DG.inspectionLevel(cur), extra: DG.extraSummary(cur), aiSummary: DG.aiSummary(cur.ai), eyesSummary: eyesSummary(cur),
      markersCount: (cur.markers || []).length
    });
    const saved = await DGStore.put('inspections', rec);
    if (!saved.ok) toast(saved.error);
    await clearDraft();
    cur = null;
    showRecord(rec, saved.ok ? (saved.where === 'device' ? 'Saved on this phone.' : 'Kept until this page is closed (storage unavailable).') : saved.error);
  }

  function showRecord(rec, savedNote) {
    viewing = rec; recordReady = false; legacyReady = false;
    go('check'); step(4);
    const r = rec.chiReduction, ir = rec.itemReduction;
    const ev = rec.evidence || DG.evidenceSummary(rec), sign = v => (v < 0 ? '+' + (-v) : '−' + v);
    const rem = rec.remaining || [], hiLeft = rem.filter(x => x.weight >= HIGH).reduce((a, x) => a + x.count, 0);
    const scale = Math.max(rec.chiBefore, rec.chiAfter, 1);
    const outcomeIc = { complete: 'check', waste_remains: 'alert', incomplete: 'alert' }[rec.status];
    const quick = rec.mode === 'quick', statusText = quick && rec.status === 'complete' ? T('lv_quickDone') : DG.STATUS_TEXT[rec.status];
    const x = rec.extra || DG.extraSummary(rec), safety = rec.safety || DG.safetyHazards(rec);
    const finalItems = x.found ? x.finalItems : rec.itemsAfter;
    const removed = Math.max(0, rec.itemsBefore - rec.itemsAfter) + (x.pickedUp || 0);
    const tile = (v, l, cls) => `<div class="rs-tile ${cls || ''}"><b>${v}</b><span>${esc(l)}</span></div>`;
    let html = `<div class="outcome ${rec.status}">${ic(outcomeIc)}<div><span class="vh">Result: </span><b>${esc(statusText)}</b>${rec.demo ? ' <span class="pill demo">DEMO</span>' : ''}</div></div>
      <div class="rs-grid">${tile(rec.itemsBefore, T('rs_first'))}${x.found ? tile('+' + x.found, T('rs_extra'), 'extra') : ''}${tile(removed, T('rs_removed'), 'ok')}${tile(finalItems, T('rs_left'), finalItems ? 'bad' : 'ok')}</div>
      <div class="rs-chi"><span>${esc(T('rs_chi'))}</span><b>${rec.chiBefore} ${DGI18n.lang === 'ar' ? '←' : '→'} ${rec.chiAfter}</b><small>${esc(T(x.found ? 'rs_chiNoteFound' : 'rs_chiNote', { p: DG.pctText(r) }))}</small></div>
      <p class="rs-safety ${safety.length ? 'bad' : 'ok'}">${ic(safety.length ? 'alert' : 'check')}<span>${safety.length ? esc(T('rs_safetyBad')) + ' ' + esc(safety.map(h => arT(h.en)).join(DGI18n.lang === 'ar' ? '، ' : ', ')) : esc(T('rs_safetyOk'))}</span></p>
      ${almostMissedHtml(rec, x)}
      ${compareHtml(rec)}`;
    if (safety.length) html += '<p><b>Immediate safety hazards, deal with these first:</b></p><ul>' + safety.map(h => `<li><b>${esc(h.en)}</b>: ${esc(h.advice)}</li>`).join('') + '</ul>';
    if (rec.status === 'waste_remains' && rec.remaining.length) html += '<p><b>To finish cleaning (highest hazard first):</b></p><ul>' + rec.remaining.map(x => `<li><b>${x.count} × ${esc(x.en)}</b>: ${esc(x.advice)}</li>`).join('') + '</ul><p class="fine">Take everything with you to an authorised waste collection point. Never leave bags in the desert, even tied.</p>';
    if (rec.status === 'incomplete') html += '<p><b>Missing evidence:</b></p><ul>' + rec.reasons.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>';
    html += guidanceHtml(rec);
    html += `<div class="replay-cta"><button class="btn ghost" type="button" id="btnReplay">${ic('play')}${esc(T('rp_btn'))}</button><p class="fine">${esc(T('rp_btnNote'))}</p></div>`;
    if (rec.status === 'complete') html += '<p class="muted">This means no waste was recorded in this inspection. It is not proof that the whole site is clean.</p>';
    if (rec.status !== 'complete') html += '<p class="fine">A Desert Legacy Card is given only for a complete inspection with nothing left recorded and no safety hazard.</p>';
    if (quick && rec.status === 'complete') html += `<p class="fine">${esc(T('lv_quickNoCard'))}</p>`;
    html += `<details class="rec-more"><summary>Record details and method</summary>
      <div class="chi-panel"><span class="eyebrow">Camel Hazard Index</span>
        <div class="chi-row"><span>Before</span><span class="track"><span class="fill b" style="display:block;width:${(rec.chiBefore / scale * 100).toFixed(2)}%"></span></span><b>${rec.chiBefore}</b></div>
        <div class="chi-row"><span>After</span><span class="track"><span class="fill a" style="display:block;width:${(rec.chiAfter / scale * 100).toFixed(2)}%"></span></span><b>${rec.chiAfter}</b></div>
        <div class="facts"><div><b>${sign(r.abs)}</b><span>CHI change</span></div><div><b>${esc(DG.pctText(r))}</b><span>CHI reduction</span></div>
          <div><b>${rec.itemsBefore} → ${rec.itemsAfter}</b><span>items recorded</span></div><div><b>${hiLeft}</b><span>high-priority items left (bags, rope, glass)</span></div></div>
        <p class="chi-note">The CHI is a provisional hazard prioritisation index built from your counts and fixed weights. It is not a scientific prediction of animal injury or death, and a reduction does not stand for any number of camels.</p></div>
      ${guardianHtml(rec)}
      <dl class="kv"><dt>Camel Hazard Index</dt><dd>${rec.chiBefore} → ${rec.chiAfter} (${sign(r.abs)}, ${DG.pctText(r)})</dd>
      <dt>Items recorded</dt><dd>${rec.itemsBefore} → ${rec.itemsAfter} (${sign(ir.abs)}, ${DG.pctText(ir)})</dd>
      <dt>Inspection</dt><dd>Reported by the user</dd>
      <dt>Photo evidence</dt><dd>Before ${ev.beforePhoto ? 'yes' : 'no'} · after ${ev.afterPhoto ? 'yes' : 'no'} · areas photographed ${ev.areasPhotographed} of ${ev.areasTotal}${ev.areasNotApplicable ? ` (${ev.areasNotApplicable} not applicable)` : ''}</dd>
      <dt>AI assistance</dt><dd>${ev.aiAssisted ? 'Used; every suggestion confirmed by the user' : 'Not used; counts entered manually'}</dd>
      <dt>Independent verification</dt><dd>None. The app cannot verify that a site is clean.</dd></dl></details>`;
    if (savedNote) html += `<p class="fine">${esc(savedNote)}</p>`;
    $('resultCard').innerHTML = html;
    $('recordTitle').textContent = rec.status === 'complete' ? (quick ? T('lv_quickTitle') : 'Campsite Cleanup Record') : 'Inspection summary (not a cleanup record)';
    $('btnDownload').disabled = true; $('btnShare').disabled = true; $('recordState').textContent = 'Preparing record…'; $('privOk').checked = false;
    // Desert Legacy Card: only for a complete inspection; every fact comes from DGLegacy.legacyData(rec).
    const L = DGLegacy.legacyData(rec), lc = $('legacyCard');
    lc.hidden = !L.eligible; lc.classList.remove('reveal');
    $('btnLegacyDl').disabled = true; $('btnLegacyShare').disabled = true;
    if (L.eligible) {
      if (savedNote) { // a fresh completion, not re-opening an old record
        buzz([30, 60, 30]);
        if (window.DGReplay && !window.__dgNoFinale) DGReplay.finale(rec, () => { lc.scrollIntoView({ block: 'start', behavior: DGScene.REDUCED() ? 'auto' : 'smooth' }); const h = $('legacyTitle'); h.tabIndex = -1; h.focus({ preventScroll: true }); });
      }
      $('legacyTitle').textContent = L.title + (L.clean ? ': found it clean, left it clean' : '');
      $('legacyFacts').innerHTML = [['Outcome', L.outcome], ['Date', L.date], ['Reference', L.ref], ['Areas', L.areasLine], ['Items recorded', `${L.items} (${L.itemsChange})`], ['Camel Hazard Index', `${L.chi} (${L.chiChange})`]]
        .map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('');
      DGLegacy.drawLegacy($('legacy'), rec).then(ok => { legacyReady = !!ok; void lc.offsetWidth; lc.classList.add('reveal'); exportButtons(); }).catch(() => { legacyReady = false; });
    }
    drawRecord(rec).then(() => {
      recordReady = true; exportButtons();
      $('recordState').textContent = 'Record ready. ' + stateText(rec);
    }).catch(() => { $('recordState').textContent = 'The record image could not be prepared. Your inspection is still saved.'; });
  }
  /** Save/share need: record fully drawn (photos loaded) AND the privacy check ticked. */
  function exportButtons() {
    const ok = recordReady && !!viewing && $('privOk').checked;
    $('btnDownload').disabled = !ok; $('btnShare').disabled = !ok || !navigator.share;
    const lok = legacyReady && !!viewing && $('privOk').checked;
    $('btnLegacyDl').disabled = !lok; $('btnLegacyShare').disabled = !lok || !navigator.share;
  }
  function stateText(rec) {
    const s = ['Saved on this phone'];
    if (rec.exportedAt) s.push('exported ' + fmtDate(rec.exportedAt));
    if (rec.sharedAt) s.push('shared by you ' + fmtDate(rec.sharedAt));
    return s.join(' · ') + '.';
  }

  function loadImg(src) { return new Promise(res => { if (!src) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; }); }

  async function drawRecord(rec) {
    const undo = window.DGAr ? DGAr.canvasAr($('record').getContext('2d')) : () => {};
    try { return await drawRecordEn(rec); } finally { undo(); }
  }
  async function drawRecordEn(rec) {
    const cv = $('record'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
    const [ib, ia] = await Promise.all([loadImg(rec.photos.before && rec.photos.before.dataUrl), loadImg(rec.photos.after && rec.photos.after.dataUrl)]);
    g.fillStyle = '#FBF5EA'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#243D32'; g.fillRect(0, 0, W, 110);
    g.fillStyle = '#fff'; g.font = 'bold 40px system-ui,sans-serif';
    g.fillText(rec.status === 'complete' ? (rec.mode === 'quick' ? 'Quick Check record' : 'Campsite Cleanup Record') : 'Inspection summary', 40, 62);
    g.font = '20px system-ui,sans-serif'; g.fillText('DesertGuard AI · prototype · not an official certificate', 40, 94);
    const col = { complete: '#1E6B45', waste_remains: '#7A4F00', incomplete: '#A3271D' }[rec.status];
    g.fillStyle = col; g.fillRect(0, 110, W, 56);
    g.fillStyle = '#fff'; g.font = 'bold 24px system-ui,sans-serif'; g.fillText((rec.demo ? 'DEMO · ' : '') + DG.STATUS_TEXT[rec.status], 40, 146);
    // photos
    const box = (im, x, label) => {
      const y = 190, w = 450, h = 330;
      g.fillStyle = '#efe0c2'; g.fillRect(x, y, w, h);
      if (im) { const k = Math.max(w / im.width, h / im.height), dw = im.width * k, dh = im.height * k; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.drawImage(im, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh); g.restore(); }
      else { g.fillStyle = '#a52a20'; g.font = 'bold 22px system-ui,sans-serif'; g.fillText('No photo', x + 170, y + 170); }
      g.fillStyle = '#2b2118'; g.font = 'bold 20px system-ui,sans-serif'; g.fillText(label, x, y + h + 28);
    };
    box(ib, 40, 'Before'); box(ia, 510, 'After');
    // facts
    let y = 600; const line = (k, v) => { g.fillStyle = '#5f5040'; g.font = '21px system-ui,sans-serif'; g.fillText(k, 40, y); g.fillStyle = '#2b2118'; g.font = 'bold 21px system-ui,sans-serif'; g.fillText(String(v), 330, y); y += 34; };
    const pct = r => DG.pctText(r), sg = v => (v < 0 ? '+' + (-v) : '−' + v);
    const ev = rec.evidence || DG.evidenceSummary(rec), safety = rec.safety || DG.safetyHazards(rec);
    line('Inspection ID', rec.id);
    line('Date', fmtDate(rec.finished));
    line('Location', rec.location ? rec.location.label : 'Not included');
    line('Camel Hazard Index', `${rec.chiBefore} → ${rec.chiAfter}  (${sg(rec.chiReduction.abs)}, ${pct(rec.chiReduction)})`);
    line('Items recorded', `${rec.itemsBefore} → ${rec.itemsAfter}  (${sg(rec.itemReduction.abs)}, ${pct(rec.itemReduction)})`);
    line('Photo evidence', `before ${ev.beforePhoto ? 'yes' : 'no'} · after ${ev.afterPhoto ? 'yes' : 'no'} · areas ${ev.areasPhotographed}/${ev.areasTotal} photographed${ev.areasNotApplicable ? `, ${ev.areasNotApplicable} n/a` : ''}`);
    const lvl = rec.level || DG.inspectionLevel(rec), xs = rec.extra || DG.extraSummary(rec), es = rec.eyesSummary || eyesSummary(rec);
    line('Inspection', `${{ quick: 'Quick Check', full: 'Full Guardian Mission', standard: 'Four-stop mission' }[lvl]} · ${es.kind === 'group' ? 'checked again by a 2nd person' : 'single person'} · self-reported`);
    if (xs.found) line('Found later (not in CHI)', `${xs.found} items: ${xs.pickedUp} picked up, ${xs.stillThere} still there`);
    line('Safety hazards', safety.length ? 'STILL PRESENT: ' + safety.map(h => h.en).join(', ') : (rec.fire && rec.canister ? 'none reported' : 'not answered'));
    line('Counting method', ev.aiAssisted ? 'manual + AI (COCO-SSD beta), user-confirmed' : 'manual (entered by the user)');
    // counts table
    y += 8; g.fillStyle = '#2b2118'; g.font = 'bold 21px system-ui,sans-serif'; g.fillText('Waste counts (before → after, weight)', 40, y); y += 30;
    const rows = CFG.categories.filter(c => rec.before[c.id] || rec.after[c.id]);
    g.font = '19px system-ui,sans-serif';
    if (!rows.length) { g.fillStyle = '#5f5040'; g.fillText('No waste recorded before or after.', 40, y); y += 28; }
    rows.slice(0, 10).forEach((c, i) => { const x = i % 2 ? 520 : 40; g.fillStyle = rec.after[c.id] ? '#a52a20' : '#2b2118'; g.fillText(`${c.en}: ${rec.before[c.id]} → ${rec.after[c.id]}  (×${c.weight})`, x, y); if (i % 2) y += 28; });
    if (rows.length % 2) y += 28;
    // limitations
    y = Math.max(y + 10, 1110);
    g.fillStyle = '#5f5040'; g.font = '17px system-ui,sans-serif';
    ['Not independently verified: counts and photos come from the user; this is not proof the whole site is clean.',
     'The Camel Hazard Index uses provisional weights; it is not a probability of harm to any animal.',
     'It is a self-reported record, not an official certificate or inspection by any authority.',
     `Index config v${rec.configVersion} · github.com/minte-sys/desertguard-ai`].forEach(t => { g.fillText(t, 40, y); y += 26; });
  }

  async function downloadRecord() {
    if (!recordReady || !viewing || !$('privOk').checked) return;
    $('record').toBlob(async b => {
      if (!b) return toast('Could not create the image.');
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `desertguard-${viewing.id}.png`; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
      viewing.exportedAt = new Date().toISOString(); await DGStore.put('inspections', viewing);
      $('recordState').textContent = 'Record ready. ' + stateText(viewing);
    }, 'image/png');
  }
  async function shareRecord() {
    if (!recordReady || !viewing || !navigator.share || !$('privOk').checked) return;
    $('record').toBlob(async b => {
      const f = new File([b], `desertguard-${viewing.id}.png`, { type: 'image/png' });
      const data = { title: 'DesertGuard inspection', text: `${DG.STATUS_TEXT[viewing.status]}. Camel Hazard Index ${viewing.chiBefore} → ${viewing.chiAfter}.` };
      if (navigator.canShare && navigator.canShare({ files: [f] })) data.files = [f];
      try { await navigator.share(data); viewing.sharedAt = new Date().toISOString(); await DGStore.put('inspections', viewing); $('recordState').textContent = 'Record ready. ' + stateText(viewing); }
      catch (e) { /* user cancelled: do not mark as shared */ }
    }, 'image/png');
  }

  function legacyBlob() { return new Promise(res => $('legacy').toBlob(res, 'image/png')); }
  async function downloadLegacy() {
    if (!legacyReady || !viewing || !$('privOk').checked) return;
    const b = await legacyBlob(); if (!b) return toast('Could not create the image.');
    const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = `desertguard-legacy-${viewing.id}.png`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    viewing.exportedAt = new Date().toISOString(); await DGStore.put('inspections', viewing);
    $('recordState').textContent = 'Record ready. ' + stateText(viewing);
  }
  async function shareLegacy() {
    if (!legacyReady || !viewing || !navigator.share || !$('privOk').checked) return;
    const b = await legacyBlob(); if (!b) return;
    const f = new File([b], `desertguard-legacy-${viewing.id}.png`, { type: 'image/png' });
    const data = { title: 'Desert Guardian · DesertGuard', text: `I finished a desert campsite inspection with DesertGuard: ${DG.STATUS_TEXT[viewing.status]}. Leave only footprints.` };
    if (navigator.canShare && navigator.canShare({ files: [f] })) data.files = [f];
    try { await navigator.share(data); viewing.sharedAt = new Date().toISOString(); await DGStore.put('inspections', viewing); $('recordState').textContent = 'Record ready. ' + stateText(viewing); }
    catch (e) { /* cancelled */ }
  }

  /* ---------------- mission briefing (first visit, skippable, replayable) ---------------- */
  const INTRO_KEY = 'dg.intro';
  let introIdx = 0;
  const INTRO = [
    { t: 'Marhaba, I’m Raml.', p: 'Campers sometimes leave bags, rope and glass in the dunes, and camels and other wildlife eat or step on them. Let’s make sure your camp leaves only footprints.', art: () => `<div class="intro-raml">${DGArt.raml('happy', 'raml-svg big')}</div>` },
    { t: 'Four stops, one honest checkout', p: 'Survey your camp, clear four stops around it, then do a final sweep. Each stop needs its own photo, so nothing gets skipped. About 5–10 minutes, and it works without signal.', art: () => `<div class="intro-map">${DGScene.mapArt(CFG.areas.map(a => a.id), new Set(['tent', 'cooking']), { at: DGArt.MAP_POS.cooking }, { next: 'ground' })}</div>` },
    { t: 'Finish honestly, earn your Legacy Card', p: 'The card rewards a complete inspection, not the amount of waste. A camp you found clean counts just as much. Everything stays on your phone.', art: () => `<div class="intro-raml">${DGArt.raml('proud', 'raml-svg big')}</div>` }
  ];
  function introSeen() { try { return localStorage.getItem(INTRO_KEY) === 'seen'; } catch (e) { return true; } }
  function renderIntro() {
    const s = INTRO[introIdx];
    $('introArt').innerHTML = s.art(); $('introTitle').textContent = s.t; $('introText').textContent = s.p;
    $('introStep').textContent = `Mission briefing · ${introIdx + 1} of ${INTRO.length}`;
    $('introNext').textContent = introIdx === INTRO.length - 1 ? 'Let’s go' : 'Next';
    document.querySelectorAll('#introDots i').forEach((d, i) => d.classList.toggle('on', i === introIdx));
    const b = $('intro').querySelector('.intro-body'); b.classList.remove('in'); void b.offsetWidth; b.classList.add('in');
  }
  function openIntro() { const d = $('intro'); introIdx = 0; renderIntro(); if (!d.open) { try { d.showModal(); } catch (e) { d.setAttribute('open', ''); } } $('introNext').focus(); }
  function closeIntro() { try { localStorage.setItem(INTRO_KEY, 'seen'); } catch (e) {} const d = $('intro'); if (d.open) { try { d.close(); } catch (e) { d.removeAttribute('open'); } } }
  function introAction(a) {
    if (a === 'replay') return openIntro();
    if (a === 'skip') return closeIntro();
    if (a === 'next') { if (introIdx < INTRO.length - 1) { introIdx++; renderIntro(); } else closeIntro(); }
  }

  /* ---------------- Guardian badges ---------------- */
  function badgesHtml(list) {
    return DGLegacy.badges(list).map(b => `<div class="bdg ${b.earned ? 'on' : ''}" title="${esc(b.how)}"><span class="medal">${ic(b.icon)}</span><b>${esc(b.name)}</b><small>${b.earned ? 'Earned' : esc(b.how)}</small></div>`).join('');
  }

  /* ---------------- Raml ---------------- */
  const RAML_KEY = 'dg.raml';
  function ramlPref() { try { return localStorage.getItem(RAML_KEY) || 'open'; } catch (e) { return 'open'; } }
  function setRamlPref(v) { try { localStorage.setItem(RAML_KEY, v); } catch (e) {} applyRamlPref(); updateRaml(); }
  function applyRamlPref() { const p = ramlPref(), el = $('raml'); el.classList.toggle('min', p === 'min'); $('ramlOn').checked = p !== 'off'; }
  /** Move Raml into the slot of the visible screen (in the page flow, so he never covers the camera or results). */
  function placeRaml() {
    const slot = document.querySelector(`.raml-slot[data-slot="${currentView}"]`);
    if (slot && $('raml').parentNode !== slot) slot.appendChild($('raml'));
  }
  let lastRamlKey = '', ramlResting = false, ramlIdleT = null;
  /** Raml's face follows what actually happened: concern for a high-hazard item, curiosity at a new search, joy at a finished mission. */
  function ramlFace(m) {
    if (ramlResting) return 'rest';
    if (m.mood === 'alert') return 'alert';
    if (ramlEvent && ramlEvent.type === 'add' && (CFG.categories.find(c => c.id === ramlEvent.cat) || {}).weight >= HIGH) return 'alert';
    if (ramlEvent && ramlEvent.type === 'cleared') return 'happy';
    if (/^fifth-wait|^lift$|^lift-|eyes-back/.test(m.key)) return 'curious';
    if (ramlEvent && ramlEvent.type === 'add') return 'think';
    return m.mood === 'proud' ? 'proud' : m.mood === 'think' ? 'think' : 'happy';
  }
  function ramlLook(m) { return ramlEvent && (ramlEvent.type === 'add' || ramlEvent.type === 'cleared') ? 'down' : /^fifth/.test(m.key) ? 'right' : null; }
  /** After 40 s without a tap or key, Raml kneels and rests; any action wakes him. */
  function ramlWake() {
    clearTimeout(ramlIdleT);
    if (ramlResting) { ramlResting = false; updateRaml(); }
    ramlIdleT = setTimeout(() => { if (document.hidden) return; ramlResting = true; updateRaml(); }, 40000);
  }
  function updateRaml() {
    const el = $('raml'); if (!el) return;
    if (ramlPref() === 'off') { el.hidden = true; return; }
    placeRaml();
    const insp = currentView === 'check' ? (cur && !(viewing && cur.step === 4) ? cur : viewing) : null;
    const st = currentView === 'check' ? (viewing && !cur ? 4 : (cur && cur.step) || 1) : null;
    const m = DGRaml.say({ view: currentView, step: st, insp, event: ramlEvent, activeArea, wind: windNow, hasDraft: !$('btnResume').hidden, T, lang: DGI18n.lang });
    el.hidden = false;
    el.classList.toggle('alert', m.mood === 'alert');
    $('ramlArt').innerHTML = DGArt.ramlSvg(ramlFace(m), { state: ramlResting ? 'rest' : 'idle', look: ramlLook(m) });
    $('ramlText').textContent = m.text;
    el.dataset.key = m.key; el.dataset.mood = m.mood;
    $('ramlOpen').textContent = m.mood === 'alert' ? 'Raml: safety warning' : 'Raml has a tip';
    // A safety warning is never hidden behind the minimised state.
    if (m.mood === 'alert' && ramlPref() === 'min') el.classList.remove('min'); else if (ramlPref() === 'min') el.classList.add('min');
    if (m.key !== lastRamlKey) { el.classList.remove('bob'); void el.offsetWidth; el.classList.add('bob'); lastRamlKey = m.key; }
  }

  /* ---------------- location ---------------- */
  function gps() {
    return new Promise(resolve => {
      if (!navigator.geolocation) return resolve({ ok: false, error: 'This browser has no GPS access.' });
      navigator.geolocation.getCurrentPosition(
        p => resolve({ ok: true, lat: DG.roundCoord(p.coords.latitude), lon: DG.roundCoord(p.coords.longitude), source: 'gps', label: `${DG.roundCoord(p.coords.latitude)}, ${DG.roundCoord(p.coords.longitude)} (GPS, ≈1 km)` }),
        e => resolve({ ok: false, error: e.code === 1 ? 'Location permission was refused. You can type a place instead.' : e.code === 3 ? 'GPS timed out. Move to open ground and try again, or type a place.' : 'Location is unavailable right now. Try again or type a place.' }),
        { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
    });
  }

  /* ---------------- reports ---------------- */
  async function saveReport() {
    const reasons = [];
    if (!reportLoc) reasons.push('Set a location (GPS or typed) so someone could find the waste.');
    if (reasons.length) return showBlock('rBlock', reasons);
    showBlock('rBlock', null);
    const rep = { id: newId('R'), t: new Date().toISOString(), what: $('rWhat').value, qty: $('rQty').value, note: $('rNote').value.trim().slice(0, 140), location: reportLoc, demo: false, exportedAt: null };
    const r = await DGStore.put('reports', rep);
    toast(r.ok ? 'Report saved on this phone. It has not been sent to anyone.' : r.error);
    $('rNote').value = ''; reportLoc = null; $('rLocStatus').textContent = 'Location: not set'; $('rLocManual').value = '';
    renderReports();
  }
  const WHAT = { bags: 'Bags of rubbish', loose: 'Loose litter', bulky: 'Bulky items', hazard: 'Hazard' };
  async function renderReports() {
    const reps = (await DGStore.all('reports')).sort((a, b) => b.t.localeCompare(a.t));
    $('repList').innerHTML = reps.length ? reps.map(r => {
      const txt = `Unattended waste found: ${WHAT[r.what]} (${r.qty}). Location: ${r.location ? r.location.label : 'unknown'}${r.location && r.location.lat != null ? ' https://maps.google.com/?q=' + r.location.lat + ',' + r.location.lon : ''}. ${r.note ? 'Note: ' + r.note : ''}`;
      return `<li>${r.demo ? '<span class="pill demo">DEMO</span> ' : ''}<b>${esc(WHAT[r.what])}</b> · ${esc(r.qty)}<br><span class="muted">${esc(r.location ? r.location.label : 'no location')} · ${fmtDate(r.t)} · saved on this phone${r.exportedAt ? ' · exported' : ''}</span>${r.note ? '<br>' + esc(r.note) : ''}
        <br><a href="https://wa.me/?text=${encodeURIComponent(txt)}" target="_blank" rel="noopener">Share via WhatsApp</a> · <a href="#" data-delrep="${r.id}">Delete</a></li>`;
    }).join('') : '<li class="empty">No reports on this phone.</li>';
  }
  function download(name, text, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); }
  async function exportReports() {
    const reps = (await DGStore.all('reports')).filter(r => !r.demo);
    if (!reps.length) return toast('No real reports to export (demo examples are excluded).');
    const rows = [['report_id', 'time', 'what', 'amount', 'location', 'lat_2dp', 'lon_2dp', 'note']].concat(reps.map(r => [r.id, r.t, WHAT[r.what], r.qty, r.location && r.location.label, r.location && r.location.lat, r.location && r.location.lon, r.note]));
    download('desertguard-reports.csv', DG.toCSV(rows), 'text/csv');
    const now = new Date().toISOString(); for (const r of reps) { r.exportedAt = now; await DGStore.put('reports', r); }
    renderReports();
  }

  /* ---------------- history ---------------- */
  async function renderHistory() {
    const list = (await DGStore.all('inspections')).sort((a, b) => (b.finished || '').localeCompare(a.finished || ''));
    $('histList').innerHTML = list.length ? list.map(r => `<li>${r.demo ? '<span class="pill demo">DEMO</span> ' : ''}<span class="pill ${r.status}">${esc(DG.STATUS_TEXT[r.status])}</span>
      <br><b>CHI ${r.chiBefore} → ${r.chiAfter}</b> · ${r.itemsBefore} → ${r.itemsAfter} items
      <br><span class="muted">${fmtDate(r.finished)} · ${esc(stateText(r))}</span>
      <br><a href="#" data-view="${r.id}">View record</a> · <a href="#" data-delinsp="${r.id}">Delete</a></li>`).join('') : '<li class="empty">No checkouts yet.</li>';
    const est = await DGStore.estimate();
    $('storeInfo').textContent = (DGStore.mode === 'indexeddb' ? 'Records are stored in this browser on this device (IndexedDB). They are not uploaded anywhere. ' : 'This browser does not allow saving (private mode?). Records last only until you close the page. ')
      + (est && est.quota ? `Using about ${Math.round(est.usage / 1024)} KB of ${Math.round(est.quota / 1048576)} MB available.` : '');
  }
  async function exportHistory() {
    const inc = $('hIncDemo').checked;
    const list = (await DGStore.all('inspections')).filter(r => inc || !r.demo);
    if (!list.length) return toast('No real checkouts to export (demo examples are excluded).');
    const head = ['inspection_id', 'is_demo', 'finished', 'status', 'location', 'chi_before', 'chi_after', 'chi_reduction', 'chi_reduction_pct', 'items_before', 'items_after', 'areas_checked', 'fire', 'counting_method', 'config_version']
      .concat(CFG.categories.map(c => 'before_' + c.id), CFG.categories.map(c => 'after_' + c.id));
    head.push('inspection_level', 'found_later_items', 'found_later_picked_up', 'found_later_still_there', 'final_items_on_ground', 'final_chi', 'last_lift', 'downwind_stop', 'downwind_skip_reason', 'second_check', 'second_check_unresolved', 'ai_suggested', 'ai_accepted', 'ai_rejected', 'ai_corrected', 'human_added_blind_spots', 'hazard_markers');
    const rows = [head].concat(list.map(r => { const x = r.extra || DG.extraSummary(r), es = r.eyesSummary || eyesSummary(r), ai = r.aiSummary || DG.aiSummary(r.ai) || {};
      return [r.id, r.demo ? 'DEMO (fictional)' : 'no', r.finished, r.status, r.location && r.location.label, r.chiBefore, r.chiAfter, r.chiReduction.abs, r.chiReduction.pct, r.itemsBefore, r.itemsAfter, r.areasChecked, r.fire, r.countingMethod, r.configVersion]
      .concat(CFG.categories.map(c => r.before[c.id]), CFG.categories.map(c => r.after[c.id]),
        [r.level || DG.inspectionLevel(r), x.found, x.pickedUp, x.stillThere, x.finalItems, x.finalChi, DG.stageState(r, 'lift') || '', DG.stageState(r, 'fifth') || '', (r.stages && r.stages.fifth && r.stages.fifth.reason) || '',
         es.kind, es.unresolved == null ? '' : es.unresolved, ai.suggested == null ? '' : ai.suggested, ai.accepted == null ? '' : ai.accepted, ai.rejected == null ? '' : ai.rejected, ai.corrected == null ? '' : ai.corrected,
         r.ai && r.ai.humanAdded ? DG.totalItems(r.ai.humanAdded) : 0, r.markersCount || (r.markers || []).length]); }));
    download('desertguard-checkouts.csv', DG.toCSV(rows), 'text/csv');
    const now = new Date().toISOString(); for (const r of list) { if (r.demo) continue; r.exportedAt = now; const s = await DGStore.put('inspections', r); if (!s.ok) toast(s.error); }
    renderHistory();
  }
  async function deleteAll(btn) {
    if (btn.dataset.sure !== '1') { btn.dataset.sure = '1'; btn.textContent = 'Tap again to delete every checkout and photo on this phone'; return; }
    for (const r of await DGStore.all('inspections')) if (!r.demo) await DGStore.del('inspections', r.id);
    await clearDraft(); btn.dataset.sure = ''; btn.textContent = 'Delete all my checkouts and their photos'; toast('All your checkouts and their photos were deleted from this phone.'); renderHistory();
  }
  async function addDemo() {
    const mk = (n, before, after, status) => {
      const b = DG.cleanCounts(before), a = DG.cleanCounts(after);
      return { id: 'DEMO-' + n, demo: true, started: '2026-12-12T07:30:00+04:00', finished: '2026-12-12T08:05:00+04:00', status,
        photos: { before: null, after: null }, areaPhotos: {}, before: b, after: a, reviewedBefore: true, reviewedAfter: true,
        areas: {}, fire: 'out', canister: 'none', location: { label: 'Fictional demo site' }, countingMethod: 'manual',
        evidence: { userReported: true, beforePhoto: false, afterPhoto: false, areasPhotographed: 0, areasNotApplicable: 0, areasTotal: 4, aiAssisted: false, independentlyVerified: false }, safety: [],
        chiBefore: DG.chi(b), chiAfter: DG.chi(a), itemsBefore: DG.totalItems(b), itemsAfter: DG.totalItems(a),
        chiReduction: DG.reduction(DG.chi(b), DG.chi(a)), itemReduction: DG.reduction(DG.totalItems(b), DG.totalItems(a)),
        areasChecked: status === 'complete' ? 4 : 3, configVersion: CFG.version, reasons: [], remaining: DG.remaining(a) };
    };
    await DGStore.put('inspections', mk(1, { bag: 3, rope: 1, wrap: 4, coal: 6, butt: 9 }, {}, 'complete'));
    await DGStore.put('inspections', mk(2, { bag: 5, bottle: 4, glass: 1, food: 2 }, { glass: 1 }, 'waste_remains'));
    await DGStore.put('reports', { id: 'DEMO-R1', demo: true, t: '2026-12-12T09:00:00+04:00', what: 'bags', qty: '2–3', note: 'Fictional demo report', location: { label: 'Fictional demo location', lat: null, lon: null } });
    toast('Demo examples added (marked DEMO).'); renderHistory();
  }
  async function delDemo() {
    for (const r of await DGStore.all('inspections')) if (r.demo) await DGStore.del('inspections', r.id);
    for (const r of await DGStore.all('reports')) if (r.demo) await DGStore.del('reports', r.id);
    toast('Demo examples removed.'); renderHistory();
  }

  /* ---------------- home & wind ---------------- */
  async function renderHome() {
    const list = (await DGStore.all('inspections')).filter(r => !r.demo).sort((a, b) => (a.finished || '').localeCompare(b.finished || ''));
    const reps = (await DGStore.all('reports')).filter(r => !r.demo);
    const done = list.filter(r => r.status === 'complete');
    const removed = list.reduce((a, r) => a + Math.max(0, r.itemReduction.abs), 0);
    $('stats').innerHTML = [[list.length, 'missions on this phone'], [done.length, 'finished with no visible waste recorded'], [removed, 'items recorded as removed'], [reps.length, 'waste reports saved']]
      .map(([v, l]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join('');
    const label = { complete: 'finished, no visible waste recorded', waste_remains: 'waste still recorded', incomplete: 'incomplete' };
    $('journeyTrail').innerHTML = list.length
      ? `<div class="journey-trail" role="list" aria-label="Your last ${Math.min(list.length, 24)} missions, oldest first">${list.slice(-24).map(r => `<span role="listitem" class="fp ${r.status}" title="${esc(fmtDate(r.finished))}: ${label[r.status]}">${ic('journey', 'fp ' + r.status)}<span class="vh">${esc(fmtDate(r.finished))}: ${label[r.status]}</span></span>`).join('')}</div>
         <p class="fine">Each footprint is one mission. Green: finished with nothing left recorded. Amber: waste still recorded. Grey: incomplete.</p>`
      : '<p class="muted">No missions yet. Your footprints will appear here after your first inspection.</p>';
    $('badges').innerHTML = badgesHtml(list);
    const draft = await DGStore.get('kv', 'draft'), hasDraft = !!(draft && draft.value);
    $('btnResume').hidden = !hasDraft;
    // with an unfinished check, "continue" is the main action and starting over is secondary
    $('btnStart').classList.toggle('primary', !hasDraft); $('btnStart').classList.toggle('ghost', hasDraft);
    $('btnStart').textContent = T(hasDraft ? 'h_startNew' : 'h_start');
    updateRaml();
  }
  async function loadWind(force) {
    const saved = await DGStore.get('kv', 'wind');
    if (saved) renderWind(saved.value, false);
    if (!navigator.onLine) { if (!saved) windUnavailable(true); return; }
    if (saved && !force && !DG.isStale(saved.value.fetchedAt, Date.now())) return;
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${FORECAST.lat}&longitude=${FORECAST.lon}&hourly=wind_speed_10m,wind_gusts_10m,wind_direction_10m&forecast_days=2&timezone=Asia%2FDubai&wind_speed_unit=kmh`;
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 12000);
      const res = await fetch(url, { signal: ctl.signal }); clearTimeout(t);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const sum = DG.summariseWind(await res.json(), Date.now());
      if (!sum) throw new Error('empty forecast');
      const value = Object.assign(sum, { fetchedAt: new Date().toISOString(), place: FORECAST.name });
      await DGStore.put('kv', { id: 'wind', value });
      renderWind(value, true);
    } catch (e) {
      if (saved) renderWind(saved.value, false, T('w_couldNot'));
      else windUnavailable(false);
    }
  }
  /** Weather card: the essentials first (place, wind now, gusts, one action, freshness); method and sources folded away. */
  function windMore(w, note) {
    return `<details class="w-more"><summary>${esc(T('w_more'))}</summary>
      <svg class="drift ${w ? DG.windLevel(w.maxGust) : 'lighter'}" viewBox="0 0 360 46" aria-hidden="true"><path d="M0 40 C90 30 180 36 270 32 C310 30 340 34 360 33" fill="none" stroke="#C29A62" stroke-width="2"/><g class="bag"><path d="M-8 -6 H8 L7 8 H-7 Z M-4 -6 V-9 A4 4 0 0 1 4 -9 V-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></g></svg>
      <p class="fine">${esc(T('w_method', { place: T('w_placeFull') }))}${w ? ' ' + esc(T('w_retrieved', { when: fmtDate(w.fetchedAt) })) : ''}</p>
      <p class="fine">${esc(T('w_levels'))}</p>${note ? `<p class="fine">${esc(note)}</p>` : ''}
      <button class="btn small ghost" type="button" data-wind-refresh>${esc(T('w_refresh'))}</button></details>`;
  }
  function windUnavailable(offline) {
    windNow = null;
    $('windBody').innerHTML = `<p class="w-top"><b>${esc(T('w_place'))}</b> <span class="badge stale">${esc(T('w_badgeNone'))}</span></p>
      <p class="w-do">${esc(T(offline ? 'w_offlineNone' : 'w_none'))}</p>${windMore(null)}`;
  }
  function renderWind(w, live, note) {
    const stale = DG.isStale(w.fetchedAt, Date.now());
    const lvl = DG.windLevel(w.maxGust), old = stale && !live;
    windNow = { level: lvl, stale: old }; updateRaml();
    const badge = live ? `<span class="badge live">${esc(T('w_badgeLive'))}</span>` : old ? `<span class="badge stale">${esc(T('w_badgeOld'))}</span>` : `<span class="badge saved">${esc(T('w_badgeSaved', { when: fmtDate(w.fetchedAt) }))}</span>`;
    const cw = DG.savedCurrentWind(w, Date.now());
    windDirNow = cw ? Object.assign(cw, { stale: old, place: w.place || FORECAST.name, fetchedAt: w.fetchedAt }) : null;
    const now = cw ? `<p class="w-now">${DGArt2.compass(cw.towardDeg, 'mini')}<span>${cw.speed != null ? `<b class="w-speed">${cw.speed} km/h</b> ` : ''}${esc(T('w_dir', { from: T('dir_' + cw.from), toward: T('dir_' + cw.toward) }))}</span></p>` : '';
    const gust = old ? '' : `<p class="w-gust"><span class="lvl ${lvl}">${esc(T('w_lvl_' + lvl))}</span> ${esc(T('w_gustLine', { g: w.maxGust }))}</p>`;
    $('windBody').innerHTML = `<p class="w-top"><b>${esc(T('w_place'))}</b> ${badge}</p>${old ? `<p class="w-gust">${esc(T('w_oldLine', { when: fmtDate(w.fetchedAt), g: w.maxGust }))}</p>` : now + gust}
      <p class="w-do">${esc(T(old ? 'w_do_old' : 'w_do_' + lvl))}</p>${windMore(w, note)}`;
  }

  /* ---------------- network ---------------- */
  function netBadge() { const on = navigator.onLine; $('net').textContent = on ? 'online' : 'offline · saving on this phone'; $('net').classList.toggle('off', !on); }

  /* ---------------- events ---------------- */
  function bind() {
    document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', async () => {
      const v = b.dataset.go;
      if (v === 'check') { if (cur) { go('check'); step(cur.step || 1); } else { const d = await DGStore.get('kv', 'draft'); startCheck(d && d.value); } return; }
      go(v);
    }));
    $('btnStart').addEventListener('click', async () => {
      await clearDraft(); startCheck(null);
      const m = document.querySelector('input[name=homeMode]:checked');
      if (m && m.value === 'quick' && cur) { cur.mode = 'quick'; if (window.DGStages) DGStages.renderAll(); saveDraft(); updateRaml(); }
    });
    // discreet appearance control (scene light); automatic UAE time stays the default
    $('btnLook').addEventListener('click', () => { const p = $('lookPop'), open = p.hidden; p.hidden = !open; $('btnLook').setAttribute('aria-expanded', String(open)); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('lookPop').hidden) { $('lookPop').hidden = true; $('btnLook').setAttribute('aria-expanded', 'false'); $('btnLook').focus(); } });
    $('btnResume').addEventListener('click', async () => { const d = await DGStore.get('kv', 'draft'); if (d) startCheck(d.value); });
    document.querySelectorAll('[data-cancel]').forEach(b => b.addEventListener('click', async () => { await clearDraft(); cur = null; go('home'); toast('Mission cancelled.'); }));
    document.addEventListener('change', e => {
      const t = e.target;
      if (t.matches('input[type=file][data-photo], input[type=file][data-area]')) onPhotoInput(e);
      if (t.dataset.areana && cur) { const id = t.dataset.areana; if (t.checked) { cur.areas[id] = { na: true, reason: '' }; } else delete cur.areas[id]; renderAreas(); saveDraft(); updateRaml(); }
      if (t.dataset.areareason && cur) { const id = t.dataset.areareason; cur.areas[id] = { na: true, reason: t.value }; renderAreas(); const sel = $('nas-' + id); if (sel) sel.focus(); saveDraft(); updateRaml(); }
      if (t.name === 'canister' && cur) { cur.canister = t.value; saveDraft(); updateRaml(); }
      if (t.id === 'ramlOn') setRamlPref(t.checked ? 'open' : 'off');
      if (t.id === 'privOk') exportButtons();
      if (t.id === 'guideFade') $('guideGhost').style.opacity = t.value / 100;
      if (t.id === 'revBefore' && cur) { cur.reviewedBefore = t.checked; saveDraft(); }
      if (t.id === 'revAfter' && cur) { cur.reviewedAfter = t.checked; saveDraft(); }
      if (t.name === 'fire' && cur) { cur.fire = t.value; saveDraft(); updateRaml(); }
      if (t.id === 'locConsent' && cur) { cur.locationConsent = t.checked; $('locBox').hidden = !t.checked; if (!t.checked) { cur.location = null; $('locStatus').textContent = 'No location yet.'; } saveDraft(); }
    });
    document.addEventListener('click', async e => {
      const t = e.target.closest('[data-bump],[data-zero],[data-view],[data-delinsp],[data-delrep],[data-mk],[data-areadone],[data-areaback],[data-collect],[data-intro],[data-guide],#btnGuide,#btnReplay');
      if (!t) return;
      if (t.dataset.intro) { introAction(t.dataset.intro); return; }
      if (t.dataset.guide) { if (t.dataset.guide === 'shoot') shootGuide(); else closeGuide(); return; }
      if (t.id === 'btnGuide') { openGuide(); return; }
      if (t.id === 'btnReplay') { if (viewing && window.DGReplay) DGReplay.replay(viewing); return; }
      if (t.dataset.collect && cur && cur.step === 3) { bump('after', t.dataset.collect, -1); buzz(15); return; }
      if (t.dataset.mk && cur) { walkAndOpen(t.dataset.mk); return; }
      if (t.dataset.areadone && cur) { confirmArea(t.dataset.areadone); return; }
      if (t.dataset.areaback && cur) { closeArea(); return; }
      if (t.dataset.bump) { const [w, id, d] = t.dataset.bump.split(':'); bump(w, id, +d); }
      if (t.dataset.zero) { bump('after', t.dataset.zero, -999); }
      if (t.dataset.view) { e.preventDefault(); const r = await DGStore.get('inspections', t.dataset.view); if (r) showRecord(r); }
      if (t.dataset.delinsp) { e.preventDefault(); if (t.dataset.confirm === '1') { await DGStore.del('inspections', t.dataset.delinsp); renderHistory(); } else { t.dataset.confirm = '1'; t.textContent = 'Tap again to delete'; } }
      if (t.dataset.delrep) { e.preventDefault(); if (t.dataset.confirm === '1') { await DGStore.del('reports', t.dataset.delrep); renderReports(); } else { t.dataset.confirm = '1'; t.textContent = 'Tap again to delete'; } }
    });
    $('toS2').addEventListener('click', () => { const r = reasonsS1(); showBlock('s1Block', r); if (!r.length) { if (cur.mode === 'quick') enterS3(); else { renderAreas(); step(2); } } });
    $('toS3').addEventListener('click', () => {
      const r = reasonsS2().concat(DGStages.reasonsS2()); showBlock('s2Block', r);
      if (!r.length) enterS3();
    });
    $('toS4').addEventListener('click', () => {
      const r = reasonsS3();
      if (r.length) {
        showBlock('s3Block', r);
        $('s3Block').insertAdjacentHTML('beforeend', '<button class="btn ghost small" type="button" id="forceInc">Save as incomplete inspection instead</button>');
        $('forceInc').addEventListener('click', () => finish(true));
        return;
      }
      showBlock('s3Block', null); finish(false);
    });
    $('btnAi').addEventListener('click', runAi);
    $('backS1').addEventListener('click', () => step(1));
    $('backS2').addEventListener('click', () => step(cur && cur.mode === 'quick' ? 1 : 2));
    DGStages.bind(); DGStagesExtra.bind();
    $('btnHome').addEventListener('click', () => { viewing = null; go('home'); });
    $('btnDownload').addEventListener('click', downloadRecord);
    $('btnShare').addEventListener('click', shareRecord);
    $('btnLegacyDl').addEventListener('click', downloadLegacy);
    $('btnLegacyShare').addEventListener('click', shareLegacy);
    $('ramlMin').addEventListener('click', () => setRamlPref('min'));
    $('ramlOpen').addEventListener('click', () => setRamlPref('open'));
    $('btnGps').addEventListener('click', async () => { $('locStatus').textContent = 'Getting location…'; const r = await gps(); if (r.ok) { cur.location = r; $('locStatus').textContent = 'Location: ' + r.label; } else { $('locStatus').textContent = r.error + ' (Location not set.)'; } saveDraft(); });
    $('btnLocManual').addEventListener('click', () => { const r = DG.parseManualLocation($('locManual').value); if (r.ok) { cur.location = r; $('locStatus').textContent = 'Location: ' + r.label; saveDraft(); } else $('locStatus').textContent = r.error; });
    $('rGps').addEventListener('click', async () => { $('rLocStatus').textContent = 'Getting location…'; const r = await gps(); if (r.ok) { reportLoc = r; $('rLocStatus').textContent = 'Location: ' + r.label; } else { reportLoc = null; $('rLocStatus').textContent = r.error + ' Location not set.'; } });
    $('rLocSet').addEventListener('click', () => { const r = DG.parseManualLocation($('rLocManual').value); if (r.ok) { reportLoc = r; $('rLocStatus').textContent = 'Location: ' + r.label; } else $('rLocStatus').textContent = r.error; });
    $('rSave').addEventListener('click', saveReport);
    $('rExport').addEventListener('click', exportReports);
    $('hExport').addEventListener('click', exportHistory);
    $('hDelAll').addEventListener('click', e => deleteAll(e.currentTarget));
    $('demoAdd').addEventListener('click', addDemo);
    $('demoDel').addEventListener('click', delDemo);
    document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-wind-refresh]')) loadWind(true); });
    document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-about]'); if (!a) return; e.preventDefault(); go('history'); const d = $('about'); d.open = true; d.scrollIntoView({ block: 'start' }); const h = d.querySelector('h2'); h.tabIndex = -1; h.focus({ preventScroll: true }); });
    addEventListener('online', () => { netBadge(); loadWind(false); });
    addEventListener('offline', netBadge);
  }

  /* ---------------- start ---------------- */
  let heroSand = null;
  /** Home scene: the light follows UAE time unless a preview is chosen (preview changes the picture only). */
  function renderHero() {
    const tod = DGScene.current();
    $('heroArt').innerHTML = DGScene.landscape(tod);
    $('heroArt').closest('.hero').dataset.tod = tod;
    document.querySelectorAll('[data-tod]').forEach(b => b.setAttribute('aria-pressed', String((b.dataset.tod === 'auto' && !DGScene.preview) || b.dataset.tod === DGScene.preview)));
    const auto = DGScene.todFor(Date.now());
    $('todNote').textContent = DGScene.preview ? T('tod_previewing', { tod: T('tod_' + DGScene.preview) }) : T('tod_auto', { tod: T('tod_' + auto) });
  }
  async function init() {
    $('logoSlot').innerHTML = DGArt.logo();
    renderHero();
    DGScene.parallax($('heroArt'));
    heroSand = DGScene.particles($('heroSand'), () => windDirNow);
    document.addEventListener('dg:tod', () => { renderHero(); });
    ['pointerdown', 'keydown'].forEach(ev => document.addEventListener(ev, ramlWake, { passive: true }));
    ramlWake();
    $('windIc').innerHTML = ic('wind');
    $('ramlMin').innerHTML = ic('minus');
    document.querySelectorAll('[data-icon]').forEach(el => { el.outerHTML = ic(el.dataset.icon); });
    DGI18n.apply();
    $('chOpenArt').innerHTML = DGArt2.sceneSvg(DGArt2.SCENES[0]);
    window.__dgGoChallenge = () => go('challenge');
    window.__dgGoHome = () => go('home');
    window.__dgStartMission = () => { $('btnStart').click(); };
    document.addEventListener('click', e => { const b = e.target.closest('[data-tod]'); if (b) DGScene.setPreview(b.dataset.tod === 'auto' ? null : b.dataset.tod); });
    DGChallenge.bind();
    $('btnChallenge').addEventListener('click', () => DGChallenge.open());
    $('btnLang').addEventListener('click', () => DGI18n.setLang(DGI18n.lang === 'ar' ? 'en' : 'ar'));
    document.addEventListener('dg:lang', () => { renderHero(); if (currentView === 'home' || currentView === 'history') renderHome(); if (cur && currentView === 'check' && window.DGStages) { DGStages.renderAll(); renderMap(); } loadWind(false); });
    applyRamlPref();
    bind(); netBadge();
    const mode = await DGStore.open();
    if (mode !== 'indexeddb') { const b = $('storageBanner'); b.hidden = false; b.textContent = 'This browser is not letting DesertGuard save data (private browsing?). Checkouts will be lost when you close the page. Use a normal browser window to keep records.'; }
    else DGStore.persist();
    go('home'); loadWind(false);
    $('guideDlg').addEventListener('close', stopGuide);
    $('guideFade').addEventListener('input', e => { $('guideGhost').style.opacity = e.target.value / 100; });
    $('intro').addEventListener('close', () => { try { localStorage.setItem(INTRO_KEY, 'seen'); } catch (e) {} });
    if (!introSeen()) openIntro();
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }
  // Test hook (read-only helpers for automated acceptance tests)
  window.__dg = { exportButtons, get cur() { return cur; }, get viewing() { return viewing; }, get recordReady() { return recordReady; }, get legacyReady() { return legacyReady; },
                  get activeArea() { return activeArea; }, openIntro, closeIntro, finish, startCheck, step, loadPhoto, onPhotoInput, bump, openArea, confirmArea, updateRaml, renderWind,
                  ramlIdleNow() { clearTimeout(ramlIdleT); ramlResting = true; updateRaml(); }, ramlWake };
  window.__dgApp = { get cur() { return cur; }, saveDraft, renderMap, updateRaml, showBlock, gps, fmtDate, toast, buzz, renderCats,
                     setEvent(e) { ramlEvent = e; }, get windDirNow() { return windDirNow; }, get activeArea() { return activeArea; }, get viewing() { return viewing; } };
  init();
})();
