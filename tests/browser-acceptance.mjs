// DesertGuard AI browser acceptance tests (real headless Chrome, real service worker).
// Run from the repo root:  node tests/browser-acceptance.mjs
// Needs: Node 22+, Python 3 (static server), Google Chrome/Chromium (set CHROME=path if needed).
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { launch, reporter, assert } from './cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FX = join(ROOT, 'tests', 'fixtures');
const PORT = 8765, URL = `http://127.0.0.1:${PORT}/index.html`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await launch();
const R = reporter('DesertGuard AI · browser acceptance tests');
const $ = (sel, prop = 'textContent') => b.evaluate(`return document.querySelector(${JSON.stringify(sel)})?.${prop}`);
const click = sel => b.evaluate(`document.querySelector(${JSON.stringify(sel)}).click(); await new Promise(r=>setTimeout(r,150));`);
const visible = id => b.evaluate(`return !document.getElementById('${id}').hidden`);
const waitFor = async (expr, ms = 8000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await b.evaluate(`return !!(${expr})`)) return true; await b.sleep(150); } throw new Error('timeout: ' + expr); };
async function photo(which, file) { await b.setFile(`input[data-photo=${which}]`, join(FX, file)); await b.sleep(900); }
// Areas: photos for tent, cooking and perimeter; "not applicable" with a listed reason for the surrounding ground.
async function areaPhoto(id) { await b.setFile(`input[data-area=${id}]`, join(FX, 'after.jpg')); await b.sleep(700); }
async function naArea(id, reasonIndex = 0) {
  await b.evaluate(`const c=document.querySelector('[data-areana="${id}"]'); if(!c.checked) c.click(); await new Promise(r=>setTimeout(r,100));
    const s=document.querySelector('[data-areareason="${id}"]'); s.selectedIndex=${reasonIndex + 1}; s.dispatchEvent(new Event('change',{bubbles:true}));`);
  await b.sleep(100);
}
async function tickAll() { for (const id of ['tent', 'cooking', 'perimeter']) await areaPhoto(id); await naArea('ground'); }
const safetyNone = `document.querySelector('input[name=fire][value=none]').click(); document.querySelector('input[name=canister][value=none]').click();`;
// v0.7: these tests cover the four-stop mission rules (the rules every saved pre-v0.7 mission keeps, and the base of the
// Full Guardian Mission). The Full Guardian and Quick Check paths are tested in tests/guardian-browser.mjs.
async function startFresh() { await click('#n-home'); await click('#btnStart'); await b.evaluate(`delete window.__dg.cur.mode; DGStages.renderAll();`); }

try {
  await b.goto(URL);
  await R.t('App loads with no console errors', async () => { assert(await $('h1') === 'DesertGuard AI', 'title'); assert(b.errors.length === 0, b.errors.join(' | ')); });
  await R.t('BRIEFING: first visit shows a 3-step mission briefing that can be finished and is not shown again', async () => {
    assert(await b.evaluate(`return document.getElementById('intro').open`), 'briefing not open on first visit');
    const titles = [];
    for (let i = 0; i < 3; i++) { titles.push(await $('#introTitle')); await click('#introNext'); }
    assert(!(await b.evaluate(`return document.getElementById('intro').open`)), 'still open after 3 steps');
    await b.reload(); await b.sleep(500);
    assert(!(await b.evaluate(`return document.getElementById('intro').open`)), 'shown again after reload');
    return titles.join(' / ');
  });
  await R.t('Forecast unavailable is stated clearly (network to Open-Meteo blocked in test env)', async () => {
    await b.sleep(1500); const t = await $('#windBody');
    assert(/unavailable|Saved|Live/.test(t), t); return t.slice(0, 80);
  });

  await startFresh();
  await R.t('Missing before photo prevents progression', async () => {
    await click('#toS2'); assert(await visible('s1') && !(await visible('s2')), 'moved on'); assert(/before/.test(await $('#s1Block')), 'no reason shown');
  });
  await R.t('A file that is not a valid image is rejected with a message', async () => {
    await photo('before', 'broken.jpg'); const m = await $('#pBeforeMsg'); assert(/could not|not an image/i.test(m), m);
    assert(await b.evaluate('return window.__dg.cur.photos.before === null'), 'photo stored');
  });
  await R.t('Valid before photo loads; categories must be confirmed as reviewed', async () => {
    await photo('before', 'before.jpg'); assert(/Photo saved/.test(await $('#pBeforeMsg')), 'not saved');
    await click('#toS2'); assert(!(await visible('s2')), 'moved on without review'); assert(/reviewed/.test(await $('#s1Block')), 'no review reason');
  });
  await R.t('AI model unavailable is handled gracefully and counts stay manual', async () => {
    await click('#btnAi'); await waitFor(`/could not|needs signal/.test(document.getElementById('aiOut').textContent)`, 70000);
    assert(await b.evaluate('return window.__dg.cur.countingMethod') === 'manual', 'method changed');
    return 'CDN blocked in this test environment, so real AI detection was NOT tested here';
  });
  await R.t('GPS failure does not invent coordinates', async () => {
    await b.send('Browser.resetPermissions'); // headless: geolocation not granted -> error
    await click('#locConsent'); await click('#btnGps'); await b.sleep(1500);
    const s = await $('#locStatus'); const loc = await b.evaluate('return window.__dg.cur.location');
    assert(loc === null, 'location set to ' + JSON.stringify(loc)); assert(/not set|refused|unavailable|timed out|no GPS/i.test(s), s); return s;
  });
  await R.t('Manual location is accepted and rounded', async () => {
    await b.evaluate(`document.getElementById('locManual').value='23.04567, 53.81234'`); await click('#btnLocManual');
    const loc = await b.evaluate('return window.__dg.cur.location'); assert(loc.lat === 23.05 && loc.lon === 53.81, JSON.stringify(loc));
  });
  await R.t('Large counts keep raw CHI (60 bags = 600, gauge capped only visually)', async () => {
    await b.evaluate(`for(let i=0;i<60;i++) document.querySelector('[data-bump="before:bag:1"]').click();`);
    const t = await $('#chiBefore .big'); assert(t === '600', t);
    await b.evaluate(`for(let i=0;i<58;i++) document.querySelector('[data-bump="before:bag:-1"]').click(); document.querySelector('[data-bump="before:glass:1"]').click();`);
    const t2 = await $('#chiBefore .big'); assert(t2 === '28', t2);
  });
  await R.t('Each area needs a photo, or "not applicable" with a reason, before the after step', async () => {
    await click('#revBefore'); await click('#toS2'); assert(await visible('s2'), 'not on step 2');
    await click('#toS3'); assert(!(await visible('s3')), 'skipped areas');
    for (const id of ['tent', 'cooking', 'perimeter']) await areaPhoto(id);
    await click('#toS3'); assert(!(await visible('s3')), 'moved on with one area missing');
    await b.evaluate(`document.querySelector('[data-areana="ground"]').click()`); await b.sleep(150);
    await click('#toS3'); assert(!(await visible('s3')), 'moved on with "not applicable" but no reason');
    assert(/Surrounding ground/.test(await $('#s2Block')), await $('#s2Block'));
    await naArea('ground'); await click('#toS3'); assert(await visible('s3'), 'not on step 3');
    const ev = await b.evaluate('return [window.__dg.cur.areaPhotos.tent.ok, window.__dg.cur.areas.ground.reason]');
    assert(ev[0] === true && ev[1].length > 0, JSON.stringify(ev));
  });
  await R.t('"After" counts start from "before" counts (conservative default)', async () => {
    const a = await b.evaluate('return window.__dg.cur.after'); assert(a.bag === 2 && a.glass === 1, JSON.stringify(a));
  });
  await R.t('Back, then forward again keeps the evidence already entered', async () => {
    await click('#backS2'); assert(await visible('s2'), 'back did not go to step 2');
    await click('#backS1'); assert(await visible('s1'), 'back did not go to step 1');
    assert(await b.evaluate('return !!window.__dg.cur.photos.before'), 'before photo lost');
    await click('#toS2'); await click('#toS3'); assert(await visible('s3'), 'could not return to step 3');
  });
  await R.t('Missing after photo prevents successful completion', async () => {
    await click('#toS4'); assert(!(await visible('s4')), 'completed without photo'); assert(/after/.test(await $('#s3Block')), 'no reason');
  });
  await R.t('Incomplete inspection can be saved only as "Incomplete" summary', async () => {
    await click('#forceInc'); await waitFor('window.__dg.recordReady');
    const v = await b.evaluate('return window.__dg.viewing'); assert(v.status === 'incomplete', v.status);
    assert(/not a cleanup record/.test(await $('#recordTitle')), 'title');
  });

  // Run 2: waste remains
  await startFresh(); await photo('before', 'before.jpg');
  await b.evaluate(`document.querySelector('[data-bump="before:bag:1"]').click(); document.querySelector('[data-bump="before:rope:1"]').click();`);
  await click('#revBefore'); await click('#toS2'); await tickAll(); await click('#toS3');
  await photo('after', 'after.jpg');
  await R.t('Remaining plastic bag prevents successful checkout, with advice', async () => {
    await b.evaluate(`document.querySelector('[data-zero="rope"]').click(); ${safetyNone} document.getElementById('revAfter').click();`);
    await click('#toS4'); await waitFor('window.__dg.recordReady');
    const v = await b.evaluate('return window.__dg.viewing'); assert(v.status === 'waste_remains', v.status);
    assert(/Pick up every bag/.test(await $('#resultCard')), 'no advice');
  });
  // Run 3: rope / glass remain
  await startFresh(); await photo('before', 'before.jpg');
  await b.evaluate(`document.querySelector('[data-bump="before:glass:1"]').click(); document.querySelector('[data-bump="before:rope:1"]').click();`);
  await click('#revBefore'); await click('#toS2'); await tickAll(); await click('#toS3'); await photo('after', 'after.jpg');
  await R.t('Remaining glass or rope prevents successful checkout', async () => {
    await b.evaluate(`document.querySelector('input[name=fire][value=out]').click(); document.querySelector('input[name=canister][value=safe]').click(); document.getElementById('revAfter').click();`);
    await click('#toS4'); await waitFor('window.__dg.recordReady');
    const v = await b.evaluate('return window.__dg.viewing'); assert(v.status === 'waste_remains', v.status);
    assert(v.remaining.map(x => x.id).join() === 'rope,glass', v.remaining.map(x => x.id).join());
  });
  // Run 3b: reviewer's CHI acceptance example through the real interface
  await startFresh(); await photo('before', 'before.jpg');
  await b.evaluate(`const add=(id,n)=>{for(let i=0;i<n;i++) document.querySelector('[data-bump="before:'+id+':1"]').click();}; add('bag',6); add('rope',3); add('bottle',4); add('wrap',5); add('butt',10);`);
  await R.t('ACCEPTANCE: reviewer example in the UI: CHI 165 -> 19, items 28 -> 4, 88.48%, not successful', async () => {
    assert(await $('#chiBefore .big') === '165', await $('#chiBefore .big'));
    await click('#revBefore'); await click('#toS2'); await tickAll(); await click('#toS3'); await photo('after', 'after.jpg');
    await b.evaluate(`const sub=(id,n)=>{for(let i=0;i<n;i++) document.querySelector('[data-bump="after:'+id+':-1"]').click();}; sub('bag',5); sub('rope',3); sub('bottle',3); sub('wrap',5); sub('butt',8); ${safetyNone} document.getElementById('revAfter').click();`);
    assert(await $('#chiAfter .big') === '19', await $('#chiAfter .big'));
    await click('#toS4'); await waitFor('window.__dg.recordReady');
    const v = await b.evaluate('return window.__dg.viewing');
    assert(v.status === 'waste_remains' && v.chiBefore === 165 && v.chiAfter === 19 && v.itemsBefore === 28 && v.itemsAfter === 4, JSON.stringify([v.status, v.chiBefore, v.chiAfter, v.itemsBefore, v.itemsAfter]));
    assert(v.chiReduction.abs === 146 && v.chiReduction.pct === 88.48 && v.itemReduction.abs === 24, JSON.stringify(v.chiReduction));
    assert(/88\.48%/.test(await $('#resultCard')), 'percentage not shown');
  });
  // Run 3c / 3d: immediate safety hazards
  for (const [name, q, val, re] of [['Hot coals', 'fire', 'burning', /Fire, hot coals/], ['Damaged gas canister', 'canister', 'damaged', /Damaged or leaking gas canister/]]) {
    await startFresh(); await photo('before', 'before.jpg'); await click('#revBefore'); await click('#toS2'); await tickAll(); await click('#toS3'); await photo('after', 'after.jpg');
    await R.t(`${name} block a successful checkout even with zero waste, shown as a safety hazard`, async () => {
      await b.evaluate(`${safetyNone} document.querySelector('input[name=${q}][value=${val}]').click(); document.getElementById('revAfter').click();`);
      await click('#toS4'); await waitFor('window.__dg.recordReady');
      const v = await b.evaluate('return window.__dg.viewing');
      assert(v.status === 'waste_remains' && v.chiAfter === 0 && v.safety.length === 1, JSON.stringify([v.status, v.chiAfter, v.safety]));
      assert(/Immediate safety hazards/.test(await $('#resultCard')) && re.test(await $('#resultCard')), 'no safety section');
    });
  }
  // Run 4: complete
  await startFresh(); await photo('before', 'before.jpg');
  await b.evaluate(`for (const id of ['bag','bag','wrap','butt','butt','butt']) document.querySelector('[data-bump="before:'+id+':1"]').click();`);
  await click('#revBefore'); await click('#toS2'); await tickAll(); await click('#toS3'); await photo('after', 'after.jpg');
  await R.t('Complete checkout: all evidence + zero remaining => "No visible waste recorded"', async () => {
    await b.evaluate(`for (const id of ['bag','wrap','butt']) document.querySelector('[data-zero="'+id+'"]').click(); ${safetyNone} document.getElementById('revAfter').click();`);
    const dlBefore = await b.evaluate('return document.getElementById("btnDownload").disabled');
    await click('#toS4');
    const disabledWhilePreparing = await b.evaluate('return document.getElementById("btnDownload").disabled');
    await waitFor('window.__dg.recordReady');
    const v = await b.evaluate('return window.__dg.viewing');
    assert(v.status === 'complete', v.status); assert(v.chiBefore === 33 && v.chiAfter === 0, `${v.chiBefore}->${v.chiAfter}`);
    assert(v.chiReduction.pct === 100, 'pct'); assert(dlBefore === true, 'download enabled early');
    assert(await $('#recordTitle') === 'Campsite Cleanup Record', 'title');
    return `CHI ${v.chiBefore} -> ${v.chiAfter}; download disabled while preparing: ${disabledWhilePreparing}`;
  });
  await R.t('Evidence types are shown separately; no claim of independent verification', async () => {
    const t = await $('#resultCard');
    assert(/Reported by the user/.test(t) && /areas photographed 3 of 4 \(1 not applicable\)/.test(t) && /AI assistance/.test(t) && /Independent verification/.test(t) && /cannot verify/.test(t), t.slice(0, 300));
  });
  await R.t('Saving or sharing needs the privacy check (faces, number plates)', async () => {
    assert(await b.evaluate('return document.getElementById("btnDownload").disabled') === true, 'download enabled without privacy check');
    await click('#privOk'); assert(await b.evaluate('return document.getElementById("btnDownload").disabled') === false, 'still disabled after privacy check');
  });
  await R.t('Record image contains both photos and is enabled only when ready', async () => {
    const info = await b.evaluate(`const c=document.getElementById('record'); const g=c.getContext('2d');
      const px=(x,y)=>Array.from(g.getImageData(x,y,1,1).data);
      return {ready: window.__dg.recordReady, dl: document.getElementById('btnDownload').disabled, beforePx: px(265,355), afterPx: px(735,355), size: c.toDataURL().length,
              photos: !!(window.__dg.viewing.photos.before && window.__dg.viewing.photos.after), counting: window.__dg.viewing.countingMethod}`);
    const isPlaceholder = p => p[0] === 239 && p[1] === 224 && p[2] === 194;
    assert(info.ready && !info.dl, 'not ready'); assert(info.photos, 'photos missing'); assert(info.counting === 'manual', 'counting');
    assert(!isPlaceholder(info.beforePx) && !isPlaceholder(info.afterPx), 'photo areas are blank placeholders');
    return `canvas data URL ${Math.round(info.size / 1024)} KB`;
  });
  await R.t('Inspection is saved locally and listed in History with honest state', async () => {
    await click('#n-history'); await b.sleep(400); const t = await $('#histList');
    assert(/Saved on this phone/.test(t) && !/synced/i.test(t), t.slice(0, 120));
  });
  await R.t('A saved inspection (with its photos) can be deleted', async () => {
    const n = () => b.evaluate(`return (await DGStore.all('inspections')).length`);
    const before = await n(); await click('[data-delinsp]'); await click('[data-delinsp]'); await b.sleep(300);
    assert(await n() === before - 1, `${before} -> ${await n()}`);
  });
  await R.t('Unfinished checkout can be resumed after reload; cancel discards it', async () => {
    await startFresh(); await photo('before', 'before.jpg'); await b.sleep(500);
    await b.reload(); await b.sleep(600);
    assert(await visible('btnResume'), 'no resume button'); await click('#btnResume');
    assert(await b.evaluate('return !!(window.__dg.cur && window.__dg.cur.photos.before && window.__dg.cur.photos.before.ok)'), 'draft photo lost');
    await click('#s1 [data-cancel]'); await b.sleep(300); await click('#n-home'); await b.sleep(300);
    assert(!(await visible('btnResume')), 'cancelled draft still offered');
  });
  await R.t('Storage failure is reported, not silent', async () => {
    await b.evaluate(`window.__origPut = DGStore.put; DGStore.put = async () => ({ ok: false, error: 'Storage is full (test).' });`);
    await startFresh(); await b.sleep(600);
    const banner = await $('#storageBanner'); await b.evaluate(`DGStore.put = window.__origPut;`); await click('#s1 [data-cancel]');
    assert(/Could not save/.test(banner) && /Storage is full/.test(banner), banner);
  });

  // Offline
  await R.t('Service worker installed and controlling the page', async () => {
    await b.reload(); await waitFor('navigator.serviceWorker && navigator.serviceWorker.controller', 8000);
  });
  await R.t('Offline: page reload still loads the app', async () => {
    await b.offline(true); await b.reload();
    assert(await $('h1') === 'DesertGuard AI', 'app shell not served offline'); assert(/offline/.test(await $('#net')), 'no offline indicator');
  });
  await R.t('Offline: a full checkout can be completed and saved', async () => {
    await startFresh(); await photo('before', 'before.jpg');
    await b.evaluate(`document.querySelector('[data-bump="before:can:1"]').click();`);
    await click('#revBefore'); await click('#toS2'); await tickAll(); await click('#toS3'); await photo('after', 'after.jpg');
    await b.evaluate(`document.querySelector('[data-zero="can"]').click(); ${safetyNone} document.getElementById('revAfter').click();`);
    await click('#toS4'); await waitFor('window.__dg.recordReady');
    const id = await b.evaluate('return window.__dg.viewing.id');
    await b.reload(); await click('#n-history'); await b.sleep(500);
    assert((await $('#histList')).includes('CHI 6 → 0'), 'record missing after offline reload');
    return id;
  });
  await R.t('Saved (stale) forecast is labelled out of date and gives no level-specific advice', async () => {
    await b.evaluate(`await DGStore.put('kv',{id:'wind',value:{maxGust:45,maxSpeed:30,at:'2026-12-10T15:00',fetchedAt:'2026-12-01T08:00:00Z',place:'test'}});`);
    await b.reload(); await b.sleep(600); const t = await $('#windBody');
    assert(/Saved, may be out of date/.test(t) && /do not rely on it/.test(t) && !/Strong gusts/.test(t), t.slice(0, 160));
  });
  await b.offline(false);
  await R.t('Unattended-waste report needs a location and is never "sent"', async () => {
    await click('#n-reports'); await click('#rSave'); assert(/location/i.test(await $('#rBlock')), 'no location guard');
    await b.evaluate(`document.getElementById('rLocManual').value='Tal Moreeb east'`); await click('#rLocSet'); await click('#rSave'); await b.sleep(400);
    const t = await $('#repList'); assert(/Tal Moreeb east/.test(t) && /saved on this phone/.test(t), t);
    assert(/not a cleanup request/.test(await $('#v-reports')) && /authorised collection point/.test(await $('#v-reports')), 'wording');
  });
  await R.t('Demo examples are marked DEMO and excluded from home totals', async () => {
    await click('#n-history'); await click('#demoAdd'); await b.sleep(400);
    assert(/DEMO/.test(await $('#histList')), 'no demo tag');
    await click('#n-home'); await b.sleep(400); const s = await $('#stats');
    const real = await b.evaluate(`return (await DGStore.all('inspections')).filter(r=>!r.demo).length`);
    assert(s.startsWith(String(real)), `stats "${s.slice(0, 30)}" vs real ${real}`);
  });
  await R.t('CSV export leaves out DEMO records unless explicitly included', async () => {
    await click('#n-history'); await b.sleep(300);
    const csv = async inc => b.evaluate(`window.__blob=null; const o=URL.createObjectURL; URL.createObjectURL=x=>{window.__blob=x; return 'data:,';};
      document.getElementById('hIncDemo').checked=${inc}; document.getElementById('hExport').click(); await new Promise(r=>setTimeout(r,500)); URL.createObjectURL=o;
      return window.__blob ? await window.__blob.text() : '';`);
    const a = await csv(false), c = await csv(true);
    assert(a && !/DEMO/.test(a), 'demo in default export'); assert(/DEMO \(fictional\)/.test(c), 'demo missing when included');
  });
  await R.t('AI text matches the model: classes listed, plastic/glass and litter limits stated', async () => {
    const t = await $('.ai-note');
    assert(/bottles, cups, wine glasses and some foods/.test(t) && /cannot tell plastic from glass/.test(t) && /confirm every suggestion/.test(t) && /needs signal once/.test(t), t);
  });
  // ---------------- v0.4 redesign: mission map, Raml, Legacy Card ----------------
  const mkClass = id => b.evaluate(`return document.querySelector('[data-mk="${id}"]').className`);
  await click('#n-home'); await b.evaluate(`localStorage.removeItem('dg.raml')`);
  await startFresh(); await photo('before', 'before.jpg'); await click('#revBefore'); await click('#toS2');
  await R.t('MISSION: markers start "not done"; the first stop is marked as the next stop', async () => {
    const c = await Promise.all(['tent', 'cooking', 'ground', 'perimeter'].map(mkClass));
    assert(/current/.test(c[0]) && c.every(x => !/done/.test(x)), c.join(' | '));
    assert(/0 of 4/.test(await $('#areaCount')), await $('#areaCount'));
  });
  await R.t('MISSION: a marker opens the real task for that area (photo input, "not applicable" with reason)', async () => {
    await click('[data-mk="cooking"]');
    const open = await b.evaluate(`const p=document.querySelector('[data-area-card="cooking"]'); return [!p.hidden, !!p.querySelector('input[type=file][data-area="cooking"]'), !!p.querySelector('[data-areana="cooking"]'), document.getElementById('mapCard').hidden, p.textContent]`);
    assert(open[0] && open[1] && open[2] && open[3], JSON.stringify(open.slice(0, 4)));
    assert(/Fire Guardian/.test(open[4]) && /Cooking and barbecue area/.test(open[4]), 'wrong panel');
  });
  await R.t('MISSION: "Stop complete" without evidence does NOT complete the stop', async () => {
    await click('[data-areadone="cooking"]');
    assert(await b.evaluate('return window.__dg.activeArea') === 'cooking', 'panel closed without evidence');
    assert(/Add a photo of this area/.test(await $('#ad-cooking')), await $('#ad-cooking'));
    await click('[data-areaback]'); assert(!/done/.test(await mkClass('cooking')), 'marker marked done');
  });
  await R.t('MISSION: "not applicable" without a reason does not complete the stop', async () => {
    await click('[data-mk="cooking"]'); await b.evaluate(`document.querySelector('[data-areana="cooking"]').click()`); await b.sleep(150);
    await click('[data-areadone="cooking"]'); assert(await b.evaluate('return window.__dg.activeArea') === 'cooking', 'closed with n/a but no reason');
    await b.evaluate(`document.querySelector('[data-areana="cooking"]').click()`); await b.sleep(150); await click('[data-areaback]');
  });
  await R.t('MISSION: tapping every marker cannot unlock the final sweep', async () => {
    for (const id of ['tent', 'cooking', 'ground', 'perimeter']) { await click(`[data-mk="${id}"]`); await click(`[data-areadone="${id}"]`); await click('[data-areaback]'); }
    await click('#toS3'); assert(!(await visible('s3')), 'reached final sweep with no area evidence');
    assert(/Tent and seating area/.test(await $('#s2Block')), await $('#s2Block'));
  });
  await R.t('MISSION: a photo completes the stop, the marker turns "done" and progress updates', async () => {
    await click('[data-mk="tent"]'); await areaPhoto('tent'); await click('[data-areadone="tent"]');
    assert(await b.evaluate('return window.__dg.activeArea') === null, 'panel still open');
    const c = await mkClass('tent'), lbl = await b.evaluate(`return document.querySelector('[data-mk="tent"]').getAttribute('aria-label')`);
    assert(/done/.test(c) && /Done, photo added/.test(lbl), c + ' / ' + lbl);
    assert(/current/.test(await mkClass('cooking')), 'next stop not highlighted');
    assert(/1 of 4/.test(await $('#areaCount')), await $('#areaCount'));
  });
  await R.t('RAML: guidance names the next missing stop from the real state', async () => {
    const t = await $('#ramlText'); assert(/3 of 4 areas left/.test(t) && /Fire Guardian/.test(t), t);
  });
  await R.t('RAML: reacts to a recorded plastic bag', async () => {
    await click('#backS1'); await b.evaluate(`document.querySelector('[data-bump="before:bag:1"]').click()`); await b.sleep(100);
    const t = await $('#ramlText'); assert(/Plastic bags can harm desert wildlife/.test(t), t);
  });
  await R.t('RAML: hot coals show a safety warning, even when Raml is minimised', async () => {
    await click('#ramlMin'); assert(await b.evaluate(`return document.getElementById('raml').classList.contains('min')`), 'not minimised');
    await click('#toS2'); for (const id of ['cooking', 'ground']) await areaPhoto(id); await naArea('perimeter'); await click('#toS3');
    await b.evaluate(`document.querySelector('input[name=fire][value=burning]').click()`); await b.sleep(150);
    const st = await b.evaluate(`const r=document.getElementById('raml'); return [r.dataset.mood, r.classList.contains('min'), r.hidden, document.getElementById('ramlText').textContent]`);
    assert(st[0] === 'alert' && !st[1] && !st[2] && /Never bury hot coals/.test(st[3]), JSON.stringify(st));
  });
  await R.t('RAML: minimised state is remembered after reload; can be turned off in Journey', async () => {
    await b.evaluate(`document.querySelector('input[name=fire][value=out]').click()`); await b.sleep(400);
    await b.reload(); await b.sleep(600);
    assert(await b.evaluate(`return document.getElementById('raml').classList.contains('min')`), 'minimised state lost');
    await click('#n-history'); await click('#ramlOn'); assert(await b.evaluate(`return document.getElementById('raml').hidden`), 'still shown when off');
    await click('#n-home'); assert(await b.evaluate(`return document.getElementById('raml').hidden`), 'shown on home when off');
    await click('#n-history'); await click('#ramlOn'); assert(!(await b.evaluate(`return document.getElementById('raml').hidden`)), 'not back on');
    await b.evaluate(`localStorage.removeItem('dg.raml')`);
  });
  await R.t('LEGACY: waste still recorded => no Legacy Card, only the summary', async () => {
    await click('#n-home'); await click('#btnResume'); await click('#toS2'); await click('#toS3');
    await photo('after', 'after.jpg'); await b.evaluate(`${safetyNone} document.getElementById('revAfter').click();`);
    await click('#toS4'); await waitFor('window.__dg.recordReady');
    const v = await b.evaluate('return window.__dg.viewing');
    assert(v.status === 'waste_remains', v.status); assert(await b.evaluate(`return document.getElementById('legacyCard').hidden`), 'legacy card shown');
  });
  await R.t('LEGACY: complete inspection => Legacy Card with facts identical to the record; scene matches counts', async () => {
    await startFresh(); await photo('before', 'before.jpg');
    await b.evaluate(`for (const id of ['bag','bag','rope','butt']) document.querySelector('[data-bump="before:'+id+':1"]').click();`);
    await click('#revBefore'); await click('#toS2'); await tickAll(); await click('#toS3'); await photo('after', 'after.jpg');
    await b.evaluate(`document.querySelector('[data-zero="bag"]').click();`); await b.sleep(200);
    const gone = await b.evaluate(`return [document.querySelectorAll('#scene .lit').length, document.querySelectorAll('#scene .lit.gone').length]`);
    assert(gone[0] === 4 && gone[1] === 2, 'scene ' + JSON.stringify(gone));
    await b.evaluate(`document.querySelector('[data-zero="rope"]').click(); document.querySelector('[data-zero="butt"]').click(); ${safetyNone} document.getElementById('revAfter').click();`);
    await click('#toS4'); await waitFor('window.__dg.recordReady && window.__dg.legacyReady');
    const v = await b.evaluate('return window.__dg.viewing'), facts = await $('#legacyFacts');
    assert(v.status === 'complete', v.status);
    assert(!(await b.evaluate(`return document.getElementById('legacyCard').hidden`)), 'legacy hidden');
    assert(facts.includes(v.id) && facts.includes(`${v.itemsBefore} → 0`) && facts.includes(`${v.chiBefore} → 0`) && /4 of 4 inspected \(3 photographed, 1 not applicable\)/.test(facts), facts);
    assert(v.chiBefore === 32, 'chi ' + v.chiBefore); // 2 bags x10 + 1 rope x10 + 1 butt x2
    const px = await b.evaluate(`const g=document.getElementById('legacy').getContext('2d'); return [Array.from(g.getImageData(290,740,1,1).data), Array.from(g.getImageData(780,740,1,1).data)]`);
    assert(px.every(p => !(p[0] === 0x33 && p[1] === 0x50 && p[2] === 0x3F)), 'photo areas empty on the card');
    return `Legacy Card for ${v.id}: ${v.itemsBefore} → 0 items, CHI ${v.chiBefore} → 0`;
  });
  await R.t('LEGACY: saving needs the privacy check and produces a PNG download', async () => {
    assert(await b.evaluate(`return document.getElementById('btnLegacyDl').disabled`), 'enabled before privacy check');
    await click('#privOk'); assert(!(await b.evaluate(`return document.getElementById('btnLegacyDl').disabled`)), 'still disabled');
    const r = await b.evaluate(`let got=null; const o=URL.createObjectURL; URL.createObjectURL=x=>{got=x; return 'data:,';};
      const oc=HTMLAnchorElement.prototype.click; let name=''; HTMLAnchorElement.prototype.click=function(){ name=this.download; };
      document.getElementById('btnLegacyDl').click(); await new Promise(r=>setTimeout(r,800)); URL.createObjectURL=o; HTMLAnchorElement.prototype.click=oc;
      return [got && got.type, got && got.size, name, !!window.__dg.viewing.exportedAt]`);
    assert(r[0] === 'image/png' && r[1] > 10000 && /^desertguard-legacy-DG-/.test(r[2]) && r[3], JSON.stringify(r));
    return `${Math.round(r[1] / 1024)} KB PNG`;
  });
  await R.t('LEGACY: an already-clean camp (nothing recorded before) also earns the card', async () => {
    await startFresh(); await photo('before', 'before.jpg'); await click('#revBefore'); await click('#toS2'); await tickAll(); await click('#toS3'); await photo('after', 'after.jpg');
    await b.evaluate(`${safetyNone} document.getElementById('revAfter').click();`); await click('#toS4'); await waitFor('window.__dg.legacyReady');
    assert(/found it clean, left it clean/.test(await $('#legacyTitle')), await $('#legacyTitle'));
    assert(/clean/.test(await $('#ramlText')), await $('#ramlText'));
  });
  await R.t('BADGES: earned only from finished missions; "Clean camp keeper" after the clean-camp mission', async () => {
    await click('#btnHome'); await b.sleep(400);
    const on = await b.evaluate(`return [...document.querySelectorAll('#badges .bdg.on b')].map(x=>x.textContent)`);
    assert(on.includes('First footprints') && on.includes('Clean camp keeper') && on.includes('Desert Guardian ×3'), on.join());
    assert(!on.includes('Fire Guardian'), 'fire badge without a fire put out');
    return on.join(', ');
  });
  await R.t('BRIEFING: can be replayed from the Journey screen and skipped', async () => {
    await click('#n-history'); await click('[data-intro="replay"]');
    assert(await b.evaluate(`return document.getElementById('intro').open`), 'not reopened');
    await click('[data-intro="skip"]'); assert(!(await b.evaluate(`return document.getElementById('intro').open`)), 'skip did not close');
  });
  await R.t('MAP: Raml waits at basecamp, then walks to the stop just completed', async () => {
    await startFresh(); await photo('before', 'before.jpg'); await click('#revBefore'); await click('#toS2');
    const start = await b.evaluate(`return document.querySelector('#missionMap .walker').getAttribute('transform')`);
    await click('[data-mk="tent"]'); await areaPhoto('tent'); await click('[data-areadone="tent"]');
    const walk = await b.evaluate(`return !!document.querySelector('#missionMap .walker animateMotion')`);
    assert(start === 'translate(180 418)' && walk, JSON.stringify([start, walk]));
  });
  await R.t('SCENE: tapping an item in the final-sweep scene lowers that count by exactly 1', async () => {
    await click('#s2 #backS1'); await b.evaluate(`document.querySelector('[data-bump="before:bag:1"]').click(); document.querySelector('[data-bump="before:bag:1"]').click();`);
    await click('#toS2'); for (const id of ['cooking', 'perimeter']) await areaPhoto(id); await naArea('ground'); await click('#toS3');
    const before = await b.evaluate('return window.__dg.cur.after.bag');
    await b.evaluate(`document.querySelector('#scene [data-collect="bag"]').dispatchEvent(new MouseEvent('click',{bubbles:true}))`); await b.sleep(150);
    const after = await b.evaluate('return [window.__dg.cur.after.bag, document.getElementById("after_bag").textContent, document.querySelectorAll("#scene .lit.gone").length]');
    await click('#s3 #backS2'); await click('#s2 #backS1'); await click('#s1 [data-cancel]');
    assert(before === 2 && after[0] === 1 && after[1] === '1' && after[2] === 1, JSON.stringify([before, after]));
  });
  await R.t('GUIDE: camera line-up guide shows the before photo over the live camera and saves a real after photo', async () => {
    await click('#btnHome'); await startFresh(); await photo('before', 'before.jpg'); await click('#revBefore'); await click('#toS2');
    for (const id of ['tent', 'cooking', 'perimeter']) { await click(`[data-mk="${id}"]`); await areaPhoto(id); await click(`[data-areadone="${id}"]`); }
    await naArea('ground'); await click('#toS3');
    const shown = await b.evaluate('return !document.getElementById("btnGuide").hidden');
    await click('#btnGuide'); await b.sleep(1500);
    const live = await b.evaluate(`const v=document.getElementById('guideVideo'); return [document.getElementById('guideDlg').open, v.videoWidth>0, !document.getElementById('guideShoot').disabled, document.getElementById('guideGhost').style.backgroundImage.startsWith('url('), getComputedStyle(document.getElementById('guideGhost')).opacity]`);
    await b.evaluate(`const r=document.getElementById('guideFade'); r.value=70; r.dispatchEvent(new Event('input',{bubbles:true}))`);
    const fade = await b.evaluate(`return getComputedStyle(document.getElementById('guideGhost')).opacity`);
    await click('#guideShoot'); await b.sleep(1200);
    const res = await b.evaluate(`return [document.getElementById('guideDlg').open, document.getElementById('guideVideo').srcObject===null, !!(window.__dg.cur.photos.after && window.__dg.cur.photos.after.ok), document.getElementById('pAfter').classList.contains('has')]`);
    assert(shown && live[0] && live[1] && live[2] && live[3] && live[4] === '0.4' && fade === '0.7', JSON.stringify([shown, live, fade]));
    assert(res[0] === false && res[1] && res[2] && res[3], JSON.stringify(res));
  });
  await R.t('GUIDE: if the camera is refused, the guide explains and the normal photo button still works', async () => {
    await b.evaluate(`window.__gum = navigator.mediaDevices.getUserMedia; navigator.mediaDevices.getUserMedia = () => Promise.reject(new DOMException('denied','NotAllowedError'))`);
    await click('#btnGuide'); await b.sleep(400);
    const r = await b.evaluate(`return [document.getElementById('guideShoot').disabled, /could not start/.test(document.getElementById('guideMsg').textContent)]`);
    await b.evaluate(`document.querySelector('[data-guide="close"]').click(); navigator.mediaDevices.getUserMedia = window.__gum`);
    await photo('after', 'after.jpg');
    const ok = await b.evaluate('return [document.getElementById("guideDlg").open, !!window.__dg.cur.photos.after.ok]');
    await click('#s3 #backS2'); await click('#s2 #backS1'); await click('#s1 [data-cancel]');
    assert(r[0] && r[1] && ok[0] === false && ok[1], JSON.stringify([r, ok]));
  });
  await R.t('Fonts are self-hosted and load from this site (no font CDN)', async () => {
    await click('#btnHome');
    const r = await b.evaluate(`await document.fonts.ready; return [document.fonts.check('700 20px Outfit'), document.fonts.check('16px Inter'), performance.getEntriesByType('resource').filter(e=>/font|woff/.test(e.name)).map(e=>new URL(e.name).host)]`);
    assert(r[0] && r[1], 'fonts not loaded'); assert(r[2].every(h => h === '127.0.0.1:' + PORT), r[2].join());
  });
  await R.t('Offline: mission map, Raml and Legacy Card art need no network', async () => {
    await b.offline(true); await b.reload(); await startFresh(); await photo('before', 'before.jpg'); await click('#revBefore'); await click('#toS2');
    const n = await b.evaluate(`return [document.querySelectorAll('.mk').length, !!document.querySelector('#missionMap svg'), !!document.querySelector('#ramlArt svg')]`);
    await click('#s2 #backS1'); await click('#s1 [data-cancel]'); await b.offline(false);
    assert(n[0] === 4 && n[1] && n[2], JSON.stringify(n));
  });
  await R.t('No uncaught JavaScript errors during the whole run', async () => { assert(b.errors.length === 0, b.errors.join(' | ')); });
} finally {
  const out = R.print();
  await b.close(); server.kill();
  process.exitCode = out.failed ? 1 : 0;
}
