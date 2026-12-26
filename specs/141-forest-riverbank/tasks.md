# Tasks

- [x] Add Forest riverbank gathers and reduced-motion feedback.
- [x] Add the editable timeline and browser design preview.
- [x] Verify play, saves, progression, design sources and local checks.

Playwright ran against Vite in Edge at 1440 × 900, 390 × 844, and 844 × 390. A fresh save verified the bronze gate, tree fall, wood and flint collection, Flint pickaxe crafting, and reload. A save prepared with the repository's bronze walkthrough verified mouse, Enter and Space, rapid phone taps, one grant per activation, both saved resources in Inventory, and the original Power spring. Motion was checked against canvas pixels with and without reduced motion.

Pixelorama 1.2.5 reopened the 500 × 500 project in headless mode and reported eight layers, 19 frames and three tags. Corner samples verified the opening composition covered the canvas. Cel samples verified the filled bucket and clay cut in their tagged ranges. The browser design preview showed the full square at desktop and 390 px phone widths. Mouse and emulated touch played both actions. Typecheck, lint, build and 95 targeted tests passed on the gameplay change. The full suite runs in pull request CI.
