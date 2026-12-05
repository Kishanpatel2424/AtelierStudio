# Atelier Studio design system

The checked-in prototype uses a dark shell, warm neutral stage, muted gold for primary actions, and blue for selection. The supplied UX frames guide the production information architecture. Use the effective prototype tokens below for new prototype features.

| Role | Prototype value | Usage |
| --- | --- | --- |
| UI font | `--font-ui` · Inter, Segoe UI, system-ui, sans-serif | Labels, body, navigation, toolbars, menus, help text, units and readouts |
| Display font | `--font-display` · Georgia, Times New Roman, serif | Wordmark, main titles and collection headings |
| Shell and panel | `--page` #151614, `--panel` #21221F, `--panel-raised` #292A25 | Main shell, inspector, layers and grouped controls |
| Border and text | `--border` #363730, `--text` #F3F0E8, `--muted` #B2B1A5 | Separators, labels and supporting text |
| Primary action | `--gold` #E4C891 | Save, apply and other primary actions |
| Focus and selection | `--selection` #A4C9DD and the shared Layers selection treatment | Keyboard focus, active layers and viewport selection |
| Stage | Warm linen tones with `--stage-ink` #302D27 | Garment preview, camera controls and preview labels |

Base UI text is 16px. Prefer 14px for controls and labels and reserve 12–13px for secondary metadata. Use the 4px spacing grid, rounded controls and distinct panel boundaries. Keep labels and controls readable at browser zoom and on narrow screens. Use tabular numbers for values that change during editing. Load new typefaces only with a documented license and reuse the same font token across screens.

## Layout and interaction

- Desktop workspaces use Layers or Templates at left, the interactive viewport in the center, and the object inspector on the right. Preserve the narrow layout order of preview, inspector, and garment library.
- Select a part with the pointer or the Layers list. Keep selection clear through a highlight and a text label. Maintain visible focus. Label icon buttons and expose keyboard equivalents for pointer actions.
- Preview during a gesture and commit one history entry when the user finishes. Expose the current value and units on editable controls. The prototype uses relative percentages and the production pattern editor will use explicit measurement units.
- Reuse page and panel states for loading, empty, error, conflict and unsupported actions. The interface presents real completion states for save, render and export.
- Review desktop at 1440 × 900 and 1280 × 800 and narrow layouts around 390 × 844 when practical. Check shortcuts, labels, contrast and focus order. Use the same fixtures in UI tests and stories.
