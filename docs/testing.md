# Testing and evaluation

## Run of 19 Dec 2026 (v1.0 release candidate)
Headless Chrome, Node 22, suites run one at a time.
- Unit: 57 passed, 0 failed.
- `tests/arabic-coverage.mjs` (new): 14 passed, 0 failed. It found two real bugs that are now fixed: in Arabic the "not applicable" reason was saved as the translated text and did not count, and the canvas images were laid out right to left, pushing numbers off the edge.
- `tests/visual-browser.mjs`: 22 passed. `tests/browser-acceptance.mjs`: 59 passed. `tests/guardian-browser.mjs`: 28 passed. `tests/screenshots.mjs`: 18 passed (adds 430 px).
- One acceptance run had 11 failures while another browser suite was running at the same time on the same machine (timing). Run alone, the same code passed 59/59. Suites share nothing but CPU; run them one at a time.
- Manual audit: a script walked every screen in Arabic and listed visible English. 392 strings before, 0 after (allowed: DesertGuard, Open-Meteo, GPS, CSV, MIT, COCO-SSD, study names, references).
- Not tested: real phones (iPhone Safari, Android Chrome) with v1.0, live forecast, real AI model, a real camp, native-speaker review of the Arabic.

## Run of 19 Dec 2026 (v0.8 visual transformation)
Headless Chrome, Node 22. All suites run one after another (they share the browser debugging port).
- Unit: `node --test tests/logic.test.js tests/raml.test.js tests/guardian.test.js tests/visual.test.js` → 57 passed (5 new: UAE time-of-day boundaries, scene content per light).
- `node tests/visual-browser.mjs` → 22 passed (new): scene light and preview, preview never changes timestamps, pause when hidden, Raml's parts, concern and rest, next-stop highlight and walk-to-stop, footprints only on finished routes, slider keyboard and drag with untouched photos and real counts, replay beats built from the record, Skip/Replay/Close and focus return, finale only for an eligible Full Guardian record, guidance for Quick Check and waste remaining, Arabic, reduced motion.
- `node tests/browser-acceptance.mjs` → 59 passed, `node tests/guardian-browser.mjs` → 28 passed (unchanged v0.7 features still work).
- `node tests/screenshots.mjs` → 16 passed: no sideways scrolling at 320 to 1440 px in English and Arabic, touch targets ≥ 44 px, no JS errors.
- Not covered: real phones (iPhone Safari, low-end Android), real AI model, live forecast.

## Run of 19 Dec 2026 (v0.7 Full Guardian Mission)
- Unit: `node --test tests/logic.test.js tests/raml.test.js tests/guardian.test.js` → 52 passed, 0 failed. New file tests/guardian.test.js (15): wind compass points incl. the 22.5° boundary, from/toward, current hour by UAE time, missing or out-of-range forecast, offline re-pick; finds never double count and never inflate the reduction; Quick/Full/standard levels; Last Lift and fifth stop rules (skip needs a reason); second check compared not added and unresolved blocks; challenge hit/score incl. duplicates and neighbours; AI summary only from user actions.
- Browser: `node tests/browser-acceptance.mjs` → 59 passed (four-stop rules, unchanged). `node tests/guardian-browser.mjs` → 28 passed, 0 failed.
- Layout: `node tests/screenshots.mjs` → 10 passed, incl. Arabic right-to-left at 320/390/1280 px. Screenshots 06b, 06c and 14–25 in docs/screenshots/.
- Not tested: real AI model (CDN blocked here; a labelled stub was used for accept/reject/correct), live forecast and "forecast for my location" (Open-Meteo blocked here), real phones, real users of the v0.7 features, native-speaker Arabic review.

## Run of 19 Dec 2026 (v0.6 camera line-up guide)

Same environment as before. Headless Chrome uses a fake camera (`--use-fake-device-for-media-stream`, test only).

| Suite | Command | Passed | Failed | Not run |
|---|---|---|---|---|
| Rule unit tests | `node --test tests/logic.test.js` | 24 | 0 | 0 |
| Raml, Legacy Card, badge and safety unit tests | `node --test tests/raml.test.js` | 13 | 0 | 0 |
| Browser acceptance (2 new guide tests) | `node tests/browser-acceptance.mjs` | 59 | 0 | 0 |
| Layout, touch targets, screenshots | `node tests/screenshots.mjs` | 7 | 0 | 0 |

The camera guide has **not** yet been tried on a real phone camera. Real-user test (15 Dec, simulated campsites): [user-testing-15dec.md](user-testing-15dec.md).

## Run of 15 Dec 2026 (v0.5 interaction pass)

Same environment as 13 Dec (Node.js v22.23.5, headless Chrome for Testing 158). Still **no real users, real phones, real AI model or live forecast** in these results.

| Suite | Command | Passed | Failed | Not run |
|---|---|---|---|---|
| Rule unit tests | `node --test tests/logic.test.js` | 24 | 0 | 0 |
| Raml, Legacy Card and badge unit tests | `node --test tests/raml.test.js` | 12 | 0 | 0 |
| Browser acceptance | `node tests/browser-acceptance.mjs` | 57 | 0 | 0 |
| Layout, touch targets, screenshots | `node tests/screenshots.mjs` | 7 | 0 | 0 |

First run of the browser suite: 56 passed, 1 failed. The failing check was "no console errors": Chrome logged a warning because the new vibration was called before any real tap (in a test, clicks are scripted). Fixed by vibrating only after the user has tapped the page; re-run: 57 passed.

```
PASS    App loads with no console errors
PASS    BRIEFING: first visit shows a 3-step mission briefing that can be finished and is not shown again  — Marhaba, I’m Raml. / Four stops, one honest checkout / Finish honestly, earn your Legacy Card
PASS    Forecast unavailable is stated clearly (network to Open-Meteo blocked in test env)  — Forecast unavailable right now. Whatever the wind, keep bags closed and inside y
PASS    Missing before photo prevents progression
PASS    A file that is not a valid image is rejected with a message
PASS    Valid before photo loads; categories must be confirmed as reviewed
PASS    AI model unavailable is handled gracefully and counts stay manual  — CDN blocked in this test environment, so real AI detection was NOT tested here
PASS    GPS failure does not invent coordinates  — Location permission was refused. You can type a place instead. (Location not set.)
PASS    Manual location is accepted and rounded
PASS    Large counts keep raw CHI (60 bags = 600, gauge capped only visually)
PASS    Each area needs a photo, or "not applicable" with a reason, before the after step
PASS    "After" counts start from "before" counts (conservative default)
PASS    Back, then forward again keeps the evidence already entered
PASS    Missing after photo prevents successful completion
PASS    Incomplete inspection can be saved only as "Incomplete" summary
PASS    Remaining plastic bag prevents successful checkout, with advice
PASS    Remaining glass or rope prevents successful checkout
PASS    ACCEPTANCE: reviewer example in the UI: CHI 165 -> 19, items 28 -> 4, 88.48%, not successful
PASS    Hot coals block a successful checkout even with zero waste, shown as a safety hazard
PASS    Damaged gas canister block a successful checkout even with zero waste, shown as a safety hazard
PASS    Complete checkout: all evidence + zero remaining => "No visible waste recorded"  — CHI 33 -> 0; download disabled while preparing: true
PASS    Evidence types are shown separately; no claim of independent verification
PASS    Saving or sharing needs the privacy check (faces, number plates)
PASS    Record image contains both photos and is enabled only when ready  — canvas data URL 397 KB
PASS    Inspection is saved locally and listed in History with honest state
PASS    A saved inspection (with its photos) can be deleted
PASS    Unfinished checkout can be resumed after reload; cancel discards it
PASS    Storage failure is reported, not silent
PASS    Service worker installed and controlling the page
PASS    Offline: page reload still loads the app
PASS    Offline: a full checkout can be completed and saved  — DG-MXOHXKY7-4683
PASS    Saved (stale) forecast is labelled out of date and gives no level-specific advice
PASS    Unattended-waste report needs a location and is never "sent"
PASS    Demo examples are marked DEMO and excluded from home totals
PASS    CSV export leaves out DEMO records unless explicitly included
PASS    AI text matches the model: classes listed, plastic/glass and litter limits stated
PASS    MISSION: markers start "not done"; the first stop is marked as the next stop
PASS    MISSION: a marker opens the real task for that area (photo input, "not applicable" with reason)
PASS    MISSION: "Stop complete" without evidence does NOT complete the stop
PASS    MISSION: "not applicable" without a reason does not complete the stop
PASS    MISSION: tapping every marker cannot unlock the final sweep
PASS    MISSION: a photo completes the stop, the marker turns "done" and progress updates
PASS    RAML: guidance names the next missing stop from the real state
PASS    RAML: reacts to a recorded plastic bag
PASS    RAML: hot coals show a safety warning, even when Raml is minimised
PASS    RAML: minimised state is remembered after reload; can be turned off in Journey
PASS    LEGACY: waste still recorded => no Legacy Card, only the summary
PASS    LEGACY: complete inspection => Legacy Card with facts identical to the record; scene matches counts  — Legacy Card for DG-MXOHY3BO-WWSB: 4 → 0 items, CHI 32 → 0
PASS    LEGACY: saving needs the privacy check and produces a PNG download  — 349 KB PNG
PASS    LEGACY: an already-clean camp (nothing recorded before) also earns the card
PASS    BADGES: earned only from finished missions; "Clean camp keeper" after the clean-camp mission  — First footprints, Clean camp keeper, Desert Guardian ×3
PASS    BRIEFING: can be replayed from the Journey screen and skipped
PASS    MAP: Raml waits at basecamp, then walks to the stop just completed
PASS    SCENE: tapping an item in the final-sweep scene lowers that count by exactly 1
PASS    Fonts are self-hosted and load from this site (no font CDN)
PASS    Offline: mission map, Raml and Legacy Card art need no network
PASS    No uncaught JavaScript errors during the whole run
57 passed, 0 failed, 0 not run
```

---

## Run of 13 Dec 2026 (v0.4 redesign)

Every result below was produced by running the command on 13 Dec 2026 in a Linux container: Node.js v22.23.5, Google Chrome for Testing 158.0.8127.88 (headless). **Nothing here was tested with real users, real phones, real desert photos, the real AI model or the live forecast.** jsDelivr (AI model) and Open-Meteo (forecast) are blocked in this environment; the wind card and Raml's wind tip were exercised with a saved forecast written into storage by the test.

| Suite | Command | Passed | Failed | Not run |
|---|---|---|---|---|
| Rule unit tests (unchanged) | `node --test tests/logic.test.js` | 24 | 0 | 0 |
| Raml + Legacy Card unit tests (new) | `node --test tests/raml.test.js` | 11 | 0 | 0 |
| Browser acceptance (36 original + 16 new) | `node tests/browser-acceptance.mjs` | 52 | 0 | 0 |
| Layout, touch targets, screenshots (new) | `node tests/screenshots.mjs` | 7 | 0 | 0 |

All 36 original browser tests passed on the redesigned interface without changing their assertions. One of my new tests first failed because I had written the wrong expected CHI (27 instead of 32 for 2 bags + 1 rope + 1 cigarette butt = 20 + 10 + 2); the app was right, the test was corrected.

### New unit tests
- Raml: home greeting by default
- Raml: hot coals give a serious safety warning that outranks everything else
- Raml: damaged canister is a safety warning
- Raml: reacts to a plastic bag and to rope with the wildlife hazard
- Raml: strong wind only from a fresh forecast, never from a stale one
- Raml: mission map names the next missing area from the real validation rule
- Raml: result messages follow the evaluated status
- Raml: "alert" mood is used only for real safety hazards
- Legacy Card: only a complete inspection is eligible
- Legacy Card: every fact matches the saved record
- Legacy Card: an already-clean camp gets positive recognition, not a zero score

### Browser acceptance output (13 Dec)
```
PASS    App loads with no console errors
PASS    Forecast unavailable is stated clearly (network to Open-Meteo blocked in test env)  — Forecast unavailable right now. Whatever the wind, keep bags closed and inside y
PASS    Missing before photo prevents progression
PASS    A file that is not a valid image is rejected with a message
PASS    Valid before photo loads; categories must be confirmed as reviewed
PASS    AI model unavailable is handled gracefully and counts stay manual  — CDN blocked in this test environment, so real AI detection was NOT tested here
PASS    GPS failure does not invent coordinates  — Location permission was refused. You can type a place instead. (Location not set.)
PASS    Manual location is accepted and rounded
PASS    Large counts keep raw CHI (60 bags = 600, gauge capped only visually)
PASS    Each area needs a photo, or "not applicable" with a reason, before the after step
PASS    "After" counts start from "before" counts (conservative default)
PASS    Back, then forward again keeps the evidence already entered
PASS    Missing after photo prevents successful completion
PASS    Incomplete inspection can be saved only as "Incomplete" summary
PASS    Remaining plastic bag prevents successful checkout, with advice
PASS    Remaining glass or rope prevents successful checkout
PASS    ACCEPTANCE: reviewer example in the UI: CHI 165 -> 19, items 28 -> 4, 88.48%, not successful
PASS    Hot coals block a successful checkout even with zero waste, shown as a safety hazard
PASS    Damaged gas canister block a successful checkout even with zero waste, shown as a safety hazard
PASS    Complete checkout: all evidence + zero remaining => "No visible waste recorded"  — CHI 33 -> 0; download disabled while preparing: true
PASS    Evidence types are shown separately; no claim of independent verification
PASS    Saving or sharing needs the privacy check (faces, number plates)
PASS    Record image contains both photos and is enabled only when ready  — canvas data URL 398 KB
PASS    Inspection is saved locally and listed in History with honest state
PASS    A saved inspection (with its photos) can be deleted
PASS    Unfinished checkout can be resumed after reload; cancel discards it
PASS    Storage failure is reported, not silent
PASS    Service worker installed and controlling the page
PASS    Offline: page reload still loads the app
PASS    Offline: a full checkout can be completed and saved  — DG-MXM34YIV-VUK6
PASS    Saved (stale) forecast is labelled out of date and gives no level-specific advice
PASS    Unattended-waste report needs a location and is never "sent"
PASS    Demo examples are marked DEMO and excluded from home totals
PASS    CSV export leaves out DEMO records unless explicitly included
PASS    AI text matches the model: classes listed, plastic/glass and litter limits stated
PASS    MISSION: markers start "not done"; the first stop is marked as the next stop
PASS    MISSION: a marker opens the real task for that area (photo input, "not applicable" with reason)
PASS    MISSION: "Stop complete" without evidence does NOT complete the stop
PASS    MISSION: "not applicable" without a reason does not complete the stop
PASS    MISSION: tapping every marker cannot unlock the final sweep
PASS    MISSION: a photo completes the stop, the marker turns "done" and progress updates
PASS    RAML: guidance names the next missing stop from the real state
PASS    RAML: reacts to a recorded plastic bag
PASS    RAML: hot coals show a safety warning, even when Raml is minimised
PASS    RAML: minimised state is remembered after reload; can be turned off in Journey
PASS    LEGACY: waste still recorded => no Legacy Card, only the summary
PASS    LEGACY: complete inspection => Legacy Card with facts identical to the record; scene matches counts  — Legacy Card for DG-MXM35GVA-AO5Z: 4 → 0 items, CHI 32 → 0
PASS    LEGACY: saving needs the privacy check and produces a PNG download  — 348 KB PNG
PASS    LEGACY: an already-clean camp (nothing recorded before) also earns the card
PASS    Fonts are self-hosted and load from this site (no font CDN)
PASS    Offline: mission map, Raml and Legacy Card art need no network
PASS    No uncaught JavaScript errors during the whole run
52 passed, 0 failed, 0 not run
```

### Layout checks (13 Dec)
```
PASS    No horizontal overflow at 320px (home, mission map, survey, result)
PASS    No horizontal overflow at 375px (home, mission map, survey, result)
PASS    No horizontal overflow at 390px (home, mission map, survey, result)
PASS    No horizontal overflow at 768px (home, mission map, survey, result)
PASS    No horizontal overflow at 1280px (home, mission map, survey, result)
PASS    Touch targets: buttons in nav, counters and map markers are at least 44px
PASS    No uncaught JavaScript errors while capturing
```

### What these do not cover
- Real phones, real sunlight, real camera apps, iOS Safari (only Chrome was run).
- Screen readers. Keyboard order was reviewed in code, not with assistive technology.
- The share sheet (`navigator.share` does not exist in headless Chrome, so the Share buttons stay disabled there; Save was tested).
- Real users: the 15 Dec test with at least 2 people is still to do.

---

## Earlier run (10 Dec 2026, v0.3)

Every automated result below was produced by actually running the command on 10 Dec 2026. Nothing here was tested with real users, real desert photos, real phones, the real AI model or the live forecast.

**Environment:** Linux container · Node.js v22.23.5 · Google Chrome for Testing 158.0.8127.88 (headless, desktop viewport). The test script starts its own Python static server on port 8765.

| Suite | Command | Passed | Failed | Skipped / not run |
|---|---|---|---|---|
| Rule unit tests | `node --test tests/logic.test.js` | 24 | 0 | 0 |
| Browser acceptance tests | `node tests/browser-acceptance.mjs` | 36 | 0 | 0 |

**Blockers in the build environment:** the jsDelivr CDN (TensorFlow.js and COCO-SSD) and the Open-Meteo API were blocked, so the AI was tested only on its "model unavailable" path and its text, and the forecast only on its "unavailable", "saved" and "stale" paths. CSV download in the browser test uses a stubbed download link.

## 1. Unit tests (24)
- ACCEPTANCE: reviewer example 165 -> 19, 28 -> 4 items, 88.48%, not successful
- ACCEPTANCE: percentage reduction table, including negative and not-applicable cases
- CHI is the weighted sum and is not capped at 100
- counts must be finite, non-negative whole numbers
- chi() ignores invalid values instead of producing NaN (display safety)
- missing before photo => incomplete
- failed (not ok) after photo => incomplete
- categories not reviewed => incomplete
- each area needs a photo or "not applicable" with a listed reason
- evidence summary separates user report, photos, AI and (never) verification
- remaining plastic bag blocks success
- remaining glass or rope blocks success, most hazardous first
- one cigarette butt still blocks success (zero remaining waste rule)
- hot coals and damaged gas canisters are immediate safety hazards, separate from CHI
- complete only with all evidence, zero remaining and no safety hazard
- zero waste before and after can still be complete
- manual location: coordinates are rounded and validated, place names kept
- wind summary picks the 24 h max and levels never say "safe"
- stale forecast detection
- photo checks flag dark and flat (blurry) images; scene hash distance
- CSV escapes quotes, commas and spreadsheet formulas
- AI: detections are grouped for human review, never turned into category counts
- AI: only user-confirmed categories change counts, and never lower them
- AI never offers bags, rope, wrappers, caps, cans or coals (not supported by the baseline)

## 2. Browser acceptance tests (36)
| Test | Result |
|---|---|
| App loads with no console errors | PASS |
| Forecast unavailable is stated clearly (network to Open-Meteo blocked in test env)  — Forecast unavailable right now. Whatever the wind, keep bags closed and inside y | PASS |
| Missing before photo prevents progression | PASS |
| A file that is not a valid image is rejected with a message | PASS |
| Valid before photo loads; categories must be confirmed as reviewed | PASS |
| AI model unavailable is handled gracefully and counts stay manual  — CDN blocked in this test environment, so real AI detection was NOT tested here | PASS |
| GPS failure does not invent coordinates  — Location permission was refused. You can type a place instead. (Location not set.) | PASS |
| Manual location is accepted and rounded | PASS |
| Large counts keep raw CHI (60 bags = 600, gauge capped only visually) | PASS |
| Each area needs a photo, or "not applicable" with a reason, before the after step | PASS |
| "After" counts start from "before" counts (conservative default) | PASS |
| Back, then forward again keeps the evidence already entered | PASS |
| Missing after photo prevents successful completion | PASS |
| Incomplete inspection can be saved only as "Incomplete" summary | PASS |
| Remaining plastic bag prevents successful checkout, with advice | PASS |
| Remaining glass or rope prevents successful checkout | PASS |
| ACCEPTANCE: reviewer example in the UI: CHI 165 -> 19, items 28 -> 4, 88.48%, not successful | PASS |
| Hot coals block a successful checkout even with zero waste, shown as a safety hazard | PASS |
| Damaged gas canister block a successful checkout even with zero waste, shown as a safety hazard | PASS |
| Complete checkout: all evidence + zero remaining => "No visible waste recorded"  — CHI 33 -> 0; download disabled while preparing: true | PASS |
| Evidence types are shown separately; no claim of independent verification | PASS |
| Saving or sharing needs the privacy check (faces, number plates) | PASS |
| Record image contains both photos and is enabled only when ready  — canvas data URL 398 KB | PASS |
| Inspection is saved locally and listed in History with honest state | PASS |
| A saved inspection (with its photos) can be deleted | PASS |
| Unfinished checkout can be resumed after reload; cancel discards it | PASS |
| Storage failure is reported, not silent | PASS |
| Service worker installed and controlling the page | PASS |
| Offline: page reload still loads the app | PASS |
| Offline: a full checkout can be completed and saved  — DG-MXHHQTWN-QS3U | PASS |
| Saved (stale) forecast is labelled out of date and gives no level-specific advice | PASS |
| Unattended-waste report needs a location and is never "sent" | PASS |
| Demo examples are marked DEMO and excluded from home totals | PASS |
| CSV export leaves out DEMO records unless explicitly included | PASS |
| AI text matches the model: classes listed, plastic/glass and litter limits stated | PASS |
| No uncaught JavaScript errors during the whole run | PASS |

## 3. Not tested yet

| What | Why not | When |
|---|---|---|
| Real AI detection accuracy | CDN blocked in the build sandbox; no labelled desert photos yet | 15 Dec (30 photos, see below) |
| Live Open-Meteo forecast | API blocked in the build sandbox; only the "unavailable" and "saved" paths were tested | Manual check on a phone before 15 Dec |
| Real phones (Android Chrome, iPhone Safari) | Only headless desktop Chrome was used | Before 15 Dec |
| Real users | None yet | 15 Dec milestone: at least 2 people |
| Photo-quality thresholds on real desert photos | Thresholds are provisional | 15 Dec |
| Storage limits after many checkouts | Not measured | 19 Dec |

## 4. Field evaluation plan (not yet done)

This compares two ways of checking a campsite. It is a plan; no result exists yet.

### Question
Does a **guided, multi-area before/after checkout** find and remove more hazardous items than a **single "looks clean" photo**?

### Method (15 Dec target)
- At least **2 real people** (target 5) each run one checkout at a real campsite or picnic spot, unaided. I watch and record time taken and where they got stuck.
- For each site, after the participant finishes, I do an independent **walk-over count** of the same four areas. That count is the reference ("ground truth").
- Compare:
  - items the participant recorded as remaining vs items I found (missed items),
  - what a single wide "after" photo shows vs what the four-area walk found.
- Ask 3 questions afterwards: "Was anything confusing?", "Would you use this when leaving a camp?", "Would a camp operator accept this record?"

### AI evaluation (15 Dec target)
- About **30 labelled photos** of real desert litter (taken by me, faces and plates excluded), hand-labelled for the 4 categories the baseline can suggest: bottle (plastic or glass), cup/foam, glass, food.
- Run the COCO-SSD baseline on each photo and compare its grouped suggestions (after mapping) with the labels.
- Report per category: true positives, false positives, false negatives, precision and recall. Report honestly even if low.

### Metrics recorded in `docs/evidence-log.csv`
Single-photo vs guided inspection: items found by each method and by the reference walk-over; time per checkout; items before and after, CHI before and after, status, missed items vs reference count, photo-warning rate, AI precision/recall, user quotes (anonymised).

### Privacy for testing
No names, faces or number plates in published data. Locations rounded to about 1 km. Participants give verbal consent and may withdraw.
