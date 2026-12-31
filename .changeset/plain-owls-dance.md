---
'@sl-design-system/form': patch
---

Fix required/optional marks in labels:

- Existing labels now update when the form switches between marking required and optional fields
- The `mark` of a slotted `<sl-label>` is no longer cleared when the form control is removed
