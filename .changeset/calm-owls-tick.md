---
'@sl-design-system/date-field': patch
'@sl-design-system/date-range-field': patch
'@sl-design-system/time-field': patch
---

Fix users being able to change date field, date range field and time field with `aria-disabled="true"`

They can still be focused, but no longer be edited, and the picker does not open.
