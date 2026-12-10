# AI-assisted counting: status and plan

## Status today (10 Dec 2026)
- **Counting is manual.** The user counts items per category.
- An **optional** button "Suggest with AI" runs COCO-SSD (lite MobileNet v2, TensorFlow.js, Apache-2.0) in the browser. Code adapted from the earlier DesertGuard prototype.
- **First use needs signal**: the browser downloads TensorFlow.js and the model (a few MB) from jsDelivr / Google Storage. Offline use of the AI works only after that download has been cached; the rest of the app works offline from the first visit.
- COCO-SSD was trained on everyday photos, not desert litter. DesertGuard uses only these COCO classes: **bottle, cup, wine glass, banana, apple, orange, sandwich, pizza, donut, cake, hot dog**. Every other detection is ignored.
- It **cannot** see plastic bags, rope, wrappers, bottle caps, cans, tent pegs or coals, which are the highest-hazard desert items. Those are always counted by hand.
- It **cannot tell plastic from glass**: a "bottle" detection is offered as either plastic bottle or glass, and the user chooses.
- **Human confirmation:** detections are grouped by class with a confidence. Each group defaults to "Not litter / ignore"; the user picks a category and a number, then taps "Add my confirmed choices". AI suggestions can only raise counts, never lower them, and are never applied automatically. The record states "AI-assisted, confirmed by the user".
- **Not tested on real photos.** In the build environment the model CDN was blocked, so only the "model unavailable" path and the wording were tested. Accuracy is unknown until the evaluation below is done.

## Plan to 15 December
1. Collect 30–50 real campsite photos (with permission, no faces or number plates).
2. Hand-label about 30 of them for the categories the baseline can suggest (bottle, cup/foam, glass, food) and also the ones it cannot (bag, rope, wrapper), so its blind spots are measured too.
3. Run the COCO-SSD baseline on the labelled photos and report per-category precision and recall (docs/testing.md, method D).
4. Decide: if the baseline is useful for bottles/cups, keep it as "suggestions"; otherwise switch it off rather than show bad numbers.

## Plan to 19 December (stretch, only if 15 Dec is done)
Fine-tune a small detector on the four categories:
- Data: our labelled Liwa photos plus TACO (Trash Annotations in Context, github.com/pedropro/TACO). TACO images come from Flickr with their own licences; check the licence of each image used and credit it.
- Model: prefer **Apache-2.0** models (e.g. YOLOX-Nano, or RT-DETR in Hugging Face Transformers) so the repository can stay MIT-licensed. Ultralytics YOLOv8/11 are **AGPL-3.0**; using them would change the licence obligations of the whole project.
- Training: Google Colab free tier. Export to ONNX and run with ONNX Runtime Web (MIT) in the browser, cached by the service worker for offline use.
- Report the same metrics on a held-out set of Liwa photos. Publish labels as an open mini-dataset (CC BY 4.0) only for photos we own.

## Relevant research (prior art, not our results)
- Wang, Leonce, Hacid, Edirisinghe (2023). *Deep Neural Network Based Automatic Litter Detection in Desert Areas Using UAV Imagery.* ISNCC 2023, IEEE. Drone imagery of UAE desert; compares Faster R-CNN, SSD and YOLO. Shows desert litter detection is studied, from drones; DesertGuard targets phone photos at ground level during checkout.
- Sa'ad & Adebayo (2025). *YOLO-SAT: ... Enhanced YOLOv12 Model for Desert Waste Detection and Classification.* arXiv:2511.03888 (preprint, drone data).
