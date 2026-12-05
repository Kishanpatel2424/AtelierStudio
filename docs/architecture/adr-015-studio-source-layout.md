# ADR-015 Studio source and output layout

**Status** Implemented for the current prototype
**Date** 2026-12-05
**Scope** Prototype source, deployment output and garment definitions

The editor previously lived in the same directory Sites served. Garment-specific defaults, geometry and part availability were spread across the design model, mesh and layers.

Keep browser source in `apps/web/src/`, the project API scaffold in `services/api/` and build and deployment tooling in `infra/`. Generate the existing static layout in `dist/` using Node.js. Keep the browser delivery model and its current web dependencies. Introducing a bundler or framework would require a separate migration and a compatibility check for the 3D interaction.

Give each garment a catalog definition with its silhouette profiles, defaults and part configuration. Derive layer availability and mesh construction from that configuration. Reuse builders for shells, sleeves, collars, pockets, closures and embroidery. Add a builder when a garment introduces a new construction that existing components cannot express.

The change adds a build step with no external packages or hosted services. It keeps existing template and part IDs and the design document version. Validate with the editor test suite and compare normalized designs, selectable IDs and mesh bytes for all six templates before and after the migration.

Sites continues to use the `dist/` output path. To roll back, restore the previous source revision and use its checked-in static bundle.
