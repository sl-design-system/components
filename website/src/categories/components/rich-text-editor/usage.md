---
title: Rich text editor usage
tags: usage
eleventyNavigation:
  parent: Rich text editor
  key: RichTextEditorUsage
---
<section class="no-heading">

<div class="ds-example">

<sl-form-field label="Lesson description" hint="Students see this above the assignment." style="inline-size: 100%">
  <sl-rich-text-editor value="<h2>Photosynthesis</h2><p>Plants turn <strong>light energy</strong> into chemical energy.</p><ul><li><p>Read chapter 4.2</p></li><li><p>Note where each step happens</p></li></ul>"></sl-rich-text-editor>
</sl-form-field>

</div>

<div class="ds-code">

  ```html
  <sl-form-field label="Lesson description" hint="Students see this above the assignment.">
    <sl-rich-text-editor></sl-rich-text-editor>
  </sl-form-field>
  ```

</div>

</section>

<section>

## When to use

### Texts that need structure
Use a rich text editor when formatting helps the reader, such as headings, lists and links in a lesson description, an assignment or feedback for a student.

### Texts that are shown with their formatting
Use it when the text is displayed with the same formatting somewhere else in the product.

</section>

<section>

## When not to use

### Plain text
When users only need to write a few sentences, such as a comment or a note, use a [text area](/categories/components/text-area/usage). It is simpler to use, and there is no formatting to store.

### Short, single-line input
For a name, a title or another short value, use a [text field](/categories/components/text-field/usage).

</section>

<section>

## Anatomy

<div class="ds-table-wrapper">

|Item|Name|Description|Optional|
|-|-|-|-|
|1|Toolbar|The buttons to format the text. Which buttons it has depends on the features. Hidden when the editor is read-only.|No|
|2|Text style|A select to make the text a paragraph or a heading.|Yes|
|3|Text|The area where the user writes.|No|
|4|Placeholder|A short hint, shown while the editor is empty.|Yes|
|5|Footer|A place for a short tip, such as which shortcuts are available.|Yes|
|6|Character count|The number of characters, and the maximum when there is one. Shown at the end of the footer.|Yes|
|7|Full-screen button|Opens the editor full screen. By default only shown on touch devices.|Yes|

{.ds-table .ds-table-align-top}

</div>

The label, hint and error message come from the [form field](/categories/components/form-field/usage) around the editor.

</section>

<section>

## Features

Choose what users can do with the text. Only offer the formatting they need: a short toolbar is easier to understand, and the texts look more alike.

<div class="ds-table-wrapper">

|Feature|What it adds|On by default|
|-|-|-|
|Headings|Three heading levels, in the text style select.|Yes|
|Bold, italic, underline, strikethrough|Formatting for words in the text.|Yes|
|Link|Links to other pages.|Yes|
|Bulleted and numbered list|Lists, with items inside items.|Yes|
|Quote|A block of quoted text.|Yes|
|History|Undo and redo buttons.|Yes|
|Inline code|Code inside a sentence.|No|
|Mentions|Tag a person with a badge, by typing `@`.|No|
|Checklist|A list with a checkbox for each item.|No|
|Character count|The number of characters in the footer.|No|

{.ds-table .ds-table-align-top}

</div>

See the [code tab](/categories/components/rich-text-editor/code) for how to turn features on and off.

</section>

<section>

## Behaviour

### Formatting text
The buttons in the toolbar show which formatting applies at the cursor. A button that cannot be used there is disabled.

### Markdown shortcuts
Users who know Markdown can type these at the start of a line:

<div class="ds-table-wrapper">

|Type|To get|
|-|-|
|`-`, `+` or `*` and a space|A bulleted list|
|`1.` and a space|A numbered list|
|`[]` and a space|A checklist, when that feature is on|
|`>` and a space|A quote|
|`##`, `###` or `####` and a space|Heading 1, 2 or 3|

{.ds-table .ds-table-align-top}

</div>

Backspace right after a shortcut turns the text back into what was typed.

### Links
On a desktop, the link button opens a small popover for the web address. Without selected text, the address itself becomes the text of the link. An address without `https://`, such as `example.com`, is completed. When the cursor is in a link, the button shows as pressed, and removes the link.

### Mentions
When this feature is on, typing `@` or using its toolbar button opens a list of people. It works at the start of a line and after a space or bracket, so an email address does not open it.

The first person is already highlighted, so users can keep typing and press Enter. Typing the full name followed by a space or punctuation also adds the mention, when only one person has that name.

A mention is one unit: Backspace first selects it, and a second Backspace removes it. Escape closes the list and keeps the plain text.

### Height
Match the height to the amount of text you expect: a few rows for a short note, more for a lesson description. The editor grows while users type, so they always see the whole text.

### Maximum length
Users can type past the maximum length, so they don't lose text they paste. The editor then becomes invalid, and the error message tells how many characters to remove. Turn on the character count when there is a maximum, so users can see it coming.

### Disabled and read-only
A disabled editor cannot be used, and its value is not submitted with the form. A read-only editor hides the toolbar; users can still select and copy the text.

</section>

<section>

## Touch devices

On phones and tablets the editor works differently, to leave as much room as possible for the text:

- **Toolbar**: only appears while editing, right above the on-screen keyboard. It is one row that scrolls sideways, and the text style select is left out. When the cursor is in a list, the list buttons come first.
- **Mentions**: the list of people fills the width right above the toolbar, and the mention button comes first.
- **Links**: open in a dialog with fields for the text and the web address, and a button to remove an existing link.
- **Full screen**: a button opens the editor full screen, for longer texts. The text, cursor and undo history stay as they were.
- **Footer**: hidden while the keyboard is open.

</section>

<section>

## Content guidelines

- Always give the editor a label that says what to write, such as “Lesson description”.
- Use the hint for information users need while writing, such as who will read the text. Don't put that in the placeholder, because it disappears when users start typing.
- Keep the text in the footer to one short tip.

</section>

<section>

## Related components

- [Text area](/categories/components/text-area/usage): for longer texts without formatting.
- [Text field](/categories/components/text-field/usage): for short, single-line text.
- [Form field](/categories/components/form-field/usage): adds a label, hint and error message to the editor.

</section>
