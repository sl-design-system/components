---
'@sl-design-system/dialog': minor
---

Cancelling the dialog now works the same way everywhere, and you can choose how the user can dismiss it:

- New `closedby` attribute, which sets `closedby` on the `<dialog>`: `any` (default) lets the user cancel the dialog with Escape or by clicking outside it, `closerequest` only with Escape, and `none` only with an action in the dialog. In browsers that do not support it yet, the dialog does the same itself. `disable-cancel` is deprecated; use `closedby="none"` instead.
- New `sl-dialog-cancel` attribute: clicking a button with it cancels the dialog. On mobile, a first primary action with `sl-dialog-cancel` is shown as an icon-only ✕ button at the start of the header, named after the button's label; clicking it clicks the button.
- `sl-cancel` can now be prevented with `preventDefault()` to keep the dialog open. When the user presses Escape, the browser may not allow that.
- `requestClose()`, the `--request-close` command and the close button now emit `sl-cancel` before closing, and `requestClose()` uses the close transition in Safari and Firefox. The close button did not emit `sl-cancel` before.
- The value of `sl-dialog-close` (and `sl-dialog-cancel`) now becomes the return value of the dialog.
