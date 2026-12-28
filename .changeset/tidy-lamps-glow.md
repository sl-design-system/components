---
'@sl-design-system/tree': minor
'@sl-design-system/locales': patch
---

Make the rows shown while children load unfocusable, and announce when loading starts and finishes

The "Loading" and skeleton rows can no longer be focused by keyboard or by click, and are hidden from assistive technology. The arrow keys, Home and End skip them, and focus stays on the same node when the children arrive, even when they push it out of view. The tree now announces with `ariaNotify()` when a node starts and finishes loading its children; nodes that load at the same time share one announcement.
