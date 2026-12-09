---
title: Scrolling
layout: docs
eleventyNavigation:
  key: Grid scrolling
  title: Scrolling
  parent: Grid
  order: 8
topic:
  icon: arrows-up-down
  summary: Make the grid body scroll within a fixed height.
---

By default the grid grows to fit all of its rows. To keep the header visible and let the body scroll
within a fixed area, give the grid a `block-size` and `overflow-y: auto` with CSS. The column headers stay sticky at the top
while the rows scroll.

## Scrollable grid

```html
<sl-grid style="block-size: 400px; overflow-y: auto;">
  <sl-grid-column path="studentNumber" header="Nr." grow="0"></sl-grid-column>
  <sl-grid-column path="fullName" header="Student"></sl-grid-column>
  <sl-grid-column path="email" header="Email"></sl-grid-column>
</sl-grid>
```

The grid is also virtualized: it only renders the rows that are currently visible, so it stays
performant even with very large data sets. Combined with a `FetchListDataSource`, it loads more rows
as the user scrolls and shows placeholder rows while they load, without losing the user's position;
see [Basics](/components/grid/basics#fetching-data-from-a-server).

When the columns need more space than is available, let the grid scroll horizontally rather than
squeezing every column until its values are hard to read. Longer grids can also just continue down
the page.

## Sticky columns

Add the `sticky` attribute to a column to keep it pinned while the grid scrolls horizontally. This
only works for columns at the start or the end of the grid, not for columns in the middle.

```html
<sl-grid-column path="fullName" header="Student" sticky></sl-grid-column>
```

Make the column that identifies an entry sticky, so users know which entry they are looking at while
they scroll. Make a selection column sticky too, so its checkboxes stay available.
