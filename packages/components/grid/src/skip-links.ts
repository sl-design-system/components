import { msg } from '@lit/localize';
import { type Constructor } from '@open-wc/dedupe-mixin';
import { positionPopover } from '@sl-design-system/shared';
import { type LitElement, type TemplateResult, html } from 'lit';
import { property } from 'lit/decorators.js';

export interface GridSkipLinksMixinInterface {
  /** Hide the skip links. */
  noSkipLinks?: boolean;

  /** @internal */
  renderSkipLink(position: 'start' | 'end'): TemplateResult;
}

/**
 * Mixin that adds links before and after the table, for keyboard users to skip all the tab stops
 * inside the table.
 */
export function GridSkipLinksMixin<T extends Constructor<LitElement>>(
  constructor: T
): T & Constructor<GridSkipLinksMixinInterface> {
  class GridSkipLinksImpl extends constructor {
    /**
     * Hide the skip links. Use when there are not tab stops in the table or the table only has a
     * few rows with limited tab stops.
     */
    @property({ type: Boolean, reflect: true, attribute: 'no-skip-links' }) noSkipLinks?: boolean;

    /** @internal Renders the link at the start or end of the table, which skips to the other one. */
    renderSkipLink(position: 'start' | 'end'): TemplateResult {
      const destination = position === 'start' ? 'end' : 'start';

      return html`
        <a
          id="table-${position}"
          href="#table-${destination}"
          class="skip-link-${position}"
          @click=${(event: Event) => this.#onClick(event, destination)}
          @focus=${(event: Event & { target: HTMLElement }) => this.#onFocus(event, position)}
          >${
            position === 'start'
              ? msg('Skip to end of table', { id: 'sl.grid.skipToEndOfTable' })
              : msg('Skip to start of table', { id: 'sl.grid.skipToStartOfTable' })
          }</a
        >
      `;
    }

    #onClick(event: Event, destination: 'start' | 'end'): void {
      // Not all frameworks work well with hash links, so we need to prevent the default behavior
      // and focus the target manually
      event.preventDefault();

      this.renderRoot
        .querySelector('table')
        ?.scrollIntoView({ behavior: 'instant', block: destination });
      this.renderRoot.querySelector<HTMLElement>(`#table-${destination}`)?.focus();
    }

    #onFocus({ target }: Event & { target: HTMLElement }, position: 'start' | 'end'): void {
      if ('anchorName' in document.documentElement.style) {
        return;
      }

      const anchor =
        position === 'start'
          ? this.renderRoot.querySelector('thead')
          : (this.renderRoot.querySelector('tfoot') ??
            this.renderRoot.querySelector('tbody tr:last-of-type'));

      positionPopover(target, anchor!, {
        position: position === 'start' ? 'top-start' : 'bottom-start'
      });
    }
  }

  return GridSkipLinksImpl;
}
