---
title: Selection
layout: docs
eleventyNavigation:
  key: Grid selection
  title: Selection
  parent: Grid
  order: 5
topic:
  icon: square-check
  summary: Select one or multiple rows.
---

The grid supports selecting multiple rows, and activating a single row. Add an
`<sl-grid-selection-column>` to show a checkbox in every row, or set `row-action` to let users select
or activate a row by clicking anywhere on it.

## Multiple selection

Adding a selection column automatically enables multiple selection. Its header has a checkbox to
select or deselect all rows; add `select-all` to select all rows from the start.

```html
<sl-grid>
  <sl-grid-selection-column></sl-grid-selection-column>
  <sl-grid-column path="fullName" header="Student"></sl-grid-column>
  <sl-grid-column path="email" header="Email"></sl-grid-column>
</sl-grid>
```

When rows are selected, a floating toolbar at the bottom of the grid shows how many are selected.
Put buttons for the actions on the selected rows in the grid's `bulk-actions` slot.

```html
<sl-grid>
  <sl-grid-selection-column></sl-grid-selection-column>
  <sl-grid-column path="fullName" header="Student"></sl-grid-column>
  <sl-button slot="bulk-actions" fill="outline" variant="inverted">Delete</sl-button>
</sl-grid>
```

## Selecting by clicking the row

Set `row-action="select"` to toggle the selection of a row when users click anywhere on it, not only
on its checkbox.

```html
<sl-grid row-action="select">
  <sl-grid-selection-column></sl-grid-selection-column>
  <sl-grid-column path="fullName" header="Student"></sl-grid-column>
</sl-grid>
```

## Activating a row

Set `row-action="activate"` to make the row users click the active row, for example to show its
details next to the grid. Clicking the active row again deactivates it. The grid highlights the
active row, which you can also set through the `activeRow` property, and dispatches
`sl-grid-active-row-change` when it changes.

```js
grid.addEventListener('sl-grid-active-row-change', event => {
  console.log('Active row:', event.detail);
});
```

Clicking a row is not possible with the keyboard, so also render a button in the row that activates
it; see [Accessibility](#accessibility).

## Reacting to selection

The selection is kept by the grid's data source. Listen for its `sl-selection-change` event to know
when the selection changes. With the `items` property or an `ArrayListDataSource`, use
`getSelectedItems()` to get the selected items, including rows hidden by pagination, a filter or a
collapsed group. `dataSource.items` only holds the rows in the current view, so don't filter that.

```js
grid.dataSource.addEventListener('sl-selection-change', () => {
  const selected = grid.dataSource.getSelectedItems();
});
```

## Accessibility

The checkboxes of the selection column are named for you: "Select all rows" in the header, and
"Select row" in each row. Give the column a `formControlLabel` function that returns the row context,
such as the student's name, so screen readers announce "Select row Ada Lovelace" instead of the same
name for every row.

```js
selectionColumn.formControlLabel = student => student.fullName;
```

When only one row at a time can be active or selected, the grid tells screen readers which row it is
with `aria-selected`. With `row-action="select"` or `"activate"`, clicking a row announces "Row 3
activated" or "Row 3 deactivated", and with `row-action="activate"`, moving focus into the active
row announces "In activated row 3".

Clicking a row is not possible with the keyboard. With `row-action="select"`, keep the selection
column so keyboard users can use its checkboxes. With `row-action="activate"`, render a button in the
row that activates it. Give that button `aria-pressed="true"` when its row is active and `"false"`
when it is not, and an `aria-description` such as "Activate row" or "Deactivate row". The grid does
not set these for you: track the active row with `sl-grid-active-row-change` and update your
renderer.

Buttons in the `bulk-actions` slot act on all selected rows; give them a label that says so, and an
accessible name when they only show an icon.
