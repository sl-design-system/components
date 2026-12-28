import { localized, msg, str } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Button } from '@sl-design-system/button';
import {
  type DataSourceSortDirection,
  type DataSourceSortFunction
} from '@sl-design-system/data-source';
import { Icon } from '@sl-design-system/icon';
import { type EventEmitter, event, getNameByPath } from '@sl-design-system/shared';
import { ariaNotify } from '@sl-design-system/shared/helpers/aria-notify.js';
import { type CSSResultGroup, LitElement, type TemplateResult, html } from 'lit';
import { property } from 'lit/decorators.js';
import { choose } from 'lit/directives/choose.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { type GridColumn, type GridColumnAlignment } from './column.js';
import styles from './sorter.css' with { type: 'css' };

declare global {
  interface GlobalEventHandlersEventMap {
    'sl-sorter-change': SlSorterChangeEvent;
    'sl-sorter-register': SlSorterRegisterEvent;
  }

  interface HTMLElementTagNameMap {
    'sl-grid-sorter': GridSorter;
  }
}

// oxlint-disable-next-line typescript/no-explicit-any
export type SlSorterChangeEvent<T = any> = CustomEvent<{
  column: GridColumn<T>;
  direction?: DataSourceSortDirection;
}>;

export type SlSorterRegisterEvent = CustomEvent<void>;

/** Component that is used as the column header for a sortable column. */
@localized()
// oxlint-disable-next-line typescript/no-explicit-any
export class GridSorter<T = any> extends ScopedElementsMixin(LitElement) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-button': Button,
      'sl-icon': Icon
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** Observe changes inside custom headers, including edits to existing text nodes. */
  #headerObserver = new MutationObserver(() => this.requestUpdate());

  /**
   * The alignment of the header label. With `end`, the sort button is placed before the label, so
   * the label lines up with the end-aligned values in the column.
   */
  @property({ reflect: true }) align?: GridColumnAlignment;

  /** The grid column. */
  @property({ attribute: false }) column!: GridColumn<T>;

  /** The direction in which to sort the items. */
  @property({ reflect: true }) direction?: DataSourceSortDirection;

  /** @internal The accessible label of a visually hidden column header. */
  @property({ attribute: false }) headerAriaLabel?: string;

  /** The path to the field to sort on. */
  @property() path?: string;

  /** An optional custom sort function. */
  @property({ attribute: false }) sorter?: DataSourceSortFunction<T>;

  /** @internal Emits when the direction has changed. */
  @event({ name: 'sl-sorter-change' }) sorterChangeEvent!: EventEmitter<SlSorterChangeEvent<T>>;

  /** @internal Emits when the sorter has been added or removed. */
  @event({ name: 'sl-sorter-register' }) sorterRegisterEvent!: EventEmitter<SlSorterRegisterEvent>;

  override connectedCallback(): void {
    super.connectedCallback();

    this.#headerObserver.observe(this, {
      attributeFilter: ['aria-hidden', 'hidden', 'slot'],
      characterData: true,
      childList: true,
      subtree: true
    });
    this.requestUpdate();
    this.sorterRegisterEvent.emit();
  }

  override disconnectedCallback(): void {
    this.#headerObserver.disconnect();

    super.disconnectedCallback();
  }

  override render(): TemplateResult {
    return html`
      <slot></slot>
      <sl-button
        @click=${this.#onClick}
        aria-label=${this.#getButtonLabel()}
        .fill=${this.direction ? 'solid' : 'ghost'}
        size="sm"
        variant=${ifDefined(this.direction ? 'primary' : undefined)}>
        ${choose(
          this.direction,
          [
            ['asc', () => html`<sl-icon name="sort-up"></sl-icon>`],
            ['desc', () => html`<sl-icon name="sort-down"></sl-icon>`]
          ],
          () => html`<sl-icon name="sort"></sl-icon>`
        )}
      </sl-button>
    `;
  }

  /**
   * Resets the sorter to its initial state. This does not emit a change event. It is used
   * internally by the grid component to reset the sorter.
   */
  reset(): void {
    this.direction = undefined;
  }

  #getButtonLabel(): string {
    const columnName = this.#getColumnName();

    switch (this.direction) {
      case 'asc':
        return columnName
          ? msg(str`Sort descending by ${columnName}`, { id: 'sl.grid.sortDescendingByColumn' })
          : msg('Sort descending', { id: 'sl.grid.sortDescending' });
      case 'desc':
        return columnName
          ? msg(str`Remove sorting for ${columnName}`, { id: 'sl.grid.removeSortByColumn' })
          : msg('Remove sort', { id: 'sl.grid.removeSort' });
      default:
        return columnName
          ? msg(str`Sort ascending by ${columnName}`, { id: 'sl.grid.sortAscendingByColumn' })
          : msg('Sort ascending', { id: 'sl.grid.sortAscending' });
    }
  }

  #onClick(): void {
    this.#toggleDirection();
    this.sorterChangeEvent.emit({ column: this.column, direction: this.direction });
    this.#announceSort();
  }

  #announceSort(): void {
    const columnName = this.#getColumnName();

    if (!columnName) {
      return;
    }

    const message =
      this.direction === 'asc'
        ? msg(str`${columnName} sorting ascending`, { id: 'sl.grid.sortingAscending' })
        : this.direction === 'desc'
          ? msg(str`${columnName} sorting descending`, { id: 'sl.grid.sortingDescending' })
          : msg(str`${columnName} sorting removed`, { id: 'sl.grid.sortingRemoved' });

    ariaNotify(message);
  }

  #getColumnName(): string {
    const headerAriaLabel = this.headerAriaLabel ?? this.column?.headerAriaLabel;

    if (headerAriaLabel) {
      return headerAriaLabel;
    }

    const nodes =
        this.renderRoot.querySelector('slot')?.assignedNodes({ flatten: true }) ??
        Array.from(this.childNodes),
      slottedText = nodes
        .map(node => this.#getNodeText(node))
        .filter(Boolean)
        .join(' ');

    return slottedText || (this.path ? getNameByPath(this.path) : '');
  }

  #getNodeText(node: Node): string {
    if (node.nodeType === Node.TEXT_NODE) {
      return node.textContent?.trim() ?? '';
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      const element = node as Element;

      if (
        element.hasAttribute('hidden') ||
        element.localName === 'sl-infotip' ||
        element.localName === 'sl-menu-button' ||
        element.localName === 'sl-tooltip' ||
        element.getAttribute('aria-hidden') === 'true'
      ) {
        return '';
      }

      return Array.from(element.childNodes)
        .map(child => this.#getNodeText(child))
        .filter(Boolean)
        .join(' ');
    }

    return '';
  }

  #toggleDirection(): void {
    if (this.direction === 'asc') {
      this.direction = 'desc';
    } else if (this.direction === 'desc') {
      this.direction = undefined;
    } else {
      this.direction = 'asc';
    }
  }
}
