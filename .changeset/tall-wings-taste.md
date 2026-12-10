---
'@sl-design-system/dialog': minor
---

Add a composed `sl-dialog-toggle` event to `<sl-dialog>`, emitted when the dialog opens or closes, with the native dialog element in `detail.dialog`. Components that need to stay above a modal dialog, such as the notification stack, can follow it into the top layer.
