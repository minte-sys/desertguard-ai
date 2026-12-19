/*
 * DesertGuard v0.7 Guardian stages, part 2: AI Blind Spot Mode, Wildlife Hazard View, Second Pair of Eyes.
 * Every number here comes from what the user tapped. Nothing claims AI accuracy: the AI is a general-purpose
 * object model (see js/detect.js) and every suggestion is accepted, rejected or corrected by a person.
 */
(function (root) {
  const $ = id => document.getElementById(id);
  const T = (k, v) => DGI18n.T(k, v);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const CFG = DG.CFG;
  const app = () => root.__dgApp;
  const cur = () => app() && app().cur;
  const ic = (n, c) => DGArt.icon(n, c);
  const cat = id => CFG.categories.find(c => c.id === id);
  const cname = id => DGI18n.catName(cat(id));
  const save = () => app().saveDraft();

  /* =================== AI Blind Spot Mode =================== */
  function ai() { const c = cur(); if (!c.ai) c.ai = { ran: false, suggestions: [], humanAdded: {}, blindChecked: [] }; return c.ai; }
  /** Called by app.js after the model ran (or failed). r = DGDetect.suggest() result. */
  function onAiResult(r) {
    const a = ai();
    if (!r.ok) { a.ran = false; a.error = r.error; }
    else {
      a.ran = true; a.error = null; a.model = r.model; a.at = new Date().toISOString();
      a.suggestions = r.groups.map((g, i) => ({ id: 's' + i, raw: g.raw, n: g.n, conf: g.maxConf, note: g.note, options: g.options, cat: g.options[0] || '', state: 'pending' }));
    }
    save(); renderBlind();
  }
  /** Counts are raised to at least the number the person confirmed for that category (never lowered, never added twice). */
  function applyAccepted() {
    const c = cur(), a = ai(), want = {};
    for (const s of a.suggestions) if ((s.state === 'accepted' || s.state === 'corrected') && s.cat) want[s.cat] = (want[s.cat] || 0) + s.n;
    for (const k of Object.keys(want)) c.before[k] = Math.max(c.before[k] || 0, want[k]);
    if (Object.keys(want).length) { c.countingMethod = 'ai_assisted'; c.aiModel = a.model; }
    app().renderCats('before');
  }
  function aiAction(id, act) {
    const a = ai(), s = a.suggestions.find(x => x.id === id); if (!s) return;
    if (act === 'accept') { s.state = 'accepted'; s.cat = s.options[0]; s.picking = false; }
    if (act === 'reject') { s.state = 'rejected'; s.picking = false; }
    if (act === 'correct') { s.picking = !s.picking; }
    if (act === 'correctok') { const v = $('aic-' + id).value; if (!v) return; s.cat = v; s.state = 'corrected'; s.picking = false; }
    if (act === 'undo') { s.state = 'pending'; s.picking = false; }
    applyAccepted(); save(); renderBlind();
    const f = document.querySelector(`[data-ai="${id}|undo"],[data-ai="${id}|accept"]`); if (f) f.focus();
  }
  function blindAction(id, act) {
    const a = ai(), c = cur(); a.humanAdded = a.humanAdded || {}; a.blindChecked = a.blindChecked || [];
    if (act === 'check') { const i = a.blindChecked.indexOf(id); if (i < 0) a.blindChecked.push(id); else a.blindChecked.splice(i, 1); }
    if (act === 'add') { a.humanAdded[id] = (a.humanAdded[id] || 0) + 1; c.before[id] = (c.before[id] || 0) + 1; if (!a.blindChecked.includes(id)) a.blindChecked.push(id); app().setEvent({ type: 'add', cat: id }); }
    if (act === 'sub' && a.humanAdded[id] > 0) { a.humanAdded[id]--; c.before[id] = Math.max(0, (c.before[id] || 0) - 1); }
    app().renderCats('before'); save(); renderBlind(); app().updateRaml();
    const f = document.querySelector(`[data-blind="${id}|${act}"]`); if (f && !f.disabled) f.focus();
  }
  function renderBlind() {
    const c = cur(), box = $('blindBox'); if (!box || !c) return;
    const a = c.ai || { suggestions: [], humanAdded: {}, blindChecked: [] };
    let A = '';
    if (a.ran) {
      const rows = a.suggestions.map(s => {
        const st = s.state, label = st === 'accepted' ? T('ai_accepted', { what: cname(s.cat) }) : st === 'corrected' ? T('ai_corrected', { what: cname(s.cat) }) : st === 'rejected' ? T('ai_rejected') : '';
        return `<div class="ai-sug ${st}"><div><b>${s.n} × “${esc(s.raw)}”</b> <span class="fine">${esc(T('ai_conf', { p: Math.round(s.conf * 100) }))}. ${esc(s.note || '')}</span>
          ${st === 'pending' ? `<p class="fine">${esc(T('ai_suggests', { what: cname(s.options[0]) }))}</p>` : ''}</div>
          ${st === 'pending' ? `<div class="row ai-btns"><button type="button" class="btn small primary" data-ai="${s.id}|accept">${esc(T('ai_accept'))}</button>
              <button type="button" class="btn small ghost" data-ai="${s.id}|reject">${esc(T('ai_reject'))}</button>
              <button type="button" class="btn small ghost" data-ai="${s.id}|correct" aria-expanded="${!!s.picking}">${esc(T('ai_correct'))}</button></div>`
            : `<div class="row"><span class="ai-st">${esc(label)}</span><button type="button" class="linkbtn" data-ai="${s.id}|undo">${esc(T('lift_undo'))}</button></div>`}
          ${s.picking ? `<div class="row"><label class="vh" for="aic-${s.id}">${esc(T('ai_correct'))}</label><select id="aic-${s.id}"><option value="">${esc(T('ai_pickType'))}</option>${CFG.categories.map(k => `<option value="${k.id}">${esc(DGI18n.catName(k))}</option>`).join('')}</select>
            <button type="button" class="btn small primary" data-ai="${s.id}|correctok">${esc(T('ai_use'))}</button></div>` : ''}</div>`;
      }).join('');
      A = `<div class="ai-stage"><h4>${esc(T('ai_aTitle'))}</h4>${rows || `<p>${esc(T('ai_none'))}</p>`}
        <p class="fine">${esc(T('ai_aNote'))}</p></div>`;
    } else if (a.error) {
      A = `<div class="ai-stage"><h4>${esc(T('ai_aTitle'))}</h4><p>${esc(T('ai_unavailable'))}</p></div>`;
    }
    const checked = new Set(a.blindChecked || []), added = a.humanAdded || {};
    const B = CFG.aiBlindSpots.map(id => {
      const on = checked.has(id), n = added[id] || 0, w = cat(id).weight;
      return `<div class="blind-row ${on ? 'on' : ''}"><button type="button" class="blind-check" data-blind="${id}|check" aria-pressed="${on}">${on ? ic('check') : '<span class="box"></span>'}<span>${ic(id)}${esc(cname(id))}${w >= 8 ? ` <small class="hi">${esc(T('hv_hi'))}</small>` : ''}</span></button>
        <span class="f-ctr"><small>${esc(T('ai_bAdd'))}</small><button type="button" class="fb" data-blind="${id}|sub" ${n ? '' : 'disabled'} aria-label="${esc(T('f_sub', { what: cname(id) }))}">−</button><b>${n}</b><button type="button" class="fb" data-blind="${id}|add" aria-label="${esc(T('f_add', { what: cname(id) }))}">+</button></span></div>`;
    }).join('');
    const sum = DG.aiSummary(c.ai);
    box.innerHTML = A + `<div class="ai-stage blind-stage"><h4>${esc(T('ai_bTitle'))}</h4><p class="fine">${esc(T('ai_bHelp'))}</p>
      <div class="blind-list">${B}</div>
      <p class="fine" aria-live="polite">${esc(T('ai_bCount', { n: checked.size, t: CFG.aiBlindSpots.length }))}${sum ? ' ' + esc(T('ai_summary', { s: sum.suggested, a: sum.accepted, r: sum.rejected, c: sum.corrected, h: sum.humanAdded, hh: sum.humanHigh })) : ''}</p></div>`;
  }

  /* =================== Wildlife Hazard View =================== */
  /* Markers on the BEFORE photo: { id, cat, x, y } with x,y in 0..1 of the photo. Counts are raised so that
   * count >= markers for each category (markers never lower a count and are never added on top of it). */
  let hv = { pending: null, sel: null, mode: 'hazard', undo: [] };
  const lvl = w => w >= 8 ? 'hi' : w >= 5 ? 'mid' : 'lo';
  function markers() { const c = cur(); if (!c.markers) c.markers = []; return c.markers; }
  function markerCounts(list) { const o = DG.cleanCounts({}); for (const m of list || []) if (o[m.cat] != null) o[m.cat]++; return o; }
  function syncCounts() {
    const c = cur(), mc = markerCounts(markers()); let raised = false;
    for (const k of Object.keys(mc)) if (mc[k] > (c.before[k] || 0)) { c.before[k] = mc[k]; raised = true; }
    if (raised) app().renderCats('before');
    return raised;
  }
  function pushUndo() { hv.undo.push(JSON.stringify(markers())); if (hv.undo.length > 30) hv.undo.shift(); }
  function renderHazard() {
    const c = cur(), box = $('hazardCard'); if (!box || !c) return;
    const ph = c.photos && c.photos.before && c.photos.before.ok ? c.photos.before : null;
    box.hidden = !ph || c.mode === 'quick'; if (box.hidden) return;
    const list = markers(), mc = markerCounts(list), b = DG.cleanCounts(c.before);
    const mk = list.map((m, i) => { const k = cat(m.cat);
      return `<button type="button" class="hz ${lvl(k.weight)} ${hv.sel === m.id ? 'sel' : ''}" data-hz="${m.id}" style="left:${(m.x * 100).toFixed(2)}%;top:${(m.y * 100).toFixed(2)}%" aria-label="${esc(T('hv_marker', { what: cname(m.cat), level: T('hv_' + lvl(k.weight)), n: i + 1 }))}"><span>${ic(m.cat)}</span></button>`; }).join('');
    const pend = hv.pending ? `<span class="hz pend" style="left:${(hv.pending.x * 100).toFixed(2)}%;top:${(hv.pending.y * 100).toFixed(2)}%"></span>` : '';
    const sel = hv.sel && list.find(m => m.id === hv.sel);
    const picker = hv.pending || (sel && hv.moving !== true && hv.changing) ? `<div class="hz-pick" role="group" aria-label="${esc(T('hv_pick'))}"><p><b>${esc(T('hv_pick'))}</b></p><div class="hz-cats">${CFG.categories.map(k => `<button type="button" class="hz-cat ${lvl(k.weight)}" data-hzcat="${k.id}">${ic(k.id)}<span>${esc(DGI18n.catName(k))}</span></button>`).join('')}</div>
        <button type="button" class="btn small ghost" data-hzact="cancel">${esc(T('hv_cancel'))}</button></div>` : '';
    const selBox = sel && !picker ? `<div class="hz-sel"><p><b>${esc(cname(sel.cat))}</b> · <span class="lvl-t ${lvl(cat(sel.cat).weight)}">${esc(T('hv_' + lvl(cat(sel.cat).weight)))}</span></p>
        <p class="fine"><b>${esc(T('hv_why'))}:</b> ${esc(DGI18n.rationale(cat(sel.cat)))}</p>
        <div class="row"><button type="button" class="btn small ghost" data-hzact="change">${esc(T('hv_change'))}</button><button type="button" class="btn small ghost" data-hzact="move">${esc(hv.moving ? T('hv_moving') : T('hv_move'))}</button>
        <button type="button" class="btn small ghost danger" data-hzact="delete">${esc(T('hv_delete'))}</button><button type="button" class="linkbtn" data-hzact="close">${esc(T('hv_done'))}</button></div></div>` : '';
    const afterOk = c.photos.after && c.photos.after.ok;
    const items = DG.totalItems(b), itemsA = DG.totalItems(DG.finalCounts(c)), chiB = DG.chi(b), chiA = DG.chi(DG.finalCounts(c));
    const ip = items ? Math.round((items - itemsA) / items * 100) : 0, hp = chiB ? Math.round((chiB - chiA) / chiB * 100) : 0;
    const hiLeft = DG.remaining(DG.finalCounts(c)).filter(r => r.weight >= 8).length;
    const prog = afterOk && items ? `<div class="hz-prog"><div><span>${esc(T('hv_items'))}</span><span class="track"><span class="fill b" style="width:${Math.max(0, ip)}%"></span></span><b>${ip}%</b></div>
        <div><span>${esc(T('hv_weight'))}</span><span class="track"><span class="fill a" style="width:${Math.max(0, hp)}%"></span></span><b>${hp}%</b></div>
        ${hiLeft && ip > hp ? `<p class="warn-note">${esc(T('hv_warnHi'))}</p>` : ''}</div>` : '';
    const cmp = afterOk ? `<div class="hz-compare" style="--p:${hv.cmp == null ? 50 : hv.cmp}%"><span class="img a" style="background-image:url(${c.photos.after.dataUrl})"></span><span class="img b" style="background-image:url(${ph.dataUrl})"></span>
        <span class="lbl l">${esc(T('hv_beforeL'))}</span><span class="lbl r">${esc(T('hv_afterL'))}</span>
        <input type="range" min="0" max="100" value="${hv.cmp == null ? 50 : hv.cmp}" id="hzCmp" aria-label="${esc(T('hv_compare'))}"></div><p class="fine">${esc(T('hv_compare'))}</p>` : '';
    const listHtml = list.length ? `<ol class="hz-list">${list.map((m, i) => `<li><button type="button" class="linkbtn" data-hz="${m.id}">${i + 1}. ${esc(cname(m.cat))}</button> <span class="lvl-t ${lvl(cat(m.cat).weight)}">${esc(T('hv_' + lvl(cat(m.cat).weight)))}</span></li>`).join('')}</ol>` : `<p class="fine">${esc(T('hv_empty'))}</p>`;
    const syncLine = Object.keys(mc).filter(k => mc[k]).map(k => `${cname(k)}: ${T('hv_sync', { m: mc[k], c: b[k] })}`).join(' · ');
    box.innerHTML = `<span class="eyebrow">${esc(T('hv_eyebrow'))}</span><h3>${esc(T('hv_title'))}</h3><p class="fine">${esc(T('hv_help'))}</p>
      <div class="seg" role="radiogroup" aria-label="${esc(T('hv_title'))}"><button type="button" role="radio" aria-checked="${hv.mode === 'original'}" data-hzview="original">${esc(T('hv_original'))}</button><button type="button" role="radio" aria-checked="${hv.mode === 'hazard'}" data-hzview="hazard">${esc(T('hv_hazard'))}</button></div>
      <div class="hz-stage ${hv.mode}" id="hzStage"><img src="${ph.dataUrl}" alt="${esc(T('hv_photoAlt'))}" draggable="false"><div class="hz-dim"></div>${mk}${pend}</div>
      ${picker}${selBox}
      <div class="row"><button type="button" class="btn small ghost" data-hzact="undo" ${hv.undo.length ? '' : 'disabled'}>${esc(T('hv_undo'))}</button></div>
      <h4>${esc(T('hv_list'))}</h4>${listHtml}${syncLine ? `<p class="fine">${esc(syncLine)}</p>` : ''}
      <div class="hz-legend"><span class="hi">${esc(T('hv_hi'))}</span><span class="mid">${esc(T('hv_mid'))}</span><span class="lo">${esc(T('hv_lo'))}</span></div>
      <p class="fine">${esc(T('hv_note'))}</p>${cmp}${prog}`;
  }
  function stageTap(e) {
    const st = $('hzStage'); if (!st || e.target.closest('.hz')) return;
    const r = st.getBoundingClientRect(), x = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)), y = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height));
    const sel = hv.sel && markers().find(m => m.id === hv.sel);
    if (sel && hv.moving) { pushUndo(); sel.x = +x.toFixed(4); sel.y = +y.toFixed(4); hv.moving = false; save(); renderHazard(); return; }
    hv.sel = null; hv.changing = false; hv.pending = { x: +x.toFixed(4), y: +y.toFixed(4) }; renderHazard();
    const f = document.querySelector('.hz-cat'); if (f) f.focus({ preventScroll: true });
  }
  function hzCat(id) {
    if (hv.pending) { pushUndo(); markers().push({ id: 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), cat: id, x: hv.pending.x, y: hv.pending.y }); hv.pending = null; }
    else if (hv.sel && hv.changing) { const m = markers().find(x => x.id === hv.sel); if (m) { pushUndo(); m.cat = id; } hv.changing = false; }
    const raised = syncCounts(); save(); renderHazard();
    if (raised) app().toast(T('hv_raised'));
  }
  function hzAct(a) {
    const list = markers();
    if (a === 'cancel') { hv.pending = null; hv.changing = false; }
    if (a === 'close') { hv.sel = null; hv.moving = false; }
    if (a === 'move') hv.moving = !hv.moving;
    if (a === 'change') hv.changing = true;
    if (a === 'delete' && hv.sel) { pushUndo(); cur().markers = list.filter(m => m.id !== hv.sel); hv.sel = null; }
    if (a === 'undo' && hv.undo.length) { cur().markers = JSON.parse(hv.undo.pop()); hv.sel = null; hv.pending = null; syncCounts(); }
    save(); renderHazard();
  }

  /* =================== Second Pair of Eyes =================== */
  let eyesScreen = false, eyesDraft = null;
  function eyes() { const c = cur(); if (!c.eyes) c.eyes = {}; return c.eyes; }
  function renderEyes() {
    const c = cur(), box = $('eyesCard'); if (!box || !c) return;
    box.hidden = c.mode === 'quick' && !c.eyes;
    if (box.hidden) return;
    const e = c.eyes || {};
    if (eyesScreen) {
      const d = eyesDraft;
      box.innerHTML = `<div class="eyes-screen"><span class="eyebrow">${esc(T('e_title'))}</span><h3>${esc(T('e_screenTitle'))}</h3><p>${esc(T('e_screenHelp'))}</p>
        <p class="eyes-timer" id="eyesTimer" aria-live="off"></p>
        <div class="finds">${CFG.eyesLookFor.map(id => `<div class="f-row"><span class="f-cat">${ic(id)}<span>${esc(cname(id))}</span></span>
          <span class="f-ctr"><small>${esc(T('e_seen'))}</small><button type="button" class="fb" data-eyes2="${id}|-1" ${d[id] ? '' : 'disabled'} aria-label="${esc(T('f_sub', { what: cname(id) }))}">−</button><b>${d[id] || 0}</b><button type="button" class="fb" data-eyes2="${id}|1" aria-label="${esc(T('f_add', { what: cname(id) }))}">+</button></span></div>`).join('')}</div>
        <button type="button" class="btn primary" data-eyes="finish">${esc(T('e_finish'))}</button></div>`;
      return;
    }
    if (!e.done) {
      box.innerHTML = `<span class="eyebrow">${esc(T('e_eyebrow'))}</span><h3>${esc(T('e_title'))}</h3><p>${esc(T('e_help'))}</p>
        <button type="button" class="btn primary" data-eyes="hand">${ic('eye')}${esc(T('e_hand'))}</button>
        <button type="button" class="btn ghost" data-eyes="solo">${esc(T('e_solo'))}</button>
        <p class="fine">${esc(T('e_soloHelp'))}</p><button type="button" class="linkbtn" data-eyes="skip">${esc(T('e_skip'))}</button>`;
      return;
    }
    if (e.skipped) { box.innerHTML = `<h3>${esc(T('e_title'))}</h3><p>${esc(T('e_skipped'))}</p><button type="button" class="linkbtn" data-eyes="reset">${esc(T('e_redo'))}</button>`; return; }
    if (e.solo) { box.innerHTML = `<h3>${esc(T('e_title'))}</h3><p><span class="area-state ok">${ic('check')}${esc(T('e_soloDone'))}</span></p><p class="fine">${esc(T('e_reportSingle'))}</p>${DGStages.findsWidget('eyes', CFG.eyesLookFor)}<button type="button" class="linkbtn" data-eyes="reset">${esc(T('e_redo'))}</button>`; return; }
    const cmp = DG.eyesCompare(c);
    const rows = cmp.filter(x => x.first || x.second).map(x => {
      const st = x.agree ? `<span class="e-st ok">${esc(T('e_agree'))}</span>` : x.fewer ? `<span class="e-st warn">${esc(T('e_fewer'))}</span>` : `<span class="e-st ${x.resolved ? 'ok' : 'bad'}">${esc(x.resolved ? T('e_resolved') + ': ' + T({ picked: 'e_resPicked', still: 'e_resStill', same: 'e_resSame' }[x.resolution]) : T('e_more'))}</span>`;
      const res = x.needs && !x.resolved ? `<div class="row e-res">${CFG.eyesResolutions.map(r => `<button type="button" class="btn small ghost" data-eyesres="${x.id}|${r}">${esc(T({ picked: 'e_resPicked', still: 'e_resStill', same: 'e_resSame' }[r]))}</button>`).join('')}</div>` : '';
      return `<tr><th scope="row">${ic(x.id)}${esc(cname(x.id))}</th><td>${x.first}</td><td>${x.second}</td><td>${st}${res}</td></tr>`;
    }).join('');
    const un = cmp.filter(x => x.needs && !x.resolved).length;
    box.innerHTML = `<span class="eyebrow">${esc(T('e_eyebrow'))}</span><h3>${esc(T('e_cmpTitle'))}</h3>
      ${rows ? `<table class="e-tab"><thead><tr><th></th><th>${esc(T('e_you'))}</th><th>${esc(T('e_them'))}</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : `<p>${esc(T('e_bothNone'))}</p>`}
      <p class="fine">${esc(T('e_noAdd'))}</p>
      <p class="${un ? 'warn-note' : ''}">${esc(un ? T('e_unresolvedN', { n: un }) : T('e_allDone'))}</p>
      <p class="fine">${esc(T('e_reportGroup'))}</p><button type="button" class="linkbtn" data-eyes="reset">${esc(T('e_redo'))}</button>`;
  }
  let eyesT0 = 0, eyesTick = null;
  function eyesAction(a) {
    const e = eyes();
    if (a === 'hand') { eyesScreen = true; eyesDraft = {}; eyesT0 = Date.now(); document.body.classList.add('eyes-mode'); renderEyes(); startEyesTimer(); $('eyesCard').scrollIntoView({ block: 'start' }); const h = $('eyesCard').querySelector('h3'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } return; }
    if (a === 'finish') { eyesScreen = false; clearInterval(eyesTick); document.body.classList.remove('eyes-mode'); Object.assign(e, { done: true, solo: false, skipped: false, counts: DG.cleanCounts(eyesDraft), resolved: {}, seconds: Math.round((Date.now() - eyesT0) / 1000), at: new Date().toISOString() }); app().setEvent({ type: 'line', key: 'eyes-back', mood: 'think', textKey: 'e_ramlBack' }); }
    if (a === 'solo') Object.assign(e, { done: true, solo: true, skipped: false, at: new Date().toISOString() });
    if (a === 'skip') Object.assign(e, { done: true, skipped: true, solo: false });
    if (a === 'reset') { cur().eyes = {}; cur().finds = DG.cleanFinds(cur().finds).filter(f => f.stage !== 'eyes'); }
    save(); renderEyes(); app().updateRaml();
  }
  function startEyesTimer() {
    clearInterval(eyesTick);
    const tick = () => { const el = $('eyesTimer'); if (!el) return clearInterval(eyesTick); const s = Math.round((Date.now() - eyesT0) / 1000); el.textContent = s < 30 ? T('e_keepLooking', { s: 30 - s }) : s <= 60 ? T('e_canFinish') : T('e_overMinute'); };
    tick(); eyesTick = setInterval(tick, 1000);
  }
  /** Resolving a difference: "picked up now" records it as a find (picked up), "still there" as a find left on the ground. */
  function eyesResolve(id, how) {
    const c = cur(), e = eyes(), x = DG.eyesCompare(c).find(r => r.id === id); if (!x) return;
    const extra = x.second - x.first; e.resolved = e.resolved || {}; e.resolved[id] = how;
    if (how === 'picked') c.finds = DG.setFind(c.finds, 'eyes', id, true, extra);
    if (how === 'still') c.finds = DG.setFind(c.finds, 'eyes', id, false, extra);
    save(); renderEyes(); app().updateRaml();
  }

  function renderAll() { renderBlind(); renderHazard(); renderEyes(); }
  function bind() {
    document.addEventListener('click', e => {
      if (!cur()) return;
      const t = e.target;
      const ai2 = t.closest('[data-ai]'); if (ai2) { const [id, a] = ai2.dataset.ai.split('|'); aiAction(id, a); return; }
      const bl = t.closest('[data-blind]'); if (bl) { const [id, a] = bl.dataset.blind.split('|'); blindAction(id, a); return; }
      const hz = t.closest('[data-hz]'); if (hz) { hv.sel = hz.dataset.hz; hv.pending = null; hv.moving = false; hv.changing = false; renderHazard(); const s = document.querySelector('.hz-sel'); if (s) s.querySelector('button').focus({ preventScroll: true }); return; }
      const hc = t.closest('[data-hzcat]'); if (hc) { hzCat(hc.dataset.hzcat); return; }
      const ha = t.closest('[data-hzact]'); if (ha) { hzAct(ha.dataset.hzact); return; }
      const hvw = t.closest('[data-hzview]'); if (hvw) { hv.mode = hvw.dataset.hzview; renderHazard(); return; }
      const ey = t.closest('[data-eyes]'); if (ey) { eyesAction(ey.dataset.eyes); return; }
      const e2 = t.closest('[data-eyes2]'); if (e2) { const [id, d] = e2.dataset.eyes2.split('|'); eyesDraft[id] = Math.max(0, (eyesDraft[id] || 0) + +d); renderEyes(); const f = document.querySelector(`[data-eyes2="${e2.dataset.eyes2}"]`); if (f && !f.disabled) f.focus(); return; }
      const er = t.closest('[data-eyesres]'); if (er) { const [id, h] = er.dataset.eyesres.split('|'); eyesResolve(id, h); return; }
    });
    document.addEventListener('pointerdown', e => { if (cur() && e.target.closest('#hzStage') && !e.target.closest('.hz')) stageTap(e); });
    document.addEventListener('keydown', e => { if (cur() && e.target.id === 'hzStage' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const r = $('hzStage').getBoundingClientRect(); stageTap({ target: e.target, clientX: r.left + r.width / 2, clientY: r.top + r.height / 2 }); } });
    document.addEventListener('input', e => { if (e.target.id === 'hzCmp') { hv.cmp = +e.target.value; const w = e.target.closest('.hz-compare'); if (w) w.style.setProperty('--p', hv.cmp + '%'); } });
  }
  function resetForNew() { hv = { pending: null, sel: null, mode: 'hazard', undo: [] }; eyesScreen = false; eyesDraft = null; clearInterval(eyesTick); document.body.classList.remove('eyes-mode'); }

  root.DGStagesExtra = { bind, renderAll, renderBlind, renderHazard, renderEyes, onAiResult, markerCounts, resetForNew, render(stage) { if (stage === 'eyes') renderEyes(); } };
})(typeof window !== 'undefined' ? window : globalThis);
