# DesertGuard: user test of the working core (15 Dec 2026)

Tatweer Hackathon Edition 2 · Track 1: Environment · Milestone 3

**Try it live:** https://minte-sys.github.io/desertguard-ai/

## What works today

DesertGuard is a phone checkout for leaving a desert campsite, guided by Raml, a camel companion. You take a before photo and count the litter by type. Then you walk four stops around the camp (tent, cooking area, surrounding ground, edge of the camp), taking a photo at each stop or marking it "not applicable" with a reason. You take an after photo, update the counts and answer two safety questions: is the fire out, and is any gas canister damaged.

The app works out a Camel Hazard Index before and after, and gives one honest result:
- no visible waste recorded (with a Cleanup Record and a Desert Legacy Card),
- waste still recorded (it lists what is left, most hazardous first), or
- inspection incomplete.

Everything stays on the phone and nothing is uploaded.

## How I tested it

I couldn't get testers to a real campsite, so I used **simulated campsites**: everyday places with a few ordinary items (bottles, a book, a cap) standing in for litter. The testers used the real live app. I told them only: "Imagine you are leaving a desert camp. Use this to check you left nothing behind." I didn't help them during the test.

## Tester 1

| | |
|---|---|
| Role | Friend |
| How | Remotely, by link, on 15 Dec, on their own phone |
| Place | Simulated campsite with everyday items |

## Tester 2

| | |
|---|---|
| Role | Friend |
| How | In person on 15 Dec, using my iPhone (Safari) |
| Place | Simulated campsite on a café table, with a bottle, a book and a few small items |
| Time | About 9 minutes (16:51 to 17:00) |
| Stops | 3 of 4 photographed, 1 marked "not applicable" with a reason |
| Items before → after | 5 → 2 |
| Camel Hazard Index | 41 → 13 (68% lower) |
| Safety questions | No fire, no gas canister |
| Result | "Waste still recorded: cleanup not finished" |

What happened: he took the before photo, counted the items, finished all four stops on the map and did the final sweep. He left 2 items (a food wrapper and a bottle cap) on the after count. The app didn't give a Legacy Card. It showed "cleanup not finished", and Raml told him to pick up the food wrapper first because it has the highest hazard weight. The after photo was taken from a lower angle than the before photo, so the app showed its "photo looks quite different, try the same spot and angle" hint.

In his words: "It worked fine."

| Before photo | Mission map | Counting |
|---|---|---|
| ![](testing/dg-t2-1-before-photo.jpg) | ![](testing/dg-t2-2-mission-map.jpg) | ![](testing/dg-t2-3-counts.jpg) |

| Safety questions | Result | Inspection summary |
|---|---|---|
| ![](testing/dg-t2-4-safety.jpg) | ![](testing/dg-t2-5-result.jpg) | ![](testing/dg-t2-6-summary.jpg) |

## What I learned and what I will change by 19 Dec

- The core flow works from start to finish: photos, four stops, counts, safety questions and an honest result.
- The "not finished" result did its job. It didn't reward a partial cleanup, and it said what to pick up first.
- Lining up the after photo with the before photo is hard. **By 19 Dec:** show the before photo faintly on top of the camera view as a guide.
- "It worked fine" doesn't tell me much. **By 19 Dec:** ask each tester what was confusing and what they would change.
- **Safety fix after the test:** a review showed that the old gas-canister advice was unsafe. In v0.5.1, the app now says: don't move or transport a damaged canister, move everyone away, and call Civil Defence on 997 if you suspect a leak.

## Honest notes

- These were simulated campsites, not real Al Dhafra desert camps.
- Tester 2's run was on v0.5 (the summary shows "Index config v0.3.0"). The canister wording was fixed afterwards in v0.5.1 (config v0.3.1).
- The counts are entered by the user. The record is self-reported, not an official certificate.
- The Camel Hazard Index is a provisional priority score based on published research on camels and plastic. It is not a prediction of harm.
- No names, faces or number plates appear in the screenshots.
