---
title: Dialog
description: A modal window for focused tasks or decisions.
layout: component
eleventyNavigation:
  key: Dialog
  parent: Overlay
---

`<sl-dialog>` is a modal window that appears on top of the page for a focused task, such as
confirming an action or filling in a short form.

```html {.example .show-source}
<sl-button command="--show-modal" commandfor="example-dialog" variant="primary">Open dialog</sl-button>

<sl-dialog id="example-dialog" close-button>
  <h1 slot="title">Dialog title</h1>
  <p>This is the body of the dialog. Use it for focused tasks or important messages.</p>
  <sl-button slot="primary-actions" command="--close" commandfor="example-dialog">Cancel</sl-button>
  <sl-button slot="primary-actions" variant="primary" command="--close" commandfor="example-dialog">Confirm</sl-button>
</sl-dialog>
```

## Usage

Use a dialog to present critical information or ask for a decision, such as confirming a high-risk
action like deleting data. A dialog also suits short tasks that don't warrant a page of their own,
so users stay in the context of their current workflow.

Keep dialogs concise: don't overload them with lots of data or complex interactions, and only open
a dialog when the user explicitly asks for it, so you don't interrupt them unnecessarily. For a
simple alert or confirmation, the [message dialog](/components/overlay/message-dialog) is more
convenient. For secondary content that needs more room while the user keeps the page in view,
consider a [drawer](/components/overlay/drawer).

Put the title in the `title` slot, the content in the default slot, and the buttons in the
`primary-actions` and `secondary-actions` slots.

The dialog grows with its content. When the content no longer fits, the body scrolls while the
header and actions stay in place. On small screens (600px wide or less) the dialog slides in from
the bottom of the screen, the primary actions move to the top next to the title, and the page
behind it scales down. Add `disable-body-animation` to keep the page behind it unchanged, for
example in hybrid mobile apps.

### Opening and closing

The dialog works with the [Invoker Commands API](https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API),
so you can open and close it from buttons without writing any JavaScript. Point a button at the
dialog with `commandfor` and use one of these commands:

`--show-modal`
: Opens the dialog.

`--close`
: Closes the dialog.

`--request-close`
: Asks the dialog to close. This fires a `cancel` event that can be prevented.

You can also add the `sl-dialog-close` attribute to a button inside the dialog to close it when it
is clicked. From JavaScript, call `showModal()` to open the dialog and `close()` to close it. The
dialog emits `sl-close` once it has closed.

Angular applications can use the `DialogService` to open dialogs programmatically; see the
[Dialog Service documentation in Storybook](https://storybook.sanomalearning.design/?path=/docs/angular_components-dialog-service--documentation).

### Anatomy

<style>
  /* Show this closed dialog inline in the page, instead of in the top layer. */
  #anatomy-dialog::part(dialog) {
    box-shadow: var(--sl-elevation-shadow-overlay);
    display: flex;
    inline-size: 420px;
    margin: 0;
    max-inline-size: 100%;
    min-inline-size: 0;
    opacity: 1;
    position: static;
    scale: 1;
    translate: none;
  }
</style>

<doc-component-anatomy>
  <sl-dialog id="anatomy-dialog" close-button style="display: block;">
    <h1 slot="title">Delete item</h1>
    <p>Are you sure you want to delete this item? This action cannot be undone.</p>
    <sl-button slot="primary-actions">Cancel</sl-button>
    <sl-button slot="primary-actions" variant="primary">Delete</sl-button>
  </sl-dialog>
  <doc-component-anatomy-item selector="[slot='title']" heading="Title">
    Tells users what the dialog is about.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=".sl-close" heading="Close button" optional>
    Lets users dismiss the dialog without taking any of the actions.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(body)" heading="Body">
    Holds the content of the dialog, such as a message or a short form.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(footer-bar)" heading="Actions">
    A button bar that lines up the buttons that complete or cancel the task at the end of the
    dialog, with the most important one last.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(dialog)" heading="Container">
    Raises the dialog above the page, which is dimmed behind it while the dialog is open.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Actions

Place buttons in the `primary-actions` slot, and less prominent actions in the `secondary-actions`
slot. Add `sl-dialog-close` (or a `--close` command) to a button to close the dialog when it is
clicked.

```html {.example .show-source}
<sl-button command="--show-modal" commandfor="actions-dialog" variant="primary">Open dialog</sl-button>

<sl-dialog id="actions-dialog">
  <h1 slot="title">Delete item</h1>
  <p>Are you sure you want to delete this item? This action cannot be undone.</p>
  <sl-button fill="outline" slot="secondary-actions" command="--close" commandfor="actions-dialog">Help</sl-button>
  <sl-button slot="primary-actions" command="--close" commandfor="actions-dialog">Cancel</sl-button>
  <sl-button slot="primary-actions" variant="primary" command="--close" commandfor="actions-dialog">Delete</sl-button>
</sl-dialog>
```

### Close button

Add the `close-button` attribute to show a close (×) button in the top corner.

```html {.example .show-source}
<sl-button command="--show-modal" commandfor="close-dialog" variant="primary">Open dialog</sl-button>

<sl-dialog id="close-dialog" close-button>
  <h1 slot="title">With a close button</h1>
  <p>This dialog has a close button in the top corner.</p>
</sl-dialog>
```

### Disable cancel

By default the dialog can be dismissed with the Escape key or by clicking the backdrop. Add
`disable-cancel` to require the user to use one of the action buttons. We recommend this when the
dialog contains a form that must be submitted or cancelled, so a stray click on the backdrop doesn't
throw away the user's input.

```html {.example .show-source}
<sl-button command="--show-modal" commandfor="nocancel-dialog" variant="primary">Open dialog</sl-button>

<sl-dialog id="nocancel-dialog" disable-cancel>
  <h1 slot="title">Disable cancel</h1>
  <p>You can only close this dialog with the button below.</p>
  <sl-button slot="primary-actions" variant="primary" command="--close" commandfor="nocancel-dialog">Close</sl-button>
</sl-dialog>
```

### Alert dialog

Set `dialog-role="alertdialog"` when the dialog interrupts the user with an urgent message that
needs a response, such as a warning before losing unsaved changes. Screen readers then announce it
as an alert; see [Accessibility](#accessibility).

```html {.example .show-source}
<sl-button command="--show-modal" commandfor="alert-dialog" variant="primary">Close document</sl-button>

<sl-dialog id="alert-dialog" dialog-role="alertdialog">
  <h1 slot="title">Unsaved changes</h1>
  <p>You have unsaved changes. If you close the document now, they will be lost.</p>
  <sl-button slot="primary-actions" command="--close" commandfor="alert-dialog" autofocus>Keep editing</sl-button>
  <sl-button slot="primary-actions" variant="danger" command="--close" commandfor="alert-dialog">Discard changes</sl-button>
</sl-dialog>
```

## Accessibility

The dialog uses the native `<dialog>` element. While it is open, the page behind it is inert:
screen readers and the keyboard can't reach it, so focus stays inside the dialog. When the dialog
closes, the browser moves focus back to the element that had focus before it opened, usually the
button that opened it.

What you need to do:

- Always give the dialog a title. The content of the `title` slot is the accessible name of the
  dialog. Use an `<h1>`: the dialog is a separate layer on top of the page with its own heading
  hierarchy, whatever heading level the page that opens it uses.
- Decide where focus goes when the dialog opens, and put `autofocus` on that element. Without it,
  the dialog focuses the first focusable element it finds, which may not be the one you want. In a
  dialog that asks for a decision, focus the least destructive action, so pressing Enter by accident
  does no harm.
- Use `dialog-role="alertdialog"` only for urgent messages that need a response. For a simple
  alert or confirmation, the [message dialog](/components/overlay/message-dialog) does this for you.
- A dialog with `disable-cancel` can't be closed with Escape, so make sure one of its buttons
  closes it. The close button from `close-button` already has the accessible name "Close".

### Keyboard interactions

| Key         | What it does                                                                                     |
| ----------- | ------------------------------------------------------------------------------------------------ |
| Tab         | Moves focus to the next focusable element in the dialog.                                         |
| Shift + Tab | Moves focus to the previous focusable element in the dialog.                                     |
| Escape      | Closes the dialog, unless `disable-cancel` is set (see [Disable cancel](#disable-cancel)).       |
