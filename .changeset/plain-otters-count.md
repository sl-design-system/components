---
'@sl-design-system/progress-bar': minor
---

Add `max` and `segmented` properties

- `max` sets the value at which the progress is complete; it is 100 by default,
- `segmented` shows a segment for each unit of `max`, for progress over a number of items such as 3 out of 8 assignments. Screen readers announce the number of items instead of a percentage. The segments are left out when there is not enough space for them,
- Add the `label`, `helper`, `track` and `indicator` parts, to style the progress bar with `::part()`,
- Fix the state, such as "success", missing from the announcement when the progress is complete.
