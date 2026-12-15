# DesertGuard design system (v0.4, 13 Dec 2026)

**Brand line:** *Leave only footprints.*
**Feeling:** an outdoor conservation expedition: adventurous, educational, friendly but professional, locally rooted in the Liwa dunes. It should feel like protecting the desert, not filling in an inspection form.

## 1. Colour

| Token | Hex | Use |
|---|---|---|
| `--sand` | `#F4E8D2` | Page background (desert sand) |
| `--paper` | `#FBF5EA` | Cards and panels |
| `--sand-2` | `#EADAB9` | Tracks, tiles, quiet fills |
| `--dune` | `#C29A62` | Landscape, Raml's coat, highlights (never body text on light backgrounds) |
| `--terra` | `#8B5836` | Secondary accent, eyebrow labels, "before" bars, high-hazard tiles |
| `--green` | `#243D32` | Primary actions, header, brand, "after" bars, completed mission stops |
| `--ink` | `#29251F` | Main text (charcoal) |
| `--muted` | `#5A4F43` | Secondary text |
| `--ok` / `--warn` / `--err` | `#1E6B45` / `#7A4F00` / `#A3271D` | Only for real outcomes: complete, waste remains, incomplete or safety hazard |

**Measured contrast (WCAG 2.x formula, computed 13 Dec):**

| Pair | Ratio |
|---|---|
| charcoal on sand | 12.56:1 |
| muted text on sand / paper | 6.58:1 / 7.35:1 |
| terracotta on sand / paper | 4.88:1 / 5.46:1 |
| green on sand (and sand on green) | 9.68:1 |
| sand on terracotta (home action band) | 4.88:1 |
| success text on paper | 5.96:1 |
| warning text on warning background | 5.63:1 |
| error text on error background | 5.51:1 |
| white on success / warning / error | 6.47 / 7.13 / 7.33:1 |
| light text `#C9D6CC` on green (Legacy Card) | 7.81:1 |
| golden `#C29A62` on green (eyebrow on Legacy Card only) | 4.52:1 |

All pairs used for text reach 4.5:1. This is a calculation, not a full WCAG audit (see §8).

Avoided on purpose: blue/purple gradients, glassmorphism, neon, low-contrast grey text.

## 2. Type

| Role | Font | Notes |
|---|---|---|
| Headings, numbers, buttons on the hero | **Outfit** (variable, 100–900) | tight tracking, 700–800 weight |
| Body and interface | **Inter** (variable) | 15–16 px base, never below 12 px |
| Arabic category names | **Noto Sans Arabic** 400 | loaded only for Arabic characters (`unicode-range`) |

All three are SIL Open Font License, **self-hosted** in `fonts/` (≈130 KB together, latin/arabic subsets from the Fontsource npm packages) and cached by the service worker. No font CDN. If they fail, the stacks fall back to `system-ui`, Segoe UI, Roboto, Tahoma.

## 3. Shape, space and texture
- Corners: 8 px (cards, buttons), 12 px (Raml's speech bubble). Deliberately not pill-shaped everywhere.
- Spacing: 16 px page gutter, 14 px between cards, 48–58 px tall primary buttons, 44 px minimum touch targets (checked by `tests/screenshots.mjs`).
- **Contour lines** (dune topography) as a very light page background.
- **Sadu band**: a thin row of triangles in terracotta, green and sand, inspired by Al Sadu weaving. Used once under the header, on Raml's saddle fringe and on the Legacy Card. Restrained on purpose.
- Eyebrow labels: 12 px uppercase terracotta with wide tracking, above each section title.

## 4. Illustration and icons (all original, inline SVG, no image files)
- **Hero landscape:** layered Liwa dunes, a palm cluster on the horizon (oasis), sun, footprints, Raml on the middle dune.
- **Raml:** an Arabian camel (one hump) with a woven saddle blanket. Defined once as path data in `js/art.js` and drawn both as SVG in the page and with `Path2D` on the Legacy Card canvas, so he is identical everywhere. Four moods: `happy`, `think`, `alert` (only for real safety hazards), `proud` (only on a complete result).
- **Mission map:** illustrated campsite (tent with sadu rug, stone fire ring, scrub and camel tracks, dune crest with a flag, a 4x4 at basecamp) and a dotted trail between four stops. Completed trail segments draw in green.
- **Icons:** one 24×24 line set, 1.8 px stroke, round caps, `currentColor`. Navigation (home, mission, report, journey), actions (camera, check, download, share, wind) and all 13 waste categories.

## 5. Components
| Component | Where | Rule |
|---|---|---|
| Header | all | green, logo + wordmark, online/offline pill |
| Bottom navigation | all | Home · Mission · Report · Journey, icon + label, 56 px tall |
| Raml bubble | top of each screen, in the page flow | never floats over the camera or results; minimise to an icon or turn off (Journey screen); a safety warning re-opens it |
| Expedition stepper | mission | Survey · Four stops · Final sweep · Legacy |
| Mission marker | map | states: not started (terracotta ring), next stop (green ring, gentle pulse), done (filled green + check, stamp animation). State is read only from `DG.areaState` |
| Category counter | survey and final sweep | icon tile (terracotta for high hazards), name, weight badge, Arabic name, short hazard note, 46 px − / + buttons, "AI-confirmed" tag when a confirmed AI suggestion contributed |
| CHI component | survey, final sweep, result | raw uncapped number, stacked contribution bar (survey), before/now bars (sweep), before/after bars + 4 facts (result), always with the "provisional, not a prediction of harm" note |
| Outcome banner | result | colour and icon from the evaluated status only |
| Desert Legacy Card | result (complete only) | 1080×1350 PNG, facts from `DGLegacy.legacyData(rec)` |

## 6. Motion
CSS only: marker stamp (0.6 s), trail draw (0.9 s), count "pop" (0.25 s), Raml bob when his message changes (0.5 s), Legacy Card reveal with walking footprints (≤1.6 s), drifting bag in the wind card (illustration). Everything is switched off under `prefers-reduced-motion: reduce`. Nothing blocks input.

## 6b. Interactions added in v0.5
- Mission briefing dialog (3 steps, native `<dialog>`, Esc closes, focus on the main button, replay from Journey).
- Raml idle animation (blink 5.5 s, tail swish 3.2 s) and walking the mission trail (SVG `animateMotion`, 1.3 s; replaced by a static position under reduced motion).
- Tap-to-collect scene: each item is a tap target of about 25 px on a 390 px phone (smaller than 44 px, so it is an extra shortcut; the 46 px − buttons stay the main, accessible control). It calls the same function as the − button.
- Guardian badges: medal tiles, earned = solid green medal with golden ring; locked = dashed tile that says how to earn it.
- Completion: 14-particle sand burst (1.1 s) and vibration (only after a real tap, never under reduced motion).

## 7. Content rules
- Reward complete, honest inspections, never the amount of waste. An already-clean camp gets the same Legacy Card ("Found it clean. Left it clean.").
- No leaderboards, no deposit promises, no official-certificate wording, no "camels saved".
- Illustrations that show counts (the camp scene in the final sweep) say they are illustrations, not measurements.
- AI is "beta", limited to the classes it knows, and every suggestion needs a human choice.

## 8. What was actually checked
- Contrast ratios above (calculated).
- No horizontal overflow at 320, 375, 390, 768 and 1280 px; touch targets ≥ 44 px (automated, `tests/screenshots.mjs`).
- Keyboard: every marker, counter, toggle and button is a native `<button>`, `<input>` or `<select>`; visible focus ring; the area panel moves focus to its heading and returns focus to the marker.
- Screen-reader labels on markers include the stop name, area and state.
- **Not checked:** a full WCAG 2.2 AA audit, real screen readers (TalkBack/VoiceOver), real sunlight readability, real phones.
