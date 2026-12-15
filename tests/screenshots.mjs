// Captures screenshots of the main screens and checks for horizontal overflow at several widths.
// Run from the repo root:  node tests/screenshots.mjs   (writes docs/screenshots/*.png)
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, reporter, assert } from './cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FX = join(ROOT, 'tests', 'fixtures'), OUT = join(ROOT, 'docs', 'screenshots');
mkdirSync(OUT, { recursive: true });
const PORT = 8766, URL = `http://127.0.0.1:${PORT}/index.html`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await launch({ port: 9334 });
const R = reporter('DesertGuard AI · layout and screenshots');
const ONLY = process.argv[2];

async function size(w, h = 844) { await b.send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 2, mobile: w < 700 }); await b.sleep(250); }
async function shot(name, full = true) {
  if (ONLY && !name.includes(ONLY)) return;
  if (full) await b.evaluate(`document.querySelector('.top').style.position='static'; document.querySelector('.tabs').style.position='static';`);
  const m = await b.send('Page.getLayoutMetrics');
  const W = m.cssContentSize ? m.cssContentSize.width : m.contentSize.width, H = m.cssContentSize ? m.cssContentSize.height : m.contentSize.height;
  const vp = await b.evaluate('return [innerWidth, innerHeight]');
  const r = await b.send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: full, clip: { x: 0, y: 0, width: vp[0], height: full ? Math.min(H, 6000) : vp[1], scale: 1 } });
  writeFileSync(join(OUT, name + '.png'), Buffer.from(r.data, 'base64'));
  await b.evaluate(`document.querySelector('.top').style.position=''; document.querySelector('.tabs').style.position='';`);
}
const overflow = () => b.evaluate('return document.documentElement.scrollWidth - innerWidth');
const click = sel => b.evaluate(`document.querySelector(${JSON.stringify(sel)}).click(); await new Promise(r=>setTimeout(r,200));`);
const photo = async (sel, f = 'before.jpg') => { await b.setFile(sel, join(FX, f)); await b.sleep(900); };

try {
  await size(390);
  await b.goto(URL); await b.sleep(900);
  await shot('00-briefing-1', false); await click('#introNext'); await b.sleep(400); await shot('00-briefing-2', false); await click('[data-intro="skip"]');
  // a strong, fresh saved forecast so the wind card and Raml's wind tip render offline
  await b.evaluate(`await DGStore.put('kv',{id:'wind',value:{maxGust:46,maxSpeed:31,at:'2026-12-13T15:00',fetchedAt:new Date().toISOString(),place:'Tal Moreeb area (approx. 23.00 N, 54.06 E)'}});`);
  await b.reload(); await b.sleep(1200);
  await shot('01-home');
  await click('#btnStart'); await photo('input[data-photo=before]');
  await b.evaluate(`for (const [id,n] of [['bag',2],['rope',1],['wrap',3],['butt',4]]) for(let i=0;i<n;i++) document.querySelector('[data-bump="before:'+id+':1"]').click();`);
  await b.sleep(300); await shot('02-survey');
  await click('#revBefore'); await click('#toS2'); await b.sleep(400);
  await shot('03-mission-map-start');
  await click('[data-mk=tent]'); await b.sleep(300); await shot('04-area-task');
  await photo('input[data-area=tent]', 'after.jpg'); await click('[data-areadone=tent]'); await b.sleep(1200);
  await click('[data-mk=cooking]'); await photo('input[data-area=cooking]', 'after.jpg'); await click('[data-areadone=cooking]'); await b.sleep(1200);
  await shot('05-mission-map-progress');
  await click('[data-mk=ground]'); await photo('input[data-area=ground]', 'after.jpg'); await click('[data-areadone=ground]');
  await click('[data-mk=perimeter]'); await photo('input[data-area=perimeter]', 'after.jpg'); await click('[data-areadone=perimeter]'); await b.sleep(1200);
  await shot('06-mission-map-done');
  await click('#toS3'); await photo('input[data-photo=after]', 'after.jpg');
  await b.evaluate(`document.querySelector('[data-zero="bag"]').click(); document.querySelector('[data-zero="rope"]').click(); document.querySelector('[data-bump="after:wrap:-1"]').click();`);
  await b.sleep(500); await shot('07-final-sweep');
  await b.evaluate(`document.querySelector('input[name=fire][value=burning]').click();`); await b.sleep(200);
  await shot('08-raml-fire-alert', false);
  await b.evaluate(`document.querySelector('input[name=fire][value=out]').click(); document.querySelector('input[name=canister][value=none]').click(); for (const id of ['wrap','butt']) document.querySelector('[data-zero="'+id+'"]').click(); document.getElementById('revAfter').click();`);
  await click('#toS4'); await b.sleep(2500); await click('#privOk'); await b.sleep(300);
  await shot('09-result-legacy');
  const legacy = await b.evaluate(`return document.getElementById('legacy').toDataURL('image/png')`);
  if (!ONLY || 'legacy-card'.includes(ONLY)) writeFileSync(join(OUT, '10-legacy-card.png'), Buffer.from(legacy.split(',')[1], 'base64'));
  await click('#n-history'); await b.sleep(400); await shot('11-journey');
  await click('#n-home'); await b.sleep(500); await shot('12-home-with-journey');
  await click('#n-reports'); await b.sleep(300); await shot('13-report');

  // Layout: no horizontal overflow at the widths in the brief
  for (const w of [320, 375, 390, 768, 1280]) {
    await R.t(`No horizontal overflow at ${w}px (home, mission map, survey, result)`, async () => {
      await size(w, w < 700 ? 800 : 900);
      const out = [];
      await click('#n-home'); out.push(['home', await overflow()]);
      if (w === 320 || w === 1280) await shot(`w${w}-home`);
      await click('#btnStart'); out.push(['survey', await overflow()]);
      await b.evaluate(`document.getElementById('revBefore').click()`); await photo('input[data-photo=before]');
      await click('#toS2'); out.push(['map', await overflow()]);
      if (w === 320 || w === 1280) await shot(`w${w}-map`);
      await click('[data-mk=cooking]'); out.push(['area', await overflow()]);
      await click('[data-areaback]'); await click('#s2 #backS1'); await click('#s1 [data-cancel]');
      await click('#n-history'); await b.sleep(300); await click('[data-view]'); await b.sleep(800); out.push(['result', await overflow()]);
      const bad = out.filter(([, v]) => v > 0);
      assert(!bad.length, JSON.stringify(bad));
    });
  }
  await R.t('Touch targets: buttons in nav, counters and map markers are at least 44px', async () => {
    await size(390); await click('#btnStart'); await photo('input[data-photo=before]'); await b.evaluate(`document.getElementById('revBefore').click()`); await click('#toS2');
    const small = await b.evaluate(`const sel=['.tabs button','.ctr button','.mk .pin','.btn']; const out=[];
      document.querySelectorAll('#s1 .ctr button').forEach(()=>{});
      for (const s of sel) for (const el of document.querySelectorAll(s)) { const r=el.getBoundingClientRect(); if (r.width && r.height && (r.height<44 || r.width<40)) out.push(s+' '+Math.round(r.width)+'x'+Math.round(r.height)); }
      return out;`);
    await click('#s2 #backS1'); await click('#s1 [data-cancel]');
    assert(!small.length, small.slice(0, 5).join(', '));
  });
  await R.t('No uncaught JavaScript errors while capturing', async () => assert(b.errors.length === 0, b.errors.join(' | ')));
} finally {
  R.print(); await b.close(); server.kill();
}
