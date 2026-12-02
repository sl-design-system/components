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

In most cases you only need the `label` and `hint` attributes; the form field generates the
`<sl-label>`, `<sl-hint>` and error elements for you.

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

The `label` attribute renders the field's label, and `hint` renders helper text below the control.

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

## API

See the [API reference](/api-reference/sl-form-field) for all attributes and properties.
