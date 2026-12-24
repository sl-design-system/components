---
'@sl-design-system/rich-text-editor': minor
---

Add new `<sl-rich-text-editor>` component, a form control for writing and formatting longer texts, built on ProseMirror. Its value is HTML:

- The `features` attribute picks what an editor can do (`default`, a feature name, or `-name` to remove one); the schema, toolbar and keyboard shortcuts follow it
- Formatting toolbar with a text style select, marks, link, lists, indent, quote and undo/redo; buttons reflect the selection
- Opt-in `code` and `character-count` features, and an opt-in `checklist` feature that is loaded on demand
- On touch devices the toolbar is docked above the on-screen keyboard while editing, links are added and edited in a bottom sheet, and the editor can open full screen
- Markdown shortcuts (`- `, `1. `, `> `, `## `) and `Ctrl/⌘+K` to add a link

```html
<sl-form-field label="Lesson description">
  <sl-rich-text-editor features="default checklist"></sl-rich-text-editor>
</sl-form-field>
```
