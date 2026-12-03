---
title: Sorting
layout: docs
eleventyNavigation:
  key: Grid sorting
  title: Sorting
  parent: Grid
  order: 2
topic:
  icon: arrow-down-arrow-up
  summary: Let users sort the data by column.
---

To let users sort the data, use `<sl-grid-sort-column>` instead of `<sl-grid-column>`. This adds a
clickable, sortable header that cycles through ascending, descending and unsorted. Not every column
has to be sortable — mix sort columns with regular ones as needed.

## Sortable columns

```html
<sl-grid>
  <sl-grid-sort-column path="studentNumber" header="Nr." grow="0"></sl-grid-sort-column>
  <sl-grid-sort-column path="fullName" header="Student"></sl-grid-sort-column>
  <sl-grid-column path="email" header="Email"></sl-grid-column>
</sl-grid>
```

When you set the data with the `items` property, the grid sorts it for you. For server-side or
otherwise managed data, provide a `dataSource` instead and the grid will ask it to sort.

```html
<sl-grid></sl-grid>

<script type="module">
  import { ArrayListDataSource } from '@sl-design-system/data-source';

  const grid = document.querySelector('sl-grid');
  grid.dataSource = new ArrayListDataSource(students);
</script>
```

## Accessibility

The sort button in the header of a sort column is named after the action it takes next, such as "Sort
ascending by Student", "Sort descending by Student" or "Remove sorting for Student". The grid marks
the sorted column with `aria-sort`, and announces the change after a click, such as "Student sorting
ascending".

The names and announcements use the column's header text. Keep that text meaningful; when the header
contains other elements, such as a tooltip or a menu button, their text is left out.
