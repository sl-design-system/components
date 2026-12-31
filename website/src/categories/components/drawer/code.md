---
title: Drawer code
tags: code
APIdescription: "Open and close the drawer with the open property, the toggle() method or a button with a command."
eleventyNavigation:
  parent: Drawer
  key: DrawerCode
---
<section>

## Opening and closing

Point `commandfor` of a button at the id of the drawer, and use one of these commands. The button can be anywhere on the page, also in the drawer itself.

<div class="ds-table-wrapper">

| Command | Description |
|---------|-------------|
| `--show-drawer` | Opens the drawer. |
| `--hide-drawer` | Closes the drawer. |
| `--toggle-drawer` | Opens the drawer when it is closed, and closes it when it is open. |

{.ds-table .ds-table-align-top}

</div>

From JavaScript, use the `open` property or the `toggle()` method. The drawer emits `sl-toggle` whenever it opens or closes, with the new state as `detail`. Components inside the drawer, such as an accordion, can emit an `sl-toggle` event that bubbles as well, so check the target.

<div class="ds-code">

  ```js
const drawer = document.querySelector('sl-drawer');

drawer.addEventListener('sl-toggle', event => {
  if (event.target === drawer) {
    console.log(event.detail ? 'open' : 'closed');
  }
});

drawer.toggle(); // or drawer.open = true
  ```

</div>

</section>

<section>

## Size and position

The drawer is as wide as its content, up to 60% of the viewport. Set `--sl-drawer-size` for a fixed size and `--sl-drawer-max-size` for another maximum. With a `block-*` placement, these are the height.

To place the drawer below an element, such as a page header, anchor the `dialog` part to it. Leave out mobile, where the drawer covers the screen.

<div class="ds-code">

  ```css
#header {
  anchor-name: --header;
}

@media (width > 600px) {
  sl-drawer::part(dialog) {
    inset-block-start: anchor(bottom);
    position-anchor: --header;
  }
}
  ```

</div>

</section>

<section>

## Design tokens

The drawer has no tokens of its own; it uses these tokens of the theme.

<div class="ds-table-wrapper" tabindex="0" role="region" aria-label="Design tokens table">

| Element | Property | Token |
|---------|----------|-------|
| Sheet | Background | `--sl-elevation-surface-raised-default` |
| Sheet | Shadow | `--sl-elevation-shadow-overflow`, `--sl-elevation-shadow-overlay` |
| Sheet | Border | `--sl-size-borderWidth-default`, `--sl-color-border-plain` |
| Sheet | Corner radius on mobile | `--sl-size-200` |
| Sheet | Animation duration | `--sl-animation-duration-slow` |
| Backdrop | Background | `--sl-color-blanket-plain` |
| Heading | Color | `--sl-color-foreground-bold` |
| Heading | Font weight | `--sl-text-new-typeset-fontWeight-semiBold` |
| Body | Color | `--sl-color-foreground-plain` |
| Header, body, footer | Padding | `--sl-size-100`, `--sl-size-200` |
| Footer | Border | `--sl-size-borderWidth-subtle`, `--sl-color-border-plain` |
| Drag handle | Color | `--sl-color-border-bold` |
| Drag handle | Size | `--sl-size-050`, `--sl-size-450` |

{.ds-table .ds-table-align-top}

</div>

</section>

<section>

## Browser support

Browsers without support for these features need a polyfill, see [add polyfills](/categories/getting-started/developers/#add-polyfills):

- `invokers-polyfill`, to open and close the drawer with `command` and `commandfor`.
- `dialog-closedby-polyfill`, to close the drawer by pressing `Escape` or clicking outside it.
- `@af-utils/scrollend-polyfill`, to close the drawer by dragging it down on mobile.

</section>

<ds-install-info link-in-navigation package="drawer"></ds-install-info>
{% include "../component-table.njk" %}
