---
title: Drag and drop
layout: docs
eleventyNavigation:
  key: Grid drag and drop
  title: Drag and drop
  parent: Grid
  order: 9
topic:
  icon: grip-dots-vertical
  summary: Reorder rows by dragging.
---

The grid lets users reorder rows by dragging. The easiest way to enable this is to add an
`<sl-grid-drag-handle-column>`, which shows a drag handle and automatically sets the grid's
`draggable-rows` property to `between` (so rows can be dropped between other rows).

## Reordering rows

```html {.example .show-source .justify-stretch}
<sl-grid id="drag-and-drop-example">
  <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
  <sl-grid-column path="studentNumber" header="Nr." grow="0"></sl-grid-column>
  <sl-grid-column path="fullName" header="Student"></sl-grid-column>
</sl-grid>

<script type="module">
  document.querySelector('#drag-and-drop-example').items = [
    { studentNumber: 1021, fullName: 'Ada Lovelace' },
    { studentNumber: 1022, fullName: 'Alan Turing' },
    { studentNumber: 1023, fullName: 'Grace Hopper' },
    { studentNumber: 1024, fullName: 'Katherine Johnson' }
  ];
</script>
```

## Controlling drag behaviour

For finer control you can set the `draggable-rows` attribute yourself:

`between`
: Rows can be dropped between other rows, to reorder them.

`on-top`
: Rows can be dropped on top of other rows, for example to group them.

`between-or-on-top`
: Both; the `dropFilter` decides which one applies to a row.

`on-grid`
: Rows can be dropped anywhere on the grid.

Use the `dropFilter` property to decide which rows are valid drop targets. The grid dispatches
`sl-grid-dragstart`, `sl-grid-dragend` and `sl-grid-drop` events; use `sl-grid-drop` to update the
underlying data.

## Accessibility

Dragging rows works only with a mouse or touch; the grid has no keyboard alternative. When the order
matters, give keyboard and screen reader users another way to move a row, such as "Move up" and "Move
down" buttons in the row, each with an accessible name that includes the row context, such as "Move
Ada Lovelace up". Update the data and the grid in the same way as for `sl-grid-drop`.

The drag handle column has a hidden "Reorder" header, so screen readers can tell what the column is
for.
