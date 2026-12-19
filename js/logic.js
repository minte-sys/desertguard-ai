/*
 * DesertGuard AI: pure logic (no DOM). Used by the app and by tests/logic.test.js.
 * Every rule that decides whether an inspection "passes" lives here, so it can be
 * tested on its own and cannot be bypassed by skipping screens in the UI.
 */
(function (root) {
  const CFG = (typeof HAZARD_CONFIG !== 'undefined') ? HAZARD_CONFIG
            : (typeof require !== 'undefined' ? require('../config/hazard-weights.js') : null);

  const WEIGHT = Object.fromEntries(CFG.categories.map(c => [c.id, c.weight]));

  /** Sanitise a counts object: known categories only, non-negative integers. */
  function cleanCounts(counts) {
    const out = {};
    for (const c of CFG.categories) {
      const v = Number(counts && counts[c.id]);
      out[c.id] = Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
    }
    return out;
  }

  /** Check counts are finite, non-negative whole numbers. Returns a list of problems (empty = valid). */
  function validateCounts(counts) {
    const e = [];
    if (!counts || typeof counts !== 'object') return ['Counts are missing.'];
    for (const [id, v] of Object.entries(counts)) {
      const cat = CFG.categories.find(c => c.id === id);
      if (!cat) { e.push(`Unknown category "${id}".`); continue; }
      if (typeof v !== 'number' || !Number.isFinite(v) || !Number.isInteger(v) || v < 0) e.push(`${cat.en}: count must be a whole number, 0 or more.`);
    }
    return e;
  }

  /** Total number of items (all categories). */
  function totalItems(counts) {
    const c = cleanCounts(counts);
    return Object.values(c).reduce((a, x) => a + x, 0);
  }

  /** Camel Hazard Index: raw and UNCAPPED. */
  function chi(counts) {
    const c = cleanCounts(counts);
    let s = 0;
    for (const id in c) s += c[id] * WEIGHT[id];
    return s;
  }

  /** Gauge value for display only (0-100). Never use it for calculations. */
  function gauge(raw) { return Math.max(0, Math.min(100, raw)); }

  /**
   * Absolute and percentage reduction. Negative values (more waste after) are kept, never hidden.
   * pct is rounded to 2 decimals; it is null when "before" is 0 (not applicable), and
   * note = 'new_waste' when before is 0 but waste was recorded after.
   */
  function reduction(before, after) {
    const abs = before - after;
    if (before > 0) return { abs, pct: Math.round((abs / before) * 10000) / 100, note: abs < 0 ? 'increased' : null };
    return { abs, pct: null, note: after > 0 ? 'new_waste' : 'not_applicable' };
  }
  function pctText(r) {
    if (r.pct !== null) return r.pct + '%';
    return r.note === 'new_waste' ? 'n/a, new waste recorded' : 'n/a, nothing recorded before';
  }

  /** Categories still present after cleanup, most hazardous first, with advice. */
  function remaining(afterCounts) {
    const c = cleanCounts(afterCounts);
    return CFG.categories
      .filter(cat => c[cat.id] > 0)
      .sort((a, b) => b.weight - a.weight)
      .map(cat => ({ id: cat.id, en: cat.en, count: c[cat.id], weight: cat.weight,
                     advice: ADVICE[cat.id] || 'Pick it up and take it with you to an authorised collection point.' }));
  }

  const ADVICE = {
    bag: 'Pick up every bag and film, including pieces half-buried in sand. Tie them inside one closed bag.',
    rope: 'Remove all rope, string and netting, including tent guy-lines left on pegs.',
    glass: 'Collect glass carefully (wrap shards in cloth or cardboard) and take it with you.',
    wrap: 'Check under mats and around the cooking area for wrappers.',
    foam: 'Collect foam pieces before they break up and blow away.',
    cap: 'Look closely around seating for caps and small plastic.',
    peg: 'Pull out all pegs and wire; check where the tent stood.',
    can: 'Take empty, undamaged cans and gas canisters with you; never bury or burn them. If a canister is damaged or leaking, do not move it: move away and call Civil Defence on 997.',
    bottle: 'Collect bottles and gallons; crush them to save space.',
    tray: 'Take foil and BBQ trays with you once cool.',
    coal: 'Let coals cool fully, then bag the ash and coals and take them away. Do not bury hot coals.',
    food: 'Bag food waste and take it with you; it draws animals to the site.',
    butt: 'Pick up cigarette butts; they are plastic.'
  };

  /** State of one inspection area: 'photo' (photo loaded), 'na' (not applicable with a reason) or null. */
  function areaState(insp, id) {
    const a = insp && insp.areas && insp.areas[id];
    const ph = insp && insp.areaPhotos && insp.areaPhotos[id];
    if (a && a.na && CFG.areaNaReasons.includes(a.reason)) return 'na';
    if (ph && ph.ok) return 'photo';
    return null;
  }
  function missingAreas(insp) { return CFG.areas.filter(a => !areaState(insp, a.id)); }

  /** Immediate safety hazards reported by the user (kept OUT of the weighted CHI). */
  function safetyHazards(insp) {
    return CFG.safety.filter(s => insp && insp[s.id] === s.hazardValue).map(s => ({ id: s.id, en: s.en, advice: s.advice }));
  }

  /**
   * What kind of evidence an inspection has. The app never claims independent verification.
   */
  function evidenceSummary(insp) {
    const p = (insp && insp.photos) || {};
    const st = CFG.areas.map(a => areaState(insp, a.id));
    return {
      userReported: true,
      beforePhoto: !!(p.before && p.before.ok), afterPhoto: !!(p.after && p.after.ok),
      areasPhotographed: st.filter(x => x === 'photo').length, areasNotApplicable: st.filter(x => x === 'na').length, areasTotal: CFG.areas.length,
      aiAssisted: !!(insp && insp.countingMethod === 'ai_assisted'),
      independentlyVerified: false
    };
  }

  /**
   * Decide the inspection outcome. This is the ONLY place that can return 'complete'.
   * insp: { photos: {before, after}, areaPhotos: {id: photo}, areas: {id: {na, reason}},
   *         reviewedBefore, reviewedAfter, fire: 'none'|'out'|'burning'|null,
   *         canister: 'none'|'safe'|'damaged'|null, before: counts, after: counts }
   * Returns { status: 'incomplete'|'waste_remains'|'complete', reasons: [], remaining: [], safety: [] }
   */
  function evaluate(insp) {
    const reasons = [];
    const p = (insp && insp.photos) || {};
    if (!p.before || !p.before.ok) reasons.push('The "before" photo is missing or could not be opened.');
    if (!p.after || !p.after.ok) reasons.push('The "after" photo is missing or could not be opened.');
    if (!insp || !insp.reviewedBefore) reasons.push('The waste categories were not confirmed as reviewed before cleanup.');
    if (!insp || !insp.reviewedAfter) reasons.push('The waste categories were not confirmed as reviewed after cleanup.');
    const miss = (insp && insp.mode === 'quick') ? [] : missingAreas(insp).map(a => a.en);
    if (miss.length) reasons.push('These areas need a photo, or "not applicable" with a reason: ' + miss.join(', ') + '.');
    for (const s of CFG.safety) if (!insp || !insp[s.id] || !(insp[s.id] in s.options)) reasons.push(`The safety question "${s.en}" was not answered.`);
    for (const k of ['before', 'after']) { const e = validateCounts(insp && insp[k]); if (e.length) reasons.push(`Invalid ${k} counts: ` + e.join(' ')); }
    const safety = safetyHazards(insp);
    if (reasons.length) return { status: 'incomplete', reasons, remaining: remaining(insp && insp.after), safety };

    // v0.7 Full Guardian stages and second-person check (only for missions that opted in: old records keep old rules)
    for (const r of extraReasons(insp)) reasons.push(r);
    if (reasons.length) return { status: 'incomplete', reasons, remaining: remaining(finalCounts(insp)), safety };

    const rem = remaining(finalCounts(insp));
    if (rem.length || safety.length) {
      return { status: 'waste_remains', reasons: safety.map(h => `Safety hazard: ${h.en}.`).concat(rem.map(r => `${r.count} x ${r.en} still recorded.`)), remaining: rem, safety };
    }
    return { status: 'complete', reasons: [], remaining: [], safety: [], level: inspectionLevel(insp) };
  }

  /* ---------- v0.7: findings from later stages (Last Lift, Fifth Stop, Second Pair of Eyes) ----------
   * insp.finds = [{ stage, cat, n, removed }]. A find is an item that was NOT in the before count.
   * It is kept apart from the baseline so the hazard reduction is never inflated:
   *   baseline: before -> after   (what you first counted, and how much of it is left)
   *   extra:    found later, split into picked up / still there
   *   still on the ground = after + extra still there
   */
  const STAGES = ['lift', 'fifth', 'eyes', 'blind'];
  function cleanFinds(finds) {
    return (Array.isArray(finds) ? finds : []).filter(f => f && STAGES.includes(f.stage) && WEIGHT[f.cat] != null)
      .map(f => ({ stage: f.stage, cat: f.cat, n: Math.max(0, Math.floor(Number(f.n) || 0)), removed: f.removed !== false })).filter(f => f.n > 0);
  }
  /** Set the count for one stage/category/removed bucket (replaces, never adds: tapping twice cannot double count). */
  function setFind(finds, stage, cat, removed, n) {
    const out = cleanFinds(finds).filter(f => !(f.stage === stage && f.cat === cat && f.removed === !!removed));
    n = Math.max(0, Math.floor(Number(n) || 0));
    if (n > 0 && STAGES.includes(stage) && WEIGHT[cat] != null) out.push({ stage, cat, n, removed: !!removed });
    return out;
  }
  function findsCount(finds, opts) {
    const o = opts || {}, c = cleanCounts({});
    for (const f of cleanFinds(finds)) {
      if (o.stage && f.stage !== o.stage) continue;
      if (o.removed === true && !f.removed) continue;
      if (o.removed === false && f.removed) continue;
      c[f.cat] += f.n;
    }
    return c;
  }
  function addCounts(a, b) { const x = cleanCounts(a), y = cleanCounts(b), o = {}; for (const k of Object.keys(x)) o[k] = x[k] + y[k]; return o; }
  /** What is still on the ground at the end: baseline after-counts plus later finds not picked up. */
  function finalCounts(insp) { return addCounts(insp && insp.after, findsCount(insp && insp.finds, { removed: false })); }
  function extraSummary(insp) {
    const all = findsCount(insp && insp.finds), left = findsCount(insp && insp.finds, { removed: false });
    const byStage = {}; for (const st of STAGES) byStage[st] = totalItems(findsCount(insp && insp.finds, { stage: st }));
    const fin = finalCounts(insp);
    return { found: totalItems(all), foundChi: chi(all), stillThere: totalItems(left), pickedUp: totalItems(all) - totalItems(left), byStage,
             finalItems: totalItems(fin), finalChi: chi(fin) };
  }
  /** 'full' (all Guardian stages), 'standard' (four stops; records from before v0.7) or 'quick'. */
  function inspectionLevel(insp) {
    if (insp && insp.mode === 'quick') return 'quick';
    if (insp && insp.mode === 'full') return 'full';
    return 'standard';
  }
  /** Each extra stage is done, or skipped with a reason. Only required in a Full Guardian mission. */
  function stageState(insp, id) {
    const s = insp && insp.stages && insp.stages[id];
    if (!s) return null;
    if (s.skipped) return s.reason ? 'skipped' : null;
    if (id === 'lift') { const it = s.items || {}; return CFG.lastLift.items.every(x => it[x.id] === 'checked' || it[x.id] === 'unused') ? 'done' : null; }
    return s.done ? 'done' : null;
  }
  function extraReasons(insp) {
    const r = [];
    if (insp && insp.mode === 'full') {
      if (!stageState(insp, 'lift')) r.push('The Last Lift is not finished: check under each item you packed, or mark it "not used".');
      if (!stageState(insp, 'fifth')) r.push('The downwind search (fifth stop) is not finished: search it, or skip it with a reason.');
    }
    const e = insp && insp.eyes;
    if (e && e.done && !e.solo && !e.skipped) { const u = eyesCompare(insp).filter(x => x.needs && !x.resolved); if (u.length) r.push('The second check found differences that are not resolved yet: ' + u.map(x => x.en).join(', ') + '.'); }
    return r;
  }

  /* ---------- v0.7: Second Pair of Eyes ----------
   * The second person reports what THEY still see. Counts are compared, never added together.
   * A category needs reconciling when the second person saw MORE than the first recorded. */
  function eyesCompare(insp) {
    const e = (insp && insp.eyes) || {}, seen = cleanCounts(e.counts || {}), mine = finalCounts(insp), res = e.resolved || {};
    return CFG.eyesLookFor.map(id => {
      const cat = CFG.categories.find(c => c.id === id), a = mine[id], b = seen[id];
      const needs = b > a, fewer = b < a;
      return { id, en: cat.en, weight: cat.weight, first: a, second: b, needs, fewer, agree: a === b, resolved: needs ? !!res[id] : true, resolution: res[id] || null };
    });
  }

  /* ---------- v0.7: wind direction ---------- */
  const CARD8 = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const CARD_EN = { N: 'north', NE: 'north-east', E: 'east', SE: 'south-east', S: 'south', SW: 'south-west', W: 'west', NW: 'north-west' };
  function normDeg(d) { if (d === null || d === undefined || d === '') return null; d = Number(d); if (!Number.isFinite(d)) return null; return ((d % 360) + 360) % 360; }
  /** Nearest of 8 compass points. 22.5 belongs to NE (rounded half up). */
  function cardinal(deg) { const d = normDeg(deg); return d === null ? null : CARD8[Math.round(d / 45) % 8]; }
  /** Meteorological wind direction is where the wind comes FROM. Rubbish moves TOWARD the opposite side. */
  function towardDeg(fromDeg) { const d = normDeg(fromDeg); return d === null ? null : (d + 180) % 360; }
  function windDir(fromDeg, source) {
    const f = normDeg(fromDeg); if (f === null) return null;
    const t = towardDeg(f), fc = cardinal(f), tc = cardinal(t);
    return { fromDeg: Math.round(f), towardDeg: Math.round(t), from: fc, toward: tc, fromEn: CARD_EN[fc], towardEn: CARD_EN[tc], source: source || 'forecast' };
  }
  /** Wind for the forecast hour that contains `nowMs` (Open-Meteo hourly times are local, UTC+4). */
  function currentWind(json, nowMs) {
    const H = json && json.hourly; if (!H || !Array.isArray(H.time) || !Array.isArray(H.wind_direction_10m)) return null;
    let best = -1;
    H.time.forEach((t, i) => { const ms = Date.parse(t + ':00+04:00'); if (ms <= nowMs && nowMs - ms < 3600e3) best = i; });
    if (best < 0) return null;
    const d = windDir(H.wind_direction_10m[best], 'forecast'); if (!d) return null;
    const sp = Number(H.wind_speed_10m && H.wind_speed_10m[best]), g = Number(H.wind_gusts_10m && H.wind_gusts_10m[best]);
    return Object.assign(d, { at: H.time[best], speed: Number.isFinite(sp) ? Math.round(sp) : null, gust: Number.isFinite(g) ? Math.round(g) : null });
  }
  /** Re-pick the current hour from a saved forecast (offline). Returns null if the saved hours do not cover now. */
  function savedCurrentWind(saved, nowMs) {
    if (!saved || !saved.hours) return null;
    return currentWind({ hourly: saved.hours }, nowMs);
  }

  /* ---------- v0.7: Forgotten Object Challenge scoring ----------
   * objects: [{id, cat, x, y, r}] in percent of the scene (x of width, y of height); aspect = height/width.
   * A tap hits the nearest unfound object within its radius (+ tolerance). Each object scores once. */
  function challengeHit(objects, found, px, py, aspect, tol) {
    const a = aspect || 0.75, t = tol == null ? 2.5 : tol; let best = null, bd = Infinity;
    // nearest object overall: if that one is already found, the tap does nothing (no stealing a neighbour's point)
    for (const o of objects) {
      const dx = px - o.x, dy = (py - o.y) * a, d = Math.sqrt(dx * dx + dy * dy);
      if (d <= o.r + t && d < bd) { bd = d; best = o; }
    }
    return best && !found.has(best.id) ? best : null;
  }
  function challengeScore(objects, foundIds) {
    const f = new Set(foundIds || []), hi = id => (WEIGHT[id] || 0) >= 8;
    const w = o => WEIGHT[o.cat] || 0, tw = objects.reduce((s, o) => s + w(o), 0);
    const got = objects.filter(o => f.has(o.id)), missed = objects.filter(o => !f.has(o.id));
    const fw = got.reduce((s, o) => s + w(o), 0);
    return { total: objects.length, found: got.length, missed: missed.length,
      pct: objects.length ? Math.round(got.length / objects.length * 100) : 0,
      weightPct: tw ? Math.round(fw / tw * 100) : 0,
      highMissed: missed.filter(o => hi(o.cat)).length, highTotal: objects.filter(o => hi(o.cat)).length,
      missedIds: missed.map(o => o.id) };
  }

  /* ---------- v0.7: AI blind spot summary (all values from user actions) ---------- */
  function aiSummary(ai) {
    if (!ai || !ai.ran) return null;
    const s = ai.suggestions || [];
    const human = cleanCounts(ai.humanAdded || {});
    const hiHuman = Object.keys(human).filter(k => (WEIGHT[k] || 0) >= 8).reduce((a, k) => a + human[k], 0);
    return { suggested: s.length, accepted: s.filter(x => x.state === 'accepted').length, rejected: s.filter(x => x.state === 'rejected').length,
      corrected: s.filter(x => x.state === 'corrected').length, humanAdded: totalItems(human), humanHigh: hiHuman,
      blindChecked: (ai.blindChecked || []).length };
  }

  const STATUS_TEXT = {
    complete: 'No visible waste recorded in the submitted inspection',
    waste_remains: 'Waste still recorded: cleanup not finished',
    incomplete: 'Incomplete inspection: evidence missing'
  };

  /** Round a coordinate for privacy (default 2 decimals, about 1 km). */
  function roundCoord(x, d) { const k = Math.pow(10, d == null ? CFG.location.decimals : d); return Math.round(x * k) / k; }

  /** Validate a manually typed location. Returns {ok, lat, lon, label, error}. */
  function parseManualLocation(text) {
    const t = String(text || '').trim().slice(0, 80);
    if (!t) return { ok: false, error: 'Type a place name or coordinates.' };
    const m = t.match(/^\s*(-?\d{1,2}(?:\.\d+)?)\s*[, ]\s*(-?\d{1,3}(?:\.\d+)?)\s*$/);
    if (m) {
      const lat = +m[1], lon = +m[2];
      if (lat < -90 || lat > 90 || lon < -180 || lon > 180) return { ok: false, error: 'Coordinates are out of range.' };
      return { ok: true, lat: roundCoord(lat), lon: roundCoord(lon), label: `${roundCoord(lat)}, ${roundCoord(lon)} (typed)` , source: 'manual' };
    }
    return { ok: true, lat: null, lon: null, label: t, source: 'manual' };
  }

  /* ---------- Wind ---------- */
  /** Summarise an Open-Meteo hourly response over the next 24 h from `nowMs`. */
  function summariseWind(json, nowMs) {
    const H = json && json.hourly;
    if (!H || !Array.isArray(H.time)) return null;
    let maxGust = null, maxSpeed = null, at = null;
    H.time.forEach((t, i) => {
      const ms = Date.parse(t + ':00+04:00');
      if (!(ms >= nowMs - 3600e3 && ms <= nowMs + 24 * 3600e3)) return;
      const g = Number(H.wind_gusts_10m && H.wind_gusts_10m[i]);
      const s = Number(H.wind_speed_10m && H.wind_speed_10m[i]);
      if (Number.isFinite(g) && (maxGust === null || g > maxGust)) { maxGust = g; at = t; }
      if (Number.isFinite(s) && (maxSpeed === null || s > maxSpeed)) maxSpeed = s;
    });
    if (maxGust === null) return null;
    // keep the hourly values so the current hour (and its direction) can be re-picked offline later
    const hours = { time: H.time.slice(), wind_direction_10m: (H.wind_direction_10m || []).slice(), wind_speed_10m: (H.wind_speed_10m || []).slice(), wind_gusts_10m: (H.wind_gusts_10m || []).slice() };
    return { maxGust: Math.round(maxGust), maxSpeed: maxSpeed === null ? null : Math.round(maxSpeed), at, current: currentWind(json, nowMs), hours };
  }

  /** Level for a gust value. There is no "safe" level. */
  function windLevel(gust) {
    if (gust >= CFG.wind.strongGustKmh) return 'strong';
    if (gust >= CFG.wind.moderateGustKmh) return 'moderate';
    return 'lighter';
  }

  /** Is a saved forecast stale? */
  function isStale(fetchedIso, nowMs) {
    const t = Date.parse(fetchedIso);
    if (!Number.isFinite(t)) return true;
    return (nowMs - t) > CFG.wind.staleAfterHours * 3600e3;
  }

  /* ---------- Photo quality (advisory) ---------- */
  /** gray: Uint8 array of luminance, w x h. Returns {mean, blurVar}. */
  function photoStats(gray, w, h) {
    let sum = 0; for (let i = 0; i < gray.length; i++) sum += gray[i];
    const mean = sum / gray.length;
    // Variance of a 4-neighbour Laplacian (a standard focus measure).
    let n = 0, m = 0, m2 = 0;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const L = 4 * gray[i] - gray[i - 1] - gray[i + 1] - gray[i - w] - gray[i + w];
      n++; const d = L - m; m += d / n; m2 += d * (L - m);
    }
    return { mean, blurVar: n > 1 ? m2 / (n - 1) : 0 };
  }
  /** 64-bit average hash from an 8x8 luminance array (as a string of 0/1). */
  function aHash(gray8x8) {
    let s = 0; for (const v of gray8x8) s += v; const avg = s / gray8x8.length;
    return Array.from(gray8x8, v => (v >= avg ? '1' : '0')).join('');
  }
  function hamming(a, b) { let d = 0; for (let i = 0; i < Math.min(a.length, b.length); i++) if (a[i] !== b[i]) d++; return d + Math.abs(a.length - b.length); }
  function photoWarnings(stats) {
    const w = [];
    if (!stats) return w;
    if (stats.mean < CFG.photo.darkMean) w.push('Photo looks very dark. Use daylight or a torch so waste is visible.');
    if (stats.mean > CFG.photo.brightMean) w.push('Photo looks over-exposed. Avoid pointing at the sun.');
    if (stats.blurVar < CFG.photo.blurVariance) w.push('Photo may be blurry. Hold still and retake if waste is hard to see.');
    return w;
  }
  function sceneWarning(hashA, hashB) {
    if (!hashA || !hashB) return null;
    return hamming(hashA, hashB) > CFG.photo.sceneHashMaxDistance
      ? 'The "after" photo looks quite different from the "before" photo. Try to take it from the same spot and angle.'
      : null;
  }

  /* ---------- CSV ---------- */
  function csvCell(v) {
    let s = v == null ? '' : String(v);
    if (/^[=+\-@]/.test(s)) s = "'" + s; // avoid formula injection in spreadsheets
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  function toCSV(rows) { return rows.map(r => r.map(csvCell).join(',')).join('\n'); }

  const api = { CFG, cleanCounts, validateCounts, totalItems, chi, gauge, reduction, pctText, remaining, evaluate, STATUS_TEXT,
                areaState, missingAreas, safetyHazards, evidenceSummary,
                roundCoord, parseManualLocation, summariseWind, windLevel, isStale,
                photoStats, aHash, hamming, photoWarnings, sceneWarning, csvCell, toCSV,
                cleanFinds, setFind, findsCount, addCounts, finalCounts, extraSummary, inspectionLevel, stageState, extraReasons, eyesCompare,
                cardinal, towardDeg, windDir, currentWind, savedCurrentWind, challengeHit, challengeScore, aiSummary, STAGES };
  if (typeof module !== 'undefined') module.exports = api; else root.DG = api;
})(typeof window !== 'undefined' ? window : globalThis);
