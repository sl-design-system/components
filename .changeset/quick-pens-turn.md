---
'@sl-design-system/button': patch
'@sl-design-system/toggle-button': patch
---

Render the tooltip before the inner button, so `@microsoft/focusgroup-polyfill` no longer skips buttons with a tooltip when navigating backwards.
