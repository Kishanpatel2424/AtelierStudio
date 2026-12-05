# Atelier Studio

Atelier Studio is a browser-first 3D design prototype for Indian and Western wear. It includes six silhouettes, clickable garment parts with an object inspector, independent construction and fabric controls, adjustable embroidery, four coordinated collections, and a 2160 × 2700 PNG export. Saved designs and the working draft are stored in the current browser. You can also export the design document as JSON.

## Repository layout

| Path | Contents |
| --- | --- |
| [apps/web/](apps/web/) | Studio UI, garment templates, shared geometry and rendering |
| [services/api/](services/api/) | Project API scaffold and contract references |
| [infra/](infra/) | Static build, private pilot environments, and blue-green runbook |
| `dist/` | Generated site served by Sites and the local preview |

## Run locally

Use Node.js 22 or newer and Python 3. From the repository root, build and serve the static site.

```sh
npm run build
python3 -m http.server 4173 --bind 127.0.0.1 --directory dist
```

Open [the local studio](http://127.0.0.1:4173). Rebuild after editing the UI source. The build has no external dependencies and Git ignores the generated files. The viewport uses WebGL when available and a depth-buffered Canvas renderer otherwise.

## Verify

```sh
npm test
```

For browser smoke testing, select an Indian and a Western template. Click a pocket or a sleeve in the 3D view, change its settings, and verify that the other side keeps its own values. Use Layers to select hidden parts and embroidery zones. Choose Whole garment for length, default fabric, and default colors. Rotate, undo, save, reload, and download the HD preview.

The geometry and materials are approximations for design exploration. The prototype has no measurement-based fit, cloth solver, sewing-pattern output, or account sync. See the [development phases](docs/ROADMAP.md) and the [feature and deployment plan](docs/FEATURES-AND-DEPLOYMENT.md) for the path from this prototype to a pilot.

Repository conventions live in [CLAUDE.md](CLAUDE.md), with the [shared design system](docs/ux/design-system.md) and [API contract guidelines](docs/api/GUIDELINES.md).
