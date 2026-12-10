---
title: Form
description: Collects the values of its controls and validates them together.
layout: component
tagName: sl-form
permalink: /components/form/form/
eleventyNavigation:
  key: Form element
  title: Form
  parent: Form
---

Collects the values of the form controls inside it into a single object and validates them
together.

```html {.example .show-source}
<sl-form>
  <sl-form-field label="Name">
    <sl-text-field name="name" required></sl-text-field>
  </sl-form-field>
  <sl-form-field label="Email">
    <sl-text-field name="email" type="email" required></sl-text-field>
  </sl-form-field>
</sl-form>
```

## Usage

`<sl-form>` ties the individual controls together. It collects their values into a single object,
tracks overall validity, and lays out its fields. Use it whenever users fill in a form with several
fields. A single control on its own, such as a search field or a switch that applies a setting
straight away, does not need a form.

Give each control a `name` so its value appears in the form's `value` object. Names can be paths,
such as `address.city` or `items[0]`, to build nested objects and arrays. Set `value` to an object to
fill in the controls.

Wrap each control in an [`<sl-form-field>`](/components/form/form-field) to give it a label, hint and
validation messages.

By default the form stacks its fields vertically. For another layout, such as two columns, give
`<sl-form>` your own grid styles.

### Required and optional fields

The form marks the required or the optional fields automatically, whichever there are fewer of: if
most fields are required, only the optional fields are marked, and the other way around. You do not
need to do anything for this.

### Validation

By default, validation messages appear only after `reportValidity()` is called, typically when the
user submits the form. It validates all controls, shows their error messages, and returns whether
the form is valid. The `valid` property tells you the same without showing messages. Call
`requestSubmit()` to validate and, when the form is valid, emit an `sl-submit` event; call `reset()`
to restore the initial values.

```js
submitButton.addEventListener('click', event => {
  const form = event.target.closest('sl-form');

  if (form?.reportValidity()) {
    // Submit the form
  }
});
```

Add `validate-on-blur` to validate each field when the user leaves it. Fields the user never touched
are still validated when `reportValidity()` is called. See [Accessibility](#accessibility) for how
this works for required fields.

### Anatomy

<doc-component-anatomy>
  <sl-form style="inline-size: 360px">
    <sl-form-field label="Course name">
      <sl-text-field name="courseName" required></sl-text-field>
    </sl-form-field>
    <sl-form-field label="Description">
      <sl-text-area name="description"></sl-text-area>
    </sl-form-field>
    <sl-button-bar align="end">
      <sl-button fill="outline">Cancel</sl-button>
      <sl-button variant="primary">Create course</sl-button>
    </sl-button-bar>
  </sl-form>
  <doc-component-anatomy-item selector="sl-form-field" heading="Form field">
    Holds one control with its label, hint and error message.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-button-bar" heading="Actions">
    Lets users submit or cancel the form.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Validation on submit

Call `reportValidity()` when the user submits the form, to show the error messages of all invalid
fields at once.

```html {.example .show-source}
<sl-form id="form-submit-example">
  <sl-form-field label="Course name">
    <sl-text-field name="courseName" required></sl-text-field>
  </sl-form-field>
  <sl-form-field label="Subjects">
    <sl-checkbox-group name="subjects" required>
      <sl-checkbox value="mathematics">Mathematics</sl-checkbox>
      <sl-checkbox value="geography">Geography</sl-checkbox>
      <sl-checkbox value="physics">Physics</sl-checkbox>
    </sl-checkbox-group>
  </sl-form-field>
  <sl-button-bar align="end">
    <sl-button variant="primary">Create course</sl-button>
  </sl-button-bar>
</sl-form>
<script type="module">
  const form = document.getElementById('form-submit-example');

  form.querySelector('sl-button').addEventListener('click', () => form.reportValidity());
</script>
```

### Validate on blur

With `validate-on-blur`, a field is validated when the user leaves it. Type an invalid email
address and move on to see the error.

```html {.example .show-source}
<sl-form validate-on-blur>
  <sl-form-field label="Email">
    <sl-text-field name="email" type="email"></sl-text-field>
  </sl-form-field>
  <sl-form-field hint="Shown on blur when touched and cleared" label="Name">
    <sl-text-field name="name" required></sl-text-field>
  </sl-form-field>
</sl-form>
```

### Layout

The form uses a vertical flex layout. Override `display` to arrange the fields in a grid.

```html {.example .show-source}
<sl-form style="display: grid; gap: 1rem; grid-template-columns: 1fr 1fr">
  <sl-form-field label="First name">
    <sl-text-field name="firstName"></sl-text-field>
  </sl-form-field>
  <sl-form-field label="Last name">
    <sl-text-field name="lastName"></sl-text-field>
  </sl-form-field>
  <sl-button-bar align="end" style="grid-column: 1 / -1">
    <sl-button variant="primary">Save</sl-button>
  </sl-button-bar>
</sl-form>
```

### Disabled

Setting the `disabled` attribute on `<sl-form>` disables all the controls inside it at once.

```html {.example .show-source}
<sl-form disabled>
  <sl-form-field label="Name">
    <sl-text-field value="Jane Doe"></sl-text-field>
  </sl-form-field>
</sl-form>
```

## Accessibility

`<sl-form>` has no role of its own and does not change the tab order: users move through the
controls in the order they appear in the page. Keep that order the same as the visual order,
including in a grid layout. Each control is labelled by its
[`<sl-form-field>`](/components/form/form-field/#accessibility).

The form fields announce validation errors to screen readers, prefixed with the label of the field.
If you also show a summary of all errors, for example in an
[inline message](/components/status/inline-message), set `announce-errors="false"` to avoid
announcing the errors twice.

```html
<sl-form announce-errors="false">…</sl-form>
```

With `validate-on-blur`, required fields are validated with keyboard and screen reader users in
mind:

- Only tabbing through an empty field shows no error, so users can explore the form and hear all
  labels and hints without being interrupted.
- Typing in a field, clearing it and leaving it shows the required error.
- Changing a value with the mouse, such as unchecking a checkbox, shows the error once the control
  loses focus.

`reportValidity()` shows the errors but does not move focus. After a failed submit, move focus to
the first invalid control, or to your error summary, so keyboard and screen reader users know where
to continue.

Disabling the form with `disabled` disables all its controls, which takes them out of the tab order.
