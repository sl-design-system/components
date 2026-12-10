---
'@sl-design-system/dialog': minor
---

Add a composed `sl-dialog-toggle` event to `<sl-dialog>`, emitted when the dialog opens or closes, with the native dialog element in `detail.dialog`. Components that need to stay above a modal dialog, such as the notification stack, can follow it into the top layer.

The native `<dialog>` element has no open event. Its `toggle` and `close` events don't bubble and don't cross shadow roots, so a listener on the document never sees them for a dialog inside a component such as `<sl-dialog>`. Hence this event.
