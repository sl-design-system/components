---
'@sl-design-system/dialog': minor
---

Removed the body animation on mobile: the page behind the dialog no longer scales down and moves when the dialog opens. The dialog itself still slides in from the bottom, and scrolling is still disabled while it is open.

The `disable-body-animation` attribute (`disableBodyAnimation` property) is deprecated: it no longer has any effect and will be removed in the next major version. The `sl-dialog-enter` and `sl-dialog-leave` classes are no longer added to `<html>`.
