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
tracks overall validity, and emits `sl-update-state` and `sl-update-validity` events as the user
interacts with the form.

Give each control a `name` so its value appears in the form's `value` object. Call
`form.reportValidity()` to validate all controls and show their error messages, and `form.reset()`
to restore their initial values.

Wrap each control in an [`<sl-form-field>`](/components/form/form-field) to give it a label, hint and
validation messages.

## Disabled

Setting the `disabled` attribute on `<sl-form>` disables all the controls inside it at once.

```html {.example .show-source}
<sl-form disabled>
  <sl-form-field label="Name">
    <sl-text-field value="Jane Doe"></sl-text-field>
  </sl-form-field>
</sl-form>
```
