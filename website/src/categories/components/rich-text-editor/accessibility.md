---
title: Rich text editor accessibility
tags: accessibility
eleventyNavigation:
  parent: Rich text editor
  key: RichTextEditorAccessibility
---
<section>

## Label

The editor always needs a label. Wrap it in an [`<sl-form-field>`](/categories/components/form-field/code) with a `label`, or add an `aria-label`. The editor passes the label, hint and error message on to the text, so a screen reader announces them when the text gets the focus.

</section>

<section>

## Keyboard interactions

`Ctrl` is `⌘` on a Mac. A shortcut only works when its feature is on.

### In the text

<div class="ds-table-wrapper">

|Command|Description|
|-|-|
|Tab|Moves the focus out of the editor. In a checklist, it makes the item part of the item above, when possible.|
|Shift + Tab|Moves the focus to the toolbar. In a checklist, it moves the item up a level or out of the list.|
|Alt + F10|Moves the focus to the toolbar, also from a checklist.|
|Enter|Starts a new paragraph or list item. In an empty list item, it ends the list.|
|Shift + Enter|Starts a new line in the same paragraph.|
|Ctrl + B|Bold|
|Ctrl + I|Italic|
|Ctrl + U|Underline|
|Ctrl + E|Inline code|
|Ctrl + K|Adds or changes a link|
|Ctrl + Enter|Ticks or unticks the checklist item at the cursor|
|Ctrl + Z|Undo|
|Ctrl + Shift + Z, or Ctrl + Y on Windows|Redo|

{.ds-table .ds-table-align-top}

</div>

### In the list of people

When the `mentions` feature is on and the list is open. The focus stays in the text.

<div class="ds-table-wrapper">

|Command|Description|
|-|-|
|Arrow Down / Arrow Up|Highlights the next or previous person. After the last person it starts again at the first.|
|Enter / Tab|Adds the highlighted person to the text.|
|Escape|Closes the list and keeps what was typed.|

{.ds-table .ds-table-align-top}

</div>

After a mention, Backspace selects it, and a second Backspace removes it.

### In the toolbar

<div class="ds-table-wrapper">

|Command|Description|
|-|-|
|Tab|Moves the focus to the text. The toolbar is a single tab stop: when the focus comes back, it goes to the last used button.|
|Shift + Tab|Moves the focus out of the editor.|
|Arrow Right / Arrow Left|Moves to the next or previous button. After the last button it starts again at the first.|
|Home / End|Moves to the first or last button.|
|Enter / Space|Applies the formatting and moves the focus back to the text.|
|Escape|Closes the tooltip of the button. Press it again to move the focus back to the text.|

{.ds-table .ds-table-align-top}

</div>

On the text style select, Arrow Up, Arrow Down, Home and End work as they do in a [select](/categories/components/select/accessibility).

</section>

<section>

## Read-only

Read-only text is in the tab order, so keyboard users can reach it. It is a labelled group instead of a text box, because it has no cursor: a screen reader reads it like the rest of the page, including its headings, links and checkboxes.

</section>

<section>

## Announcements

The editor and its features announce changes through the native [`document.ariaNotify()`](https://developer.mozilla.org/en-US/docs/Web/API/Document/ariaNotify). Use the [ariaNotify polyfill](https://github.com/github/arianotify-polyfill) for browsers that do not support it, such as Safari before version 27.

</section>

<section>

## Character count

With the `character-count` feature and a `maxlength`, a screen reader announces how many characters remain once 10% or less is left, and when the text gets too long. It doesn't announce the count after every key.

</section>

<section>

## Checklists

The checkboxes are not in the tab order while editing, so Tab stays available to indent items. Keyboard users tick an item with Ctrl + Enter, and a screen reader announces the new state. When the cursor moves to a ticked item, a screen reader announces that it is checked. Each checkbox is named after the text of its item.

When readers can tick the items of a read-only editor, the checkboxes are in the tab order, and Space ticks them. A screen reader announces when a tick could not be saved.

</section>

<section>

## Mentions

A screen reader announces how many people are found once the user stops typing, and reads the highlighted person. A mention is read as its text, such as “@Noor Jansen”; when the account no longer exists, that is read as well, because screen readers usually skip strikethrough.

</section>

<section>

## Headings

The text style select offers three levels, which become `<h2>`, `<h3>` and `<h4>`. There is no `<h1>`, because that is for the title of the page. Other levels in the `value` or in pasted text become the nearest of these three. Check that these levels fit the headings around the place where you show the text.

</section>

<section>

## WAI-ARIA

{{ 'aria-attributes' | recurringText }}

<div class="ds-table-wrapper">

|Attribute|Value|Description|
|-|-|-|
|`aria-label`|string|Names the editor. Needed when the editor is not in an `sl-form-field` with a label, and there is no `sl-label`.|

{.ds-table .ds-table-align-top}

</div>

You don't need to add these yourself; the editor sets them:

- The text has `role="textbox"` and `aria-multiline="true"`, and `aria-required`, `aria-disabled`, `aria-invalid` and `aria-placeholder` when they apply. Read-only text has `role="group"` instead.
- The toolbar has `role="toolbar"` with a label, and refers to the text it controls.
- With the `mentions` feature, the text has `aria-autocomplete="list"`, and `aria-controls` and `aria-activedescendant` while the list of people is open. The list has `role="listbox"`.
- The buttons that turn formatting on and off have `aria-pressed`.

</section>
