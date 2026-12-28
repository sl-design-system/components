---
'@sl-design-system/dialog': major
---

Use `MediaQueryController` instead of `MediaController`, and style the mobile layout with the `mobile` custom state instead of media queries. The dialog looks the same, and the styles keep their specificity, so the styles of a subclass still override them.

Breaking: `Dialog` now attaches its `ElementInternals` itself, and an element can only call `attachInternals()` once. To migrate, a subclass that calls `this.attachInternals()` should use `this.elementInternals` instead.
