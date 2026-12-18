---
'@sl-design-system/message-dialog': minor
'@sl-design-system/locales': patch
---

New `typeToConfirm` option: the dialog shows a text field, and the buttons marked with `requiresConfirmation` stay disabled until the user has typed the given text. Use it for destructive actions that are hard to undo. Pass a string, or `{ text, label }` for a custom label. `MessageDialog.confirm()` takes it as a third `options` argument and marks its OK button for you. The message dialog now depends on `@sl-design-system/form` and `@sl-design-system/text-field`.

Add the `sl.messageDialog.typeToConfirm` translation in Dutch, Italian, Polish and Spanish.
