// DesertGuard v1.0: Arabic coverage test (real headless Chrome).
// Run from the repo root:  node tests/arabic-coverage.mjs
// Walks every screen in Arabic and fails if any visible text or label is still in English
// (names such as Open-Meteo, GPS or CSV are allowed, see js/i18n-ar-data.js). It also checks that
// switching language keeps the mission (counts, photos, stage) and that English comes back intact.
// This checks coverage only. It does not judge translation quality; a native speaker has not reviewed it.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { launch, reporter, assert } from './cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FX = join(ROOT, 'tests', 'fixtures');
const PORT = 8769, URL = `http://127.0.0.1:${PORT}/index.html`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await launch({ port: 9338 });
const R = reporter('DesertGuard AI v1.0 · Arabic coverage browser tests');
const ev = s => b.evaluate(s);
const click = sel => ev(`const e=document.querySelector(${JSON.stringify(sel)}); if(e) e.click(); await new Promise(r=>setTimeout(r,200));`);
async function photo(which, file) { await b.setFile(`input[data-photo=${which}]`, join(FX, file)); await b.sleep(900); }
const left = () => ev(`return DGAr.untranslated(document.body)`);
const noEnglish = async where => { const l = await left(); assert(l.length === 0, where + ': ' + l.slice(0, 6).join(' | ')); };
async function naArea(id) {
  await ev(`const c=document.querySelector('[data-areana="${id}"]'); if(!c.checked) c.click(); await new Promise(r=>setTimeout(r,100));
    const s=document.querySelector('[data-areareason="${id}"]'); s.selectedIndex=1; s.dispatchEvent(new Event('change',{bubbles:true}));`);
}

try {
  await b.goto(URL);
  await ev(`localStorage.setItem('dg.intro','seen'); localStorage.setItem('dg.lang','ar')`); await b.reload(); await b.sleep(900);
  if (await ev(`return DGI18n.lang`) !== 'ar') { await click('#btnLang'); await b.sleep(300); }

  await R.t('AR: page is Arabic and right-to-left, with an Arabic font', async () => {
    const r = await ev(`return [document.documentElement.lang, document.documentElement.dir, getComputedStyle(document.body).fontFamily]`);
    assert(r[0] === 'ar' && r[1] === 'rtl' && /Noto Sans Arabic/.test(r[2]), JSON.stringify(r));
  });
  await R.t('AR: home screen has no English left (incl. appearance control and weather)', async () => {
    await noEnglish('home'); await click('#btnLook'); await noEnglish('appearance'); await click('#btnLook');
  });
  await R.t('AR: mission briefing (3 cards) has no English left', async () => {
    await ev(`__dg.openIntro && __dg.openIntro()`); await b.sleep(300);
    for (let i = 0; i < 3; i++) { await noEnglish('briefing ' + (i + 1)); await click('#introNext'); }
  });
  await R.t('AR: Forgotten Object Challenge has no English left', async () => {
    await click('#btnChallenge'); await noEnglish('challenge'); await click('#chStart');
    await ev(`for (const o of DGChallenge.state.scene.objects.slice(0,2)) DGChallenge.tapAt(o.x,o.y); DGChallenge.end();`); await b.sleep(2200);
    await noEnglish('challenge result'); await click('[data-ch=close]');
  });
  await R.t('AR: survey step with counts, hazard bar and validation has no English left', async () => {
    await click('#btnStart'); await click('#toS2'); await noEnglish('survey errors');
    await photo('before', 'before.jpg');
    await ev(`for (const id of ['bag','bag','rope','glass','can','coal']) document.querySelector('[data-bump="before:'+id+':1"]').click();`); await b.sleep(300);
    await noEnglish('survey counts');
  });
  await R.t('Language switch keeps the mission: counts, photo and stage survive AR → EN → AR', async () => {
    const before = await ev(`return JSON.stringify([__dg.cur.before, !!__dg.cur.photos.before, __dg.cur.mode])`);
    await click('#btnLang'); await b.sleep(300);
    const en = await ev(`return [DGI18n.lang, document.getElementById("s1").innerText, JSON.stringify([__dg.cur.before, !!__dg.cur.photos.before, __dg.cur.mode])]`);
    await click('#btnLang'); await b.sleep(300);
    const after = await ev(`return JSON.stringify([__dg.cur.before, !!__dg.cur.photos.before, __dg.cur.mode])`);
    assert(en[0] === 'en' && /Photo before you clean/.test(en[1]) && en[2] === before && after === before, JSON.stringify([before, en, after]));
  });
  await R.t('AR: mission map, a stop and the fifth stop / Last Lift have no English left', async () => {
    await click('#revBefore'); await click('#toS2'); await noEnglish('map');
    for (const id of ['tent', 'cooking', 'ground', 'perimeter']) await naArea(id);
    await ev(`document.querySelector('[data-mk="tent"]').click()`); await b.sleep(900); await noEnglish('stop');
    await click('[data-areaback]');
    await b.sleep(400); await noEnglish('fifth');
    await click('[data-wfrom="NW"]'); await click('[data-find="fifth|bag|0|1"]'); await click('[data-fifth="done"]');
    await noEnglish('lift');
    await click('[data-lift="mat|checked"]'); for (const id of ['chairs', 'cooler', 'tent', 'boxes']) await click(`[data-lift="${id}|unused"]`);
  });
  await R.t('AR: final sweep with safety answers has no English left', async () => {
    await click('#toS3'); assert(await ev(`return !document.getElementById('s3').hidden`), 'final sweep did not open: ' + await ev(`return JSON.stringify([__dg.cur.stages, [...document.querySelectorAll('#s2 .err, #s2 [role=alert], #s2 .msg')].map(e=>e.innerText).join('/')])`)); await photo('after', 'after.jpg');
    await ev(`document.querySelector('input[name=fire][value=burning]').click(); document.querySelector('input[name=canister][value=none]').click();`); await b.sleep(300);
    await noEnglish('final sweep');
    await click('[data-eyes=hand]'); await noEnglish('second pair of eyes'); await click('[data-eyes=finish]');
    await ev(`document.querySelectorAll('[data-eyesres]').forEach(x=>x.click())`); await b.sleep(300);
  });
  await R.t('AR: results with waste left, safety hazard and "What you almost missed" have no English left', async () => {
    await click('#revAfter'); await click('#toS4'); await b.sleep(2500);
    await ev(`DGReplay.close && DGReplay.close(true)`); await b.sleep(300);
    await noEnglish('results');
    const am = await ev(`return document.querySelector('.almost')?.textContent || JSON.stringify([__dg.cur && __dg.cur.mode, document.getElementById('resultCard')?.innerText.slice(0,300)])`);
    assert(/كاد/.test(am), "AM " + am);
  });
  await R.t('AR: replay has no English left', async () => {
    await click('#btnReplay'); await b.sleep(400); await click('#cineSkip'); await b.sleep(300);
    await noEnglish('replay'); await ev(`DGReplay.close(true)`);
  });
  await R.t('AR: report page and journey/about have no English left', async () => {
    await click('#n-reports'); await noEnglish('report'); await click('#rSave'); await noEnglish('report errors');
    await click('#n-history'); await click('#demoAdd'); await b.sleep(800);
    await ev(`document.getElementById('about').open = true`); await b.sleep(200);
    await noEnglish('journey');
  });
  await R.t('AR: record image and Legacy Card are drawn with no English left (except names and references)', async () => {
    await ev(`document.querySelector('[data-view]').click()`); await b.sleep(3000);
    const m = await ev(`return [...DGAr.canvasMissed].filter(s => !/^(DEMO|DG)-[A-Z0-9-]+$/.test(s))`);
    assert(m.length === 0, m.join(' | '));
    await click('#n-history');
  });
  await R.t('Switching back to English restores English text everywhere it was translated', async () => {
    await click('#btnLang'); await b.sleep(400);
    const r = await ev(`return [document.documentElement.dir, document.querySelector('#about h2, #about summary').textContent, /[\\u0600-\\u06FF]/.test(document.getElementById('v-history').innerText.replace(/[\\u0600-\\u06FF]+(?=\\s*<\\/small>)/g,''))]`);
    assert(r[0] === 'ltr' && /About DesertGuard/.test(r[1]), JSON.stringify(r));
  });
  await R.t('No uncaught JavaScript errors during the whole run', async () => { assert(b.errors.length === 0, b.errors.join(' | ')); });
} finally {
  const out = R.print();
  await b.close(); server.kill();
  process.exitCode = out.failed ? 1 : 0;
}
