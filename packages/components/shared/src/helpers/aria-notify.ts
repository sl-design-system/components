// Declared here instead of using the DOM type, because TypeScript's DOM lib may not have it yet.
export interface AriaNotifyOptions {
  priority?: 'normal' | 'high';
}

/** Time in ms between calling `ariaNotify()` and passing the message to the browser. */
const DELAY = 150;

/**
 * Announces a message to screen readers, using the native `document.ariaNotify()`. Does nothing in
 * browsers that don't support it.
 *
 * - It notifies from the document, because browsers silently drop notifications from elements that
 *   have no accessibility object, such as most custom elements without a role.
 * - It waits a moment, because VoiceOver otherwise replaces the message with whatever it says about
 *   the focused element when that changes state, changes name or loses focus in the same action.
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
      document.ariaNotify?.(announcement, ...options);
    }
  }, DELAY);
}
