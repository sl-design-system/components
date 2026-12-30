---
'@sl-design-system/shared': minor
---

Add utilities for hiding items that don't fit in the available space:

- `OverflowController` in `@sl-design-system/shared/controllers/overflow.js` determines which items fit, and updates that when sizes change
- `calculateOverflow()` in `@sl-design-system/shared/helpers/calculate-overflow.js` is the calculation it uses
