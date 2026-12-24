/**
 * The `sl-dialog-toggle` event, as `<sl-dialog>` emits it: `detail.dialog` is the native dialog
 * element, `detail.open` whether it opened or closed.
 */
export type DialogToggleEvent = CustomEvent<{ dialog: HTMLDialogElement; open: boolean }>;

/**
 * Dispatches an `sl-dialog-toggle` event, like `<sl-dialog>` does, for a modal dialog that is not
 * an `<sl-dialog>`. The event is composed, so it reaches the document from inside a shadow root.
 */
export const dispatchDialogToggle = (
  target: EventTarget,
  dialog: HTMLDialogElement,
  open: boolean
): void => {
  target.dispatchEvent(
    new CustomEvent('sl-dialog-toggle', { bubbles: true, composed: true, detail: { dialog, open } })
  );
};

let patched = false;

/**
 * Wraps `HTMLDialogElement.prototype.showModal` and `close`, so every modal dialog reports itself
 * with an `sl-dialog-toggle` event; including dialogs in (closed) shadow roots of third-party
 * components. This patches a global, so it is only done when a stack asks for it with
 * `follow-dialogs="patch"`.
 */
export const patchModalDialogs = (): void => {
  if (patched) {
    return;
  }

  patched = true;

  const { close, showModal } = HTMLDialogElement.prototype;

  HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
    showModal.call(this);
    dispatchDialogToggle(this, this, true);
  };

  HTMLDialogElement.prototype.close = function (this: HTMLDialogElement, returnValue?: string) {
    const wasOpen = this.open;

    close.call(this, returnValue);

    if (wasOpen) {
      dispatchDialogToggle(this, this, false);
    }
  };
};
