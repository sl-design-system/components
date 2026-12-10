declare global {
  interface GlobalEventHandlersEventMap {
    'sl-modal-toggle': SlModalToggleEvent;
  }
}

/**
 * Emitted when a modal dialog opens or closes. There is no event for changes to the top layer, and
 * `toggle` events of dialogs inside shadow roots don't reach the document; components with a modal
 * dialog in their shadow root dispatch this event instead, so others (like the notification stack)
 * can follow it into the top layer.
 */
export type SlModalToggleEvent = CustomEvent<{ dialog: HTMLDialogElement; open: boolean }>;
