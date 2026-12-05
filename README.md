# Atelier Studio

Atelier Studio is a browser-first 3D design prototype for Indian and Western wear. It includes six silhouettes, clickable garment parts with an object inspector, independent construction and fabric controls, adjustable embroidery, four coordinated collections, and a 2160 × 2700 PNG export. Saved designs and the working draft are stored in the current browser. You can also export the design document as JSON.

## Run locally

The prototype has no package installation or build step. From the repository root, run:

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Open http://localhost:4173 in a modern browser. The viewport uses WebGL when available and a depth-buffered Canvas renderer otherwise.

## Verify

```sh
node --test tests/studio.test.mjs
```

For browser smoke testing, select an Indian and a Western template. Click a pocket or a sleeve in the 3D view, change its settings, and verify that the other side keeps its own values. Use Layers to select hidden parts and embroidery zones. Choose Whole garment for length, default fabric, and default colors. Rotate, undo, save, reload, and download the HD preview.

The geometry and materials are approximations for design exploration. The prototype has no measurement-based fit, cloth solver, sewing-pattern output, or account sync. See the [development phases](docs/ROADMAP.md) and the [feature and deployment plan](docs/FEATURES-AND-DEPLOYMENT.md) for the path from this prototype to a pilot.

Repository conventions live in [CLAUDE.md](CLAUDE.md), with the [shared design system](docs/ux/design-system.md) and [API contract guidelines](docs/api/GUIDELINES.md).
