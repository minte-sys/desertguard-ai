// DesertGuard v0.7 Guardian features: browser tests (real headless Chrome).
// Run from the repo root:  node tests/guardian-browser.mjs
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { launch, reporter, assert } from './cdp.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const FX = join(ROOT, 'tests', 'fixtures');
const PORT = 8767, URL = `http://127.0.0.1:${PORT}/index.html`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
await new Promise(r => setTimeout(r, 800));
const b = await launch();
const R = reporter('DesertGuard AI v0.7 · Guardian feature browser tests');
const ev = s => b.evaluate(s);
const $ = (sel, prop = 'textContent') => ev(`return document.querySelector(${JSON.stringify(sel)})?.${prop}`);
const click = sel => ev(`document.querySelector(${JSON.stringify(sel)}).click(); await new Promise(r=>setTimeout(r,150));`);
const visible = id => ev(`const e=document.getElementById('${id}'); return !!e && !e.hidden && e.getClientRects().length>0`);
async function photo(which, file) { await b.setFile(`input[data-photo=${which}]`, join(FX, file)); await b.sleep(900); }
const safetyNone = `document.querySelector('input[name=fire][value=none]').click(); document.querySelector('input[name=canister][value=none]').click();`;

try {
  await b.goto(URL);
  await ev(`localStorage.setItem('dg.intro','seen')`); await b.reload(); await b.sleep(500);

  /* ---------------- P1: Forgotten Object Challenge ---------------- */
  await R.t('CHALLENGE: home button opens the challenge with a covered scene and an 8-second timer', async () => {
    const lbl = await $('#btnChallenge'); assert(/Can you spot what others miss/.test(lbl), lbl);
    await click('#btnChallenge');
    const r = await ev(`return [!document.getElementById('v-challenge').hidden, !document.getElementById('chCover').hidden, document.getElementById('chTimer').textContent, document.querySelectorAll('#chScene svg').length]`);
    assert(r[0] && r[1] && /8/.test(r[2]) && r[3] === 1, JSON.stringify(r));
  });
  await R.t('CHALLENGE: tapping an object scores it once; a second tap on it scores nothing', async () => {
    await click('#chStart');
    const r = await ev(`const o=DGChallenge.state.scene.objects[0]; const a=DGChallenge.tapAt(o.x,o.y); const b2=DGChallenge.tapAt(o.x,o.y);
      return [a, b2, DGChallenge.state.found.size, document.getElementById('chMsg').textContent]`);
    assert(r[0] && r[1] === null && r[2] === 1 && /already/i.test(r[3]), JSON.stringify(r));
  });
  await R.t('CHALLENGE: real pointer tap on an object scores (percent coordinates)', async () => {
    const r = await ev(`const o=DGChallenge.state.scene.objects[1]; const s=document.getElementById('chStage').getBoundingClientRect();
      document.getElementById('chStage').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:s.left+s.width*o.x/100,clientY:s.top+s.height*o.y/100}));
      return DGChallenge.state.found.has(o.id)`);
    assert(r === true, 'pointer tap did not score');
  });
  await R.t('CHALLENGE: timer ends the round after 8 s and reveals every missed object', async () => {
    await b.sleep(8600);
    const r = await ev(`const s=DGChallenge.state; return [s.ended, document.querySelectorAll('#chMarks .ch-reveal').length, s.scene.objects.length - s.found.size, document.getElementById('chResult').textContent]`);
    assert(r[0] && r[1] === r[2] && r[1] > 0, JSON.stringify(r.slice(0, 3)));
    assert(/hazard weight/i.test(r[3]) && /high-priority/i.test(r[3]) && /Why/i.test(r[3]), r[3].slice(0, 200));
    return r[3].slice(0, 90);
  });
  await R.t('CHALLENGE: round 2 uses a different scene after the strategy card, then compares honestly', async () => {
    const s1 = await ev(`return DGChallenge.state.scene.id`);
    assert(/Scan in strips/.test(await $("#chResult")), 'no strategy card');
    await click('[data-ch=round2]');
    const s2 = await ev(`return DGChallenge.state.scene.id`); assert(s1 !== s2, 'same scene');
    await ev(`document.getElementById('chUntimed').checked=true`);
    await click('#chStart');
    await ev(`for (const o of DGChallenge.state.scene.objects.slice(0,5)) DGChallenge.tapAt(o.x,o.y)`);
    assert(await visible('chDone'), 'untimed mode has no done button');
    await click('#chDone');
    const t = await $('#chResult'); assert(/Round 1/.test(t) && /Round 2/.test(t) && /not a measure|one try|practice/i.test(t), t.slice(0, 300));
    return t.match(/Round 1[^.]*\./)?.[0];
  });
  await R.t('CHALLENGE: keyboard play: arrows move a marker and Enter taps', async () => {
    await click('[data-ch=again]'); await click('#chStart');
    const r = await ev(`const o=DGChallenge.state.scene.objects[2]; DGChallenge.state.ret=[o.x,o.y];
      document.getElementById('chStage').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight',bubbles:true}));
      document.getElementById('chStage').dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowLeft',bubbles:true}));
      document.getElementById('chStage').dispatchEvent(new KeyboardEvent('keydown',{key:'Enter',bubbles:true}));
      return DGChallenge.state.found.has(o.id)`);
    assert(r, 'keyboard tap did not score'); await click('#chDone');
  });
  await R.t('CHALLENGE: the game never touches saved missions, badges or impact numbers', async () => {
    const r = await ev(`const recs = await DGStore.all('inspections'); return recs.length`);
    assert(r === 0, 'records created: ' + r);
    await click('[data-ch=close]').catch(() => {}); await click('#n-home');
  });

  /* ---------------- P2: mission choice, fifth stop, Last Lift ---------------- */
  const naAll = async () => { for (const id of ['tent', 'cooking', 'perimeter', 'ground']) await ev(`const c=document.querySelector('[data-areana="${id}"]'); if(!c.checked) c.click(); await new Promise(r=>setTimeout(r,80));
      const s=document.querySelector('[data-areareason="${id}"]'); s.selectedIndex=1; s.dispatchEvent(new Event('change',{bubbles:true}));`); await b.sleep(200); };
  async function newMission(mode) {
    await click('#n-home'); await click('#btnStart');
    if (mode) await ev(`document.querySelector('input[name=dgmode][value=${mode}]').click()`);
    await photo('before', 'before.jpg'); await click('#revBefore');
  }
  await R.t('MODE: a new mission offers Full Guardian (default) and Quick Check', async () => {
    await newMission(null);
    const r = await ev(`return [__dg.cur.mode, document.querySelectorAll('input[name=dgmode]').length, document.getElementById('modeCard').textContent]`);
    assert(r[0] === 'full' && r[1] === 2 && /Quick Check/.test(r[2]) && /not the Legacy Card/.test(r[2]), JSON.stringify(r.slice(0, 2)));
  });
  await R.t('FIFTH: after the four stops, Raml interrupts and the map zooms out to a downwind area', async () => {
    await click('#toS2');
    assert(await ev(`return document.getElementById('fifthCard').hidden`), 'fifth stop visible before the four stops are done');
    await naAll();
    const r = await ev(`return [!document.getElementById('fifthCard').hidden, document.getElementById('missionMap').classList.contains('expanded'), document.getElementById('ramlText').textContent, !!document.querySelector('[data-mk5]')]`);
    assert(r[0] && r[1] && /Wait! We checked where you camped/.test(r[2]) && r[3], JSON.stringify(r));
  });
  await R.t('FIFTH: without a forecast it asks for the direction; choosing "from north-west" shades the south-east', async () => {
    const before = await $('#fifthCard'); assert(/No forecast for this hour|Tell us where/.test(before), before.slice(0, 200));
    await click('[data-wfrom="NW"]');
    const r = await ev(`return [document.querySelector('.w-src').textContent, !!document.querySelector('#missionMap .wind-layer .sector'), document.querySelector('[data-mk5] .tag small').textContent]`);
    assert(/north-west/.test(r[0]) && /toward the south-east/.test(r[0]) && r[1] && r[2] === 'south-east', JSON.stringify(r));
  });
  await R.t('FIFTH: the safety note is shown and the card never claims to predict where rubbish landed', async () => {
    const t = await $('#fifthCard'); assert(/Never walk onto roads/.test(t) && /not a prediction of where rubbish landed/.test(t), 'safety note missing');
  });
  await R.t('FIFTH: the Next button is blocked until the downwind stop is searched or skipped with a reason', async () => {
    await click('#toS3'); assert(await visible('s2') && /downwind stop/.test(await $('#s2Block')), 'not blocked');
    await click('[data-fifth=skip]'); await click('[data-fifth=skipok]');
    assert(/Choose why/.test(await $('#fifthBlock')), 'skip without reason accepted');
    await ev(`const s=document.getElementById('wSkipWhy'); s.selectedIndex=1;`); await click('[data-fifth=skipok]');
    const st = await ev(`return DG.stageState(__dg.cur,'fifth')`); assert(st === 'skipped', st);
    await click('[data-fifth=done]'); assert(await ev(`return DG.stageState(__dg.cur,'fifth')`) === 'done', 'not done');
  });
  await R.t('FINDS: found-later counters never double count and stay apart from the first count', async () => {
    const before = await ev(`return JSON.stringify(__dg.cur.before)`);
    await click('[data-find="fifth|bag|1|1"]'); await click('[data-find="fifth|bag|1|1"]'); await click('[data-find="fifth|bag|1|-1"]');
    await click('[data-find="fifth|cap|0|1"]');
    const r = await ev(`return [DG.findsCount(__dg.cur.finds).bag, DG.findsCount(__dg.cur.finds,{removed:false}).cap, JSON.stringify(__dg.cur.before), __dg.cur.finds.length]`);
    assert(r[0] === 1 && r[1] === 1 && r[2] === before && r[3] === 2, JSON.stringify(r));
  });
  await R.t('LIFT: appears after the fifth stop; each item must be lifted or marked not used, with undo', async () => {
    assert(await visible('liftCard'), 'lift card hidden');
    await click('#toS3'); assert(/Last Lift|Check under each item/.test(await $('#s2Block')), 'not blocked by the lift');
    await click('[data-lift="mat|checked"]'); await click('[data-lift="mat|undo"]');
    assert(!(await ev(`return __dg.cur.stages.lift.items.mat`)), 'undo failed');
    await click('.lift-hit[data-lift="mat|checked"]');
    for (const id of ['chairs', 'cooler']) await click(`[data-lift="${id}|checked"]`);
    for (const id of ['tent', 'boxes']) await click(`[data-lift="${id}|unused"]`);
    const r = await ev(`return [DG.stageState(__dg.cur,'lift'), document.getElementById('ramlText').textContent, document.querySelectorAll('.lift-item.up').length]`);
    assert(r[0] === 'done' && /looked under everything/.test(r[1]) && r[2] === 3, JSON.stringify(r));
  });
  await R.t('FULL: finishing gives a Full Guardian record; a find left on the ground keeps it "waste remains"', async () => {
    await click('#toS3'); assert(await visible('s3'), 'not on step 3');
    await photo('after', 'after.jpg'); await ev(safetyNone); await click('#revAfter');
    for (let i = 0; i < 12; i++) await ev(`document.querySelectorAll('[data-zero]').forEach(x=>x.click())`);
    await click('#toS4'); await b.sleep(600);
    const r = await ev(`return [__dg.viewing.mode, __dg.viewing.status, JSON.stringify(__dg.viewing.remaining.map(x=>x.id))]`);
    assert(r[0] === 'full' && r[1] === 'waste_remains' && /cap/.test(r[2]), JSON.stringify(r));
  });
  await R.t('QUICK: a Quick Check skips the four stops and never earns the Legacy Card or badges', async () => {
    await newMission('quick'); await click('#toS2');
    assert(await visible('s3') && !(await visible('s2')), 'quick check did not skip to the final sweep');
    await photo('after', 'after.jpg'); await ev(safetyNone); await click('#revAfter');
    for (let i = 0; i < 12; i++) await ev(`document.querySelectorAll('[data-zero]').forEach(x=>x.click())`);
    await click('#toS4'); await b.sleep(700);
    const r = await ev(`return [__dg.viewing.mode, __dg.viewing.status, document.getElementById('legacyCard').hidden, DGLegacy.legacyData(__dg.viewing).eligible, DGLegacy.badges([__dg.viewing]).filter(x=>x.earned).length]`);
    assert(r[0] === 'quick' && r[1] === 'complete' && r[2] === true && r[3] === false && r[4] === 0, JSON.stringify(r));
  });

  /* ---------------- P3: AI Blind Spot Mode ---------------- */
  await R.t('BLIND SPOT: when the AI cannot load, the blind-spot checklist still works and records what the person added', async () => {
    await newMission(null);
    await click('#btnAi');
    const t0 = Date.now(); while (Date.now() - t0 < 70000 && !(await ev(`return !!(__dg.cur.ai && __dg.cur.ai.error)`))) await b.sleep(300);
    const t = await $('#blindBox'); assert(/not available right now/.test(t) && /What AI may have missed/.test(t), t.slice(0, 200));
    await click('[data-blind="rope|add"]'); await click('[data-blind="rope|add"]'); await click('[data-blind="rope|sub"]'); await click('[data-blind="butt|check"]');
    const r = await ev(`return [__dg.cur.before.rope, __dg.cur.ai.humanAdded.rope, __dg.cur.ai.blindChecked.join(), __dg.cur.ai.ran]`);
    assert(r[0] === 1 && r[1] === 1 && r[2] === 'rope,butt' && r[3] === false, JSON.stringify(r));
    return 'real model NOT tested (CDN blocked here)';
  });
  await R.t('AI STAGE A (test stub, not the real model): accept / reject / correct; counts raised to at least n, never added twice', async () => {
    await ev(`__dg.bump('before','bottle',3); DGDetect.suggest = async () => ({ ok:true, model:'TEST STUB', groups:[{raw:'bottle',n:2,maxConf:.7,options:['bottle','glass'],note:''},{raw:'cup',n:1,maxConf:.5,options:['foam'],note:''},{raw:'banana',n:1,maxConf:.6,options:['food'],note:''}] })`);
    await click('#btnAi'); await b.sleep(300);
    await click('[data-ai="s0|accept"]'); await click('[data-ai="s1|reject"]'); await click('[data-ai="s2|correct"]');
    await ev(`document.getElementById('aic-s2').value='wrap'`); await click('[data-ai="s2|correctok"]');
    const r = await ev(`return [__dg.cur.before.bottle, __dg.cur.before.foam, __dg.cur.before.wrap, __dg.cur.before.food, JSON.stringify(DG.aiSummary(__dg.cur.ai))]`);
    assert(r[0] === 3 && r[1] === 0 && r[2] === 1 && r[3] === 0, JSON.stringify(r));
    assert(/"suggested":3,"accepted":1,"rejected":1,"corrected":1,"humanAdded":1/.test(r[4]), r[4]);
    assert(/not measured accuracy/.test(await $('#blindBox')), 'no accuracy disclaimer');
    return r[4];
  });

  /* ---------------- P4: Wildlife Hazard View ---------------- */
  const tapPhoto = (fx, fy) => ev(`const s=document.getElementById('hzStage'); const r=s.getBoundingClientRect(); s.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:r.left+r.width*${fx},clientY:r.top+r.height*${fy}}));`);
  await R.t('HAZARD VIEW: tapping the photo places a marker with normalised coordinates; its colour follows the hazard weight', async () => {
    assert(await visible('hazardCard'), 'hazard card hidden after before photo');
    await tapPhoto(.25, .5); await b.sleep(100); await click('[data-hzcat="bag"]');
    await tapPhoto(.75, .3); await b.sleep(100); await click('[data-hzcat="butt"]');
    const r = await ev(`const m=__dg.cur.markers; return [m.length, m[0].x, m[0].y, document.querySelector('.hz[data-hz]').classList.contains('hi'), document.querySelectorAll('.hz.lo').length, __dg.cur.before.bag, __dg.cur.before.butt]`);
    assert(r[0] === 2 && Math.abs(r[1] - .25) < .02 && Math.abs(r[2] - .5) < .02 && r[3] && r[4] === 1, JSON.stringify(r));
    assert(r[5] === 1 && r[6] === 1, 'counts not raised to match markers ' + JSON.stringify(r.slice(5)));
  });
  await R.t('HAZARD VIEW: markers and counts stay in sync (count can never drop below markers; markers never add on top)', async () => {
    await ev(`__dg.bump('before','bag',-1)`); assert(await ev(`return __dg.cur.before.bag`) === 1, 'count went below markers');
    await ev(`__dg.bump('before','bag',2)`); await tapPhoto(.4, .7); await b.sleep(100); await click('[data-hzcat="bag"]');
    assert(await ev(`return __dg.cur.before.bag`) === 3, 'a marker was added on top of an existing count');
  });
  await R.t('HAZARD VIEW: tap a marker for "why it matters"; move, change, delete and undo work; accessible list', async () => {
    const id = await ev(`return __dg.cur.markers[0].id`);
    await click(`.hz[data-hz="${id}"]`);
    const t = await $('.hz-sel'); assert(/Why it matters/.test(t) && /Plastic bags/.test(t), t);
    await click('[data-hzact=move]'); await tapPhoto(.5, .5); await b.sleep(100);
    assert(Math.abs(await ev(`return __dg.cur.markers[0].x`) - .5) < .02, 'move failed');
    await click(`.hz[data-hz="${id}"]`); await click('[data-hzact=delete]');
    assert(await ev(`return __dg.cur.markers.length`) === 2, 'delete failed');
    await click('[data-hzact=undo]'); assert(await ev(`return __dg.cur.markers.length`) === 3, 'undo failed');
    const li = await ev(`return [document.querySelectorAll('.hz-list li').length, document.querySelector('.hz[data-hz]').getAttribute('aria-label')]`);
    assert(li[0] === 3 && /hazard, marker 1/.test(li[1]), JSON.stringify(li));
    assert(/not how a camel sees/.test(await $('#hazardCard')), 'camel-eyesight disclaimer missing');
  });
  await R.t('HAZARD VIEW: after the after photo, a before/after slider and item vs hazard-weight progress appear', async () => {
    await click('#toS2'); await naAll(); await click('[data-wfrom="X"]'); await click('[data-fifth=done]');
    for (const id of ['mat', 'chairs', 'cooler', 'tent', 'boxes']) await click(`[data-lift="${id}|unused"]`);
    await click('#toS3'); await photo('after', 'after.jpg');
    // remove the low-weight items but leave one bag: items % goes up faster than hazard-weight %
    await ev(`__dg.bump('after','butt',-9); __dg.bump('after','bottle',-9); __dg.bump('after','wrap',-9); __dg.bump('after','rope',-9); __dg.bump('after','bag',-2)`);
    const r = await ev(`return [!!document.querySelector('#hazardCard .hz-compare input[type=range]'), document.querySelector('.hz-prog')?.textContent, document.getElementById('hazardCard').closest('#s3')!==null]`);
    assert(r[0] && /Items removed/.test(r[1]) && /Hazard weight removed/.test(r[1]) && r[2], JSON.stringify(r));
    assert(/high-priority hazard is still there/.test(r[1]), 'no warning that a high hazard remains');
    return r[1].replace(/\s+/g, ' ').slice(0, 120);
  });

  /* ---------------- P5: Second Pair of Eyes ---------------- */
  await R.t('EYES: handing the phone over hides the first person’s answers', async () => {
    await click('[data-eyes=hand]');
    const r = await ev(`return [document.body.classList.contains('eyes-mode'), document.getElementById('catsAfter').getClientRects().length, document.getElementById('hazardCard').getClientRects().length, !!document.querySelector('.eyes-screen')]`);
    assert(r[0] && r[1] === 0 && r[2] === 0 && r[3], JSON.stringify(r));
  });
  await R.t('EYES: counts are compared, not added; a difference must be resolved before finishing', async () => {
    await click('[data-eyes2="bag|1"]'); await click('[data-eyes2="cap|1"]'); await click('[data-eyes2="cap|1"]');
    await click('[data-eyes=finish]');
    const before = await ev(`return DG.totalItems(DG.finalCounts(__dg.cur))`);
    const t = await $('#eyesCard'); assert(/They saw more/.test(t) && /never added/.test(t), t.slice(0, 300));
    await ev(safetyNone); await click('#revAfter'); await click('#toS4');
    assert(await visible('s3') && /difference/.test(await $('#s3Block')), 'finished with an unresolved difference');
    await click('[data-eyesres="cap|picked"]');
    const after = await ev(`return [DG.totalItems(DG.finalCounts(__dg.cur)), DG.findsCount(__dg.cur.finds,{stage:'eyes'}).cap]`);
    assert(after[0] === before && after[1] === 2, 'resolution wrong ' + JSON.stringify([before, after]));
  });
  await R.t('RECORD: Full Guardian result shows the level, baseline vs found later, and the second check; CSV has the new columns', async () => {
    await ev(`__dg.bump('after','bag',-9); __dg.bump('after','foam',-9); __dg.bump('after','food',-9);`);
    // lowering the bag count after the comparison re-opens that difference (second person saw 1, now 0 recorded): it must be decided again
    await click('#toS4'); assert(await visible('s3') && /difference/.test(await $('#s3Block')), 'a re-opened difference was not caught');
    await click('[data-eyesres="bag|picked"]');
    await click('#toS4'); await b.sleep(800);
    const t = await $('#resultCard');
    assert(/Full Guardian Mission/.test(t) && /Found later/.test(t) && /Checked again by a second person|Second person checked/.test(t), t.slice(0, 400));
    const st = await ev(`return [__dg.viewing.status, __dg.viewing.level, __dg.viewing.chiAfter, __dg.viewing.extra.found, DGLegacy.legacyData(__dg.viewing).eligible]`);
    assert(st[0] === 'complete' && st[1] === 'full' && st[2] === 0 && st[3] === 3 && st[4] === true, JSON.stringify(st));
    await ev(`window.__csv=null; const o=URL.createObjectURL; URL.createObjectURL=b=>{ b.text().then(t=>window.__csv=t); return o.call(URL,b); };`);
    await click('#n-history'); await click('#hExport'); await b.sleep(400);
    const head = await ev(`return (window.__csv||'').split('\\n')[0]`);
    assert(/inspection_level/.test(head) && /found_later_items/.test(head) && /second_check/.test(head) && /ai_accepted/.test(head), head.slice(-300));
  });
  await R.t('EYES: camping alone gives a solo re-scan, and the record says single-person inspection', async () => {
    await newMission('quick'); await click('#toS2');
    assert(await ev(`return document.getElementById('eyesCard').hidden`), 'eyes card should be hidden in a Quick Check');
    await click('#n-home'); await newMission(null); await click('#toS2'); await naAll(); await click('[data-wfrom="N"]'); await click('[data-fifth=done]');
    for (const id of ['mat', 'chairs', 'cooler', 'tent', 'boxes']) await click(`[data-lift="${id}|unused"]`);
    await click('#toS3'); await photo('after', 'after.jpg'); await click('[data-eyes=solo]');
    assert(/Solo re-scan done/.test(await $('#eyesCard')), 'solo not done');
    await ev(safetyNone); await click('#revAfter'); for (let i = 0; i < 12; i++) await ev(`document.querySelectorAll('[data-zero]').forEach(x=>x.click())`);
    await click('#toS4'); await b.sleep(700);
    const r = await ev(`return [__dg.viewing.eyesSummary.kind, document.getElementById('resultCard').textContent]`);
    assert(r[0] === 'solo' && /Single-person inspection/.test(r[1]), JSON.stringify(r[0]));
  });

  /* ---------------- P6: Arabic and RTL ---------------- */
  await R.t('ARABIC: the language button switches the new features to Arabic, right-to-left, and back', async () => {
    await click('#n-home'); await click('#btnLang');
    const r = await ev(`return [document.documentElement.dir, document.documentElement.lang, document.getElementById('btnChallenge').textContent]`);
    assert(r[0] === 'rtl' && r[1] === 'ar' && /[\u0600-\u06FF]/.test(r[2]), JSON.stringify(r));
    await newMission(null); await click('#toS2'); await naAll();
    const f = await $('#fifthCard'); assert(/[\u0600-\u06FF]{3}/.test(f) && /الرياح/.test(f), f.slice(0, 120));
    const m = await $('#modeCard').catch(() => ''); 
    await click('#btnLang');
    assert(await ev(`return document.documentElement.dir`) === 'ltr', 'did not switch back');
    await click('#n-home');
  });

  await R.t('No uncaught JavaScript errors during the whole run', async () => { assert(b.errors.length === 0, b.errors.join(' | ')); });
} finally {
  const out = R.print();
  await b.close(); server.kill();
  process.exitCode = out.failed ? 1 : 0;
}
