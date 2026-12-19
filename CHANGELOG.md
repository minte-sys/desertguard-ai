# Changelog

## 1.0.0 (19 Dec 2026): Release candidate
Refinement only. No hazard weight, evidence rule, completion rule or saved-data format changed. Config stays 0.4.0. Service worker cache desertguard-v10 (adds js/i18n-more.js, js/i18n-ar-data.js, js/i18n-ar.js).
- Home: one primary action (Start campsite check), Full Guardian Mission vs Quick Check with duration and what each gives, challenge as a secondary action, Resume for an unfinished check, a single Raml (speech bubble in the scene), time-of-day preview moved into a discreet appearance button (automatic UAE time stays the default). Journey stats and badges moved to the Journey page.
- Weather card: place, speed, direction, gust level, one action and freshness; live / saved / out of date / unavailable are visually distinct; method and levels under "About this forecast".
- Results: tiles for items first recorded, extra items found later, removed and remaining; CHI before → after; a safety line; "What you almost missed" from real later finds by stage (honest when none, never claims a skipped stage found nothing, never added to the first count); the method and evidence list folded under "Record details and method".
- Arabic: new overlay (js/i18n-ar.js + js/i18n-ar-data.js) translates every visible string and label in Arabic mode, including dynamic text, and the record image and Legacy Card canvases; English is restored exactly on switching back; the mission is untouched. Full Arabic category names; the duplicate Arabic subtitle under each category is hidden in Arabic mode. Not yet reviewed by a native speaker.
- About section on the Journey page (independent, not official or government-linked, how the index / AI / weather / privacy work, version, links). The footer links to it. The main screens no longer mention the hackathon.
- Fixes: "not applicable" reasons and the report amount now use fixed option values (in Arabic the translated text had been used as the value, so the reason did not count); canvases are drawn left-to-right inside the right-to-left page (numbers had been pushed off the edge).
- Tests: new tests/arabic-coverage.mjs (14 browser checks, port 8769); layout checks add 430 px in English and Arabic.

## 0.8.0 (19 Dec 2026): Visual transformation
Visual and interaction layer only. No hazard weight, evidence rule, completion rule or saved-data format changed. Config stays 0.4.0. Service worker cache desertguard-v9 (adds js/ramlart.js, js/scene.js, js/compare.js, js/replay.js). No new dependencies: SVG, Canvas and CSS only.
- Raml redrawn with natural proportions (js/ramlart.js): blinks, breathes, ears and tail move, four legs walk in a proper gait, looks toward what you are doing, shows concern for high-hazard items, curiosity at the downwind search, pride at completion, and kneels to rest after 40 s without a tap. No bouncing or floating loop.
- Layered Liwa desert (js/scene.js): linear dunes with lit and shaded faces, Moreeb-style dunes in the haze (no mountains, Liwa has none), ghaf tree, shrubs, a camp with goat-hair tent, dome tent, 4x4, fire ring and tyre tracks, sand grain, parallax, and sand particles that drift with the forecast wind.
- Four lights by UAE time (morning, afternoon, sunset, night with stars, moon and a lit tent) plus a labelled preview switch that only changes the picture, never a timestamp.
- Mission map: richer top-down art, the next stop highlighted, Raml walks to the stop you tap before the task opens, footprints along every finished route.
- Result: before/after photo slider (drag, touch, keyboard) over your two photos exactly as taken, with the recorded items, CHI and later finds.
- Illustrated replay (about 12 s, js/replay.js): drawn only from the saved record, labelled "illustrated reconstruction, not evidence", with Skip, Replay and Close.
- Completion finale ("You came as a visitor. You left as a guardian.") only when the Legacy Card conditions are met. Otherwise a "How to earn the Desert Legacy Card" box with the real reasons.
- Responsive redesign: side navigation rail and split layouts on desktop (home art beside the words, mission map beside the stop task, evidence beside the cards), larger art on tablets, bigger targets and stronger text contrast on phones, Arabic right to left throughout.
- Battery: all scene animation pauses when the tab is hidden; particles and parallax are off with reduced motion, Save-Data, 2-core devices or `?lite`.
- Tests: 5 new unit tests (tests/visual.test.js), 22 new browser tests (tests/visual-browser.mjs), layout checks now at 320, 360, 375, 390, 768, 1024, 1280 and 1440 px in English and 320 to 1440 px in Arabic.

## 0.7.0 (19 Dec 2026): Full Guardian Mission
No hazard weight changed. Config 0.4.0 adds the forecast point and the lists for the new stages. Service worker cache desertguard-v8.
- Forecast fix: Tal Moreeb (22.98 N, 53.79 E), adds hourly `wind_direction_10m`, picks the current hour (UAE time), shows wind FROM and TOWARD; saved hours let it re-pick offline.
- New: Forgotten Object Challenge (js/challenge.js, js/art2.js), fifth downwind stop and Last Lift (js/stages.js), AI Blind Spot Mode, Wildlife Hazard View and Second Pair of Eyes (js/stages2.js), English/Arabic strings (js/i18n.js).
- Rules (js/logic.js): later finds kept apart from the baseline (setFind replaces, never adds), finalCounts, inspection level quick/full/standard, stage rules, eyes comparison (never added), wind helpers, challenge scoring, AI summary.
- Quick Check never earns the Legacy Card or badges. New badges: Wind watcher, Second pair of eyes.
- Record, record image and CSV show the level, baseline vs found later, stages, second check and AI counts.
- Fixed: Arabic right-to-left caused sideways scrolling (skip link and step line).
- Tests: 15 new unit tests, 28 new browser tests, 3 new Arabic layout checks.

## 0.6.0 (19 Dec 2026)
- **Camera line-up guide for the after photo** (from the 15 Dec user test: the after photo didn't match the before photo's angle). A live camera view with the before photo faintly on top and a strength slider. Only the camera picture is saved, and it goes through the same photo checks. Falls back to the normal photo button if the camera is refused or not available. The camera stops as soon as the guide closes.
- README: "How to try it" and "Changes since Milestone 3".
- Tests: 2 new browser tests (guide works with a camera; guide fails safely without one). 37 unit, 59 browser, 7 layout pass. Service worker cache desertguard-v7.

## 0.5.1 — 15 Dec 2026 (safety fix)
### Fixed
- **Damaged or leaking gas canister advice** no longer suggests taking it away in a vehicle. It now says: do not touch, move or transport it; never puncture or burn it; move everyone away, upwind, away from flames, cigarettes and engines; if a leak is suspected, call Civil Defence on 997 from a safe distance. The same rule is in the "can" advice and in Raml's tips. Config version 0.3.1 (weights unchanged). Service worker cache `desertguard-v6` so phones fetch the fix.
- New unit test checks the advice never mentions transporting the canister.

## 0.5.0 — 15 Dec 2026 (interaction pass)
No rule, weight or validation changed (`js/logic.js` untouched).
### Added
- **Mission briefing**: a 3-step introduction with Raml on first visit (skippable, Esc closes, replay from the Journey screen).
- **Raml comes alive**: he blinks and swishes his tail, and on the mission map he walks the trail to the stop you just completed (SVG animation; static when reduced motion is on).
- **Tap-to-collect scene** in the final sweep: tap an item once it is in your bag; it does exactly what that category's − button does.
- **Guardian badges** on the home screen: First footprints, Clean camp keeper, Fire Guardian, Four-stop explorer, Desert Guardian ×3. Earned only by how missions were finished, never by how much waste was found; demo records never count (`DGLegacy.badges`, unit-tested).
- **Completion celebration**: a short sand burst on the Legacy Card and a light vibration on phones that support it (only after a user tap; off with reduced motion). Light vibration when a mission stop is completed.
- Hero: drifting sand and a slowly breathing sun.
- Tests: 1 new unit test (badges), 5 new browser tests (briefing, replay, Raml walking, tap-to-collect, badges).
### Changed
- Service worker cache `desertguard-v5`.

## 0.4.0 — 13 Dec 2026 (UI/UX redesign: the Desert Guardian mission)
No rule, weight or validation changed. `js/logic.js` is untouched; every new screen reads its state from it.
### Added
- **Design system** (docs/design-system.md): sand, golden dune, terracotta, wildlife green and charcoal; Outfit, Inter and Noto Sans Arabic, **self-hosted** (SIL OFL) and cached offline; contour-line texture; one sadu-weave band; original line icons for navigation and all 13 waste categories.
- **Homepage**: illustrated Liwa dune landscape, "Leave only footprints.", "Begin your desert mission", wind card with a short drifting-bag illustration, and "Your desert journey" built from saved inspections (one footprint per mission, coloured by its real outcome; demo records excluded).
- **Bottom navigation**: Home · Mission · Report · Journey (same screens as before).
- **Desert Guardian Mission map** (step 2): an illustrated campsite with four stops: Camp Explorer (tent and seating), Fire Guardian (cooking and barbecue), Wildlife Protector (surrounding ground), Dune Explorer (perimeter). Each marker opens that area's real task (photo, or "not applicable" with a reason, plus what to look for from your survey). A stop turns "done" only when `DG.areaState` says so; the final sweep stays locked by the same rule as before.
- **Raml**, an original camel companion (SVG). Rule-based tips in `js/raml.js` from the real state: recorded categories (bag, rope, glass…), the next missing stop, fresh strong-wind forecasts, hot coals and damaged canisters (a serious warning that re-opens even when minimised), and the result. Can be minimised or turned off (Journey screen). No AI model, no network.
- **Camel Hazard Index component**: stacked contribution bar in the survey, before/now bars in the final sweep, before/after bars with change, % reduction, items and high-priority items left on the result, always with the "provisional prioritisation index, not a prediction of harm" note. Values remain raw and uncapped.
- **Counting**: icon tiles, larger (46 px) buttons, short hazard notes on the three highest-weight categories, "AI-confirmed" tag where a confirmed AI suggestion raised a count.
- **Final sweep**: your before photo shown as a framing reference for a comparable after photo; a small camp scene illustrating the recorded items (labelled as an illustration, not a measurement).
- **Desert Legacy Card**: a 1080×1350 PNG achievement card for complete inspections only (date, reference, areas, item and CHI change, before/after photos, outcome, self-reported limits), with Raml and the dunes, a short reveal animation, save and share. Already-clean camps get it too ("Found it clean. Left it clean."). The technical Campsite Cleanup Record stays below it.
- Tests: `tests/raml.test.js` (11 unit tests for Raml and the Legacy Card data), 16 new browser tests (mission map, Raml, Legacy Card, fonts, offline art) and `tests/screenshots.mjs` (overflow at 320/375/390/768/1280 px, touch targets, screenshots).
### Changed
- Area order follows the mission trail: tent, cooking, surrounding ground, perimeter (config `areas`, with `mission` names and `lookFor` hints).
- The privacy check sits above both images and gates both the Legacy Card and the technical record.
- Service worker cache `desertguard-v4` adds fonts and the three new scripts.

## 0.3.0 — 10 Dec 2026 (engineering audit fixes)
### Changed
- Each of the four areas needs its own photo, or "not applicable" with a reason from a list (ticking is no longer enough).
- Result and record separate user-reported inspection, photo evidence, AI assistance and independent verification (none). Record says it is self-reported, not an official certificate.
- Hot coals / burning fire and damaged gas canisters are immediate safety hazards, outside the CHI; "can" category renamed "can or empty gas canister".
- Percentage reduction rules: n/a at 0 before; negative when waste increased; "new waste" when before is 0 and after is not. Counts must be finite, non-negative whole numbers.
- AI: only bottle, cup, wine glass and some food classes; a bottle can be plastic or glass; each group defaults to "ignore"; AI can only raise confirmed counts. Text says the model needs signal once.
- Stale forecast gives only general advice. Reports are described as local records, not cleanup requests.
### Added
- Privacy check before download/share; delete one or all records; CSV excludes demo records unless chosen; storage-failure banner.
- Acceptance tests (165 → 19 CHI, 28 → 4 items, 88.48%, not successful) and the percentage table.
- Tests: 24 unit, 36 browser.

## 0.2.0 — 9 Dec 2026 (Check-in 2 revision)
Reviewed against an external critique and rebuilt. Main changes:

### Changed
- Repositioned as a **wildlife-focused, evidence-aware checkout** for desert campsites.
- "Camel Risk score (0–100)" → **Camel Hazard Index (CHI)**: raw and uncapped, absolute and percentage reduction (zero-safe), item counts shown separately. Weights moved to `config/hazard-weights.js` with rationale and limitations.
- Camel study citation corrected to Eriksen, Lusher, Nixon & Wernery (2021) and described as historical research.
- "Clean Camp certificate" → **Campsite Cleanup Record**, issued only when evidence is complete, no items remain and no fire is burning. The old "score ≤ 10 passes" rule was removed.
- Deposits described only as a possible future partnership.
- Storage moved from localStorage to IndexedDB with quota handling; history states "Saved on this phone". The fake "synced" flag was removed.
- GPS failure no longer produces random coordinates; manual place entry added; location rounded to ~1 km.
- "Full bag pin for crews" → **unattended-waste note** that the user can share. No claim that Tadweer or crews receive reports, and the app never suggests leaving rubbish in the desert.
- Wind card shows speed and gusts, place, time, live vs saved and stale warnings; provisional thresholds; no "safe" level.

### Added
- Mandatory before and after photos with load-failure and timeout handling.
- Category review confirmations; guided four-area inspection.
- Photo-quality warnings (dark, bright, blur, scene change).
- Optional COCO-SSD count suggestions behind a stricter class map (beta, untested on real photos).
- Demo examples, separated from real records and excluded from totals.
- CSV export with formula-injection protection.
- 20 unit tests and 25 browser acceptance tests (including offline).
- Docs: hazard index, AI plan, architecture, testing, limitations, sustainability, existing solutions, plan, evidence log.

### Removed
- Random coordinates on GPS failure, the capped 0–100 score, the "certificate" wording, and the claim of crew/Tadweer reporting.

## 0.1.0 — 9 Dec 2026 (first Check-in 2 draft)
- Single-page prototype: photo, manual counts, Camel Risk score, certificate, pins, wind alert.
