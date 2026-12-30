---
'@sl-design-system/calendar': patch
---

Improve range selection in `sl-calendar`:

- Update typography, date colors, spacing and navigation focus rings in the day, month and year views of every `sl-calendar` with `mode="range"`, including standalone calendars.
- A moving pointer now takes priority over keyboard focus when previewing a range,
- The range preview is cleared when focus leaves the calendar, while the selected start date is kept,
- Only the start and end of a range are exposed as selected to assistive technology, no longer the days in between,
- Fix the initial focus landing on a day of an adjacent month when the displayed month contains neither today nor a selected date.
- Let a containing picker handle calendar announcements and announce a completed range when it applies the selection.
