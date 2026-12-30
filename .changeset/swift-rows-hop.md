---
'@sl-design-system/grid': minor
'@sl-design-system/locales': patch
---

Add keyboard support for dragging grid rows. The drag handle is now focusable: press Enter or Space to start moving the row, use the up and down arrow keys to choose a position and press Enter or Space again to drop it. Press Escape to put the row back.

The grid emits the same `sl-grid-dragstart`, `sl-grid-drop` and `sl-grid-dragend` events as when dragging with a pointer.

Each new position is announced using `document.ariaNotify()`. Browsers without `ariaNotify()` support do not announce them; use the [ariaNotify polyfill](https://github.com/github/arianotify-polyfill) if you need them there.
