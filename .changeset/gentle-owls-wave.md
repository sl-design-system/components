---
'@sl-design-system/data-source': patch
---

Fixed sorting of `Date` values in `ArrayListDataSource`; dates were compared by their string representation, which starts with the weekday
