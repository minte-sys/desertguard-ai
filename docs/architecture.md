# Architecture

DesertGuard is a static web app (HTML, CSS, plain JavaScript). No server, no build step, no account. It is hosted on GitHub Pages and installs as a PWA.

```mermaid
flowchart LR
  U[Camper's phone browser] --> UI[index.html + js/app.js]
  UI --> L[js/logic.js\nrules, CHI, outcome]
  L --> C[config/hazard-weights.js\nweights, areas, thresholds]
  UI --> S[js/store.js\nIndexedDB on the phone]
  UI --> D[js/detect.js\noptional AI beta]
  D -. first use only .-> CDN[(jsDelivr / Google Storage\nTF.js + COCO-SSD)]
  UI -. when online .-> OM[(Open-Meteo forecast API)]
  SW[sw.js service worker] --- UI
  SW -. caches .-> CACHE[(app files + model files)]
```

## Checkout flow
```mermaid
stateDiagram-v2
  [*] --> Before: Start checkout
  Before --> Areas: before photo OK + categories reviewed
  Areas --> After: each area photo or N/A reason
  After --> Result: after photo OK + fire answered + categories reviewed
  After --> Result: "Save as incomplete" (missing evidence)
  Result --> Complete: zero items left, no fire
  Result --> WasteRemains: any item left or fire still hot
  Result --> Incomplete: evidence missing
```

## Key decisions
| Decision | Why |
|---|---|
| All pass/fail rules in `js/logic.js` (pure functions) | One place to test; skipping screens cannot bypass `evaluate()` |
| Raw CHI stored, gauge capped only in the UI | The old 0–100 cap hid real improvements |
| IndexedDB for records with photos | localStorage holds about 5 MB; photos would fill it in a few checkouts |
| Photos resized to 640 px JPEG on the phone | Keeps each checkout to a few hundred KB |
| Location optional, rounded to 2 decimals (~1 km) | Privacy; GPS failure never invents coordinates |
| No server and no sync | Honest local-first design; records are exported or shared by the user |
| AI optional and behind one function (`DGDetect.suggest`) | Can be replaced by a desert-tuned model without touching the UI |

## Data stored on the phone
- `inspections`: id, timestamps, status, reasons, photos (data URLs), counts before/after, areas, fire answer, CHI before/after, reductions, location (if consented), counting method, export/share timestamps, config version.
- `reports`: unattended-waste reports (what, amount, note, location).
- `kv`: unfinished checkout draft, last forecast.
