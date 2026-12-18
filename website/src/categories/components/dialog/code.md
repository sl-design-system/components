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

Angular applications can use `DialogService` to create a dialog, provide data and receive a typed result. Import the service and `DialogRef` from `@sl-design-system/angular`. Install `@sl-design-system/dialog` and `@sl-design-system/button` with the Angular wrappers.

{% raw %}
```ts
import { Component, DestroyRef, Inject, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DialogRef, DialogService } from '@sl-design-system/angular';
import { ButtonComponent } from '@sl-design-system/angular/button';

@Component({
  selector: 'app-delete-confirmation',
  imports: [ButtonComponent],
  template: `
    <h1 slot="title">Delete project</h1>
    <p>Delete {{ data.name }}? This action cannot be undone.</p>
    <sl-button slot="primary-actions" autofocus (click)="ref.close(false)">Cancel</sl-button>
    <sl-button slot="primary-actions" variant="danger" (click)="ref.close(true)">Delete</sl-button>
  `
})
export class DeleteConfirmationComponent {
  readonly ref = inject(DialogRef<boolean>);
  constructor(@Inject('DIALOG_DATA') readonly data: { name: string }) {}
}

@Component({
  selector: 'app-delete-project',
  imports: [ButtonComponent],
  template: `
    <sl-button (click)="confirm()">Delete project</sl-button>
    <span role="status">{{ confirmed() ? 'Deletion confirmed.' : '' }}</span>
  `
})
export class DeleteProjectComponent {
  private readonly dialogs = inject(DialogService);
  private readonly destroyRef = inject(DestroyRef);
  readonly confirmed = signal(false);

  confirm(): void {
    this.dialogs.showModal<DeleteConfirmationComponent, boolean>({
      component: DeleteConfirmationComponent,
      data: { name: 'Algebra workbook' },
      closeButton: true
    }).afterClosed().pipe(takeUntilDestroyed(this.destroyRef)).subscribe(result => {
      if (result === true) this.confirmed.set(true);
    });
  }
}
```
{% endraw %}

`afterClosed()` emits the value passed to `close()` or `undefined` when dismissed, then completes. Check the expected result explicitly before performing a destructive action. Pass a cancellation result from the dialog rather than interpreting every truthy value as confirmation. For more options, see the [Dialog Service documentation in Storybook](https://storybook.sanomalearning.design/?path=/docs/angular_components-dialog-service--documentation).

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

<section>

## Content lifecycle and focus

The Angular service creates the dialog in `document.body`, renders the supplied Angular component and moves its rendered child nodes into `sl-dialog`. The component host itself is not moved. Put title and action slots on the projected elements; selectors or listeners depending on the original host containing those nodes will not reach them after the move. Use a content element reference or `dialogRef.dialog` when locating the dialog's current content. Apply theme tokens high enough in the document for a body-level dialog to inherit them.

The service opens after an animation frame; Angular's `ngAfterViewInit` does not mean the modal is already open. The service does not expose an `afterOpened()` hook. Prefer `autofocus` for the initial target. For later focus changes triggered by user interaction, await the target control's `updateComplete` before calling its public `focus()` method. For destructive confirmations, a cancel action is often a useful initial target.

Test Tab and Shift+Tab across content and footer, nested overlays, Escape, and focus restoration to the opener. If the opener was removed, explicitly choose another useful destination. For a search field inside a dialog, decide whether Escape first clears its nonempty value or immediately closes the dialog; handle the key on the actual content when that policy requires interception.

A custom application focus trap is not part of the service API. Before adding one, reproduce the problem in supported browsers with the installed component versions. Native dialogs can allow focus to browser UI; that differs from focus moving to an actionable background element. Avoid stacking multiple independent focus traps around slotted controls.

Existing Angular Material dialogs can contain SLDS buttons and form controls. The `mat-dialog-close` and `DialogRef` APIs belong to different overlay owners: retain the closing API for the container actually opening the dialog. Test third-party dropdowns carefully when migrating the container to a native top-layer modal; see [overlay guidelines](/categories/guidelines/overlays/).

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
