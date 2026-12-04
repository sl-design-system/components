---
title: Calendar
description: Shows a month of dates to browse, and lets the user select a date or a date range.
layout: component
eleventyNavigation:
  key: Calendar
  parent: Form
---

`<sl-calendar>` shows a month view in the page, for browsing dates and selecting a date or a date
range.

```html {.example .show-source}
<div role="group" aria-label="Choose an exam date">
  <sl-calendar show-today></sl-calendar>
</div>
```

## Usage

Use a calendar when seeing the dates in a full month helps users choose: when weekdays, weekends,
holidays, deadlines or booked days matter for the choice, or when users need to orient themselves
in time, such as checking which weekday a date falls on, before they select a date.

The calendar is shown in the layout. When users mainly need to enter a specific date, use a
[date field](/components/form/date-field) instead: it combines typing with a calendar in a popover.
For relative periods, such as "next week", use a [select](/components/form/select) or a
[radio group](/components/form/radio-group).

Listen for the `sl-change` event to get the selected date, or the selected range as two dates in
chronological order.

Month names, day names and the first day of the week follow the locale. Set `first-day-of-week` to
override the week start (`0` for Sunday, `1` for Monday).

The package also contains `<sl-month-view>`, which renders the grid of a single month without the
header and navigation. Use it to build your own calendar layouts; see the
[`<sl-month-view>` API reference](/api-reference/sl-month-view).

### Anatomy

<doc-component-anatomy>
  <sl-calendar
    indicator-dates='[{"date":"2025-09-24T00:00:00","color":"red","label":"Exam"}]'
    min="2025-09-01T00:00:00"
    selected="2025-09-17T00:00:00"
    show-week-numbers></sl-calendar>
  <doc-component-anatomy-item selector=".month-year-controls" heading="Month and year">
    Shows the month and year on display; click them to jump to another month or year.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=".arrows" heading="Navigation buttons">
    Move to the previous or next month.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=".weekdays" heading="Weekdays">
    Name the days of the week, in the order of the locale.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="td[part~='week-number']" heading="Week number" optional>
    Shows the number of the week in the year.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="table[role='grid']" heading="Days">
    The grid of days users browse and select from.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="[part~='selected']" heading="Selected date">
    Shows which date is selected.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="[part~='indicator']" heading="Indicator" optional>
    Highlights a date with a special meaning, such as an exam or a deadline.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=".helper-text" heading="Range hint" optional>
    Tells users which dates they can select when there is a minimum or maximum date.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Selected date

Set `selected` to a date to preselect it; the calendar opens on that month. Use `month` to open on
another month without selecting a date.

```html {.example .show-source}
<sl-calendar selected="2025-09-17T00:00:00"></sl-calendar>
```

### Date range

Set `mode="range"` to select a start and an end date. Provide a selected range through `range`; the
order of the two dates does not matter. After the first date is chosen, moving the pointer or
keyboard focus across the calendar previews the range, and the same date can be selected twice for
a one-day range. Use `number-of-months="2"` to show two months side by side; the calendar falls back
to one month when there is not enough space.

```html {.example .show-source}
<sl-calendar
  mode="range"
  number-of-months="2"
  range="2025-09-17T00:00:00,2025-09-22T00:00:00"></sl-calendar>
```

### Today

Add `show-today` to highlight today's date, so users can orient themselves in the month.

```html {.example .show-source}
<sl-calendar show-today></sl-calendar>
```

### Week numbers

Add `show-week-numbers` to show the week numbers next to each week.

```html {.example .show-source}
<sl-calendar show-week-numbers></sl-calendar>
```

### First day of the week

Set `first-day-of-week` to start the week on another day than the locale does, such as `0` for
Sunday.

```html {.example .show-source}
<sl-calendar first-day-of-week="0" month="2025-09-01T00:00:00"></sl-calendar>
```

### Min and max

Use `min` and `max` to limit the dates users can select. Dates outside the range stay visible but
cannot be selected, and a hint below the calendar tells users which dates are available. `min` and
`max` don't change the month the calendar opens on, so set `month` (or `selected`) as well when the
range is not in the current month.

```html {.example .show-source}
<sl-calendar
  max="2025-09-26T00:00:00"
  min="2025-09-08T00:00:00"
  month="2025-09-01T00:00:00"></sl-calendar>
```

### Disabled dates

List dates that cannot be selected, separated by commas, in `disabled-dates`.

```html {.example .show-source}
<sl-calendar
  disabled-dates="2025-09-10T00:00:00,2025-09-11T00:00:00,2025-09-12T00:00:00"
  month="2025-09-01T00:00:00"></sl-calendar>
```

### Indicator dates

Use `indicator-dates` to mark dates with a special meaning, such as exams or deadlines, without
changing whether they can be selected. Each indicator has a `date`, an optional `color` (`blue`,
`red`, `yellow`, `green` or `grey`) and an optional `label`. Always add a label: it describes the
indicator to screen reader users and in a tooltip (see [Accessibility](#accessibility)).

```html {.example .show-source}
<sl-calendar
  indicator-dates='[
    {"date": "2025-09-05T00:00:00", "color": "blue", "label": "Homework deadline"},
    {"date": "2025-09-12T00:00:00", "color": "yellow", "label": "Parent-teacher meeting"},
    {"date": "2025-09-18T00:00:00", "color": "red", "label": "Exam"}
  ]'
  month="2025-09-01T00:00:00"></sl-calendar>
```

### Readonly

Add `readonly` to show the dates without letting users select one.

```html {.example .show-source}
<sl-calendar readonly selected="2025-09-17T00:00:00"></sl-calendar>
```

## Accessibility

The days of `<sl-calendar>` are a grid of buttons. Each day is announced with its full date, such
as "17, Wednesday September 2025", and whether it is selected; today is marked as the current date.
Dates that cannot be selected, because they are disabled or outside `min` and `max`, are disabled
buttons, so keyboard focus skips them. The calendar announces the new month when the user moves to another month, and in
range mode it announces the first date and the selected range.

When the calendar is used on its own, without a labelled control around it, wrap it in an element
that names its purpose, such as `<div role="group" aria-label="Choose an exam date">` or a section
with a visible heading. `aria-label` and `aria-labelledby` on `<sl-calendar>` itself are not passed
on to the grid of days, so they don't name the calendar.

Things to keep in mind:

- Always give indicator dates a `label`. The color alone means nothing to screen reader users or to
  people who can't tell the colors apart; the label is read as the description of the day.
- When you set `min` or `max`, the calendar explains which dates are available, below the calendar
  and to screen readers when focus enters the grid.
- In range mode, users can press Escape to start over after choosing the first date.
- With `readonly`, the days are disabled too, so keyboard users cannot move through them. Use it to
  show dates, not as a way to browse them.

### Keyboard interactions

| Key                      | Action                                                                                       |
| ------------------------ | -------------------------------------------------------------------------------------------- |
| Tab                      | Moves focus between the month and year buttons, the navigation buttons and the grid of days. |
| Arrow left / Arrow right | Moves focus to the previous or next day, and on to the previous or next month at the edge.   |
| Arrow up / Arrow down    | Moves focus to the same day in the previous or next week.                                    |
| Home / End               | Moves focus to the first or last available day in the grid.                                  |
| Enter / Space            | Selects the focused date.                                                                    |
| Escape                   | Cancels an unfinished date range selection.                                                  |
