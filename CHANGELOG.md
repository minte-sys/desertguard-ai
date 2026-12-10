# Changelog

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
