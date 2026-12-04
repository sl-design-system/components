---
title: Time field
description: Lets the user enter a time, with an input for each unit.
layout: component
eleventyNavigation:
  key: Time field
  parent: Form
---

```html {.example .show-source}
<sl-form-field label="Start time">
  <sl-time-field></sl-time-field>
</sl-form-field>
```

## Usage

`<sl-time-field>` is an input for selecting a time. Users can type the hours and minutes, or pick
them from a list that opens from the clock button. It can be constrained to a range and to specific
step increments. For selecting a date, use a [date field](/components/form/date-field).

Use a time field when the task needs an exact clock time, such as a meeting, a booking or a
reminder. The stepped options in the list (for example every 15 minutes) make common times quick
to pick, while typing stays available for any time. It also works well in dense forms and
keyboard-heavy tools, because every part of it can be operated from the keyboard.

Avoid the time field for approximate or relative times, such as "morning" or "end of day", and for
durations, such as 01:30 for 90 minutes. Use a [select](/components/form/select) or a
[radio group](/components/form/radio-group) with the periods or durations instead.

Wrap it in an [`<sl-form-field>`](/components/form/form-field) to add a label, hint and validation
messages.

The time field always uses the 24-hour format, with hours from 00 to 23 and minutes from 00 to 59.
The separator between hours and minutes follows the locale: most locales use a colon (`16:30`), but
some, such as Finnish, use a dot (`16.30`).

### Anatomy

<doc-component-anatomy>
  <sl-time-field value="14:30" aria-label="Start time"></sl-time-field>
  <doc-component-anatomy-item selector=".parts" heading="Time segments">
    The hours and minutes, which users can type or change with the arrow keys.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-field-button" heading="Clock button">
    Opens a list of hours and minutes to pick the time from.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=":host" heading="Container">
    Gives the field its border, background and clickable area.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Basic

```html {.example .show-source}
<sl-time-field placeholder="Select a time"></sl-time-field>
```

### Value

```html {.example .show-source}
<sl-time-field value="14:30"></sl-time-field>
```

### Min and max

Restrict the selectable range with the `min` and `max` attributes.

```html {.example .show-source}
<sl-time-field min="09:00" max="17:00" placeholder="09:00 – 17:00"></sl-time-field>
```

### Steps

Use `hour-step` and `minute-step` to control the options in the list. The steps are shortcuts:
users can still type a time that is not on a step.

```html {.example .show-source}
<sl-time-field minute-step="15" placeholder="15-minute steps"></sl-time-field>
```

### Locale

The `locale` attribute changes the separator between hours and minutes. Write the `value` with the
separator of the locale.

```html {.example .show-source}
<sl-time-field locale="fi" value="14.30"></sl-time-field>
```

### Select only

Add `select-only` to prevent typing, so the time can only be picked from the list.

```html {.example .show-source}
<sl-time-field select-only minute-step="15"></sl-time-field>
```

### Required

Add `required` so a time must be entered. Inside an `<sl-form>`, the error message appears when
validation runs.

```html {.example .show-source}
<sl-form>
  <sl-form-field label="Start time">
    <sl-time-field required></sl-time-field>
  </sl-form-field>
</sl-form>
```

### Disabled and readonly

```html {.example .show-source .vertical}
<sl-time-field value="14:30" disabled></sl-time-field>
<sl-time-field value="14:30" readonly></sl-time-field>
```

## Accessibility

The time field is a group with a spin button for the hours and one for the minutes, each named after
its unit and read with its value, or "Empty". The group is one tab stop: users move between the hours
and minutes with the arrow keys. The clock button is labelled "Select time" and tells screen readers
whether the list is open. The list has a column of hours and a column of minutes; picking the
minutes closes it and moves focus to the minutes in the field, and Escape closes it and moves focus
back to the clock button.

Give every time field an accessible name. Inside an `<sl-form-field>`, the label does this for you;
see [form field accessibility](/components/form/form-field/#accessibility). Without a visible label,
set `aria-label` on the time field:

```html
<sl-time-field aria-label="Start time"></sl-time-field>
```

- Screen readers do not announce `min` and `max` on the spin buttons. When the valid range matters,
  say it in the hint, such as "Between 09:00 and 17:00".
- `select-only` blocks typing, so users have to use the list. Use it only when typing really is not
  an option.
- `readonly` keeps the hours and minutes focusable so users can read the time, but disables the clock
  button. `disabled` takes the whole field out of the tab order.

### Keyboard interactions

| Key                             | Action                                                             |
| ------------------------------- | ------------------------------------------------------------------ |
| Tab                             | Moves focus to the time, then to the clock button.                 |
| 0–9                             | Types the focused segment; focus moves on when the hours are full. |
| Separator, such as `:`          | Moves focus from the hours to the minutes.                         |
| Arrow up / Arrow down           | Increases or decreases the focused hours or minutes.               |
| Arrow left / Arrow right        | Moves focus between the hours and minutes.                         |
| Backspace / Delete              | Clears the focused hours or minutes.                               |
| Ctrl+A / Cmd+A                  | Selects the whole time, to copy or delete it.                      |
| Enter / Space (clock button)    | Opens the list of hours and minutes.                               |
| Arrow up / Arrow down (list)    | Moves focus through the hours or minutes in the current column.    |
| Arrow left / Arrow right (list) | Switches between the hours and minutes columns.                    |
| Enter / Space (list)            | Selects the focused option; selecting the minutes closes the list. |
| Escape                          | Closes the list and moves focus back to the clock button.          |
