---
'@sl-design-system/combobox': patch
'@sl-design-system/date-field': patch
'@sl-design-system/date-range-field': patch
'@sl-design-system/search-field': patch
'@sl-design-system/select': patch
'@sl-design-system/time-field': patch
---

Fix users being able to change readonly and disabled fields using a picker or the keyboard

- `showPicker()` does nothing when date field, date range field or time field is disabled or readonly
- The calendar button of a readonly date range field is now disabled, like in date field
- Pickers and lists close when the control becomes disabled or readonly
- Pressing Escape no longer clears a readonly search field
