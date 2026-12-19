/*
 * DesertGuard v1.0: Arabic for every screen, including text the app builds on the fly.
 * In Arabic mode, every visible text node and label (aria-label, placeholder, title, alt) whose English
 * matches an entry in js/i18n-ar-data.js (exact sentence or pattern) is shown in Arabic. The English is kept
 * and put back when the person switches to English, so the mission, photos and counts never change.
 * Data, numbers, references and photos are never translated or touched.
 * DGAr.untranslated() lists anything visible that is still in English (used by the coverage test).
 */
(function (root) {
  const ATTRS = ['aria-label', 'placeholder', 'title', 'alt', 'aria-valuetext'];
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'NOSCRIPT']);
  const orig = new WeakMap(), mine = new WeakMap(), aOrig = new WeakMap();
  const D = () => root.DG_AR || { map: {}, pats: [] };
  const isAr = () => root.DGI18n && DGI18n.lang === 'ar';
  /** Arabic for an English string, or null. Keeps the surrounding spaces. */
  function tr(en) {
    if (en == null) return null;
    const k = String(en).replace(/\s+/g, ' ').trim(); if (!k || !/[A-Za-z]/.test(k)) return null;
    const d = D(); let v = d.map[k];
    if (v == null) for (const [re, f] of d.pats) { const m = k.match(re); if (m) { v = typeof f === 'function' ? f(m, tr) : f; if (v != null) break; } }
    if (v == null) return null;
    const lead = /^\s*/.exec(en)[0], tail = /\s*$/.exec(en)[0];
    return lead + v + tail;
  }
  function skipEl(el) { return !el || SKIP.has(el.nodeName) || (el.closest && el.closest('[data-noar]')); }
  function doText(n) {
    if (mine.get(n) === n.data) return;
    if (skipEl(n.parentElement)) return;
    const t = tr(n.data); if (t == null) return;
    orig.set(n, n.data); n.data = t; mine.set(n, t);
  }
  // Paragraphs with inline markup (<b>, <i>, <a>) are translated as a whole, so the Arabic sentence order is right.
  const INLINE = new Set(['B', 'I', 'STRONG', 'EM', 'A', 'SPAN', 'BR', 'SMALL', 'CODE']);
  const BLOCK = new Set(['P', 'LI', 'DD', 'DT', 'H2', 'H3', 'SUMMARY', 'FIGCAPTION', 'SPAN', 'LABEL', 'DIV', 'B']);
  const bOrig = new WeakMap();
  function doBlock(el) {
    const blocks = D().blocks; if (!blocks || !BLOCK.has(el.nodeName) || !el.firstElementChild) return false;
    if (bOrig.has(el) && bOrig.get(el).ar === el.innerHTML) return true;
    for (const c of el.querySelectorAll('*')) if (!INLINE.has(c.nodeName)) return false;
    const k = el.textContent.replace(/\s+/g, ' ').trim(), v = blocks[k]; if (v == null) return false;
    const en = el.innerHTML; el.innerHTML = v; bOrig.set(el, { en, ar: el.innerHTML }); return true;
  }
  function doAttrs(el) {
    if (skipEl(el)) return;
    doBlock(el);
    let o = aOrig.get(el);
    for (const a of ATTRS) {
      const v = el.getAttribute(a); if (v == null) continue;
      if (o && o[a] && o[a].ar === v) continue;
      const t = tr(v); if (t == null) continue;
      if (!o) { o = {}; aOrig.set(el, o); }
      o[a] = { en: v, ar: t }; el.setAttribute(a, t);
    }
  }
  function walk(rootEl, fn, fnEl) {
    const w = document.createTreeWalker(rootEl, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    if (rootEl.nodeType === 1 && fnEl) fnEl(rootEl);
    let n; while ((n = w.nextNode())) { if (n.nodeType === 3) fn(n); else if (fnEl) fnEl(n); }
  }
  function translateAll() { if (document.body) walk(document.body, doText, doAttrs); document.title = tr(document.title) || document.title; }
  function restoreAll() {
    if (!document.body) return;
    walk(document.body, n => { if (orig.has(n) && mine.get(n) === n.data) { n.data = orig.get(n); mine.delete(n); } }, el => {
      const bo = bOrig.get(el); if (bo && el.innerHTML === bo.ar) { el.innerHTML = bo.en; bOrig.delete(el); }
      const o = aOrig.get(el); if (!o) return;
      for (const a of Object.keys(o)) if (el.getAttribute(a) === o[a].ar) el.setAttribute(a, o[a].en);
      aOrig.delete(el);
    });
    document.title = 'DesertGuard AI · Leave only footprints';
  }
  let busy = false;
  const mo = typeof MutationObserver !== 'undefined' ? new MutationObserver(list => {
    if (!isAr() || busy) return; busy = true;
    try {
      for (const m of list) {
        if (m.type === 'characterData') doText(m.target);
        else if (m.type === 'attributes') doAttrs(m.target);
        else m.addedNodes.forEach(n => { if (n.nodeType === 3) doText(n); else if (n.nodeType === 1) walk(n, doText, doAttrs); });
      }
    } finally { busy = false; }
  }) : null;
  function start() {
    if (!mo || !document.body) return;
    mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
    if (isAr()) translateAll();
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('dg:lang', () => { if (isAr()) translateAll(); else restoreAll(); });
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
  }
  /** Visible English left on screen (for the coverage test). allow: strings that may stay Latin (names, units). */
  function untranslated(rootEl) {
    const out = new Set(), allow = D().allow || [];
    const vis = el => { for (let e = el; e && e !== document.body; e = e.parentElement) { if (e.hidden || e.nodeName === 'DIALOG' && !e.open) return false; const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return false; } return true; };
    const left = s => { let k = s.replace(/\s+/g, ' ').trim(); for (const a of allow) k = k.split(a).join(' '); return /[A-Za-z]{2,}/.test(k); };
    walk(rootEl || document.body, n => { const el = n.parentElement; if (skipEl(el) || el.closest('svg') && !el.closest('text') || !vis(el)) return; if (left(n.data)) out.add(n.data.replace(/\s+/g, ' ').trim()); }, el => {
      if (skipEl(el) || !vis(el)) return;
      for (const a of ['aria-label', 'placeholder', 'title', 'alt']) { const v = el.getAttribute(a); if (v && left(v)) out.add('[' + a + '] ' + v); }
    });
    return [...out];
  }
  /**
   * Canvas images (Legacy Card, record image): in Arabic, every fillText call is drawn in Arabic, right-to-left,
   * with the Arabic font, anchored where the English text would start. Returns an undo function.
   * Strings without an Arabic entry are drawn as they are and listed in DGAr.canvasMissed (for the coverage test).
   */
  const canvasMissed = new Set();
  function canvasAr(g) {
    if (g && g.canvas) g.canvas.setAttribute('dir', 'ltr');
    if (!isAr() || !g || g.__ar) return () => {};
    const fill = g.fillText, meas = g.measureText;
    const ar = t => { const s = String(t); if (!/[A-Za-z]{2,}/.test(s)) return s; const v = tr(s); if (v == null) { canvasMissed.add(s); return s; } return v; };
    const font = () => { if (!/Noto Sans Arabic/.test(g.font)) g.font = g.font.replace(/(\d+px)\s+/, '$1 "Noto Sans Arabic", '); };
    g.__ar = true; g.direction = 'ltr'; // the page is right-to-left; plain numbers keep their left-to-right layout
    g.fillText = function (t, x, y, w) {
      const v = ar(t); if (!/[\u0600-\u06FF]/.test(v)) return w === undefined ? fill.call(g, t, x, y) : fill.call(g, t, x, y, w);
      g.save(); font(); g.direction = 'rtl';
      const al = g.textAlign, m = meas.call(g, v).width;
      const left = al === 'center' ? x - m / 2 : (al === 'right' || al === 'end') ? x - m : x;
      g.textAlign = 'right'; const r = w === undefined ? fill.call(g, v, left + m, y) : fill.call(g, v, left + Math.min(m, w), y, w); g.restore(); return r;
    };
    g.measureText = function (t) { const v = ar(t); if (!/[\u0600-\u06FF]/.test(v)) return meas.call(g, t); g.save(); font(); const r = meas.call(g, v); g.restore(); return r; };
    return () => { g.fillText = fill; g.measureText = meas; delete g.__ar; };
  }
  root.DGAr = { tr, translateAll, restoreAll, untranslated, canvasAr, canvasMissed };
})(typeof window !== 'undefined' ? window : globalThis);
