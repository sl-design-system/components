---
title: Paginator
description: Lets the user move between the pages of a long list.
layout: component
eleventyNavigation:
  key: Paginator
  parent: Navigation
---

`<sl-paginator>` splits a long list of items across pages and lets the user move between them.

```html {.example .show-source}
<sl-paginator total-items="200" page-size="10"></sl-paginator>
```

## Usage

Use a paginator when:

- there is too much data to show in one view, and you want to break it into chunks that users can
  scan, compare and keep their place in;
- loading all data at once would be slow or heavy, and you want predictable performance;
- users need explicit control over where they are in a list, such as jumping to a page, returning to
  a page number they remember, or sharing a link to the same set of results.

Don't use a paginator:

- for step-by-step flows such as forms and wizards; use buttons or a progress indicator instead;
- when the content fits comfortably on one page; a single page is simpler.

Configure the paginator with the total number of items (`total-items`), the page size (`page-size`)
and the current page (`page`, zero-based). It emits an `sl-page-change` event with the new page index
whenever the user navigates.

Two companion components complete the pagination:

- `<sl-paginator-status>` shows which items are visible, such as "11 - 20 of 200 items";
- `<sl-paginator-page-size>` lets the user choose how many items appear per page. Changing it
  recalculates the number of pages.

Use them together at the bottom of a data table or list, and keep them in sync (see
[Putting it together](#putting-it-together)), or connect all three to the same data source.

### Anatomy

<doc-component-anatomy>
  <sl-paginator total-items="200" page-size="10" page="1" style="inline-size: 480px;"></sl-paginator>
  <doc-component-anatomy-item selector=".nav" heading="Previous button">
    Goes back one page; disabled on the first page.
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
    Goes forward one page; disabled on the last page.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Status

`<sl-paginator-status>` shows which items are currently visible.

```html {.example .show-source}
<sl-paginator-status total-items="200" page-size="10" page="1"></sl-paginator-status>
```

### Page size

`<sl-paginator-page-size>` lets the user choose the page size from the `page-sizes` list. It emits an
`sl-page-size-change` event.

```html {.example .show-source}
<sl-paginator-page-size page-size="10" page-sizes="[5, 10, 15]"></sl-paginator-page-size>
```

### Item label

Both companions call the items "items" by default. Set the `itemLabel` property to name them after
your content, such as "students".

```html {.example .show-source .vertical}
<sl-paginator-status id="item-label-status" total-items="120" page-size="10"></sl-paginator-status>
<sl-paginator-page-size id="item-label-page-size" page-size="10" page-sizes="[5, 10, 15]"></sl-paginator-page-size>

<script type="module">
  document.querySelector('#item-label-status').itemLabel = 'students';
  document.querySelector('#item-label-page-size').itemLabel = 'Students';
</script>
```

### Putting it together

Wire the three components together, so changing the page or page size keeps them in sync.

```html {.example .show-source}
<section style="display: flex; align-items: center; justify-content: space-between; gap: 1rem;">
  <sl-paginator-status id="together-status" total-items="200" page-size="10"></sl-paginator-status>
  <sl-paginator id="together-paginator" total-items="200" page-size="10"></sl-paginator>
  <sl-paginator-page-size id="together-page-size" page-size="10" page-sizes="[5, 10, 15]"></sl-paginator-page-size>
</section>

<script type="module">
  const paginator = document.querySelector('#together-paginator'),
    status = document.querySelector('#together-status'),
    pageSize = document.querySelector('#together-page-size');

  paginator.addEventListener('sl-page-change', event => {
    status.page = event.detail;
  });

  pageSize.addEventListener('sl-page-size-change', event => {
    paginator.page = status.page = 0;
    paginator.pageSize = status.pageSize = event.detail;
  });
</script>
```

### Data source

Instead of wiring the events yourself, give all three components the same data source by setting their
`dataSource` property. Use an `ArrayListDataSource` for data in memory, or a `FetchListDataSource` to
fetch each page from an API, and enable `pagination`. The components then show the right page and
range, fetch new data when the user navigates, and update when the page size changes. This also
works with a data source-driven component such as `<sl-grid>`; see
[Grid pagination](/components/grid/pagination).

```js
import { FetchListDataSource, FetchListDataSourceError } from '@sl-design-system/data-source';

const dataSource = new FetchListDataSource({
  pageSize: 10,
  pagination: true,
  fetchPage: async ({ page, pageSize }) => {
    const response = await fetch(`/api/students?skip=${page * pageSize}&limit=${pageSize}`);

    if (response.ok) {
      const { items, total } = await response.json();

      return { items, totalItems: total };
    } else {
      throw new FetchListDataSourceError('Failed to fetch data', response);
    }
  }
});

document.querySelector('sl-paginator').dataSource = dataSource;
document.querySelector('sl-paginator-status').dataSource = dataSource;
document.querySelector('sl-paginator-page-size').dataSource = dataSource;
```

### Size

Use the `size` attribute to change the size of the buttons: `sm`, `md` (default) or `lg`. Match it to
the height of related controls, such as table rows or filter fields: `sm` for compact layouts and side
panels, `lg` for large tables or touch-first experiences.

```html {.example .show-source .vertical}
<sl-paginator size="sm" total-items="200" page-size="10"></sl-paginator>
<sl-paginator size="md" total-items="200" page-size="10"></sl-paginator>
<sl-paginator size="lg" total-items="200" page-size="10"></sl-paginator>
```

### Emphasis

Use the `emphasis` attribute to set the visual weight. Use `subtle` (default) when pagination supports
the content, and `bold` when it is a primary navigation element in the user's workflow.

```html {.example .show-source .vertical}
<sl-paginator emphasis="subtle" total-items="200" page-size="10" page="4"></sl-paginator>
<sl-paginator emphasis="bold" total-items="200" page-size="10" page="4"></sl-paginator>
```

### Width

The paginator shows as many page buttons as fit, and moves the rest into overflow menus at the start or
end of the range, keeping its width stable while the user navigates. Use the `width` attribute to set
the maximum: `lg` (default) shows the most pages, then `md` and `sm`. At `xs`, the page buttons are
replaced by a select, which the paginator also switches to when there is very little space.

```html {.example .show-source .vertical}
<sl-paginator width="sm" total-items="200" page-size="10" page="9"></sl-paginator>
<sl-paginator width="xs" total-items="200" page-size="10" page="9"></sl-paginator>
```

## Accessibility

The paginator has the `navigation` role and the accessible name "Pagination". The current page is
marked with `aria-current="page"`, and the previous and next buttons, the overflow menus and the page
select all have accessible names, such as "Go to the next page (3)".

Screen readers announce the new page, such as "Page 3 of 20", when the user moves with the previous
and next buttons. After the user picks a page from an overflow menu, focus moves to that page's
button. `<sl-paginator-status>` announces the new range, such as "Currently showing 21 to 30 of 200
items", when the page, page size or total changes; add it so screen reader users also hear the result
of picking a page or a page size.

What you have to do:

- When a page has more than one paginator, give each a distinct `aria-label`, such as "Students
  pagination".
- When you set `itemLabel`, provide a translation for it, because it is part of the labels and
  announcements.

### Keyboard interactions

| Key                       | Action                                                           |
| ------------------------- | ---------------------------------------------------------------- |
| `Tab` / `Shift+Tab`       | Moves focus through the buttons, overflow menus and page select. |
| `Enter` / `Space`         | Activates the focused button, or opens a menu or the select.     |
| `Arrow Down` / `Arrow Up` | Moves between the pages in an open overflow menu or select.      |
