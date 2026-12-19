/*
 * DesertGuard v0.8: before/after photo comparison slider.
 * The two submitted photos are shown untouched (no filter, no retouching): the slider only clips the top one.
 * Drag (mouse, pen, touch), tap anywhere, or use the keyboard (arrows, Page Up/Down, Home, End) on the handle.
 */
(function (root) {
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const T = (k, v) => root.DGI18n ? DGI18n.T(k, v) : k;
  /** before/after: data URLs of the real photos. stats: [{label, before, after}] from the record (optional). */
  function html(before, after, opts) {
    const o = opts || {}, p = o.pos == null ? 50 : o.pos;
    const stats = (o.stats || []).map(s => `<div><span>${esc(s.label)}</span><b>${esc(s.before)} → ${esc(s.after)}</b></div>`).join('');
    return `<figure class="cmp" style="--p:${p}%" data-cmp>
      <div class="cmp-view">
        <img class="cmp-img cmp-after" src="${after}" alt="${esc(T('cmp_altAfter'))}" draggable="false">
        <div class="cmp-top"><img class="cmp-img cmp-before" src="${before}" alt="${esc(T('cmp_altBefore'))}" draggable="false"></div>
        <span class="cmp-tag l">${esc(T('hv_beforeL'))}</span><span class="cmp-tag r">${esc(T('hv_afterL'))}</span>
        <div class="cmp-line"><button type="button" class="cmp-handle" role="slider" aria-label="${esc(T('cmp_label'))}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${p}" aria-valuetext="${esc(T('cmp_value', { p }))}"><span aria-hidden="true">‹ ›</span></button></div>
      </div>
      ${stats ? `<figcaption class="cmp-stats">${stats}</figcaption>` : ''}
      <p class="fine cmp-note">${esc(T('cmp_note'))}</p></figure>`;
  }
  function set(fig, p) {
    p = Math.max(0, Math.min(100, Math.round(p)));
    fig.style.setProperty('--p', p + '%');
    const h = fig.querySelector('.cmp-handle'); h.setAttribute('aria-valuenow', p); h.setAttribute('aria-valuetext', T('cmp_value', { p }));
  }
  function posFrom(fig, x) { const r = fig.querySelector('.cmp-view').getBoundingClientRect(); let p = (x - r.left) / r.width * 100; return p; }
  let drag = null;
  document.addEventListener('pointerdown', e => {
    const fig = e.target.closest && e.target.closest('[data-cmp]'); if (!fig || !e.target.closest('.cmp-view')) return;
    drag = fig; set(fig, posFrom(fig, e.clientX)); try { e.target.setPointerCapture(e.pointerId); } catch (x) {}
    e.preventDefault();
  });
  document.addEventListener('pointermove', e => { if (drag) set(drag, posFrom(drag, e.clientX)); });
  ['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, () => { drag = null; }));
  document.addEventListener('keydown', e => {
    const h = e.target.closest && e.target.closest('.cmp-handle'); if (!h) return;
    const fig = h.closest('[data-cmp]'), now = +h.getAttribute('aria-valuenow');
    const k = { ArrowLeft: -5, ArrowRight: 5, ArrowDown: -5, ArrowUp: 5, PageDown: -20, PageUp: 20 }[e.key];
    if (k != null) { e.preventDefault(); set(fig, now + k); } else if (e.key === 'Home') { e.preventDefault(); set(fig, 0); } else if (e.key === 'End') { e.preventDefault(); set(fig, 100); }
  });
  root.DGCompare = { html, set };
})(typeof window !== 'undefined' ? window : globalThis);
