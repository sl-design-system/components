---
title: Button bar
description: Groups buttons together in a bar separated by whitespace.
layout: component
issueNumber: 2315
storybook: actions-button-bar--basic
eleventyNavigation:
  key: Button bar
  parent: Actions
---

`<sl-button-bar>` groups related buttons side by side with consistent spacing, such as the actions at the bottom of a form.

```html {.example .show-source}
<sl-button-bar>
  <sl-button fill="link">Cancel</sl-button>
  <sl-button fill="outline" variant="primary">Save for later</sl-button>
  <sl-button variant="primary">Send</sl-button>
</sl-button-bar>
```

## Usage

Use a button bar to group related buttons side by side with consistent spacing. The button bar automatically wraps buttons to the next line when there is not enough horizontal space.

Use a button bar instead of manually laying out buttons at every place where multiple actions are needed. This achieves consistency across your application, including different layouts on different viewports.

Typical use cases include:

- **Form actions**: Group actions like "Submit", "Cancel", or "Reset" together at the bottom of a form.
- **Navigation**: Guide users through multi-step flows with "Next", "Previous", or "Finish" buttons.
- **Content actions**: Group actions like "Edit", "Delete", or "Save" for a specific piece of content in a logically cohesive way.

::: info
Do not use a button bar when you need a toolbar — a UI region that contains controls for operating on the content of an application (such as text formatting controls or drawing tools). A toolbar has distinct keyboard navigation semantics (`role="toolbar"` with arrow-key navigation between items) and is intended for persistent, application-level controls rather than contextual actions. Use the [tool bar](/components/actions/tool-bar) for that purpose instead.
:::

### Anatomy

<doc-component-anatomy>
  <sl-button-bar>
    <sl-button fill="outline">Back</sl-button>
    <sl-button variant="primary">Next</sl-button>
  </sl-button-bar>
  <doc-component-anatomy-item selector=":host" heading="Container">
    Places the buttons side by side with consistent spacing, and wraps them when there is not enough room.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-button" heading="Button">
    An action in the group. A button bar can hold any number of buttons.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Alignment

Use the `align` attribute to control how buttons are distributed along the horizontal axis.

Start
: Buttons are aligned to the left (default).

Center
: Buttons are centered in the bar.

End
: Buttons are aligned to the right.

Space between
: Buttons are spread across the full width with space between them.

```html {.example .justify-stretch .vertical}
<sl-button-bar>
  <sl-button>Edit</sl-button>
  <sl-button>Duplicate</sl-button>
  <sl-button>Delete</sl-button>
</sl-button-bar>
<sl-button-bar align="center">
  <sl-button>Edit</sl-button>
  <sl-button>Duplicate</sl-button>
  <sl-button>Delete</sl-button>
</sl-button-bar>
<sl-button-bar align="end">
  <sl-button>Edit</sl-button>
  <sl-button>Duplicate</sl-button>
  <sl-button>Delete</sl-button>
</sl-button-bar>
<sl-button-bar align="space-between">
  <sl-button>Edit</sl-button>
  <sl-button>Duplicate</sl-button>
  <sl-button>Delete</sl-button>
</sl-button-bar>
```

### Reverse

Use the `reverse` attribute to reverse the visual order of the buttons. This is useful when you want a primary action to appear on the right but still be first in the DOM order for accessibility.

```html {.example .justify-stretch}
<sl-button-bar align="end" reverse>
  <sl-button variant="primary">Save</sl-button>
  <sl-button fill="ghost">Cancel</sl-button>
</sl-button-bar>
```

### Size

Use the `size` attribute to set the size of all buttons in the bar at once, instead of setting it individually on each button.

```html {.example .justify-stretch .vertical}
<sl-button-bar size="sm">
  <sl-button>Edit</sl-button>
  <sl-button>Duplicate</sl-button>
  <sl-button>Delete</sl-button>
</sl-button-bar>
<sl-button-bar size="md">
  <sl-button>Edit</sl-button>
  <sl-button>Duplicate</sl-button>
  <sl-button>Delete</sl-button>
</sl-button-bar>
<sl-button-bar size="lg">
  <sl-button>Edit</sl-button>
  <sl-button>Duplicate</sl-button>
  <sl-button>Delete</sl-button>
</sl-button-bar>
```

### Fill

Use the `fill` attribute to set the fill of all buttons in the bar at once.

```html {.example .vertical}
<sl-button-bar fill="solid">
  <sl-button>Edit</sl-button>
  <sl-button>Duplicate</sl-button>
  <sl-button>Delete</sl-button>
</sl-button-bar>
<sl-button-bar fill="outline">
  <sl-button>Edit</sl-button>
  <sl-button>Duplicate</sl-button>
  <sl-button>Delete</sl-button>
</sl-button-bar>
<sl-button-bar fill="ghost">
  <sl-button>Edit</sl-button>
  <sl-button>Duplicate</sl-button>
  <sl-button>Delete</sl-button>
</sl-button-bar>
```

### Variant

Use the `variant` attribute to set the variant of all buttons in the bar at once.

```html {.example .justify-stretch}
<sl-button-bar align="end" reverse variant="primary">
  <sl-button>Save</sl-button>
  <sl-button fill="ghost">Cancel</sl-button>
</sl-button-bar>
```

### Wrapping

When there is not enough horizontal space, buttons automatically wrap to the next line.

```html {.example}
<sl-button-bar>
  <sl-button>Edit</sl-button>
  <sl-button>Duplicate</sl-button>
  <sl-button>Move</sl-button>
  <sl-button>Rename</sl-button>
  <sl-button>Share</sl-button>
  <sl-button>Download</sl-button>
  <sl-button>Print</sl-button>
  <sl-button>Archive</sl-button>
  <sl-button>Export</sl-button>
  <sl-button>Import</sl-button>
  <sl-button>Restore</sl-button>
  <sl-button>Delete</sl-button>
</sl-button-bar>
```

### Icon only

When all slotted buttons are icon-only ghost buttons, the button bar automatically reduces the gap between them.

```html {.example}
<sl-button-bar fill="ghost">
  <sl-button tooltip="Home">
    <sl-icon name="home-blank"></sl-icon>
  </sl-button>
  <sl-button tooltip="Pinata">
    <sl-icon name="pinata"></sl-icon>
  </sl-button>
  <sl-button tooltip="Smile">
    <sl-icon name="face-smile"></sl-icon>
  </sl-button>
</sl-button-bar>
```

## Accessibility

The button bar is a layout component: it has no ARIA role, so ARIA attributes on the bar itself are not interpreted by assistive technologies.
Each button keeps its own semantics and stays in the tab order, so users move between the buttons with Tab.

Make sure every button has an accessible name, especially icon-only buttons, which need a `tooltip` or an `aria-label`. See [Button](/components/actions/button#accessibility).

The `reverse` attribute only changes the visual order. Keyboard and screen reader users follow the DOM order, so put the buttons in the order in which they should be read.
