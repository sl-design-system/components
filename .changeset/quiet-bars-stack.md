---
'@sl-design-system/button-bar': minor
---

Align button bar spacing with the new adaptive tokens and stack buttons on mobile

- The gap between buttons now uses `--sl-space-adaptive-100`, and `--sl-space-adaptive-050` when all buttons are icon-only. The gap now follows the density, user group and device set at page or theme level.
- On mobile (viewport 600px and narrower) buttons with text stack vertically at full width, with a `--sl-space-adaptive-150` gap. Icon-only button bars stay in a row. The `reverse` attribute reverses the stacking order.
