---
title: Form field
description: Provides a label, hint and error message for a form control.
layout: component
eleventyNavigation:
  key: Form field
  parent: Form
---

```html {.example .show-source}
<sl-form-field label="Username" hint="Choose a unique name">
  <sl-text-field></sl-text-field>
</sl-form-field>
```

## Usage

`<sl-form-field>` wraps a form control and provides the surrounding structure: a label, an optional
hint, and the validation messages. It works with any of the form controls and keeps their labelling
and error handling consistent.

Wrap every control that is part of a larger form in a form field. A control used on its own, such
as a [search field](/components/form/search-field) above a list, does not need one.

In most cases you only need the `label` and `hint` attributes; the form field generates the
`<sl-label>`, `<sl-hint>` and error elements for you.

A form field always stacks its parts vertically: the label at the top, then the hint, the control,
and the error message when the value is invalid. Its spacing comes from the design tokens; do not
change it by hand.

Inside an [`<sl-form>`](/components/form/form/), the form marks either the required or the optional
fields, whichever there are fewer of, so you do not have to. Outside a form, set `mark` to
`required` or `optional` yourself.

### Anatomy

<doc-component-anatomy>
  <sl-form-field style="inline-size: 320px">
    <sl-label>Username</sl-label>
    <sl-hint>Use letters and numbers only.</sl-hint>
    <sl-text-field value="jane_doe!"></sl-text-field>
    <sl-error>Remove the special characters.</sl-error>
  </sl-form-field>
  <doc-component-anatomy-item selector="sl-label label" heading="Label">
    Tells users what information the field asks for.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-hint" heading="Hint" optional>
    Gives extra guidance on what to enter.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-text-field" heading="Form control">
    The control where users enter or choose the value.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-error" heading="Error message" optional>
    Explains what is wrong with the value and how to fix it.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Label and hint

The `label` attribute renders the field's label, and `hint` renders helper text between the label
and the control.

```html {.example .show-source}
<sl-form-field label="Username" hint="This is a hint">
  <sl-text-field></sl-text-field>
</sl-form-field>
```

### Validation messages

When a control inside the form field is invalid, the field shows the error message. Wrap the field
in an `<sl-form>` and call `reportValidity()` to trigger validation.

```html {.example .show-source}
<sl-form>
  <sl-form-field label="Email">
    <sl-text-field type="email" required></sl-text-field>
  </sl-form-field>
</sl-form>
```

### Custom label, hint and error

For full control, slot your own `<sl-label>`, `<sl-hint>` and `<sl-error>` instead of using the
attributes. This lets you add rich content such as an [infotip](/components/utilities/infotip) in the
label.

```html {.example .show-source}
<sl-form-field>
  <sl-label>
    Username
    <sl-infotip slot="infotip">A unique identifier used for account login.</sl-infotip>
  </sl-label>
  <sl-text-field></sl-text-field>
  <sl-hint>Use letters and numbers only.</sl-hint>
</sl-form-field>
```

### Several controls

A form field can hold more than one control, for example an amount and a unit. Give each control
its own `aria-label`, so it can be told apart from the others (see
[Accessibility](#accessibility)).

```html {.example .show-source}
<sl-form-field label="Rental period">
  <sl-number-field aria-label="Rental period amount" min="1" placeholder="0"></sl-number-field>
  <sl-select aria-label="Rental period unit" placeholder="Select unit">
    <sl-option value="day">Day</sl-option>
    <sl-option value="week">Week</sl-option>
    <sl-option value="month">Month</sl-option>
  </sl-select>
</sl-form-field>
```

## Accessibility

`<sl-form-field>` is where form controls get their label, so the control pages refer to this
section. It does the following for you:

- It links the label to the control, so screen readers announce the label when the control gets
  focus. Clicking the label focuses the control.
- It links the hint, and the content of an infotip in the label, to the control with
  `aria-describedby`, so they are read after the label.
- When the value becomes invalid, it announces the error message politely, prefixed with the label,
  and links it to the control. When the user comes back to the field, the hint and the error
  message are both read.
- It shows "(required)" or "(optional)" after the label, as text that screen readers read too.

Always give the field a label. Write it for the control, not for its position on the page, and keep
it short. You can hide the label visually, but keep it in the page, so screen readers can still
announce it.

The label belongs to the first control in the field. When a field holds more than one control, give
the others their own `aria-label`, so each can be told apart:

```html
<sl-form-field label="Rental period">
  <sl-number-field aria-label="Rental period amount"></sl-number-field>
  <sl-select aria-label="Rental period unit">
    <sl-option value="day">Day</sl-option>
    <sl-option value="week">Week</sl-option>
  </sl-select>
</sl-form-field>
```

A control used without a form field needs an accessible name of its own: set `aria-label`, or
`aria-labelledby` pointing at a visible heading or text.

```html
<sl-search-field aria-label="Search students"></sl-search-field>
```

Inside an [`<sl-form>`](/components/form/form/#accessibility), the form controls whether errors are
announced; set `announce-errors="false"` on the form when you show your own error summary.
