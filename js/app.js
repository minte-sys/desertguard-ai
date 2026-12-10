/* DesertGuard AI: user interface. Rules live in js/logic.js; storage in js/store.js. */
(function () {
  'use strict';
  const CFG = DG.CFG;
  const $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmtDate = iso => { try { return new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }); } catch (e) { return iso; } };
  const newId = p => p + '-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
  const FORECAST = { lat: 23.00, lon: 54.06, name: 'Tal Moreeb area (approx. 23.00 N, 54.06 E)' };

  let cur = null;          // inspection in progress
  let viewing = null;      // finished record being shown
  let recordReady = false;
  let reportLoc = null;

  /* ---------------- helpers ---------------- */
  function toast(t) { const el = $('toast'); el.textContent = t; el.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(() => el.classList.remove('show'), 3200); }
  function showBlock(id, reasons) {
    const el = $(id);
    if (!reasons || !reasons.length) { el.innerHTML = ''; return; }
    el.innerHTML = 'You can’t continue yet:<ul>' + reasons.map(r => '<li>' + esc(r) + '</li>').join('') + '</ul>';
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  function dial(raw) {
    const g = DG.gauge(raw), r = 30, C = 2 * Math.PI * r, off = C * (1 - g / 100);
    const col = raw === 0 ? '#2a7148' : raw <= 30 ? '#8a5a00' : '#a52a20';
    return `<svg width="76" height="76" viewBox="0 0 76 76" aria-hidden="true"><circle cx="38" cy="38" r="${r}" fill="none" stroke="#e8d9bd" stroke-width="10"/><circle cx="38" cy="38" r="${r}" fill="none" stroke="${col}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${off}" transform="rotate(-90 38 38)"/></svg>`;
  }

  /* ---------------- navigation ---------------- */
  function go(view) {
    ['home', 'check', 'reports', 'history'].forEach(v => {
      $('v-' + v).hidden = v !== view;
      $('n-' + v).setAttribute('aria-current', v === view ? 'page' : 'false');
    });
    if (view === 'home') renderHome();
    if (view === 'reports') renderReports();
    if (view === 'history') renderHistory();
    window.scrollTo(0, 0);
  }
  function step(n) {
    [1, 2, 3, 4].forEach(i => { $('s' + i).hidden = i !== n; });
    document.querySelectorAll('#steps li').forEach(li => { const s = +li.dataset.s; li.classList.toggle('on', s === n); li.classList.toggle('done', s < n); });
    if (cur) { cur.step = n; saveDraft(); }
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
      exportedAt: null, sharedAt: null
    };
  }

  function startCheck(resume) {
    cur = resume || blankInspection();
    viewing = null;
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
    renderCats('before'); renderCats('after'); renderAreas();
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
      box.querySelector('.ph-txt').textContent = 'Tap to retake';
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
      renderAreas(); if (!ph.ok) $('am-' + area).innerHTML = '<span class="err">' + esc(ph.error) + '</span>';
      saveDraft(); return;
    }
    $(which === 'before' ? 'pBeforeMsg' : 'pAfterMsg').textContent = 'Opening photo…';
    const ph = await loadPhoto(file);
    cur.photos[which] = ph.ok ? ph : null;
    setPhotoUI(which, ph); saveDraft();
  }

  /* ---------------- counts ---------------- */
  function renderChi(which) {
    const counts = cur[which], raw = DG.chi(counts), n = DG.totalItems(counts);
    $(which === 'before' ? 'chiBefore' : 'chiAfter').innerHTML = `${dial(raw)}<div><div class="lab">Camel Hazard Index ${which === 'before' ? 'before' : 'still on the ground'}</div><div class="big">${raw}</div><div class="lab">${n} item${n === 1 ? '' : 's'} counted · gauge shows up to 100; the number is not capped</div></div>`;
  }
  function renderCats(which) {
    const el = $(which === 'before' ? 'catsBefore' : 'catsAfter');
    el.innerHTML = CFG.categories.map(c => `
      <div class="cat"><div class="nm">${esc(c.en)}<span class="w" title="Provisional hazard weight">×${c.weight}</span><small dir="rtl" lang="ar">${esc(c.ar)}</small></div>
      <div class="ctr">${which === 'after' ? `<button type="button" data-zero="${c.id}" aria-label="Set ${esc(c.en)} to zero" title="All removed">0</button>` : ''}
        <button type="button" data-bump="${which}:${c.id}:-1" aria-label="Fewer ${esc(c.en)}">−</button>
        <output id="${which}_${c.id}" aria-live="polite">${cur[which][c.id]}</output>
        <button type="button" data-bump="${which}:${c.id}:1" aria-label="More ${esc(c.en)}">+</button></div></div>`).join('');
    renderChi(which);
  }
  function bump(which, id, d) {
    const v = Math.max(0, Math.min(999, (cur[which][id] || 0) + d));
    cur[which][id] = v; $(which + '_' + id).textContent = v; renderChi(which); saveDraft();
  }

  /* ---------------- areas ---------------- */
  function areaProgress() {
    const done = CFG.areas.filter(a => DG.areaState(cur, a.id)).length;
    $('areaBar').style.width = (done / CFG.areas.length * 100) + '%';
    $('areaCount').textContent = `${done} of ${CFG.areas.length} areas done`;
    CFG.areas.forEach(a => { const el = document.querySelector(`.area[data-area-card="${a.id}"]`); if (el) el.classList.toggle('done', !!DG.areaState(cur, a.id)); });
  }
  function renderAreas() {
    $('areas').innerHTML = CFG.areas.map(a => {
      const ph = cur.areaPhotos[a.id], na = cur.areas[a.id] && cur.areas[a.id].na, reason = na ? cur.areas[a.id].reason : '';
      return `<div class="card area ${DG.areaState(cur, a.id) ? 'done' : ''}" data-area-card="${a.id}">
        <h3>${esc(a.en)}</h3><p class="hint">${esc(a.hint)}</p>
        <label class="photo small ${ph ? 'has' : ''}" style="${ph ? `background-image:url(${ph.dataUrl})` : ''}" ${na ? 'hidden' : ''}><span class="ph-txt">${ph ? 'Tap to retake' : 'Photo of this area (required)'}</span>
          <input type="file" accept="image/*" capture="environment" data-area="${a.id}" aria-label="Photo of ${esc(a.en)}"></label>
        <div class="msg" id="am-${a.id}">${ph ? '<span class="ok">Photo saved.</span>' + (ph.warnings.length ? ' <span class="warn">Check: ' + esc(ph.warnings[0]) + '</span>' : '') : ''}</div>
        <label class="check"><input type="checkbox" data-areana="${a.id}" ${na ? 'checked' : ''}> Not applicable</label>
        <div ${na ? '' : 'hidden'} id="nar-${a.id}"><label class="lbl" for="nas-${a.id}">Why?</label>
          <select id="nas-${a.id}" data-areareason="${a.id}"><option value="">Choose a reason</option>${CFG.areaNaReasons.map(r => `<option ${r === reason ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select></div>
      </div>`;
    }).join('');
    areaProgress();
  }

  /* ---------------- AI suggestions (beta) ---------------- */
  let aiPending = null;
  async function runAi() {
    const out = $('aiOut');
    if (!cur || !cur.photos.before || !cur.photos.before.ok) { out.textContent = 'Add the "before" photo first.'; return; }
    out.textContent = 'Looking at the photo… (first use downloads about 5 MB and needs signal)';
    const r = await DGDetect.suggest(cur.photos.before.dataUrl);
    if (!r.ok) { out.textContent = r.error; return; }
    aiPending = r;
    if (!r.groups.length) { out.textContent = 'The model found none of the objects it knows (bottles, cups, wine glasses, some foods). Count manually.'; return; }
    const catName = id => CFG.categories.find(c => c.id === id).en;
    out.innerHTML = '<p>The model found these objects. For each one, choose the waste category, or “not litter”. Nothing is added until you confirm.</p>' +
      r.groups.map((g, i) => `<div class="ai-row"><b>${g.n} × “${esc(g.raw)}”</b> <span class="fine">(confidence up to ${Math.round(g.maxConf * 100)}%. ${esc(g.note)})</span>
        <br><select data-aicat="${i}" aria-label="Category for ${esc(g.raw)}"><option value="">Not litter / ignore</option>${g.options.map(o => `<option value="${o}">${esc(catName(o))}</option>`).join('')}</select>
        <input type="number" min="0" max="${g.n}" step="1" value="${g.n}" data-ain="${i}" aria-label="How many are litter" style="width:5em"></div>`).join('') +
      '<button type="button" class="linkbtn" id="aiApply">Add my confirmed choices</button>';
    $('aiApply').addEventListener('click', () => {
      const confirmed = aiPending.groups.map((g, i) => ({ category: document.querySelector(`[data-aicat="${i}"]`).value, n: parseInt(document.querySelector(`[data-ain="${i}"]`).value, 10) }));
      const before = DGDetect.applyConfirmed(cur.before, confirmed);
      const used = confirmed.some(c => c.category && c.n > 0);
      cur.before = before;
      if (used) { cur.countingMethod = 'ai_assisted'; cur.aiModel = aiPending.model; cur.aiConfirmed = confirmed.filter(c => c.category && c.n > 0); }
      renderCats('before'); saveDraft();
      out.textContent = used ? 'Added your confirmed choices (counts are raised, never lowered). Check every category yourself; the model cannot see most desert litter.' : 'Nothing added.';
    });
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
    return r;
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
      areasChecked: CFG.areas.filter(a => DG.areaState(cur, a.id)).length, configVersion: CFG.version
    });
    const saved = await DGStore.put('inspections', rec);
    if (!saved.ok) toast(saved.error);
    await clearDraft();
    cur = null;
    showRecord(rec, saved.ok ? (saved.where === 'device' ? 'Saved on this phone.' : 'Kept until this page is closed (storage unavailable).') : saved.error);
  }

  function showRecord(rec, savedNote) {
    viewing = rec; recordReady = false;
    go('check'); step(4);
    const r = rec.chiReduction, ir = rec.itemReduction;
    const ev = rec.evidence || DG.evidenceSummary(rec), sign = v => (v < 0 ? '+' + (-v) : '−' + v);
    let html = `<h3>Result</h3><p><span class="pill ${rec.status}">${esc(DG.STATUS_TEXT[rec.status])}</span>${rec.demo ? ' <span class="pill demo">DEMO</span>' : ''}</p>
      <dl class="kv"><dt>Camel Hazard Index</dt><dd>${rec.chiBefore} → ${rec.chiAfter} (${sign(r.abs)}, ${DG.pctText(r)})</dd>
      <dt>Items recorded</dt><dd>${rec.itemsBefore} → ${rec.itemsAfter} (${sign(ir.abs)}, ${DG.pctText(ir)})</dd>
      <dt>Inspection</dt><dd>Reported by the user</dd>
      <dt>Photo evidence</dt><dd>Before ${ev.beforePhoto ? 'yes' : 'no'} · after ${ev.afterPhoto ? 'yes' : 'no'} · areas photographed ${ev.areasPhotographed} of ${ev.areasTotal}${ev.areasNotApplicable ? ` (${ev.areasNotApplicable} not applicable)` : ''}</dd>
      <dt>AI assistance</dt><dd>${ev.aiAssisted ? 'Used; every suggestion confirmed by the user' : 'Not used; counts entered manually'}</dd>
      <dt>Independent verification</dt><dd>None. The app cannot verify that a site is clean.</dd></dl>`;
    const safety = rec.safety || DG.safetyHazards(rec);
    if (safety.length) html += '<p><b>Immediate safety hazards, deal with these first:</b></p><ul>' + safety.map(h => `<li><b>${esc(h.en)}</b>: ${esc(h.advice)}</li>`).join('') + '</ul>';
    if (rec.status === 'waste_remains' && rec.remaining.length) html += '<p><b>To finish cleaning (highest hazard first):</b></p><ul>' + rec.remaining.map(x => `<li><b>${x.count} × ${esc(x.en)}</b>: ${esc(x.advice)}</li>`).join('') + '</ul><p class="fine">Take everything with you to an authorised waste collection point. Never leave bags in the desert, even tied.</p>';
    if (rec.status === 'incomplete') html += '<p><b>Missing evidence:</b></p><ul>' + rec.reasons.map(x => `<li>${esc(x)}</li>`).join('') + '</ul>';
    if (rec.status === 'complete') html += '<p class="muted">This means no waste was recorded in this inspection. It is not proof that the whole site is clean.</p>';
    if (savedNote) html += `<p class="fine">${esc(savedNote)}</p>`;
    $('resultCard').innerHTML = html;
    $('recordTitle').textContent = rec.status === 'complete' ? 'Campsite Cleanup Record' : 'Inspection summary (not a cleanup record)';
    $('btnDownload').disabled = true; $('btnShare').disabled = true; $('recordState').textContent = 'Preparing record…'; $('privOk').checked = false;
    drawRecord(rec).then(() => {
      recordReady = true; exportButtons();
      $('recordState').textContent = 'Record ready. ' + stateText(rec);
    }).catch(() => { $('recordState').textContent = 'The record image could not be prepared. Your inspection is still saved.'; });
  }
  /** Save/share need: record fully drawn (photos loaded) AND the privacy check ticked. */
  function exportButtons() {
    const ok = recordReady && !!viewing && $('privOk').checked;
    $('btnDownload').disabled = !ok; $('btnShare').disabled = !ok || !navigator.share;
  }
  function stateText(rec) {
    const s = ['Saved on this phone'];
    if (rec.exportedAt) s.push('exported ' + fmtDate(rec.exportedAt));
    if (rec.sharedAt) s.push('shared by you ' + fmtDate(rec.sharedAt));
    return s.join(' · ') + '.';
  }

  function loadImg(src) { return new Promise(res => { if (!src) return res(null); const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; }); }

  async function drawRecord(rec) {
    const cv = $('record'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
    const [ib, ia] = await Promise.all([loadImg(rec.photos.before && rec.photos.before.dataUrl), loadImg(rec.photos.after && rec.photos.after.dataUrl)]);
    g.fillStyle = '#fffaf1'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#7a4a1e'; g.fillRect(0, 0, W, 110);
    g.fillStyle = '#fff'; g.font = 'bold 40px system-ui,sans-serif';
    g.fillText(rec.status === 'complete' ? 'Campsite Cleanup Record' : 'Inspection summary', 40, 62);
    g.font = '20px system-ui,sans-serif'; g.fillText('DesertGuard AI · prototype · not an official certificate', 40, 94);
    const col = { complete: '#2a7148', waste_remains: '#8a5a00', incomplete: '#a52a20' }[rec.status];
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
    line('Inspection', `reported by the user · categories reviewed ${rec.reviewedBefore && rec.reviewedAfter ? 'yes' : 'no'}`);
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
    const rows = [head].concat(list.map(r => [r.id, r.demo ? 'DEMO (fictional)' : 'no', r.finished, r.status, r.location && r.location.label, r.chiBefore, r.chiAfter, r.chiReduction.abs, r.chiReduction.pct, r.itemsBefore, r.itemsAfter, r.areasChecked, r.fire, r.countingMethod, r.configVersion]
      .concat(CFG.categories.map(c => r.before[c.id]), CFG.categories.map(c => r.after[c.id]))));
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
    const list = (await DGStore.all('inspections')).filter(r => !r.demo);
    const reps = (await DGStore.all('reports')).filter(r => !r.demo);
    const done = list.filter(r => r.status === 'complete');
    const removed = list.reduce((a, r) => a + Math.max(0, r.itemReduction.abs), 0);
    $('stats').innerHTML = [[list.length, 'checkouts on this phone'], [done.length, 'with no visible waste recorded'], [removed, 'items recorded as removed'], [reps.length, 'waste reports saved']]
      .map(([v, l]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join('');
    const draft = await DGStore.get('kv', 'draft');
    $('btnResume').hidden = !(draft && draft.value);
  }
  async function loadWind(force) {
    const saved = await DGStore.get('kv', 'wind');
    if (saved) renderWind(saved.value, false);
    if (!navigator.onLine) { if (!saved) $('windBody').innerHTML = '<p>No forecast saved yet and you are offline. Whatever the wind, keep bags closed and inside your car.</p>'; return; }
    if (saved && !force && !DG.isStale(saved.value.fetchedAt, Date.now())) return;
    try {
      const url = `https://api.open-meteo.com/v1/forecast?latitude=${FORECAST.lat}&longitude=${FORECAST.lon}&hourly=wind_speed_10m,wind_gusts_10m&forecast_days=2&timezone=Asia%2FDubai&wind_speed_unit=kmh`;
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 12000);
      const res = await fetch(url, { signal: ctl.signal }); clearTimeout(t);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const sum = DG.summariseWind(await res.json(), Date.now());
      if (!sum) throw new Error('empty forecast');
      const value = Object.assign(sum, { fetchedAt: new Date().toISOString(), place: FORECAST.name });
      await DGStore.put('kv', { id: 'wind', value });
      renderWind(value, true);
    } catch (e) {
      if (saved) renderWind(saved.value, false, 'Could not refresh the forecast just now.');
      else $('windBody').innerHTML = '<p>Forecast unavailable right now. Whatever the wind, keep bags closed and inside your car.</p>';
    }
  }
  function renderWind(w, live, note) {
    const stale = DG.isStale(w.fetchedAt, Date.now());
    const lvl = DG.windLevel(w.maxGust);
    const badge = live ? '<span class="badge live">Live</span>' : stale ? '<span class="badge stale">Saved, may be out of date</span>' : '<span class="badge saved">Saved forecast</span>';
    const advice = (stale && !live) ? 'This saved forecast may be out of date, so do not rely on it. Whatever the wind, keep rubbish tied in closed bags inside the car, never on the sand.' : {
      strong: 'Strong gusts can carry bags, foam and wrappers a long way. Pack rubbish into closed bags now and put them inside the car, not on the sand.',
      moderate: 'Gusty enough to move light plastic. Keep rubbish bags tied and inside the car or a closed box.',
      lighter: 'Lighter gusts still move empty bags and wrappers. Keep rubbish tied and inside the car.'
    }[lvl];
    $('windBody').innerHTML = (stale && !live) ? `<p>Saved forecast from ${fmtDate(w.fetchedAt)}: gusts up to ${w.maxGust} km/h at that time ${badge}</p><p>${advice}</p>
      <p class="fine">Forecast for ${esc(w.place || FORECAST.name)} from Open-Meteo. Tap “Refresh forecast” when you have signal.${note ? ' ' + esc(note) : ''}</p>` : `<p><span class="lvl ${lvl}">${{ strong: 'Strong gusts', moderate: 'Moderate gusts', lighter: 'Lighter gusts' }[lvl]}</span> up to <b>${w.maxGust} km/h</b>${w.maxSpeed != null ? ` (wind up to ${w.maxSpeed} km/h)` : ''} in the next 24 h ${badge}</p>
      <p>${advice}</p>
      <p class="fine">Forecast for ${esc(w.place || FORECAST.name)} from Open-Meteo, retrieved ${fmtDate(w.fetchedAt)}. Levels (20 and 40 km/h gusts) are provisional, not validated for litter. Nobody is alerted automatically.${note ? ' ' + esc(note) : ''}</p>`;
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
    $('btnStart').addEventListener('click', async () => { await clearDraft(); startCheck(null); });
    $('btnResume').addEventListener('click', async () => { const d = await DGStore.get('kv', 'draft'); if (d) startCheck(d.value); });
    document.querySelectorAll('[data-cancel]').forEach(b => b.addEventListener('click', async () => { await clearDraft(); cur = null; go('home'); toast('Checkout cancelled.'); }));
    document.addEventListener('change', e => {
      const t = e.target;
      if (t.matches('input[type=file][data-photo], input[type=file][data-area]')) onPhotoInput(e);
      if (t.dataset.areana && cur) { const id = t.dataset.areana; if (t.checked) { cur.areas[id] = { na: true, reason: '' }; } else delete cur.areas[id]; renderAreas(); saveDraft(); }
      if (t.dataset.areareason && cur) { const id = t.dataset.areareason; cur.areas[id] = { na: true, reason: t.value }; areaProgress(); saveDraft(); }
      if (t.name === 'canister' && cur) { cur.canister = t.value; saveDraft(); }
      if (t.id === 'privOk') exportButtons();
      if (t.id === 'revBefore' && cur) { cur.reviewedBefore = t.checked; saveDraft(); }
      if (t.id === 'revAfter' && cur) { cur.reviewedAfter = t.checked; saveDraft(); }
      if (t.name === 'fire' && cur) { cur.fire = t.value; saveDraft(); }
      if (t.id === 'locConsent' && cur) { cur.locationConsent = t.checked; $('locBox').hidden = !t.checked; if (!t.checked) { cur.location = null; $('locStatus').textContent = 'No location yet.'; } saveDraft(); }
    });
    document.addEventListener('click', async e => {
      const t = e.target.closest('[data-bump],[data-zero],[data-view],[data-delinsp],[data-delrep]');
      if (!t) return;
      if (t.dataset.bump) { const [w, id, d] = t.dataset.bump.split(':'); bump(w, id, +d); }
      if (t.dataset.zero) { bump('after', t.dataset.zero, -999); }
      if (t.dataset.view) { e.preventDefault(); const r = await DGStore.get('inspections', t.dataset.view); if (r) showRecord(r); }
      if (t.dataset.delinsp) { e.preventDefault(); if (t.dataset.confirm === '1') { await DGStore.del('inspections', t.dataset.delinsp); renderHistory(); } else { t.dataset.confirm = '1'; t.textContent = 'Tap again to delete'; } }
      if (t.dataset.delrep) { e.preventDefault(); if (t.dataset.confirm === '1') { await DGStore.del('reports', t.dataset.delrep); renderReports(); } else { t.dataset.confirm = '1'; t.textContent = 'Tap again to delete'; } }
    });
    $('toS2').addEventListener('click', () => { const r = reasonsS1(); showBlock('s1Block', r); if (!r.length) { renderAreas(); step(2); } });
    $('toS3').addEventListener('click', () => {
      const r = reasonsS2(); showBlock('s2Block', r);
      if (!r.length) {
        // "after" counts start from "before" counts unless the user already edited them
        if (!cur.afterInitialised) { cur.after = Object.assign({}, cur.before); cur.afterInitialised = true; renderCats('after'); }
        step(3);
      }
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
    $('backS2').addEventListener('click', () => step(2));
    $('btnHome').addEventListener('click', () => { viewing = null; go('home'); });
    $('btnDownload').addEventListener('click', downloadRecord);
    $('btnShare').addEventListener('click', shareRecord);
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
    $('btnWind').addEventListener('click', () => loadWind(true));
    addEventListener('online', () => { netBadge(); loadWind(false); });
    addEventListener('offline', netBadge);
  }

  /* ---------------- start ---------------- */
  async function init() {
    bind(); netBadge();
    const mode = await DGStore.open();
    if (mode !== 'indexeddb') { const b = $('storageBanner'); b.hidden = false; b.textContent = 'This browser is not letting DesertGuard save data (private browsing?). Checkouts will be lost when you close the page. Use a normal browser window to keep records.'; }
    else DGStore.persist();
    go('home'); loadWind(false);
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('sw.js').catch(() => {});
    }
  }
  // Test hook (read-only helpers for automated acceptance tests)
  window.__dg = { exportButtons, get cur() { return cur; }, get viewing() { return viewing; }, get recordReady() { return recordReady; }, finish, startCheck, step, loadPhoto, onPhotoInput, bump };
  init();
})();
