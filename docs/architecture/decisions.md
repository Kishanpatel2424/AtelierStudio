# Decision register — proposed, pending owner review
| ID | Recommendation | Alternative / decision gate |
|---|---|---|
| ADR-01 | Storybook-first, Figma optional | Approve design system and 3 designer usability sessions before scaling |
| ADR-02 | Desktop browser, reduced mobile | Native desktop only if browser benchmark fails |
| ADR-03 | Next.js/React/TS; static hosting if compatible | Select exact supported versions after compatibility test |
| ADR-04 | Konva + Three.js | Benchmark selection, rendering and memory with representative garment |
| ADR-05 | Canonical document + typed commands | Approve schema, units, ownership, undo and migration before component proliferation |
| ADR-06 | TS kernel first, Rust/WASM if measured need | Port one geometry operation and compare latency/complexity |
| ADR-07 | Offline Blender first | Interactive XPBD after reference cloth tests; WebGPU optional |
| ADR-08 | Shirt + kurti first | Add blazer/trousers/lehenga only after real pattern validation |
| ADR-09 | Local first, IndexedDB | Cloud sync with revision conflict UX; no realtime collaboration MVP |
| ADR-10 | Spring Boot modular monolith | Extract workers first; services only when needed |
| ADR-11 | Postgres + R2 | Choose provider region, backup, retention, budget before live data |
| ADR-12 | Local jobs then durable cloud queue | Confirm GPU cost/region/quotas and job timeout before provisioning |
| ADR-13 | Own/license all assets | Record source, redistribution/derivative rights; legal review for proprietary tools |
| ADR-14 | No commerce or fit guarantees in MVP | Require physical garment samples and production signoff |

ADR format: ID/title; status (proposed/accepted/superseded); date; owner; context; options; decision; consequences; validation; rollback; related links. Do not mark accepted without owner approval.

[ADR-015](adr-015-studio-source-layout.md) records the layout implemented for the existing prototype.
