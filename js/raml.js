/*
 * DesertGuard: Raml, the desert companion. Rule-based messages only (no LLM, no network).
 * say(ctx) is a PURE function: it reads the real application state that the app passes in and
 * returns { mood, text, key }. Unit-tested in tests/raml.test.js.
 *
 * ctx = {
 *   view:   'home' | 'check' | 'reports' | 'history',
 *   step:   1..4 (only in 'check'),
 *   insp:   inspection in progress (steps 1-3) or the finished record (step 4),
 *   event:  last user action worth reacting to: { type: 'add'|'cleared', cat } or null,
 *   activeArea: id of the mission area panel that is open (step 2) or null,
 *   wind:   { level: 'strong'|'moderate'|'lighter', stale: bool } or null,
 *   hasDraft: bool (home only)
 * }
 * Moods: 'happy', 'think', 'alert', 'proud'. 'alert' is used ONLY for real safety hazards.
 */
(function (root) {
  const DGL = (typeof DG !== 'undefined') ? DG : (typeof require !== 'undefined' ? require('./logic.js') : null);
  const CFG = DGL.CFG;
  const catName = id => { const c = CFG.categories.find(x => x.id === id); return c ? c.en.toLowerCase() : id; };
  const areaById = id => CFG.areas.find(a => a.id === id);

  // What Raml says when a category is ADDED to the "before" count. Plain, factual, no invented statistics.
  const ON_ADD = {
    bag: 'Plastic bags can harm desert wildlife. Let’s make sure this one is collected.',
    rope: 'Rope and string can tangle around legs, and rope was found with plastic bags in camel stomach masses. Let’s take every piece.',
    glass: 'Glass can cut paws, hooves and feet, and sand hides it fast. Wrap it before you carry it.',
    wrap: 'Wrappers smell of food, so animals are drawn to them. Check under mats too.',
    foam: 'Foam breaks into light pieces that the wind carries far. Best to collect it now, whole.',
    cap: 'Caps are small enough to swallow. Look closely around the seating.',
    peg: 'Pegs and wire hide in the sand and can pierce feet and hooves. Count where the tent stood.',
    can: 'Cans have sharp edges. Take empty, undamaged ones with you. A damaged or leaking gas canister is different: don’t move it, move away and call 997.',
    bottle: 'Bottles break down into smaller plastic over time. Crush them to save space in the bag.',
    tray: 'Foil trays tear into sharp pieces and the food smell attracts animals. Let them cool, then pack them.',
    coal: 'Coals go in the bag only when they are cold to the touch. You will confirm the fire at the final sweep.',
    food: 'Food scraps draw animals to the camp, and to any plastic nearby. Bag them too.',
    butt: 'Cigarette filters are plastic. Small, but worth picking up.'
  };
  const AREA_TIP = {
    tent: 'Lift the mats and look where the tent pegs were. Small things hide in the sand here.',
    cooking: 'Look for foil, caps and food scraps. Coals must be cold to the touch before they go in a bag.',
    ground: 'Walk the slopes and car tracks you can see from camp. This is where animals pass.',
    perimeter: 'Walk the edge of the camp, downwind first. Light plastic ends up here.'
  };

  function say(ctx) {
    ctx = ctx || {};
    const insp = ctx.insp || null;
    // 1) Real safety hazards always come first (only in the checkout).
    if (ctx.view === 'check' && insp) {
      if (insp.fire === 'burning') return { mood: 'alert', key: 'fire', text: 'Safety first: the fire or coals are still hot. ' + CFG.safety.find(s => s.id === 'fire').advice };
      if (insp.canister === 'damaged') return { mood: 'alert', key: 'canister', text: 'Safety first: a damaged or leaking gas canister is still at the site. ' + CFG.safety.find(s => s.id === 'canister').advice };
    }
    const tr = (k, en) => (ctx.T ? ctx.T(k) : en);
    // 2) Result of a finished inspection.
    if (ctx.view === 'check' && ctx.step === 4 && insp && insp.status) {
      if (insp.status === 'complete' && insp.mode === 'quick') return { mood: 'happy', key: 'done-quick', text: tr('raml_quickDone', 'Quick Check done: nothing left recorded. Next time, try the Full Guardian Mission: the wind and the ground under your gear hide things.') };
      if (insp.status === 'complete') {
        return (insp.itemsBefore || 0) === 0
          ? { mood: 'proud', key: 'done-clean', text: 'You checked every area and found the camp clean. Leaving it that way matters just as much. Thank you, Desert Guardian.' }
          : { mood: 'proud', key: 'done', text: 'Thank you for a complete, honest inspection. Nothing left recorded on the sand. Leave only footprints.' };
      }
      if (insp.status === 'waste_remains') {
        const rem = insp.remaining || [];
        if (!rem.length) return { mood: 'think', key: 'remains-safety', text: 'Deal with the safety hazard first, then run the final sweep again.' };
        const n = rem.reduce((a, r) => a + r.count, 0);
        return { mood: 'think', key: 'remains', text: `Almost there. ${n} item${n === 1 ? '' : 's'} still recorded. Start with the ${catName(rem[0].id)}: it carries the highest hazard weight.` };
      }
      return { mood: 'think', key: 'incomplete', text: 'Some evidence is missing, so this can’t count as a finished mission. Start a new mission when you can add every photo.' };
    }
    // 3) Reaction to the last thing the user recorded.
    if (ctx.view === 'check' && ctx.event && ctx.event.type === 'line' && ctx.event.textKey) return { mood: ctx.event.mood || 'think', key: ctx.event.key, text: tr(ctx.event.textKey, ctx.event.en || ctx.event.textKey) };
    if (ctx.view === 'check' && ctx.event && ctx.event.cat) {
      if (ctx.event.type === 'add' && ON_ADD[ctx.event.cat]) return { mood: 'think', key: 'add-' + ctx.event.cat, text: ON_ADD[ctx.event.cat] };
      if (ctx.event.type === 'cleared') return { mood: 'happy', key: 'cleared-' + ctx.event.cat, text: `No ${catName(ctx.event.cat)} left on the sand. Nice work.` };
    }
    // 4) Mission map guidance (step 2).
    if (ctx.view === 'check' && ctx.step === 2 && insp) {
      if (ctx.activeArea && AREA_TIP[ctx.activeArea]) return { mood: 'think', key: 'area-' + ctx.activeArea, text: AREA_TIP[ctx.activeArea] };
      const miss = DGL.missingAreas(insp);
      if (!miss.length && insp.mode === 'full') {
        if (!DGL.stageState(insp, 'fifth')) return { mood: 'think', key: 'fifth-wait', text: tr('w_raml', 'Wait! We checked where you camped. But did we check where the wind might have taken your rubbish?') };
        if (!DGL.stageState(insp, 'lift')) return { mood: 'think', key: 'lift', text: tr('lift_raml', 'You checked around your camp. Now let’s check what was underneath it.') };
        return { mood: 'happy', key: 'stages-done', text: tr('raml_stagesDone', 'Every stop is checked, even the wind and the ground under your gear. Time for the final sweep.') };
      }
      if (!miss.length) return { mood: 'happy', key: 'areas-done', text: 'All four areas checked. Time for the final sweep and the after photo.' };
      const next = miss[0];
      return { mood: 'happy', key: 'areas-left', text: `${miss.length} of ${CFG.areas.length} area${miss.length === 1 ? '' : 's'} left. Next stop: ${next.mission}, the ${next.en.toLowerCase()}.` };
    }
    // 5) Fresh wind forecast (never from a stale forecast).
    const windy = ctx.wind && !ctx.wind.stale && (ctx.wind.level === 'strong' || ctx.wind.level === 'moderate');
    if (windy && (ctx.view === 'home' || (ctx.view === 'check' && (ctx.step === 1 || ctx.step === 3)))) {
      return ctx.wind.level === 'strong'
        ? { mood: 'think', key: 'wind-strong', text: 'Strong gusts are forecast. Tie rubbish in closed bags and keep them inside the car, so the wind can’t scatter them.' }
        : { mood: 'think', key: 'wind-moderate', text: 'Gusty enough to move light plastic today. Keep bags tied and inside the car or a closed box.' };
    }
    // 6) Defaults per screen.
    if (ctx.view === 'check' && ctx.step === 1) return { mood: 'happy', key: 'step1', text: 'Take one wide photo of the whole camp, then count what you see. An honest count matters more than a big one.' };
    if (ctx.view === 'check' && ctx.step === 3 && insp) {
      const n = DGL.totalItems(insp.after);
      return n > 0
        ? { mood: 'think', key: 'step3-left', text: `${n} item${n === 1 ? '' : 's'} still recorded. Lower a count only when that item is really in your bag.` }
        : { mood: 'happy', key: 'step3-zero', text: 'Nothing left recorded. Take the after photo from the same spot as before, and answer the safety questions.' };
    }
    if (ctx.view === 'reports') return { mood: 'think', key: 'reports', text: 'Found waste you couldn’t carry? Note where it is. It stays on this phone; nobody is alerted automatically.' };
    if (ctx.view === 'history') return { mood: 'happy', key: 'history', text: 'Your journey is saved on this phone only. Every finished inspection counts, clean camps included.' };
    if (ctx.hasDraft) return { mood: 'happy', key: 'draft', text: 'You have an unfinished mission. Pick up where you left off.' };
    return { mood: 'happy', key: 'home', text: 'Let’s protect our desert home together.' };
  }

  const api = { say, ON_ADD, AREA_TIP };
  if (typeof module !== 'undefined') module.exports = api; else root.DGRaml = api;
})(typeof window !== 'undefined' ? window : globalThis);
