---
title: Paginator
description: Lets the user move between the pages of a long list.
layout: component
eleventyNavigation:
  key: Paginator
  parent: Navigation
---

```html {.example .show-source}
<sl-paginator total-items="200" page-size="10" page="0"></sl-paginator>
```

## Usage

`<sl-paginator>` splits a large list of items across multiple pages and lets the user move between
them. It comes with two companion components: `<sl-paginator-status>`, which shows a "showing X–Y of
Z" summary, and `<sl-paginator-page-size>`, which lets the user change how many items appear per
page.

Configure the paginator with the total number of items (`total-items`), the page size (`page-size`)
and the current page (`page`, zero-based).

The paginator emits an `sl-page-change` event with the new page index whenever the user navigates.

### Anatomy

<doc-component-anatomy>
  <sl-paginator total-items="200" page-size="10" page="1" style="inline-size: 480px;"></sl-paginator>
  <doc-component-anatomy-item selector=".nav" heading="Previous button">
    Goes back one page.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=".page:not(.current)" heading="Page">
    Jumps directly to that page.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=".current" heading="Current page">
    Highlights the page the user is on.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-menu-button" heading="Overflow menu" optional>
    Lists the pages that don't fit, when there are too many to show.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=".nav:last-of-type" heading="Next button">
    Goes forward one page.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Basic

```html {.example .show-source}
<sl-paginator total-items="200" page-size="10" page="1"></sl-paginator>
```

### Status

`<sl-paginator-status>` shows which items are currently visible.

```html {.example .show-source}
<sl-paginator-status total-items="200" page-size="10" page="1"></sl-paginator-status>
```

### Page size selector

`<sl-paginator-page-size>` lets the user choose the page size from a list. It emits an
`sl-page-size-change` event.

```html {.example .show-source}
<sl-paginator-page-size page-size="10" page-sizes="[5, 10, 15]"></sl-paginator-page-size>
```

### Putting it together

In a real application you wire the three components together so changing the page or page size keeps
them in sync.

```html
<section style="display: flex; align-items: center; justify-content: space-between; gap: 1rem;">
  <sl-paginator-status total-items="200" page-size="10"></sl-paginator-status>
  <sl-paginator total-items="200" page-size="10"></sl-paginator>
  <sl-paginator-page-size page-size="10" page-sizes="[5, 10, 15]"></sl-paginator-page-size>
</section>

<script type="module">
  const paginator = document.querySelector('sl-paginator');
  const status = document.querySelector('sl-paginator-status');
  const pageSize = document.querySelector('sl-paginator-page-size');

  paginator.addEventListener('sl-page-change', event => {
    status.page = event.detail;
  });

  pageSize.addEventListener('sl-page-size-change', event => {
    paginator.page = 0;
    paginator.pageSize = status.pageSize = event.detail;
  });
</script>
```

## API

See the API reference for [`sl-paginator`](/api-reference/sl-paginator),
[`sl-paginator-status`](/api-reference/sl-paginator-status) and
[`sl-paginator-page-size`](/api-reference/sl-paginator-page-size).
