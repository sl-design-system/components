---
title: Date field
description: Lets the user type a date or pick one from a calendar.
layout: component
eleventyNavigation:
  key: Date field
  parent: Form
---

```html {.example .show-source}
<sl-form-field label="Date of birth">
  <sl-date-field></sl-date-field>
</sl-form-field>
```

## Usage

`<sl-date-field>` is an input with an attached calendar for selecting a date. Users can either
type a date or pick one from the calendar.

Use a date field when the task needs an exact date, such as a deadline, a birthday or an
appointment, and users benefit from fast typing combined with the visual confirmation of a
calendar. It also suits dates that must fall within a range, such as future dates only or dates
within a school year: `min` and `max` show the valid range in the calendar and are checked when the
form is validated.

Choose something else when:

- users only need an approximate or relative period, such as "next week" or "this month": use a
  [select](/components/form/select) or a [radio group](/components/form/radio-group) instead;
- users pick a start and an end date together: prefer a single date range picker over two date
  fields when one is available;
- the date picker should be part of the layout rather than in a popover: use a
  [calendar](/components/form/calendar);
- users enter a time: use a [time field](/components/form/time-field).

Wrap it in an [`<sl-form-field>`](/components/form/form-field) to add a label, hint and validation
messages. Without a form field or label, give it an accessible name with `aria-label`.

The order of the day, month and year, and the first day of the week in the calendar, follow the
locale. Set `first-day-of-week` to override the week start (`0` for Sunday, `1` for Monday).

### Keyboard interactions

| Key                             | Action                                                                                  |
| ------------------------------- | --------------------------------------------------------------------------------------- |
| Tab                             | Moves focus to the date segments, then to the calendar button.                          |
| 0–9                             | Types the focused segment; focus moves to the next segment when it is full.             |
| Arrow up / Arrow down           | Increases or decreases the focused segment.                                             |
| Arrow left / Arrow right        | Moves focus to the previous or next segment.                                            |
| Backspace / Delete              | Clears the focused segment.                                                             |
| Ctrl+A / Cmd+A                  | Selects the whole date, to copy or delete it.                                           |
| Enter / Space (calendar button) | Opens the calendar.                                                                     |
| Arrow keys (in the calendar)    | Moves focus to the previous or next day, or the same day in the previous or next week.  |
| Home / End (in the calendar)    | Moves focus to the first or last available day.                                         |
| Enter / Space (in the calendar) | Selects the focused date and closes the calendar, unless `require-confirmation` is set. |
| Escape                          | Closes the calendar and moves focus back to the calendar button.                        |

### Anatomy

<doc-component-anatomy>
  <sl-date-field value="2024-01-15" aria-label="Date of birth"></sl-date-field>
  <doc-component-anatomy-item selector=".parts" heading="Date segments">
    The day, month and year, which users can type or change with the arrow keys.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-field-button" heading="Calendar button">
    Opens a calendar to pick the date from.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=":host" heading="Container">
    Gives the field its border, background and clickable area.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Basic

```html {.example .show-source}
<sl-date-field></sl-date-field>
```

### Value

Set the `value` attribute to an ISO date string to preselect a date.

```html {.example .show-source}
<sl-date-field value="2024-01-15"></sl-date-field>
```

### Min and max

Restrict the selectable range with the `min` and `max` attributes.

```html {.example .show-source}
<sl-date-field min="2024-01-01" max="2024-12-31"></sl-date-field>
```

### Select only

Add `select-only` to prevent typing, so the date can only be chosen from the calendar. Use it when
typed values are likely to be invalid, or when users benefit from seeing the available dates. Avoid
it when users know the exact date or need to reach a date far away: typing is faster then.

```html {.example .show-source}
<sl-date-field select-only></sl-date-field>
```

### Week numbers

Add `show-week-numbers` to display week numbers in the calendar.

```html {.example .show-source}
<sl-date-field show-week-numbers></sl-date-field>
```

### Require confirmation

With `require-confirmation`, the calendar shows a Confirm button, and the selected date is only
set as the value once the user confirms it. Use it where an accidental selection could trigger an
action.

```html {.example .show-source}
<sl-date-field require-confirmation></sl-date-field>
```

### Required

Add `required` so a date must be entered. Inside an `<sl-form>`, the error message appears when
validation runs.

```html {.example .show-source}
<sl-form>
  <sl-form-field label="Due date">
    <sl-date-field required></sl-date-field>
  </sl-form-field>
</sl-form>
```

### Disabled and readonly

```html {.example .show-source .vertical}
<sl-date-field value="2024-01-15" disabled></sl-date-field>
<sl-date-field value="2024-01-15" readonly></sl-date-field>
```
