/*
 * DesertGuard: original artwork as inline SVG (no image files, no network, works offline).
 * - Raml, the camel companion, is defined ONCE as path data (RAML_PARTS). The same paths are drawn
 *   as SVG in the page and with Path2D on the Legacy Card canvas, so he looks the same everywhere.
 * - Line icons use one 24x24 grid, 1.8 stroke, round caps.
 * All artwork in this file: original, MIT licence with the rest of the project.
 */
(function (root) {
  const C = { sand: '#F4E8D2', dune: '#C29A62', terra: '#8B5836', green: '#243D32', ink: '#29251F', duneDark: '#A47A47', duneLight: '#DDBB86' };

  /* ---------------- Raml (viewBox 0 0 120 100, faces right) ---------------- */
  const RAML_BASE = [
    { d: 'M30 66 L35 66 L34.5 93 L30.5 93 Z', fill: C.duneDark },                                   // far back leg
    { d: 'M70 66 L75 66 L75.5 93 L71.5 93 Z', fill: C.duneDark },                                   // far front leg
    { d: 'M22 60 C16 63 15 70 17 76', stroke: C.duneDark, width: 2.6, cls: 'r-tail' },                            // tail
    { d: 'M20 60 C20 47 31 40 42 41 C47 27 64 24 71 39 C78 41 83 48 83 56 L83 63 C83 68 79 71 75 71 L27 71 C23 71 20 66 20 60 Z', fill: C.dune }, // body + hump
    { d: 'M73 52 C80 47 84 37 86 27 L95 27.5 C95 40 89 54 82 62 Z', fill: C.dune },               // neck
    { d: 'M83 22 C83 15.5 89 13 96 14 L106.5 17.5 C110.5 18.8 110.5 25.5 106.5 26.8 L96 29.2 C89.5 30.3 83 28.3 83 22 Z', fill: C.dune }, // head
    { d: 'M88.5 16.5 L86 9.5 L92 14.5 Z', fill: C.duneDark },                                      // ear
    { d: 'M24 66 L30 66 L29.5 93.5 L24.5 93.5 Z', fill: C.dune },                                  // near back leg
    { d: 'M64 66 L70 66 L70.5 93.5 L65.5 93.5 Z', fill: C.dune },                                  // near front leg
    { d: 'M23.5 93 L31 93 L31.5 96 L23 96 Z M64.5 93 L72 93 L72.5 96 L64 96 Z', fill: C.duneDark }, // pads
    { d: 'M45 38.5 C52 33 64 32.5 70.5 39.5 L73 54 L44 54 Z', fill: C.terra },                    // saddle blanket
    { d: 'M45.2 44 L72 44 M44.6 49 L72.8 49', stroke: C.sand, width: 1.4 },                        // woven stripes
    { d: 'M48 54 L51 58.5 L54 54 L57 58.5 L60 54 L63 58.5 L66 54 L69 58.5 L72 54 Z', fill: C.green }, // sadu-style fringe
    { d: 'M106.5 21.5 L108.5 21.8', stroke: C.ink, width: 1.4 }                                    // nostril
  ];
  const RAML_MOOD = {
    happy: [{ d: 'M94.2 20.6 C95.4 18.6 98 18.6 99.2 20.6', stroke: C.ink, width: 1.8, cls: 'r-eye' }, { d: 'M101.5 25.4 C103.5 26.4 105.5 26.2 107 25', stroke: C.ink, width: 1.4 }],
    proud: [{ d: 'M94.2 20.6 C95.4 18.6 98 18.6 99.2 20.6', stroke: C.ink, width: 1.8 }, { d: 'M101 25 C103.5 27.4 106 27 107.5 24.8', stroke: C.ink, width: 1.6 },
            { d: 'M92 30 L97 30 L97 36 L94.5 34.5 L92 36 Z', fill: C.green }, { d: 'M94.5 37.5 m-3.2 0 a3.2 3.2 0 1 0 6.4 0 a3.2 3.2 0 1 0 -6.4 0', fill: '#D9A441' }],
    think: [{ d: 'M96.7 20.2 m-1.7 0 a1.7 1.7 0 1 0 3.4 0 a1.7 1.7 0 1 0 -3.4 0', fill: C.ink, cls: 'r-eye' }, { d: 'M93.8 16.8 L99.2 16.2', stroke: C.ink, width: 1.3 }, { d: 'M102 25.6 L106.5 25.2', stroke: C.ink, width: 1.3 }],
    alert: [{ d: 'M96.7 20.4 m-2.3 0 a2.3 2.3 0 1 0 4.6 0 a2.3 2.3 0 1 0 -4.6 0', fill: C.ink }, { d: 'M93.4 15.4 L99.6 16.8', stroke: C.ink, width: 1.6 }, { d: 'M102.4 25.8 C103.6 24.8 105.2 24.8 106.4 25.8', stroke: C.ink, width: 1.4 }]
  };
  function ramlParts(mood) { return RAML_BASE.concat(RAML_MOOD[mood] || RAML_MOOD.happy); }
  function partSvg(p) {
    const c = p.cls ? ` class="${p.cls}"` : '';
    return p.fill ? `<path${c} d="${p.d}" fill="${p.fill}"/>` : `<path${c} d="${p.d}" fill="none" stroke="${p.stroke}" stroke-width="${p.width}" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  function raml(mood, cls) {
    return `<svg class="${cls || 'raml-svg'}" viewBox="0 0 120 100" aria-hidden="true" focusable="false">${ramlParts(mood).map(partSvg).join('')}</svg>`;
  }
  /** Draw Raml on a canvas 2D context at x,y with a scale (1 = 120x100 px). */
  function drawRaml(g, mood, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s, s); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const p of ramlParts(mood)) {
      const path = new Path2D(p.d);
      if (p.fill) { g.fillStyle = p.fill; g.fill(path); } else { g.strokeStyle = p.stroke; g.lineWidth = p.width; g.stroke(path); }
    }
    g.restore();
  }

  /* ---------------- Logo mark ---------------- */
  function logo(cls) {
    return `<svg class="${cls || 'logo'}" viewBox="0 0 40 40" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="38" height="38" rx="9" fill="${C.sand}"/>
      <circle cx="27.5" cy="13" r="5" fill="${C.dune}"/>
      <path d="M1 27 C9 19 16 18 23 22 C29 25.5 34 24 39 21 V30 H1 Z" fill="${C.dune}"/>
      <path d="M1 32 C11 28 24 30 39 25 V30 a9 9 0 0 1 -9 9 H10 a9 9 0 0 1 -9 -9 Z" fill="${C.terra}"/>
      <ellipse cx="14" cy="33.5" rx="1.7" ry="1.1" fill="${C.sand}"/><ellipse cx="19" cy="31.8" rx="1.7" ry="1.1" fill="${C.sand}"/><ellipse cx="24" cy="33.2" rx="1.7" ry="1.1" fill="${C.sand}"/>
    </svg>`;
  }

  /* ---------------- Hero landscape (Liwa dunes with an oasis on the horizon) ---------------- */
  function palm(x, y, s) {
    return `<g transform="translate(${x} ${y}) scale(${s})" fill="${C.green}"><path d="M0 0 C1 -8 1 -16 -1 -24 L1 -24 C3 -16 3 -8 2 0 Z"/>
      <path d="M0 -24 C-6 -28 -12 -27 -15 -23 C-10 -25 -5 -24 0 -22 Z M0 -24 C6 -29 12 -28 15 -24 C10 -26 5 -25 0 -22 Z M0 -25 C-3 -31 -8 -33 -12 -32 C-7 -30 -3 -27 0 -23 Z M0 -25 C3 -31 8 -33 12 -32 C7 -30 3 -27 0 -23 Z"/></g>`;
  }
  function landscape() {
    const steps = [[46, 214], [58, 210], [70, 213], [82, 208], [94, 211], [106, 206], [118, 209], [130, 204]];
    return `<svg class="hero-art" viewBox="0 0 400 240" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F8F0E1"/><stop offset="1" stop-color="#EED8B4"/></linearGradient></defs>
      <rect width="400" height="240" fill="url(#sky)"/>
      <circle cx="312" cy="66" r="30" fill="#EBC88C" opacity=".75"/>
      <path d="M0 142 C50 122 96 124 150 136 C200 147 240 118 300 122 C340 125 372 132 400 126 V240 H0 Z" fill="${C.duneLight}"/>
      ${palm(48, 134, .9)}${palm(62, 131, 1.1)}${palm(78, 134, .8)}${palm(92, 133, 1)}
      <path d="M0 170 C62 148 130 150 196 166 C252 180 320 152 400 158 V240 H0 Z" fill="${C.dune}"/>
      <path d="M40 172 C90 158 150 160 200 172 M80 180 C120 170 170 172 210 180 M250 168 C290 158 340 156 390 162" fill="none" stroke="#B48A54" stroke-width="1.2" opacity=".7"/>
      <g transform="translate(262 108) scale(.62)">${ramlParts('happy').map(partSvg).join('')}</g>
      <path d="M0 204 C80 184 160 192 236 204 C300 214 350 196 400 196 V240 H0 Z" fill="#B07D4F"/>
      <path d="M0 222 C90 210 200 214 280 226 C330 233 370 226 400 222 V240 H0 Z" fill="${C.terra}"/>
      ${steps.map(([x, y], i) => `<ellipse cx="${x}" cy="${y + (i % 2 ? 4 : 0)}" rx="2.6" ry="1.6" fill="#7A4A2C" opacity=".55"/>`).join('')}
      <g class="sand-drift" fill="#FBF5EA">${[[20, 150, 1.4], [70, 176, 1], [130, 160, 1.2], [190, 182, 1], [240, 156, 1.5], [300, 178, 1], [350, 150, 1.2], [110, 196, 1]].map(([x, y, r], i) => `<circle cx="${x}" cy="${y}" r="${r}" style="animation-delay:${(i * 0.9).toFixed(1)}s"/>`).join('')}</g>
    </svg>`;
  }

  /* ---------------- Mission map (viewBox 0 0 360 440) ---------------- */
  const MAP_POS = { tent: [105, 300], cooking: [245, 228], ground: [95, 160], perimeter: [255, 72] };
  const MAP_START = [180, 418];
  const TRAIL = { tent: 'M180 418 C172 380 122 358 105 300', cooking: 'M105 300 C150 292 222 282 245 228', ground: 'M245 228 C200 198 118 212 95 160', perimeter: 'M95 160 C128 110 220 124 255 72' };
  /** walker: { at: [x,y] } to stand still, or { along: areaId } to walk that trail segment. */
  function walkerSvg(walker) {
    if (!walker) return '';
    const body = `<g transform="translate(12 -34) scale(.37)">${ramlParts('happy').map(partSvg).join('')}</g>`;
    if (walker.along) return `<g class="walker">${body}<animateMotion dur="1.3s" fill="freeze" calcMode="spline" keyTimes="0;1" keySplines=".4 0 .2 1" path="${TRAIL[walker.along]}"/></g>`;
    return `<g class="walker" transform="translate(${walker.at[0]} ${walker.at[1]})">${body}</g>`;
  }
  function mapArt(order, doneSet, walker) {
    const contours = [0, 1, 2, 3, 4, 5, 6].map(i => `<path d="M-10 ${250 + i * 26} C80 ${226 + i * 26} 150 ${270 + i * 26} 230 ${246 + i * 26} S330 ${236 + i * 26} 380 ${252 + i * 26}" fill="none" stroke="#E6D3AF" stroke-width="1.2"/>`).join('');
    const trail = order.map(id => `<path d="${TRAIL[id]}" fill="none" stroke="${C.terra}" stroke-width="3" stroke-linecap="round" stroke-dasharray="1 9" opacity=".75"/>
      <path class="trail-done ${doneSet.has(id) ? 'on' : ''}" data-trail="${id}" d="${TRAIL[id]}" pathLength="100" fill="none" stroke="${C.green}" stroke-width="4.5" stroke-linecap="round"/>`).join('');
    return `<svg class="map-art" viewBox="0 0 360 440" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      <rect width="360" height="440" fill="${C.sand}"/>${contours}
      <path d="M0 0 H360 V96 C308 122 236 74 172 98 C112 120 52 122 0 104 Z" fill="#E4C892"/>
      <path d="M0 70 C60 84 120 80 170 70 C230 58 300 62 360 76 M0 40 C70 52 150 46 210 36 C270 28 320 34 360 42" fill="none" stroke="#D2B077" stroke-width="1.3"/>
      <g transform="translate(272 38)"><path d="M0 0 V26" stroke="${C.ink}" stroke-width="2"/><path d="M0 1 L14 5 L0 10 Z" fill="${C.terra}"/></g>
      <path d="M300 92 c10 -3 18 -3 26 0 M296 100 c12 -3 22 -3 32 0" stroke="#B48A54" stroke-width="1.4" fill="none" stroke-linecap="round"/>
      <g fill="#7E8C5A" opacity=".9"><circle cx="40" cy="150" r="9"/><circle cx="52" cy="144" r="7"/><circle cx="150" cy="178" r="7"/><circle cx="160" cy="173" r="5"/><circle cx="30" cy="196" r="6"/></g>
      <g fill="#9A7450" opacity=".55">${[0, 1, 2, 3, 4, 5].map(i => `<ellipse cx="${118 + i * 13}" cy="${140 - i * 4 + (i % 2) * 6}" rx="3" ry="2"/>`).join('')}</g>
      <g transform="translate(245 236)"><ellipse rx="30" ry="12" fill="#D9C29C"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = i / 8 * Math.PI * 2; return `<circle cx="${(Math.cos(a) * 22).toFixed(1)}" cy="${(Math.sin(a) * 8).toFixed(1)}" r="4.2" fill="#8E806C"/>`; }).join('')}
        <path d="M-12 2 L12 -3 M-10 -3 L11 3" stroke="#5B3B24" stroke-width="3.2" stroke-linecap="round"/></g>
      <g transform="translate(105 316)"><path d="M-52 22 L-34 -14 L0 -26 L34 -14 L52 22 Z" fill="${C.terra}"/><path d="M-34 -14 L-30 22 M0 -26 L0 22 M34 -14 L30 22" stroke="#6F4329" stroke-width="2"/>
        <path d="M-52 22 H52" stroke="${C.ink}" stroke-width="2"/><rect x="-46" y="24" width="40" height="12" fill="${C.green}"/><path d="M-46 30 h40" stroke="${C.dune}" stroke-width="2" stroke-dasharray="4 3"/></g>
      ${trail}
      <g transform="translate(${MAP_START[0]} ${MAP_START[1]})"><rect x="-22" y="-12" width="44" height="14" rx="4" fill="${C.ink}"/><rect x="-14" y="-21" width="26" height="11" rx="3" fill="${C.ink}"/><rect x="-11" y="-19" width="9" height="7" fill="#CFE0E6"/><rect x="1" y="-19" width="9" height="7" fill="#CFE0E6"/>
        <circle cx="-12" cy="3" r="5" fill="#4A443B" stroke="${C.sand}" stroke-width="2"/><circle cx="12" cy="3" r="5" fill="#4A443B" stroke="${C.sand}" stroke-width="2"/></g>
      ${walkerSvg(walker)}
    </svg>`;
  }

  /* ---------------- Line icons (24x24) ---------------- */
  const ICON = {
    home: 'M4 11 L12 4 L20 11 V20 H14.5 V14 H9.5 V20 H4 Z',
    mission: 'M6 21 V4 M6 4 H16 L14 7.5 L16 11 H6 M2.5 21 C7 18 16 18 21.5 21',
    report: 'M12 21 C12 21 19 15 19 10 A7 7 0 0 0 5 10 C5 15 12 21 12 21 Z M12 12.5 A2.5 2.5 0 1 0 12 7.5 A2.5 2.5 0 1 0 12 12.5 Z',
    journey: 'M8 5.5 C10 5.5 10.5 8 10 10.5 C9.5 13 6 13 5.8 10.5 C5.6 8 6 5.5 8 5.5 Z M6.5 14.5 H9.5 M16 10.5 C18 10.5 18.5 13 18 15.5 C17.5 18 14 18 13.8 15.5 C13.6 13 14 10.5 16 10.5 Z M14.5 19.5 H17.5',
    camera: 'M4 8 H8 L9.5 5.5 H14.5 L16 8 H20 V19 H4 Z M12 16.5 A3.5 3.5 0 1 0 12 9.5 A3.5 3.5 0 1 0 12 16.5 Z',
    check: 'M5 12.5 L10 17 L19 7',
    play: 'M8 5 L19 12 L8 19 Z',
    back: 'M15 5 L8 12 L15 19',
    wind: 'M3 9 H14 A3 3 0 1 0 11 6 M3 13 H18 A3 3 0 1 1 15 16 M3 17 H9',
    alert: 'M12 3.5 L21.5 20 H2.5 Z M12 9.5 V14 M12 17 V17.2',
    flame: 'M12 21 C8 21 6 18 6 15 C6 11 9.5 9.5 9.5 5.5 C12.5 7.5 13 10 12.5 12 C14 11.5 15 10 15 8.5 C17 10.5 18 12.5 18 15 C18 18 16 21 12 21 Z',
    canister: 'M8 7 H16 V20 H8 Z M10 7 V4.5 H14 V7 M8 11 H16',
    offline: 'M3 3 L21 21 M8.5 8.5 A6 6 0 0 0 6.5 18 H17 M12 6.2 A5.5 5.5 0 0 1 17.8 11.2 A3.5 3.5 0 0 1 20.5 15.5',
    online: 'M6.5 18 A4.5 4.5 0 0 1 6 9.1 A6 6 0 0 1 17.6 9.8 A4 4 0 0 1 17.5 18 Z',
    download: 'M12 4 V15 M7.5 10.5 L12 15 L16.5 10.5 M5 19.5 H19',
    share: 'M8.5 13.5 L15.5 17.5 M15.5 6.5 L8.5 10.5 M18 8 A2.5 2.5 0 1 0 18 3 A2.5 2.5 0 1 0 18 8 Z M6 14.5 A2.5 2.5 0 1 0 6 9.5 A2.5 2.5 0 1 0 6 14.5 Z M18 21 A2.5 2.5 0 1 0 18 16 A2.5 2.5 0 1 0 18 21 Z',
    eye: 'M2.5 12 C5 7 9 5 12 5 C15 5 19 7 21.5 12 C19 17 15 19 12 19 C9 19 5 17 2.5 12 Z M12 15 A3 3 0 1 0 12 9 A3 3 0 1 0 12 15 Z',
    minus: 'M5 12 H19', plus: 'M12 5 V19 M5 12 H19', close: 'M6 6 L18 18 M18 6 L6 18',
    // waste categories
    bag: 'M6 8.5 H18 L17 20 H7 Z M9 8.5 V6.5 A3 3 0 0 1 15 6.5 V8.5 M9.5 12 C10.5 13.5 13.5 13.5 14.5 12',
    rope: 'M4.5 13 C4.5 9 8 6.5 12 6.5 C16 6.5 19.5 9 19.5 12.5 C19.5 16 16 18 12.5 18 C9.5 18 8 16.5 8 14.5 C8 12.5 9.8 11 12 11 C13.8 11 15 12 15 13.3 M19.5 12.5 C21 13.5 21.5 15.5 21 17.5',
    glass: 'M10 3 H14 V6.5 L16 9.5 V20.5 H8 V9.5 L10 6.5 Z M11 13 L13 14.6 L11.6 16.6',
    wrap: 'M7.5 8 H16.5 V16 H7.5 Z M7.5 8 L4 6 V18 L7.5 16 M16.5 8 L20 6 V18 L16.5 16',
    foam: 'M4 7.5 H20 M5.5 7.5 L7.5 19.5 H16.5 L18.5 7.5 M9 11 H15',
    cap: 'M12 18 A6 6 0 1 0 12 6 A6 6 0 1 0 12 18 Z M12 6 V8.3 M12 15.7 V18 M6 12 H8.3 M15.7 12 H18',
    peg: 'M8 4 H16 M12 4 V15.5 L10 20 M9.5 8 H14.5',
    can: 'M7 5.5 H17 V18.5 H7 Z M7 8.5 H17 M7 15.5 H17 M11 3.5 H13',
    bottle: 'M10 2.5 H14 V5 L16 7.5 V20 A1 1 0 0 1 15 21 H9 A1 1 0 0 1 8 20 V7.5 L10 5 Z M8 11.5 H16 M8 15.5 H16',
    tray: 'M3 10 H21 L19 16 H5 Z M6.5 10 V8.5 M17.5 10 V8.5 M8 13 H16',
    coal: 'M4.5 17.5 C4.5 14 6.5 12 9 12 C10 9 14 9 15 12 C17.5 12 19.5 14 19.5 17.5 Z M9 6.5 C9 5 10.5 4.5 10.5 3 M14 7 C14 5.5 15.5 5 15.5 3.5',
    food: 'M12 7 C8 7 5.5 9.5 5.5 13.5 C5.5 17.5 8.5 20.5 12 20.5 C15.5 20.5 18.5 17.5 18.5 13.5 C18.5 9.5 16 7 12 7 Z M12 7 C12 5 13 3.5 15 3.5',
    butt: 'M3 13 H17 V17 H3 Z M12.5 13 V17 M19.5 12 C20.5 10.5 19 9.5 20 8 M21.5 12.5 C22.3 11.2 21.3 10.4 22 9.3'
  };
  function icon(name, cls) {
    const d = ICON[name]; if (!d) return '';
    return `<svg class="${cls || 'ic'}" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }

  root.DGArt = { C, raml, ramlParts, drawRaml, logo, landscape, mapArt, MAP_POS, MAP_START, TRAIL, icon, ICON };
})(window);
