/* oxlint-disable lit/prefer-static-styles */
import { localized, msg, str } from '@lit/localize';
import { provideResizeObserver } from '@lit-labs/virtualizer/polyfillLoaders/ResizeObserver.js';
import { virtualize } from '@lit-labs/virtualizer/virtualize.js';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Button } from '@sl-design-system/button';
import {
  ArrayListDataSource,
  ListDataSource,
  type ListDataSourceDataItem,
  type ListDataSourceGroupItem,
  type ListDataSourceItem,
  ListDataSourcePlaceholder,
  isListDataSourceDataItem
} from '@sl-design-system/data-source';
import { EllipsizeText } from '@sl-design-system/ellipsize-text';
import { Icon } from '@sl-design-system/icon';
import { Scrollbar } from '@sl-design-system/scrollbar';
import { type EventEmitter, event } from '@sl-design-system/shared';
import { ForwardAriaMixin } from '@sl-design-system/shared/mixins/forward-aria.js';
import { Skeleton } from '@sl-design-system/skeleton';
import { ToggleGroup } from '@sl-design-system/toggle-group';
import { ToolBar } from '@sl-design-system/tool-bar';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html,
  nothing
} from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';
import { GridColumnGroup } from './column-group.js';
import { GridColumnWidths } from './column-widths.js';
import { type GridColumn } from './column.js';
import { GridColumns } from './columns.js';
import { DeferredResizeObserver } from './deferred-resize-observer.js';
import { GridDragAndDropMixin } from './drag-and-drop.js';
import { GridDragHandleColumn } from './drag-handle-column.js';
import { GridFlowLayout } from './flow-layout.js';
import styles from './grid.css' with { type: 'css' };
import { GridGroupHeader } from './group-header.js';
import { GridGroups } from './groups.js';
import { GridKeyboardNavigation } from './keyboard-navigation.js';
import { GridRowAction } from './row-action.js';
import { GridScrollSync } from './scroll-sync.js';
import { GridSkipLinksMixin } from './skip-links.js';
import { GridSortFilter } from './sort-filter.js';
import { GridViewModel } from './view-model.js';

declare global {
  interface GlobalEventHandlersEventMap {
    'sl-grid-active-row-change': SlActiveRowChangeEvent;
    'sl-grid-dragstart': SlDragStartEvent;
    'sl-grid-dragend': SlDragEndEvent;
    'sl-grid-drop': SlDropEvent;
    'sl-grid-selection-change': SlSelectionChangeEvent;
    'sl-grid-state-change': SlStateChangeEvent;
  }

  interface HTMLElementTagNameMap {
    'sl-grid': Grid;
  }
}

/**
 * Prevents "ResizeObserver loop completed with undelivered notifications." errors while scrolling;
 * this applies to every virtualizer created after this module has loaded.
 */
provideResizeObserver(DeferredResizeObserver);

/** Callback method for setting the parts on the `<tr>` for this item. */
export type GridItemParts<T> = (item: T) => string | undefined;

/**
 * Indicates how rows can be dragged in the grid. - `between`: Rows can be dragged between other
 * rows; useful for reordering - `on-top`: Rows can be dragged on top of other rows; useful for
 * grouping - `between-or-on-top`: Rows can be dragged between or on top of other rows; which one is
 * determined by the dropFilter function - `on-grid`: Rows can be dragged anywhere on the grid
 */
export type GridDraggableRows = 'between' | 'on-top' | 'between-or-on-top' | 'on-grid';

// oxlint-disable-next-line typescript/no-explicit-any
export type GridDropFilter<T = any> = (item: T) => boolean | 'between' | 'on-top';

export interface GridGroupHeaderRendererOptions {
  expanded?: boolean;
  selectable?: boolean;
  selected: 'all' | 'some' | 'none';
}

export type GridGroupHeaderRenderer = (
  group: ListDataSourceGroupItem,
  options?: GridGroupHeaderRendererOptions
) => TemplateResult;

// oxlint-disable-next-line typescript/no-explicit-any
export type SlActiveRowChangeEvent<T = any> = CustomEvent<T | undefined>;

// oxlint-disable-next-line typescript/no-explicit-any
export type SlDragStartEvent<T = any> = CustomEvent<{ grid: Grid<T>; item: ListDataSourceItem<T> }>;

// oxlint-disable-next-line typescript/no-explicit-any
export type SlDragEndEvent<T = any> = CustomEvent<{ grid: Grid<T>; item: ListDataSourceItem<T> }>;

// oxlint-disable-next-line typescript/no-explicit-any
export type SlDropEvent<T = any> = CustomEvent<{
  grid: Grid<T>;
  item: ListDataSourceItem<T>;
  relativeItem?: T;
  position: 'before' | 'after' | 'on-grid' | 'on-top';
}>;

// oxlint-disable-next-line typescript/no-explicit-any
export type SlSelectionChangeEvent<T = any> = CustomEvent<{ grid: Grid<T> }>;

// oxlint-disable-next-line typescript/no-explicit-any
export type SlStateChangeEvent<T = any> = CustomEvent<{ grid: Grid<T> }>;

@localized()
/**
 * Data grid component. This component is designed to be highly customizable and can be used to
 * display a wide variety of data. It supports sorting, filtering, grouping, and more.
 *
 * Collapsing a sticky group whose original row was virtualized returns its header to view.
 */
// oxlint-disable-next-line typescript/no-explicit-any
export class Grid<T = any> extends GridDragAndDropMixin(
  GridSkipLinksMixin(ForwardAriaMixin(ScopedElementsMixin(LitElement), ['aria-label']))
) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-button': Button,
      'sl-ellipsize-text': EllipsizeText,
      'sl-grid-group-header': GridGroupHeader,
      'sl-icon': Icon,
      'sl-skeleton': Skeleton,
      'sl-scrollbar': Scrollbar,
      'sl-toggle-group': ToggleGroup,
      'sl-tool-bar': ToolBar
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /**
   * Observe changes to the bulk actions slot and refresh the tool-bar.
   *
   * The bulk actions `<slot>` is nested in the default slot of `<sl-tool-bar>`. This means that
   * changes to the bulk actions slot are not automatically observed by the tool-bar. To work around
   * this, we explicitly call `refresh()` on the tool-bar when the bulk actions slot changes.
   */
  #bulkActionsObserver = new MutationObserver(() =>
    this.renderRoot.querySelector('sl-tool-bar')?.refresh()
  );

  // The controllers aren't in alphabetical order, because some of them depend on another one
  #sortFilter = new GridSortFilter<T>(this);
  #columns = new GridColumns<T>(this, this.#sortFilter);
  #scrollSync = new GridScrollSync(this, () => this.#groups.scheduleUpdate());
  #columnWidths = new GridColumnWidths<T>(this, this.#columns, this.#scrollSync);
  #groups = new GridGroups<T>(this, this.#columns, this.#scrollSync);
  #keyboard = new GridKeyboardNavigation(this);
  #rowAction = new GridRowAction<T>(this);

  /** The data source. */
  #dataSource?: ListDataSource<T>;

  /** Observe the grid width. */
  #resizeObserver = new ResizeObserver(entries => {
    const {
      contentBoxSize: [{ inlineSize }]
    } = entries[0];

    this.style.setProperty('--sl-grid-width', `${inlineSize}px`);

    if (this.renderRoot.querySelector<HTMLElement>('[part="bulk-actions"]:popover-open')) {
      this.renderRoot.querySelector('sl-tool-bar')?.forceRecalculation();
    }

    this.#scrollSync.update();
  });

  /** The current active row. */
  @property({ attribute: false }) activeRow?: T;

  /** @internal The group displayed while its row is above the sticky grid header. */
  @state() stickyGroup?: ListDataSourceGroupItem<T>;

  /** @internal Emits when the active row has changed. */
  @event({ name: 'sl-grid-active-row-change' }) activeRowChangeEvent!: EventEmitter<
    SlActiveRowChangeEvent<T>
  >;

  get dataSource(): ListDataSource<T> | undefined {
    return this.#dataSource;
  }

  /** Provide your own implementation for getting the data. */
  @property({ attribute: false })
  set dataSource(dataSource: ListDataSource<T> | undefined) {
    const replacement = !!this.#dataSource;

    if (this.#dataSource) {
      this.#dataSource.removeEventListener('sl-update', this.#onDataSourceUpdate);
      this.#dataSource.removeEventListener('sl-selection-change', this.#onSelectionChange);
    }

    this.#dataSource = dataSource;
    this.#dataSource?.addEventListener('sl-update', this.#onDataSourceUpdate);
    this.#dataSource?.addEventListener('sl-selection-change', this.#onSelectionChange);

    if (replacement) {
      this.#onSelectionChange();
    }
  }

  /** This will ellipsize the text in the `<td>` elements if it overflows. */
  @property({ type: Boolean, reflect: true, attribute: 'ellipsize-text' }) ellipsizeText?: boolean;

  /** Custom renderer for group headers. Controls retain their state when the header becomes sticky. */
  @property({ attribute: false }) groupHeaderRenderer?: GridGroupHeaderRenderer;

  /** Enable cell navigation with the arrow keys and a single tab stop for the table. */
  @property({ type: Boolean, attribute: 'arrow-navigation' }) arrowNavigation = false;

  /** Rows traversed by Page Up/Down, bounded by the current page. Independent of pagination size. */
  @property({ type: Number, attribute: 'keyboard-page-size' }) keyboardPageSize = 10;

  /** An array of items to be displayed in the grid. */
  @property({ type: Array }) items?: T[];

  /** Custom parts to be set on the `<tr>` so it can be styled externally. */
  @property({ attribute: false }) itemParts?: GridItemParts<T>;

  /** Hide the border around the grid when true. */
  @property({ type: Boolean, reflect: true, attribute: 'no-border' }) noBorder?: boolean;

  /** Hides the border between rows when true. */
  @property({ type: Boolean, reflect: true, attribute: 'no-row-border' }) noRowBorder?: boolean;

  /**
   * This indicates the behavior when a user clicks on a row. This does not include the selection
   * column. If you don't want a click on a particular interactive element to trigger this behavior,
   * please use `preventDefault()` and `stopPropagation()` to stop that from happening.
   *
   * @default undefined
   */
  @property({ reflect: true, attribute: 'row-action' }) rowAction?: 'activate' | 'select';

  /**
   * The custom elements used for rendering this grid. This can be used if you want to render custom
   * elements in the group header. Custom elements that you want to render in the columns can be
   * registered via the `scopedElements` property on the column.
   */
  @property({ attribute: false }) scopedElements?: Record<string, typeof HTMLElement>;

  /** @internal Will render a custom horizontal scrollbar when set. */
  @state() scrollbar?: boolean;

  /** @internal Emits when the selection in the grid changes. */
  @event({ name: 'sl-grid-selection-change' }) selectionChangeEvent!: EventEmitter<
    SlSelectionChangeEvent<T>
  >;

  /**
   * The selection mode for the grid. If you are using a `ListDataSource`, you should set the
   * selection mode on the data source instead of on the grid. If you are using the `items`
   * property, then you need to set the selection mode on the grid itself.
   *
   * @default undefined
   */
  @property() selects?: 'single' | 'multiple';

  /** @internal Emits when the state in the grid has changed. */
  @event({ name: 'sl-grid-state-change' }) stateChangeEvent!: EventEmitter<SlStateChangeEvent<T>>;

  /** Uses alternating background colors for the rows when set. */
  @property({ type: Boolean, reflect: true }) striped?: boolean;

  /** The table body element. */
  @query('tbody') tbody!: HTMLTableSectionElement;

  /** The table head element. */
  @query('thead') thead!: HTMLTableSectionElement;

  /** The table element. */
  @query('table') table!: HTMLTableElement;

  /** The table foot element. */
  @query('tfoot') tfoot!: HTMLTableSectionElement;

  /** The model used for rendering the grid. */
  @property({ attribute: false }) view = new GridViewModel<T>(this);

  override connectedCallback(): void {
    super.connectedCallback();

    this.#resizeObserver.observe(this);
  }

  override disconnectedCallback(): void {
    // This ends the current edit, which can still update the data source; so stop listening after it
    super.disconnectedCallback();

    this.#dataSource?.removeEventListener('sl-update', this.#onDataSourceUpdate);
    this.#dataSource?.removeEventListener('sl-selection-change', this.#onSelectionChange);

    this.#bulkActionsObserver.disconnect();
    this.#resizeObserver.disconnect();
  }

  override firstUpdated(): void {
    this.setProxyTarget(this.table);

    this.#bulkActionsObserver.observe(this, {
      attributes: true,
      attributeFilter: ['aria-disabled', 'disabled'],
      childList: true,
      subtree: true
    });
  }

  override willUpdate(changes: PropertyValues<this>): void {
    if (changes.has('dataSource') && this.dataSource) {
      this.#sortFilter.applyToDataSource();
    }

    if (changes.has('items')) {
      this.dataSource = this.items
        ? new ArrayListDataSource(this.items, { selects: this.selects })
        : undefined;

      if (this.dataSource) {
        this.#sortFilter.applyToDataSource();
      }
    }

    if (changes.has('selects') && this.dataSource?.selects !== this.selects) {
      this.dataSource!.selects = this.selects;
    }

    if (changes.has('scopedElements')) {
      this.#columns.addScopedElements(this.scopedElements);
    }

    if (changes.has('ellipsizeText')) {
      this.#columns.leaves.forEach(col => (col.ellipsizeText = this.ellipsizeText));
    }
  }

  override render(): TemplateResult {
    const arrows = this.arrowNavigation,
      { headerRowCount, headerRows, leaves } = this.#columns,
      items = this.dataSource?.items ?? [],
      skipLinks = !arrows && !this.noSkipLinks;
    let headerOffset = 0;

    return html`
      <slot
        @sl-column-update=${this.#columns.onColumnUpdate}
        @slotchange=${this.#columns.onSlotChange}
        style="display:none"></slot>
      <style>
        ${this.renderStyles()}
      </style>
      <div
        class="sticky-group-container"
        @click=${{ handleEvent: this.#keyboard.onClick, capture: true }}
        @focusin=${this.#keyboard.onFocusIn}
        @focusout=${this.#keyboard.onFocusOut}
        @pointerdown=${{ handleEvent: this.#keyboard.onPointerDown, capture: true }}>
        ${
          this.stickyGroup
            ? html`
                <div class="sticky-group-scroller">
                  ${this.renderGroupRow(this.stickyGroup, this.#groups.stickyIndex, true)}
                </div>
              `
            : nothing
        }
      </div>
      ${skipLinks ? this.renderSkipLink('start') : nothing}
      ${
        arrows
          ? html`
              <span id="grid-access-instructions" hidden
                >${msg(
                  'Press Enter or Space to access controls. Use Tab to move between controls. Press Escape to return to grid navigation.',
                  { id: 'sl.grid.accessInstructions' }
                )}</span
              >
              <span id="grid-edit-instructions" hidden
                >${msg('Press Enter or Space to edit. Press Escape to return to grid navigation.', {
                  id: 'sl.grid.editInstructions'
                })}</span
              >
            `
          : nothing
      }
      <table
        @click=${{ handleEvent: this.#keyboard.onClick, capture: true }}
        @change=${this.#keyboard.refresh}
        @sl-change=${this.#keyboard.refresh}
        @focusin=${this.#keyboard.onFocusIn}
        @focusout=${this.#keyboard.onFocusOut}
        @pointerdown=${{ handleEvent: this.#keyboard.onPointerDown, capture: true }}
        aria-colcount=${leaves.length}
        aria-rowcount=${items.length + (arrows ? headerRowCount : 0)}
        part="table"
        style=${this.#columnWidths.pending ? 'visibility: hidden' : nothing}
        aria-owns=${ifDefined(arrows && this.stickyGroup ? 'grid-sticky-group' : undefined)}
        role=${arrows ? 'grid' : 'table'}>
        <caption></caption>
        <thead
          @scroll=${this.#scrollSync.onHeaderScroll}
          @sl-filter-change=${this.#sortFilter.onFilterChange}
          @sl-filter-register=${this.#sortFilter.onFilterRegister}
          @sl-sorter-change=${this.#sortFilter.onSorterChange}
          @sl-sorter-register=${this.#sortFilter.onSorterRegister}
          part="thead">
          ${headerRows.map(row => {
            const result = this.renderHeaderRow(row, headerOffset);
            headerOffset += Math.max(0, ...row.map(column => column.headerRowCount));
            return result;
          })}
        </thead>
        <tbody
          @focusin=${this.#rowAction.onFocusIn}
          @rangeChanged=${this.#onRangeChanged}
          @scroll=${this.#scrollSync.onBodyScroll}
          id="tbody"
          tabindex=${ifDefined(arrows ? -1 : undefined)}
          part="tbody">
          ${virtualize({
            layout: { type: GridFlowLayout },
            items: headerRows.length ? items : [],
            // Keep focused controls and native drag sources mounted across data-source updates.
            // Groups retain their identity; loading placeholders share an ID and need separate keys.
            keyFunction: item =>
              isListDataSourceDataItem(item) && item.id !== ListDataSourcePlaceholder
                ? item.id
                : item,
            renderItem: (item, index) => this.renderItem(item, index)
          })}
        </tbody>
        ${
          this.scrollbar
            ? html`
                <tfoot>
                  <tr class="scrollbar">
                    <td>
                      <sl-scrollbar scroller="tbody"></sl-scrollbar>
                    </td>
                  </tr>
                </tfoot>
              `
            : nothing
        }
      </table>

      <div part="bulk-actions" popover="manual">
        <span>
          ${msg(str`${this.dataSource?.selected} of ${this.dataSource?.totalSize} selected`, {
            id: 'sl.grid.selectionStatusMessage'
          })}
        </span>
        <sl-tool-bar align="end" inverted>
          <slot name="bulk-actions"></slot>
        </sl-tool-bar>
        <sl-button
          @click=${this.#onCancelSelection}
          fill="ghost"
          tooltip=${msg('Cancel selection', { id: 'sl.grid.cancelSelection' })}
          variant="inverted">
          <sl-icon name="xmark"></sl-icon>
        </sl-button>
      </div>

      ${skipLinks ? this.renderSkipLink('end') : nothing}
    `;
  }

  renderStyles(): TemplateResult | typeof nothing {
    const { headerRows: rows } = this.#columns;
    if (!rows.length) {
      return nothing;
    }

    return html`
      ${rows.slice(0, -1).map((row, rowIndex) => {
        return row.map((col, colIndex) => {
          return col instanceof GridColumnGroup
            ? `
            thead tr:nth-child(${rowIndex + 1}) th:nth-child(${colIndex + 1}) {
              flex-grow: ${Math.max((col as GridColumnGroup<T>).columns.length, 1)};
              inline-size: ${col.width || '100'}px;
              justify-content: ${col.computedAlign};
              ${col.renderStyles()?.toString() ?? ''}
            }
            `
            : nothing;
        });
      })}
      ${rows[rows.length - 1].map((col, index) => {
        return `
          :where(tbody tr:not([part~='group']) td, thead tr th):nth-child(${index + 1}) {
            flex-grow: ${col.grow};
            inline-size: ${col.width || '100'}px;
            justify-content: ${col.computedAlign};
            ${col.computedType === 'number' || col.computedType === 'date' ? 'font-variant-numeric: tabular-nums;' : ''}
            ${col.sticky ? 'position: sticky;' : ''}
            ${
              col.sticky
                ? col.stickyPosition === 'start'
                  ? `inset-inline-start: ${this.#columns.getStickyOffset(index)}px;`
                  : `inset-inline-end: ${this.#columns.getStickyOffset(index)}px;`
                : ''
            }
            ${col.renderStyles()?.toString() ?? ''}
          }
          `;
      })}
    `;
  }

  renderHeaderRow(columns: GridColumn[], offset = 0): TemplateResult {
    const rowCount = columns.reduce((acc, column) => Math.max(acc, column.headerRowCount), 0);

    // In table mode, header and body indices each start at 1 for NVDA (see #3377).
    return html`
      ${Array.from({ length: rowCount }).map(
        (_, rowIndex) => html`
          <tr aria-rowindex=${rowIndex + 1 + (this.arrowNavigation ? offset : 0)} role="row">
            ${repeat(
              columns,
              col => col,
              col => col.renderHeaderRow(rowIndex)
            )}
          </tr>
        `
      )}
    `;
  }

  renderItem(item: ListDataSourceItem<T>, index: number): TemplateResult {
    return item.type === 'group'
      ? this.renderGroupRow(item, index)
      : this.renderItemRow(item, index);
  }

  renderItemRow(item: ListDataSourceDataItem<T>, index: number): TemplateResult {
    const active = this.activeRow === item.data,
      selected = this.dataSource?.isSelected(item),
      parts = [
        'row',
        index % 2 === 0 ? 'odd' : 'even',
        ...(selected ? ['selected'] : []),
        ...(active ? ['active'] : []),
        ...(this.dragAndDrop.isDragging(item) ? ['dragging'] : []),
        ...(this.itemParts?.(item.data)?.split(' ') || [])
      ],
      ariaSelected =
        this.rowAction === 'activate'
          ? active
            ? 'true'
            : 'false'
          : (this.dataSource?.selects ?? this.selects) === 'single'
            ? selected
              ? 'true'
              : 'false'
            : nothing;

    return html`
      <tr
        @click=${() => this.#rowAction.onClick(item, index + 1)}
        @mousedown=${this.dragAndDrop.onHandlePress}
        @touchstart=${this.dragAndDrop.onHandlePress}
        @dragstart=${(event: DragEvent) => this.dragAndDrop.onDragStart(event, item, this.#columns.visible)}
        @dragover=${(event: DragEvent) => this.dragAndDrop.onDragOver(event, item)}
        @dragend=${(event: DragEvent) => this.dragAndDrop.onDragEnd(event, item)}
        @drop=${(event: DragEvent) => this.dragAndDrop.onDrop(event, item)}
        aria-rowindex=${index + 1 + (this.arrowNavigation ? this.#columns.headerRowCount : 0)}
        aria-selected=${ariaSelected}
        index=${index}
        role="row"
        part=${parts.join(' ')}>
        ${this.#columns.leaves.map(col => col.renderData(item))}
      </tr>
    `;
  }

  renderGroupRow(item: ListDataSourceGroupItem<T>, index: number, sticky = false): TemplateResult {
    const draggable =
        this.#columns.visible.some(col => col instanceof GridDragHandleColumn) &&
        !!item.members?.length &&
        (this.draggableRows === 'between' || this.draggableRows === 'between-or-on-top'),
      hidden = !sticky && this.#groups.isSticky(item);

    return html`
      <tr
        @mousedown=${this.dragAndDrop.onHandlePress}
        @touchstart=${this.dragAndDrop.onHandlePress}
        @dragstart=${(event: DragEvent) => this.dragAndDrop.onDragStart(event, item, this.#columns.visible)}
        @dragover=${(event: DragEvent) => this.dragAndDrop.onGroupDragOver(event, item)}
        @dragend=${(event: DragEvent) => this.dragAndDrop.onDragEnd(event, item)}
        @drop=${(event: DragEvent) => this.dragAndDrop.onGroupDrop(event, item)}
        aria-hidden=${hidden ? 'true' : 'false'}
        id=${ifDefined(sticky ? 'grid-sticky-group' : undefined)}
        aria-rowindex=${sticky && !this.arrowNavigation ? nothing : index + 1 + (this.arrowNavigation ? this.#columns.headerRowCount : 0)}
        class=${sticky ? 'sticky-group-content' : ''}
        .draggable=${draggable}
        .inert=${hidden}
        role=${sticky && !this.arrowNavigation ? 'presentation' : 'row'}
        part="group"
        index=${index}>
        <td
          aria-colindex=${ifDefined(this.arrowNavigation ? '1' : undefined)}
          part="group-header"
          role=${this.arrowNavigation ? 'gridcell' : sticky ? 'presentation' : 'cell'}>
          ${hidden ? nothing : this.#groups.renderHeader(item)}
        </td>
      </tr>
    `;
  }

  /** Updates the `width` of all columns which have `autoWidth` set to `true`. */
  async recalculateColumnWidths(): Promise<void> {
    await this.#columnWidths.recalculate(false);
  }

  #onCancelSelection(): void {
    this.dataSource?.deselectAll();
    this.dataSource?.update();
  }

  #onDataSourceUpdate = (): void => {
    this.requestUpdate();

    // Do not wait for the directive's deferred config update to invalidate the rendered rows.
    if (this.#columnWidths.virtualizer) {
      this.#columnWidths.virtualizer.items = this.dataSource?.items;
    }

    this.#groups.scheduleUpdate();

    // A data source can refresh existing rows while retaining its items array.
    // In that case the virtualizer does not emit a rangeChanged event.
    void this.#columnWidths.recalculate(true);
  };

  #onRangeChanged(): void {
    void this.#columnWidths.recalculate(true);
    this.#groups.scheduleUpdate();
  }

  #onSelectionChange = (): void => {
    if (!this.renderRoot) {
      // This is a workaround for incorrect Storybook behavior where there
      // is a second `<sl-grid>` instance without a renderRoot.
      return;
    }

    this.renderRoot
      .querySelector<HTMLElement>('[part="bulk-actions"]')
      ?.togglePopover((this.dataSource?.selected ?? 0) > 0);

    // Trigger a rerender of the grid to update the selected rows
    this.requestUpdate();

    this.selectionChangeEvent.emit({ grid: this });
  };
}
