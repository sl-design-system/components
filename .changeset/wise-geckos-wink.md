---
'@sl-design-system/message-dialog': minor
'@sl-design-system/locales': patch
---

New `typeToConfirm` option: the dialog shows a text field, and a button marked with `requiresConfirmation` only continues once the user has typed the given text, ignoring case and surrounding whitespace. Until then, clicking it shows an error on the text field and keeps the dialog open. Use it for destructive actions that are hard to undo. Pass a string, or `{ text, label }` for a custom label. `MessageDialog.confirm()` takes it as a third `options` argument and marks its OK button for you. The message dialog now depends on `@sl-design-system/form` and `@sl-design-system/text-field`.

Pressing Enter or Space on a button no longer cancels the dialog as if the backdrop was clicked.

Add the `sl.messageDialog.typeToConfirm` and `sl.messageDialog.typeToConfirmError` translations in Dutch, Italian, Polish and Spanish.
