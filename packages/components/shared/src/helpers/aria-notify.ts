// Declared here instead of using the DOM type, because TypeScript's DOM lib may not have it yet.
export interface AriaNotifyOptions {
  priority?: 'normal' | 'high';
}

/** Time in ms between calling `ariaNotify()` and passing the message to the browser. */
const DELAY = 150;

/** Whether `ariaNotify()` comes from a polyfill, which announces messages through a live region. */
const isPolyfilled = (): boolean => {
  const notify = Element.prototype.ariaNotify as unknown;

  return (
    typeof notify === 'function' &&
    !Function.prototype.toString.call(notify).includes('[native code]')
  );
};

/** Returns all open modal dialogs in tree order, including those inside (open) shadow roots. */
const findModals = (root: Document | ShadowRoot): HTMLDialogElement[] =>
  Array.from(root.querySelectorAll('*')).flatMap(element => [
    ...(element instanceof HTMLDialogElement && element.matches(':modal') ? [element] : []),
    ...(element.shadowRoot ? findModals(element.shadowRoot) : [])
  ]);

/** Returns the open modal dialog the user is in, if any. */
const getActiveModal = (): HTMLDialogElement | undefined => {
  let node: Node | null = document.activeElement;

  while (node instanceof Element && node.shadowRoot?.activeElement) {
    node = node.shadowRoot.activeElement;
  }

  // With nested dialogs, the focus is in the topmost one
  while (node) {
    if (node instanceof HTMLDialogElement && node.matches(':modal')) {
      return node;
    }

    node =
      node instanceof ShadowRoot
        ? node.host
        : (node instanceof Element && node.assignedSlot) || node.parentNode;
  }

  // The focus is not in a dialog, for example after clicking on text
  return findModals(document).at(-1);
};

/**
 * Announces a message to screen readers, using the native `document.ariaNotify()`. Does nothing in
 * browsers that don't support it.
 *
 * - It notifies from the document, because browsers silently drop notifications from elements that
 *   have no accessibility object, such as most custom elements without a role.
 * - It waits a moment, because VoiceOver otherwise replaces the message with whatever it says about
 *   the focused element when that changes state, changes name or loses focus in the same action.
 * - With a polyfill, it notifies from the open modal dialog, if there is one. The polyfill does not
 *   find dialogs inside shadow roots, and would add its live region to the inert document instead.
 *
 * The message can go out of date while waiting. Pass a function to decide on the message right
 * before it is announced, or call `clearTimeout()` with the returned timer to cancel it.
 *
 * @param message - The message to announce, or a function that returns it. Nothing is announced
 *   when the function returns `undefined`.
 * @param options - The `ariaNotify()` options.
 * @returns The timer of the pending announcement.
 */
export function ariaNotify(
  message: string | (() => string | undefined),
  ...options: [options?: AriaNotifyOptions]
): ReturnType<typeof setTimeout> {
  return setTimeout(() => {
    const announcement = typeof message === 'function' ? message() : message;

    if (announcement !== undefined) {
      const target = (isPolyfilled() && getActiveModal()) || document;

      target.ariaNotify?.(announcement, ...options);
    }
  }, DELAY);
}
