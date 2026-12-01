---
title: Message dialog
layout: component
eleventyNavigation:
  key: Message dialog
  parent: Overlay
---

```js
import { MessageDialog } from '@sl-design-system/message-dialog';

// Show a simple alert dialog and wait for the user to dismiss it
await MessageDialog.alert('Your changes have been saved.');
```

The message dialog is a convenience API for showing simple alert and confirmation dialogs — the
design system equivalent of `window.alert()` and `window.confirm()`. Rather than placing an element
in your markup, you call a static method that shows the dialog and returns a promise.

## Usage

Use a message dialog when the user must see a short message or make a yes/no decision before
continuing, such as confirming that an item will be permanently deleted.

Don't use it for anything that needs more than a message and a few buttons, like a form or rich
content; use the [dialog](/components/overlay/dialog) instead. For information that doesn't need
the user's attention right away, prefer a non-blocking
[inline message](/components/status/inline-message) over interrupting the user.

### Anatomy

<style>
  /* Show this closed message dialog inline in the page, instead of in the top layer. */
  #anatomy-message-dialog::part(dialog) {
    box-shadow: var(--sl-elevation-shadow-overlay);
    display: flex;
    margin: 0;
    max-inline-size: 100%;
    opacity: 1;
    position: static;
    scale: 1;
  }
</style>

<doc-component-anatomy>
  <sl-message-dialog
    id="anatomy-message-dialog"
    style="display: block;"
    data-config='{
      "title": "Delete item",
      "message": "Are you sure you want to delete this item? This action cannot be undone.",
      "buttons": [
        { "text": "Cancel", "fill": "outline", "variant": "primary" },
        { "text": "Delete", "variant": "primary" }
      ]
    }'></sl-message-dialog>
  <doc-component-anatomy-item slot="list" selector="h1" heading="Title">
    Tells users what the message is about.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item slot="list" selector="p" heading="Message">
    Explains what happened or what the user is about to do.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item slot="list" selector="sl-button-bar" heading="Buttons">
    Lets users dismiss the dialog or confirm the action, with the most important button last.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item slot="list" selector="::part(dialog)" heading="Container">
    Raises the dialog above the page, which is dimmed behind it while the dialog is open.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Alert

`MessageDialog.alert()` shows a message with a single OK button. It resolves when the user
dismisses it.

```html {.example}
<sl-button data-message-dialog='{ "method": "alert", "args": ["Your changes have been saved.", "Success"] }'>
  Show alert
</sl-button>
```

```js
import { MessageDialog } from '@sl-design-system/message-dialog';

await MessageDialog.alert('Your changes have been saved.');

// With a custom title
await MessageDialog.alert('Your changes have been saved.', 'Success');
```

### Confirm

`MessageDialog.confirm()` shows a message with OK and Cancel buttons and resolves to a boolean
indicating the user's choice.

```html {.example}
<sl-button data-message-dialog='{ "method": "confirm", "args": ["Are you sure you want to delete this item?", "Delete item"] }'>
  Show confirm
</sl-button>
```

```js
import { MessageDialog } from '@sl-design-system/message-dialog';

const confirmed = await MessageDialog.confirm('Are you sure you want to delete this item?', 'Delete item');

if (confirmed) {
  // proceed with the deletion
}
```

### Custom dialogs

For full control over the message, title and buttons, use `MessageDialog.show()` with a
configuration object.

```html {.example}
<sl-button data-message-dialog='{ "method": "show", "args": [{ "title": "Unsaved changes", "message": "You have unsaved changes. What would you like to do?", "buttons": [{ "text": "Discard", "value": "discard", "variant": "danger" }, { "text": "Keep editing", "value": "keep", "variant": "primary" }] }] }'>
  Show custom dialog
</sl-button>
```

```js
import { MessageDialog } from '@sl-design-system/message-dialog';

const result = await MessageDialog.show({
  title: 'Unsaved changes',
  message: 'You have unsaved changes. What would you like to do?',
  buttons: [
    { text: 'Discard', value: 'discard', variant: 'danger' },
    { text: 'Keep editing', value: 'keep', variant: 'primary' }
  ]
});
```

## API

See the [API reference](/api-reference/sl-message-dialog) for all properties and methods.
