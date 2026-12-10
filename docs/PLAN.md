# Plan

## Phase 1: Check-in 2 (due 10 Dec 2026) — done
- Working offline web app with guided before/after checkout, Camel Hazard Index, Campsite Cleanup Record, local history, unattended-waste notes, wind card.
- v3 (10 Dec, after an engineering audit): area photos or not-applicable reasons; CHI acceptance tests and percentage rules; safety hazards separate from CHI; AI suggestions need human confirmation; privacy check before sharing; record deletion; demo excluded from exports; stale-forecast handling.
- Tests run 10 Dec: 24 unit and 36 browser tests passed (see [testing.md](testing.md)).
- Documentation: hazard index, AI plan, architecture, limitations, existing solutions.

## Phase 2: Working core tested with real people (due 15 Dec 2026)
Measurable goals:
- [ ] Deployed on GitHub Pages and opened on at least 2 real phones (one Android, one iPhone if possible).
- [ ] **At least 2 real people** complete a checkout unaided; record time taken and confusion points.
- [ ] Independent walk-over count at each tested site to measure missed items; compare a single "after" photo with the guided inspection.
- [ ] 30 hand-labelled desert litter photos; COCO-SSD precision and recall reported per category, even if poor.
- [ ] Live forecast checked on a phone; thresholds reviewed.
- [ ] Photo-quality thresholds adjusted from real photos.
- [ ] Contact at least 3 possible partners (camp operator, volunteer group, festival or Tadweer). Record replies honestly in the evidence log.

## Phase 3: Final MVP (due 19 Dec 2026)
- [ ] At least 5 real checkouts logged in `evidence-log.csv`.
- [ ] Decide on AI: keep COCO-SSD beta, replace with a small desert-tuned model (Apache-2.0 licence), or remove it, based on measured accuracy.
- [ ] Arabic interface (at least the checkout screens).
- [ ] Demo video (≤3 min), deck (≤8 slides), partnership proof if any.
- [ ] Fix everything found in Phase 2 testing.

## After the hackathon (only if a partner agrees)
- Shared record verification (signed records, a partner dashboard on a free-tier database).
- Operator-specific checkout links for booked camping plots.
