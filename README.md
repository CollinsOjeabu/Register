# REGISTER.

An independent digital print study. Explore four ink plates (C, M, Y, K), alter their registration, and pull your own print.

## Stack

Native web technologies only: no framework, no build step, no dependencies.

- **HTML**: `index.html`
- **CSS**: `css/register.css` (layout, responsive rules, hero entrance), `css/motion.css` (Motion 2.0: "The Rolling Impression")
- **JavaScript**
  - `js/hero-intro.js`: first-visit hero entrance gate (CSS owns every motion track)
  - `js/print-engine.js`: deterministic Canvas 2D screen-print engine (plates, halftone, paper grain, PNG poster export)
  - `js/register.js`: pinned separation scene and the live Registration Lab controls
  - `js/motion.js`: progressive-enhancement motion layer (scroll reveals, lab wipe, footer registration, hover inspection)
- **Assets**: `assets/*.webp`

All motion respects `prefers-reduced-motion`.

## Run locally

Open `index.html` directly, or serve the folder:

```sh
python -m http.server 8000
```
