---
'@sl-design-system/date-field': patch
'@sl-design-system/form': patch
---

Localize date segment labels when `Intl.DurationFormat` is unavailable and display validation messages for form controls that are already invalid on first render.

Keep application errors set with `setCustomValidity()` until they are cleared or replaced. Ignore outdated asynchronous validation results when a newer validation has started or the error has been cleared.
