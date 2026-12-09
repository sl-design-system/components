---
title: Pagination
layout: docs
eleventyNavigation:
  key: Grid pagination
  title: Pagination
  parent: Grid
  order: 7
topic:
  icon: book-open-cover
  summary: Split the rows across pages.
---

For large data sets you can split the rows across pages and pair the grid with a
[paginator](/components/navigation/paginator). Drive both from the same `ArrayListDataSource` with the
`pagination` option: the data source knows the page size and current page, the grid renders the
current page, and the paginator changes the page.

## Paginated grid

```html {.example .show-source .vertical .justify-stretch}
<sl-grid id="pagination-example">
  <sl-grid-column path="studentNumber" header="Nr." grow="0"></sl-grid-column>
  <sl-grid-column path="fullName" header="Student"></sl-grid-column>
</sl-grid>
<sl-paginator id="pagination-example-paginator"></sl-paginator>

<script type="module">
  import { ArrayListDataSource } from '@sl-design-system/data-source';

  const names = ['Ada Lovelace', 'Alan Turing', 'Grace Hopper', 'Katherine Johnson', 'Margaret Hamilton'],
    students = Array.from({ length: 23 }, (_, i) => ({
      studentNumber: 1001 + i,
      fullName: names[i % names.length]
    }));

  const dataSource = new ArrayListDataSource(students, { pagination: true, pageSize: 5 });

  document.querySelector('#pagination-example').dataSource = dataSource;
  document.querySelector('#pagination-example-paginator').dataSource = dataSource;
</script>
```

The data source paginates the rows, so the grid only renders the items for the current page. Add
`<sl-paginator-status>` and `<sl-paginator-page-size>` with the same data source to show the range of
rows and let users change the page size; see the [paginator](/components/navigation/paginator).

::: info
Do not combine pagination with [grouping](/components/grid/grouping): groups can then be split across
pages, which is confusing. Use grouping without pagination.
:::
