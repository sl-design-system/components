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

<script>
  customElements.whenDefined("sl-grid").then(() => {
    const grid = document.querySelector("#grid-example");

    grid.items = [
      { id: "0", subject: "Mathematics", teacher: "Ms. Johnson", room: "A101", day: "Monday", time: "09:00 - 10:00" },
      { id: "1", subject: "Geography", teacher: "Mr. Patel", room: "B204", day: "Monday", time: "10:15 - 11:15" },
      { id: "2", subject: "Physics", teacher: "Dr. Nguyen", room: "Lab 2", day: "Tuesday", time: "09:00 - 10:30" },
      { id: "3", subject: "History", teacher: "Mrs. Carter", room: "C012", day: "Wednesday", time: "13:00 - 14:00" }
    ];
  });
</script>
```

</div>

</section>

<section>

## When to use

### Comparing entries

Use Grid when several entries share the same fields and users need to compare them. For example, a teacher can compare learners' grades, attendance or completed activities across a class.

### Finding and managing entries

Use Grid when sorting, selecting entries or opening row actions supports the task. Include the controls needed for that task and keep the remaining interface simple.

### Reviewing choices and totals

Use checkbox or radio columns when users need to review or change choices for each entry. Grand totals can summarise these choices across the entries.

</section>

<section>

## When not to use

### Simple lists

Use a list when each entry needs only a name and a small amount of supporting information, and comparison across columns is unnecessary.

### Detailed or unstructured content

Use a detail page or another content layout when each entry contains long descriptions, large images or a different set of fields. Keep Grid focused on information that users can scan and compare.

### Long forms

Use a form when users need extensive explanation, validation or a guided sequence to create or edit a single entry.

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
| Row menu | Contains secondary actions for one entry. | Yes |
| Grand totals row | Summarises the entries with values aligned beneath their corresponding columns. | Yes |

{.ds-table .ds-table-align-top}

</div>

</section>

<section>

## Cells

Keep cell values aligned, long text readable and custom content or controls easy to use.

- **Alignment:** Align text to the start of the cell and numeric values to the end so they are easy to compare. Centre compact controls, such as checkboxes, within their columns. Keep headers, data and summaries aligned consistently with the content of each column.

- **Long text and truncation:** Truncate text when a constrained column would otherwise become difficult to scan. Keep the full value available through a tooltip or another suitable way to inspect it.

- **Custom content and controls:** Keep icons and action controls visible beside truncated text. Give custom cell content enough space for its elements and apply truncation to the text label. Keep controls consistent within each column.

</section>

<section>

## Columns

Order, size and group columns to support the task, with clear controls for reordering when needed.

- **Column order and width:** Place the information that identifies an entry near the start of the row. Follow it with the values users need for comparison, then secondary information and actions.

  Give names and descriptions enough space to remain recognisable. Compact identifiers, checkboxes and row menus usually need less space. Use consistent widths for comparable values and allow the primary identifying column to use more of the available space.

- **Column groups:** Use a shared heading when several columns describe one topic, such as a learner's school details. Give the individual columns clear labels so the group heading adds context without replacing them.

  Column groups organise fields across the top of the Grid.

- **Reordering columns:** If the task benefits from changing column order, provide a clear control for doing so and keep related information together. Make the starting order useful before any personalisation.

</section>

<section>

## Headers

Use clear labels, supporting information and column menus to make each column understandable.

- **Labels and units:** Use short, specific column labels and include units where they affect the meaning of the values.

- **Supporting information and icons:** Add an Infotip when a header needs a brief explanation. Use icons to support the meaning of the column and keep the main label visible.

- **Column menus:** Use a column menu for secondary actions or settings that apply to that column. Keep the menu close to its label and distinguish these actions from actions on an individual entry.

</section>

<section>

## Styling

Use dividers and alternating row backgrounds to help users follow and compare entries.

- **Row and column dividers:** Use row dividers to help users follow entries across the Grid. Add column dividers when they make adjacent fields easier to distinguish.

- **Alternating row backgrounds:** Alternating row backgrounds can support scanning in long or wide layouts. Choose treatments that support the content and avoid adding unnecessary visual weight.

</section>

<section>

## Data states

Show clear feedback while entries load and preserve context as more entries appear.

- **Skeletons:** Use skeleton content to indicate that entries are loading. Match the placeholders to the expected cell structure, such as an avatar and name, so the layout remains familiar when the content arrives.

- **Loading more entries:** For datasets that load as users scroll, preserve their position and keep identifying information available.

</section>

<section>

## Scrolling

Keep entries readable and headers and selection controls available as users scroll.

- **Horizontal and vertical scrolling:** Use horizontal scrolling when the columns need more space than the available width. Preserve readable values rather than compressing every column to fit. Longer Grids can continue down the page.

- **Sticky headers:** Keep the header visible while users scroll through long sets of entries so they can identify the columns they are comparing.

- **Sticky selection column:** Keep the selection column visible at the start of the Grid while users scroll horizontally, so the selection controls remain available.

</section>

<section>

## Grand totals

Use Grand totals to show an overall count, sum, average or proportion. Summarise meaningful columns and use a dash where a total does not apply.

### Placement and appearance

Place Grand totals at the bottom for a final overview, or below the column headers when users need the overall result first. Keep the summary visible during scrolling and aligned with its columns, using the same widths, spacing and text styles as the data cells.

Use the alternative surface and clear labels, such as “11 students” or “avg. 6.1”. Long text can truncate while the full value remains available and the format control stays visible.

Keep calculated figures in custom summaries up to date when entries change.

### Calculations and formats

Choose the calculation that matches the column's meaning. Averages exclude empty or invalid numeric values. A text count measures filled values, rather than distinct categories.

<div class="ds-table-wrapper">

| Format | Content | Use when |
| --- | --- | --- |
| Sum | `numeric` | The values can meaningfully be added, such as fees or quantities. |
| Average | `numeric` | Users need a typical value, such as an average grade. |
| Count of non-empty values | `text` | Users need to know how many entries contain a value in that field. |
| Count | `boolean` | Users need the number of entries that meet the condition, such as 8 completed activities. |
| Fraction | `boolean` | Users need both the matching count and its population, such as 8 / 11. |
| Percentage | `boolean` | Users need to compare proportions, such as 73%. |

{.ds-table .ds-table-align-top}

</div>

### Format menu and fixed formats

Place a format menu beside the summary label when users need to switch between Count, Fraction and Percentage. Show the selected option and update compatible Boolean totals immediately. Numeric summaries, text counts and fixed formats keep their presentation. Switching preserves the count and population; totals with a fixed format still recalculate when entries change.

### Totals and loaded entries

Grand totals represent the complete set of entries, including entries that have not yet loaded. Show a dash for unavailable totals until the summary arrives.

For Boolean fractions and percentages, the denominator is the total number of entries included in the summary.

</section>

<section>

## Behaviours

### Sorting

Use the sortable header controls to order entries. Activating a control cycles through ascending order, descending order and no sorting. Show the current direction and keep the focused control visible during horizontal scrolling.

### Selecting entries

Use the selection column to select individual entries. Its header checkbox selects or clears all entries. Keep the selection state clear as users move through the Grid.

### Row menus

Use a row menu for secondary actions on one entry. Keep the menu compact and clearly associated with that entry.

### Keyboard and focus

Keep a logical Tab order through headers, cell controls and row menus. Focused controls should remain visible when the Grid scrolls. Where the Grid contains many interactive elements, keep the skip links available so users can move past it.

Use the keyboard interaction of each embedded control. Avoid making essential actions depend on hovering over a row.

</section>

<section>

## Related components

- [Checkbox](/categories/components/checkbox/usage): Independent selections and Boolean values.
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
