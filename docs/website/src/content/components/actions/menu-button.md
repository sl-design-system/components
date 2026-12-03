---
title: Menu button
description: Combines a button and a menu and wires them up together.
layout: component
issueNumber: 2315
storybook: actions-menu-menu-button--basic
eleventyNavigation:
  key: Menu button
  parent: Actions
---

`<sl-menu-button>` is a button that opens a menu of actions, such as the extra actions for an item in a list.

```html {.example .show-source}
<sl-menu-button tooltip="Contextual actions">
  <sl-icon name="far-gear" slot="button"></sl-icon>
  <sl-menu-item>
    <sl-icon name="far-pen"></sl-icon>
    Rename...
  </sl-menu-item>
  <sl-menu-item>
    <sl-icon name="far-trash"></sl-icon>
    Delete...
  </sl-menu-item>
</sl-menu-button>
```

## Usage

The menu button is a trigger that opens a contextual [menu](/components/overlay/menu). It wraps a button and manages the popover lifecycle, so no JavaScript is needed to open or close the menu. The content of the button goes in the `button` slot, the `<sl-menu-item>` elements in the default slot. See the menu for everything you can put in it, such as groups, submenus and selectable items.

Use a menu button instead of a [button bar](/components/actions/button-bar) or [tool bar](/components/actions/tool-bar) when:

- **Space is limited**: A menu button collapses multiple actions behind a single trigger, keeping the interface uncluttered. This works well for repeated elements, such as cards or table rows, that each need the same secondary actions.
- **Actions are secondary or infrequent**: Actions that are rarely needed do not warrant a permanent spot in the UI.
- **Actions are contextual**: The available actions change based on the selected item or current state, making a fixed set of visible buttons impractical.

Prefer a button bar or tool bar when actions are primary, frequently used, or benefit from being immediately visible and comparable to one another.

Do not use a menu button for primary navigation. The menu is hidden until users open it, which makes its items hard to discover; essential features should always be visible.

### Anatomy

<doc-component-anatomy>
  <sl-menu-button size="lg">
    <sl-icon name="far-gear" slot="button"></sl-icon>
    <span slot="button">Settings</span>
    <sl-menu-item>Rename...</sl-menu-item>
    <sl-menu-item>Delete...</sl-menu-item>
  </sl-menu-button>
  <doc-component-anatomy-item selector="sl-icon[slot='button']" heading="Icon" optional>
    A visual cue for the kind of actions in the menu.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="span[slot='button']" heading="Text label" optional>
    Tells users what the menu is about.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-icon[name='angle-down']" heading="Chevron" optional>
    Signals that the button opens a menu; it is left out when the button only has an icon.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(button)" heading="Container">
    The button that opens and closes the menu.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Button content

Place content in the `button` slot to control what is shown inside the trigger. Use an icon-only button for compact UIs, an icon and text for additional clarity, or text only when no icon is available.

```html {.example .horizontal}
<sl-menu-button tooltip="Settings">
  <sl-icon name="far-gear" slot="button"></sl-icon>
  <sl-menu-item>Rename...</sl-menu-item>
  <sl-menu-item>Delete...</sl-menu-item>
</sl-menu-button>
<sl-menu-button>
  <sl-icon name="far-gear" slot="button"></sl-icon>
  <span slot="button">Settings</span>
  <sl-menu-item>Rename...</sl-menu-item>
  <sl-menu-item>Delete...</sl-menu-item>
</sl-menu-button>
<sl-menu-button>
  <span slot="button">Settings</span>
  <sl-menu-item>Rename...</sl-menu-item>
  <sl-menu-item>Delete...</sl-menu-item>
</sl-menu-button>
```

When the button has text, a chevron shows that it opens a menu. Don't forget to give icon-only buttons an accessible name, with the `tooltip` attribute or `aria-label`, see [Accessibility](#accessibility).

### Fill

Use the `fill` attribute to control the visual weight of the trigger button. The default is `outline`. The `variant` and `shape` attributes work as on the [button](/components/actions/button).

```html {.example .horizontal}
<sl-menu-button aria-label="Settings">
  <sl-icon name="far-gear" slot="button"></sl-icon>
  <sl-menu-item>Rename...</sl-menu-item>
  <sl-menu-item>Delete...</sl-menu-item>
</sl-menu-button>
<sl-menu-button aria-label="Settings" fill="ghost">
  <sl-icon name="far-gear" slot="button"></sl-icon>
  <sl-menu-item>Rename...</sl-menu-item>
  <sl-menu-item>Delete...</sl-menu-item>
</sl-menu-button>
```

### Size

Menu buttons are available in two sizes:

- `md` — Medium, the default
- `lg` — Large, for more prominent placement

```html {.example .horizontal}
<sl-menu-button aria-label="Settings">
  <sl-icon name="far-gear" slot="button"></sl-icon>
  <sl-menu-item>Rename...</sl-menu-item>
  <sl-menu-item>Delete...</sl-menu-item>
</sl-menu-button>
<sl-menu-button aria-label="Settings" size="lg">
  <sl-icon name="far-gear" slot="button"></sl-icon>
  <sl-menu-item>Rename...</sl-menu-item>
  <sl-menu-item>Delete...</sl-menu-item>
</sl-menu-button>
```

### Position

By default the menu opens below the button, aligned to its start. Use the `position` attribute to place it elsewhere, such as `bottom-end` for a menu button at the end of a row. When there is not enough room, the menu moves to fit on the screen.

```html {.example .show-source .justify-end}
<sl-menu-button position="bottom-end" tooltip="More options">
  <sl-icon name="ellipsis" slot="button"></sl-icon>
  <sl-menu-item>Update</sl-menu-item>
  <sl-menu-item>Remove</sl-menu-item>
</sl-menu-button>
```

### Disabled

Use the `disabled` attribute to prevent interaction. `aria-disabled="true"` is an alternative that keeps the button focusable — useful when combined with a tooltip to explain why the action is unavailable. See [Accessibility](#accessibility).

```html {.example .horizontal}
<sl-menu-button aria-label="Settings" disabled>
  <sl-icon name="far-gear" slot="button"></sl-icon>
  <sl-menu-item>Rename...</sl-menu-item>
  <sl-menu-item>Delete...</sl-menu-item>
</sl-menu-button>
<sl-menu-button aria-disabled="true" tooltip="Settings are unavailable while offline">
  <sl-icon name="far-gear" slot="button"></sl-icon>
  <sl-menu-item>Rename...</sl-menu-item>
  <sl-menu-item>Delete...</sl-menu-item>
</sl-menu-button>
```

## Accessibility

The menu button renders a [button](/components/actions/button) that controls a [menu](/components/overlay/menu). It sets `aria-haspopup`, `aria-expanded` and `aria-controls` on the button, so screen readers announce it as a menu button and tell whether the menu is open. When the menu opens, the focus moves into it; when it closes, the focus returns to the button.

When the button only contains an icon and no visible text, always give it an accessible name: use the `tooltip` attribute, which shows the text on hover and labels the button, or `aria-label`, or `aria-labelledby` to reference another element. Use `aria-describedby` to reference additional context for the button. These attributes are moved to the inner button.

Both `disabled` and `aria-disabled="true"` stop the menu from opening and make screen readers announce the button as disabled. `disabled` also takes the button out of the tab order; `aria-disabled` keeps it focusable, so users can still reach a tooltip that explains why it is unavailable.

For accessible menu items, such as unavailable items and selectable items, see the [menu](/components/overlay/menu#accessibility).

### Keyboard interactions

| Key                 | Action                                                                                   |
| ------------------- | ---------------------------------------------------------------------------------------- |
| Enter / Space       | Opens or closes the menu. When the menu opens, the focus moves into it.                  |
| Arrow Down          | Opens the menu and moves the focus into it.                                              |
| Arrow Up / Down     | Moves the focus between the menu items; see the [menu](/components/overlay/menu).        |
| Escape              | Closes the menu and moves the focus back to the button.                                  |

When the user chooses a menu item, the menu closes and the focus returns to the button. Selectable menu items toggle their state and keep the menu open.
Escape only closes the menu, not a dialog or other container the menu button is in.
