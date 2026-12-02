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

`<sl-date-field>` is a text input with an attached calendar for selecting a date. Users can either
type a date or pick one from the calendar. For selecting a time, use a
[time field](/components/form/time-field).

Wrap it in an [`<sl-form-field>`](/components/form/form-field) to add a label, hint and validation
messages.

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

Add `select-only` to prevent typing, so the date can only be chosen from the calendar.

```html {.example .show-source}
<sl-date-field select-only></sl-date-field>
```

### Week numbers

Add `show-week-numbers` to display week numbers in the calendar.

```html {.example .show-source}
<sl-date-field show-week-numbers></sl-date-field>
```

### Disabled and readonly

```html {.example .show-source .vertical}
<sl-date-field value="2024-01-15" disabled></sl-date-field>
<sl-date-field value="2024-01-15" readonly></sl-date-field>
```

## API

See the [API reference](/api-reference/sl-date-field) for all attributes and properties.
