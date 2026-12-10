# Existing solutions and how DesertGuard differs (updated 10 Dec 2026)

Reviewed 7–10 December 2026 using public web pages, app-store listings, press releases, research papers and GitHub search. This is **not** an exhaustive market study and does not claim DesertGuard is unique worldwide. Nothing here is a claim about a partnership.

**Status words:**
- **Documented**: the reviewed source clearly describes the feature.
- **Partially documented**: something similar, or only part of it, is described.
- **Not found in reviewed sources**: we looked and did not see it. This does **not** mean the product lacks it.
- **Unknown**: we could not review the product enough to say.

| Solution | What it is | Before/after site evidence | Weighting by harm to animals | Desert campsite focus | Offline use | Source |
|---|---|---|---|---|---|---|
| **Litterati** | Global app: photograph litter you pick up; tagging; open data | Not found in reviewed sources (records items collected) | Not found in reviewed sources | Not found in reviewed sources | Partially documented (uploads later) | litterati.org |
| **OpenLitterMap** | Open-source crowdsourced litter mapping | Not found in reviewed sources | Not found in reviewed sources | Not found in reviewed sources | Partially documented | openlittermap.com |
| **Rubbish** (rubbish.love) | Litter tagging app and smart litter picker, data for cities | Not found in reviewed sources | Not found in reviewed sources | Not found in reviewed sources | Unknown | rubbish.love |
| **Keepr** | Name given in a brief | Unknown | Unknown | Unknown | Unknown | Not found in reviewed sources under this name |
| **Boomtown festival clean-campsite proposal** (UK) | Proposal / mock-up: campers upload daily campsite photos, AI checks for litter, rewards | Partially documented (proposal) | Not found in reviewed sources | Not found in reviewed sources (UK festival field) | Unknown | Proposal page; not verified as a running product. **Closest concept overlap.** |
| **Commercial cleaning-proof apps** (before/after photos for cleaning crews) | Proof-of-work photos | Documented | Not found in reviewed sources | Not found in reviewed sources | Unknown | Vendor pages. Before/after photos themselves are not new. |
| **Clean Return** (Tatweer Ed. 2, Track 1) | QR waste bags at Liwa camps, returned to a drop point for local-shop rewards | Not found in reviewed sources (counts bags returned) | Partially documented (camel angle in pitch) | Documented | Unknown | github.com/spud-nik117/qr-waste-return |
| **YOLO + TACO student repositories** | Litter detection models | Partially documented | Not found in reviewed sources | Not found in reviewed sources | Not found in reviewed sources | GitHub, Oct–Dec 2026 |
| **Desert litter research** | Wang et al. 2023 (UAV litter detection, UAE desert, ISNCC); YOLO-SAT (arXiv 2511.03888, aerial) | Not found in reviewed sources | Not found in reviewed sources | Documented (aerial imagery) | Not found in reviewed sources | Research, not a camper tool. See [ai-plan.md](ai-plan.md) |
| **UAE waste initiatives**: Tadweer at Liwa Festival (Sustainability Zone, awareness, camp walks); "Al Dhafra Deserves" (2020, Tadweer with Al Dhafra Region Municipality); TAMM reporting | Awareness campaigns, collection, city issue reporting | Not found in reviewed sources | Not found in reviewed sources | Partially documented (Tadweer at the festival) | Unknown | Tadweer press releases; TAMM |
| **Liwa Festival official app** | Calendar, camping and RV booking, vendor participation | Not found in reviewed sources | Not found in reviewed sources | Partially documented (camping bookings) | Unknown | Khaleej Times, Oct 2026 |

## What DesertGuard combines (implemented and tested in the prototype, not yet with real users)
1. **Departure checkout** at a desert campsite: before photo, a photo of each of four areas (or a listed reason why not), after photo, reviewed counts.
2. **Camel Hazard Index**: a provisional, literature-informed weighting of what is left, with rationale and limitations for each weight; immediate safety hazards (hot coals, damaged canisters) kept separate.
3. **Honest outcome**: success only with all evidence, zero items left and no safety hazard; the record separates user report, photo evidence, AI assistance and independent verification (none).
4. **Offline-first**, with wind-aware advice that refuses to give a level when the forecast is stale.

## Honest overlap
Before/after photos exist (cleaning apps, the Boomtown proposal). AI litter detection is not new. UAE organisations already run desert cleanups and awareness. DesertGuard's claim is narrower: **a guided, evidence-labelled departure check for Al Dhafra desert campsites that prioritises what is most dangerous to camels**. Whether that changes behaviour must be shown with real campers.
