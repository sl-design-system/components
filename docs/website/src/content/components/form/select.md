---
title: Select
description: Lets the user choose one option from a dropdown list.
layout: component
eleventyNavigation:
  key: Select
  parent: Form
---

`<sl-select>` lets the user choose one option from a dropdown list.

```html {.example .show-source}
<sl-form-field label="Country">
  <sl-select placeholder="Select an option">
    <sl-option value="nl">Netherlands</sl-option>
    <sl-option value="be">Belgium</sl-option>
    <sl-option value="de">Germany</sl-option>
  </sl-select>
</sl-form-field>
```

## Usage

Use a select when there are more options than is practical for a [radio group](/components/form/radio-group) (more than about five),
or when space is limited, such as choosing a country, a language or a course. It also works well
for filtering or sorting a list or table, such as filtering students by grade.

Do not use a select:

- for fewer than about five options; a [radio group](/components/form/radio-group) shows them all
  at once and is quicker to use;
- for a long list that users want to search, or to let them type their own value; use a
  [combobox](/components/form/combobox) instead;
- as a menu of actions; use a [menu button](/components/actions/menu-button) instead.

Provide the choices as `<sl-option>` elements in the default slot, and group them with
`<sl-option-group>`.

### Anatomy

<doc-component-anatomy>
  <sl-form-field label="Country" hint="The country you live in." style="inline-size: 320px">
    <sl-select value="nl" clearable>
      <sl-option value="nl"><span>Netherlands</span></sl-option>
      <sl-option value="be"><span>Belgium</span></sl-option>
      <sl-option value="de"><span>Germany</span></sl-option>
    </sl-select>
  </sl-form-field>
  <doc-component-anatomy-item selector="sl-label" heading="Label">
    Describes what the user chooses.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-hint" heading="Hint" optional>
    Gives guidance or context for the choice.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="[slot='selected-content'] > span" heading="Selected option">
    Shows the option the user chose, or the placeholder when nothing is selected.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="button" heading="Clear button" optional>
    Resets the selection; only shown when the select is clearable and has a value.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-select-button" heading="Container">
    Opens the list of options and shows the dropdown indicator.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Selected value

Set the `value` attribute to preselect the matching option.

```html {.example .show-source}
<sl-form-field label="Subject">
  <sl-select value="math" style="max-inline-size: 320px;">
    <sl-option value="bio">Biology</sl-option>
    <sl-option value="math">Mathematics</sl-option>
    <sl-option value="music">Music</sl-option>
  </sl-select>
</sl-form-field>
```

### Groups

Group related options with `<sl-option-group>`, and give each group a heading with its `label`
attribute.

```html {.example .show-source}
<sl-form-field label="Subject">
  <sl-select placeholder="Select a subject" style="max-inline-size: 320px;">
    <sl-option-group label="Languages">
      <sl-option value="en">English</sl-option>
      <sl-option value="de">German</sl-option>
      <sl-option value="fr">French</sl-option>
    </sl-option-group>
    <sl-option-group label="Science">
      <sl-option value="bio">Biology</sl-option>
      <sl-option value="chem">Chemistry</sl-option>
      <sl-option value="phys">Physics</sl-option>
    </sl-option-group>
  </sl-select>
</sl-form-field>
```

### Clearable

Add `clearable` to let the user reset the selection.

```html {.example .show-source}
<sl-form-field label="Subject">
  <sl-select value="bio" clearable style="max-inline-size: 320px;">
    <sl-option value="bio">Biology</sl-option>
    <sl-option value="math">Mathematics</sl-option>
  </sl-select>
</sl-form-field>
```

### Size

Use the `size` attribute to change the size: `md` (default) or `lg`.

```html {.example .show-source .vertical}
<sl-select size="md" aria-label="Medium select" placeholder="Medium" style="max-inline-size: 320px;">
  <sl-option value="1">Biology</sl-option>
</sl-select>
<sl-select size="lg" aria-label="Large select" placeholder="Large" style="max-inline-size: 320px;">
  <sl-option value="1">Biology</sl-option>
</sl-select>
```

### Fill and shape

Use `fill="ghost"` for a select without a border, such as in a toolbar, and `shape="pill"` for
rounded ends. The defaults are `outline` and `rect`.

```html {.example .show-source .vertical}
<sl-select fill="ghost" aria-label="Sort by" value="name" style="max-inline-size: 320px;">
  <sl-option value="name">Sort by name</sl-option>
  <sl-option value="date">Sort by date</sl-option>
</sl-select>
<sl-select shape="pill" aria-label="Grade" value="1" style="max-inline-size: 320px;">
  <sl-option value="1">Grade 1</sl-option>
  <sl-option value="2">Grade 2</sl-option>
</sl-select>
```

### Required

Inside an `<sl-form>`, a required select needs a selected option for the form to be valid.

```html {.example .show-source}
<sl-form>
  <sl-form-field label="Country">
    <sl-select required placeholder="Select a country" style="max-inline-size: 320px;">
      <sl-option value="nl">Netherlands</sl-option>
      <sl-option value="be">Belgium</sl-option>
    </sl-select>
  </sl-form-field>
</sl-form>
```

### Disabled

Add `disabled` to the select to make it unavailable, or to an `<sl-option>` to make only that
option unavailable.

```html {.example .show-source .vertical}
<sl-select placeholder="Select an option" disabled aria-label="Disabled select" style="max-inline-size: 320px;">
  <sl-option value="1">Biology</sl-option>
</sl-select>
<sl-select placeholder="Select an option" aria-label="Select with a disabled option" style="max-inline-size: 320px;">
  <sl-option value="1">Biology</sl-option>
  <sl-option value="2" disabled>Mathematics</sl-option>
  <sl-option value="3">Music</sl-option>
</sl-select>
```

## Accessibility

`<sl-select>` follows the select-only combobox pattern: the button that shows the selected option
has the `combobox` role and tells screen readers whether the list is open, and the list has the
`listbox` role with the selected option marked as selected. When the list opens, focus moves into
it, to the selected option or the first available one; when the user picks an option, focus
returns to the button.

Give the select a label by wrapping it in an [`<sl-form-field>`](/components/form/form-field/#accessibility)
with a `label`. Without a visible label, set `aria-label` or `aria-labelledby` on the select; the
select passes it on to the button and the list.

```html
<sl-select aria-label="Sort by">
  <sl-option value="name">Name</sl-option>
  <sl-option value="date">Date</sl-option>
</sl-select>
```

The label of an `<sl-option-group>` is added to the name of each of its options, so screen readers
announce the group along with the option; you don't need to label the group yourself. The clear
button of a clearable select has a translated label.

Keep the text of an option short and plain: screen readers read the whole content of the option.

### Keyboard interactions

| Key                | Action                                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------------------------- |
| Tab                | Moves focus to the select.                                                                                    |
| Space / Enter      | Opens the list; in the open list, selects the focused option and closes the list.                             |
| Arrow Down         | Opens the list; in the open list, moves focus to the next option.                                             |
| Arrow Up           | In the open list, moves focus to the previous option. Focus wraps from the last option to the first and back. |
| Home / End         | Opens the list and moves focus to the first or last option.                                                   |
| Escape             | Closes the list without changing the selection.                                                               |
| Backspace / Delete | With `clearable`, clears the selection when the select has focus.                                             |
