---
title: Grid accessibility
tags: accessibility
eleventyNavigation:
  parent: Grid
  key: GridAccessibility
---
<section>

## Keyboard interactions

By default, the grid is a table, so keyboard users move through it with the Tab key. Only interactive elements inside the grid, such as buttons, links or form controls in a cell, receive focus. Plain text cells are not focusable and can be read with a screen reader's table navigation.

To avoid tabbing through every interactive element in a large grid, the grid provides skip links. They are visually hidden until they receive focus.

|Key|Description|
|---|-----------|
|Tab|Moves focus to the next interactive element in the grid, in reading order. When the last interactive element has focus, focus moves out of the grid. When the grid is entered, the first focusable item is the "Skip to end of table" link.|
|Shift + Tab|Moves focus to the previous interactive element in the grid, or out of the grid.|
|Enter|Activates the focused skip link, button or link.|
|Space|Activates the focused button.|

{.ds-table .ds-table-align-top}

</section>

<section>

## Arrow navigation

When `arrow-navigation` is turned on, the grid follows the [ARIA grid pattern](https://www.w3.org/WAI/ARIA/apg/patterns/grid/). The grid has a single tab stop and users move between cells with the arrow keys. The grid then uses the `grid` and `gridcell` roles instead of `table` and `cell`, and the skip links are not rendered, because they are no longer needed.

### Navigation mode

- Every cell can receive focus, including header cells and cells with plain text or disabled controls. This keeps the grid predictable, also when columns are not uniform and only some cells contain controls.
- Focus does not wrap. On the first or last cell of a row, or the first or last row of the grid, the arrow key has no effect.
- `Tab` moves focus to the next focusable element after the grid, and `Shift + Tab` to the element before the grid.
- When focus returns to the grid, it goes back to the cell that was last focused, so pressing `Tab` instead of an arrow key by accident does not lose the user's place.

|Key|Description|
|---|-----------|
|Arrow Left / Arrow Right|Moves focus one cell left or right in the same row.|
|Arrow Up / Arrow Down|Moves focus one row up or down in the same column. Header cells are part of the navigation.|
|Page Up / Page Down|Moves focus up or down by 10 rows, in the same column. Use `keyboard-page-size` to change the number of rows.|
|Home / End|Moves focus to the first or last cell in the row.|
|Ctrl + Home / Ctrl + End|Moves focus to the first cell of the first row, or the last cell of the last row.|
|Tab / Shift + Tab|Moves focus out of the grid, to the next or previous focusable element on the page.|

{.ds-table .ds-table-align-top}

### Cells with controls

What receives focus depends on the content of the cell.

|Cell content|Focus in navigation mode|Keys|
|------------|------------------------|----|
|Text only, or a header without controls|The cell.|No action. Pressing a key does nothing.|
|A single button or menu button|The button, not the cell.|`Enter` or `Space` activates the button.|
|A single link|The link, not the cell.|`Enter` activates the link. `Space` does nothing.|
|An editable text field|An edit button that shows the current value, or "Edit empty cell" when it has none.|`Enter` or `Space` starts editing.|
|Multiple controls|An "access controls" button with a name that describes its purpose, such as "Actions for invoice 1042".|`Enter` or `Space` starts interaction mode.|

{.ds-table .ds-table-align-top}

The edit button and the access controls button are visible and have a visible focus indicator. They point to a description with `aria-describedby`, which tells users how to proceed: "Press Enter or Space to edit. Press Escape to return to grid navigation." or "Press Enter or Space to access controls. Use Tab to move between controls. Press Escape to return to grid navigation."

### Editing a cell

1. Press `Enter` or `Space` on the edit button. The button is hidden, visually and for assistive technologies, and focus moves into the input.
2. While editing, the arrow keys work in the input as usual and do not move focus in the grid.
3. Press `Enter` to save the change, or `Escape` to discard it.
4. Both keys end editing, show the edit button again, move focus back to it and restore arrow navigation.

### Interacting with multiple controls

1. Press `Enter` or `Space` on the access controls button. The button is hidden, visually and for assistive technologies, and focus moves to the first enabled control in the cell. The control is not activated.
2. Use `Tab` and `Shift + Tab` to move between the controls, in their logical order. Focus does not wrap: `Tab` on the last control and `Shift + Tab` on the first control have no effect. This also applies to a cell with only one control.
3. Arrow keys operate the focused control, for example a menu or a combobox. They do not move focus in the grid.
4. Press `Escape` to end interaction mode. The access controls button is shown again, it receives focus and arrow navigation is restored. When a control has an open popup, such as a menu or a combobox, the first `Escape` closes the popup and the second returns to grid navigation.
5. Moving focus out of the cell also ends interaction mode and shows the access controls button again.

### Disabled controls

Disabled controls stay focusable, so users can find out that they exist. They use `aria-disabled` instead of the `disabled` attribute, so screen readers announce them as unavailable. Activating them has no effect.

- A cell with a single disabled button or link is focusable, and the button or link has `aria-disabled`.
- A cell with a single disabled text field has an edit button with `aria-disabled`. It stays focusable, but users cannot start editing.
- A cell with multiple controls, where some are disabled, has an access controls button as usual. Inside the cell, the disabled controls are focusable and have `aria-disabled`.
- A cell with multiple controls, where all are disabled, has an access controls button with `aria-disabled`. It stays focusable, but users cannot enter the cell.

</section>

<section>

## Semantics

The semantics depend on the grid's navigation mode.

<div class="ds-table-wrapper">

|Navigation mode|Container role|Row role|Header role|Data-cell role|
|-|-|-|-|-|
|Table mode|`table`|`row`|`columnheader`|`cell`|
|Arrow-navigation mode|`grid`|`row`|`columnheader`|`gridcell`|

{.ds-table .ds-table-align-top}

</div>

In table mode and arrow-navigation mode, the grid sets `aria-rowcount` and `aria-colcount` to describe the total number of rows and columns. Rows use `aria-rowindex` and cells use `aria-colindex`, so assistive technology can identify their position in the table or grid. Header cells also use `aria-colindex`.

</section>

<section>

## Skip links

The grid contains two skip links: "Skip to end of table" before the first row and "Skip to start of table" after the last row. They let keyboard users jump past the grid, or back to its start, without tabbing through every cell.

Use `no-skip-links` to remove the skip links only when the grid has no tab stops, or only a few.

</section>

<section>

## Guidelines

- Give every column a clear, descriptive header.
- Do not rely on color alone, such as striped rows, to convey meaning.
- Make sure the full content is available when text is ellipsized.

</section>

<section>

## WAI-ARIA

{{ 'aria-attributes' | recurringText }}

### Grid

<div class="ds-table-wrapper">

|Attribute|Value|Description|
|-|-|-|
|`aria-label`|string|Provides an accessible name for the grid when no visible heading names it.|
|`aria-labelledby`|string|References the ID of a visible element that labels the grid.|

{.ds-table .ds-table-align-top}

</div>

</section>
