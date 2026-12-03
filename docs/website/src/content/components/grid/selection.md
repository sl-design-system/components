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

::: info
Clicking a row is not possible with the keyboard, so also render a button in the row that activates
it. Give that button `aria-pressed="true"` when its row is active and `"false"` when it is not, and an
`aria-description` such as "Activate row" or "Deactivate row". The grid does not set these for you:
track the active row with `sl-grid-active-row-change` and update your renderer.
:::

## Reacting to selection

The selection is kept by the grid's data source. Use its `isSelected()` method to find the selected
rows, and listen for its `sl-selection-change` event to know when the selection changes.

```js
grid.dataSource.addEventListener('sl-selection-change', () => {
  const selected = grid.dataSource.items.filter(item => grid.dataSource.isSelected(item));
});
```
