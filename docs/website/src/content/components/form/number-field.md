---
title: Number field
description: A text field for entering numbers.
layout: component
eleventyNavigation:
  key: Number field
  parent: Form
---

```html {.example .show-source}
<sl-form-field label="Quantity">
  <sl-number-field min="0" step="1"></sl-number-field>
</sl-form-field>
```

## Usage

`<sl-number-field>` is an input for numeric values. It supports minimum and maximum bounds, a step
increment, optional step buttons, and locale-aware formatting for currencies, percentages and units.

Use a number field when:

- users adjust a value in steps within a well-defined, preferably small, range, such as a quantity,
  a measurement or a numeric setting; the step buttons help avoid typing errors;
- the value needs formatting, such as a currency symbol, a percentage sign or a unit, so users
  recognise what they are entering.

When users choose from a small, fixed set of numbers, use a [select](/components/form/select)
instead: it is quicker and rules out invalid values. For free-form text, use a
[text field](/components/form/text-field).

Wrap it in an [`<sl-form-field>`](/components/form/form-field) to add a label, hint and validation
messages.

The field validates the value against `min` and `max`, and shows an error when the text is not a
valid number. The value is formatted, with thousand separators for example, when the field loses
focus.

### Anatomy

<doc-component-anatomy>
  <sl-number-field step-buttons="edges" value="3" min="0" max="10" aria-label="Quantity"></sl-number-field>
  <doc-component-anatomy-item selector="sl-field-button.minus" heading="Step down button" optional>
    Lowers the value by one step.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="input" heading="Input">
    Shows the formatted number and lets users type a value.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-field-button.plus" heading="Step up button" optional>
    Raises the value by one step.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=":host" heading="Container">
    Gives the field its border, background and clickable area.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Min, max and step

```html {.example .show-source}
<sl-number-field min="0" max="10" step="2" placeholder="0–10"></sl-number-field>
```

### Step buttons

Use the `step-buttons` attribute to show increment/decrement buttons, either at the `end` or on both
`edges`.

```html {.example .show-source .vertical}
<sl-number-field step-buttons="end" placeholder="End"></sl-number-field>
<sl-number-field step-buttons="edges" placeholder="Edges"></sl-number-field>
```

### Formatting

The `format-options` attribute takes the same options as
[`Intl.NumberFormat`](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat),
so you can format the value as a currency, percentage or unit.

```html {.example .show-source .vertical}
<sl-number-field format-options='{"style":"currency","currency":"EUR"}' placeholder="Amount"></sl-number-field>
<sl-number-field format-options='{"style":"percent"}' placeholder="Percentage"></sl-number-field>
<sl-number-field format-options='{"style":"unit","unit":"kilometer"}' placeholder="Distance"></sl-number-field>
```

### Required

Add `required` so the field must have a value. Inside an `<sl-form>`, the error message appears when
validation runs.

```html {.example .show-source}
<sl-form>
  <sl-form-field label="Number of students">
    <sl-number-field max="30" min="1" required></sl-number-field>
  </sl-form-field>
</sl-form>
```

### Disabled and readonly

```html {.example .show-source .vertical}
<sl-number-field value="42" disabled></sl-number-field>
<sl-number-field value="42" readonly></sl-number-field>
```

## Accessibility

The number field is a native text `<input>` with a numeric keyboard on touch devices. It copies
`aria-label`, `aria-labelledby`, `aria-required` and `aria-disabled` from `<sl-number-field>` to the
input, and marks it as invalid when the value is not a number or is outside `min` and `max`.

Give every number field an accessible name. Inside an `<sl-form-field>`, the label does this for
you; see [form field accessibility](/components/form/form-field/#accessibility). Without a visible
label, set `aria-label`:

```html
<sl-number-field aria-label="Quantity" min="1"></sl-number-field>
```

- Screen readers do not announce `min`, `max` or `step`. When the range matters, say it in the label
  or hint, such as "Between 1 and 30".
- The step buttons have the accessible names "Step up" and "Step down", but they are not in the tab
  order: keyboard users change the value with the arrow keys instead.
- With `format-options`, make sure the label or hint says what the number means when the formatting
  is not shown yet, for example the currency of an empty field.

### Keyboard interactions

| Key        | Action                                                       |
| ---------- | ------------------------------------------------------------ |
| Tab        | Moves focus to the input; the step buttons are skipped.      |
| Arrow up   | Increases the value by `step` (1 by default), up to `max`.   |
| Arrow down | Decreases the value by `step` (1 by default), down to `min`. |
| Enter      | Submits the form the field is in.                            |
