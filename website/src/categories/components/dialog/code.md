---
title: Dialog code
tags: code
APIdescription: Component has a range of properties to define the experience in different use cases.
eleventyNavigation:
  parent: Dialog
  key: DialogCode
---
<section>
<div class="ds-example">
<sl-button id="open-button-code" fill="solid" variant="primary">Open dialog</sl-button>
<sl-dialog id="dialog-example-code">
<h1 slot="title">Dialog title</h1>
Dolore nulla ad magna nostrud cillum veniam sint et consectetur anim Lorem. Sint fugiat id deserunt magna et
tempor veniam eu fugiat fugiat. Fugiat mollit sint labore adipisicing do mollit eu dolore nulla enim cillum.<br/><br/>
Pariatur amet occaecat dolor consectetur aliqua mollit est aliquip irure cupidatat. Reprehenderit consectetur
anim sunt voluptate dolor aute non enim aliqua sit. Occaecat irure ullamco aliquip minim labore occaecat dolor
magna duis. Voluptate tempor amet cupidatat officia labore ipsum ad do.
<sl-button slot="primary-actions" sl-dialog-close autofocus>Close</sl-button>
</sl-dialog>
</div>

<div class="ds-code">

  ```html
<!--The trigger-->
<sl-button id="open-button" fill="solid" variant="primary">Open dialog</sl-button>

<!--The dialog-->
<sl-dialog id="dialog-example">
    <h1 slot="title">Dialog title</h1>
    Dolore nulla ad magna nostrud cillum...
    <sl-button slot="primary-actions" sl-dialog-close autofocus>Close</sl-button>
</sl-dialog>

<!--Event binding-->
<script>
    const openBtn = document.querySelector("#open-button");
    const dialogExample = document.querySelector("#dialog-example");

    openBtn.addEventListener("click", () => {
      if (dialogExample) {
        dialogExample.showModal();
      }
    })
</script>
  ```

</div>
</section>
<ds-install-info link-in-navigation package="dialog"></ds-install-info>

<section>

## Angular service

Angular applications can use the `DialogService` to open and manage dialogs programmatically. See the [Dialog Service documentation in Storybook](https://storybook.sanomalearning.design/?path=/docs/angular_components-dialog-service--documentation) for Angular examples and API details.

</section>

<section>

## Responsive behavior

The button-bar component in the footer will automatically stack the buttons vertically when the viewport is smaller than 600px. This behavior is enabled by default.

</section>

<section>

## Closing and cancelling

Add `sl-dialog-close` to a button that completes the task, and `sl-dialog-cancel` to a button that cancels it. The value of either attribute becomes the return value of the dialog.

```html
<sl-button slot="primary-actions" sl-dialog-cancel>Cancel</sl-button>
<sl-button slot="primary-actions" variant="primary" sl-dialog-close="saved">Save</sl-button>
```

Cancelling emits an `sl-cancel` event first; call `preventDefault()` on it to keep the dialog open, for example to confirm discarding changes. The dialog is cancelled by a button with `sl-dialog-cancel`, the close button, `requestClose()`, and by the user, as set with `closedby`:

| `closedby` | The user can cancel the dialog by |
| --- | --- |
| `any` (default) | Pressing Escape, or clicking outside the dialog |
| `closerequest` | Pressing Escape |
| `none` | Only an action in the dialog |

{.ds-table .ds-table-align-top}

Browsers that do not support `closedby` yet, such as Safari, need the `dialog-closedby-polyfill`, see [add polyfills](/categories/getting-started/developers/#add-polyfills). Without it, clicking outside the dialog does not cancel it in those browsers.

On mobile, a first primary action with `sl-dialog-cancel` is shown as an icon-only ✕ button at the start of the header, named after the label of the button.

</section>

<section>

## Commands

The `<sl-dialog>` component supports the [Invoker Commands API](https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API). This allows you to open and close dialogs declaratively using `<sl-button>`, without needing any JavaScript.

Set the `command` attribute on an `<sl-button>` to specify the action, and the `commandfor` attribute to reference the `id` of the dialog:

| Command | Description |
| --- | --- |
| `--show-modal` | Opens the dialog as a modal |
| `--close` | Closes the dialog |
| `--request-close` | Cancels the dialog, emitting an `sl-cancel` event that can be prevented |

{.ds-table .ds-table-align-top}

<div class="ds-example">
  <div class="ds-example__code-wrapper">
    <sl-button command="--show-modal" commandfor="invoker-dialog" variant="primary">Open dialog</sl-button>
    <sl-dialog id="invoker-dialog">
      <span slot="title">Dialog title</span>
      <p>This dialog was opened using the Invoker Commands API. No JavaScript needed!</p>
      <sl-button command="--close" commandfor="invoker-dialog" slot="primary-actions" autofocus>Close</sl-button>
    </sl-dialog>
  </div>
</div>

<div class="ds-code">

  ```html
  <sl-button command="--show-modal" commandfor="my-dialog" variant="primary">Open dialog</sl-button>
  <sl-dialog id="my-dialog">
    <span slot="title">Dialog title</span>
    <p>This dialog was opened using the Invoker Commands API. No JavaScript needed!</p>
    <sl-button command="--close" commandfor="my-dialog" slot="primary-actions" autofocus>Close</sl-button>
  </sl-dialog>
  ```

</div>
</section>

<section>

## Migrating to SLDS Dialog

When using the dialog in an existing application, and more importantly, using existing code in the contents of the dialog there are a few caveats. Please read our [overlay guidelines](/categories/guidelines/overlays/) on possible issues that can occur and how to prevent or solve them.
</section>

{% include "../component-table.njk" %}


<script>
  const openBtnCode = document.querySelector("#open-button-code");
  const dialogExampleCode = document.querySelector("#dialog-example-code");

  openBtnCode.addEventListener("click", () => {
    if (dialogExampleCode) {
      dialogExampleCode.showModal();
    }
  })

</script>
