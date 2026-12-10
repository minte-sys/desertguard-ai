# Sustainability

How DesertGuard can keep running after the hackathon at zero or near-zero cost.

## Running cost today: AED 0
| Part | Cost | Why |
|---|---|---|
| Hosting | Free | Static files on GitHub Pages |
| Database | None | Records stay on the user's phone |
| AI | Free | Open model (Apache-2.0) runs on the phone; no API calls |
| Forecast | Free | Open-Meteo, no key, non-commercial use |
| Maintenance | Volunteer time | Plain HTML/CSS/JS, no build step, any student can maintain it |

If a partner wants shared dashboards later, a free-tier database (for example Supabase) is the next step. That is **planned, not built**.

## Who could own it (possible, none agreed)
- **Camp operators and gear-rental shops** around Liwa: a checkout record at departure, like a car-rental return check. A cleanliness deposit linked to the record is only a **possible future partnership**.
- **Festival organisers** (Liwa International Festival camping areas): a voluntary checkout step for booked camping plots.
- **Volunteer clean-up groups and schools**: before/after records as proof of volunteer work.
- **Tadweer Group**, which already runs awareness work at Liwa Festival: the record format and CSV could feed their walkthrough team. No contact has been made that has produced an agreement.

## What keeps it useful
- The hazard weights live in one file (`config/hazard-weights.js`) and can be reviewed and changed by a vet or environmental body without touching the app.
- Open source (MIT). A future team can fork it for other camping areas (Al Ain, Ras Al Khaimah, Al Ruwayyah in Dubai).
- A small open **Liwa desert litter photo set** (planned) would help others train better models.

## What would kill it
- No partner asking campers to use it. Mitigation: focus the 15 and 19 Dec testing on one operator or volunteer group.
- Model never reaching useful accuracy. Mitigation: the app already works fully with manual counts.
