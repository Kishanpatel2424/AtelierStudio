# Screen contracts · reference v0.1
The supplied UX frames illustrate these target screens. The current browser prototype combines template browsing, design, materials, decoration, collections and export. The table tracks the original reference behavior and target production acceptance.

| Screen | User goal | Production acceptance | Prototype behavior |
|---|---|---|---|
| 01 Projects | Resume/create | Open existing document; distinguish local/cloud state; recover drafts | Local demo / template selection |
| 02 Library | Select garment | Search/filter templates by culture/category; clone immutable source | Six garment choices |
| 03 Design | Edit construction | Pick/move/resize/mirror supported components; bounds and undo | Click-to-select 3D parts and part inspector |
| 04 Pattern | Edit sewing panels | Real curves, seam lengths, mapping and validation | Illustrative panels reflect pocket values |
| 05 Materials | Assign material | Per-panel PBR and measured physics, material references | Shared styles and per-part fabric/color overrides |
| 06 Decoration | Create motifs and borders | Panel-local placement, clipping, repeat, curve mapping | Independent embroidery zones with motif, offset, size and thread color |
| 07 Collections | Coordinate looks | Versioned theme preview, explicit apply, retain garment edits | Palette selection and template preview |
| 08 Fit | Check garment | Calibrated solver, collisions, visual warnings and limitations | Explicit unavailable state |
| 09 Motion | Animate | Clip tracks, baked cloth, timeline playback, cancellation | Settings and time scrubbing only |
| 10 Render | Stage/export image | Preview scene, immutable job snapshot, progress and retry | Backdrop and output settings only |
| 11 Export | Handoff | Validate and export selected supported formats | JSON configuration and HD PNG download |

Cross-screen: one document, stable object IDs, persistent selection where relevant, history, no silent reset. Project switching requires separate document IDs and drafts; demo does not implement multi-project persistence. Templates must have valid sewing patterns before production use. Screen states: empty, loading, ready, dirty, saving, offline, conflict, error, unavailable. Jobs: queued, running, completed, failed, canceled; report actual backend state only. Mobile review is a separate acceptance target.
