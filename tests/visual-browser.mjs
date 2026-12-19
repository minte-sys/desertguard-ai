// DesertGuard v0.8 visual and immersive layer: browser tests (real headless Chrome).
// Run from the repo root:  node tests/visual-browser.mjs
// Checks that the new visuals react to real actions and never change or invent data.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { launch, reporter, assert } from './cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FX = join(ROOT, 'tests', 'fixtures');
const PORT = 8768, URL = `http://127.0.0.1:${PORT}/index.html`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await launch({ port: 9337 });
const R = reporter('DesertGuard AI v0.8 · Visual and immersive layer browser tests');
const ev = s => b.evaluate(s);
const $ = (sel, prop = 'textContent') => ev(`return document.querySelector(${JSON.stringify(sel)})?.${prop}`);
const click = sel => ev(`document.querySelector(${JSON.stringify(sel)}).click(); await new Promise(r=>setTimeout(r,150));`);
const waitFor = async (expr, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await ev(`return !!(${expr})`)) return true; await b.sleep(150); } throw new Error('timeout: ' + expr); };
async function photo(which, file) { await b.setFile(`input[data-photo=${which}]`, join(FX, file)); await b.sleep(900); }
const safetyNone = `document.querySelector('input[name=fire][value=none]').click(); document.querySelector('input[name=canister][value=none]').click();`;
async function naArea(id) {
  await ev(`const c=document.querySelector('[data-areana="${id}"]'); if(!c.checked) c.click(); await new Promise(r=>setTimeout(r,100));
    const s=document.querySelector('[data-areareason="${id}"]'); s.selectedIndex=1; s.dispatchEvent(new Event('change',{bubbles:true}));`);
}
async function newMission(mode) {
  await click('#n-home'); await click('#btnStart');
  if (mode) await ev(`document.querySelector('input[name=dgmode][value=${mode}]').click()`);
  await photo('before', 'before.jpg');
}
/** A full Guardian mission that ends "complete": every find picked up, every stage done. */
async function fullComplete() {
  await newMission('full');
  await ev(`for (const id of ['bag','bag','rope','butt']) document.querySelector('[data-bump="before:'+id+':1"]').click();`);
  await click('#revBefore'); await click('#toS2');
  for (const id of ['tent', 'cooking', 'ground', 'perimeter']) await naArea(id);
  await click('[data-wfrom="NW"]'); await click('[data-find="fifth|bag|1|1"]'); await click('[data-fifth="done"]');
  for (const id of ['mat', 'chairs', 'cooler']) await click(`[data-lift="${id}|checked"]`);
  for (const id of ['tent', 'boxes']) await click(`[data-lift="${id}|unused"]`);
  await click('#toS3'); await photo('after', 'after.jpg'); await ev(safetyNone); await click('#revAfter');
  for (let i = 0; i < 12; i++) await ev(`document.querySelectorAll('[data-zero]').forEach(x=>x.click())`);
  await click('#toS4');
}

try {
  await b.goto(URL);
  await ev(`localStorage.setItem('dg.intro','seen'); sessionStorage.removeItem('dg.todPreview')`); await b.reload(); await b.sleep(600);

  /* ---------------- home scene and time of day ---------------- */
  await R.t('SCENE: home shows the layered desert with the light for the current UAE time', async () => {
    const r = await ev(`const s=document.querySelector('#heroArt svg'); return [!!s, s.classList.contains('tod-'+DGScene.todFor(Date.now())), s.querySelectorAll('.lay').length, document.getElementById('todNote').textContent, document.querySelector('[data-tod=auto]').getAttribute('aria-pressed')]`);
    assert(r[0] && r[1] && r[2] === 4 && /UAE time/.test(r[3]) && r[4] === 'true', JSON.stringify(r));
  });
  await R.t('SCENE: night preview draws stars, a moon and a resting Raml, and is clearly labelled', async () => {
    await click('[data-tod=night]');
    const r = await ev(`const s=document.querySelector('#heroArt svg'); return [s.classList.contains('tod-night'), s.querySelectorAll('.stars circle').length, !!s.querySelector('.ls-raml.st-rest'), document.getElementById('todNote').textContent, document.querySelector('[data-tod=night]').getAttribute('aria-pressed'), sessionStorage.getItem('dg.todPreview')]`);
    assert(r[0] && r[1] > 10 && r[2] && /Preview/.test(r[3]) && /no mission time/i.test(r[3]) && r[4] === 'true' && r[5] === 'night', JSON.stringify(r));
  });
  await R.t('SCENE: a light preview never changes mission timestamps', async () => {
    await click('[data-tod=sunset]');
    const t0 = Date.now(); await click('#btnStart');
    const r = await ev(`return [__dg.cur.started, DGScene.preview]`);
    const st = Date.parse(r[0]); assert(Math.abs(st - t0) < 5000 && r[1] === 'sunset', JSON.stringify(r) + ' t0=' + new Date(t0).toISOString());
    await click('[data-cancel]'); await click('#n-home'); await click('[data-tod=auto]');
    assert(await ev(`return DGScene.preview === null && sessionStorage.getItem('dg.todPreview') === null`), 'preview not cleared');
  });
  await R.t('MOTION: hiding the tab pauses scene animation; showing it resumes', async () => {
    const r = await ev(`Object.defineProperty(document,'hidden',{configurable:true,get:()=>true}); document.dispatchEvent(new Event('visibilitychange')); const a=document.body.classList.contains('dg-paused');
      Object.defineProperty(document,'hidden',{configurable:true,get:()=>false}); document.dispatchEvent(new Event('visibilitychange')); return [a, document.body.classList.contains('dg-paused')]`);
    assert(r[0] === true && r[1] === false, JSON.stringify(r));
  });

  /* ---------------- Raml as a companion ---------------- */
  await R.t('RAML: blinks, breathes and has walking legs (new drawing with animated parts)', async () => {
    const r = await ev(`const s=document.querySelector('#ramlArt svg'), d=document.createElement('div'); d.innerHTML=DGArt.ramlSvg('curious');
      return [s.classList.contains('raml2'), s.querySelectorAll('.r-leg').length, !!d.querySelector('.r-lid'), !!s.querySelector('.r-ear'), !!s.querySelector('.r-tail'), getComputedStyle(s.querySelector('.r-body')).animationName]`);
    assert(r[0] && r[1] === 4 && r[2] && r[3] && r[4] && r[5] !== 'none', JSON.stringify(r));
  });
  await R.t('RAML: shows concern when a high-hazard item (plastic bag) is recorded, curiosity at the downwind stop', async () => {
    await newMission('full');
    await click('[data-bump="before:bag:1"]');
    const a = await ev(`const s=document.querySelector('#ramlArt svg'); return [s.classList.contains('m-alert'), s.classList.contains('st-look-down')]`);
    assert(a[0] && a[1], 'bag add: ' + JSON.stringify(a));
    await click('[data-bump="before:butt:1"]');
    assert(await ev(`return document.querySelector('#ramlArt svg').classList.contains('m-think')`), 'low item should be thinking, not alarm');
  });
  await R.t('RAML: rests (kneels) after inactivity and wakes on the next tap', async () => {
    await ev(`__dg.ramlIdleNow()`);
    assert(await ev(`const s=document.querySelector('#ramlArt svg'); return s.classList.contains('st-rest') && s.classList.contains('m-rest')`), 'not resting');
    await ev(`document.body.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))`); await b.sleep(100);
    assert(await ev(`return !document.querySelector('#ramlArt svg').classList.contains('st-rest')`), 'did not wake');
  });

  /* ---------------- interactive map ---------------- */
  await R.t('MAP: next stop is highlighted; tapping a stop makes Raml walk there, then opens its task', async () => {
    await click('#revBefore'); await click('#toS2');
    const n = await ev(`return [document.querySelector('#missionMap .zone.next')?.dataset.zone, document.querySelectorAll('#missionMap .next-halo').length]`);
    assert(n[0] === 'tent' && n[1] === 1, JSON.stringify(n));
    await ev(`document.querySelector('[data-mk="cooking"]').click()`);
    const mid = await ev(`return [document.getElementById('s2').classList.contains('arriving'), __dg.activeArea]`);
    await waitFor(`!document.getElementById('s2').classList.contains('arriving')`, 3000);
    const end = await ev(`return [__dg.activeArea, document.activeElement && document.activeElement.tagName]`);
    assert(mid[1] === 'cooking' && end[0] === 'cooking' && end[1] === 'H3', JSON.stringify([mid, end]));
    await click('[data-areaback]');
  });
  await R.t('MAP: completed routes get footprints along the real trail; unfinished ones do not', async () => {
    await naArea('tent'); await b.sleep(1600);
    const r = await ev(`return [document.querySelectorAll('#missionMap [data-prints=tent] ellipse').length, document.querySelectorAll('#missionMap [data-prints=cooking] ellipse').length, document.querySelector('#missionMap .zone[data-zone=tent]').classList.contains('done'), document.querySelector('#missionMap .zone.next')?.dataset.zone]`);
    assert(r[0] > 5 && r[1] === 0 && r[2] && r[3] === 'cooking', JSON.stringify(r));
  });
  await R.t('MAP: all four inspection requirements still apply (photo or reason per stop)', async () => {
    await click('#toS3');
    const blk = await $('#s2Block'); assert(/photo|not applicable|stop/i.test(blk), blk);
    await click('[data-cancel]');
  });

  /* ---------------- finale, comparison, replay ---------------- */
  await R.t('FINALE: a complete Full Guardian mission plays "You came as a visitor. You left as a guardian."', async () => {
    await fullComplete();
    await waitFor(`window.DGReplay && DGReplay.open`, 4000);
    const r = await ev(`return [__dg.viewing.status, __dg.viewing.mode, DGLegacy.legacyData(__dg.viewing).eligible, document.getElementById('cine').dataset.kind, document.querySelector('.fn-words').textContent, document.getElementById('cineLabel').textContent, !!document.querySelector('.fn-walk .cine-raml.st-walk'), document.querySelectorAll('.fn-prints ellipse').length]`);
    assert(r[0] === 'complete' && r[1] === 'full' && r[2] === true && r[3] === 'finale', JSON.stringify(r.slice(0, 4)));
    assert(/You came as a visitor\./.test(r[4]) && /You left as a guardian\./.test(r[4]) && /Illustration/.test(r[5]) && r[6] && r[7] > 10, JSON.stringify(r.slice(4)));
  });
  await R.t('FINALE: Skip ends it at once; continuing reveals the Legacy Card and moves focus to it', async () => {
    await click('#cineSkip');
    assert(await ev(`return document.querySelector('.cine-land.finale').classList.contains('end') && document.getElementById('cineSkip').hidden`), 'skip did not end');
    await click('#cineClose'); await b.sleep(400);
    const r = await ev(`return [document.getElementById('cine').hidden, document.getElementById('legacyCard').hidden, document.activeElement.id]`);
    assert(r[0] === true && r[1] === false && r[2] === 'legacyTitle', JSON.stringify(r));
  });
  await R.t('COMPARE: slider shows your two photos untouched, with the real counts and CHI', async () => {
    const r = await ev(`const f=document.querySelector('#resultCard .cmp'), v=__dg.viewing;
      return [f.querySelector('.cmp-before').src === v.photos.before.dataUrl, f.querySelector('.cmp-after').src === v.photos.after.dataUrl,
        getComputedStyle(f.querySelector('.cmp-before')).filter, f.querySelector('.cmp-stats').textContent, v.itemsBefore, v.itemsAfter, v.chiBefore, v.chiAfter]`);
    assert(r[0] && r[1] && r[2] === 'none', 'photos changed: ' + JSON.stringify(r.slice(0, 3)));
    assert(r[3].includes(`${r[4]} → ${r[5]}`) && r[3].includes(`${r[6]} → ${r[7]}`) && /Found in later searches/.test(r[3]), r[3]);
  });
  await R.t('COMPARE: keyboard (arrows, Home, End) moves the divider and updates the slider value', async () => {
    const r = await ev(`const h=document.querySelector('.cmp-handle'); h.focus(); const k=key=>h.dispatchEvent(new KeyboardEvent('keydown',{key,bubbles:true}));
      k('ArrowLeft'); k('ArrowLeft'); const a=h.getAttribute('aria-valuenow'); k('End'); const e=h.getAttribute('aria-valuenow'); k('Home'); const s=h.getAttribute('aria-valuenow'); k('PageUp');
      return [a, e, s, h.getAttribute('aria-valuenow'), h.getAttribute('aria-valuetext'), document.querySelector('.cmp').style.getPropertyValue('--p')]`);
    assert(r[0] === '40' && r[1] === '100' && r[2] === '0' && r[3] === '20' && /20%/.test(r[4]) && r[5] === '20%', JSON.stringify(r));
  });
  await R.t('COMPARE: dragging with a pointer (mouse or touch) moves the divider to the finger', async () => {
    const r = await ev(`const v=document.querySelector('.cmp-view'); v.scrollIntoView({block:'center'}); await new Promise(r=>setTimeout(r,200)); const q=v.getBoundingClientRect();
      v.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:q.left+q.width*.7,clientY:q.top+q.height/2,pointerId:1}));
      document.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:q.left+q.width*.25,clientY:q.top+q.height/2,pointerId:1}));
      document.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}));
      document.dispatchEvent(new PointerEvent('pointermove',{bubbles:true,clientX:q.left+q.width*.9,clientY:q.top+q.height/2,pointerId:1}));
      return document.querySelector('.cmp-handle').getAttribute('aria-valuenow')`);
    assert(r === '25', 'value ' + r);
  });
  await R.t('REPLAY: built only from the saved record (stops, counts, special searches, CHI), labelled not evidence', async () => {
    const beats = await ev(`return DGReplay.beats(__dg.viewing).map(x=>x.cap)`), v = await ev(`return [__dg.viewing.itemsBefore, __dg.viewing.chiBefore, __dg.viewing.itemsAfter, __dg.viewing.chiAfter, DG.extraSummary(__dg.viewing).found, DG.extraSummary(__dg.viewing).finalChi]`);
    const all = beats.join(' | ');
    assert(/not a photo/.test(beats[0]) && beats.filter(x => /^Stop \d/.test(x)).length === 4 && beats.filter(x => /not applicable/.test(x)).length === 4, all);
    assert(all.includes(`recorded ${v[0]} items. Camel Hazard Index ${v[1]}`) && all.includes(`recorded ${v[2]} items. Camel Hazard Index ${v[3]}`), all);
    assert(/Downwind search done/.test(all) && all.includes(`special searches: ${v[4]} (1 picked up, 0 still there)`) && all.includes(`${v[1]} at the start, ${v[5]} at the end`), all);
  });
  await R.t('REPLAY: plays with Skip, then offers Replay; Close returns focus to the button', async () => {
    await ev(`document.getElementById('btnReplay').focus()`); await click('#btnReplay');
    const a = await ev(`return [DGReplay.open, document.getElementById('cine').dataset.kind, document.getElementById('cineLabel').textContent, !document.getElementById('cineSkip').hidden, document.getElementById('cineAgain').hidden, !!document.querySelector('#cineStage .map-art')]`);
    assert(a[0] && a[1] === 'replay' && /not evidence/i.test(a[2]) && a[3] && a[4] && a[5], JSON.stringify(a));
    await b.sleep(1900);
    assert(await ev(`return +document.getElementById('cineStage').dataset.beat >= 1`), 'did not advance');
    await click('#cineSkip');
    const s = await ev(`return [document.getElementById('cineSkip').hidden, !document.getElementById('cineAgain').hidden, document.querySelectorAll('#cineList li').length, !!document.querySelector('#cineStage .cine-land'), document.getElementById('cineCap').textContent]`);
    assert(s[0] && s[1] && s[2] >= 8 && s[3] && /Raml looks out over the dunes/.test(s[4]), JSON.stringify(s));
    await click('#cineAgain');
    assert(await ev(`return document.getElementById('cineStage').dataset.beat === '0' && !document.getElementById('cineSkip').hidden`), 'replay did not restart');
    await ev(`document.getElementById('cine').dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}))`);
    const c = await ev(`return [document.getElementById('cine').hidden, document.activeElement.id, document.body.classList.contains('cine-open')]`);
    assert(c[0] === true && c[1] === 'btnReplay' && c[2] === false, JSON.stringify(c));
  });
  await R.t('FINALE: never plays for a Quick Check; constructive guidance is shown instead', async () => {
    await newMission('quick'); await click('#revBefore'); await click('#toS2');
    await photo('after', 'after.jpg'); await ev(safetyNone); await click('#revAfter');
    for (let i = 0; i < 12; i++) await ev(`document.querySelectorAll('[data-zero]').forEach(x=>x.click())`);
    await click('#toS4'); await b.sleep(900);
    const r = await ev(`return [__dg.viewing.status, DGReplay.open, document.getElementById('legacyCard').hidden, document.getElementById('guideNext')?.textContent]`);
    assert(r[0] === 'complete' && r[1] === false && r[2] === true && /Quick Check does not give a Legacy Card/.test(r[3]), JSON.stringify(r));
  });
  await R.t('FINALE: never plays when waste remains; guidance says what to pick up', async () => {
    await newMission('full'); await click('[data-bump="before:bag:1"]'); await click('#revBefore'); await click('#toS2');
    for (const id of ['tent', 'cooking', 'ground', 'perimeter']) await naArea(id);
    await click('[data-wfrom="NW"]'); await click('[data-fifth="done"]');
    for (const id of ['mat', 'chairs', 'cooler', 'tent', 'boxes']) await click(`[data-lift="${id}|unused"]`);
    await click('#toS3'); await photo('after', 'after.jpg'); await ev(safetyNone); await click('#revAfter');
    await click('#toS4'); await b.sleep(900);
    const r = await ev(`return [__dg.viewing.status, DGReplay.open, document.getElementById('legacyCard').hidden, document.getElementById('guideNext')?.textContent]`);
    assert(r[0] === 'waste_remains' && r[1] === false && r[2] === true && /Pick up what is still recorded/.test(r[3]), JSON.stringify(r));
  });
  await R.t('ARABIC: replay and finale wording switch to Arabic, right to left', async () => {
    await click('#btnLang');
    const r = await ev(`const c=DGReplay.beats(__dg.viewing).map(x=>x.cap).join(' '); return [document.documentElement.dir, /[\\u0600-\\u06FF]/.test(c), DGI18n.T('fn_line2'), document.getElementById('btnReplay').textContent]`);
    assert(r[0] === 'rtl' && r[1] && r[2] === 'وغادرت حارسًا.', JSON.stringify(r));
    await click('#btnLang');
  });
  await R.t('REDUCED MOTION: replay shows the final frame and the full list at once', async () => {
    await b.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    await click('#btnReplay');
    const r = await ev(`return [document.getElementById('cineSkip').hidden, document.querySelectorAll('#cineList li').length, !!document.querySelector('#cineStage .cine-land')]`);
    await ev(`DGReplay.close()`);
    await b.send('Emulation.setEmulatedMedia', { features: [] });
    assert(r[0] && r[1] >= 3 && r[2], JSON.stringify(r));
  });

  await R.t('No uncaught JavaScript errors during the whole run', async () => { assert(b.errors.length === 0, b.errors.join(' | ')); });
} finally {
  const out = R.print();
  await b.close(); server.kill();
  process.exitCode = out.failed ? 1 : 0;
}
