---
'@sl-design-system/combobox': patch
'@sl-design-system/date-field': patch
'@sl-design-system/date-range-field': patch
'@sl-design-system/select': patch
'@sl-design-system/tag': patch
'@sl-design-system/text-area': patch
'@sl-design-system/text-field': patch
'@sl-design-system/time-field': patch
---

Fix parts of disabled form controls that did not look or announce as disabled

- The text in date field and time field, the arrow in date range field, and tags are now grey
- The resize handle of text area is hidden
- `<sl-field-button>` and the button of select are now announced as disabled
