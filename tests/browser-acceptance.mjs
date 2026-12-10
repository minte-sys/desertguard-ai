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
async function startFresh() { await click('#n-home'); await click('#btnStart'); }

try {
  await b.goto(URL);
  await R.t('App loads with no console errors', async () => { assert(await $('h1') === 'DesertGuard AI', 'title'); assert(b.errors.length === 0, b.errors.join(' | ')); });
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
  await R.t('No uncaught JavaScript errors during the whole run', async () => { assert(b.errors.length === 0, b.errors.join(' | ')); });
} finally {
  const out = R.print();
  await b.close(); server.kill();
  process.exitCode = out.failed ? 1 : 0;
}
