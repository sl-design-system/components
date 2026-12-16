---
'@sl-design-system/menu': patch
'@sl-design-system/shared': patch
---

Position menus with CSS Anchor Positioning instead of the JavaScript-based `AnchorController`. Menus use a JavaScript fallback for SVG triggers and browsers without implicit anchor support.

Prevent pending JavaScript popover positioning results from applying after cleanup.
