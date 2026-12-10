---
title: Grouping
layout: docs
eleventyNavigation:
  key: Grid grouping
  title: Grouping
  parent: Grid
  order: 4
topic:
  icon: list-tree
  summary: Group rows under collapsible headers.
---

Grouping organises rows under collapsible group headers. To enable it, provide the grid with an
`ArrayListDataSource` configured with a `groupBy` path instead of setting `items` directly.

## Grouping rows

```html {.example .show-source .justify-stretch}
<sl-grid id="grouping-example">
  <sl-grid-sort-column path="fullName" header="Student"></sl-grid-sort-column>
  <sl-grid-sort-column path="email" header="Email"></sl-grid-sort-column>
  <sl-grid-column path="school.name" header="School"></sl-grid-column>
</sl-grid>

<script type="module">
  import { ArrayListDataSource } from '@sl-design-system/data-source';

  const students = [
    { fullName: 'Ada Lovelace', email: 'ada.lovelace@example.com', school: { id: 1, name: 'Oakwood College' } },
    { fullName: 'Alan Turing', email: 'alan.turing@example.com', school: { id: 2, name: 'Riverside School' } },
    { fullName: 'Grace Hopper', email: 'grace.hopper@example.com', school: { id: 1, name: 'Oakwood College' } },
    { fullName: 'Katherine Johnson', email: 'katherine.johnson@example.com', school: { id: 2, name: 'Riverside School' } },
    { fullName: 'Margaret Hamilton', email: 'margaret.hamilton@example.com', school: { id: 1, name: 'Oakwood College' } }
  ];

  document.querySelector('#grouping-example').dataSource = new ArrayListDataSource(students, {
    groupBy: 'school.id',
    groupLabelPath: 'school.name'
  });
</script>
```

Set `groupLabelPath` to show a readable label in the group header, such as the school's name when you
group by its id. The grid renders a header for each group, which users can collapse and expand. For full control over
how a group header looks, set the grid's `groupHeaderRenderer` property.

## Accessibility

The button that collapses and expands a group is named "Toggle group" followed by the group heading,
and tells screen readers whether the group is expanded. With a selection column, each group header
also gets a "Select group" checkbox named after the group.

When you use a `groupHeaderRenderer`, put the group's heading in the `group-heading` slot, so the
toggle button and checkbox are named after it. Without it, the grid uses the group's label as their
name.
