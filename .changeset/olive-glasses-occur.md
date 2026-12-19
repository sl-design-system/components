---
'@sl-design-system/form': patch
---

Keep the `error-text` and `hint-text` slots of `<sl-error>` and `<sl-hint>` when the form field updates their text, and set the text after inserting them, which avoids a Chrome 156–159 crash when DevTools has the form field expanded
