---
'@sl-design-system/form': patch
---

Keep the `error-text` slot of `<sl-error>` when the form field updates its message, and add the message after inserting the error, which avoids a Chrome crash when DevTools has the form field expanded
