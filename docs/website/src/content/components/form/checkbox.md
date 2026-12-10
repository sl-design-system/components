---
title: Checkbox
description: Lets the user select one or more options, or toggle a single option.
layout: component
eleventyNavigation:
  key: Checkbox
  parent: Form
---

`<sl-checkbox>` is a single on/off choice, for example to accept terms or toggle an option.

```html {.example .show-source}
<sl-checkbox>I agree to the terms</sl-checkbox>
```

## Usage

Use a checkbox when:

- the user makes a yes-or-no decision, such as agreeing to terms or choosing a preference;
- the user can pick several options from a list; group them in a [checkbox group](/components/form/checkbox-group);
- the user filters a long list by selecting the attributes they want to see;
- the user selects items, such as rows in a table or a series of cards.

Do not use a checkbox when:

- only one option can be chosen; use a [radio group](/components/form/radio-group) instead;
- the option changes a setting or the behavior of the application right away; use a [switch](/components/actions/switch) instead.

The label goes in the default slot. Clicking the label toggles the checkbox too, and a label that
is too long for the available space wraps, with the box aligned to the first line.

Write labels that are short, but clear enough that there is no doubt about what checking the box
means. Phrase them positively: avoid negative statements such as "Don't send me updates", which
make users think twice about what checking the box does.

### Anatomy

<doc-component-anatomy>
  <sl-checkbox checked description="At most once a month.">Email me about product updates</sl-checkbox>
  <doc-component-anatomy-item selector="::part(svg)" heading="Check mark">
    Shows that the option is selected.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(inner)" heading="Box">
    The control users click or tap to switch the option on or off.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(label)" heading="Label">
    Describes the option the checkbox turns on or off.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(description)" heading="Description" optional>
    Gives extra information about the option.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Checked

Add the `checked` attribute to check the checkbox by default.

```html {.example .show-source}
<sl-checkbox checked>Checked</sl-checkbox>
```

### Indeterminate

The `indeterminate` state represents a "partially selected" checkbox, often used for a parent that
controls a group of children, such as a "select all" checkbox where only some of the items are
selected. Users cannot set this state by clicking; set it from code.

```html {.example .show-source}
<sl-checkbox indeterminate>Indeterminate</sl-checkbox>
```

### Size

Use the `size` attribute to change the size: `sm`, `md` (default) or `lg`. The large checkbox gives
a bigger target on touch devices.

```html {.example .show-source .vertical}
<sl-checkbox size="sm">Small</sl-checkbox>
<sl-checkbox size="md">Medium</sl-checkbox>
<sl-checkbox size="lg">Large</sl-checkbox>
```

### Disabled

```html {.example .show-source .vertical}
<sl-checkbox disabled>Unchecked</sl-checkbox>
<sl-checkbox disabled checked>Checked</sl-checkbox>
```

### Required

Inside an `<sl-form>`, a required checkbox must be checked for the form to be valid.

```html {.example .show-source}
<sl-form>
  <sl-form-field>
    <sl-checkbox required>I accept the terms and conditions</sl-checkbox>
  </sl-form-field>
</sl-form>
```

### Description

Use the `description` attribute, or the `description` slot for richer content, to show extra text
below the label.

```html {.example .show-source .vertical}
<sl-checkbox description="We send at most one email a month.">Email me about product updates</sl-checkbox>
<sl-checkbox>
  Share usage data
  <span slot="description">Helps us improve the product. No personal data is shared.</span>
</sl-checkbox>
```

### Infotip

Put an [`<sl-infotip>`](/components/utilities/infotip) in the `infotip` slot to offer more
information without cluttering the label.

```html {.example .show-source}
<sl-checkbox>
  Two-factor authentication
  <sl-infotip slot="infotip">Asks for a code from your phone each time you sign in.</sl-infotip>
</sl-checkbox>
```

### No visible label

When the context makes the purpose clear, such as selecting a row in a table, the checkbox can go
without a visible label. It still needs an accessible name; see [Accessibility](#accessibility).

```html {.example .show-source}
<sl-checkbox id="select-row-checkbox"></sl-checkbox>
<sl-tooltip for="select-row-checkbox">Select row</sl-tooltip>
```

## Accessibility

`<sl-checkbox>` renders a native checkbox, so screen readers announce it as a checkbox with its
checked state; an indeterminate checkbox is announced as "mixed". The text in the default slot is
the checkbox's label, and the description is linked to it, so it is read after the label.

A checkbox without a visible label still needs an accessible name: set `aria-label`, or point an
[`<sl-tooltip>`](/components/overlay/tooltip) at it. The checkbox passes `aria-label`,
`aria-labelledby` and `aria-describedby` on to the native checkbox.

```html
<sl-checkbox aria-label="Select row"></sl-checkbox>
```

Inside an [`<sl-form-field>`](/components/form/form-field/#accessibility), the hint and error
message are linked to the checkbox and errors are announced. Several checkboxes that belong
together go in a [checkbox group](/components/form/checkbox-group), which gives them a shared label.

Use `disabled` when the option is not available: it takes the checkbox out of the tab order,
prevents changes and is announced as disabled. Use `aria-disabled="true"` only when users must still
be able to reach the checkbox, for example to read why it is unavailable; it is announced as
disabled, but you have to prevent changes yourself.

Users check and uncheck a focused checkbox with Space or Enter.
