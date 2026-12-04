---
title: Tooltip
description: Shows a short label when hovering over or focusing an element.
layout: component
eleventyNavigation:
  key: Tooltip
  parent: Overlay
---

`<sl-tooltip>` shows a short hint when the user hovers over or focuses an element, such as the
name of an icon-only button.

```html {.example .show-source}
<sl-button id="tooltip-intro" variant="primary">Publish</sl-button>
<sl-tooltip for="tooltip-intro" type="description">Makes the page visible to everyone</sl-tooltip>
```

## Usage

Use a tooltip for short, supplementary information, such as:

- the name of an icon-only button;
- a brief explanation of an unfamiliar term, abbreviation or jargon;
- the full text of a title that is truncated.

Because a tooltip only appears on hover or focus, users can easily miss it:

- Never put essential or critical information in a tooltip, and never put interactive content in
  it; use a [popover](/components/overlay/popover) for that.
- Tooltips rely on hovering, which doesn't work well on touch screens. Make sure the interface can
  be used without them.
- A tooltip should not block the user from doing other things on the screen.

Place the tooltip as a sibling of the element it belongs to, not inside it, and point its `for`
attribute at that element's `id`. The tooltip looks up the `id` in its own document or shadow
root, so both need to be in the same one.

The tooltip appears above its element and flips below it when there is no room. Since it is
positioned with [CSS anchor positioning](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_anchor_positioning),
you change that with CSS, for example `position-area: right`, and limit its width with
`max-inline-size`. Browsers without CSS anchor positioning need the CSS Anchor Positioning polyfill.

### Anatomy

<style>
  /* Show this closed tooltip inline, instead of in the top layer. */
  #anatomy-tooltip {
    display: flex;
    inset: auto;
    justify-content: center;
    opacity: 1;
    position: relative;
  }
</style>

<doc-component-anatomy>
  <sl-tooltip id="anatomy-tooltip"><span>Saves your changes</span></sl-tooltip>
  <doc-component-anatomy-item selector="span" heading="Text">
    A short, supplementary hint.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item heading="Container">
    Sets the text apart from the page with a dark background.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Label

By default the tooltip is the accessible name of its element. Use this for an icon-only button.

```html {.example .show-source}
<sl-button id="tooltip-label" fill="outline">
  <sl-icon name="far-gear"></sl-icon>
</sl-button>
<sl-tooltip for="tooltip-label">Settings</sl-tooltip>
```

### Description

Set `type="description"` when the element already has a label and the tooltip adds extra
information.

```html {.example .show-source}
<sl-button id="tooltip-description">Archive</sl-button>
<sl-tooltip for="tooltip-description" type="description">Archived items are hidden from the list</sl-tooltip>
```

### Position

The tooltip appears above its element. To place it elsewhere, set the `position-area` CSS property
to `top`, `right`, `bottom` or `left`.

```html {.example .show-source .horizontal}
<sl-button id="tooltip-right">Right</sl-button>
<sl-tooltip for="tooltip-right" type="description" style="position-area: right;">Tooltip on the right</sl-tooltip>

<sl-button id="tooltip-bottom">Bottom</sl-button>
<sl-tooltip for="tooltip-bottom" type="description" style="position-area: bottom;">Tooltip below</sl-tooltip>
```

### Shared tooltip

To use one tooltip for several elements, list their `id`s in `for`, separated by spaces. The
tooltip appears next to whichever element the user interacts with.

```html {.example .show-source}
<sl-button-bar>
  <sl-button id="tooltip-copy">Copy</sl-button>
  <sl-button id="tooltip-cut">Cut</sl-button>
  <sl-button id="tooltip-paste">Paste</sl-button>
</sl-button-bar>
<sl-tooltip for="tooltip-copy tooltip-cut tooltip-paste" type="description">Works on the current selection</sl-tooltip>
```

### Trigger

By default the tooltip shows on hover and keyboard focus. Use `trigger` to change that; it takes a
space-separated list of `hover`, `focus` and `click`. Use `manual` to only show the tooltip from
code, by setting its `open` property.

```html {.example .show-source}
<sl-button id="tooltip-click">Click me</sl-button>
<sl-tooltip for="tooltip-click" trigger="click" type="description">Click the button again to dismiss me</sl-tooltip>
```

To check whether a tooltip is showing, use `tooltip.matches(':popover-open')` rather than the `open`
property, which doesn't reflect a tooltip opened by one of its triggers.

Hovering shows the tooltip after a short delay, so tooltips don't flash by as the pointer moves
across the screen. The delays are static properties, so changing them applies to every tooltip:

```js
import { Tooltip } from '@sl-design-system/tooltip';

Tooltip.hoverShowDelay = 150; // default, in milliseconds
Tooltip.hoverHideDelay = 0; // default, in milliseconds
```

### Disabled

Use `disabled` to stop a tooltip from showing. Screen readers no longer announce a disabled
tooltip either; see [Accessibility](#accessibility).

```html {.example .show-source}
<sl-button id="tooltip-disabled">Hover me</sl-button>
<sl-tooltip for="tooltip-disabled" type="description" disabled>You won't see me</sl-tooltip>
```

## Accessibility

The tooltip has the `tooltip` role and links itself to its element: use `type` to choose how screen
readers relate the two. The tooltip sets up this relation itself, so you don't add
`aria-labelledby` or `aria-describedby` to the element (and you won't see those attributes when you
inspect it):

`label`
: The default. The tooltip is the element's accessible name, for example for an icon-only button.

`description`
: The tooltip is the element's accessible description, for an element that already has a label.

Screen readers read the tooltip as part of its element, so they don't announce it a second time when
it appears. Focus never moves into the tooltip. Users can move the pointer from the element onto the
tooltip without it closing, and hide it with Escape, so it never blocks what is underneath.

What you need to do:

- Only add a tooltip to an element that can get focus, such as a button or link, so keyboard users
  can see it too. To explain something that can't get focus, add a button with an information icon
  that shows the tooltip, or use an [infotip](/components/utilities/infotip).
- Use `type="description"` for an element with visible text. As a label, the tooltip would replace
  that text as the element's name, so voice control users could no longer use what they see.
- Keep the tooltip to plain text. Screen readers read it as one string, so links, lists and other
  markup in it are lost.
- A disabled tooltip drops its relation with its element. Make sure an element that relies on the
  tooltip for its accessible name has another name when you disable the tooltip.

### Keyboard interactions

| Key    | What it does                                                                                                                            |
| ------ | --------------------------------------------------------------------------------------------------------------------------------------- |
| Tab    | Shows the tooltip when its element gets focus, and hides it when focus moves on. Focus from a mouse click or from code doesn't show it. |
| Escape | Hides the tooltip while it is showing.                                                                                                  |
