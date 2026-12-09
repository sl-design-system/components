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

`<sl-grid>` is a data table for displaying and interacting with collections of data. It supports
sorting, filtering, grouping, selection, inline editing, pagination, drag-and-drop reordering and
custom styling.

```html {.example .show-source .justify-stretch}
<sl-grid
  items='[
    { "studentNumber": 1021, "fullName": "Ada Lovelace", "email": "ada.lovelace@example.com" },
    { "studentNumber": 1022, "fullName": "Alan Turing", "email": "alan.turing@example.com" },
    { "studentNumber": 1023, "fullName": "Grace Hopper", "email": "grace.hopper@example.com" }
  ]'>
  <sl-grid-column path="studentNumber" header="Nr." grow="0"></sl-grid-column>
  <sl-grid-column path="fullName" header="Student"></sl-grid-column>
  <sl-grid-column path="email" header="Email"></sl-grid-column>
</sl-grid>
```

## Usage

Use a grid for structured data with the same properties per item, which users scan, compare, sort,
filter or select, such as a list of students with their number, name and school:

- **Comparing entries**: several entries share the same fields and users need to compare them, such
  as a teacher comparing learners' grades, attendance or completed activities across a class.
- **Finding and managing entries**: sorting, filtering, selecting entries or row actions support the
  task. Include the controls the task needs and keep the rest of the interface simple.
- **Reviewing choices**: a column of checkboxes lets users review or change a choice for each entry.

Choose something else when the content does not fit in columns:

- **Simple lists**: use a list when each entry needs only a name and a little supporting information,
  and comparing across columns is not needed.
- **Detailed or unstructured content**: use a detail page or cards when each entry has long
  descriptions, large images or a different set of fields. Keep the grid to information users scan
  and compare.
- **Long forms**: use a form when users need extensive explanation, validation or a guided sequence to
  create or edit a single entry.

Do not use a grid for page layout.

The grid is data-driven: you provide the rows through the `items` property, or through a
`dataSource` for sorting, filtering, grouping and pagination that you manage, and describe the
columns with `<sl-grid-column>` elements. Each column's `path` points to a property on the row data.
Specialised columns add features: `<sl-grid-sort-column>`, `<sl-grid-filter-column>`,
`<sl-grid-selection-column>`, `<sl-grid-drag-handle-column>`, `<sl-grid-text-field-column>` and
`<sl-grid-select-column>`. Group columns under a shared header with `<sl-grid-column-group>`. The
topics below show each feature.

The grid renders a virtualized table: it only renders the rows that are visible, so it stays fast with
large data sets, and the column headers stay visible while the rows scroll.

### Anatomy

<doc-component-anatomy>
  <sl-grid
    style="inline-size: 480px;"
    items='[
      { "fullName": "Ada Lovelace", "email": "ada.lovelace@example.com" },
      { "fullName": "Alan Turing", "email": "alan.turing@example.com" }
    ]'>
    <sl-grid-column path="fullName" header="Student"></sl-grid-column>
    <sl-grid-sort-column path="email" header="Email"></sl-grid-sort-column>
  </sl-grid>
  <doc-component-anatomy-item selector="::part(thead)" heading="Header">
    Names the columns, and stays visible while the rows scroll.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(header)" heading="Column header">
    Says what the values in the column are.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-grid-sorter" heading="Sort button" optional>
    Sorts the rows by the column, ascending, descending or not at all.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(row)" heading="Row">
    Shows one item of the data.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(data)" heading="Cell">
    Shows one value of the item, as text or with a custom renderer.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Topics

The grid's features each have their own page, mirroring the grid stories in Storybook.

{% include "topic-cards.njk" %}

## Accessibility

The grid renders a table with the table, row, column header and cell roles, and sets the row and
column counts and the position of each row and cell, so screen readers can announce where a cell is
and which column header it belongs to. Headers under a column group are named after the group as
well.

The grid adds two skip links, which appear when they get keyboard focus: "Skip to end of table"
before the table and "Skip to start of table" after it. They let keyboard users jump past a grid
with many tab stops, or back to its start. Use the `no-skip-links` attribute to hide them only when
the grid has no or only a few tab stops.

The grid has no accessible name of its own, so put a visible heading right before it that says what
the data is, such as "Students".

Form controls in cells, such as the checkboxes of a selection column or the fields of an editable
column, need a name that says which row and column they belong to. Use the column's
`formControlLabel` property to give a control its row context, such as the student's name, and
`form-control-column-label` to change the column part of the name. Controls you render yourself with
a `renderer`, such as a row action or an icon-only button, need an accessible name with that row
context too, for example "Edit Ada Lovelace" instead of "Edit".

When you hide a header's text with `hide-header-text`, the grid keeps the header text as its
accessible name, so give the column a meaningful `header` even when it is not shown.

Do not rely on color alone, such as striped rows or a colored cell, to convey meaning. For plain
text, `ellipsize-text` shows the full value in a tooltip; when you truncate text in a custom renderer,
make the full value available too, such as with `<sl-ellipsize-text>`. Do not make essential actions depend on hovering over a row.

Clicking a row to select or activate it (`row-action`) and dragging rows work only with a mouse or
touch. Give keyboard users a control in the row for those actions; see
[Selection](/components/grid/selection#accessibility) and
[Drag and drop](/components/grid/drag-and-drop#accessibility).

### Keyboard interactions

The grid has no keyboard navigation of its own between cells; keyboard users move through the
interactive elements in it, such as sort buttons, filters, checkboxes and links.

| Key               | Action                                                                                        |
| ----------------- | --------------------------------------------------------------------------------------------- |
| `Tab`             | Moves focus to the next interactive element: a skip link, a header control or a cell control. |
| `Shift` + `Tab`   | Moves focus to the previous interactive element.                                              |
| `Enter`           | On a skip link, moves focus past the table, or back to its start.                             |
| `Enter` / `Space` | Activates the focused control, such as changing the sort order or expanding a group.          |
