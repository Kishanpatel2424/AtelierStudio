---
paths:
  - "apps/web/src/garments/**/*"
  - "apps/web/src/render/camera.mjs"
  - "engines/**/*"
  - "workers/**/*"
  - "packages/editor-core/**/*"
  - "packages/design-schema/**/*"
  - "packages/graphics-*/**/*"
---
# Garment kernel and compute
Keep garment-specific profiles, defaults and component placement in the [template definitions](../../apps/web/src/garments/templates/). Build reusable geometry under `apps/web/src/garments/geometry/` and keep the layer list and mesh on the same template configuration.
Use stable IDs, physical millimeters and explicit orientation; no mesh index persistence. Version schemas and deterministic fixtures. Validate finite numbers, closed boundaries, self-intersections, seam attachment references and component bounds. Store panel-local anchors and preserve across remesh; topology edits may invalidate anchors and must surface repair. Mesh and render outputs are derived, not authoritative. One gesture one command; invalid commit leaves previous document unchanged. Revision-tag worker requests and discard stale results. Prefer incremental recompute; measure before native port. Separate simulation from render. Jobs pin design/asset/engine versions; cache with tenant isolation, content hash and config; support cancel/retry/timeouts. Label unsupported physics and fit. Test invariants, degenerate curves, mirror, undo, stale results, reproducibility and physical samples.
