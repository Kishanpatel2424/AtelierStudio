---
paths:
  - "dist/**/*"
  - "apps/web/**/*"
  - "packages/**/*"
---
# Frontend rules
Read docs/ux/design-system.md and screen-contracts.md. Use semantic tokens, accessible primitives, TypeScript strict mode, named exports and feature-based organization. PascalCase components/types; camelCase functions/variables; kebab-case folders; colocate `.stories.tsx` and `.test.tsx`. Avoid `any` and unsafe assertions; parse unknown data at boundaries. Prefer composable functions and controlled inspector inputs. No duplicated design state. Keep GPU buffers, frame loops and pointer moves outside React state; memoize only after measurement. Use typed commands and explicit preview/commit/cancel. Where Storybook is available, fixtures cover normal, selected, disabled, loading, empty and error states. For the buildless prototype, use deterministic browser fixtures. Report screenshots, keyboard checks and measured performance, not invented results.
