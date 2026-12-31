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
|`mentions`|No|`<span data-mention="…">`; [register it first](#mentions)|
|`checklist`|No|`<ul data-type="task-list">`; [register it first](#checklists)|
|`character-count`|No|None; shows the number of characters in the footer|

{.ds-table .ds-table-align-top}

</div>

When the value has formatting that needs a feature that is off, the editor keeps the text and drops the formatting. This also happens to text that users paste. Changing `features` later clears the undo history.

`checklist` and `mentions` have their own import, so applications that don't use them don't load their code. Register them once, when your application starts.

</section>

<section>

## Your own features

A feature has everything that one capability of the editor needs, such as its part of the ProseMirror schema, shortcuts and toolbar buttons. Make one with `defineFeature()`; only the `name` is required. This one highlights text:

```js
import { faHighlighter } from '@fortawesome/pro-regular-svg-icons';
import { faHighlighter as fasHighlighter } from '@fortawesome/pro-solid-svg-icons';
import { createMarkItem, defineFeature, RichTextEditor } from '@sl-design-system/rich-text-editor';
import { toggleMark } from 'prosemirror-commands';

export const highlight = defineFeature({
  name: 'highlight',
  icons: [faHighlighter, fasHighlighter],
  marks: {
    highlight: {
      parseDOM: [{ tag: 'mark' }],
      toDOM: () => ['mark', 0]
    }
  },
  keymap: ({ schema }) => ({
    'Mod-Shift-h': toggleMark(schema.marks.highlight)
  }),
  toolbarItems: ({ schema }) => [
    createMarkItem({
      id: 'highlight',
      icon: 'highlighter',
      label: 'Highlight',
      type: schema.marks.highlight
    })
  ]
});

RichTextEditor.register(highlight);
```

```html
<sl-rich-text-editor features="default highlight"></sl-rich-text-editor>
```

- Registering makes the name known to all editors, but does not turn the feature on. An editor only has it when its `features` names it; it is never part of `default`.
- Names are in kebab-case. Registering a name that is already in use throws an error.
- Register features before the editors are on the page. An editor that names an unknown feature logs a warning and works without it. When the feature is registered later, the editor adds it and gets back what it left out of the `value`, unless the user has already changed the text.
- A feature has full access to the editor, so only use code that you trust.

### Options

Give a feature `defaults`, and read them from `options` in its functions. `configure()` returns the same feature with other options, for example to let an application choose the shortcut:

```js
export const highlight = defineFeature({
  name: 'highlight',
  defaults: { shortcut: 'Mod-Shift-h' },
  // …
  keymap: ({ options, schema }) => ({
    [options.shortcut]: toggleMark(schema.marks.highlight)
  })
});

RichTextEditor.register(highlight.configure({ shortcut: 'Mod-Alt-h' }));
```

### Features for one editor

The `features` property also takes an array, which can hold features that only that editor uses. You don't need to register those. In that editor, they replace a registered feature with the same name.

```js
const classMembers = mentions.configure({ source: findClassMembers });

editor.features = ['default', classMembers, '-strike'];
```

Make the feature once and keep using the same object. With a new object, for example from calling `configure()` in a `render()` method, the editor starts over and the undo history is lost.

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

Setting a new `value` starts a new undo history, so users can't undo their way back to an earlier text.

### Sanitize the HTML

The editor removes links with an address that can run code, such as `javascript:`, and keeps their text. Links can be relative, or start with `http:`, `https:`, `mailto:`, `tel:`, `sms:` or `ftp:`.

The editor is still not a security boundary: it keeps `style` and `class` attributes, for example. Anyone can also send a different value to your server without using the editor. Always sanitize the HTML on the server, and before you show it on a page.

</section>

<section>

## Checklists

Register the `checklist` feature once, when your application starts:

```js
import { RichTextEditor } from '@sl-design-system/rich-text-editor';
import { checklist } from '@sl-design-system/rich-text-editor/features/checklist.js';

RichTextEditor.register(checklist);
```

Then name it in the editors that need it:

```html
<sl-rich-text-editor features="default checklist"></sl-rich-text-editor>
```

What users tick while editing is part of the value. Each item has an `id` that stays the same when the text changes, so you can link other data to it:

```html
<ul data-type="task-list">
  <li data-task="2f1c…" data-checked="true"><p>Read chapter 4.2</p></li>
  <li data-task="8ab0…" data-checked="false"><p>Answer the questions</p></li>
</ul>
```

While editing, the editor adds ids to items that don't have one yet.

### Progress of readers

In a read-only editor, the items can't be ticked. To let every reader keep track of their own progress, such as a student who works through an assignment, configure the feature with `progress`:

```js
RichTextEditor.register(
  checklist.configure({
    progress: {
      // Returns the ticks by the id of the item: { '2f1c…': true, '8ab0…': false }
      load: ({ editor, signal }) => loadProgress(editor.dataset.documentId, { signal }),
      save: ({ editor, id, checked }) => saveProgress(editor.dataset.documentId, id, checked)
    }
  })
);
```

```html
<sl-rich-text-editor data-document-id="42" features="default checklist" readonly></sl-rich-text-editor>
```

- The ticks of a reader show on top of those of the author, and never change the `value`. An item that isn't in the result of `load` has the tick of the author.
- Return `{}` from `load` for a reader without progress. When it returns nothing, the reader can't tick the items in that editor.
- `load` is called when the editor becomes read-only, and again when `value` changes. If you show another document with exactly the same text, use a new editor.
- `save` is called right away for every tick, so requests can overlap. Make sure that an older request doesn't overwrite a newer one.
- When the promise from `save` rejects, the item goes back to the last saved state and the reader gets a message. Do any retries inside `save`.
- Items without an id can't be ticked by readers, because there is nothing to save the tick with. Text that was written in the editor always has them.

</section>

<section>

## Mentions

With the `mentions` feature, users type `@` to tag a person. The editor doesn't know who can be mentioned, so register the feature with a `source` that finds the people. Do this once, when your application starts:

```js
import { RichTextEditor } from '@sl-design-system/rich-text-editor';
import { mentions } from '@sl-design-system/rich-text-editor/features/mentions.js';

RichTextEditor.register(
  mentions.configure({
    source: async (query, { signal }) => {
      const response = await fetch(`/api/users?q=${encodeURIComponent(query)}&limit=5`, { signal });

      if (!response.ok) {
        throw new Error('Loading people failed');
      }

      return response.json(); // [{ id, name, description?, avatar? }]
    }
  })
);
```

Then name it in the editors that need it:

```html
<sl-rich-text-editor features="default mentions"></sl-rich-text-editor>
```

For other people in one editor, such as only the members of a class, [use the feature in that editor](#features-for-one-editor) with its own `source`.

- The query is empty right after the `@`. Return useful suggestions then, such as people in the same class or team.
- The people are shown in the order you return them, and all of them are shown, so limit the number.
- The `signal` aborts when the user has typed on and the answer is no longer needed.
- Without a `source`, the button is disabled and `@` stays plain text.

### In the value

A mention is saved with the id of the person, and their name at that moment:

```html
<p>Ask <span class="sl-mention" data-mention="u_81">@Noor Jansen</span> first.</p>
```

Your sanitizer has to allow `span` with `data-mention`. When you show the text yourself, add your own styles for the badge. In an editor you can add these attributes to a mention in the `value`; they change how the badge looks, and are not part of the value you read back:

- `data-self`: the mention is of the person who reads the text.
- `data-deleted`: the account of the person no longer exists.

### Notify people

Send notifications when the text is saved, not when a mention is added, because users remove mentions while they write. Read the ids from the saved text on the server, and check that:

- the `source` only returns people the user is allowed to see,
- the mentioned person is allowed to open the text.

</section>

<section>

## Validation

- `required`: the editor is invalid while it is empty.
- `maxlength`: the editor is invalid when the text is longer. Users can still type past it. Only the text counts, not the HTML.

</section>

<section>

## Height

The `rows` attribute sets how many lines of text are visible at first; the default is 6. The editor grows with the text and never gets smaller than this, so it has no scrollbar of its own.

```html
<sl-rich-text-editor rows="3"></sl-rich-text-editor>
```

Lines are counted as plain text. Headings and the space between paragraphs take more room. Full screen doesn't use `rows`.

</section>

<section>

## Full screen

The full-screen button is shown on touch devices. Add the `allow-fullscreen` attribute to show it everywhere, at the end of the toolbar, or set the `allowFullscreen` property to `false` to never show it.

```js
editor.allowFullscreen = false;
```

You can also call `enterFullscreen()` and `exitFullscreen()`. `enterFullscreen()` does nothing when `allowFullscreen` is `false`, or when the editor is disabled or read-only. Without `allowFullscreen`, it only works on touch devices. The editor emits `sl-enter-fullscreen` and `sl-exit-fullscreen`.

</section>

<section>

## ProseMirror

The editor is built on [ProseMirror](https://prosemirror.net/). Add your own ProseMirror plugins with the `plugins` property; set it before the editor is first rendered. The ProseMirror packages are peer dependencies, so install them in your application as well.

The text is not in the shadow DOM: it is rendered in a `<div slot="content">` that the editor adds to itself. Don't change that element from outside the editor.

</section>

{% include "../component-table.njk" %}
