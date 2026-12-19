/*
 * DesertGuard AI: Camel Hazard Index (CHI) configuration.
 *
 * CHI = sum over categories of (count x provisional hazard weight). Raw, uncapped.
 *
 * IMPORTANT: these weights are PROVISIONAL expert estimates written for a hackathon
 * prototype. They are NOT scientifically validated and the CHI is NOT a probability
 * of injury or death to any animal. It is a transparent way to say "a plastic bag
 * left on the sand matters more than a cigarette butt" and to compare the same
 * campsite before and after cleanup. Review with a veterinarian or camel owners
 * before any operational use.
 *
 * Evidence behind the ordering (not behind the exact numbers):
 *  - Eriksen M., Lusher A., Nixon M., Wernery U. (2021). The plight of camels eating
 *    plastic waste. Journal of Arid Environments 185, 104374.
 *    https://doi.org/10.1016/j.jaridenv.2020.104374
 *    Historical post-mortem study: of >30,000 dromedaries examined in the region
 *    (around Dubai) since 2008, 300 (about 1% of those examined) had plastic masses
 *    (polybezoars), mainly plastic bags and rope. Five analysed masses weighed
 *    6.2-63.6 kg. This is NOT a current mortality rate for Liwa.
 *
 * Single source of truth: used by the app (browser) and by the tests (Node).
 */
const HAZARD_CONFIG = {
  version: '0.4.0',
  updated: '2026-12-15',
  categories: [
    { id: 'bag',    en: 'Plastic bag / film',          ar: 'كيس بلاستيك',   weight: 10, hazard: true,
      rationale: 'Plastic bags were the main material in camel polybezoars (Eriksen et al. 2021).',
      limitation: 'Weight of 10 is a provisional maximum, not a measured risk.' },
    { id: 'rope',   en: 'Rope, string, netting',       ar: 'حبال',           weight: 10, hazard: true,
      rationale: 'Rope was named with bags as a main polybezoar material (Eriksen et al. 2021); also an entanglement risk.',
      limitation: 'Length and material are not recorded; a short string and a long rope count the same.' },
    { id: 'glass',  en: 'Glass bottle or shards',      ar: 'زجاج',           weight: 8,  hazard: true,
      rationale: 'Cutting injury to animals and people; can be hidden by sand.',
      limitation: 'Not linked to the camel study; weight reflects injury potential only.' },
    { id: 'wrap',   en: 'Food wrapper / snack packet', ar: 'أغلفة طعام',     weight: 7,  hazard: true,
      rationale: 'Thin plastic that smells of food; animals are attracted to it.',
      limitation: 'Provisional; wrapper size is not recorded.' },
    { id: 'foam',   en: 'Styrofoam plate / cup',       ar: 'أطباق فلين',     weight: 6,  hazard: true,
      rationale: 'Breaks into light pieces that blow away and can be eaten.',
      limitation: 'Provisional.' },
    { id: 'cap',    en: 'Bottle cap / small plastic',  ar: 'أغطية',          weight: 6,  hazard: true,
      rationale: 'Small enough to be swallowed whole.',
      limitation: 'Provisional.' },
    { id: 'peg',    en: 'Tent peg, wire, nail',        ar: 'أوتاد وأسلاك',   weight: 6,  hazard: true,
      rationale: 'Puncture injury; often buried and forgotten.',
      limitation: 'Provisional.' },
    { id: 'can',    en: 'Can or empty gas canister',   ar: 'علب وأسطوانات',  weight: 6,  hazard: true,
      rationale: 'Sharp edges; swallowing and cut risk.',
      limitation: 'A damaged or leaking canister is an immediate safety hazard, asked separately; it is not scored here.' },
    { id: 'bottle', en: 'Plastic bottle / water gallon', ar: 'قوارير ماء',   weight: 5,  hazard: true,
      rationale: 'Bottle parts were listed among plastic items found; bottles fragment over time.',
      limitation: 'Provisional.' },
    { id: 'tray',   en: 'Disposable BBQ tray / foil',  ar: 'صواني شواء',     weight: 5,  hazard: true,
      rationale: 'Food residue attracts animals; foil tears into sharp pieces.',
      limitation: 'Provisional.' },
    { id: 'coal',   en: 'Charcoal / shisha coals',     ar: 'فحم',            weight: 4,  hazard: true,
      rationale: 'Burn risk while hot; ash and coals left on the surface.',
      limitation: 'Hot coals are an immediate safety hazard, asked separately (fire question); they are not scored here.' },
    { id: 'food',   en: 'Food waste',                  ar: 'بقايا طعام',     weight: 3,  hazard: false,
      rationale: 'Attracts animals to the site and to any plastic nearby.',
      limitation: 'Biodegradable, but still recorded as waste remaining.' },
    { id: 'butt',   en: 'Cigarette butt',              ar: 'أعقاب سجائر',    weight: 2,  hazard: true,
      rationale: 'Plastic filters with toxic residues; small.',
      limitation: 'Provisional.' }
  ],
  // Immediate safety hazards: answered separately and NEVER folded into the weighted CHI.
  // Any of these blocks a successful checkout until it is dealt with.
  safety: [
    { id: 'fire', en: 'Fire, hot coals or embers', options: { none: 'We did not light a fire', out: 'Fire is out, coals cold to the touch and bagged', burning: 'Fire, coals or embers still hot' }, hazardValue: 'burning',
      advice: 'Put the fire out with sand and water, wait until coals are cold to the touch, then bag them and take them away. Never bury hot coals.' },
    { id: 'canister', en: 'Damaged or leaking gas canister', options: { none: 'No gas canister used', safe: 'All gas canisters packed, none damaged', damaged: 'A damaged or leaking canister is still at the site' }, hazardValue: 'damaged',
      advice: 'Do not touch, move or transport it, and never puncture or burn it. Move everyone away, upwind, and keep all flames, cigarettes and engines away from it. If you suspect a leak, call Civil Defence on 997 from a safe distance.' }
  ],
  // Guided inspection areas (user-defined zones; completing them does NOT prove full coverage).
  // Each area needs a photo, or "not applicable" with one of these reasons.
  areaNaReasons: ['Not used at this camp', 'Could not photograph safely (dark, wind, people in view)', 'Same view as another area photo'],
  areas: [
    { id: 'tent',      en: 'Tent and seating area',   mission: 'Camp Explorer',      hint: 'Under mats, around chairs and tent pegs.',
      lookFor: ['bag', 'wrap', 'cap', 'butt', 'peg', 'rope', 'bottle'] },
    { id: 'cooking',   en: 'Cooking and barbecue area', mission: 'Fire Guardian',    hint: 'Coals, foil, trays, caps and food scraps.',
      lookFor: ['coal', 'tray', 'food', 'cap', 'can', 'glass', 'foam'] },
    { id: 'ground',    en: 'Surrounding ground',      mission: 'Wildlife Protector', hint: 'Dune slopes and car tracks within sight of the camp.',
      lookFor: ['bag', 'rope', 'glass', 'bottle', 'can', 'wrap'] },
    { id: 'perimeter', en: 'Campsite perimeter',      mission: 'Dune Explorer',      hint: 'Walk the edge where wind pushes light rubbish.',
      lookFor: ['bag', 'wrap', 'foam', 'bottle', 'butt'] }
  ],
  // Provisional wind levels for gusts (km/h). Loosely aligned to the Beaufort scale
  // (Beaufort 6 "strong breeze" starts near 39 km/h). NOT validated for litter movement.
  wind: { moderateGustKmh: 20, strongGustKmh: 40, staleAfterHours: 3 },
  // Tal Moreeb (Liwa) forecast point. Corrected 19 Dec 2026 (was 23.00, 54.06, which is ~30 km east).
  forecastPoint: { lat: 22.9805, lon: 53.7866, name: 'Tal Moreeb, Liwa (22.98 N, 53.79 E)' },
  // v0.7 extra inspection stages. Light items move with wind; these are searched downwind.
  fifthStop: { lookFor: ['bag', 'wrap', 'foam', 'bottle', 'cap', 'butt'],
    skipReasons: ['Wind was calm today', 'Downwind is a road, fence or unsafe ground', 'Could not search safely (dark, terrain, traffic)', 'Already searched as part of another stop'] },
  lastLift: { items: [
      { id: 'mat', en: 'Picnic mat or rug' }, { id: 'chairs', en: 'Camping chairs' }, { id: 'cooler', en: 'Cooler box' },
      { id: 'tent', en: 'Tent floor' }, { id: 'boxes', en: 'Equipment boxes' }],
    lookFor: ['cap', 'wrap', 'butt', 'peg', 'bag', 'food'] },
  // Categories the general-purpose AI model cannot detect (it only knows bottle, cup, wine glass and some foods).
  aiBlindSpots: ['bag', 'rope', 'cap', 'wrap', 'foam', 'butt', 'peg', 'glass'],
  eyesLookFor: ['bag', 'rope', 'glass', 'wrap', 'cap', 'bottle'],
  eyesResolutions: ['picked', 'still', 'same'],
  // Provisional photo checks (advisory warnings only, never blocking).
  photo: { darkMean: 40, brightMean: 225, blurVariance: 60, sceneHashMaxDistance: 24 },
  location: { decimals: 2 } // about 1 km
};
if (typeof module !== 'undefined') module.exports = HAZARD_CONFIG;
