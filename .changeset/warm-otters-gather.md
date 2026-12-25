---
'@sl-design-system/tool-bar': minor
---

Add `<sl-tool-bar-group>` to group related controls. Every group is a separate tab stop, is highlighted while it contains the focus and moves to the overflow menu as a whole. The keyboard navigation uses the `focusgroup` attribute, with `@microsoft/focusgroup-polyfill` for browsers that do not support it.

Toggle buttons are now supported in the tool bar, both for keyboard navigation and in the overflow menu. They also inherit `inverted` from the tool bar.
