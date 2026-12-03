---
title: Listbox
description: A list of options to choose from, used by select and combobox.
layout: component
eleventyNavigation:
  key: Listbox
  parent: Utilities
---

```html {.example .show-source}
<sl-listbox>
  <sl-option>Option 1</sl-option>
  <sl-option selected>Option 2</sl-option>
  <sl-option>Option 3</sl-option>
</sl-listbox>
```

## Usage

`<sl-listbox>` is a scrollable container for a list of selectable options. It is a low-level
building block used by components such as select and combobox, but it can also be used on its own
wherever you need a list of options.

Options are provided either as slotted `<sl-option>` (and `<sl-option-group>`) elements, or
declaratively through the `options` property for very large, data-driven lists.

### Anatomy

<doc-component-anatomy>
  <sl-listbox style="border: 1px solid var(--sl-color-border-plain); border-radius: var(--sl-size-borderRadius-default); inline-size: 16rem;">
    <sl-option-group label="Fruit">
      <sl-option selected>Apple</sl-option>
      <sl-option>Banana</sl-option>
    </sl-option-group>
    <hr />
    <sl-option>Carrot</sl-option>
  </sl-listbox>
  <doc-component-anatomy-item selector="sl-option-group" heading="Group" optional>
    Collects related options under a label.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-option" heading="Option">
    A single choice; a check mark shows when it is selected.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="hr" heading="Divider" optional>
    Visually separates options or groups.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item heading="Container">
    Holds the options and scrolls when they don't fit.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Basic

Use `<sl-option>` for each item; add the `selected` attribute to mark the current selection and
`disabled` to make an option unavailable.

```html {.example .show-source}
<sl-listbox style="border: 1px solid var(--sl-color-border-plain); border-radius: var(--sl-size-borderRadius-default); max-block-size: 12rem;">
  <sl-option disabled>Option 1</sl-option>
  <sl-option selected>Option 2</sl-option>
  <sl-option>Option 3</sl-option>
</sl-listbox>
```

### Groups and dividers

Group related options with `<sl-option-group>`, and separate options with a horizontal rule.

```html {.example .show-source}
<sl-listbox style="border: 1px solid var(--sl-color-border-plain); border-radius: var(--sl-size-borderRadius-default); max-block-size: 16rem;">
  <sl-option-group label="Group 1">
    <sl-option>Option 1</sl-option>
    <sl-option>Option 2</sl-option>
  </sl-option-group>
  <sl-option>I am not in a group</sl-option>
  <hr />
  <sl-option-group label="Group 2">
    <sl-option>Option 3</sl-option>
    <sl-option>Option 4</sl-option>
  </sl-option-group>
</sl-listbox>
```

### Emphasis

Use the `emphasis` attribute (`subtle` or `bold`) to change how the selected option is highlighted.

```html {.example .show-source}
<sl-listbox emphasis="bold" style="border: 1px solid var(--sl-color-border-plain); border-radius: var(--sl-size-borderRadius-default); max-block-size: 12rem;">
  <sl-option>Option 1</sl-option>
  <sl-option selected>Option 2</sl-option>
  <sl-option>Option 3</sl-option>
</sl-listbox>
```

### Large, data-driven lists

For very large lists, pass an array to the `options` property instead of slotting elements. The
listbox virtualizes the options so only the visible ones are rendered. Use the `option*Path`
properties to tell the listbox how to read each item.

```html
<sl-listbox id="listbox"></sl-listbox>

<script type="module">
  const listbox = document.getElementById('listbox');

  listbox.optionLabelPath = 'label';
  listbox.optionValuePath = 'value';
  listbox.optionSelectedPath = 'selected';
  listbox.options = Array.from({ length: 10000 }, (_, i) => ({
    label: `Option ${i + 1}`,
    value: i,
    selected: i === 0
  }));
</script>
```

## Accessibility

The listbox has the `listbox` role and each `<sl-option>` the `option` role, with `aria-selected`,
`aria-disabled`, and its position in the list (`aria-posinset` and `aria-setsize`), so screen
readers announce for example "Option 2, selected, 2 of 3". This also works for virtualized lists,
where most options are not rendered.

Groups do not get the `group` role, because that breaks the item count and selection announcements
in Safari with VoiceOver. Instead, the group label is shown visually but hidden from assistive
technology, and added to the name of each option in the group, as in "Apple (Fruit)".

The listbox does not handle the keyboard or focus itself: components such as select and combobox do
that for it. Prefer those components. If you use `<sl-listbox>` on its own:

- give it an accessible name with `aria-label` or `aria-labelledby`;
- implement keyboard navigation and selection yourself, following the
  [listbox pattern](https://www.w3.org/WAI/ARIA/apg/patterns/listbox/), and indicate the active
  option, for example with `aria-activedescendant`.

## API

`<sl-listbox>` works together with `<sl-option>` and `<sl-option-group>`. See the
[source on GitHub](https://github.com/sl-design-system/components/tree/main/packages/components/listbox)
for the full API.
