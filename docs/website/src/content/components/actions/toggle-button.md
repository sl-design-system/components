---
title: Toggle button
description: Lets the user toggle between two states.
layout: component
issueNumber: 2315
storybook: actions-toggle-button--basic
eleventyNavigation:
  key: Toggle button
  parent: Actions
---

`<sl-toggle-button>` switches between a pressed and an unpressed state, such as showing or hiding a panel.

```html {.example .show-source}
<sl-toggle-button tooltip="Show settings">
  <sl-icon name="far-gear" slot="default"></sl-icon>
  <sl-icon name="fas-gear" slot="pressed"></sl-icon>
</sl-toggle-button>
```

## Usage

Icon-only toggle buttons are ideal for actions that are easily recognizable through common icons, such as play/pause, like/unlike, or expand/collapse. They are commonly used in toolbars and media controls where space is limited and quick access to functionalities like muting audio or changing playback states is necessary. They are also useful to toggle parts of the interface, such as expanding a drawer or showing a menu.

A toggle button uses an icon to represent its current state. Provide two distinct icons: one in the `default` slot for the unpressed state, and one in the `pressed` slot for the pressed state, such as an outline and a filled version of the same icon. The pressed icon is shown when the button is active, allowing users to see at a glance whether the action is engaged.

Users typically expect to see a switch when enabling or disabling features or settings. Using a toggle button instead can confuse users and disrupt the uniformity of the interface. In these situations, always opt for the [switch](/components/actions/switch), which provides a clear and intuitive way for users to understand the state of a feature. To let users pick one option from a few related ones, use a [toggle group](/components/actions/toggle-group).

### Anatomy

<doc-component-anatomy>
  <sl-toggle-button tooltip="Show settings" size="lg">
    <sl-icon name="far-gear" slot="default"></sl-icon>
    <sl-icon name="fas-gear" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <doc-component-anatomy-item selector="sl-icon[slot='default']" heading="Icon">
    Represents the action, and swaps to a distinct icon when the button is pressed.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(button)" heading="Container">
    Gives the button its shape and clickable area, and fills in to show the pressed state.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Fill

Use the `fill` attribute to control the visual weight of the button.

Solid
: The default; a filled background in idle state.

Outline
: A bordered button with a transparent background, for a lighter visual presence.

```html {.example .horizontal}
<sl-toggle-button tooltip="Show settings">
  <sl-icon name="far-gear" slot="default"></sl-icon>
  <sl-icon name="fas-gear" slot="pressed"></sl-icon>
</sl-toggle-button>
<sl-toggle-button tooltip="Show settings" fill="outline">
  <sl-icon name="far-gear" slot="default"></sl-icon>
  <sl-icon name="fas-gear" slot="pressed"></sl-icon>
</sl-toggle-button>
```

### Shape

Use the `shape` attribute to change the button's shape.

```html {.example .horizontal}
<sl-toggle-button tooltip="Show settings">
  <sl-icon name="far-gear" slot="default"></sl-icon>
  <sl-icon name="fas-gear" slot="pressed"></sl-icon>
</sl-toggle-button>
<sl-toggle-button tooltip="Show settings" shape="pill">
  <sl-icon name="far-gear" slot="default"></sl-icon>
  <sl-icon name="fas-gear" slot="pressed"></sl-icon>
</sl-toggle-button>
```

### Size

Toggle buttons are available in three sizes:

- `sm` — Small, for compact UIs
- `md` — Medium, the default
- `lg` — Large, for prominent actions

```html {.example .horizontal}
<sl-toggle-button tooltip="Show settings" size="sm">
  <sl-icon name="far-gear" slot="default"></sl-icon>
  <sl-icon name="fas-gear" slot="pressed"></sl-icon>
</sl-toggle-button>
<sl-toggle-button tooltip="Show settings" size="md">
  <sl-icon name="far-gear" slot="default"></sl-icon>
  <sl-icon name="fas-gear" slot="pressed"></sl-icon>
</sl-toggle-button>
<sl-toggle-button tooltip="Show settings" size="lg">
  <sl-icon name="far-gear" slot="default"></sl-icon>
  <sl-icon name="fas-gear" slot="pressed"></sl-icon>
</sl-toggle-button>
```

### Pressed

Use the `pressed` attribute to set the initial pressed state, or bind to it to control the state programmatically.

```html {.example .horizontal}
<sl-toggle-button tooltip="Show settings">
  <sl-icon name="far-gear" slot="default"></sl-icon>
  <sl-icon name="fas-gear" slot="pressed"></sl-icon>
</sl-toggle-button>
<sl-toggle-button tooltip="Show settings" pressed>
  <sl-icon name="far-gear" slot="default"></sl-icon>
  <sl-icon name="fas-gear" slot="pressed"></sl-icon>
</sl-toggle-button>
```

### Disabled

Use the `disabled` attribute to prevent interaction with the button.

```html {.example .horizontal}
<sl-toggle-button tooltip="Show settings" disabled>
  <sl-icon name="far-gear" slot="default"></sl-icon>
  <sl-icon name="fas-gear" slot="pressed"></sl-icon>
</sl-toggle-button>
<sl-toggle-button tooltip="Show settings" disabled pressed>
  <sl-icon name="far-gear" slot="default"></sl-icon>
  <sl-icon name="fas-gear" slot="pressed"></sl-icon>
</sl-toggle-button>
```

## Accessibility

The toggle button renders a native `<button>` with `aria-pressed`, so screen readers announce whether it is pressed. Users activate it with Space or Enter. When the button opens something, such as a drawer, move the focus into it.

Because the toggle button is icon-only, it needs an accessible name. Use the `tooltip` attribute: it shows the text on hover and focus, and labels the button. Alternatively, use `aria-label`.

Choose a label that makes sense together with the "pressed" state that assistive technology announces, and keep it the same in both states. For a button that toggles a side panel, "Show side panel" is read as "Show side panel, toggle button" when the panel is hidden, and as "Show side panel, toggle button, pressed" when it is visible. Switching the label to "Hide side panel" when pressed would tell users the opposite of what they see.

`disabled` takes the button out of the tab order. Use `aria-disabled="true"` instead when the button should stay focusable, for example so users can still read its tooltip; it is announced as disabled and cannot be toggled.
