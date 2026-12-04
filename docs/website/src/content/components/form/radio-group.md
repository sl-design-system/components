---
title: Radio group
description: Lets the user pick exactly one option from a small set.
layout: component
eleventyNavigation:
  key: Radio group
  parent: Form
---

`<sl-radio-group>` lets the user pick exactly one option from a small set of radios that are all visible at once.

```html {.example .show-source}
<sl-form-field label="Size">
  <sl-radio-group>
    <sl-radio value="s">Small</sl-radio>
    <sl-radio value="m">Medium</sl-radio>
    <sl-radio value="l">Large</sl-radio>
  </sl-radio-group>
</sl-form-field>
```

## Usage

`<sl-radio-group>` presents a set of mutually exclusive choices — the user can pick exactly one. Use
it when all the options benefit from being visible at once, for example in a form to indicate a
preference or a category, or to switch between settings or filters.

Place `<sl-radio>` elements in the default slot, each with a `value`. Selecting a radio deselects
the one that was selected before.

Do not use a radio group when:

- the user can select more than one option; use a [checkbox group](/components/form/checkbox-group)
  instead;
- there are many options, or space is limited; use a [select](/components/form/select) or a
  [combobox](/components/form/combobox) instead. Keep a radio group to about five options.

Some tips for writing the text of a group:

- Keep the group label short, but make it clear what the options have in common. Use words your
  users know, and the same style for group labels throughout the interface.
- Keep the option labels concise and unambiguous, and sort them logically, such as alphabetically
  or by importance.
- Use the hint for one or two short sentences that explain what the choice means, not to repeat
  the label.

### Anatomy

<doc-component-anatomy>
  <sl-form-field label="Delivery" hint="Express delivery costs € 5 extra." style="inline-size: 320px">
    <sl-radio-group value="standard">
      <sl-radio value="standard">Standard</sl-radio>
      <sl-radio value="express">Express</sl-radio>
      <sl-radio value="pickup">Pick up in store</sl-radio>
    </sl-radio-group>
  </sl-form-field>
  <doc-component-anatomy-item selector="sl-label" heading="Group label">
    Describes what the options in the group have in common.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-hint" heading="Hint" optional>
    Gives guidance or context for the choice.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="[part='box']" heading="Radio button">
    The circle users click or tap to select the option; it is filled when the option is selected.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="[part='label']" heading="Label">
    Describes the option.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-radio-group" heading="Group">
    Holds the options and makes sure only one of them is selected.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Selected value

Set the group's `value` to preselect the matching radio.

```html {.example .show-source}
<sl-form-field label="Size">
  <sl-radio-group value="m">
    <sl-radio value="s">Small</sl-radio>
    <sl-radio value="m">Medium</sl-radio>
    <sl-radio value="l">Large</sl-radio>
  </sl-radio-group>
</sl-form-field>
```

### Horizontal

Add the `horizontal` attribute to lay the radios out in a row.

```html {.example .show-source}
<sl-form-field label="Size">
  <sl-radio-group horizontal>
    <sl-radio value="s">Small</sl-radio>
    <sl-radio value="m">Medium</sl-radio>
    <sl-radio value="l">Large</sl-radio>
  </sl-radio-group>
</sl-form-field>
```

### Size

Use the `size` attribute on the group to set the size of all its radios: `md` (default) or `lg`.
The large size gives a bigger target on touch devices.

```html {.example .show-source}
<sl-form-field label="Size">
  <sl-radio-group size="lg">
    <sl-radio value="s">Small</sl-radio>
    <sl-radio value="m">Medium</sl-radio>
    <sl-radio value="l">Large</sl-radio>
  </sl-radio-group>
</sl-form-field>
```

### Disabled

Add `disabled` to the group to disable all options, or to a single radio to make that option
unavailable.

```html {.example .show-source}
<sl-form-field label="Size">
  <sl-radio-group value="s" disabled>
    <sl-radio value="s">Small</sl-radio>
    <sl-radio value="m">Medium</sl-radio>
  </sl-radio-group>
</sl-form-field>
```

### Required

Inside an `<sl-form>`, a required group needs a selected option.

```html {.example .show-source}
<sl-form>
  <sl-form-field label="Payment method">
    <sl-radio-group required>
      <sl-radio value="ideal">iDEAL</sl-radio>
      <sl-radio value="card">Credit card</sl-radio>
      <sl-radio value="invoice">Invoice</sl-radio>
    </sl-radio-group>
  </sl-form-field>
</sl-form>
```

### Description and infotip

Use the `description` attribute (or slot) on a radio to show extra text below its label, and put an
[`<sl-infotip>`](/components/utilities/infotip) in its `infotip` slot to offer more information on
request.

```html {.example .show-source}
<sl-form-field label="Plan">
  <sl-radio-group>
    <sl-radio value="basic" description="For individual teachers.">Basic</sl-radio>
    <sl-radio value="school" description="For all teachers in one school.">
      School
      <sl-infotip slot="infotip">Includes a shared library of lessons.</sl-infotip>
    </sl-radio>
  </sl-radio-group>
</sl-form-field>
```

## Accessibility

`<sl-radio-group>` has the `radiogroup` role, and each `<sl-radio>` the `radio` role with its
checked state, so screen readers announce the group label, the focused option and whether it is
selected. A required group is announced as required. The description of a radio is read after its
label.

Give the group a label by wrapping it in an [`<sl-form-field>`](/components/form/form-field/#accessibility)
with a `label`; the form field also links the hint and error message to the group. Without a
visible label, set `aria-label` or `aria-labelledby` on the group.

```html
<sl-radio-group aria-label="Delivery">
  <sl-radio value="standard">Standard</sl-radio>
  <sl-radio value="express">Express</sl-radio>
</sl-radio-group>
```

The group is a single stop in the tab order, so users can skip past all its options at once. Moving
focus with the arrow keys also selects the option, as with native radio buttons, so don't make
selecting an option do something right away, such as loading another page. Disabled radios are
skipped.

### Keyboard interactions

| Key           | Action                                                                                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tab           | Moves focus to the selected radio, or the first one when none is selected; from inside the group, moves focus to the next element.                           |
| Arrow keys    | Moves focus to the next or previous radio and selects it; wraps at the end and start. Up and Down in a vertical group, Left and Right in a horizontal group. |
| Home / End    | Moves focus to the first or last radio and selects it.                                                                                                       |
| Space / Enter | Selects the focused radio.                                                                                                                                   |
