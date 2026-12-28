---
title: Drawer usage
tags: usage
eleventyNavigation:
  parent: Drawer
  key: DrawerUsage
---
<section class="no-heading">

<div class="ds-example">

<sl-button command="--toggle-drawer" commandfor="drawer-usage">Show notifications</sl-button>
<sl-drawer id="drawer-usage" style="--sl-drawer-size: 360px">
  <h2 slot="heading">Notifications</h2>
  <p>You have no new notifications.</p>
</sl-drawer>

</div>

<div class="ds-code">

  ```html
<sl-button command="--toggle-drawer" commandfor="drawer">Show notifications</sl-button>

<sl-drawer id="drawer" style="--sl-drawer-size: 360px">
  <h2 slot="heading">Notifications</h2>
  <p>You have no new notifications.</p>
</sl-drawer>
  ```

</div>

</section>

<section>

## When to use

### Content that supports the page
Use a drawer for content or controls that belong to the current page but do not need to be visible all the time, such as filters, notifications, help or the details of an item.

### Working side by side
By default, the page stays interactive while the drawer is open. That suits controls that change what is on the page, such as the filters of a grid.

</section>

<section>

## When not to use

### Decisions and confirmations
Use a [dialog](/categories/components/dialog/usage) when users must respond before they can continue.

### A small amount of information
Use a [popover](/categories/components/popover/usage) for a short explanation or a few actions that belong to a single element.

### Essential content
Do not hide content that users need to complete their task. Put it on the page instead.

</section>

<section>

## Anatomy

<div class="ds-table-wrapper">

| Item | Name | Description | Optional |
|------|------|-------------|----------|
| 1 | Heading | Describes the content, and is the accessible name of the drawer. | No |
| 2 | Close button | Closes the drawer. | Yes |
| 3 | Body | The content; scrolls when it does not fit. | No |
| 4 | Footer | Holds actions, and stays in place while the body scrolls. | Yes |
| 5 | Backdrop | Covers the page behind a modal drawer. | Yes |
| 6 | Drag handle | Drag it down to close the drawer. Only on mobile. | No |

{.ds-table .ds-table-align-top}

</div>

</section>

<section>

## Placement

The drawer slides in from the end of the screen by default. Use `placement` for another edge: `inline-start`, `inline-end`, `block-start` or `block-end`. The inline placements follow the reading direction.

</section>

<section>

## Modal drawer

Add `lock-scroll` when users should finish what they do in the drawer first. The page behind it does not scroll, is covered by a backdrop and cannot be interacted with. Set `lock-scroll` and `hide-backdrop` before opening the drawer; changing them while it is open has no effect until it opens again.

<div class="ds-example">

<sl-button command="--show-drawer" commandfor="drawer-modal">Edit student</sl-button>
<sl-drawer closedby="none" hide-close-button id="drawer-modal" lock-scroll style="--sl-drawer-size: 360px">
  <h2 slot="heading">Edit student</h2>
  <sl-form-field label="Name">
    <sl-text-field></sl-text-field>
  </sl-form-field>
  <sl-button command="--hide-drawer" commandfor="drawer-modal" slot="buttonbar">Cancel</sl-button>
  <sl-button command="--hide-drawer" commandfor="drawer-modal" slot="buttonbar" variant="primary">Save</sl-button>
</sl-drawer>

</div>

<div class="ds-code">

  ```html
<sl-button command="--show-drawer" commandfor="drawer">Edit student</sl-button>

<sl-drawer closedby="none" hide-close-button id="drawer" lock-scroll style="--sl-drawer-size: 360px">
  <h2 slot="heading">Edit student</h2>
  <sl-form-field label="Name">
    <sl-text-field></sl-text-field>
  </sl-form-field>
  <sl-button command="--hide-drawer" commandfor="drawer" slot="buttonbar">Cancel</sl-button>
  <sl-button command="--hide-drawer" commandfor="drawer" slot="buttonbar" variant="primary">Save</sl-button>
</sl-drawer>
  ```

</div>

</section>

<section>

## Behavior

### Closing
Users can close the drawer with the close button, by pressing `Escape` or by clicking outside it. With `closedby="none"`, `Escape` and clicking outside do nothing; use this only when users could lose their work, and always offer a button that closes the drawer.

### Mobile
On screens of 600px or narrower, the drawer is a bottom sheet, whatever its placement or size. Users can drag it down to close it, also with `closedby="none"`.

</section>
