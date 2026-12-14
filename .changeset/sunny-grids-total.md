---
'@sl-design-system/grid': minor
---

Add a grand totals row to the grid.

- Set `grand-totals-type` on a column to show a total: `number` for the sum or average, `text` for the count of non-empty values, or `boolean` for the count, fraction or percentage.
- Use `grand-totals-format` to fix a column's format, `grand-totals-label` to add a label, `grand-totals-menu` to let the user change the format of boolean totals, and `grandTotals` for custom content.
- Control numeric precision per column with `grand-totals-sum-fraction-digits` and `grand-totals-average-fraction-digits`.
- Use the grid's `grand-totals-position` (`bottom` by default, or `top`), `grand-totals-format` and `grand-totals-scope` (`all` or `page`) properties. Totals are calculated for all rows matching the active filters, across all pages.
