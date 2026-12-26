---
title: Drawer accessibility
tags: accessibility
eleventyNavigation:
  parent: Drawer
  key: DrawerAccessibility
---
<section>

## Keyboard interactions

<div class="ds-table-wrapper">

| Command | Description |
|---------|-------------|
| `Tab` | Moves focus to the next focusable element. In a modal drawer, focus does not move to the page behind it. |
| `Shift + Tab` | Moves focus to the previous focusable element. |
| `Escape` | Closes the drawer, unless it has `closedby="none"`. |

{.ds-table .ds-table-align-top}

</div>

</section>

<section>

## Focus

When the drawer opens, focus moves to the drawer itself, so screen readers announce its name. When it closes, focus returns to the element that had it before, unless the user has already moved it to another element on the page.

</section>

<section>

## WAI-ARIA

{{ 'aria-attributes' | recurringText }}

<div class="ds-table-wrapper">

| Attribute | Value | Description |
|-----------|-------|-------------|
| `role` | `dialog` | The drawer is a `<dialog>` element. |
| `aria-labelledby` | Heading | The element in the `heading` slot is the name of the drawer. Always add one, preferably a heading element. |
| `aria-modal` | `true` or `false` | Whether the drawer blocks the rest of the page, which is the case with `lock-scroll` and without `hide-backdrop`. The rest of the page is `inert` then. |

{.ds-table .ds-table-align-top}

</div>

</section>

<section>

## Motion

The drawer does not animate for users who prefer reduced motion.

</section>
