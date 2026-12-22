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
 * @param args - The message to announce, and optionally the `ariaNotify()` options.
 */
export function ariaNotify(...args: Parameters<Document['ariaNotify']>): void {
  setTimeout(() => document.ariaNotify?.(...args), DELAY);
}
