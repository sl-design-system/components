---
'@sl-design-system/data-source': patch
---

Fixed sorting of dates in `ArrayListDataSource`:

- `Date` values are compared by time; they were compared by their string representation, which starts with the weekday
- ISO 8601 date strings are compared by time, so strings with different offsets sort correctly
- invalid dates sort before valid dates, like empty values
