# DesertGuard

**A wildlife-focused, evidence-aware environmental checkout for remote desert campsites in Al Dhafra.**

Before a group leaves a desert camp, DesertGuard walks them through a short checkout on their phone: a before photo, a photo of each of four areas, an after photo, and an honest count of what is still on the sand. Items are weighted by how dangerous they are to camels and other wildlife (the **Camel Hazard Index**, a provisional prioritisation tool). Hot coals and damaged gas canisters are asked separately as immediate safety hazards. The result is a self-reported **Campsite Cleanup Record** only when no waste is left and no safety hazard remains. It works with no signal.

Tatweer Hackathon Edition 2 · Track 1: Environment · solo builder · Al Dhafra, UAE

- **Try it:** https://minte-sys.github.io/desertguard-ai/ (works on a phone; data stays on the device)
- **Status (19 Dec 2026, v0.8):** working prototype. 57 unit tests, 109 browser tests (59 + 28 + 22 new) and 16 layout checks passed on 19 Dec. **Tested by 2 real people on 15 Dec at simulated campsites: see [docs/user-testing-15dec.md](docs/user-testing-15dec.md).** Not yet tested at a real desert camp, with the real AI model or with the live forecast.
- **Design:** "Leave only footprints." A family walks a four-stop *Desert Guardian mission* around their camp with **Raml**, an original camel companion, and finishes with a **Desert Legacy Card**. Design system: [docs/design-system.md](docs/design-system.md). Screenshots: [docs/screenshots/](docs/screenshots/).


## How to try it (judges: about 5 minutes)
**Fast tour of the new v0.7 features:**
- On the home screen tap **Can you spot what others miss?** An 8-second game: tap the rubbish hidden in a desert scene, see what you missed and why it matters, learn a better way to search, and play round 2. It is practice only and never counts as cleanup impact.
- Tap **Begin your desert mission** and keep **Full Guardian Mission** selected (or try **Quick Check** to see that it skips the stops and gives no Legacy Card).
- After the before photo, try **Find objects with AI (beta)**, then the **"What AI may have missed"** checklist. Tap your before photo in **Wildlife Hazard View** to mark rubbish (red = highest hazard) and tap a marker to see why it matters.
- Finish the four stops (for a demo, "not applicable" with a reason is fine). Raml interrupts: **"Wait! … did we check where the wind might have taken your rubbish?"** The map zooms out to a downwind search area. Pick the wind direction if there's no forecast, then search or skip with a reason. Then **The Last Lift**: lift each packed item to check underneath.
- In the final sweep, try **Second Pair of Eyes**: hand the phone to someone else; your answers are hidden while they count. Differences have to be decided before you can finish.
- Tap **العربية** in the header to see the new features in Arabic, right to left.

**The basic mission:**
1. Open https://minte-sys.github.io/desertguard-ai/ on a phone. Read Raml's short briefing, or skip it.
2. Tap **Begin your desert mission** and take a **before photo** of a spot with a few everyday items (for example a bottle, a cap and a bag). Count them with the + buttons.
3. Clear the **four stops** on the mission map. Each stop needs a photo, or "not applicable" with a reason.
4. Pick up some of the items. Take the **after photo**: tap **Line up with the camera guide** to see your before photo faintly over the camera. Lower the counts and answer the two safety questions.
5. See the result. If you leave something behind, you get "cleanup not finished" and Raml tells you what to pick up first. If you clear everything, you get the Desert Legacy Card.

## New in v0.8 (19 Dec): the desert comes alive
A visual and interaction pass on top of v0.7. Nothing about the rules, the hazard weights or the saved data changed.
- **Raml, a living companion:** redrawn with natural camel proportions. He blinks, breathes, flicks his ears, walks with a real four-legged gait, looks at what you are doing, shows concern when you record a plastic bag or rope, gets curious at the downwind search, and kneels to rest if you leave the phone alone. He reacts to your actions, not to a loop.
- **A layered Liwa desert:** dunes with lit and shaded faces, a ghaf tree and shrubs, a real-looking camp (goat-hair tent, dome tent, 4x4, fire ring, tyre tracks), depth and parallax, and sand that drifts with the forecast wind. No mountains, because Liwa has none. All original SVG.
- **Time of day by UAE time:** morning, afternoon, sunset, and night with stars, moon and a lit tent. A clearly labelled preview lets you see the other lights; it never changes any mission time.
- **Interactive map:** tap a stop and Raml walks there before the task opens. Finished routes keep footprints, the next stop is highlighted, and the map zooms out for the downwind search.
- **Before/after slider:** drag, swipe or use the arrow keys to compare your two photos, exactly as taken, with the recorded items and Camel Hazard Index under them.
- **Illustrated replay (about 12 s):** retraces your stops, counts, extra finds and CHI change from the saved record, then Raml looks out over the dunes. Labelled as an illustration, not evidence. Skip and Replay buttons.
- **Completion:** when, and only when, the Legacy Card conditions are met, the camera drifts across the dunes, Raml walks to the horizon leaving footprints, and the words appear: *"You came as a visitor. You left as a guardian."* If something is missing, you get clear next steps instead.
- **Responsive redesign:** desktop gets a side navigation rail, the art beside the words, and the mission map beside each stop's task. Phones keep large targets and stronger text contrast. Arabic works right to left everywhere.
- **Performance and accessibility:** still offline, no new libraries. Animation pauses when the tab is hidden, and with "reduce motion" the replay and finale show their final frame and the full text at once.

## New in v0.7 (19 Dec): the Full Guardian Mission
Added on top of v0.6 without changing the hazard weights or the evidence rules. Every new number comes from what the user tapped.
- **Forgotten Object Challenge:** 8-second spot-the-rubbish game on 3 original desert scenes (SVG, swappable for real photos). Results show items found, % of hazard weight found and high-priority misses, then a search strategy and round 2. Keyboard and untimed play. Never saved and never counted as impact.
- **The invisible fifth stop:** after the four stops, a downwind search. Uses the Open-Meteo hourly `wind_direction_10m` for Tal Moreeb (22.98 N, 53.79 E) at the current hour, shows where wind comes FROM and where light rubbish goes TOWARD, with a compass, arrow and moving sand on the map. Manual direction picker and "I can't tell"; old saved forecasts are marked as possibly out of date; optional forecast for your own rounded location after you ask for it. Safety note: stay within sight of camp, never walk onto roads or unsafe ground. It is a suggested search area, not a prediction. Search it, or skip with a reason.
- **The Last Lift:** check under the mat, chairs, cooler, tent floor and boxes (or mark "not used"), with undo.
- **Found later, never double counted:** items found at these stages are recorded separately ("picked up" or "still there"). The CHI reduction uses only the first count, so later finds never inflate it. Anything still there keeps the result at "cleanup not finished".
- **AI Blind Spot Mode:** A. accept, reject or correct each AI suggestion (it raises a count to at least that number, never adds twice). B. a checklist of what the model can't see (bags, rope, caps, wrappers, foam, filters, pegs, glass) with "I found more". Works the same when the model fails or is declined. The record counts suggested, accepted, rejected, corrected and human-added. No accuracy claims.
- **Wildlife Hazard View:** tap the before photo to place markers (move, change, delete, undo; stored as 0-1 coordinates), coloured red/amber/yellow by hazard weight, "why it matters" for each, an accessible list, a before/after slider and item-based vs hazard-weighted progress. A count can never drop below its markers. Not a model of how camels see.
- **Second Pair of Eyes:** a second person counts while the first person's answers are hidden. The two are compared, never added; every difference must be decided ("picked it up now", "still there", "same item / not rubbish"). Solo option for people camping alone. The record says single-person or checked by a second person.
- **Quick Check vs Full Guardian Mission:** a Quick Check (photos, counts, safety) gives a "Quick Check record" only: no Legacy Card, no badges. Missions saved before v0.7 keep their four-stop rules.
- **Arabic and right-to-left** for all the new features (header button; not yet checked by a native speaker). New badges: Wind watcher, Second pair of eyes. CSV export has the new columns.

## Changes since Milestone 3 (15 Dec)
What the 15 Dec test showed me ([record](docs/user-testing-15dec.md)), and what I changed:

| What I saw on 15 Dec | What I changed (v0.6, 19 Dec) |
|---|---|
| Tester 2's after photo was taken lower and closer than the before photo, so the app warned that the two photos looked quite different. Lining up by memory is hard. | **Camera line-up guide:** the after photo can now be taken through a live camera view with the before photo laid faintly on top (strength slider). The saved photo is the camera picture only, and the same quality and similarity checks still run. If the camera is refused, the normal photo button still works. |
| A review of the build found that the gas-canister advice told campers they could take a damaged canister away. That is unsafe. | **Safety fix (v0.5.1):** for a damaged or leaking canister, the app now says: don't touch, move or transport it, move everyone away upwind, and call Civil Defence on 997 from a safe distance. A test fails if the advice ever mentions driving it away again. |
| Tester 2's only feedback was "It worked fine", which doesn't tell me much. | Future tests will end with "What confused you?" and "What would you change?" |

What stayed the same on purpose: the result still refuses to reward a half cleanup. In the test, 2 items were left, so the app said "cleanup not finished", not "success".

---

## 1. Problem
Campers in the Liwa and Tal Moreeb dunes sometimes leave plastic bags, rope, wrappers, glass, coals and bottle caps behind, or leave bags that wind tears open. Camels and other animals eat or step on them. Cleanup today runs on trust: nobody checks what is actually left on the sand when a group drives away.

## 2. Evidence for the problem
- **Camel plastic study (historical):** Eriksen, Lusher, Nixon & Wernery (2021), *The plight of camels eating plastic waste*, Journal of Arid Environments 185, 104374 ([doi](https://doi.org/10.1016/j.jaridenv.2020.104374)). In post-mortems of more than 30,000 dromedaries in the Dubai area since 2008, about 300 (≈1%) had plastic masses in the stomach, made mainly of **plastic bags and rope**. This is a historical study, not a current Liwa rate, and it does not say campers were the source.
- **Scale:** Liwa International Festival at Tal Moreeb runs 11 Dec 2026 to 2 Jan 2027; the previous edition reported 700,000+ visitors in 23 days ([Khaleej Times](https://www.khaleejtimes.com/travel/uae-attractions/abu-dhabi-liwa-international-festival-2026-start-official-app)).
- **Local evidence still needed:** counts from a real Al Dhafra campsite. The 15 Dec tests used simulated campsites ([record](docs/user-testing-15dec.md)).

## 3. Who it is for
- **Primary:** families and groups camping in Al Dhafra deserts, at the moment they pack up.
- **Secondary (possible, not agreed):** camp operators and gear-rental shops who want a departure check, volunteer clean-up groups, festival camping organisers.
- **Who benefits:** camels and wildlife, camel owners, and crews who clean up after the season.

## 4. The solution in one minute
1. **Before photo** of the campsite and a reviewed count of items by category.
2. **Check four areas**: tent and seating, cooking and barbecue, perimeter, surrounding ground. Each needs its own photo, or "not applicable" with a reason from a list.
3. **After photo**, updated counts, and two safety questions: is the fire fully out, and is any gas canister damaged?
4. **Result**: one of three honest outcomes:
   - **"No visible waste recorded in the submitted inspection"** (all evidence present, zero items left, no safety hazard) → Campsite Cleanup Record (self-reported, not an official certificate).
   - **"Waste still recorded: cleanup not finished"** → shows what is left, highest hazard first, with advice.
   - **"Incomplete inspection: evidence missing"** → lists what is missing.

## 5. Camel Hazard Index (CHI)
`CHI = Σ (count of items in a category × that category's weight)`. Raw, not capped. The app shows CHI before and after, the absolute drop, the percentage drop ("n/a" when "before" is 0; negative when waste increased), and item counts separately. Example: 165 → 19 CHI and 28 → 4 items is an 88.48% reduction but **not** a success, because 4 items remain. Counts must be whole numbers ≥ 0.
Weights (provisional): plastic bag 10, rope 10, glass 8, food wrapper 7, foam 6, bottle cap 6, tent peg/wire 6, can or empty gas canister 6, plastic bottle 5, BBQ tray 5, coals 4, food waste 3, cigarette butt 2. Rationale and limitations for each: [docs/hazard-index.md](docs/hazard-index.md).

## 6. What works now (implemented and tested with automated tests)
- Guided four-step checkout with mandatory before, area and after photos (or listed not-applicable reasons) and load-failure handling.
- Category review confirmation before moving on.
- CHI raw, absolute and percentage reduction, item counts.
- Three-way outcome with reasons and advice; immediate safety hazards shown separately.
- Result separates **user-reported inspection**, **photo evidence**, **AI assistance** and **independent verification (none)**.
- Photo-quality warnings (dark, bright, blurry, scene looks different). Advisory only.
- Campsite Cleanup Record image (photos, CHI, counts, time, rounded location, status), downloadable or shareable only after the photos have loaded **and** a privacy check is ticked.
- Local history on the phone; delete one record or all; CSV export that excludes demo records unless you ask for them.
- Unattended-waste notes (a bag that could not be carried out), requiring a location; shareable by WhatsApp. They are **local records on this phone, not cleanup requests**; nothing is sent to any authority.
- Wind card: forecast speed and gusts, place, time, live or saved; a stale forecast gives only general advice.
- Works offline after the first visit (tested).

## 7. Status of each part
| Status | What |
|---|---|
| **Implemented and tested** (automated, 10 Dec) | Everything in section 6 |
| **Implemented, not tested** | Real AI suggestions (model CDN blocked in the build environment); live forecast (API blocked); real phones |
| **Partial** | Photo-quality checks (provisional thresholds); AI covers only bottles, cups, glasses and some foods |
| **Needs a partnership** | A camp operator, festival or volunteer group using the record |
| **Planned** | Test at a real desert camp; single-photo vs guided comparison; labelled desert photos; Arabic interface |

See [docs/PLAN.md](docs/PLAN.md).

## 8. What is different from existing solutions
Litter apps count what people pick up; bag-return schemes count bags handed in; AI detectors count objects equally. DesertGuard checks **what is still on the sand at departure**, weights it by **hazard to camels**, enforces **evidence rules**, and works **offline**. Honest overlaps (e.g. a Boomtown festival clean-campsite photo proposal, cleaning-proof apps, UAE cleanup campaigns) are listed with source statuses in [docs/existing-solutions.md](docs/existing-solutions.md). We do not claim global uniqueness.

## 9. AI: what it does and does not do
- Counting is **manual by default**. An optional "Suggest with AI" button runs COCO-SSD (TensorFlow.js, Apache-2.0) **on the phone**. It can only spot **bottles, cups, wine glasses and some foods**; it cannot tell plastic from glass and cannot see plastic bags, rope, wrappers, caps, cans or coals.
- The first use needs signal to download the model; after that it can run offline.
- You confirm every suggestion: each group defaults to "Not litter / ignore", and AI can only add to counts, never lower them.
- **Accuracy has not been measured yet.** Plan and licences: [docs/ai-plan.md](docs/ai-plan.md).

## 10. Wind and prevention
Uses the free Open-Meteo forecast (no key) for one point near Tal Moreeb. Shows speed and gusts in km/h, time, and whether it is live or saved. Provisional gust thresholds (20 and 40 km/h) trigger stronger advice to close, tie and weigh down bags. It never says conditions are "safe".

## 11. Privacy and data
- No account, no name, no server. Everything is stored in the phone's browser (IndexedDB).
- Location is optional, asked with consent, and rounded to about 1 km. If GPS fails, the user can type a place. The app never invents coordinates.
- Photos stay on the phone unless the user downloads or shares the record.

## 12. Architecture
Static HTML, CSS and JavaScript on GitHub Pages; service worker for offline use; IndexedDB storage; pure rule functions in `js/logic.js`; weights in `config/hazard-weights.js`. Diagrams: [docs/architecture.md](docs/architecture.md).

```
index.html  css/app.css  config/hazard-weights.js  fonts/ (self-hosted, OFL)
js/logic.js (rules)  js/store.js (IndexedDB)  js/detect.js (optional AI)  js/app.js (UI)
js/art.js (original SVG: Raml, logo, landscape, mission map, icons)
js/raml.js (Raml's rule-based tips, pure)  js/legacy.js (Desert Legacy Card data + drawing)
sw.js  manifest.webmanifest  tests/  docs/
```
UI rule: no screen decides an outcome. Mission markers, Raml and the Legacy Card all read `DG.areaState`, `DG.evaluate`, `DG.chi` and `DG.reduction`; nothing is calculated twice.

## 13. Run it locally and deploy
```
python3 -m http.server 8000     # then open http://localhost:8000
```
Deploy: push to GitHub → Settings → Pages → Branch `main`, folder `/ (root)`. Keep the `.nojekyll` file and the `fonts/` folder. After an update, phones that already have the app pick up the new version on their next visit with signal (the service worker cache name changes to `desertguard-v7`); reload once if an old screen still shows. The app must be served over HTTPS (GitHub Pages does this) for the offline mode and location to work.

## 14. Testing
Run on 19 Dec 2026 (Node 22, headless Chrome):
- `node --test tests/logic.test.js tests/raml.test.js tests/guardian.test.js tests/visual.test.js` → 57 passed, 0 failed (24 + 13 + 15 + 5 new).
- `node tests/visual-browser.mjs` (port 8768) → 22 passed, 0 failed: light preview never changes timestamps, Raml's reactions and rest, walk-to-stop, footprints, slider (keyboard and drag, photos untouched), replay built only from the record, finale only when eligible, Arabic, reduced motion, pause when hidden.
- `node tests/browser-acceptance.mjs` (port 8765) → 59 passed, 0 failed. These cover the four-stop rules.
- `node tests/guardian-browser.mjs` (port 8767) → 28 passed, 0 failed: challenge, mission choice, fifth stop, Last Lift, found-later counts, AI blind spots, hazard view, second pair of eyes, record and CSV, Arabic.
- `node tests/screenshots.mjs` (port 8766) → 16 passed (no overflow at 320/360/375/390/768/1024/1280/1440 px in English and at 320/360/390/768/1024/1440 px in Arabic, touch targets ≥ 44 px, no JS errors) and writes `docs/screenshots/`.
- User test 15 Dec (simulated campsites, real iPhone): [docs/user-testing-15dec.md](docs/user-testing-15dec.md).
- Not tested: real AI accuracy, live forecast, a real desert camp. Details: [docs/testing.md](docs/testing.md).

## 15. Limitations
Self-reported counts, provisional weights, AI untested on real photos, phone-only storage, one forecast point, no independent verification. Full list: [docs/limitations.md](docs/limitations.md).

## 16. Roadmap
Phase 1 (10 Dec) done · Phase 2 (15 Dec) real users and photo accuracy · Phase 3 (19 Dec) final MVP. See [docs/PLAN.md](docs/PLAN.md). Sustainability: [docs/sustainability.md](docs/sustainability.md).

## 17. AI tools used in building this
- **Claude (Anthropic)** helped write and test code and documentation, at my direction. I reviewed and committed every change myself.
- **ChatGPT** helped draft the Check-in 1 problem statements.
- **COCO-SSD / TensorFlow.js** is the optional in-app model.
All research claims were checked against the linked sources; anything not verified is marked as such.

## 18. Licence and credits
MIT licence (see [LICENSE](LICENSE)). TensorFlow.js and COCO-SSD: Apache-2.0. Forecast data: Open-Meteo (CC BY 4.0). Camel study: Eriksen et al. 2021.
