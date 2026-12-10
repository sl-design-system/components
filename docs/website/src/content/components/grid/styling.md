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

```html {.example .show-source .justify-stretch}
<sl-grid id="styling-example" striped column-divider>
  <sl-grid-column path="fullName" header="Student"></sl-grid-column>
  <sl-grid-column path="email" header="Email"></sl-grid-column>
  <sl-grid-column path="status" header="Status"></sl-grid-column>
</sl-grid>

<script type="module">
  document.querySelector('#styling-example').items = [
    { fullName: 'Ada Lovelace', email: 'ada.lovelace@example.com', status: 'Present' },
    { fullName: 'Alan Turing', email: 'alan.turing@example.com', status: 'Absent' },
    { fullName: 'Grace Hopper', email: 'grace.hopper@example.com', status: 'Present' },
    { fullName: 'Katherine Johnson', email: 'katherine.johnson@example.com', status: 'Late' }
  ];
</script>
```

Row borders help users follow an entry across the grid; remove them only for a lighter look in a
small grid. Add column dividers when they make adjacent fields easier to tell apart. Stripes help
users scan long or wide grids, but add visual weight, so use them only when they support the content.
Do not rely on stripes or other colors alone to convey meaning.

## Custom cell parts

Give a column a `parts` value to add CSS parts to its cells, then target them with `::part()`. A
`parts` function lets you apply parts conditionally based on the row data.

```html {.example .show-source .justify-stretch}
<sl-grid id="styling-parts-example">
  <sl-grid-column path="fullName" header="Student"></sl-grid-column>
  <sl-grid-column path="email" header="Email"></sl-grid-column>
  <sl-grid-column path="status" header="Status" parts="status"></sl-grid-column>
</sl-grid>

<style>
  #styling-parts-example::part(status) {
    font-weight: var(--sl-text-typeset-fontWeight-semibold);
  }
</style>

<script type="module">
  document.querySelector('#styling-parts-example').items = [
    { fullName: 'Ada Lovelace', email: 'ada.lovelace@example.com', status: 'Present' },
    { fullName: 'Alan Turing', email: 'alan.turing@example.com', status: 'Absent' },
    { fullName: 'Grace Hopper', email: 'grace.hopper@example.com', status: 'Present' },
    { fullName: 'Katherine Johnson', email: 'katherine.johnson@example.com', status: 'Late' }
  ];
</script>
```

You can also style whole rows by setting the grid's `itemParts` property to a function that returns
part names per row.
