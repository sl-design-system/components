---
title: Combobox
description: A text field with a list of options to filter and select from.
layout: component
eleventyNavigation:
  key: Combobox
  parent: Form
---

`<sl-combobox>` is a text field with a list of options, so the user can type to find and select one or more options in a long list.

```html {.example .show-source}
<sl-form-field label="Country">
  <sl-combobox placeholder="Choose a country">
    <sl-listbox>
      <sl-option>Netherlands</sl-option>
      <sl-option>Belgium</sl-option>
      <sl-option>Germany</sl-option>
    </sl-listbox>
  </sl-combobox>
</sl-form-field>
```

## Usage

`<sl-combobox>` combines a text input with a list of options. As the user types, it completes the
input with the first matching option, and it can narrow the list to the matching options. It
supports selecting a single value or multiple values, and can optionally accept custom values that
aren't in the list.

Use a combobox when there are many options to choose from (more than about 15), such as cities,
products or categories: users find an option faster by typing than by scrolling a long list. With
`multiple`, the selected options are shown as tags in the field, so users can see and remove them
at any time.

Do not use a combobox when users benefit from seeing all options at once:

- for fewer than about five options, with enough space, use a
  [checkbox group](/components/form/checkbox-group) or a [radio group](/components/form/radio-group);
- for about five to fifteen options, or when space is limited, use a
  [select](/components/form/select).

Provide the options as `<sl-option>` elements inside an `<sl-listbox>`, or set the `options`
property (see [Options from data](#options-from-data)). The options have to be wrapped in an
`<sl-listbox>`, unlike the options of a native `<select>`; see [Accessibility](#accessibility).

Make the combobox about as wide as its expected content, and no wider than about 500px; very wide
fields are hard to scan. Avoid stretching it to the full width of a wide container.

### Anatomy

<doc-component-anatomy>
  <sl-form-field label="Subjects" style="inline-size: 320px">
    <sl-combobox multiple>
      <sl-listbox>
        <sl-option selected>Mathematics</sl-option>
        <sl-option selected>Geography</sl-option>
        <sl-option>Physics</sl-option>
      </sl-listbox>
    </sl-combobox>
  </sl-form-field>
  <doc-component-anatomy-item selector="sl-label" heading="Label">
    Describes what the user chooses.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-tag-list" heading="Tag list" optional>
    Shows the selected options when multiple options can be selected; each tag can be removed.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="input" heading="Input">
    Shows the selected option and lets users type to filter the list.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="button[slot='suffix']" heading="Toggle button">
    Opens or closes the list of options.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-text-field" heading="Container">
    Gives the combobox its border, background and clickable area.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Selected value

Set the `value` attribute, or add `selected` to an `<sl-option>`, to preselect an option.

```html {.example .show-source}
<sl-form-field label="Country">
  <sl-combobox value="Belgium" style="max-inline-size: 320px;">
    <sl-listbox>
      <sl-option>Netherlands</sl-option>
      <sl-option>Belgium</sl-option>
      <sl-option>Germany</sl-option>
    </sl-listbox>
  </sl-combobox>
</sl-form-field>
```

### Multiple selection

Add the `multiple` attribute to let the user select more than one option. Selected options appear as
removable [tags](/components/status/tag), and the value is an array.

```html {.example .show-source}
<sl-form-field label="Subjects">
  <sl-combobox multiple placeholder="Choose subjects" style="max-inline-size: 320px;">
    <sl-listbox>
      <sl-option selected>Mathematics</sl-option>
      <sl-option>Geography</sl-option>
      <sl-option>Physics</sl-option>
      <sl-option>History</sl-option>
    </sl-listbox>
  </sl-combobox>
</sl-form-field>
```

Add `group-selected` to show the selected options together at the top of the list, so users can
review them without scrolling.

```html {.example .show-source}
<sl-form-field label="Subjects">
  <sl-combobox multiple group-selected style="max-inline-size: 320px;">
    <sl-listbox>
      <sl-option>Biology</sl-option>
      <sl-option>Chemistry</sl-option>
      <sl-option selected>Geography</sl-option>
      <sl-option>History</sl-option>
      <sl-option selected>Physics</sl-option>
    </sl-listbox>
  </sl-combobox>
</sl-form-field>
```

### Groups

Group related options with `<sl-option-group>` and its `label` attribute. Do not nest option
groups.

```html {.example .show-source}
<sl-form-field label="Subject">
  <sl-combobox placeholder="Choose a subject" style="max-inline-size: 320px;">
    <sl-listbox>
      <sl-option-group label="Math">
        <sl-option>Algebra</sl-option>
        <sl-option>Geometry</sl-option>
        <sl-option>Calculus</sl-option>
      </sl-option-group>
      <sl-option-group label="Languages">
        <sl-option>English</sl-option>
        <sl-option>German</sl-option>
        <sl-option>French</sl-option>
      </sl-option-group>
    </sl-listbox>
  </sl-combobox>
</sl-form-field>
```

### Filter results

By default, typing completes the input with the first matching option, but the list keeps showing
all options. Add `filter-results` to show only the options that start with the typed text.

```html {.example .show-source}
<sl-form-field label="Country">
  <sl-combobox filter-results placeholder="Type to filter" style="max-inline-size: 320px;">
    <sl-listbox>
      <sl-option>Belgium</sl-option>
      <sl-option>Bulgaria</sl-option>
      <sl-option>Denmark</sl-option>
      <sl-option>Germany</sl-option>
      <sl-option>Netherlands</sl-option>
    </sl-listbox>
  </sl-combobox>
</sl-form-field>
```

### Custom values

Add `allow-custom-values` to let the user enter values that aren't in the list.

```html {.example .show-source}
<sl-form-field label="Tags">
  <sl-combobox allow-custom-values multiple placeholder="Type or choose" style="max-inline-size: 320px;">
    <sl-listbox>
      <sl-option>Homework</sl-option>
      <sl-option>Exam</sl-option>
    </sl-listbox>
  </sl-combobox>
</sl-form-field>
```

### Select only

Add `select-only` to make the input read-only: users choose from the list but cannot type.

```html {.example .show-source}
<sl-form-field label="Country">
  <sl-combobox select-only placeholder="Choose a country" style="max-inline-size: 320px;">
    <sl-listbox>
      <sl-option>Netherlands</sl-option>
      <sl-option>Belgium</sl-option>
      <sl-option>Germany</sl-option>
    </sl-listbox>
  </sl-combobox>
</sl-form-field>
```

### Options from data

Instead of writing `<sl-option>` elements, set the `options` property to an array. Use
`option-label-path` and `option-value-path` to say which properties hold the label and value, and
`option-group-path`, `option-disabled-path` and `option-selected-path` for groups, disabled and
selected options. An array of strings is used as both label and value.

This also performs better with a large number of options (more than about 100), because only the
visible options are rendered.

```html {.example .show-source}
<sl-form-field label="Subject">
  <sl-combobox
    id="combobox-options"
    option-group-path="group"
    option-label-path="label"
    option-value-path="value"
    style="max-inline-size: 320px;"></sl-combobox>
</sl-form-field>

<script type="module">
  document.getElementById('combobox-options').options = [
    { value: 'algebra', label: 'Algebra', group: 'Math' },
    { value: 'geometry', label: 'Geometry', group: 'Math' },
    { value: 'english', label: 'English', group: 'Languages' },
    { value: 'german', label: 'German', group: 'Languages' }
  ];
</script>
```

### Size and shape

Use the `size` attribute to change the size, `md` (default) or `lg`, and `shape="pill"` for rounded
ends.

```html {.example .show-source .vertical}
<sl-combobox size="lg" aria-label="Large combobox" placeholder="Large" style="max-inline-size: 320px;">
  <sl-listbox>
    <sl-option>Netherlands</sl-option>
  </sl-listbox>
</sl-combobox>
<sl-combobox shape="pill" aria-label="Pill combobox" placeholder="Pill" style="max-inline-size: 320px;">
  <sl-listbox>
    <sl-option>Netherlands</sl-option>
  </sl-listbox>
</sl-combobox>
```

### Required and disabled

Inside an `<sl-form>`, a required combobox needs a selected option for the form to be valid. Add
`disabled` to make the combobox unavailable.

```html {.example .show-source .vertical}
<sl-form>
  <sl-form-field label="Country">
    <sl-combobox required style="max-inline-size: 320px;">
      <sl-listbox>
        <sl-option>Netherlands</sl-option>
        <sl-option>Belgium</sl-option>
      </sl-listbox>
    </sl-combobox>
  </sl-form-field>
  <sl-form-field label="Language">
    <sl-combobox disabled value="Dutch" style="max-inline-size: 320px;">
      <sl-listbox>
        <sl-option>Dutch</sl-option>
        <sl-option>English</sl-option>
      </sl-listbox>
    </sl-combobox>
  </sl-form-field>
</sl-form>
```

## Accessibility

The input of `<sl-combobox>` has the `combobox` role and is connected to the list of options, which
is why the options have to be wrapped in an `<sl-listbox>`. Focus stays in the input while the user
moves through the list: the combobox tells screen readers which option is active, whether it is
selected, and whether the list is open. With `multiple`, the list is marked as allowing several
selections, and the selected tags are in a list labelled "Selected options" whose remove buttons
can be reached with Tab.

Give the combobox a label by wrapping it in an [`<sl-form-field>`](/components/form/form-field/#accessibility)
with a `label`. Without a visible label, set `aria-label` or `aria-labelledby` on the combobox; it
passes them on to the input.

```html
<sl-combobox aria-label="Country">
  <sl-listbox>
    <sl-option>Netherlands</sl-option>
    <sl-option>Belgium</sl-option>
  </sl-listbox>
</sl-combobox>
```

The label of an option group is added to the name of each of its options, so screen readers
announce the group along with the option. With `options` from data, only the visible options are
rendered, but each option still tells screen readers its position in the whole list.

### Keyboard interactions

| Key                | Action                                                                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Tab                | Moves focus into or out of the combobox. With `multiple`, also moves focus between the selected tags and the input.                       |
| Arrow Down / Up    | Opens the list; in the open list, moves the active option down or up. Wraps from the last option to the first and back.                  |
| Home / End         | Moves the active option to the first or last option.                                                                                       |
| Enter              | Selects the active option, or deselects it with `multiple`. When a selected tag's remove button has focus, removes that tag.             |
| Arrow Left / Right | When a selected tag's remove button has focus, moves focus to the previous or next tag.                                                    |
| Space, Backspace, Delete | When a selected tag's remove button has focus, removes that tag.                                                                    |
| Escape             | Closes the list.                                                                                                                           |
