---
title: Segmented control
description: Lets the user switch between a few related options, such as different views of the same content.
layout: component
storybook: actions-segmented-control--basic
eleventyNavigation:
  key: Segmented control
  parent: Actions
---

`<sl-segmented-control>` switches between two to five related options, such as showing the same content as a list, as cards or as a table.

```html {.example .show-source}
<sl-segmented-control aria-label="View" value="list">
  <sl-segmented-control-item value="list">List</sl-segmented-control-item>
  <sl-segmented-control-item value="cards">Cards</sl-segmented-control-item>
  <sl-segmented-control-item value="table">Table</sl-segmented-control-item>
</sl-segmented-control>
```

## Usage

A segmented control changes how content is presented. Exactly one option is always selected.
Each option is an `<sl-segmented-control-item>` with a `value`; set the `value` of the control to select the matching option. When no value is set, the first available option is selected.

Two other components behave in a similar way, so choose with care:

- [Tabs](/components/navigation/tabs) change *which* content is shown, can be linked to, and handle many options.
- A [toggle group](/components/actions/toggle-group) applies an action to the content, or filters it. Any number of options can be active, including none.

Use a segmented control only when the answer to each of these questions is no:

- Does choosing an option show a type of content that wasn't on the page before? Use tabs.
- Can users apply different actions to the content of each option? Use tabs.
- Do you need a URL for the selected option? Use tabs.
- Could users want to select two of the options at once, or none at all? Use a toggle group.
- Is each option an action being applied, rather than a value being chosen? Use a toggle group.
- Do you need more than five options? Use tabs or a [select](/components/form/select).

For a choice that is part of a form, use a [radio group](/components/form/radio-group); for a single on/off setting, a [switch](/components/actions/switch).

Place the segmented control above or beside the content it changes.

When writing the content of the options:

- Use short, clear labels of one or two words. They may be longer in other languages and break the layout.
- Use icon-only options only when the icons are universally recognizable.
- When there is not enough horizontal space for all options, the control automatically shows a [select](/components/form/select) with the same options instead, and switches back as soon as they fit again.

### Anatomy

<doc-component-anatomy>
  <sl-segmented-control aria-label="View" size="lg" value="cards">
    <sl-segmented-control-item value="list">
      <sl-icon name="far-list" slot="icon"></sl-icon>
      List
    </sl-segmented-control-item>
    <sl-segmented-control-item value="cards">
      <sl-icon name="far-rectangles-mixed" slot="icon"></sl-icon>
      Cards
    </sl-segmented-control-item>
    <sl-segmented-control-item value="table">
      <sl-icon name="far-table-cells" slot="icon"></sl-icon>
      Table
    </sl-segmented-control-item>
  </sl-segmented-control>
  <doc-component-anatomy-item selector=":host" heading="Container">
    Holds the options, which all have the same width.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-segmented-control-item[value='list']" heading="Option">
    One of the choices. Only one option is selected at a time.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-segmented-control-item[value='cards']" heading="Selected option">
    The current choice, with a selection indicator under it.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-icon" heading="Icon" optional>
    A visual cue for the option; shown in icon and text, and icon-only controls.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=".label" heading="Label" optional>
    Names the option; shown in text, and icon and text controls.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Emphasis

Use the `emphasis` attribute to set how much the selected option stands out.

Subtle
: The default; the selected option has a short selection indicator under it.

Bold
: The selected option has a strong background. Use it when the control is the page's main view switch, is the only segmented control on the screen, and is not placed under tabs or next to a primary button. It also suits applications for younger users.

```html {.example .show-source .vertical}
<sl-segmented-control aria-label="View" value="list">
  <sl-segmented-control-item value="list">List</sl-segmented-control-item>
  <sl-segmented-control-item value="cards">Cards</sl-segmented-control-item>
  <sl-segmented-control-item value="table">Table</sl-segmented-control-item>
</sl-segmented-control>
<sl-segmented-control aria-label="View" emphasis="bold" value="list">
  <sl-segmented-control-item value="list">List</sl-segmented-control-item>
  <sl-segmented-control-item value="cards">Cards</sl-segmented-control-item>
  <sl-segmented-control-item value="table">Table</sl-segmented-control-item>
</sl-segmented-control>
```

### Fill

Use the `fill` attribute to choose between a `solid` background (the default) and an `outline`. Use the one that matches the context.

```html {.example .show-source .vertical}
<sl-segmented-control aria-label="View" value="list">
  <sl-segmented-control-item value="list">List</sl-segmented-control-item>
  <sl-segmented-control-item value="cards">Cards</sl-segmented-control-item>
  <sl-segmented-control-item value="table">Table</sl-segmented-control-item>
</sl-segmented-control>
<sl-segmented-control aria-label="View" fill="outline" value="list">
  <sl-segmented-control-item value="list">List</sl-segmented-control-item>
  <sl-segmented-control-item value="cards">Cards</sl-segmented-control-item>
  <sl-segmented-control-item value="table">Table</sl-segmented-control-item>
</sl-segmented-control>
```

### Shape

Use the `shape` attribute to choose between `rect` (the default) and `pill`, with fully round corners.

```html {.example .show-source}
<sl-segmented-control aria-label="View" shape="pill" value="list">
  <sl-segmented-control-item value="list">List</sl-segmented-control-item>
  <sl-segmented-control-item value="cards">Cards</sl-segmented-control-item>
  <sl-segmented-control-item value="table">Table</sl-segmented-control-item>
</sl-segmented-control>
```

### Size

Use the `size` attribute to choose between `md` (the default) and `lg`. Use the large size in touch-first and child-facing products, and for a page's single main view switch in a spacious layout.

```html {.example .show-source .vertical}
<sl-segmented-control aria-label="View" value="list">
  <sl-segmented-control-item value="list">List</sl-segmented-control-item>
  <sl-segmented-control-item value="cards">Cards</sl-segmented-control-item>
  <sl-segmented-control-item value="table">Table</sl-segmented-control-item>
</sl-segmented-control>
<sl-segmented-control aria-label="View" size="lg" value="list">
  <sl-segmented-control-item value="list">List</sl-segmented-control-item>
  <sl-segmented-control-item value="cards">Cards</sl-segmented-control-item>
  <sl-segmented-control-item value="table">Table</sl-segmented-control-item>
</sl-segmented-control>
```

### Icon and text

Put an `<sl-icon>` in the `icon` slot of an option to show it before the label. To show a different icon when the option is selected, such as the solid version of the icon, put a second `<sl-icon>` in the `selected-icon` slot.

```html {.example .show-source}
<sl-segmented-control aria-label="View" value="list">
  <sl-segmented-control-item value="list">
    <sl-icon name="far-list" slot="icon"></sl-icon>
    List
  </sl-segmented-control-item>
  <sl-segmented-control-item value="cards">
    <sl-icon name="far-rectangles-mixed" slot="icon"></sl-icon>
    Cards
  </sl-segmented-control-item>
  <sl-segmented-control-item value="table">
    <sl-icon name="far-table-cells" slot="icon"></sl-icon>
    Table
  </sl-segmented-control-item>
</sl-segmented-control>
```

### Icon only

Add the `icon-only` attribute to hide the labels and show only the icons, with a shorter selection indicator. Keep the labels in the options: screen readers still read them, see [Accessibility](#accessibility).

```html {.example .show-source}
<sl-segmented-control aria-label="View" icon-only value="list">
  <sl-segmented-control-item value="list">
    <sl-icon name="far-list" slot="icon"></sl-icon>
    List
  </sl-segmented-control-item>
  <sl-segmented-control-item value="cards">
    <sl-icon name="far-rectangles-mixed" slot="icon"></sl-icon>
    Cards
  </sl-segmented-control-item>
  <sl-segmented-control-item value="table">
    <sl-icon name="far-table-cells" slot="icon"></sl-icon>
    Table
  </sl-segmented-control-item>
</sl-segmented-control>
```

### Fill width

By default, the control is as wide as its options need, and every option is as wide as the one with the longest label. Give the control a width of 100% to fill its container, to give it more emphasis or to fit it into the page layout. To also let the select that replaces it fill the width, style its `select` part.

```html {.example .show-source}
<style>
  #fill-width-control {
    inline-size: 100%;
  }

  #fill-width-control::part(select) {
    display: flex;
    inline-size: 100%;
  }
</style>
<sl-segmented-control aria-label="Course section" id="fill-width-control" value="overview">
  <sl-segmented-control-item value="overview">Overview</sl-segmented-control-item>
  <sl-segmented-control-item value="modules">Modules</sl-segmented-control-item>
  <sl-segmented-control-item value="assignments">Assignments</sl-segmented-control-item>
  <sl-segmented-control-item value="progress">Progress</sl-segmented-control-item>
</sl-segmented-control>
```

### Disabled options

Add `aria-disabled="true"` to an option to make it unavailable. It is dimmed and cannot be selected, but stays focusable, so screen reader users still know the option exists. See [Accessibility](#accessibility).

```html {.example .show-source}
<sl-segmented-control aria-label="Course section" value="assignments">
  <sl-segmented-control-item aria-disabled="true" value="lessons">Lessons</sl-segmented-control-item>
  <sl-segmented-control-item value="assignments">Assignments</sl-segmented-control-item>
  <sl-segmented-control-item value="progress">Progress</sl-segmented-control-item>
</sl-segmented-control>
```

## Accessibility

The control is a list of buttons, one per option. The selected option is marked with `aria-current="true"` automatically, so screen readers announce which option is current.

Give the control an accessible name with `aria-label`, or with `aria-labelledby` when another element already describes it. The name should explain what the control changes, such as "View" or "Sort by". When the options do not fit and the control shows a select instead, the select gets the same name.

Options in an icon-only control still have their label as accessible name, so you don't need to add `aria-label` to them. Always keep the text in the option, even when it is hidden.

Use `aria-disabled="true"` to make an option unavailable. It is announced as disabled and cannot be selected, but stays focusable in the control, so users still know it exists. In the select that replaces the control, the option is disabled.

### Keyboard interactions

The control is a single tab stop.

| Key                       | Action                                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Tab                       | Moves the focus into the control, on the selected option, or out of it.                                     |
| Arrow Right / Arrow Left  | Moves the focus to the next or previous option. From the last option, the focus wraps to the first.         |
| Home / End                | Moves the focus to the first or last option.                                                                 |
| Enter / Space             | Selects the focused option.                                                                                  |

When the control shows a select because the options do not fit, the keyboard works as in the [select](/components/form/select).
