---
title: Grid
description: Displays data in rows and columns, with sorting, filtering, selection and more.
layout: component
componentPackage: grid
tagName: sl-grid
eleventyNavigation:
  key: Grid
  parent: Components
  order: 2
  icon: table-cells
---

`<sl-grid>` is a powerful data table for displaying and interacting with collections of data. It
supports sorting, filtering, grouping, selection, inline editing, pagination, drag-and-drop
reordering and custom styling.

Because the grid is data-driven, you provide the data through the `items` property (or a
`dataSource` for advanced scenarios) and describe the columns with `<sl-grid-column>` elements. The
examples throughout this section therefore configure the grid from JavaScript.

```html
<sl-grid></sl-grid>

<script type="module">
  const grid = document.querySelector('sl-grid');
  grid.items = [
    { name: 'Ada Lovelace', email: 'ada@example.com' },
    { name: 'Alan Turing', email: 'alan@example.com' }
  ];
</script>
```

```html
<sl-grid>
  <sl-grid-column path="name" header="Name"></sl-grid-column>
  <sl-grid-column path="email" header="Email"></sl-grid-column>
</sl-grid>
```

## Topics

This section is organised by feature, mirroring the grid stories in Storybook.

{% include "topic-cards.njk" %}
