---
'@sl-design-system/tool-bar': minor
---

Add `<sl-tool-bar-group>` to group related controls. Every group is a separate tab stop, is highlighted while it contains the focus and moves to the overflow menu as a whole. The keyboard navigation uses the `focusgroup` attribute. Load `@microsoft/focusgroup-polyfill` in your application for browsers that do not support it, such as Firefox and Safari.

Toggle buttons are now supported in the tool bar, both for keyboard navigation and in the overflow menu. Toggle buttons and toggle groups also inherit `inverted` from the tool bar.
