---
title: Rich text editor code
tags: code
APIdescription: The rich text editor is a form control with HTML as its value. Use the properties to choose the features and to set the state.
eleventyNavigation:
  parent: Rich text editor
  key: RichTextEditorCode
---
<section class="no-heading">

<div class="ds-example">

<sl-form-field label="Assignment steps" style="inline-size: 100%">
  <sl-rich-text-editor features="bold italic link checklist history character-count" maxlength="500" placeholder="Describe the steps…">
    <span slot="footer">Type [] to start a checklist</span>
  </sl-rich-text-editor>
</sl-form-field>

</div>

<div class="ds-code">

  ```html
  <sl-form-field label="Assignment steps">
    <sl-rich-text-editor
      features="bold italic link checklist history character-count"
      maxlength="500"
      placeholder="Describe the steps…">
      <span slot="footer">Type [] to start a checklist</span>
    </sl-rich-text-editor>
  </sl-form-field>
  ```

</div>

</section>
<ds-install-info link-in-navigation package="rich-text-editor"></ds-install-info>
<section>

## Features

The `features` attribute sets what users can do. It is a list of names, separated by spaces and read from left to right:

- a name adds that feature,
- `default` adds the standard set,
- a name with a `-` in front removes that feature.

```html
<!-- The standard set, the same as without the attribute -->
<sl-rich-text-editor features="default"></sl-rich-text-editor>

<!-- The standard set with a checklist, without strikethrough -->
<sl-rich-text-editor features="default checklist -strike"></sl-rich-text-editor>

<!-- Only bold, italic and links -->
<sl-rich-text-editor features="bold italic link"></sl-rich-text-editor>
```

<div class="ds-table-wrapper">

|Name|In `default`|HTML in the value|
|-|-|-|
|`bold`|Yes|`<strong>`|
|`italic`|Yes|`<em>`|
|`underline`|Yes|`<u>`|
|`strike`|Yes|`<del>`|
|`link`|Yes|`<a href="…">`|
|`headings`|Yes|`<h2>`, `<h3>` and `<h4>` from the text style select|
|`bullet-list`|Yes|`<ul>`|
|`ordered-list`|Yes|`<ol>`|
|`quote`|Yes|`<blockquote>`|
|`history`|Yes|None; adds undo and redo|
|`code`|No|`<code>`|
|`checklist`|No|`<ul data-type="task-list">`|
|`character-count`|No|None; shows the number of characters in the footer|

{.ds-table .ds-table-align-top}

</div>

When the value has formatting that needs a feature that is off, the editor keeps the text and drops the formatting. This also happens to text that users paste. Changing `features` later clears the undo history.

The code for `checklist` is only loaded when an editor uses it. Until then the text can't be edited; `await editor.updateComplete` waits for it.

</section>

<section>

## Value

The `value` is an HTML string, and an empty string when there is no text. The editor may write the HTML a little differently from what you set; for example, `<b>` becomes `<strong>`.

```js
const editor = document.querySelector('sl-rich-text-editor');

editor.value = '<p>Read <a href="https://example.com">chapter 4.2</a> first.</p>';

editor.addEventListener('sl-change', event => {
  console.log(event.detail); // The new HTML
});
```

`sl-change` is emitted when the focus leaves the editor and the user has changed the text, not while typing.

### Sanitize the HTML

The editor is not a security boundary. It keeps the address of a link as it is, including `javascript:` addresses, and keeps `style` and `class` attributes. Anyone can also send a different value to your server without using the editor. Always sanitize the HTML on the server, and before you show it on a page.

### Checklists

Each item in a checklist has an `id` that stays the same when the text changes, so you can link other data to it:

```html
<ul data-type="task-list">
  <li data-task="2f1c…" data-checked="true"><p>Read chapter 4.2</p></li>
  <li data-task="8ab0…" data-checked="false"><p>Answer the questions</p></li>
</ul>
```

The editor adds the ids to items that don't have one yet.

</section>

<section>

## Validation

- `required`: the editor is invalid while it is empty.
- `maxlength`: the editor is invalid when the text is longer. Users can still type past it. Only the text counts, not the HTML.

</section>

<section>

## Full screen

The full-screen button is shown on touch devices. Set the `expandable` property to `true` to show it everywhere, or to `false` to never show it.

```js
editor.expandable = false;
```

You can also call `expand()` and `collapse()`. `expand()` does nothing when the editor is not expandable, disabled or read-only. The editor emits `sl-expand` and `sl-collapse`.

</section>

<section>

## ProseMirror

The editor is built on [ProseMirror](https://prosemirror.net/). Add your own ProseMirror plugins with the `plugins` property; set it before the editor is first rendered. The ProseMirror packages are peer dependencies, so install them in your application as well.

The text is not in the shadow DOM: it is rendered in a `<div slot="content">` that the editor adds to itself. Don't change that element from outside the editor.

</section>

{% include "../component-table.njk" %}
