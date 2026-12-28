---
'@sl-design-system/button': patch
---

The `icon-only` state now ignores content that is hidden with `display: none`, and updates when content is shown or hidden with CSS. A button with a text label that a media query hides, next to an icon that it shows, is now drawn as an icon-only button.
