---
title: Checkbox group
description: Groups related checkboxes under a shared label.
layout: component
eleventyNavigation:
  key: Checkbox group
  parent: Form
---

`<sl-checkbox-group>` groups related checkboxes under one label, so the user can select several options from a set.

```html {.example .show-source}
<sl-form-field label="Toppings">
  <sl-checkbox-group>
    <sl-checkbox value="cheese">Cheese</sl-checkbox>
    <sl-checkbox value="mushroom">Mushroom</sl-checkbox>
    <sl-checkbox value="pepperoni">Pepperoni</sl-checkbox>
  </sl-checkbox-group>
</sl-form-field>
```

## Usage

`<sl-checkbox-group>` groups several [checkboxes](/components/form/checkbox) so they are labelled and
validated together, and so their values are collected into a single array. Use it when the user can
select more than one option from a set, such as a list of preferences or filters. When only one
option can be chosen, use a [radio group](/components/form/radio-group) instead.

Place `<sl-checkbox>` elements in the default slot, each with a `value`.

A group has at least two options. Keep it to a handful; with a long list of options, a
[combobox](/components/form/combobox) with the `multiple` attribute is easier to scan and use.

Some tips for writing the text of a group:

- Keep the group label short, but make it clear what the options have in common. Use words your
  users know, and the same style for group labels throughout the interface.
- Make the options the same kind of thing (don't mix countries and nationalities), and phrase them
  the same way; don't mix "enable" and "disable" options in one group.
- Sort the options logically, such as alphabetically or by importance.
- Use the hint for one or two short sentences that explain the choice, not to repeat the label.

### Anatomy

<doc-component-anatomy>
  <sl-form-field label="Subjects" hint="Choose the subjects you want to teach." style="inline-size: 320px">
    <sl-checkbox-group>
      <sl-checkbox value="math" checked>Mathematics</sl-checkbox>
      <sl-checkbox value="geography">Geography</sl-checkbox>
      <sl-checkbox value="physics">Physics</sl-checkbox>
    </sl-checkbox-group>
  </sl-form-field>
  <doc-component-anatomy-item selector="sl-label" heading="Group label">
    Describes what the options in the group have in common.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-hint" heading="Hint" optional>
    Gives guidance or context for the choice.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-checkbox" heading="Checkbox">
    One option the user can check or uncheck, independently of the others.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-checkbox-group" heading="Group">
    Holds the options and treats them as one form control.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Preselected values

Set the group's `value` to an array of the values that should be checked, or add `checked` to the
checkboxes themselves.

```html {.example .show-source}
<sl-form-field label="Subjects">
  <sl-checkbox-group id="cbg">
    <sl-checkbox value="0">Mathematics</sl-checkbox>
    <sl-checkbox value="1">Geography</sl-checkbox>
    <sl-checkbox value="2">Physics</sl-checkbox>
  </sl-checkbox-group>
</sl-form-field>

<script type="module">
  document.getElementById('cbg').value = ['0', '2'];
</script>
```

### Size

Use the `size` attribute on the group to set the size of all its checkboxes: `sm`, `md` (default)
or `lg`.

```html {.example .show-source}
<sl-form-field label="Subjects">
  <sl-checkbox-group size="lg">
    <sl-checkbox value="0">Mathematics</sl-checkbox>
    <sl-checkbox value="1">Geography</sl-checkbox>
    <sl-checkbox value="2">Physics</sl-checkbox>
  </sl-checkbox-group>
</sl-form-field>
```

### Disabled

Add `disabled` to a single checkbox to make that option unavailable, or to the group to disable all
options.

```html {.example .show-source}
<sl-form-field label="Subjects">
  <sl-checkbox-group>
    <sl-checkbox value="0">Mathematics</sl-checkbox>
    <sl-checkbox value="1">Geography</sl-checkbox>
    <sl-checkbox value="2" disabled>History</sl-checkbox>
  </sl-checkbox-group>
</sl-form-field>
<sl-form-field label="Languages">
  <sl-checkbox-group disabled>
    <sl-checkbox value="en">English</sl-checkbox>
    <sl-checkbox value="nl">Dutch</sl-checkbox>
  </sl-checkbox-group>
</sl-form-field>
```

### Required

Inside an `<sl-form>`, a required group needs at least one checked option.

```html {.example .show-source}
<sl-form>
  <sl-form-field label="Pick at least one">
    <sl-checkbox-group required>
      <sl-checkbox value="1">Option 1</sl-checkbox>
      <sl-checkbox value="2">Option 2</sl-checkbox>
      <sl-checkbox value="3">Option 3</sl-checkbox>
    </sl-checkbox-group>
  </sl-form-field>
</sl-form>
```

## Accessibility

`<sl-checkbox-group>` has the `group` role, so screen readers announce the group label when focus
moves into it, followed by the checkbox and its own label. A required group is announced as
required, and each checkbox works as described on the [checkbox](/components/form/checkbox/#accessibility)
page.

Give the group a label by wrapping it in an [`<sl-form-field>`](/components/form/form-field/#accessibility)
with a `label`; the form field also links the hint and error message to the group. Without a
visible label, set `aria-label` or `aria-labelledby` on the group.

```html
<sl-checkbox-group aria-label="Notifications">
  <sl-checkbox value="email">Email</sl-checkbox>
  <sl-checkbox value="sms">Text message</sl-checkbox>
</sl-checkbox-group>
```

The group is a single stop in the tab order, so users can skip past all its options at once.
Within the group, users move between the checkboxes, and the infotips of the checkboxes, with the
arrow keys. Disabled checkboxes are skipped.

### Keyboard interactions

| Key                | Action                                                                     |
| ------------------ | -------------------------------------------------------------------------- |
| Tab                | Moves focus into the group, or to the next element after it.               |
| Space / Enter      | Checks or unchecks the focused checkbox.                                   |
| Arrow Down / Up    | Moves focus to the next or previous checkbox; wraps at the end and start. |
| Home / End         | Moves focus to the first or last checkbox.                                 |
