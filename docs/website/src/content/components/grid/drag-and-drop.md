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

```html
<sl-grid>
  <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
  <sl-grid-sort-column path="studentNumber" header="Nr." grow="0"></sl-grid-sort-column>
  <sl-grid-sort-column path="fullName" header="Student"></sl-grid-sort-column>
</sl-grid>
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
