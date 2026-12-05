# Atelier Studio development phases

| Phase | Deliverables | Exit criteria |
| --- | --- | --- |
| 1. Interactive prototype | Six editable Indian and Western templates, shared design state, live 3D orbit and close-up, direct part selection, part-specific construction and material controls, independent embroidery placement, four collections, local saves, JSON and HD PNG export, owner-only Sites deployment. | A designer can choose a silhouette, click a visible part to inspect and edit it, undo an edit, save and reopen the design, apply a palette, and download a preview. |
| 2. Pattern authoring | Start with the classic kurti and tailored shirt. Model 2D panels, seams, and stitch lines in millimeters. Anchor pockets, trims, and motifs to panel coordinates. Add direct placement controls and map the same document to 2D and 3D. | A patternmaker reviews both blocks. Paired seam lengths remain within an agreed tolerance, and changes round-trip without losing placements. |
| 3. Private design workspaces | Add authenticated project storage, design revisions, reusable material and embroidery libraries, and access controls. Use a Spring Boot modular backend and PostgreSQL if architecturally approved. | Two test accounts cannot read each other's projects or assets. Saved designs reopen across devices, and concurrent edits recover without silent overwrites. |
| 4. Fit and rendering | Prototype avatar measurements, calibrated fabric drape, collision handling, and repeatable render jobs. Benchmark locally before choosing hosting for rendering. | Validate fit against sewn samples and agree on fit and runtime thresholds with a patternmaker before publishing fit claims. |
| 5. Tailor pilot | Export reviewed production formats, add a construction spec sheet, and test order handoff with a small group of tailoring partners. | Pilot partners can reproduce a reviewed design from the exported files. Any wider launch requires owner approval. |

The static studio is available for review. The [free-tier pilot infrastructure](../infra/README.md) defines the deployment path for development, staging and production. Phases 2–5 remain planned.

The [feature and deployment plan](FEATURES-AND-DEPLOYMENT.md) maps each phase to features, services, tools and infrastructure.
