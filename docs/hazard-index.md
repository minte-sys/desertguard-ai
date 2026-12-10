# Camel Hazard Index (CHI)

## What it is
A transparent, **provisional, literature-informed prioritisation tool**: a score that says how hazardous the waste recorded at one campsite is to camels and other wildlife. It exists to compare the **same campsite before and after cleanup**, not to compare campsites or to predict harm.

```
CHI = Σ (count of items in a category × provisional hazard weight of that category)
```

- The CHI is **raw and uncapped**: 60 plastic bags give 600. The round gauge in the app stops at 100 for display only; every stored and exported number is the raw value.
- Item counts are shown **separately** from the CHI, because 20 cigarette butts (CHI 40) and 4 plastic bags (CHI 40) are very different cleanups.
- Reduction is reported both ways: absolute (`before − after`) and percentage (`(before − after) / before × 100`, 2 decimals).
- Counts must be finite, non-negative whole numbers. Anything else makes the inspection incomplete.

### Percentage rules (tested in `tests/logic.test.js`)
| CHI before | CHI after | Shown |
|---:|---:|---|
| 200 | 100 | 50% reduction |
| 50 | 0 | 100% reduction |
| 0 | 0 | n/a (nothing to reduce) |
| 10 | 20 | −100% (waste **increased**) |
| 0 | 10 | n/a, **new waste recorded** |

### Acceptance example (tested in unit and browser tests)
Before: 165 CHI from 28 items. After: 19 CHI from 4 items. Reduction 146 points, **88.48%**. Result: **not successful**, because 4 items are still on the ground. A high percentage never makes a checkout successful.

## Immediate safety hazards are separate
Hot coals or a fire still burning, and a damaged or leaking gas canister, are **not** added to the CHI. They are asked as separate questions, shown in their own "Immediate safety hazards" section with advice (call Civil Defence on 997 for a leaking canister or a fire you cannot put out), and they block a successful result on their own. An empty, intact can or canister is counted as ordinary waste.

## What it is not
- Not a probability of injury or death of any animal.
- Not scientifically validated. The **ordering** of categories is informed by published evidence (below); the **exact numbers** are a hackathon team's estimate and must be reviewed by a veterinarian, camel owners or an environmental specialist before any official use.

## Evidence behind the ordering
- Eriksen, M., Lusher, A., Nixon, M., & Wernery, U. (2021). *The plight of camels eating plastic waste.* Journal of Arid Environments, 185, 104374. https://doi.org/10.1016/j.jaridenv.2020.104374
  - Historical post-mortem study from the Central Veterinary Research Laboratory region (Dubai area): of more than 30,000 dromedaries examined since 2008, 300 had plastic masses (polybezoars), about 1% of those examined. Five analysed masses weighed 6.2–63.6 kg and were made mainly of **plastic bags and rope**.
  - This is **not** a current death rate for Liwa or Al Dhafra, and the study does not say campers were the source of the plastic. It is the reason bags and rope carry the highest weight.
- Glass, metal, pegs and coals are weighted for **injury and burn** risk, which is common sense rather than a measured rate.

## Weights (config/hazard-weights.js, version 0.3.0)

| Category | Weight | Why | Limitation |
|---|---:|---|---|
| Plastic bag / film | 10 | Main polybezoar material (Eriksen et al. 2021) | Provisional maximum |
| Rope, string, netting | 10 | Named with bags as main material; entanglement | Length not recorded |
| Glass bottle or shards | 8 | Cuts; hidden by sand | Not from the camel study |
| Food wrapper / snack packet | 7 | Thin plastic that smells of food | Size not recorded |
| Styrofoam plate / cup | 6 | Breaks into light, edible pieces | Provisional |
| Bottle cap / small plastic | 6 | Small enough to swallow | Provisional |
| Tent peg, wire, nail | 6 | Puncture injury | Provisional |
| Can or empty gas canister | 6 | Sharp edges | A damaged canister is a separate safety question |
| Plastic bottle / water gallon | 5 | Fragments over time | Provisional |
| Disposable BBQ tray / foil | 5 | Food residue; sharp foil | Provisional |
| Charcoal / shisha coals (cold) | 4 | Ingestion; burns if still hot | Hot coals are a separate safety question |
| Food waste | 3 | Attracts animals to the site | Biodegradable |
| Cigarette butt | 2 | Plastic filter, toxic residue | Provisional |

## Success rule (not based on the CHI)
A checkout ends as **"No visible waste recorded in the submitted inspection"** only when **all** of these are true:
1. a "before" and an "after" photo were loaded successfully;
2. the user confirmed reviewing every category, before and after;
3. each of the four areas has its own photo, or is marked "not applicable" with a listed reason;
4. both safety questions were answered and no fire, hot coals or damaged canister remain;
5. all counts are valid whole numbers and **zero** items remain in **every** category.

Even then the result is **user-reported** with photo evidence. The app cannot independently verify a campsite.

A single remaining item of any kind, including one cigarette butt, gives "Waste still recorded" with cleanup advice. Missing evidence gives "Incomplete inspection". The old rule ("score ≤ 10 is clean") was removed because it let a plastic bag or rope stay on the sand.
