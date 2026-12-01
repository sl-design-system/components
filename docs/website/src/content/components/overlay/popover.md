---
title: Popover
description: A floating overlay that appears on top of other elements.
layout: component
eleventyNavigation:
  key: Popover
  parent: Overlay
---

```html
<sl-button id="trigger">Toggle popover</sl-button>

<sl-popover anchor="trigger" position="bottom">
  <header>Hello! I am a popover.</header>
  <p>I can hold text, actions, or other rich content.</p>
</sl-popover>

<script type="module">
  const button = document.getElementById('trigger');
  const popover = button.nextElementSibling;

  button.addEventListener('click', () => popover.togglePopover());
</script>
```

## Usage

`<sl-popover>` is a lightweight, anchored container that appears on top of other content to show
extra information or actions. Unlike a [dialog](/components/overlay/dialog) it is non-modal: the rest
of the page stays interactive. Unlike a [tooltip](/components/overlay/tooltip) it can contain rich,
interactive content.

Anchor the popover to a trigger with the `anchor` attribute (the trigger's `id`), and control its
placement with `position`.

The popover is built on the native [Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API),
so you toggle it by calling `togglePopover()` (or `showPopover()` / `hidePopover()`).

### Anatomy

<style>
  /* Show this closed popover inline next to its button, instead of in the top layer. */
  #anatomy-popover {
    display: block;
    inset: auto;
    max-inline-size: 240px;
    opacity: 1;
    position: relative;
  }

  /* Center the arrow vertically; normally the popover positions it when it opens. */
  #anatomy-popover::part(arrow) {
    inset-block-start: calc(50% - var(--_arrow-block-size) / 2);
  }
</style>

<doc-component-anatomy>
  <div style="align-items: center; display: flex; gap: 12px;">
    <sl-button>Toggle popover</sl-button>
    <sl-popover id="anatomy-popover" actual-placement="right">
      <p style="margin: 0;">I can hold text, actions, or other rich content.</p>
    </sl-popover>
  </div>
  <doc-component-anatomy-item selector="sl-button" heading="Anchor">
    The element the popover belongs to, usually the button that opens it.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="[part='arrow']" heading="Arrow">
    Points at the anchor, so it's clear what the popover belongs to.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-popover p" heading="Content">
    Extra information or actions; it can be rich and interactive.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-popover" heading="Container">
    Raises the content above the page, with a border and shadow.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Position

Use the `position` attribute to place the popover relative to its anchor. Besides `top`, `right`,
`bottom` and `left`, each side also has `-start` and `-end` variants.

```html
<sl-popover anchor="trigger" position="right-start">…</sl-popover>
```

### Rich content

Because the popover is non-modal and accepts any markup, you can include headings, paragraphs and
interactive controls such as buttons.

```html
<sl-popover anchor="trigger" position="bottom">
  <header style="font: var(--sl-text-heading-sm);">Filters</header>
  <p>Refine the results shown in the list.</p>
  <sl-button variant="primary">Apply</sl-button>
</sl-popover>
```

## API

See the [API reference](/api-reference/sl-popover) for all attributes and properties.
