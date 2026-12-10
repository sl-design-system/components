---
title: Editing
layout: docs
eleventyNavigation:
  key: Grid editing
  title: Editing
  parent: Grid
  order: 6
topic:
  icon: pen-to-square
  summary: Edit cell values inline.
---

The grid supports editing cell values inline. Use a column type that renders an editable control:
`<sl-grid-text-field-column>` shows a text field in each cell of that column, and
`<sl-grid-select-column>` a select.

## Editable columns

```html {.example .show-source .justify-stretch}
<sl-grid id="editing-example">
  <sl-grid-column path="firstName" header="First name"></sl-grid-column>
  <sl-grid-column path="lastName" header="Last name"></sl-grid-column>
  <sl-grid-text-field-column path="address.zip" header="Zip code"></sl-grid-text-field-column>
</sl-grid>

<script type="module">
  const grid = document.querySelector('#editing-example');

  grid.querySelector('sl-grid-text-field-column').formControlLabel = ({ firstName, lastName }) =>
    `${firstName} ${lastName}`;
  grid.items = [
    { firstName: 'Ada', lastName: 'Lovelace', address: { zip: '1011 AB' } },
    { firstName: 'Alan', lastName: 'Turing', address: { zip: '3512 CD' } },
    { firstName: 'Grace', lastName: 'Hopper', address: { zip: '9711 EF' } }
  ];
</script>
```

Editing a cell updates the corresponding property on the row's data object, so your underlying data
stays in sync.

## Select columns

Use `<sl-grid-select-column>` when the value is one of a fixed set of options, and set the choices
with its `options` property: an array of strings, or of `{ label, value }` objects.

```html {.example .show-source .justify-stretch}
<sl-grid id="editing-select-example">
  <sl-grid-column path="fullName" header="Student"></sl-grid-column>
  <sl-grid-select-column path="status" header="Status"></sl-grid-select-column>
</sl-grid>

<script type="module">
  const grid = document.querySelector('#editing-select-example'),
    column = grid.querySelector('sl-grid-select-column');

  column.options = ['Present', 'Absent', 'Late'];
  column.formControlLabel = student => student.fullName;
  grid.items = [
    { fullName: 'Ada Lovelace', status: 'Present' },
    { fullName: 'Alan Turing', status: 'Late' },
    { fullName: 'Grace Hopper', status: 'Absent' }
  ];
</script>
```

Give the column a `formControlLabel` function so screen reader users know which row a control belongs
to; see [Accessibility](#accessibility).

## Accessibility

The text fields and selects in an editable column are named after the column header. Screen reader
users also need to know which row a control belongs to, so give the column a `formControlLabel`
function that returns the row context, such as the student's name. The control is then named after
the column header and that context, for example "Status Ada Lovelace".

```js
column.formControlLabel = student => student.fullName;
```

Use `form-control-column-label` when the header text does not work as the name of the controls, for
example when the header is short or shows an icon.
