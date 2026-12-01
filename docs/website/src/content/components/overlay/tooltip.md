---
title: Tooltip
description: Shows a short label when hovering over or focusing an element.
layout: component
eleventyNavigation:
  key: Tooltip
  parent: Overlay
---

```html {.example .show-source}
<sl-button aria-describedby="tip">Hover me</sl-button>
<sl-tooltip id="tip">This is a tooltip</sl-tooltip>
```

## Usage

`<sl-tooltip>` shows a small label when the user hovers over or focuses an element. Use it for short,
supplementary hints. Because tooltips only appear on hover/focus, never put essential information or
interactive content in them.

Associate a tooltip with its trigger by giving the trigger an `aria-describedby` (or, for icon-only
controls, `aria-labelledby`) that matches the tooltip's `id`.

### Anatomy

<style>
  /*
   * Show this closed tooltip inline, instead of in the top layer. As a flex container with centered
   * content, it also centers its arrow horizontally; normally the tooltip positions the arrow when
   * it opens.
   */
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
  <doc-component-anatomy-item selector=".arrow" heading="Arrow">
    Points at the element the tooltip describes.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item heading="Container">
    Sets the text apart from the page with a dark background.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Basic

Hover or focus the button to reveal the tooltip.

```html {.example .show-source}
<sl-button aria-describedby="tip-basic">Hover me</sl-button>
<sl-tooltip id="tip-basic">This is the tooltip message</sl-tooltip>
```

### Positions

Use the `position` attribute to place the tooltip relative to its trigger. Besides `top`, `right`,
`bottom` and `left`, each side also has `-start` and `-end` variants.

```html {.example .show-source .horizontal}
<sl-button aria-describedby="tip-top">Top</sl-button>
<sl-tooltip id="tip-top" position="top">Tooltip on top</sl-tooltip>

<sl-button aria-describedby="tip-right">Right</sl-button>
<sl-tooltip id="tip-right" position="right">Tooltip on the right</sl-tooltip>

<sl-button aria-describedby="tip-bottom">Bottom</sl-button>
<sl-tooltip id="tip-bottom" position="bottom">Tooltip on the bottom</sl-tooltip>

<sl-button aria-describedby="tip-left">Left</sl-button>
<sl-tooltip id="tip-left" position="left">Tooltip on the left</sl-tooltip>
```

### Labelling an icon-only button

For a button with only an icon, use `aria-labelledby` so the tooltip also acts as the button's
accessible name.

```html {.example .show-source}
<sl-button aria-labelledby="tip-icon" fill="outline">
  <sl-icon name="far-gear"></sl-icon>
</sl-button>
<sl-tooltip id="tip-icon" position="top">Settings</sl-tooltip>
```

## API

See the [API reference](/api-reference/sl-tooltip) for all attributes and properties.
