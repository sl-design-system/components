import {
  type DataSourceSortDirection,
  type DataSourceSortFunction
} from '@sl-design-system/data-source';
import { type PropertyValues, type TemplateResult, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { type Ref, createRef, ref } from 'lit/directives/ref.js';
import { GridColumn } from './column.js';
import { GridSorter } from './sorter.js';

declare global {
  interface HTMLElementTagNameMap {
    'sl-grid-sort-column': GridSortColumn;
  }
}

let nextUniqueId = 0;

/**
 * A grid column that can be sorted.
 *
 * @customElement sl-grid-sort-column
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export class GridSortColumn<T = any> extends GridColumn<T> {
  /** Reference to the rendered `<sl-grid-sorter>` element. */
  #sorterRef: Ref<GridSorter> = createRef();

  /** @internal The direction of the sorting */
  @property({ attribute: false }) ariaSorting?: 'ascending' | 'descending';

  /** @internal */
  override get baseScopedElements(): Record<string, typeof HTMLElement> {
    return { 'sl-grid-sorter': GridSorter };
  }

  /** The direction this columns should be sorted in. */
  @property() direction?: DataSourceSortDirection;

  /** If you want to provide a custom sort function, you can via this property. */
  @property({ attribute: false }) sorter?: DataSourceSortFunction<T>;

  /** Returns the element that is rendered in the table header. */
  get sorterElement(): GridSorter | undefined {
    return this.#sorterRef.value;
  }

  override connectedCallback(): void {
    super.connectedCallback();

    this.id ||= `grid-sort-${nextUniqueId++}`;
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (changes.has('direction') && this.#sorterRef.value) {
      this.#sorterRef.value.direction = this.direction;
    }

    if (changes.has('header') || changes.has('hideHeaderText')) {
      this.grid?.requestUpdate();
    }
  }

  override stateChanged(): void {
    super.stateChanged();

    this.direction = undefined;

    const sort = this.grid?.dataSource?.sort;
    if (sort && (sort?.by === this.path || sort?.by === this.sorter)) {
      this.direction = sort?.direction;
    }

    if (!this.direction) {
      this.ariaSorting = undefined;
    } else {
      this.ariaSorting = this.direction === 'asc' ? 'ascending' : 'descending';
    }
  }

  override renderHeaderRow(index: number): TemplateResult | typeof nothing {
    if (index >= this.headerRowCount) {
      return nothing;
    }

    const headerAriaLabel = this.headerAriaLabel,
      parts = ['header', 'sort', ...this.getParts()];

    return html`
      <th
        aria-colindex=${String(this.columnIndex)}
        aria-label=${ifDefined(headerAriaLabel)}
        aria-sort=${ifDefined(this.ariaSorting)}
        id=${this.headerCellId}
        part=${parts.join(' ')}
        role=${this.headerRole}
        scope=${ifDefined(this.headerScope)}>
        <sl-grid-sorter
          ${ref(this.#sorterRef)}
          .column=${this}
          .direction=${this.direction}
          .headerAriaLabel=${headerAriaLabel}
          .path=${this.path}
          .sorter=${this.sorter}>
          ${this.renderHeaderLabel()}
        </sl-grid-sorter>
      </th>
    `;
  }
}
