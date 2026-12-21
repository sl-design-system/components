import { localized } from '@lit/localize';
import { EventsController } from '@sl-design-system/shared';
import { type CSSResultGroup, LitElement, type TemplateResult, html } from 'lit';
import styles from './announcer.css' with { type: 'css' };

declare global {
  interface GlobalEventHandlersEventMap {
    'sl-announce': SlAnnounceEvent;
  }

  interface HTMLElementTagNameMap {
    'sl-announcer': Announcer;
  }
}

/** @deprecated Use the native `ariaNotify()` method instead. */
export type SlAnnounceEvent = CustomEvent<{
  message: string;
  urgency?: 'polite' | 'assertive';
  force?: boolean;
}>;

/**
 * Utility that serves as a recipient for all live-aria notifications and supplies them for
 * screenreaders from a central place in your application.
 *
 * ```html
 * <sl-announcer></sl-announcer>
 * ```
 *
 * @deprecated Use the native `document.ariaNotify()` method instead:
 * https://developer.mozilla.org/en-US/docs/Web/API/Document/ariaNotify
 */
@localized()
export class Announcer extends LitElement {
  /** @internal */
  static override styles: CSSResultGroup = styles;

  #events = new EventsController(this, {});

  /** Counter used to make forced announcements unique for screen reader deduplication. */
  #forceCounter = 0;

  override connectedCallback(): void {
    super.connectedCallback();

    this.#events.listen(document.body, 'sl-announce', this.#onLiveEvent);
  }

  override render(): TemplateResult {
    return html`
      <ul aria-live="polite" aria-atomic="false"></ul>
      <ul aria-live="assertive" aria-atomic="false"></ul>
    `;
  }

  #onLiveEvent(event: SlAnnounceEvent) {
    const container = this.renderRoot.querySelector(
      `[aria-live="${event.detail.urgency || 'polite'}"]`
    );

    const messageNode = document.createElement('li');

    if (event.detail.force) {
      this.#forceCounter++;
      // Append invisible zero width spaces to make each message unique for screen readers.
      // We use % 4 so the suffix cycles through 1 – 4 characters, which is enough to avoid
      // duplicates while messages are still in the live region (removed after 500ms).
      messageNode.innerText = event.detail.message + '\u200B'.repeat((this.#forceCounter % 4) + 1);
    } else if (container?.textContent?.indexOf(event.detail.message) === -1) {
      // make sure the message is not already in the container
      messageNode.innerText = event.detail.message;
    } else {
      return;
    }

    container?.appendChild(messageNode);
    setTimeout(() => {
      messageNode.remove();
    }, 500);
  }
}
