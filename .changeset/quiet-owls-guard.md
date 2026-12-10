---
'@sl-design-system/dialog': minor
---

Made the `render*()` methods protected

`renderHeader()`, `renderBody()`, `renderFooter()`, `renderActions()`, `renderPrimaryActions()` and `renderSecondaryActions()` are only meant to be overridden when you extend the `Dialog` class, so they are now `protected`. Subclasses can still override them and call `super`. Code that calls them from outside a subclass no longer compiles in TypeScript; use the dialog's slots instead.
