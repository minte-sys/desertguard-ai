/*
 * DesertGuard v0.7 artwork (original inline SVG, offline, MIT licence with the project).
 * - Forgotten Object Challenge scenes: hand-placed, manually annotated objects. Coordinates are
 *   percentages of the scene (x of width, y of height) so taps work at any screen size.
 *   To use a real photo instead: give a scene `photo: 'img/your-photo.jpg'` and the same object list.
 * - Compass, wind layer for the fifth stop, and the Last Lift camp.
 */
(function (root) {
  const C = { sand: '#F4E8D2', dune: '#C29A62', terra: '#8B5836', green: '#243D32', ink: '#29251F' };
  const f1 = n => Math.round(n * 10) / 10;

  /* ---------- small object drawings (scene units: 400 x 300) ---------- */
  const shadow = (x, y, rx, ry, o) => `<ellipse cx="${f1(x + 1.6)}" cy="${f1(y + 1.4)}" rx="${rx}" ry="${ry}" fill="#5A3F22" opacity="${o || .18}"/>`;
  const S = 1.45;
  const D = {
    bag: (x, y, r, o) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${S})">${shadow(0, 1, 9, 3.5, .12)}<path d="M-10 -3 L-6 -7 L-1 -5 L4 -8 L9 -4 L10 1 L6 4 L1 3 L-3 6 L-8 3 Z" fill="#F7FAFB" opacity="${o || .5}" stroke="#FFFFFF" stroke-width=".6"/><path d="M-6 -4 L-1 -1 M2 -5 L5 0 M-4 2 L3 1" stroke="#FFFFFF" stroke-width=".7" opacity=".9"/></g>`,
    rope: (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${S})"><path d="M-12 2 C-8 -4 -4 5 0 0 S7 -5 11 1 S14 4 12 6" fill="none" stroke="#5E4A2E" stroke-width="2.3" opacity=".25" transform="translate(1 1.2)"/><path d="M-12 2 C-8 -4 -4 5 0 0 S7 -5 11 1 S14 4 12 6" fill="none" stroke="#9C7B4C" stroke-width="1.7" stroke-linecap="round"/><path d="M12 6 l2 1 M12 6 l1 2" stroke="#9C7B4C" stroke-width=".8"/></g>`,
    cap: (x, y, col) => `<g transform="translate(${x} ${y}) scale(${S})">${shadow(0, 0, 3.4, 1.6)}<circle r="3.1" fill="${col || '#2F6FA8'}"/><circle r="2" fill="none" stroke="#FFFFFF" stroke-width=".5" opacity=".6"/></g>`,
    wrap: (x, y, r, col) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${S})">${shadow(0, 0, 6, 2.4)}<path d="M-6 -3 L-1 -4 L5 -2.5 L6 2 L1 3.5 L-5 2.5 Z" fill="${col || '#C8473A'}"/><path d="M-6 -3 L-1 -4 L-2 0 L-5 2.5 Z" fill="#E9E4DA" opacity=".85"/><path d="M1 -3 L3 2" stroke="#FFFFFF" stroke-width=".6" opacity=".7"/></g>`,
    glass: (x, y, r, col) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${S})"><path d="M-4 1 L0 -3 L2 2 Z M2 -1 L5 -2 L4 2 Z" fill="${col || '#5E8A4A'}" opacity=".75"/><path d="M-2 0 L0 -2" stroke="#FFFFFF" stroke-width=".7"/></g>`,
    butt: (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${S})">${shadow(0, 0, 3, 1)}<rect x="-3" y="-.9" width="4.2" height="1.8" rx=".5" fill="#EFE8D8"/><rect x="1.2" y="-.9" width="1.8" height="1.8" rx=".4" fill="#D08B45"/></g>`,
    bottle: (x, y, r, o) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${S})">${shadow(0, 1, 9, 2.6)}<rect x="-9" y="-3" width="15" height="6" rx="2.6" fill="#DDEFF3" opacity="${o || .55}" stroke="#FFFFFF" stroke-width=".5"/><rect x="6" y="-1.6" width="3.4" height="3.2" rx=".8" fill="#2F6FA8"/><rect x="-5" y="-3" width="4" height="6" fill="#7FB3C9" opacity=".5"/></g>`,
    foam: (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${S})">${shadow(0, 1, 6, 2.4)}<path d="M-5 -3 H5 L3.5 4 H-3.5 Z" fill="#FBFBF7"/><path d="M-5 -3 H5" stroke="#E3DFD3" stroke-width="1"/></g>`,
    can: (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${S})">${shadow(0, 0, 6, 2.4)}<rect x="-5" y="-3" width="10" height="6" rx="1.2" fill="#B9BEC2"/><rect x="-2" y="-3" width="4" height="6" fill="#B43A30"/><ellipse cx="5" cy="0" rx="1.2" ry="3" fill="#D6DADC"/></g>`,
    peg: (x, y, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${S})"><path d="M-6 0 H5 a1.6 1.6 0 0 1 0 -3" fill="none" stroke="#7D8388" stroke-width="1.3" stroke-linecap="round"/></g>`
  };
  // look-alikes that are NOT waste (so the challenge is honest about how hard it is)
  const decoy = {
    stone: (x, y, w, h, c) => `${shadow(x, y + 1, w, h * .6, .14)}<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c || '#9C8B72'}"/><ellipse cx="${f1(x - w * .3)}" cy="${f1(y - h * .35)}" rx="${f1(w * .4)}" ry="${f1(h * .3)}" fill="#FFFFFF" opacity=".12"/>`,
    twig: (x, y, r, l) => `<path transform="translate(${x} ${y}) rotate(${r}) scale(${S})" d="M0 0 L${l} 0 M${f1(l * .6)} 0 l3 -2" stroke="#7A5A36" stroke-width="1" stroke-linecap="round" fill="none"/>`,
    pebble: (x, y) => `<circle cx="${x}" cy="${y}" r="1.7" fill="#EFE6D6"/>`,
    bush: (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${shadow(0, 6, 16, 4, .16)}<path d="M-14 6 C-16 -2 -8 -8 -4 -4 C-3 -12 6 -12 7 -4 C12 -8 18 -2 14 6 Z" fill="#7E8C5A"/><path d="M-6 6 L-2 -2 M4 6 L6 -4 M0 6 L0 -6" stroke="#5E6B3E" stroke-width="1"/></g>`,
    prints: (x, y, r, n) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${S})" fill="#B48C5A" opacity=".45">${Array.from({ length: n }, (_, i) => `<ellipse cx="${i * 14}" cy="${i % 2 ? 4 : -4}" rx="3.6" ry="2"/>`).join('')}</g>`,
    tracks: (y1, y2) => `<path d="M-10 ${y1} C120 ${y1 - 20} 260 ${y2 + 20} 410 ${y2}" stroke="#B48C5A" stroke-width="5" fill="none" opacity=".28" stroke-dasharray="2 3"/><path d="M-10 ${y1 + 14} C120 ${y1 - 6} 260 ${y2 + 34} 410 ${y2 + 14}" stroke="#B48C5A" stroke-width="5" fill="none" opacity=".28" stroke-dasharray="2 3"/>`,
    firering: (x, y) => `<g transform="translate(${x} ${y})"><ellipse rx="22" ry="9" fill="#5B4A3A" opacity=".55"/>${Array.from({ length: 9 }, (_, i) => { const a = i / 9 * Math.PI * 2; return `<ellipse cx="${f1(Math.cos(a) * 24)}" cy="${f1(Math.sin(a) * 10)}" rx="4.6" ry="3.2" fill="#8E806C"/>`; }).join('')}<path d="M-8 0 L8 -2 M-6 -3 L7 2" stroke="#2E2620" stroke-width="2.6" stroke-linecap="round"/></g>`
  };
  function ground(tone, seed) {
    const t = tone === 'evening' ? { top: '#E2B77E', g1: '#E9C996', g2: '#D9B27A', rip: '#C99E64' } : tone === 'noon' ? { top: '#F1DDB4', g1: '#EED7AA', g2: '#E2C38E', rip: '#D5B07A' } : { top: '#EED3A3', g1: '#EBD2A4', g2: '#DDBB86', rip: '#CFA770' };
    const rip = Array.from({ length: 14 }, (_, i) => { const y = 40 + i * 19 + (seed * 7 % 9); return `<path d="M-10 ${y} C70 ${y - 7 + (i % 3) * 3} 150 ${y + 8} 230 ${y + 1} S350 ${y - 6} 410 ${y + 3}" fill="none" stroke="${t.rip}" stroke-width="${i % 2 ? .8 : 1.2}" opacity=".55"/>`; }).join('');
    return `<defs><filter id="grain${seed}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="${seed}" result="n"/><feColorMatrix type="matrix" values="0 0 0 0 .35  0 0 0 0 .24  0 0 0 0 .12  0 0 0 .12 0"/></filter>
      <linearGradient id="gsh${seed}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t.top}"/><stop offset="1" stop-color="${t.g2}"/></linearGradient></defs>
      <rect width="400" height="300" fill="url(#gsh${seed})"/>
      <path d="M0 0 H400 V30 C330 46 250 18 180 34 C110 50 50 40 0 30 Z" fill="${t.g2}" opacity=".7"/>${rip}
      <rect width="400" height="300" filter="url(#grain${seed})" opacity=".9"/>`;
  }
  // which drawing each category uses
  const DRAW = { bag: 'bag', rope: 'rope', cap: 'cap', wrap: 'wrap', glass: 'glass', butt: 'butt', bottle: 'bottle', foam: 'foam', can: 'can', peg: 'peg' };

  /* Three scenes, comparable difficulty: 9-10 objects each, at least 3 high-priority (bag/rope/glass),
   * at least 2 subtle (transparent film or a cap next to pebbles). Annotated by hand. */
  const SCENES = [
    { id: 'dawn', en: 'Morning after a camp night', tone: 'morning', seed: 3,
      decor: () => decoy.tracks(250, 210) + decoy.firering(118, 196) + decoy.bush(330, 70, 1.1) + decoy.bush(52, 82, .8) + decoy.prints(190, 120, 18, 7) +
        decoy.stone(260, 150, 6, 4) + decoy.stone(70, 250, 5, 3.4) + decoy.stone(350, 230, 7, 4.6) + decoy.twig(300, 120, -20, 16) + decoy.twig(150, 260, 30, 12) +
        [[226, 92], [232, 96], [80, 160], [342, 262], [286, 248]].map(p => decoy.pebble(...p)).join(''),
      objects: [
        { id: 'a1', cat: 'bag', x: 62, y: 35, r: 4.5, d: ['bag', 248, 105, 20, .38] },
        { id: 'a2', cat: 'rope', x: 21, y: 44, r: 4.2, d: ['rope', 84, 132, 15] },
        { id: 'a3', cat: 'cap', x: 57.5, y: 31.5, r: 3, d: ['cap', 230, 94, '#EDEDED'] },
        { id: 'a4', cat: 'wrap', x: 84, y: 61, r: 3.6, d: ['wrap', 336, 183, -25, '#D9A400'] },
        { id: 'a5', cat: 'glass', x: 39, y: 70, r: 3.4, d: ['glass', 156, 210, 10, '#7A5A2A'] },
        { id: 'a6', cat: 'butt', x: 33, y: 60, r: 3, d: ['butt', 132, 180, 40] },
        { id: 'a7', cat: 'bottle', x: 72, y: 82, r: 4.5, d: ['bottle', 288, 246, -12, .42] },
        { id: 'a8', cat: 'foam', x: 12, y: 78, r: 3.6, d: ['foam', 48, 234, 70] },
        { id: 'a9', cat: 'cap', x: 89, y: 88, r: 3, d: ['cap', 356, 264, '#B9312B'] }
      ] },
    { id: 'slope', en: 'Dune slope after a picnic', tone: 'noon', seed: 7,
      decor: () => decoy.tracks(60, 120) + decoy.bush(90, 210, 1.3) + decoy.bush(300, 250, .9) + decoy.bush(350, 60, .7) + decoy.prints(220, 200, -30, 6) +
        decoy.stone(180, 90, 5, 3.4) + decoy.stone(40, 140, 6, 4) + decoy.twig(260, 150, 12, 18) + decoy.twig(120, 70, -40, 10) + decoy.twig(70, 196, 60, 14) +
        [[150, 230], [158, 236], [320, 160], [210, 60]].map(p => decoy.pebble(...p)).join(''),
      objects: [
        { id: 'b1', cat: 'bag', x: 24, y: 66, r: 4.5, d: ['bag', 98, 198, -10, .55] },
        { id: 'b2', cat: 'rope', x: 74, y: 80, r: 4.5, d: ['rope', 294, 242, -18] },
        { id: 'b3', cat: 'cap', x: 38, y: 77, r: 3, d: ['cap', 152, 232, '#F2F2F2'] },
        { id: 'b4', cat: 'wrap', x: 52, y: 33, r: 3.6, d: ['wrap', 208, 100, 30, '#B8BCC2'] },
        { id: 'b5', cat: 'can', x: 85, y: 47, r: 3.8, d: ['can', 340, 140, 55] },
        { id: 'b6', cat: 'butt', x: 63, y: 56, r: 3, d: ['butt', 252, 168, -15] },
        { id: 'b7', cat: 'butt', x: 14, y: 30, r: 3, d: ['butt', 56, 90, 80] },
        { id: 'b8', cat: 'peg', x: 46, y: 50, r: 3.4, d: ['peg', 184, 150, 20] },
        { id: 'b9', cat: 'glass', x: 92, y: 74, r: 3.2, d: ['glass', 368, 222, -30, '#5E8A4A'] }
      ] },
    { id: 'dusk', en: 'Evening, long shadows', tone: 'evening', seed: 11,
      decor: () => decoy.firering(270, 120) + decoy.bush(60, 60, 1) + decoy.bush(200, 270, 1.2) + decoy.prints(30, 180, -10, 8) + decoy.tracks(280, 260) +
        decoy.stone(130, 100, 7, 4.4, '#8A7760') + decoy.stone(340, 200, 5, 3.4, '#8A7760') + decoy.twig(90, 140, 15, 15) + decoy.twig(310, 70, -60, 12) +
        [[180, 160], [186, 165], [60, 250], [370, 120]].map(p => decoy.pebble(...p)).join(''),
      objects: [
        { id: 'c1', cat: 'bag', x: 41, y: 22, r: 4.5, d: ['bag', 164, 66, 35, .34] },
        { id: 'c2', cat: 'rope', x: 82, y: 33, r: 4.2, d: ['rope', 328, 100, 40] },
        { id: 'c3', cat: 'cap', x: 46.5, y: 55, r: 3, d: ['cap', 186, 165, '#EAEAEA'] },
        { id: 'c4', cat: 'wrap', x: 13, y: 46, r: 3.6, d: ['wrap', 52, 138, 10, '#6A3E8E'] },
        { id: 'c5', cat: 'bottle', x: 30, y: 74, r: 4.5, d: ['bottle', 120, 222, 25, .4] },
        { id: 'c6', cat: 'foam', x: 64, y: 70, r: 3.6, d: ['foam', 256, 210, -20] },
        { id: 'c7', cat: 'butt', x: 72, y: 47, r: 3, d: ['butt', 288, 141, 10] },
        { id: 'c8', cat: 'glass', x: 55, y: 88, r: 3.2, d: ['glass', 220, 264, 45, '#7A5A2A'] },
        { id: 'c9', cat: 'cap', x: 92, y: 60, r: 3, d: ['cap', 368, 180, '#2F6FA8'] },
        { id: 'c10', cat: 'rope', x: 8, y: 86, r: 4.2, d: ['rope', 32, 258, -5] }
      ] }
  ];
  function sceneSvg(sc) {
    if (sc.photo) return `<img class="scene-photo" src="${sc.photo}" alt="">`;
    const objs = sc.objects.map(o => { const [k, ...a] = o.d; return D[k](...a); }).join('');
    return `<svg class="scene-svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${ground(sc.tone, sc.seed)}${sc.decor()}${objs}</svg>`;
  }

  /* ---------- compass (bearing in degrees, arrow points TOWARD) ---------- */
  function compass(toward, cls) {
    return `<svg class="compass ${cls || ''}" viewBox="-30 -30 60 60" aria-hidden="true" focusable="false"><circle r="27" fill="#FBF4E6" stroke="${C.dune}" stroke-width="1.5"/>
      ${['N', 'E', 'S', 'W'].map((d, i) => { const a = i * Math.PI / 2; return `<text x="${f1(Math.sin(a) * 19)}" y="${f1(-Math.cos(a) * 19 + 3.2)}" text-anchor="middle" font-size="8.5" font-weight="700" fill="${d === 'N' ? C.terra : C.ink}">${d}</text>`; }).join('')}
      ${toward == null ? '' : `<g transform="rotate(${toward})"><path d="M0 -14 L5 4 L0 1 L-5 4 Z" fill="${C.green}"/><path d="M0 1 V12" stroke="${C.green}" stroke-width="2.2" stroke-linecap="round"/></g>`}</svg>`;
  }

  /* ---------- fifth stop: wind layer over the zoomed-out mission map ----------
   * The four-stop map shrinks by K around the map centre; the sector sits beyond it, in the direction the
   * wind blows TOWARD. North is up on the sketch map (it is not a GPS map). */
  const K = .66, MC = [180, 220], CAMP = [176, 200];
  const inner = p => [MC[0] + (p[0] - MC[0]) * K, MC[1] + (p[1] - MC[1]) * K];
  function sectorPoint(toward, rad) { const c = inner(CAMP), b = toward * Math.PI / 180; return [c[0] + Math.sin(b) * rad, c[1] - Math.cos(b) * rad]; }
  function fifthPos(toward) {
    // keep the marker inside the map with a margin (never "beyond" the drawn safe area)
    let [x, y] = sectorPoint(toward, 168); x = Math.max(44, Math.min(316, x)); y = Math.max(40, Math.min(400, y)); return [x, y];
  }
  function windLayer(toward, opts) {
    const o = opts || {}, c = inner(CAMP), spread = 28, r1 = 104, r2 = 260;
    const arc = (r, a) => { const b = a * Math.PI / 180; return [f1(c[0] + Math.sin(b) * r), f1(c[1] - Math.cos(b) * r)]; };
    const a0 = toward - spread, a1 = toward + spread, p1 = arc(r1, a0), p2 = arc(r2, a0), p3 = arc(r2, a1), p4 = arc(r1, a1);
    const sector = `M${p1} L${p2} A${r2} ${r2} 0 0 1 ${p3} L${p4} A${r1} ${r1} 0 0 0 ${p1} Z`;
    const fp = fifthPos(toward), b = toward * Math.PI / 180, dx = f1(Math.sin(b) * 60), dy = f1(-Math.cos(b) * 60);
    const parts = o.still ? '' : Array.from({ length: 22 }, (_, i) => { const s = (i * 53) % 100 / 100, t = (i * 37) % 100 / 100; const a = (toward - spread + s * spread * 2) * Math.PI / 180, r = 40 + t * 150;
      return `<circle class="grain" style="--dx:${dx}px;--dy:${dy}px;animation-delay:-${f1(t * 2.6)}s" cx="${f1(c[0] + Math.sin(a) * r)}" cy="${f1(c[1] - Math.cos(a) * r)}" r="${i % 3 ? 1.3 : 2}"/>`; }).join('');
    const arr = arc(70, toward), arr0 = arc(22, toward);
    return `<svg class="wind-layer" viewBox="0 0 360 440" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
      <defs><clipPath id="mapclip"><rect x="6" y="6" width="348" height="428" rx="10"/></clipPath>
        <marker id="wArr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 Z" fill="${C.terra}"/></marker></defs>
      <g clip-path="url(#mapclip)"><path class="sector" d="${sector}" fill="${C.terra}" fill-opacity=".16" stroke="${C.terra}" stroke-width="1.6" stroke-dasharray="5 4"/>
        <g class="grains" fill="#8B5836">${parts}</g></g>
      <path d="M${arr0} L${arr}" stroke="${C.terra}" stroke-width="3.2" stroke-linecap="round" marker-end="url(#wArr)"/>
      <g transform="translate(36 404)">${compass(toward).replace('<svg', '<svg x="-26" y="-26" width="52" height="52"')}</g>
      <circle cx="${f1(fp[0])}" cy="${f1(fp[1])}" r="30" fill="none" stroke="${C.terra}" stroke-width="1.2" opacity=".5"/></svg>`;
  }

  /* ---------- the Last Lift: a packed-up camp, items lift to show the ground underneath ---------- */
  const LIFT = {
    mat: { x: 78, y: 168, w: 150, h: 64, draw: () => `<rect x="-75" y="-32" width="150" height="64" rx="6" fill="#B5473A"/><path d="M-75 -16 H75 M-75 0 H75 M-75 16 H75" stroke="#E6C27A" stroke-width="3"/><path d="M-75 -32 v64 M75 -32 v64" stroke="#E6C27A" stroke-width="2" stroke-dasharray="2 3"/>`,
      under: [['cap', 40, 0, '#EDEDED'], ['wrap', -30, 10, 20, '#D9A400'], ['butt', 6, -14, 30]] },
    chairs: { x: 300, y: 150, w: 90, h: 70, draw: () => `<g><path d="M-38 30 L-30 -20 H-6 L-2 30 M-36 0 H-4" stroke="#33473E" stroke-width="4" fill="none"/><rect x="-32" y="-26" width="26" height="22" fill="#2E5A4A"/></g><g transform="translate(40 0)"><path d="M-38 30 L-30 -20 H-6 L-2 30 M-36 0 H-4" stroke="#33473E" stroke-width="4" fill="none"/><rect x="-32" y="-26" width="26" height="22" fill="#2E5A4A"/></g>`,
      under: [['cap', -14, 18, '#2F6FA8'], ['butt', 22, 22, -20]] },
    cooler: { x: 220, y: 248, w: 70, h: 46, draw: () => `<rect x="-35" y="-23" width="70" height="46" rx="6" fill="#F3F1EA" stroke="#B9B4A6" stroke-width="2"/><rect x="-35" y="-23" width="70" height="12" rx="5" fill="#2F6FA8"/><rect x="-10" y="-28" width="20" height="6" rx="3" fill="#29251F"/>`,
      under: [['wrap', -6, 4, -10, '#B8BCC2']] },
    tent: { x: 120, y: 70, w: 170, h: 90, draw: () => `<path d="M-85 40 L-40 -42 L40 -42 L85 40 Z" fill="${C.terra}"/><path d="M-40 -42 L-20 40 M40 -42 L20 40 M0 -42 V40" stroke="#6F4329" stroke-width="2.4"/><path d="M-85 40 H85" stroke="${C.ink}" stroke-width="2.4"/>`,
      under: [['peg', -60, 34, 0], ['bag', 18, 10, 15, .45], ['cap', -20, 22, '#F2F2F2']] },
    boxes: { x: 330, y: 250, w: 70, h: 56, draw: () => `<rect x="-34" y="-26" width="44" height="40" rx="3" fill="#6E5B43"/><path d="M-34 -12 H10" stroke="#4F402F" stroke-width="2"/><rect x="2" y="-8" width="36" height="34" rx="3" fill="#8A7254"/><path d="M2 4 H38" stroke="#5E4D38" stroke-width="2"/>`,
      under: [['butt', -10, 6, 60], ['glass', 14, 12, 10, '#5E8A4A']] }
  };
  function liftScene(state, lifted) {
    const items = Object.keys(LIFT).map(id => {
      const L = LIFT[id], st = state[id] || '', up = lifted.has(id) || st === 'checked';
      const under = L.under.map(([k, dx, dy, ...a]) => D[k](L.x + dx, L.y + dy, ...a)).join('');
      return `<g class="lift-under ${up ? 'show' : ''}">${under}</g>
        <g class="lift-item ${up ? 'up' : ''} ${st === 'unused' ? 'unused' : ''}" data-liftsvg="${id}" style="--lx:${L.x}px;--ly:${L.y}px">
          <ellipse class="lift-shadow" cx="${L.x}" cy="${L.y + L.h / 2 - 2}" rx="${L.w / 2}" ry="${f1(L.h / 6)}" fill="#5A3F22" opacity=".22"/>
          <g class="lift-body"><g transform="translate(${L.x} ${L.y})">${L.draw()}</g></g></g>`;
    }).join('');
    return `<svg class="lift-svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">${ground('morning', 5)}${decoy.bush(30, 270, .9)}${decoy.prints(200, 30, 8, 9)}${items}</svg>`;
  }

  root.DGArt2 = { SCENES, sceneSvg, compass, windLayer, fifthPos, liftScene, LIFT, D, inner, K };
})(typeof window !== 'undefined' ? window : globalThis);
