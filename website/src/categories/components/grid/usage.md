---
title: Grid usage
tags: usage
eleventyNavigation:
  parent: Grid
  key: GridUsage
---
<section class="no-heading">

<div class="ds-example" style="display: block;">
<sl-grid id="grid-usage-example">
<sl-grid-column path="subject"></sl-grid-column>
<sl-grid-column path="teacher"></sl-grid-column>
<sl-grid-column path="room"></sl-grid-column>
<sl-grid-column path="day" header="Day"></sl-grid-column>
<sl-grid-column path="time" header="Time"></sl-grid-column>
</sl-grid>
</div>

<div class="ds-code">

  ```html
<sl-grid id="grid-example">
    <sl-grid-column path="subject"></sl-grid-column>
    <sl-grid-column path="teacher"></sl-grid-column>
    <sl-grid-column path="room"></sl-grid-column>
    <sl-grid-column path="day" header="Day"></sl-grid-column>
    <sl-grid-column path="time" header="Time"></sl-grid-column>
</sl-grid>
  ```

  ```js
const grid = document.querySelector('#grid-example');

grid.items = [
  {
    subject: 'Mathematics',
    teacher: 'Ms. Johnson',
    room: 'A101',
    day: 'Monday',
    time: '09:00 - 10:00'
  },
  ...
];
  ```

</div>

</section>


<section>

## When to use

### Comparing entries

Use Grid when several entries share the same fields and users need to compare them. For example, a teacher can compare learners' grades, attendance or completed activities across a class.

### Finding and managing information

Use Grid when sorting, filtering or selecting entries helps users complete a task. Include the controls needed for that task and keep the remaining interface simple.

### Updating values

Use editable columns when users need to update the same type of information across several entries, such as a status or a short text value.

</section>


<section>

## When not to use

### Simple lists

Use a list when each entry needs only a name and a small amount of supporting information, and comparison across columns is unnecessary.

### Detailed or unstructured content

Use a detail page or another content layout when each entry contains long descriptions, large images or a different set of fields. Keep Grid focused on information that users can scan and compare.

### Long forms

Use a form when users need extensive explanation, validation or a guided sequence to create or edit a single entry. A Grid cell is best suited to a focused edit with a clear purpose.

</section>


<section>

## Anatomy

<div class="ds-table-wrapper">

| Name | Description | Optional |
| --- | --- | --- |
| Column header | Identifies the information in a column. It can also contain a sorting control, supporting explanation or a column menu. | No |
| Column group header | Places related columns beneath a shared heading. | Yes |
| Data row | Represents one entry, such as a learner or a resource. | No |
| Cell | Contains the value or control at the intersection of an entry and a column. | No |
| Selection column | Provides a control for selecting an entry. A header control can select multiple entries. | Yes |
| Filter row | Places filters beneath their corresponding column headers. | Yes |
| Row menu | Contains secondary actions for one entry. | Yes |
| Group header | Labels a group of related entries and provides an expand or collapse control. | Yes |
| Grand totals row | Summarises the entries with values aligned beneath their corresponding columns. | Yes |

{.ds-table .ds-table-align-top}

</div>

Pagination controls sit outside the Grid. When multiple selection is available, a selection action bar can provide actions for the selected entries.

</section>


<section>

## Columns

### Column order and width

Place the information that identifies an entry near the start of the row. Follow it with the values users need for comparison, then secondary information and actions.

Give names and descriptions enough space to remain recognisable. Compact identifiers, checkboxes and row menus usually need less space. Use consistent widths for comparable values and allow the primary identifying column to use more of the available space.

### Column groups

Use a shared heading when several columns describe one topic, such as a learner's school details. Give the individual columns clear labels so the group heading adds context without replacing them.

Column groups organise fields across the top of the Grid. Row groups organise entries down the Grid.

### Reordering columns

If the task benefits from changing column order, provide a clear control for doing so and keep related information together. Make the starting order useful before any personalisation.

</section>


<section>

## Headers

### Labels and units

Use short, specific column labels and include units where they affect the meaning of the values.

### Supporting information and icons

Add an Infotip when a header needs a brief explanation. Use icons to support the meaning of the column and keep the main label visible.

### Column menus

Use a column menu for secondary actions or settings that apply to that column. Keep the menu close to its label and distinguish these actions from actions on an individual entry.

</section>


<section>

## Cells

### Alignment

Align text to the start of the cell and numeric values to the end so they are easy to compare. Centre compact controls, such as checkboxes, within their columns. Keep headers, data and summaries aligned consistently with the content of each column.

### Long text and truncation

Truncate text when a constrained column would otherwise become difficult to scan. Keep the full value available through a tooltip or another suitable way to inspect it.

### Custom content and controls

Keep icons and action controls visible beside truncated text. Give custom cell content enough space for its elements and apply truncation to the text label. Keep controls consistent within each column.

</section>


<section>

## Scrolling and sticky

### Horizontal and vertical scrolling

Use horizontal scrolling when the columns need more space than the available width. Preserve readable values rather than compressing every column to fit. A constrained scrolling area can help a longer Grid fit within a page or panel.

### Sticky headers

Keep the header visible while users scroll through long sets of entries so they can identify the columns they are comparing.

### Sticky columns

Sticky columns at the start or end can preserve identifying information, selection controls or actions. Use them sparingly so the scrolling data retains enough space.

</section>


<section>

## Styling

### Row and column dividers

Use row dividers to help users follow entries across the Grid. Add column dividers when they make adjacent fields easier to distinguish.

### Alternating row backgrounds

Alternating row backgrounds can support scanning in long or wide layouts. Choose treatments that support the content and avoid adding unnecessary visual weight.

</section>


<section>

## Grouping

### Group labels

Group entries when a shared category helps users understand the dataset, such as class or school. Use meaningful group labels. A group label or entry count provides context; it does not represent a calculated subtotal for each column.

### Expanded and collapsed states

Let users expand or collapse the entries they need. Choose the initial expanded or collapsed state to support the task. When entries load on expansion, use the loading feedback described under [Data states](#data-states).

</section>


<section>

## Data states

### Skeletons

Use skeleton content to indicate that entries are loading. Match the placeholders to the expected cell structure, such as an avatar and name, so the layout remains familiar when the content arrives.

### Loading more entries

For datasets that load as users scroll, preserve their position and keep identifying information available.

### Empty results

Distinguish loading from an empty result. Provide a clear message when no entries match the filters, with a way to adjust or clear them.

</section>


<section>

## Grand totals

Use Grand totals to show an overall count, sum, average or proportion. Summarise meaningful columns and use a dash where a total does not apply.

### Placement and appearance

Place Grand totals at the bottom for a final overview, or below the column headers when users need the overall result first. Keep the summary visible during scrolling and aligned with its columns, using the same widths, spacing and text styles as the data cells.

Use the alternative surface and clear labels, such as “11 students” or “avg. 6.1”. Long text can truncate while the full value remains available and the format control stays visible.

Keep calculated figures in custom summaries up to date when entries or filters change.

### Calculations and formats

<div class="ds-table-wrapper">

| Content | Calculation or format | Use when |
| --- | --- | --- |
| Numeric values | Sum | The values can meaningfully be added, such as fees or quantities. |
| Numeric values | Average | Users need a typical value, such as an average grade. |
| Text values | Count of non-empty values | Users need to know how many entries contain a value in that field. |
| Boolean values | Count | Users need the number of entries that meet the condition, such as 8 completed activities. |
| Boolean values | Fraction | Users need both the matching count and its population, such as 8 / 11. |
| Boolean values | Percentage | Users need to compare proportions, such as 73%. |

{.ds-table .ds-table-align-top}

</div>

Choose the calculation that matches the column's meaning. Averages exclude empty or invalid numeric values. A text count measures filled values, rather than distinct categories.

### Format menu and fixed formats

Place a format menu beside the summary label when users need to switch between Count, Fraction and Percentage. Show the selected option and update compatible Boolean totals immediately. Numeric summaries, text counts and fixed formats keep their presentation. Switching preserves the count and population; totals with a fixed format still recalculate when entries change.

### Totals and pagination

Grand totals include all entries matching the current filters across every page by default. Moving between pages, changing the page size or sorting leaves these totals unchanged; filtering can change them. When a task needs totals for the current page only, label that clearly.

For Boolean fractions and percentages, the denominator is the number of entries included in the calculation. Overall totals use the full set of matching entries, independently of what is loaded or visible. Show a dash for unavailable totals until the complete summary arrives.

</section>


<section>

## Behaviours

### Sorting

Offer sorting when a different order helps users compare or find entries. Activating a sortable header cycles through ascending order, descending order and no sorting. Make the current direction visible.

Choose an initial order that supports the task, such as learner name or the most recent date. Sorting changes the order of entries and keeps their values together.

### Filtering

Use column filters when users need to narrow entries by a particular field. Use Search Field for typed matching and Select for a predefined set of choices. An external search control can support a broader search across entries.

Make active filters clear and provide a straightforward way to clear them. If filtering hides selected entries, keep the selection understandable; those entries can remain selected.

### Selection and activation

Selection marks entries for a later action, such as applying a change to several learners. Activation identifies the entry currently being inspected or acted on. Keep these behaviours visually distinct when both are available.

Use a selection column when users need to choose several entries. A Select all control can help with larger selections. Make the scope of that selection clear, especially when filtering or pagination is present.

When a row opens an entry or changes a detail view, provide a clear, keyboard-operable control for that action.

### Row and bulk actions

Use a row menu for secondary actions on one entry. Put actions for several selected entries in the selection action bar.

Keep display settings, such as filters or column preferences, available independently of the selection. They should remain usable when no entries are selected.

### Editing values

Use Text Field for focused text edits and Select for predefined values. Make it clear which columns can be edited and keep the controls consistent within a column.

Keep editing, row selection and opening an entry distinguishable. Define how changes are saved and how feedback is shown for the product's task.

### Pagination

Use Paginator when users need manageable pages and explicit navigation through a larger set of entries. Place the page controls and status close to the Grid, usually below it.

Keep the page status, navigation and page-size control consistent with the same set of results. When filters reduce that set, the status should describe the filtered results. Use the Paginator guidance to choose the controls and presentation that fit the available space.

### Keyboard and focus

Keep a logical Tab order through headers, filters, cell controls and actions. Focused controls should remain visible when the Grid scrolls. Where the Grid contains many interactive elements, keep the skip links available so users can move past it.

Use the keyboard interaction of each embedded control. Avoid making essential actions depend on hovering over a row.

</section>


<section>

## Related components

- [Paginator](/categories/components/paginator/usage): Navigation, result status and page-size controls for larger datasets.
- [Search Field](/categories/components/search-field/usage): Typed searches that narrow the displayed entries.
- [Select](/categories/components/select/usage): Predefined filter choices and editable values.
- [Checkbox](/categories/components/checkbox/usage): Independent selections and Boolean values.
- [Text Field](/categories/components/text-field/usage): Focused text editing within a column.
- [Button](/categories/components/button/usage): Clear actions for an entry, a selection or the surrounding view.

</section>


<script>
const usageGrid = document.querySelector("#grid-usage-example");

requestAnimationFrame(() => {
  usageGrid.items = [
    { id: "0", subject: "Mathematics", teacher: "Ms. Johnson", room: "A101", day: "Monday", time: "09:00 - 10:00" },
    { id: "1", subject: "Geography", teacher: "Mr. Patel", room: "B204", day: "Monday", time: "10:15 - 11:15" },
    { id: "2", subject: "Physics", teacher: "Dr. Nguyen", room: "Lab 2", day: "Tuesday", time: "09:00 - 10:30" },
    { id: "3", subject: "History", teacher: "Mrs. Carter", room: "C012", day: "Wednesday", time: "13:00 - 14:00" }
  ];
});
</script>
