---
title: Tool bar
description: Groups the actions for a view or piece of content in a row, and moves the ones that don't fit into a menu.
layout: component
storybook: actions-tool-bar--basic
eleventyNavigation:
  key: Tool bar
  parent: Actions
---

`<sl-tool-bar>` places the actions for a list, table, editor or other piece of content in a single row, and moves the actions that don't fit into an overflow menu.

```html {.example .show-source}
<sl-tool-bar aria-label="Essay editor" fill="outline">
  <sl-button>
    <sl-icon name="far-bold"></sl-icon>
    Bold
  </sl-button>
  <sl-button>
    <sl-icon name="far-italic"></sl-icon>
    Italic
  </sl-button>
  <sl-button>
    <sl-icon name="far-underline"></sl-icon>
    Underline
  </sl-button>
  <sl-tool-bar-divider></sl-tool-bar-divider>
  <sl-button>
    <sl-icon name="far-scissors"></sl-icon>
    Cut
  </sl-button>
  <sl-button>
    <sl-icon name="far-copy"></sl-icon>
    Copy
  </sl-button>
  <sl-button>
    <sl-icon name="far-clipboard"></sl-icon>
    Paste
  </sl-button>
  <sl-tool-bar-divider></sl-tool-bar-divider>
  <sl-menu-button>
    <span slot="button">Insert</span>
    <sl-menu-item>Special character</sl-menu-item>
    <sl-menu-item>Page break</sl-menu-item>
  </sl-menu-button>
</sl-tool-bar>
```

## Usage

Use a tool bar to place actions close to the content or region they affect, such as the controls of a list, table, editor or card. It works best for a consistent set of actions for that view, such as filter, sort, export, edit and insert actions. Common uses are:

- **Contextual actions**: the actions that belong to one view or piece of content.
- **Bulk actions**: actions that apply to the items the user selected in a list or table, such as "Move", "Delete", "Assign" or "Export". Keep the most important actions visible and let the rest move into the overflow menu.
- **Action density**: when the same set of actions must remain available across different widths. The overflow menu keeps the layout stable while secondary actions stay accessible.

Put `<sl-button>` and `<sl-menu-button>` elements in the tool bar, and separate groups of related actions with an `<sl-tool-bar-divider>`, such as "view", "manage" and "format", so users can scan them quickly. Only use dividers between meaningful groups, not between every action.

When there is not enough room, the actions that don't fit move into an overflow menu at the end of the tool bar, while the others stay visible. In the overflow menu, the groups are kept apart with dividers, and the actions keep their order.

Do not use a tool bar for:

- **Many or unrelated actions**: a long list of actions, or actions that are infrequent and not tied to the current view, make the tool bar hard to scan. Use a [menu button](/components/actions/menu-button) or inline actions, or put them in a more global location, such as the page header or settings.
- **Navigation**: do not use it to move between pages or sections, or as the main control in a multi-step flow. For a small set of primary actions, such as the steps of a form, use a [button bar](/components/actions/button-bar).

### Anatomy

<doc-component-anatomy>
  <sl-tool-bar aria-label="Lesson builder" contained fill="outline" style="inline-size: 24rem">
    <sl-button>
      <sl-icon name="far-copy"></sl-icon>
      Duplicate
    </sl-button>
    <sl-button>
      <sl-icon name="far-pen"></sl-icon>
      Rename
    </sl-button>
    <sl-tool-bar-divider></sl-tool-bar-divider>
    <sl-button>
      <sl-icon name="far-book"></sl-icon>
      Preview
    </sl-button>
    <sl-button>
      <sl-icon name="far-trash"></sl-icon>
      Delete
    </sl-button>
  </sl-tool-bar>
  <doc-component-anatomy-item selector=":host" heading="Container">
    Holds the actions in a row; a contained tool bar adds a border and padding.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-button" heading="Item">
    A single action: a button or a menu button.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-tool-bar-divider" heading="Divider" optional>
    Separates groups of related actions; in the overflow menu it becomes a divider between the groups.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-menu-button" heading="Overflow menu" optional>
    Appears when not all actions fit, and holds the actions that are hidden, in the same order and groups.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Fill

Use the `fill` attribute to set the fill of all buttons and menu buttons in the tool bar, including the overflow menu button. Use `outline` when the actions need clear boundaries, or `ghost` when they should feel lighter and blend into the interface. A button with its own `fill` keeps it.

```html {.example .show-source .vertical}
<sl-tool-bar aria-label="List actions" fill="outline">
  <sl-button>Filter</sl-button>
  <sl-button>Sort</sl-button>
  <sl-button>Export</sl-button>
</sl-tool-bar>
<sl-tool-bar aria-label="List actions" fill="ghost">
  <sl-button>Filter</sl-button>
  <sl-button>Sort</sl-button>
  <sl-button>Export</sl-button>
</sl-tool-bar>
```

The buttons keep their own `variant`, so you can still mark an action as primary or dangerous.

```html {.example .show-source}
<sl-tool-bar aria-label="Assignment" fill="outline">
  <sl-button variant="primary">Publish</sl-button>
  <sl-button>Preview</sl-button>
  <sl-tool-bar-divider></sl-tool-bar-divider>
  <sl-button variant="danger">Delete</sl-button>
</sl-tool-bar>
```

### Contained

By default the tool bar has no border or padding, so it fits inside other components; make sure there is enough room around it for the focus outlines of the buttons. Add the `contained` attribute to give it a border and padding, to set it apart from the surrounding content.

```html {.example .show-source}
<sl-tool-bar aria-label="List actions" contained fill="outline">
  <sl-button>Filter</sl-button>
  <sl-button>Sort</sl-button>
  <sl-button>Export</sl-button>
</sl-tool-bar>
```

### Alignment

Use `align="end"` to align the actions to the end of the tool bar.

```html {.example .show-source}
<sl-tool-bar align="end" aria-label="List actions" fill="outline">
  <sl-button>Filter</sl-button>
  <sl-button>Sort</sl-button>
  <sl-button>Export</sl-button>
</sl-tool-bar>
```

### Overflow

When the actions don't fit, the ones at the end move into the overflow menu. Resize the window to see the tool bar adapt.

```html {.example .show-source}
<sl-tool-bar aria-label="Students" fill="outline" style="inline-size: 20rem">
  <sl-button>Move</sl-button>
  <sl-button>Assign</sl-button>
  <sl-tool-bar-divider></sl-tool-bar-divider>
  <sl-button>Export</sl-button>
  <sl-button>Print</sl-button>
  <sl-tool-bar-divider></sl-tool-bar-divider>
  <sl-button>Delete</sl-button>
</sl-tool-bar>
```

### Inverted

Use the `inverted` attribute on a dark background. Buttons, menu buttons and dividers without their own `variant` switch to the inverted variant, and so does the overflow menu button.

```html {.example .show-source .inverted}
<sl-tool-bar aria-label="Media" fill="outline" inverted>
  <sl-button>Play</sl-button>
  <sl-button>Pause</sl-button>
  <sl-tool-bar-divider></sl-tool-bar-divider>
  <sl-button>Share</sl-button>
</sl-tool-bar>
```

### Disabled

Use the `disabled` attribute to disable the tool bar and all its actions. They stay focusable, see [Accessibility](#accessibility).

```html {.example .show-source}
<sl-tool-bar aria-label="List actions" disabled fill="outline">
  <sl-button>Filter</sl-button>
  <sl-button>Sort</sl-button>
  <sl-button>Export</sl-button>
</sl-tool-bar>
```

## Accessibility

The tool bar has the `toolbar` role. Give it an accessible name that describes what the actions are for with `aria-label`, or with `aria-labelledby` when a heading on the page already describes it.

If you use icon-only buttons, give each one a name with the `tooltip` attribute, and avoid many icon-only actions that users may not recognize. The tool bar also uses that name as the text of the action when it moves into the overflow menu, so an action without a name shows up there as an empty item.

The overflow menu button is labelled "Show more". Dividers are hidden from assistive technologies; in the overflow menu, the groups are kept apart.

When the tool bar is `disabled`, its actions get `aria-disabled` instead of `disabled`: they are announced as disabled and cannot be used, but users can still move the focus to them with the arrow keys. Actions you disable yourself with `disabled` are skipped; use `aria-disabled` on an action that should stay reachable.

### Keyboard interactions

The tool bar is a single tab stop; users move between the actions with the arrow keys. Actions with `disabled` and dividers are skipped.

| Key                      | Action                                                                                       |
| ------------------------ | -------------------------------------------------------------------------------------------- |
| Tab                      | Moves the focus into the tool bar, on the first available action, or out of it.              |
| Arrow Right / Arrow Left | Moves the focus to the next or previous action. From the last action, it wraps to the first. |
| Home / End               | Moves the focus to the first or last action.                                                 |
| Enter / Space            | Activates the focused button, or opens the focused menu.                                     |
