---
'@sl-design-system/rich-text-editor': minor
---

Add new `<sl-rich-text-editor>` component, a form control for writing and formatting longer texts, built on ProseMirror. Its value is HTML:

- The `features` attribute picks what an editor can do (`default`, a feature name, or `-name` to remove one); the schema, toolbar and keyboard shortcuts follow it
- The `rows` attribute sets how many lines are visible at first; the editor grows with the text
- Formatting toolbar with a text style select, marks, link, lists, indent, quote and undo/redo; buttons reflect the selection
- Opt-in `code` and `character-count` features
- `RichTextEditor.register()` adds your own features, made with `defineFeature()`; the `features` property also takes features for a single editor
- Opt-in `checklist` feature in `@sl-design-system/rich-text-editor/features/checklist.js`; its `progress` option lets readers tick the items of a read-only editor, and saves those ticks separately from the value
- Opt-in `mentions` feature in `@sl-design-system/rich-text-editor/features/mentions.js`, to tag a person with a badge by typing `@`
- On touch devices the toolbar is docked above the on-screen keyboard while editing, links are added and edited in a bottom sheet, and the editor can open full screen
- Markdown shortcuts (`- `, `1. `, `> `, `## `) and `Ctrl/⌘+K` to add a link

```html
<sl-form-field label="Lesson description">
  <sl-rich-text-editor features="default character-count"></sl-rich-text-editor>
</sl-form-field>
```
