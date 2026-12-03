---
title: Message dialog
description: A dialog for short messages and confirmations.
layout: component
eleventyNavigation:
  key: Message dialog
  parent: Overlay
---

The message dialog is a convenience API for showing simple alert and confirmation dialogs — the
design system equivalent of `window.alert()` and `window.confirm()`. Rather than placing an element
in your markup, you call a static method that shows the dialog and returns a promise.

```html {.example .show-source}
<sl-button id="message-dialog-button" variant="primary">Save changes</sl-button>

<script type="module">
  import { MessageDialog } from '@sl-design-system/message-dialog';

  document.querySelector('#message-dialog-button').addEventListener('click', async () => {
    // Show a simple alert dialog and wait for the user to dismiss it
    await MessageDialog.alert('Your changes have been saved.');
  });
</script>
```

## Usage

Use a message dialog when the user must see a short message or make a yes/no decision before
continuing, such as confirming that an item will be permanently deleted.

Don't use it for anything that needs more than a message and a few buttons, like a form or rich
content; use the [dialog](/components/overlay/dialog) instead. Only show a message dialog when the
user's own action calls for it: for information that doesn't need the user's attention right away,
prefer a non-blocking [inline message](/components/status/inline-message) over interrupting the
user.

There are three methods, from simple to flexible:

`MessageDialog.alert(message, title?)`
: Shows a message with an OK button. The title defaults to "Alert".

`MessageDialog.confirm(message, title?)`
: Shows a message with Cancel and OK buttons. The title defaults to "Confirm".

`MessageDialog.show(config)`
: Shows a dialog with your own title, message and buttons.

Each method returns a promise that resolves once the user closes the dialog: with the value of the
button they clicked, or `undefined` when they cancel the dialog with the Escape key or by clicking
the backdrop.

Angular applications can use the `MessageDialogService` instead; see the
[Message Dialog Service documentation in Storybook](https://storybook.sanomalearning.design/?path=/docs/angular_components-message-dialog-service--documentation).

### Anatomy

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
  <doc-component-anatomy-item selector="h1" heading="Title">
    Tells users what the message is about.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="p" heading="Message">
    Explains what happened or what the user is about to do.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-button-bar" heading="Buttons">
    Lets users dismiss the dialog or confirm the action, with the most important button last.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="dialog" heading="Container">
    Raises the dialog above the page, which is dimmed behind it while the dialog is open.
  </doc-component-anatomy-item>
</doc-component-anatomy>

<script type="module">
  // The message dialog has no CSS parts, so show this closed dialog inline in the page (instead of
  // in the top layer) with a stylesheet in its shadow root.
  await customElements.whenDefined('sl-message-dialog');

  const dialog = document.querySelector('#anatomy-message-dialog'),
    sheet = new CSSStyleSheet();

  sheet.replaceSync(`
    dialog:not([open]) {
      box-shadow: var(--sl-elevation-shadow-overlay);
      display: flex;
      margin: 0;
      max-inline-size: 100%;
      opacity: 1;
      position: static;
      scale: 1;
    }
  `);

  dialog.shadowRoot.adoptedStyleSheets = [...dialog.shadowRoot.adoptedStyleSheets, sheet];
</script>

## Examples

### Alert

`MessageDialog.alert()` shows a message with a single OK button, and an optional title. It resolves
when the user dismisses it. Use it to inform the user about something important, not for every
message, since it interrupts their workflow.

```html {.example}
<sl-button id="alert-button">Show alert</sl-button>

<script type="module">
  import { MessageDialog } from '@sl-design-system/message-dialog';

  document.querySelector('#alert-button').addEventListener('click', async () => {
    await MessageDialog.alert('Your changes have been saved.', 'Success');
  });
</script>
```

### Confirm

`MessageDialog.confirm()` shows a message with OK and Cancel buttons. It resolves to `true` when the
user clicks OK, `false` when they click Cancel, and `undefined` when they cancel the dialog. Since
"OK" and "Cancel" are not very descriptive, consider `MessageDialog.show()` with buttons that name
the action.

```html {.example}
<sl-button id="confirm-button">Show confirm</sl-button>

<script type="module">
  import { MessageDialog } from '@sl-design-system/message-dialog';

  document.querySelector('#confirm-button').addEventListener('click', async () => {
    const confirmed = await MessageDialog.confirm('Are you sure you want to delete this item?', 'Delete item');

    if (confirmed) {
      // proceed with the deletion
    }
  });
</script>
```

### Custom dialogs

For full control over the message, title and buttons, use `MessageDialog.show()` with a
configuration object. It resolves to the `value` of the button the user clicked. Each button takes
a `text` and optionally a `value`, a `variant` and `fill` (as on a [button](/components/actions/button)),
and `autofocus` to give it focus when the dialog opens.

```html {.example}
<sl-button id="custom-dialog-button">Show custom dialog</sl-button>

<script type="module">
  import { MessageDialog } from '@sl-design-system/message-dialog';

  document.querySelector('#custom-dialog-button').addEventListener('click', async () => {
    const result = await MessageDialog.show({
      title: 'Unsaved changes',
      message: 'You have unsaved changes. What would you like to do?',
      buttons: [
        { text: 'Discard', value: 'discard', variant: 'danger' },
        { text: 'Keep editing', value: 'keep', variant: 'primary', autofocus: true }
      ]
    });
  });
</script>
```

### Disable cancel

By default the user can cancel the message dialog with the Escape key or by clicking the backdrop.
Set `disableCancel: true` in the configuration to make the user pick one of the buttons.

```html {.example}
<sl-button id="disable-cancel-dialog-button">Show dialog</sl-button>

<script type="module">
  import { MessageDialog } from '@sl-design-system/message-dialog';

  document.querySelector('#disable-cancel-dialog-button').addEventListener('click', async () => {
    const result = await MessageDialog.show({
      title: 'Session expired',
      message: 'Your session has expired. Sign in again to continue.',
      buttons: [{ text: 'Sign in', value: 'sign-in', variant: 'primary', autofocus: true }],
      disableCancel: true
    });
  });
</script>
```

## Accessibility

The message dialog has the `alertdialog` role, so screen readers announce it as a message that needs
the user's immediate attention. It is labelled by its title. Like the
[dialog](/components/overlay/dialog#accessibility), it is modal: the page behind it is inert and
focus stays inside it. When it closes, focus returns to the element that had focus before it
opened, usually the button that opened it.

`alert()` focuses the OK button and `confirm()` focuses Cancel, so pressing Enter by accident never
confirms an action. With `show()`, you choose: set `autofocus` on the least destructive button.
Without it, focus goes to the first button.

What you need to do:

- Write a title that says what the dialog is about on its own. When the dialog opens, screen
  readers announce the title and the focused button, and not always the message.
- Use button texts that name the action, such as "Delete" and "Keep editing", rather than "OK" and
  "Cancel", so users can choose without rereading the message.
- With `disableCancel`, Escape and the backdrop don't close the dialog, so always give it at least
  one button.

### Keyboard interactions

| Key         | What it does                                                                                       |
| ----------- | -------------------------------------------------------------------------------------------------- |
| Tab         | Moves focus to the next button.                                                                    |
| Shift + Tab | Moves focus to the previous button.                                                                |
| Escape      | Cancels the dialog, unless `disableCancel` is set (see [Disable cancel](#disable-cancel)).         |
