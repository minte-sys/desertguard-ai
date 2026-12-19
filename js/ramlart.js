/*
 * DesertGuard v0.8: Raml, redrawn as an articulated dromedary (original artwork, MIT).
 * viewBox 0 0 160 140, faces right, ground line y = 133.
 * Every moving part is its own group so CSS can animate it: legs (walk / kneel), body (breathing),
 * neck + head (look, concern, curiosity), ear (twitch), eyelid (blink), tail (swish).
 * States are classes on the <svg>: st-idle, st-walk, st-rest, st-look-down, st-look-left, st-look-right.
 * Moods change the face: happy, think, alert (concern), proud, curious, rest.
 * The same path data is drawn on the Legacy Card canvas (static pose), so Raml looks the same everywhere.
 * This file replaces DGArt.raml / ramlParts / drawRaml from js/art.js.
 */
(function (root) {
  const A = root.DGArt;
  const P = {
    hide: '#C99A5E', hideDark: '#A9783F', hideLight: '#DDB57C', belly: '#E2C08C', ink: '#2A2118',
    terra: '#8B5836', sand: '#F4E8D2', green: '#243D32', gold: '#D9A441', pad: '#6E4A2A'
  };
  // Legs: hip/shoulder at the top (pivot), knee, hoof. Near legs lighter, far legs darker.
  const LEG = {
    bf: { x: 50, d: 'M44 78 C43 92 46 102 49 110 L47.5 133 L53 133 L55 110 C57 100 57 90 56 78 Z' },
    bn: { x: 44, d: 'M38 78 C37 92 40 102 43 110 L41.5 133 L47 133 L49 110 C51 100 51 90 50 78 Z' },
    ff: { x: 106, d: 'M101 78 L102.5 108 C101.5 112 101.5 116 102 133 L107 133 C107.5 116 108 112 108 108 L110 78 Z' },
    fn: { x: 99, d: 'M94 78 L95.5 108 C94.5 112 94.5 116 95 133 L100 133 C100.5 116 101 112 101 108 L103 78 Z' }
  };
  const BODY = 'M32 68 C31 56 41 48 54 47 C57 31 70 23 80 25 C90 27 95 37 97 44 C106 46 113 51 115 60 C117 69 112 78 104 82 C91 86 69 86 50 84 C38 82 32 77 32 68 Z';
  const BELLY = 'M48 80 C66 86 92 86 104 80 C100 84 92 86.5 76 86.5 C62 86.5 52 84.5 48 80 Z';
  const HUMP_SHADE = 'M58 44 C62 33 72 28 80 29 C74 32 68 38 66 46 Z';
  const NECK = 'M104 58 C112 53 118 44 121 32 C122.5 25 126 20 131 19 L136 27 C133 30 131.5 35 130 42 C127 55 120 66 111 73 Z';
  const NECK_FOLD = 'M110 64 C116 58 120 50 122 42';
  const HEAD = 'M126 21 C127 14 134 10.5 142 12 L152.5 15.5 C157 17 157.5 24.5 153 26.2 L143.5 29.5 C135.5 31.5 127.5 28.5 126 21 Z';
  const JAW = 'M138 28.5 C143 31.5 149 31 153 27';
  const EAR = 'M131.5 15 C129.5 11 129 8 130 6 C133 8 135 10.5 135.5 13.5 Z';
  const TAIL = 'M33 64 C27 68 26 77 28.5 86';
  const SADDLE = 'M60 41 C67 33 82 32 91 40 L95 63 L58 63 Z';
  const STRIPES = 'M59.4 50 L93.6 50 M58.8 56 L94.4 56';
  const FRINGE = 'M62 63 L65 67.5 L68 63 L71 67.5 L74 63 L77 67.5 L80 63 L83 67.5 L86 63 L89 67.5 L92 63 Z';
  const EYE_C = [141, 18.6];

  // Faces (eye, brow, mouth) per mood. Coordinates are in head space (same as the rest).
  const FACE = {
    happy: `<path class="r-eyeline" d="M138.6 19.2 C139.8 17.2 142.4 17.2 143.6 19.2" fill="none" stroke="${P.ink}" stroke-width="1.7" stroke-linecap="round"/><path d="M146.5 25.6 C148.6 26.8 151 26.6 152.8 25.2" fill="none" stroke="${P.ink}" stroke-width="1.4" stroke-linecap="round"/>`,
    proud: `<path d="M138.6 19.2 C139.8 17.2 142.4 17.2 143.6 19.2" fill="none" stroke="${P.ink}" stroke-width="1.7" stroke-linecap="round"/><path d="M146 25.2 C148.6 27.8 151.6 27.4 153.2 25" fill="none" stroke="${P.ink}" stroke-width="1.6" stroke-linecap="round"/>`,
    think: `<g class="r-eye"><circle cx="${EYE_C[0]}" cy="${EYE_C[1]}" r="1.9" fill="${P.ink}"/><circle cx="141.6" cy="18" r=".55" fill="#fff"/></g><path d="M137.6 15.6 L143.8 15" fill="none" stroke="${P.ink}" stroke-width="1.2" stroke-linecap="round"/><path d="M147 25.8 L151.8 25.4" fill="none" stroke="${P.ink}" stroke-width="1.3" stroke-linecap="round"/>`,
    curious: `<g class="r-eye"><circle cx="${EYE_C[0]}" cy="${EYE_C[1]}" r="2.3" fill="${P.ink}"/><circle cx="141.8" cy="17.8" r=".7" fill="#fff"/></g><path d="M137.4 14.2 C139.5 12.8 142 12.8 144 13.6" fill="none" stroke="${P.ink}" stroke-width="1.2" stroke-linecap="round"/><circle cx="150" cy="26" r="1.1" fill="${P.ink}"/>`,
    alert: `<g class="r-eye"><circle cx="${EYE_C[0]}" cy="${EYE_C[1] + .4}" r="2.1" fill="${P.ink}"/><circle cx="141.6" cy="18.4" r=".55" fill="#fff"/></g><path d="M137.4 14.8 L144 16.6" fill="none" stroke="${P.ink}" stroke-width="1.5" stroke-linecap="round"/><path d="M146.6 26.4 C148 25.2 150 25.2 151.6 26.4" fill="none" stroke="${P.ink}" stroke-width="1.4" stroke-linecap="round"/>`,
    rest: `<path d="M138.4 19.4 C139.8 20.6 142.2 20.6 143.6 19.4" fill="none" stroke="${P.ink}" stroke-width="1.6" stroke-linecap="round"/><path d="M147 26 L151.6 25.8" fill="none" stroke="${P.ink}" stroke-width="1.2" stroke-linecap="round"/>`
  };
  const LID = `<path class="r-lid" d="M138.6 16.4 C140 15.4 142.2 15.4 143.6 16.4 L143.6 20.6 L138.6 20.6 Z" fill="${P.hide}"/>`;

  function leg(id, far) {
    const L = LEG[id];
    return `<g class="r-leg r-leg-${id}" style="transform-origin:${L.x}px 80px"><path d="${L.d}" fill="${far ? P.hideDark : P.hide}"/><ellipse cx="${L.x}" cy="133.4" rx="4.4" ry="1.5" fill="${P.pad}"/></g>`;
  }
  /** Raml as SVG. mood: happy|think|alert|proud|curious|rest. state: idle|walk|rest (+ look-*). */
  function svg(mood, opts) {
    const o = opts || {}, m = FACE[mood] ? mood : 'happy';
    const st = o.state || (m === 'rest' ? 'rest' : 'idle');
    return `<svg class="${o.cls || 'raml-svg'} raml2 m-${m} st-${st}${o.look ? ' st-look-' + o.look : ''}" viewBox="-4 -8 174 148" aria-hidden="true" focusable="false">
      <ellipse class="r-shadow" cx="76" cy="134.2" rx="44" ry="3.6" fill="#5A3F22" opacity=".18"/>
      <g class="r-all">
        ${leg('bf', true)}${leg('ff', true)}
        <path class="r-tail" d="${TAIL}" fill="none" stroke="${P.hideDark}" stroke-width="2.6" stroke-linecap="round"/>
        <g class="r-body">
          <path d="${BODY}" fill="${P.hide}"/><path d="${BELLY}" fill="${P.belly}" opacity=".55"/><path d="${HUMP_SHADE}" fill="${P.hideLight}" opacity=".7"/>
          <path d="${SADDLE}" fill="${P.terra}"/><path d="${STRIPES}" stroke="${P.sand}" stroke-width="1.4" fill="none"/><path d="${FRINGE}" fill="${P.green}"/>
          <g class="r-neck" style="transform-origin:108px 66px">
            <path d="${NECK}" fill="${P.hide}"/><path d="${NECK_FOLD}" fill="none" stroke="${P.hideDark}" stroke-width="1" opacity=".5"/>
            <g class="r-head" style="transform-origin:131px 24px">
              <path class="r-ear" d="${EAR}" fill="${P.hideDark}" style="transform-origin:132px 14px"/>
              <path d="${HEAD}" fill="${P.hide}"/><path d="${JAW}" fill="none" stroke="${P.hideDark}" stroke-width="1.1" stroke-linecap="round"/>
              <path d="M152.6 20.4 L154.6 20.8" stroke="${P.ink}" stroke-width="1.3" stroke-linecap="round"/>
              ${FACE[m]}${m === 'happy' || m === 'proud' || m === 'rest' ? '' : LID}
              ${m === 'proud' ? `<path d="M123 32 L128 32 L128 38 L125.5 36.5 L123 38 Z" fill="${P.green}"/><circle cx="125.5" cy="39.6" r="3.2" fill="${P.gold}"/>` : ''}
            </g>
          </g>
        </g>
        ${leg('bn')}${leg('fn')}
      </g></svg>`;
  }

  /* ---------- canvas: same paths, static standing pose, fitted into the old 120x100 box ---------- */
  function canvasParts(mood) {
    const parts = [
      { d: LEG.bf.d, fill: P.hideDark }, { d: LEG.ff.d, fill: P.hideDark }, { d: TAIL, stroke: P.hideDark, width: 2.6 },
      { d: BODY, fill: P.hide }, { d: HUMP_SHADE, fill: P.hideLight }, { d: SADDLE, fill: P.terra }, { d: STRIPES, stroke: P.sand, width: 1.4 }, { d: FRINGE, fill: P.green },
      { d: NECK, fill: P.hide }, { d: EAR, fill: P.hideDark }, { d: HEAD, fill: P.hide }, { d: JAW, stroke: P.hideDark, width: 1.1 },
      { d: 'M152.6 20.4 L154.6 20.8', stroke: P.ink, width: 1.3 },
      { d: LEG.bn.d, fill: P.hide }, { d: LEG.fn.d, fill: P.hide }
    ];
    if (mood === 'happy' || mood === 'proud' || !mood) parts.push({ d: 'M138.6 19.2 C139.8 17.2 142.4 17.2 143.6 19.2', stroke: P.ink, width: 1.7 }, { d: 'M146 25.2 C148.6 27.8 151.6 27.4 153.2 25', stroke: P.ink, width: 1.6 });
    else parts.push({ d: `M${EYE_C[0]} ${EYE_C[1]} m-1.9 0 a1.9 1.9 0 1 0 3.8 0 a1.9 1.9 0 1 0 -3.8 0`, fill: P.ink }, { d: 'M147 25.8 L151.8 25.4', stroke: P.ink, width: 1.3 });
    return parts;
  }
  function drawRaml(g, mood, x, y, s) {
    g.save(); g.translate(x, y); g.scale(s * .7, s * .7); g.lineCap = 'round'; g.lineJoin = 'round';
    for (const p of canvasParts(mood)) {
      const path = new Path2D(p.d);
      if (p.fill) { g.fillStyle = p.fill; g.fill(path); } else { g.strokeStyle = p.stroke; g.lineWidth = p.width; g.stroke(path); }
    }
    g.restore();
  }

  A.raml = (mood, cls) => svg(mood, { cls });
  A.ramlSvg = svg;
  A.drawRaml = drawRaml;
  A.ramlCanvasParts = canvasParts;
  A.RAML_PAL = P;
})(typeof window !== 'undefined' ? window : globalThis);
