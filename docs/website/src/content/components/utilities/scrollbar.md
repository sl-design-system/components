---
title: Scrollbar
description: A custom scrollbar, for when the native one won’t do.
layout: component
eleventyNavigation:
  key: Scrollbar
  parent: Utilities
---

```html {.example .show-source}
<div id="scroller" style="block-size: 100px; overflow: auto; scrollbar-width: none;">
  <div style="inline-size: 400%; block-size: 100px;">…wide content…</div>
</div>
<sl-scrollbar scroller="scroller"></sl-scrollbar>
```

## Usage

`<sl-scrollbar>` renders a custom, themable scrollbar that controls a separate scrolling container.
It is intended for components that need a scrollbar that looks consistent across browsers and
platforms, such as the grid.

::: info
When in doubt, **always** prefer the native scrollbar. Only reach for `<sl-scrollbar>` when you
specifically need a custom one.
:::

Point the scrollbar at the scroll container using the `scroller` attribute, which takes the `id` of
the element to control. The container itself usually hides its native scrollbar with
`scrollbar-width: none`.

## Examples

### Horizontal

By default the scrollbar is horizontal. Drag the thumb to scroll the linked container.

```html {.example .show-source}
<div id="scrollbar-h" style="inline-size: 400px; block-size: 100px; overflow: auto; scrollbar-width: none;">
  <div style="inline-size: 1200px; block-size: 100px; background: linear-gradient(to right, var(--sl-color-background-accent-blue-bold), var(--sl-color-background-accent-purple-bold));"></div>
</div>
<sl-scrollbar scroller="scrollbar-h" style="inline-size: 400px;"></sl-scrollbar>
```

### Vertical

Add the `vertical` attribute for a vertical scrollbar, and place it alongside a vertically
scrolling container.

```html
<div style="display: flex; gap: 0.5rem; block-size: 150px;">
  <div id="scroller" style="inline-size: 200px; overflow: auto; scrollbar-width: none;">
    <div style="block-size: 600px;">…tall content…</div>
  </div>
  <sl-scrollbar vertical scroller="scroller"></sl-scrollbar>
</div>
```

## Accessibility

`<sl-scrollbar>` only works with a mouse or touch: you drag its thumb or click its track. It has no
role, cannot be focused and does not respond to the keyboard, and screen readers ignore it. That is
one more reason to prefer the native scrollbar.

Keyboard and screen reader users scroll the container itself, so make sure they can:

- make the scroll container reachable with the keyboard; if it contains nothing focusable, give it
  `tabindex="0"`, `role="region"` and an `aria-label`, so arrow keys and Page Up/Down scroll it;
- keep the container scrollable when you hide its native scrollbar: use `scrollbar-width: none`,
  not `overflow: hidden`.

## API

See the [API reference](/api-reference/sl-scrollbar) for all attributes and properties.
