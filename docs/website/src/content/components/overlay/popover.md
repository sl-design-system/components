---
title: Popover
description: A floating overlay that appears on top of other elements.
layout: component
eleventyNavigation:
  key: Popover
  parent: Overlay
---

`<sl-popover>` is a lightweight container, anchored to an element, that appears on top of other
content to show extra information or actions about that element.

```html {.example .show-source}
<sl-button id="popover-trigger">Toggle popover</sl-button>

<sl-popover anchor="popover-trigger" position="bottom">
  <header>Hello! I am a popover.</header>
  <p>I can hold text, actions, or other rich content.</p>
</sl-popover>

<script type="module">
  const button = document.getElementById('popover-trigger');
  const popover = button.nextElementSibling;

  button.addEventListener('click', () => popover.togglePopover());
</script>
```

## Usage

Use a popover to give more context or detailed information about an element, or to offer actions
related to it, such as the details of an assignment next to its title. Unlike a
[dialog](/components/overlay/dialog) it is non-modal: the rest of the page stays interactive.

- For a brief tip or hint, use a [tooltip](/components/overlay/tooltip) instead. A popover goes
  beyond a hint: it can have a header, several lines of text, and buttons or other interactive
  elements.
- Keep the content concise. When it becomes long or holds many interactions, switch to a
  [dialog](/components/overlay/dialog) or a separate page.

Anchor the popover to a trigger with the `anchor` attribute (the trigger's `id`), and control its
placement with `position`. The popover is built on the native
[Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API), so you toggle it by
calling `togglePopover()` (or `showPopover()` / `hidePopover()`). It closes when the user presses
Escape or clicks outside it.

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
`bottom` (the default) and `left`, each side also has `-start` and `-end` variants. When there is
not enough room, the popover moves to another side.

```html {.example .show-source}
<sl-button id="popover-position-trigger">Toggle popover</sl-button>

<sl-popover anchor="popover-position-trigger" position="right-start">
  This popover opens to the right of the button.
</sl-popover>

<script type="module">
  const button = document.getElementById('popover-position-trigger');
  const popover = button.nextElementSibling;

  button.addEventListener('click', () => popover.togglePopover());
</script>
```

### Rich content

Because the popover is non-modal and accepts any markup, you can include headings, paragraphs and
interactive controls such as buttons. Label the popover with its heading, and use `autofocus` to
move focus into it when it opens; see [Accessibility](#accessibility).

```html {.example .show-source}
<sl-button id="popover-rich-trigger">Show filters</sl-button>

<sl-popover anchor="popover-rich-trigger" aria-labelledby="popover-rich-heading">
  <header id="popover-rich-heading" style="font: var(--sl-text-heading-sm);">Filters</header>
  <p>Refine the results shown in the list.</p>
  <sl-button autofocus variant="primary">Apply</sl-button>
</sl-popover>

<script type="module">
  const button = document.getElementById('popover-rich-trigger');
  const popover = button.nextElementSibling;

  button.addEventListener('click', () => popover.togglePopover());
</script>
```

## Accessibility

The popover tells screen readers whether it is open, with `aria-expanded` on its anchor, and links
the anchor to the popover with `aria-details`. Escape closes the popover without closing a dialog it
is in. When it closes while focus is inside it, the browser moves focus back to the element that had
focus before, usually the anchor.

Screen reader support for popovers varies, so only use one when there is genuinely no room on the
page, and test it well:

- Open the popover from a button, so keyboard and screen reader users can open it too.
- Place the popover directly after the element that opens it in the markup, so it comes next in
  the reading order and Tab moves from the button into the popover. Not every screen reader lets
  users jump to the popover through `aria-details`.
- When the popover holds only plain text and its anchor is an `<sl-button>`, the popover becomes
  the button's description while it is open, so screen readers read it out. For a long text, add
  `no-describedby` and let users navigate to the text themselves.
- Give a popover with a heading an accessible name with `aria-labelledby`, pointing at the `id` of
  that heading.
- Focus doesn't move into the popover by itself. Add `autofocus` to the first control in the
  popover to move focus there when it opens.
