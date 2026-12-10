# Testing and evaluation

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
