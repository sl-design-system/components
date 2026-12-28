---
'@sl-design-system/date-range-field': minor
---

Add new `<sl-date-range-field>` component for entering a start and end date, by typing them or by choosing a range in a calendar.

```html
<sl-form-field label="Booking dates">
  <sl-date-range-field name="dates" value="2026-03-14/2026-03-20"></sl-date-range-field>
</sl-form-field>
```

- The value is a `[start, end]` pair of dates; the `value` attribute and the submitted form value use the `YYYY-MM-DD/YYYY-MM-DD` format. Emits `sl-change` when the completed range changes
- Both dates can be typed or changed with the arrow keys. You can paste a complete date in either editor. Dates entered in reverse order are put in chronological order when focus leaves the field
- The picker shows a range calendar with two months, or one when there is not enough space; set `number-of-months="1"` to always show one month
- Supports `min`, `max`, `disabled-dates`, `indicatorDates`, `month`, `first-day-of-week` and `show-week-numbers` for the calendar, and `start-placeholder` and `end-placeholder` for the dates
- Supports `shape` (`rect`, `pill`) and `size` (`md`, `lg`)
- Use `readonly` to let users browse the calendar without changing the range, and `select-only` to only allow choosing the dates in the calendar
- Like the date field, it supports `require-confirmation`, slotted action controls with `hide-picker` and a custom calendar in the `calendar` slot
- Validates that the range is complete, within `min` and `max` and does not start or end on a disabled date; works with `required` and `<sl-form-field>`
- While the picker is open, it keeps keyboard focus inside the modal dialog. `Escape` first cancels an unfinished range and then closes the picker
- After a range is committed, focus returns to the start date and `ariaNotify()` announces the range
