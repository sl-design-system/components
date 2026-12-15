---
'@sl-design-system/shared': minor
---

New `VisualViewportController`: while it observes, it sets `--_visual-viewport-block-start` and `--_visual-viewport-block-end` on the host, or on a target you pass, so an element can stay within the visible part of the page, for example above the iOS on-screen keyboard. It ignores pinch zoom.
