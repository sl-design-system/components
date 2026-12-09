---
title: Styling
layout: docs
eleventyNavigation:
  key: Grid styling
  title: Styling
  parent: Grid
  order: 10
topic:
  icon: paintbrush
  summary: Borders, stripes and custom cell parts.
---

The grid offers several attributes and CSS parts to adjust its appearance.

## Borders and stripes

- **`no-border`** — removes the outer border around the grid.
- **`no-row-border`** — removes the borders between rows.
- **`striped`** — gives rows alternating background colors for easier scanning.
- **`column-divider`** — shows a divider between the columns.

```html
<sl-grid no-border>…</sl-grid>
<sl-grid no-row-border>…</sl-grid>
<sl-grid striped>…</sl-grid>
<sl-grid column-divider>…</sl-grid>
```

Row borders help users follow an entry across the grid; remove them only for a lighter look in a
small grid. Add column dividers when they make adjacent fields easier to tell apart. Stripes help
users scan long or wide grids, but add visual weight, so use them only when they support the content.
Do not rely on stripes or other colors alone to convey meaning.

## Custom cell parts

Give a column a `parts` value to add CSS parts to its cells, then target them with `::part()`. A
`parts` function lets you apply parts conditionally based on the row data.

```html
<sl-grid>
  <sl-grid-column path="status" header="Status" parts="status"></sl-grid-column>
</sl-grid>

<style>
  sl-grid::part(status) {
    font-weight: var(--sl-text-typeset-fontWeight-semibold);
  }
</style>
```

You can also style whole rows by setting the grid's `itemParts` property to a function that returns
part names per row.
