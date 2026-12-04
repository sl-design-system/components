---
title: Text field
description: A field for entering a single line of text.
layout: component
eleventyNavigation:
  key: Text field
  parent: Form
---

`<sl-text-field>` lets the user enter a single line of text, such as a name or an email address.

```html {.example .show-source}
<sl-form-field label="Name">
  <sl-text-field placeholder="Your name"></sl-text-field>
</sl-form-field>
```

## Usage

`<sl-text-field>` is a single-line text input. Use it for short, free-form text such as a name, email
address or URL: information that is unique to the user and cannot be offered as a set of options.

Do not use a text field when:

- users are likely to write more than fits on one line, or you want to encourage longer answers;
  use a [text area](/components/form/text-area) instead;
- the value is a number; use a [number field](/components/form/number-field) instead;
- users choose from a known set of options; use a [select](/components/form/select) or a
  [combobox](/components/form/combobox) instead.

For a password, set `type="password"` so the text is hidden while the user types.

Wrap it in an [`<sl-form-field>`](/components/form/form-field) to add a label, hint and validation
messages.

### Anatomy

<doc-component-anatomy>
  <sl-text-field value="example" style="inline-size: 320px">
    <span slot="prefix">https://</span>
    <span slot="suffix">.com</span>
  </sl-text-field>
  <doc-component-anatomy-item selector="[slot='prefix']" heading="Prefix" optional>
    Adds an icon or text before the input to give it context.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="input" heading="Input">
    The text users type, or the placeholder while it is empty.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="[slot='suffix']" heading="Suffix" optional>
    Adds an icon or text after the input, such as a unit.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=":host" heading="Container">
    Gives the field its border, background and clickable area.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Types

Set the `type` attribute to `text` (default), `email`, `tel`, `url` or `password` to get the
appropriate keyboard and built-in validation. For numbers, use a
[number field](/components/form/number-field) rather than `type="number"`.

```html {.example .show-source}
<sl-form-field label="Email">
  <sl-text-field type="email" placeholder="name@example.com"></sl-text-field>
</sl-form-field>
```

### Placeholder

```html {.example .show-source}
<sl-text-field placeholder="Type something here"></sl-text-field>
```

### Required

Add `required` so the field must be filled in. Inside an `<sl-form>`, the error message appears when
validation runs.

```html {.example .show-source}
<sl-form>
  <sl-form-field label="Name">
    <sl-text-field required></sl-text-field>
  </sl-form-field>
</sl-form>
```

### Length and pattern

Use `minlength` and `maxlength` to limit the number of characters, and `pattern` to check the value
against a regular expression. Explain the rule in the hint, so users know it before they type.

```html {.example .show-source}
<sl-form>
  <sl-form-field label="Postal code" hint="4 digits and 2 letters, such as 1234AB.">
    <sl-text-field pattern="[0-9]{4} ?[A-Za-z]{2}" maxlength="7"></sl-text-field>
  </sl-form-field>
</sl-form>
```

### Valid

Add `show-valid` to show a check mark in the field once its value has been validated and is valid,
for example in a test where the answer is checked.

```html {.example .show-source}
<sl-form id="text-field-valid-form">
  <sl-form-field label="Capital of the Netherlands">
    <sl-text-field show-valid required value="Amsterdam"></sl-text-field>
  </sl-form-field>
  <sl-button-bar>
    <sl-button id="text-field-valid-button">Check answer</sl-button>
  </sl-button-bar>
</sl-form>

<script type="module">
  document.getElementById('text-field-valid-button').addEventListener('click', () => {
    document.getElementById('text-field-valid-form').reportValidity();
  });
</script>
```

### Disabled and readonly

Use `disabled` when the field is unavailable, and `readonly` when users can see and focus the value
but not change it.

```html {.example .show-source .vertical}
<sl-text-field value="Disabled" disabled aria-label="Disabled"></sl-text-field>
<sl-text-field value="Read only" readonly aria-label="Read only"></sl-text-field>
```

### Size and shape

Use the `size` attribute to change the size, `md` (default) or `lg`, and `shape="pill"` for rounded
ends.

```html {.example .show-source .vertical}
<sl-text-field size="lg" placeholder="Large" aria-label="Large"></sl-text-field>
<sl-text-field shape="pill" placeholder="Pill" aria-label="Pill"></sl-text-field>
```

### Prefix and suffix

Use the `prefix` and `suffix` slots to add icons or text alongside the input.

```html {.example .show-source}
<sl-text-field placeholder="Search">
  <sl-icon slot="prefix" name="far-magnifying-glass"></sl-icon>
</sl-text-field>
```

## Accessibility

The text field renders a native `<input>`, so screen readers announce it as a text field with its
value. It copies `aria-label`,
`aria-labelledby`, `aria-required` and `aria-disabled` from `<sl-text-field>` to the input, and marks
the input as invalid when validation fails.

Give every text field an accessible name. Inside an `<sl-form-field>`, the label does this for you,
and the hint and error message are linked to the input as its description; see
[form field accessibility](/components/form/form-field/#accessibility). Without a visible label, set
`aria-label`, or `aria-labelledby` with the id of a visible heading or text:

```html
<sl-text-field aria-label="Search courses"></sl-text-field>
```

- A placeholder is not a label: it disappears as soon as users type, and not every screen reader
  reads it. Put instructions in the hint instead.
- Text in the `prefix` and `suffix` slots, such as `https://` or a unit, is not part of the accessible
  name or description. Mention it in the label or hint when users need it.
- Icons in the slots are hidden from screen readers unless you give them a `label`.
- Autocomplete is off by default. Set `autocomplete` to the type of data the field asks for, such as
  `email` or `name`, so browsers and assistive tools can fill it in for users.
- Use `disabled` when the field cannot be used: it is dimmed, skipped by Tab and announced as
  unavailable. `aria-disabled="true"` only announces the state and keeps the field focusable, so you
  have to block changes yourself. Prefer `readonly` when users should still be able to focus and
  read the value.

Pressing Enter in a text field submits the form it is in, like a native input.
