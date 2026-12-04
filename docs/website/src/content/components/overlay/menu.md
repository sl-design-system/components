---
title: Menu
description: A list of actions, used as a context menu or dropdown menu.
layout: component
issueNumber: 2315
storybook: actions-menu-menu--basic
eleventyNavigation:
  key: Menu
  parent: Overlay
---

`<sl-menu>` is a list of actions that appears on top of the page, as a dropdown or context menu,
with `<sl-menu-item>` elements for the actions.

```html {.example .show-source}
<sl-menu>
  <sl-menu-item-group selects="single">
    <sl-menu-item selectable selected shortcut="$mod+Digit1">
      <sl-icon name="far-list"></sl-icon>
      List
    </sl-menu-item>
    <sl-menu-item selectable shortcut="$mod+Digit2">
      <sl-icon name="far-rectangles-mixed"></sl-icon>
      Cards
    </sl-menu-item>
    <sl-menu-item selectable shortcut="$mod+Digit3">
      <sl-icon name="far-table-cells"></sl-icon>
      Grid
    </sl-menu-item>
  </sl-menu-item-group>
  <hr />
  <sl-menu-item>
    <sl-icon name="far-arrow-up-short-wide"></sl-icon>
    Sort by
    <sl-menu selects="single" slot="submenu">
      <sl-menu-item selectable selected>First name (A-Z)</sl-menu-item>
      <sl-menu-item selectable>First name (Z-A)</sl-menu-item>
      <sl-menu-item selectable>Last name (A-Z)</sl-menu-item>
      <sl-menu-item selectable>Last name (Z-A)</sl-menu-item>
    </sl-menu>
  </sl-menu-item>
  <sl-menu-item>
    <sl-icon name="far-table-rows"></sl-icon>
    Group by
    <sl-menu selects="single" slot="submenu">
      <sl-menu-item selectable selected>Something</sl-menu-item>
      <sl-menu-item selectable>Other</sl-menu-item>
    </sl-menu>
  </sl-menu-item>
  <hr />
  <sl-menu-item aria-disabled="true">
    <sl-icon name="far-pen"></sl-icon>
    Rename...
  </sl-menu-item>
  <sl-menu-item variant="danger">
    <sl-icon name="far-trash"></sl-icon>
    Delete...
  </sl-menu-item>
</sl-menu>
```

## Usage

A menu provides relevant actions based on the user's current selection, enhancing usability by offering quick access to necessary options and reducing cognitive load.

Use a menu to surface contextual actions tied to an element — for example, to view details, rename, or access settings — without cluttering the interface with repetitive controls. This works well for repeated elements such as cards or table rows, where showing every action on every item would make the interface busy.

::: info
Do not use a menu as the primary means of navigation. Hiding core features in a menu reduces discoverability and can confuse users who expect them to be visible and accessible at all times.
:::

A menu is a popover: it is hidden until something opens it. In most cases you don't use `<sl-menu>` on its own, but through a [menu button](/components/actions/menu-button), which opens the menu when the user clicks the button and needs no JavaScript.

Organize the items so users find actions quickly:

- Group related actions, separated by a divider, and give a group a heading when that helps users understand what its actions have in common.
- Move related actions into a submenu to keep the menu short, for example "Save as", "Print" and "Export" under "File". Avoid nesting more than two levels of submenus; exceeding three levels in total overwhelms users and makes navigation difficult.
- Show a keyboard shortcut next to frequently used actions, so experienced users can perform them without opening the menu.

### Anatomy

<doc-component-anatomy>
  <sl-menu style="display: flex; margin: 0; opacity: 1; position: static;">
    <sl-menu-item shortcut="F2">
      <sl-icon name="far-pen"></sl-icon>
      Rename...
    </sl-menu-item>
    <hr />
    <sl-menu-item>
      <sl-icon name="far-trash"></sl-icon>
      Delete
    </sl-menu-item>
    <sl-menu-item-group heading="Design System">
      <sl-menu-item>
        <sl-icon name="far-book"></sl-icon>
        Documentation
      </sl-menu-item>
    </sl-menu-item-group>
  </sl-menu>
  <doc-component-anatomy-item selector="sl-icon" heading="Icon" optional>
    Helps users recognize the action at a glance.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-menu-item" heading="Menu item">
    A single action the user can choose.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="kbd" heading="Shortcut" optional>
    Shows the keyboard shortcut that performs the action without opening the menu.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="hr" heading="Divider" optional>
    Visually separates unrelated actions.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=".heading" heading="Group" optional>
    Collects related items under a heading.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item heading="Container">
    Holds the menu items on a raised surface with a border and shadow.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Icons

Add an `<sl-icon>` as the first child of a menu item to give it a leading icon.

```html {.example}
<sl-menu>
  <sl-menu-item>
    <sl-icon name="far-pen"></sl-icon>
    Rename...
  </sl-menu-item>
  <sl-menu-item>
    <sl-icon name="far-trash"></sl-icon>
    Delete...
  </sl-menu-item>
</sl-menu>
```

### Variants

Use the `variant` attribute on a menu item to signal the nature of an action. The `danger` variant is intended for irreversible or destructive actions.

```html {.example}
<sl-menu>
  <sl-menu-item>
    <sl-icon name="far-pen"></sl-icon>
    Rename...
  </sl-menu-item>
  <sl-menu-item variant="danger">
    <sl-icon name="far-trash"></sl-icon>
    Delete...
  </sl-menu-item>
</sl-menu>
```

### Dividers

Use an `<hr>` element between menu items to visually separate unrelated actions.

```html {.example}
<sl-menu>
  <sl-menu-item>Profile...</sl-menu-item>
  <sl-menu-item>Settings...</sl-menu-item>
  <hr />
  <sl-menu-item>Log out</sl-menu-item>
</sl-menu>
```

### Groups

Use `<sl-menu-item-group>` to group related items. Add a `heading` attribute or a `header` slot to label the group.

```html {.example}
<sl-menu>
  <sl-menu-item>
    <sl-icon name="far-code"></sl-icon>
    Components
  </sl-menu-item>
  <sl-menu-item>
    <sl-icon name="far-gear"></sl-icon>
    Settings
  </sl-menu-item>
  <sl-menu-item-group heading="Design System">
    <sl-menu-item>
      <sl-icon name="far-rocket"></sl-icon>
      What's new
    </sl-menu-item>
    <sl-menu-item>
      <sl-icon name="far-book"></sl-icon>
      Documentation
    </sl-menu-item>
  </sl-menu-item-group>
</sl-menu>
```

### Selectable

Add the `selectable` attribute to menu items to make them toggleable. Use the `selects` attribute on `<sl-menu>` or `<sl-menu-item-group>` to control whether `single` or `multiple` items can be selected at once. Use the `selected` attribute to set the initial selection.

```html {.example}
<sl-menu selects="single">
  <sl-menu-item selectable selected>
    <sl-icon name="far-list"></sl-icon>
    List
  </sl-menu-item>
  <sl-menu-item selectable>
    <sl-icon name="far-rectangles-mixed"></sl-icon>
    Cards
  </sl-menu-item>
  <sl-menu-item selectable>
    <sl-icon name="far-table-cells"></sl-icon>
    Grid
  </sl-menu-item>
</sl-menu>
```

### Switches

Add the `switch` attribute to a menu item to show its selected state as a switch, for settings the user turns on or off. Use `selected` for the initial state.

```html {.example}
<sl-menu>
  <sl-menu-item switch selected>Show weekends</sl-menu-item>
  <sl-menu-item switch>Show week numbers</sl-menu-item>
</sl-menu>
```

### Emphasis

Set `emphasis="bold"` on the menu to give selected items a stronger highlight. The default is `subtle`.

```html {.example}
<sl-menu emphasis="bold" selects="single">
  <sl-menu-item selectable selected>List</sl-menu-item>
  <sl-menu-item selectable>Cards</sl-menu-item>
  <sl-menu-item selectable>Grid</sl-menu-item>
</sl-menu>
```

### Shortcuts

Use the `shortcut` attribute on a menu item to display a keyboard shortcut. Use `$mod` as a cross-platform modifier that resolves to `Ctrl` on Windows/Linux and `⌘` on macOS. Combine modifiers with `+`, for example `Shift+$mod+KeyZ`.

```html {.example}
<sl-menu>
  <sl-menu-item shortcut="$mod+KeyZ">
    <sl-icon name="far-rotate-left"></sl-icon>
    Undo
  </sl-menu-item>
  <sl-menu-item shortcut="Shift+$mod+KeyZ">
    <sl-icon name="far-rotate-right"></sl-icon>
    Redo
  </sl-menu-item>
  <hr />
  <sl-menu-item shortcut="$mod+KeyX">
    <sl-icon name="far-scissors"></sl-icon>
    Cut
  </sl-menu-item>
  <sl-menu-item shortcut="$mod+KeyC">
    <sl-icon name="far-copy"></sl-icon>
    Copy
  </sl-menu-item>
  <sl-menu-item shortcut="$mod+KeyV">
    <sl-icon name="far-clipboard"></sl-icon>
    Paste
  </sl-menu-item>
  <hr />
  <sl-menu-item variant="danger">
    <sl-icon name="far-trash"></sl-icon>
    Delete
  </sl-menu-item>
</sl-menu>
```

### Submenu

Nest an `<sl-menu>` in the `submenu` slot of a menu item to create a submenu. Avoid more than two levels of nesting.

```html {.example}
<sl-menu>
  <sl-menu-item>
    <sl-icon name="far-arrow-up-short-wide"></sl-icon>
    Sort by
    <sl-menu selects="single" slot="submenu">
      <sl-menu-item selectable selected>First name (A-Z)</sl-menu-item>
      <sl-menu-item selectable>First name (Z-A)</sl-menu-item>
      <sl-menu-item selectable>Last name (A-Z)</sl-menu-item>
      <sl-menu-item selectable>Last name (Z-A)</sl-menu-item>
    </sl-menu>
  </sl-menu-item>
</sl-menu>
```

### Unavailable

Set `aria-disabled="true"` on a menu item that can't be used right now. The item is dimmed, can't be activated with the mouse or keyboard, and screen readers announce it as dimmed or unavailable. Adding `disabled` to a menu item has no effect. The item stays focusable on purpose; see [Accessibility](#accessibility).

```html {.example}
<sl-menu>
  <sl-menu-item>Rename...</sl-menu-item>
  <sl-menu-item aria-disabled="true">Delete...</sl-menu-item>
</sl-menu>
```

## Accessibility

The menu has the `menu` role and its items the `menuitem` role. Selectable items become
`menuitemradio` (in a `selects="single"` menu or group) or `menuitemcheckbox` (otherwise, and for
switches), and screen readers announce whether they are checked. An item with a submenu tells
screen readers that it opens one, and whether it is open. A group is labelled by its heading,
dividers are hidden from screen readers, and a shortcut is announced with its item.

The menu is a single Tab stop: the arrow keys move focus between the items, and the menu closes
when focus leaves it. A [menu button](/components/actions/menu-button#accessibility) moves focus to
the first item when it opens the menu, and back to the button when the menu closes. When you open
an `<sl-menu>` yourself, call its `focus()` method after `showPopover()`, and move focus back to the
element that opened it when it closes.

What you need to do:

- Give every item a text label. An item with only an icon needs an `aria-label`.
- Mark items that can't be used right now with `aria-disabled="true"`, not `disabled`. They stay
  focusable on purpose: skipping them would hide them from screen reader users, who would then not
  know the action exists. This follows the
  [ARIA Authoring Practices Guide on focusability of disabled controls](https://www.w3.org/WAI/ARIA/apg/practices/keyboard-interface/#kbd_disabled_controls).
- Only put menu items, groups and dividers in a menu. Other interactive content, such as a text
  field, can't be reached with the arrow keys; use a [popover](/components/overlay/popover) for that.
- A `shortcut` works on the whole page, even while the menu is closed. Avoid keys that browsers or
  screen readers already use.

### Keyboard interactions

| Key                     | What it does                                                                                       |
| ----------------------- | -------------------------------------------------------------------------------------------------- |
| `Space` / `Enter`       | Activates the focused item, or opens its submenu.                                                  |
| `ArrowUp` / `ArrowDown` | Moves focus between items; wraps from the last item to the first and back.                         |
| `Home` / `End`          | Moves focus to the first or last item.                                                             |
| `ArrowRight`            | Opens the submenu of the focused item; focus moves to its first item.                              |
| `ArrowLeft`             | Closes the current submenu; focus returns to the parent item.                                      |
| `Escape`                | Closes the current submenu and returns focus to the parent item; in the top-level menu, closes it. |
| `Tab`                   | Moves focus out of the menu and closes it.                                                         |
