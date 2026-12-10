---
title: Basics
layout: docs
eleventyNavigation:
  key: Grid basics
  title: Basics
  parent: Grid
  order: 1
topic:
  icon: table-layout
  summary: Data, columns, headers, custom renderers and column groups.
---

A grid is made up of an `<sl-grid>` element with its data, and one `<sl-grid-column>` per column.
Each column's `path` points to a property on the row data, and `header` sets the column heading.

```html {.example .show-source .justify-stretch}
<sl-grid id="basics-example">
  <sl-grid-column path="subject"></sl-grid-column>
  <sl-grid-column path="teacher"></sl-grid-column>
  <sl-grid-column path="room" grow="0"></sl-grid-column>
  <sl-grid-column path="day"></sl-grid-column>
  <sl-grid-column path="time"></sl-grid-column>
</sl-grid>

<script type="module">
  document.querySelector('#basics-example').items = [
    { subject: 'Mathematics', teacher: 'Ms. Johnson', room: 'A101', day: 'Monday', time: '09:00 - 10:00' },
    { subject: 'Geography', teacher: 'Mr. Patel', room: 'B204', day: 'Monday', time: '10:15 - 11:15' },
    { subject: 'Physics', teacher: 'Dr. Nguyen', room: 'Lab 2', day: 'Tuesday', time: '09:00 - 10:30' },
    { subject: 'History', teacher: 'Mrs. Carter', room: 'C012', day: 'Wednesday', time: '13:00 - 14:00' }
  ];
</script>
```

## Data

The grid gets its rows from a data source. There are two ways to provide data:

- **`items`**: the simplest option. Set an array of objects and the grid wraps it in an in-memory
  data source for you. Use it when you have all the data available.
- **`dataSource`**: provide your own data source when you need more control, such as an
  `ArrayListDataSource` for data in memory that you sort, filter, group or paginate, or a
  `FetchListDataSource` to load data from a server in pages.

The grid renders whatever the data source provides, and updates its rows when the data source
changes.

```js
import { ArrayListDataSource } from '@sl-design-system/data-source';

const grid = document.querySelector('sl-grid');

grid.dataSource = new ArrayListDataSource([
  { firstName: 'Mia', lastName: 'Thompson', grade: '6' },
  { firstName: 'Noah', lastName: 'Williams', grade: '7' }
]);
```

### Fetching data from a server

`FetchListDataSource` loads data page by page, only when it is needed: first the data for the visible
rows, then more as the user scrolls. Give it these options:

- **`pageSize`**: the number of items to load per request.
- **`fetchPage`**: an async function that receives the `page` (starting at 0) and `pageSize`, and
  returns the `items` for that page and the `totalItems` on the server. The grid uses the total for the
  number of rows.

```js
import { FetchListDataSource, FetchListDataSourceError } from '@sl-design-system/data-source';

const grid = document.querySelector('sl-grid');

grid.dataSource = new FetchListDataSource({
  pageSize: 30,
  fetchPage: async ({ page, pageSize }) => {
    const response = await fetch(`/api/students?skip=${page * pageSize}&limit=${pageSize}`);

    if (response.ok) {
      const { students, total } = await response.json();

      return { items: students, totalItems: total };
    } else {
      throw new FetchListDataSourceError('Failed to fetch students', response);
    }
  }
});
```

While a page is loading, the grid shows placeholder rows. Throw a `FetchListDataSourceError` when the
request fails, so the failure is reported correctly.

## Columns

```html {.example .show-source .justify-stretch}
<sl-grid id="basics-columns-example">
  <sl-grid-column path="studentNumber" header="Nr." grow="0"></sl-grid-column>
  <sl-grid-column path="fullName" header="Student" grow="3"></sl-grid-column>
  <sl-grid-column path="school.name" header="School" ellipsize-text></sl-grid-column>
  <sl-grid-column path="grade" header="Grade" align="end" grow="0"></sl-grid-column>
</sl-grid>

<script type="module">
  document.querySelector('#basics-columns-example').items = [
    { studentNumber: 1021, fullName: 'Ada Lovelace', school: { name: 'Oakwood College of Science and Mathematics' }, grade: 8.4 },
    { studentNumber: 1022, fullName: 'Alan Turing', school: { name: 'Riverside School for Advanced Computing Studies' }, grade: 9.1 },
    { studentNumber: 1023, fullName: 'Grace Hopper', school: { name: 'Hillcrest Academy' }, grade: 7.6 }
  ];
</script>
```

- **`path`**: the (dot-separated) property to display, such as `school.name`.
- **`header`**: the column heading; defaults to a humanised version of the path.
- **`grow`**: how much the column grows relative to others (like `flex-grow`); use `grow="0"` for a
  fixed, content-sized column.
- **`ellipsize-text`**: truncates overflowing text with an ellipsis, and shows the full text in a
  tooltip. Set it on the grid to apply it to every column.
- **`align`**: aligns the cell content (`start`, `center` or `end`).

Order and size the columns to support the task:

- Put the information that identifies an entry, such as a name, near the start of the row. Follow it
  with the values users compare, then secondary information and actions.
- Give names and descriptions enough space to stay recognisable, and let the identifying column take
  more of the available space. Compact identifiers, checkboxes and row actions need less; use
  `grow="0"` for them. Give comparable values the same width.

## Cells

- **Alignment**: align text to the start of the cell and numbers to the end (`align="end"`), so they
  are easy to compare. Centre compact controls, such as checkboxes. Keep the header aligned with the
  content of its column.
- **Long text**: truncate text with `ellipsize-text` when a narrow column would otherwise become hard
  to scan; the full value stays available in a tooltip.
- **Custom content and controls**: keep icons and action controls visible next to truncated text, and
  truncate only the text label. Keep the controls in a column consistent.

## Headers

- Use short, specific column labels, and include units where they affect the meaning of the values,
  such as "Duration (min)".
- An icon can support the meaning of a column, but keep the label visible, or use
  `hide-header-text` and still give the column a meaningful `header` for screen readers.

## Custom cell rendering

For anything beyond plain text, give a column a `renderer` function. Register any custom elements it
uses through `scopedElements`.

```html
<sl-grid></sl-grid>

<script type="module">
  import { Avatar } from '@sl-design-system/avatar';
  import { html } from 'lit';

  const grid = document.querySelector('sl-grid');
  grid.items = students;

  const column = grid.querySelector('sl-grid-column[path="fullName"]');
  column.scopedElements = { 'sl-avatar': Avatar };
  column.renderer = student => html`<sl-avatar .displayName=${student.fullName}></sl-avatar>`;
</script>
```

## Column groups

Wrap columns in an `<sl-grid-column-group>` to show a shared header above them, when several columns
describe one topic, such as a student's school details. Give the columns in the group clear labels of
their own: the group header adds context, it does not replace them.

```html {.example .show-source .justify-stretch}
<sl-grid id="basics-column-groups-example">
  <sl-grid-column-group header="Personal">
    <sl-grid-column path="firstName" header="First name"></sl-grid-column>
    <sl-grid-column path="lastName" header="Last name"></sl-grid-column>
  </sl-grid-column-group>
  <sl-grid-column-group header="School">
    <sl-grid-column path="school.name" header="Name"></sl-grid-column>
    <sl-grid-column path="school.city" header="City"></sl-grid-column>
  </sl-grid-column-group>
</sl-grid>

<script type="module">
  document.querySelector('#basics-column-groups-example').items = [
    { firstName: 'Ada', lastName: 'Lovelace', school: { name: 'Oakwood College', city: 'Amsterdam' } },
    { firstName: 'Alan', lastName: 'Turing', school: { name: 'Riverside School', city: 'Utrecht' } },
    { firstName: 'Grace', lastName: 'Hopper', school: { name: 'Hillcrest Academy', city: 'Groningen' } }
  ];
</script>
```
