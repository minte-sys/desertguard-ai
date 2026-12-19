# Limitations and risks

Written to be read by judges. Every point is a known gap, not a hidden one.

## What the app cannot prove
- **"No visible waste recorded" is not "clean".** The app records what the user saw and counted in four areas. Buried items, items outside the areas, and items the user chose not to record are not detected.
- **Counts are self-reported.** A user can enter zero. The before/after photos, the scene-change check and the four-area checklist make cheating harder, not impossible.
- **The record is not tamper-proof and not independently verified.** It is an image generated on the phone, clearly labelled as self-reported and not an official certificate. The app separates what the user reported, what the photos show, what AI suggested and independent verification (always "None").
- **Area photos help but do not prove.** Each area needs a photo or a "not applicable" reason from a fixed list; a user can still choose that reason dishonestly.

## Camel Hazard Index (CHI)
- The CHI is a provisional, literature-informed prioritisation tool, **not a scientifically validated probability** of harm.
- Immediate safety hazards (hot coals, damaged gas canisters) are kept out of the CHI and shown separately.
- Weights are **provisional expert judgement**. Only bags and rope are grounded in the camel study (Eriksen et al. 2021); the rest are reasoned injury or burn risks. See [hazard-index.md](hazard-index.md).
- CHI does not account for item size, material degradation or location (e.g. near a camel route).
- The Eriksen study is a historical post-mortem series from the Dubai area. It is not a current Liwa death rate and does not say campers were the source.

## AI
- The optional COCO-SSD model was trained on everyday photos. DesertGuard uses only bottle, cup, wine glass and some food classes. It **cannot** see plastic bags, rope, wrappers, caps, cans, pegs or coals, and cannot tell plastic from glass. Every suggestion needs the user's confirmation.
- It was **not tested** on real photos yet (CDN blocked in the build environment).
- First use downloads roughly 2 MB of TF.js plus the model from jsDelivr and Google Storage. It needs signal once.

## Photo-quality checks
- Blur, darkness and scene-change thresholds are provisional, picked from a handful of test images. They warn; they never block.
- The scene check (average hash) can be fooled by a very different angle of the same site, or pass two similar-looking dunes.

## Offline storage
- Records live only on the phone (IndexedDB). Clearing browser data or losing the phone deletes them. Users must export the CSV or download the record image to keep it.
- There is no sync and no server. Unattended-waste reports are **local records on this phone**, not cleanup requests; nothing reaches Tadweer, the municipality or any crew unless the user shares it.
- Before sharing or downloading a record the user must tick a privacy check (photos may show people, plates or a location). Records can be deleted one by one or all at once. CSV export excludes demo records unless the user ticks to include them.
- If storage fails (private mode, full disk), a banner says so.
- iPhone Safari may clear site data after weeks of not opening the app.

## Location
- GPS indoors or under a tent can fail; the user then types a place name. Location is rounded to about 1 km on purpose, so it is not precise enough to guide a pickup to a single bag.

## Wind
- One forecast point (Tal Moreeb, 22.98 N 53.79 E), not the user's location (unless the user asks for a forecast at their own rounded location).
- Gust thresholds (20 and 40 km/h) are provisional and **not** a safety rating. The app never says wind is "safe".
- A saved forecast older than its validity is shown as stale and gives only general advice ("do not rely on it"), not a wind level.

## Adoption risks
- Campers have little reason to do a checkout unless a camp operator, festival or rental shop asks for it. No partner has agreed yet; that is the main risk.
- Competing ideas exist (see [existing-solutions.md](existing-solutions.md)), including a Boomtown festival proposal for daily clean-campsite photos.
- I am a solo builder with no budget; field testing depends on my travel to Liwa.

## Added with the v0.4 redesign (13 Dec 2026)
- **The mission map is an illustration**, the same for every camp. It is not a GPS map, does not know your site's layout and cannot prove that each area was walked; it only guides the four existing area checks.
- **Raml is rule-based**, not AI. He can only react to what was recorded (counts, areas, safety answers, a saved forecast). He does not see the photos.
- **The camp scene in the final sweep** draws one marker per recorded item (up to 24). It illustrates your counts; it is not a measurement of the site or of ecosystem recovery.
- **The drifting bag in the wind card** is a looping illustration, not a litter-dispersion simulation.
- **The Desert Legacy Card** is self-reported and not an official certificate. It is given for any complete inspection, including an already-clean camp; it does not reward the amount of waste.
- **Not yet checked:** real phones (especially iOS Safari and its share sheet), bright-sunlight readability, screen readers, the full WCAG 2.2 AA checklist. Contrast ratios were calculated; layout and touch sizes were checked automatically in Chrome only.
- The service worker cache name changed (`desertguard-v4`): phones that opened the old version need one visit with signal to update.
- **Camera line-up guide (v0.6):** tested only with a simulated camera in headless Chrome, not yet on a real phone. Some browsers or in-app browsers may refuse camera access; the normal photo button is the fallback. The preview is cropped to fit the screen, so the saved photo can show a little more around the edges than the preview.

## Added with v0.7 (19 Dec 2026)
- **Downwind stop:** the shaded area is a suggestion based on one forecast point (Tal Moreeb) or the direction the user picks. It is not a prediction of where rubbish landed, and the forecast can be wrong locally (dunes change the wind). The live forecast could not be reached from the build sandbox, so it is only tested with saved and manual directions.
- **Forecast for my location** sends a location rounded to about 1 km to Open-Meteo, only after the user taps it. Not tested on a real phone.
- **AI Blind Spot Mode:** the real model could not be downloaded in the test environment. Accept/reject/correct was tested with a clearly labelled test stub, not real detections. No accuracy figure is claimed.
- **Wildlife Hazard View** colours come from the provisional weights. They are not how a camel sees and not a validated risk map. Markers are placed by the user.
- **Second Pair of Eyes** relies on the first person not looking. The app hides the answers but cannot stop anyone peeking.
- **Forgotten Object Challenge** scenes are drawings of similar difficulty, so round 1 vs round 2 is a practice comparison, not a learning measurement.
- **Arabic** text for the new features has not been checked by a native speaker. Older screens (the four stops, counts, results text) are still mostly English.
- None of the v0.7 features have been tried by real users yet, or at a real camp.

## Visuals (v0.8)
- The desert scenes, the map and Raml are illustrations. The map is a guide, not a GPS map of the site, and the replay is an illustrated reconstruction of the saved record, not evidence of what the site looked like.
- The time-of-day light follows UAE clock time with fixed hours (morning from 05:15, afternoon from 10:00, sunset from 16:30, night from 18:30). It does not compute real sunrise or sunset for the date.
- Sand particles show the wind direction from the forecast (or a default when there is none). They are decoration, not a simulation of where litter goes.
- Animations were checked in headless Chrome only. They have not yet been tried on a real iPhone or a low-end Android phone; on slow devices add `?lite` to the link to turn particles and parallax off.
- The Arabic for the new text has not been checked by a native speaker.

## Language (v1.0)
- The Arabic interface was written with AI help and checked by an automated coverage test (no English left on the tested screens). **It has not been reviewed by a native Arabic speaker.** Wording may sound unnatural in places.
- Text the user types (notes, place names) and producer-style references (DG-…, DEMO-…) are not translated. Western digits are used in Arabic on purpose.
- In Arabic, the record image and Legacy Card keep their left-to-right layout; only the text runs right to left.

## Devices
- v1.0 was tested in headless Chrome at 320–1440 px. It has not been re-tested on a real iPhone or Android phone since v0.5.1 (15 Dec). The camera line-up guide, live forecast and AI model have never been tried on a real phone.
