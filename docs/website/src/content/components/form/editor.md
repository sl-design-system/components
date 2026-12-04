---
title: Editor
description: Lets the user write and format rich text, such as headings, lists and links.
layout: component
eleventyNavigation:
  key: Editor
  parent: Form
---

`<sl-editor>` is a rich text editor, for content that needs more formatting than plain text, such as
a description with headings, lists and links.

```html {.example .show-source}
<sl-form-field label="Course description">
  <sl-editor
    value="<p>In this course you learn the <strong>basics of geography</strong>:</p><ul><li><p>Maps and coordinates</p></li><li><p>Climate zones</p></li></ul>"></sl-editor>
</sl-form-field>
```

## Usage

Use the editor when users write longer content that needs structure or emphasis, such as an
assignment description or a message. For plain text, use a [text area](/components/form/text-area)
instead: it is simpler for users and gives you plain text to work with.

The editor is built on [ProseMirror](https://prosemirror.net/). Its `value` is an HTML string, both
to set the initial content and to read what the user wrote. The value is updated when the editor
loses focus. The editor supports paragraphs, headings, quotations, ordered and unordered lists,
code blocks, links, and bold, italic, underlined and strikethrough text.

The editor does not have a toolbar yet, so users format text with keyboard shortcuts.

Wrap it in an [`<sl-form-field>`](/components/form/form-field) to add a label, hint and validation
messages.

### Anatomy

<doc-component-anatomy>
  <sl-editor
    aria-label="Course description"
    value="<h2>Geography</h2><p>Learn the <strong>basics</strong> of maps and climate zones.</p>"></sl-editor>
  <doc-component-anatomy-item selector=".mount" heading="Content">
    The formatted text users write and edit.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=":host" heading="Container">
    Gives the editor its border, background and clickable area.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Value

Set `value` to an HTML string to fill the editor. For longer content, set the `value` property from
JavaScript.

```html {.example .show-source}
<sl-editor aria-label="Assignment" id="editor-value-example"></sl-editor>
<script type="module">
  document.getElementById('editor-value-example').value = `
    <h2>Assignment</h2>
    <p>Write a short report about a country of your choice. Include:</p>
    <ol>
      <li><p>Its <strong>capital</strong> and largest cities</p></li>
      <li><p>Its climate</p></li>
      <li><p>A map with its neighbouring countries</p></li>
    </ol>
    <blockquote><p>Hand in your report before Friday.</p></blockquote>
  `;
</script>
```

## Accessibility

`<sl-editor>` has the `textbox` role and is marked as multi-line, so screen readers announce it as
an editable text area. Formatting in the content, such as headings and lists, is stored as real HTML
elements, not only as styling.

Give the editor a label by wrapping it in an [`<sl-form-field>`](/components/form/form-field/#accessibility).
Without a form field or label, give it an accessible name with `aria-label`.

```html
<sl-editor aria-label="Course description"></sl-editor>
```

Because the editor has no toolbar yet, users can only format text with the keyboard shortcuts below.
Tell users about them, for example in the hint of the form field. Tab is not used by the editor, so
it always moves focus out of the editor.

### Keyboard interactions

On macOS, use Cmd instead of Ctrl.

| Key                      | Action                               |
| ------------------------ | ------------------------------------ |
| Ctrl+B                   | Makes the selected text bold.        |
| Ctrl+I                   | Makes the selected text italic.      |
| Ctrl+U                   | Underlines the selected text.        |
| Enter                    | Starts a new paragraph or list item. |
| Shift+Enter / Ctrl+Enter | Inserts a line break.                |
| Ctrl+Z                   | Undoes the last change.              |
| Ctrl+Shift+Z             | Redoes the last undone change.       |
