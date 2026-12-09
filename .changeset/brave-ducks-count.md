---
'@sl-design-system/grid': minor
---

Added a `type` property to grid columns, which defaults to `string`:

- `type="number"` formats values with `Intl.NumberFormat`, aligns them to the end and renders tabular numbers
- `type="date"` formats `Date` objects, timestamps and date strings with `Intl.DateTimeFormat` and renders tabular numbers
- the new `formatOptions` property is passed to the formatter for the column type, for example for currencies, percentages or date and time styles
