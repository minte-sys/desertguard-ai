/*
 * DesertGuard v0.8: the desert environment (original artwork, MIT, no images, no network).
 * - landscape(tod): a layered Liwa scene. Linear dunes with a lit face and a shaded slip face, the tall
 *   Moreeb-style dunes in the haze (Liwa has no mountains, so none are drawn), ghaf tree, abal and
 *   rimth shrubs, a camp with a goat-hair tent, a dome tent, a 4x4, a fire ring and tyre tracks.
 * - Four lights from UAE local time (morning, afternoon, sunset, night) with a preview switch that
 *   only changes the picture, never a timestamp.
 * - mapArt(): the illustrated campsite map (same stop positions and trails as before).
 * - Sand particles on a canvas that drift with the wind direction, parallax on pointer/scroll.
 *   Both stop when the tab is hidden, with reduced motion, or on low-power devices.
 */
(function (root) {
  const A = root.DGArt;
  const f1 = n => Math.round(n * 10) / 10;

  /* ---------------- time of day ---------------- */
  const TODS = ['morning', 'afternoon', 'sunset', 'night'];
  /** Light for a UAE (UTC+4) clock time. */
  function todFor(nowMs) {
    const d = new Date(nowMs + 4 * 3600e3), h = d.getUTCHours() + d.getUTCMinutes() / 60;
    if (h >= 5.25 && h < 10) return 'morning';
    if (h >= 10 && h < 16.5) return 'afternoon';
    if (h >= 16.5 && h < 18.5) return 'sunset';
    return 'night';
  }
  let preview = null;
  try { const p = sessionStorage.getItem('dg.todPreview'); if (TODS.includes(p)) preview = p; } catch (e) {}
  function current() { return preview || todFor(Date.now()); }
  function setPreview(p) { preview = TODS.includes(p) ? p : null; try { if (preview) sessionStorage.setItem('dg.todPreview', preview); else sessionStorage.removeItem('dg.todPreview'); } catch (e) {} document.dispatchEvent(new CustomEvent('dg:tod', { detail: current() })); }

  const PAL = {
    morning:   { sky: ['#F2CF9E', '#FBEBD3'], sun: '#F8D27E', sunAt: [150, 150, 34], haze: '#EBCB9E', far: '#E6BE8A', farS: '#D7A873', mid: '#EDBD7C', midS: '#C98E51', near: '#E2AC69', nearS: '#B97B43', rip: '#C58A4E', veg: '#5F6B3B', veg2: '#7B8048', shadowLen: 1.6, tentGlow: 0 },
    afternoon: { sky: ['#AFCFDE', '#F1E3CB'], sun: '#FFF4D2', sunAt: [640, 62, 26], haze: '#EDD3A8', far: '#EBCB9B', farS: '#DDB27D', mid: '#F1CA8E', midS: '#D4A167', near: '#E9BB7B', nearS: '#C88F55', rip: '#C99457', veg: '#56663A', veg2: '#748046', shadowLen: .5, tentGlow: 0 },
    sunset:    { sky: ['#D9734F', '#F6C489'], sun: '#F6A04A', sunAt: [612, 196, 44], haze: '#DE9C6C', far: '#D48E62', farS: '#B26A45', mid: '#E29A61', midS: '#9C5634', near: '#D2864F', nearS: '#8E4A2B', rip: '#A2582F', veg: '#4E4A2C', veg2: '#655A33', shadowLen: 2.6, tentGlow: .35 },
    night:     { sky: ['#0E1A2E', '#2D3D5A'], sun: '#F2EAD0', sunAt: [640, 70, 18], haze: '#34405A', far: '#3B4560', farS: '#2B3349', mid: '#4C506A', midS: '#2E3247', near: '#5A5568', nearS: '#34314A', rip: '#2A283B', veg: '#2A3130', veg2: '#353B37', shadowLen: .9, tentGlow: 1 }
  };

  /* ---------------- small originals: vegetation and camp gear (side view) ---------------- */
  function ghaf(x, y, s, p) {   // Prosopis cineraria: short trunk, wide drooping canopy
    return `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3 0 C-2 -14 -6 -24 -12 -32 M2 0 C2 -12 6 -22 13 -30 M0 -2 C0 -16 1 -26 0 -36" stroke="${p.veg}" stroke-width="4" fill="none" stroke-linecap="round"/>
      <path d="M-44 -30 C-40 -50 -18 -60 0 -58 C22 -60 44 -50 46 -32 C40 -26 30 -30 22 -26 C10 -30 -2 -26 -12 -28 C-24 -24 -36 -26 -44 -30 Z" fill="${p.veg}"/>
      <path d="M-40 -32 C-30 -40 -14 -44 0 -44 C16 -46 32 -40 42 -34" stroke="${p.veg2}" stroke-width="5" fill="none" stroke-linecap="round" opacity=".7"/>
      <ellipse cx="${4 * p.shadowLen}" cy="1" rx="${30 + 14 * p.shadowLen}" ry="3.2" fill="#000" opacity=".12"/></g>`;
  }
  function shrub(x, y, s, p) {   // abal / rimth: rounded clump of thin stems
    return `<g transform="translate(${x} ${y}) scale(${s})"><ellipse cx="${5 * p.shadowLen}" cy="0.5" rx="${12 + 6 * p.shadowLen}" ry="1.8" fill="#000" opacity=".12"/>
      <path d="M-12 0 C-12 -10 -4 -14 0 -14 C6 -14 12 -9 12 0 Z" fill="${p.veg}"/>${[-8, -3, 2, 7].map(dx => `<path d="M${dx} 0 L${dx + (dx > 0 ? 3 : -3)} -15" stroke="${p.veg2}" stroke-width="1.2"/>`).join('')}</g>`;
  }
  function grass(x, y, p) { return `<path d="M${x} ${y} l-3 -7 M${x} ${y} l0 -9 M${x} ${y} l3 -7" stroke="${p.veg2}" stroke-width="1.2" stroke-linecap="round"/>`; }
  function camp(p, tod) {
    const glow = p.tentGlow, night = tod === 'night';
    return `<g class="camp">
      <!-- tyre tracks -->
      <path d="M210 344 C260 316 330 304 420 300 C500 296 560 284 620 262" stroke="${p.nearS}" stroke-width="2.2" fill="none" opacity=".55" stroke-dasharray="2 3"/>
      <path d="M222 352 C272 324 342 312 432 308 C512 304 572 292 632 270" stroke="${p.nearS}" stroke-width="2.2" fill="none" opacity=".55" stroke-dasharray="2 3"/>
      <!-- goat-hair (sadu) tent -->
      <g transform="translate(330 286)"><ellipse cx="${20 * p.shadowLen}" cy="2" rx="${70 + 20 * p.shadowLen}" ry="5" fill="#000" opacity=".16"/>
        <path d="M-70 0 L-62 -34 C-30 -44 30 -44 62 -34 L70 0 Z" fill="#3A2A20"/>
        <path d="M-62 -34 C-30 -44 30 -44 62 -34 L58 -30 C28 -38 -28 -38 -58 -30 Z" fill="#5A4030"/>
        <path d="M-62 -26 H62" stroke="#C9A36A" stroke-width="2.4" stroke-dasharray="7 4"/><path d="M-60 -20 H60" stroke="#8B5836" stroke-width="1.6"/>
        <path d="M-26 0 L-22 -30 L22 -30 L26 0 Z" fill="${glow ? `rgba(243,181,98,${.55 + .4 * glow})` : '#24190F'}"/>
        <path d="M-70 0 L-84 10 M70 0 L84 10" stroke="#3A2A20" stroke-width="1.4"/></g>
      ${night ? `<ellipse cx="330" cy="292" rx="60" ry="9" fill="#F3B562" opacity=".22"/>` : ''}
      <!-- dome tent -->
      <g transform="translate(470 282)"><ellipse cx="${14 * p.shadowLen}" cy="2" rx="${34 + 10 * p.shadowLen}" ry="4" fill="#000" opacity=".15"/>
        <path d="M-32 0 C-30 -30 30 -30 32 0 Z" fill="#2F6A6B"/><path d="M-32 0 C-12 -34 12 -34 32 0 M-18 0 C-10 -24 10 -24 18 0" stroke="#1F4A4C" stroke-width="1.4" fill="none"/>
        <path d="M-9 0 C-8 -12 8 -12 9 0 Z" fill="${glow ? `rgba(243,181,98,${.5 + .45 * glow})` : '#173436'}"/></g>
      <!-- 4x4 -->
      <g transform="translate(580 270)"><ellipse cx="${16 * p.shadowLen}" cy="4" rx="${46 + 12 * p.shadowLen}" ry="4" fill="#000" opacity=".18"/>
        <path d="M-44 -4 L-44 -20 C-44 -24 -42 -26 -38 -26 L-28 -26 L-20 -40 L20 -40 L28 -26 L40 -26 C44 -26 46 -22 46 -18 L46 -4 Z" fill="${night ? '#C9CED3' : '#F1F0EA'}"/>
        <path d="M-16 -37 L-10 -27 L4 -27 L4 -37 Z M8 -37 L8 -27 L24 -27 L19 -37 Z" fill="${night ? '#1B2433' : '#7C99A7'}"/><path d="M-44 -12 H46" stroke="#9AA1A6" stroke-width="1.2"/>
        <rect x="-18" y="-46" width="32" height="5" rx="1.5" fill="#55504A"/>
        <circle cx="-28" cy="-3" r="8" fill="#2A2724"/><circle cx="-28" cy="-3" r="3.5" fill="#8C8A85"/><circle cx="30" cy="-3" r="8" fill="#2A2724"/><circle cx="30" cy="-3" r="3.5" fill="#8C8A85"/></g>
      <!-- fire ring, chairs, cooler -->
      <g transform="translate(408 312)"><ellipse rx="16" ry="5" fill="#6E5A44" opacity=".35"/>${[0, 1, 2, 3, 4, 5, 6].map(i => { const a = i / 7 * Math.PI * 2; return `<ellipse cx="${f1(Math.cos(a) * 14)}" cy="${f1(Math.sin(a) * 4.5)}" rx="3.4" ry="2.4" fill="#8C8070"/>`; }).join('')}
        ${night || tod === 'sunset' ? `<path class="flame" d="M-4 -2 C-6 -10 0 -14 0 -20 C3 -14 7 -10 4 -2 Z" fill="#F3A33C"/><circle r="30" fill="#F3A33C" opacity=".12"/>` : `<path d="M-7 -1 L6 -4 M-5 -4 L7 0" stroke="#4A3324" stroke-width="2.6" stroke-linecap="round"/>`}</g>
      <g transform="translate(372 314)" stroke="#2E3A34" stroke-width="2.2" fill="none"><path d="M0 0 L3 -12 H13 L15 0 M2 -6 H14"/><path d="M28 0 L31 -12 H41 L43 0 M30 -6 H42" transform="translate(42 2)"/></g>
      <g transform="translate(440 300)"><rect x="-9" y="-9" width="18" height="11" rx="2" fill="#EDEBE4"/><rect x="-9" y="-9" width="18" height="3.4" rx="1.5" fill="#2F6FA8"/></g>
    </g>`;
  }
  function stars(seed) {
    let out = ''; for (let i = 0; i < 70; i++) { const x = (i * 97 + seed * 13) % 800, y = (i * 53) % 170, r = i % 9 === 0 ? 1.4 : i % 3 === 0 ? .9 : .6; out += `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFF8E6" opacity="${(.4 + (i % 5) / 8).toFixed(2)}"${i % 7 === 0 ? ' class="twinkle"' : ''}/>`; }
    return out;
  }
  function ripples(p, y0, n, amp) {
    let out = ''; for (let i = 0; i < n; i++) { const y = y0 + i * 9, o = (i * 37) % 60; out += `<path d="M${-20 + o} ${y} C${120 + o} ${y - amp} ${220 + o} ${y + amp} ${360 + o} ${y} S${560 + o} ${y - amp} ${820} ${y + 2}" stroke="${p.rip}" stroke-width=".9" fill="none" opacity="${(.35 - i * .02).toFixed(2)}"/>`; }
    return out;
  }

  /**
   * The home landscape. opts.raml: draw Raml standing on the near dune. Layers carry data-depth for parallax.
   * viewBox 800 x 360, sliced to the container.
   */
  function landscape(tod, opts) {
    tod = TODS.includes(tod) ? tod : current();
    const p = PAL[tod], o = opts || {}, [sx, sy, sr] = p.sunAt, id = 'ls' + Math.random().toString(36).slice(2, 6);
    const ramlSvg = o.raml === false ? '' : A.ramlSvg(tod === 'night' ? 'rest' : 'happy', { cls: 'ls-raml', state: tod === 'night' ? 'rest' : 'idle', look: 'right' })
      .replace('<svg ', '<svg x="196" y="226" width="118" height="100" ');
    return `<svg class="hero-art scene-anim tod-${tod}" viewBox="0 0 800 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky[0]}"/><stop offset="1" stop-color="${p.sky[1]}"/></linearGradient>
        <radialGradient id="${id}g"><stop offset="0" stop-color="${p.sun}" stop-opacity=".9"/><stop offset=".35" stop-color="${p.sun}" stop-opacity=".35"/><stop offset="1" stop-color="${p.sun}" stop-opacity="0"/></radialGradient>
        <filter id="${id}n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4"/><feColorMatrix values="0 0 0 0 .35  0 0 0 0 .25  0 0 0 0 .15  0 0 0 .14 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>
      <rect width="800" height="360" fill="url(#${id}s)"/>
      ${tod === 'night' ? `<g class="stars">${stars(3)}</g>` : ''}
      <circle cx="${sx}" cy="${sy}" r="${sr * 3.2}" fill="url(#${id}g)"/>
      ${tod === 'night' ? `<circle cx="${sx}" cy="${sy}" r="${sr}" fill="${p.sun}"/><circle cx="${sx + 7}" cy="${sy - 4}" r="${sr}" fill="${p.sky[0]}"/>` : `<circle cx="${sx}" cy="${sy}" r="${sr}" fill="${p.sun}"/>`}
      <g class="lay" data-depth=".15">
        <path d="M0 214 C60 196 110 150 190 146 C250 143 280 178 330 186 C390 194 420 150 500 140 C570 132 620 170 680 176 C730 180 770 168 800 164 V260 H0 Z" fill="${p.haze}" opacity=".85"/>
        <path d="M190 146 C230 150 260 172 280 192 L330 186 C290 178 250 143 190 146 Z M500 140 C540 146 580 170 610 190 L680 176 C620 170 570 132 500 140 Z" fill="${p.farS}" opacity=".45"/>
      </g>
      <g class="lay" data-depth=".35">
        <path d="M0 236 C80 222 150 196 240 200 C300 203 330 224 380 232 C450 242 520 214 600 210 C680 206 740 226 800 222 V300 H0 Z" fill="${p.far}"/>
        <path d="M240 200 C290 204 316 222 336 240 L380 232 C330 224 300 203 240 200 Z M600 210 C650 214 690 230 712 246 L760 236 C720 226 680 206 600 210 Z" fill="${p.farS}"/>
        ${ghaf(116, 230, .75, p)}${shrub(70, 236, .7, p)}${shrub(520, 222, .6, p)}
      </g>
      <g class="lay" data-depth=".6">
        <path d="M0 270 C90 252 170 236 260 244 C340 252 380 276 460 276 C560 276 620 250 700 248 C750 247 780 254 800 258 V330 H0 Z" fill="${p.mid}"/>
        <path d="M260 244 C320 250 352 266 372 286 L460 276 C380 276 340 252 260 244 Z" fill="${p.midS}" opacity=".9"/>
        <path d="M700 248 C740 252 770 262 790 276 L800 258 C780 254 750 247 700 248 Z" fill="${p.midS}" opacity=".9"/>
        ${camp(p, tod)}
        ${shrub(214, 262, .9, p)}${shrub(690, 262, .8, p)}${grass(160, 262, p)}${grass(250, 266, p)}${grass(760, 262, p)}
      </g>
      <g class="lay" data-depth="1">
        <path d="M0 318 C120 300 240 298 360 312 C460 324 560 306 660 300 C720 296 770 300 800 304 V360 H0 Z" fill="${p.near}"/>
        <path d="M0 318 C120 300 240 298 360 312 C300 312 200 314 120 326 C70 334 30 340 0 346 Z" fill="${p.nearS}" opacity=".55"/>
        <g opacity=".9">${ripples(p, 322, 5, 4)}</g>
        <rect y="296" width="800" height="64" filter="url(#${id}n)" opacity=".6"/>
        <g fill="${p.nearS}" opacity=".6">${[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => `<ellipse cx="${120 + i * 26}" cy="${338 - i * 2.4 + (i % 2) * 5}" rx="3.2" ry="1.8"/>`).join('')}</g>
        ${ramlSvg}
      </g>
    </svg>`;
  }

  /* ---------------- illustrated campsite map (viewBox 0 0 360 440, top-down sketch) ---------------- */
  const MAP_POS = A.MAP_POS, MAP_START = A.MAP_START, TRAIL = A.TRAIL;
  function mapArt(order, doneSet, walker, opts) {
    const o = opts || {}, next = o.next;
    const rip = Array.from({ length: 16 }, (_, i) => `<path d="M-10 ${120 + i * 21} C70 ${104 + i * 21} 140 ${136 + i * 21} 220 ${116 + i * 21} S320 ${108 + i * 21} 380 ${122 + i * 21}" stroke="#E2CDA4" stroke-width="1.1" fill="none"/>`).join('');
    const trail = order.map(id => `<path d="${TRAIL[id]}" fill="none" stroke="#8B5836" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="1 8" opacity="${doneSet.has(id) ? .25 : .7}"/>
      <path class="trail-done ${doneSet.has(id) ? 'on' : ''}" data-trail="${id}" d="${TRAIL[id]}" pathLength="100" fill="none" stroke="#243D32" stroke-width="2" stroke-linecap="round" opacity=".35"/>
      <g class="prints" data-prints="${id}"></g>`).join('');
    const halo = id => next === id ? `<circle class="next-halo" cx="${MAP_POS[id][0]}" cy="${MAP_POS[id][1]}" r="38" fill="none" stroke="#243D32" stroke-width="2" stroke-dasharray="4 5"/>` : '';
    const zone = (id, inner) => `<g class="zone ${doneSet.has(id) ? 'done' : ''} ${next === id ? 'next' : ''}" data-zone="${id}">${inner}${halo(id)}</g>`;
    const walk = walker ? walkerSvg(walker) : '';
    return `<svg class="map-art" viewBox="0 0 360 440" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      <defs><linearGradient id="mapsand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#EFD9B0"/><stop offset="1" stop-color="#F5E6CB"/></linearGradient>
        <filter id="mapgrain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .4  0 0 0 0 .3  0 0 0 0 .18  0 0 0 .12 0"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>
      <rect width="360" height="440" fill="url(#mapsand)"/>${rip}<rect width="360" height="440" filter="url(#mapgrain)"/>
      <!-- dune ridge to the north (perimeter): lit face and shaded slip face -->
      <path d="M0 0 H360 V92 C310 118 240 72 172 96 C112 118 52 120 0 102 Z" fill="#E2BF86"/>
      <path d="M0 102 C52 120 112 118 172 96 C240 72 310 118 360 92 V110 C312 132 238 92 172 112 C110 134 50 134 0 118 Z" fill="#C89A5E" opacity=".75"/>
      <path d="M0 66 C60 80 120 76 170 66 C230 54 300 58 360 72 M0 36 C70 48 150 42 210 32 C270 24 320 30 360 38" fill="none" stroke="#C9A26A" stroke-width="1.2"/>
      ${zone('perimeter', `<g transform="translate(272 38)"><path d="M0 0 V26" stroke="#29251F" stroke-width="2"/><path d="M0 1 L14 5 L0 10 Z" fill="#8B5836"/></g>
        <path d="M300 92 c10 -3 18 -3 26 0 M296 100 c12 -3 22 -3 32 0" stroke="#A9783F" stroke-width="1.4" fill="none" stroke-linecap="round"/>`)}
      <!-- ghaf and shrubs, animal tracks (ground) -->
      ${zone('ground', `<g><circle cx="40" cy="150" r="13" fill="#6F7A45"/><circle cx="54" cy="142" r="10" fill="#7E8A50"/><circle cx="34" cy="140" r="8" fill="#5F6B3B"/>
        <circle cx="150" cy="178" r="7" fill="#6F7A45"/><circle cx="160" cy="173" r="5" fill="#7E8A50"/><circle cx="30" cy="196" r="6" fill="#6F7A45"/>
        <g fill="#8A6A48" opacity=".55">${[0, 1, 2, 3, 4, 5].map(i => `<path d="M${116 + i * 13} ${140 - i * 4 + (i % 2) * 6} m-3 0 a3 2 0 1 0 6 0 a3 2 0 1 0 -6 0"/>`).join('')}</g>
        <path d="M60 210 C90 196 120 196 150 206" stroke="#B48A54" stroke-width="1.2" stroke-dasharray="3 4" fill="none"/></g>`)}
      <!-- cooking area: fire ring, pot, cooler -->
      ${zone('cooking', `<g transform="translate(245 236)"><ellipse rx="32" ry="13" fill="#D6BE96"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i / 8 * Math.PI * 2; return `<ellipse cx="${f1(Math.cos(a) * 23)}" cy="${f1(Math.sin(a) * 8.5)}" rx="4.6" ry="3.6" fill="#8E806C"/>`; }).join('')}
        <path d="M-12 2 L12 -3 M-10 -3 L11 3" stroke="#4E3322" stroke-width="3.2" stroke-linecap="round"/><circle cx="36" cy="-12" r="6" fill="#3B3A36"/><rect x="-52" y="-20" width="16" height="11" rx="2" fill="#EDEBE4"/><rect x="-52" y="-20" width="16" height="3" fill="#2F6FA8"/></g>`)}
      <!-- tent with mat -->
      ${zone('tent', `<g transform="translate(105 316)"><rect x="-58" y="18" width="46" height="18" rx="2" fill="#B5473A"/><path d="M-58 24 h46 M-58 30 h46" stroke="#E6C27A" stroke-width="1.6"/>
        <path d="M-50 20 L-34 -16 L0 -28 L34 -16 L50 20 Z" fill="#3A2A20"/><path d="M-34 -16 L-30 20 M0 -28 L0 20 M34 -16 L30 20" stroke="#5A4030" stroke-width="2"/><path d="M-46 8 H46" stroke="#C9A36A" stroke-width="2" stroke-dasharray="6 4"/>
        <path d="M-50 20 H50" stroke="#29251F" stroke-width="2"/></g>`)}
      ${trail}
      <!-- tyre tracks to the car -->
      <path d="M166 440 C168 424 172 416 170 404 M194 440 C192 424 190 416 192 404" stroke="#C3A272" stroke-width="2" stroke-dasharray="2 3" fill="none"/>
      <g transform="translate(${MAP_START[0]} ${MAP_START[1]})"><rect x="-22" y="-14" width="44" height="18" rx="5" fill="#ECEAE2" stroke="#8C8A85" stroke-width="1"/><rect x="-14" y="-11" width="28" height="11" rx="3" fill="#7C99A7"/><rect x="-24" y="-10" width="4" height="9" rx="1" fill="#2A2724"/><rect x="20" y="-10" width="4" height="9" rx="1" fill="#2A2724"/></g>
      <g class="walk-layer">${walk}</g>
    </svg>`;
  }
  function walkerSvg(walker) {
    const r = A.ramlSvg('happy', { cls: 'walker-raml', state: walker.along ? 'walk' : 'idle' }).replace('<svg ', '<svg x="-26" y="-50" width="52" height="46" ');
    if (walker.along) return `<g class="walker">${r}<animateMotion dur="1.3s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".4 0 .2 1" path="${TRAIL[walker.along]}"/></g>`;
    return `<g class="walker" transform="translate(${walker.at[0]} ${walker.at[1]})">${r}</g>`;
  }
  /** After the map is in the page: footprints along every completed trail (sampled from the real path). */
  function decorateMap(el, doneSet) {
    if (!el) return;
    el.querySelectorAll('[data-prints]').forEach(g => {
      const id = g.dataset.prints, path = el.querySelector(`[data-trail="${id}"]`);
      if (!doneSet.has(id) || !path || !path.getTotalLength) { g.innerHTML = ''; return; }
      const L = path.getTotalLength(); let out = '';
      for (let s = 6, i = 0; s < L - 4; s += 9, i++) {
        const a = path.getPointAtLength(s), b = path.getPointAtLength(Math.min(L, s + 1)), ang = Math.atan2(b.y - a.y, b.x - a.x), side = i % 2 ? 3 : -3;
        const x = a.x + Math.cos(ang + Math.PI / 2) * side, y = a.y + Math.sin(ang + Math.PI / 2) * side;
        out += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="2.2" ry="1.4" transform="rotate(${f1(ang * 180 / Math.PI)} ${f1(x)} ${f1(y)})" style="animation-delay:${i * 40}ms"/>`;
      }
      g.innerHTML = out;
    });
  }
  /** Raml walks from his current spot to a stop, then calls done(). Reduced motion: done() at once. */
  function walkTo(el, to, done) {
    const w = el && el.querySelector('.walker');
    if (!w || REDUCED() || LOW) { done(); return; }
    const m = /translate\(([\d.]+) ([\d.]+)\)/.exec(w.getAttribute('transform') || ''); const from = m ? [+m[1], +m[2]] : MAP_START;
    const r = w.querySelector('.walker-raml'); if (r) { r.classList.remove('st-idle'); r.classList.add('st-walk'); if (to[0] < from[0]) r.style.transform = 'scaleX(-1)', r.style.transformOrigin = 'center', r.style.transformBox = 'fill-box'; }
    const t0 = performance.now(), D = 650;
    const step = t => { const k = Math.min(1, (t - t0) / D), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      w.setAttribute('transform', `translate(${f1(from[0] + (to[0] - from[0]) * e)} ${f1(from[1] + (to[1] - from[1]) * e)})`);
      if (k < 1) requestAnimationFrame(step); else done(); };
    requestAnimationFrame(step);
  }

  /* ---------------- motion budget ---------------- */
  const REDUCED = () => !!(root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const LOW = (() => { try { const c = navigator.connection; return (c && c.saveData) || (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) || /[?&]lite\b/.test(location.search); } catch (e) { return false; } })();

  /* ---------------- sand particles (canvas) ---------------- */
  const fields = new Set();
  function particles(canvas, getWind) {
    if (!canvas || REDUCED() || LOW) return null;
    const g = canvas.getContext('2d'); let W = 0, H = 0, raf = 0, ps = [];
    const resize = () => { const r = canvas.getBoundingClientRect(), d = Math.min(2, root.devicePixelRatio || 1); W = r.width; H = r.height; canvas.width = W * d; canvas.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); };
    const seed = () => { ps = Array.from({ length: Math.round(Math.min(70, W / 8)) }, () => ({ x: Math.random() * W, y: H * (.55 + Math.random() * .45), r: .6 + Math.random() * 1.4, v: .4 + Math.random(), a: .2 + Math.random() * .5 })); };
    let last = 0;
    const tick = t => {
      raf = requestAnimationFrame(tick);
      if (document.hidden || t - last < 33) return; last = t;            // ~30 fps is enough for drifting sand
      const w = getWind ? getWind() : null, toward = w && w.towardDeg != null ? w.towardDeg : 90, sp = w && w.speed != null ? Math.min(3, .4 + w.speed / 12) : .9;
      // on the side-view scene, east/west matter: wind toward the east moves sand right
      const dx = Math.sin(toward * Math.PI / 180) * sp, dy = .05;
      g.clearRect(0, 0, W, H);
      for (const q of ps) {
        q.x += dx * q.v * 1.6; q.y += dy * q.v + Math.sin((t / 600) + q.x / 40) * .08;
        if (q.x > W + 4) q.x = -4; if (q.x < -4) q.x = W + 4; if (q.y > H) q.y = H * .55;
        g.globalAlpha = q.a; g.fillStyle = '#FFF4DE'; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 6.283); g.fill();
      }
    };
    resize(); seed(); raf = requestAnimationFrame(tick);
    const f = { stop() { cancelAnimationFrame(raf); fields.delete(f); }, resize() { resize(); seed(); } };
    fields.add(f); return f;
  }
  /* ---------------- parallax ---------------- */
  function parallax(host) {
    if (!host || REDUCED() || LOW) return;
    let px = 0, py = 0, pend = false;
    const apply = () => { pend = false; host.querySelectorAll('.lay').forEach(l => { const d = +l.dataset.depth || 0; l.setAttribute('transform', `translate(${f1(-px * 14 * d)} ${f1(py * 6 * d)})`); }); };
    const req = () => { if (!pend) { pend = true; requestAnimationFrame(apply); } };
    host.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); px = (e.clientX - r.left) / r.width - .5; py = (e.clientY - r.top) / r.height - .5; req(); });
    host.addEventListener('pointerleave', () => { px = 0; py = 0; req(); });
    root.addEventListener('scroll', () => { const r = host.getBoundingClientRect(); if (r.bottom < 0) return; py = Math.max(-1, Math.min(1, -r.top / Math.max(1, r.height))) * .8; req(); }, { passive: true });
  }
  // pause all CSS scene animations when the tab is hidden (battery)
  if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => document.body && document.body.classList.toggle('dg-paused', document.hidden));

  root.DGScene = { TODS, PAL, todFor, current, setPreview, get preview() { return preview; }, landscape, mapArt, decorateMap, walkTo, particles, parallax, REDUCED, get LOW() { return LOW; } };
})(typeof window !== 'undefined' ? window : globalThis);
