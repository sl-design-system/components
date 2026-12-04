---
title: Drawer
description: A panel that slides in from the side of the screen.
layout: component
eleventyNavigation:
  key: Drawer
  parent: Overlay
---

`<sl-drawer>` is a panel that slides in from the edge of the screen, on top of the page, for
secondary content such as filters, details or settings.

```html {.example .show-source}
<sl-button id="drawer-open">Show drawer</sl-button>

<sl-drawer>
  <h2 slot="title">More information</h2>
  <p>The content of the drawer goes here.</p>
</sl-drawer>

<script type="module">
  const button = document.getElementById('drawer-open');
  const drawer = button.nextElementSibling;

  button.addEventListener('click', () => drawer.showModal());
</script>
```

## Usage

Use a drawer for secondary content or tasks that benefit from more room than a
[dialog](/components/overlay/dialog), while keeping the user in context. Like a dialog, the drawer
is modal: the page behind it can't be used until the drawer is closed.

Put a heading in the `title` slot and the panel content in the default slot. Buttons in the
`actions` slot appear in the header, next to the close button.

Open the drawer by calling `showModal()` on it, and close it with `close()`. The drawer always has
a close button in its header, and you can add the `sl-dialog-close` attribute to a button in the
drawer to close it when it is clicked. Users can also close the drawer with the Escape key or by
clicking the backdrop.

### Anatomy

<style>
  /* Show this closed drawer inline in the page, instead of in the top layer. */
  #anatomy-drawer::part(dialog) {
    block-size: auto;
    display: flex;
    inline-size: 360px;
    max-inline-size: 100%;
    position: static;
    transform: none;
  }
</style>

<doc-component-anatomy>
  <sl-drawer id="anatomy-drawer" style="display: block;">
    <h2 slot="title">Filters</h2>
    <sl-button slot="actions" fill="ghost">Reset</sl-button>
    <p>Narrow down the results by subject, year and status.</p>
  </sl-drawer>
  <doc-component-anatomy-item selector="sl-button[sl-dialog-close]" heading="Close button">
    Closes the drawer and returns the user to the page.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="[slot='actions']" heading="Actions" optional>
    Buttons for actions on the content of the drawer.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="[slot='title']" heading="Title">
    Tells users what the drawer is about.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="p" heading="Content">
    The information or controls the drawer holds.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(dialog)" heading="Container">
    The panel at the edge of the screen; the page behind it is blurred while the drawer is open.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Attachment

Use the `attachment` attribute to choose which edge the drawer slides in from: `right` (the
default), `left`, `top` or `bottom`.

```html {.example .show-source}
<sl-button id="drawer-left-open">Show drawer on the left</sl-button>

<sl-drawer attachment="left">
  <h2 slot="title">Left drawer</h2>
  <p>This drawer slides in from the left.</p>
</sl-drawer>

<script type="module">
  const button = document.getElementById('drawer-left-open');
  const drawer = button.nextElementSibling;

  button.addEventListener('click', () => drawer.showModal());
</script>
```

### Disable close

By default the drawer can be dismissed with the Escape key or by clicking the backdrop. Add
`disable-close` to require the user to close it with a button.

```html {.example .show-source}
<sl-button id="drawer-disable-close-open">Show drawer</sl-button>

<sl-drawer disable-close>
  <h2 slot="title">Important</h2>
  <p>This drawer can only be closed with a button.</p>
</sl-drawer>

<script type="module">
  const button = document.getElementById('drawer-disable-close-open');
  const drawer = button.nextElementSibling;

  button.addEventListener('click', () => drawer.showModal());
</script>
```

## Accessibility

The drawer uses the native `<dialog>` element, so it behaves like a modal
[dialog](/components/overlay/dialog#accessibility): while it is open, the page behind it is inert
and focus stays inside the drawer. When it opens, focus moves to the close button in its header,
which screen readers announce as "back to page". When it closes, the browser moves focus back to
the element that had focus before, usually the button that opened it. Escape closes the drawer,
unless `disable-close` is set.

What you need to do:

- Always put a heading in the `title` slot. It is the accessible name of the drawer, so screen
  readers announce what the drawer is about when it opens.
- Give icon-only buttons in the `actions` slot an accessible name, for example with `aria-label`.
