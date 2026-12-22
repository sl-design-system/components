/* oxlint-disable lit/prefer-static-styles */
import { localized, msg, str } from '@lit/localize';
import { provideResizeObserver } from '@lit-labs/virtualizer/polyfillLoaders/ResizeObserver.js';
import {
  type VirtualizerHostElement,
  virtualize,
  virtualizerRef
} from '@lit-labs/virtualizer/virtualize.js';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { announce } from '@sl-design-system/announcer';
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
import { Infotip } from '@sl-design-system/infotip';
import { MenuButton, MenuItem, MenuItemGroup } from '@sl-design-system/menu';
import { Scrollbar } from '@sl-design-system/scrollbar';
import {
  type EventEmitter,
  event,
  getValueByPath,
  isSafari,
  positionPopover
} from '@sl-design-system/shared';
import { ForwardAriaMixin } from '@sl-design-system/shared/mixins/forward-aria.js';
import { type SlSelectEvent, type SlToggleEvent } from '@sl-design-system/shared/events.js';
import { LocaleMixin } from '@sl-design-system/shared/mixins/locale.js';
import { Skeleton } from '@sl-design-system/skeleton';
import { ToggleGroup } from '@sl-design-system/toggle-group';
import { ToolBar } from '@sl-design-system/tool-bar';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html,
  nothing,
  render
} from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { repeat } from 'lit/directives/repeat.js';
import { GridColumnGroup } from './column-group.js';
import { GridColumn } from './column.js';
import { DeferredResizeObserver } from './deferred-resize-observer.js';
import { GridDragHandleColumn } from './drag-handle-column.js';
import { GridFilterColumn } from './filter-column.js';
import { type GridFilter, type SlFilterRegisterEvent } from './filter.js';
import { GridFlowLayout } from './flow-layout.js';
import {
  type GridGrandTotals,
  type GridGrandTotalsFormat,
  type GridGrandTotalsPosition,
  type GridGrandTotalsScope,
  calculateGrandTotals
} from './grand-totals.js';
import styles from './grid.css' with { type: 'css' };
import { GridGroupHeader } from './group-header.js';
import { GridKeyboardNavigation } from './keyboard-navigation.js';
import { GridSelectionColumn } from './selection-column.js';
import { GridSortColumn } from './sort-column.js';
import { type GridSorter, type SlSorterRegisterEvent } from './sorter.js';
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

/**
 * Data grid component. This component is designed to be highly customizable and can be used to
 * display a wide variety of data. It supports sorting, filtering, grouping, and more.
 *
 * Collapsing a sticky group whose original row was virtualized returns its header to view.
 *
 * @csspart table - The table element
 * @csspart thead - The table header element containing the header rows
 * @csspart tbody - The scrollable table body element containing the data rows
 * @csspart row - A data row (`<tr>`) in the table body
 * @csspart odd - A data row with an odd index; combined with `row`
 * @csspart even - A data row with an even index; combined with `row`
 * @csspart selected - A selected data row; combined with `row`
 * @csspart active - The active data row (when `row-action` is `activate`); combined with `row`
 * @csspart dragging - The data row that is currently being dragged; combined with `row`
 * @csspart group - A group row (`<tr>`) in the table body
 * @csspart group-header - The cell containing the group header in a group row
 * @csspart grand-totals-row - The row containing the grand totals
 * @csspart bulk-actions - The popover with the selection status and bulk actions
 *
 * @slot default - The column definitions of the grid (such as `<sl-grid-column>`)
 * @slot bulk-actions - Actions shown in the tool-bar when one or more rows are selected
 */
@localized()
// oxlint-disable-next-line typescript/no-explicit-any
export class Grid<T = any> extends LocaleMixin(
  ForwardAriaMixin(ScopedElementsMixin(LitElement), ['aria-label'])
) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-button': Button,
      'sl-ellipsize-text': EllipsizeText,
      'sl-grid-group-header': GridGroupHeader,
      'sl-icon': Icon,
      'sl-infotip': Infotip,
      'sl-menu-button': MenuButton,
      'sl-menu-item': MenuItem,
      'sl-menu-item-group': MenuItemGroup,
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

  /** The active column sizing task, shared by automatic and manual requests. */
  #columnWidthCalculation?: Promise<void>;

  #keyboard = new GridKeyboardNavigation(this);

  /** The column definitions. */
  #columnDefinitions: Array<GridColumn<T>> = [];

  /** The data source. */
  #dataSource?: ListDataSource<T>;

  /** Timer for debouncing data source updates. */
  #dataSourceUpdateTimer?: ReturnType<typeof setTimeout>;

  /** The clone of the row; used for the drag image. */
  #dragClone?: HTMLTableRowElement;

  /** The row whose drag handle started the current pointer gesture. */
  #dragArmedRow?: HTMLTableRowElement;

  /** The item being dragged. */
  #dragItem?: ListDataSourceItem<T>;

  /** The filters for this grid. */
  #filters: Array<GridFilter<T>> = [];

  /** Timer for debouncing filter updates. */
  #filterDebounceTimer?: ReturnType<typeof setTimeout>;

  /** Reuse each group's controls when moving between its virtualized row and the sticky header. */
  #groupHeaders = new WeakMap<ListDataSourceGroupItem<T>, GridGroupHeader>();

  /** The header rows for the grid. */
  #headerRows: Array<Array<GridColumn<T>>> = [];

  /** Reveal auto-sized columns only after the initial virtualized range is measured. */
  #initialColumnWidthsReady = false;

  /** Invalidate pending initialization when the grid is disconnected. */
  #initialColumnWidthsGeneration = 0;

  /** The item before the dragged item when dragging started. */
  #itemBeforeDragItem?: ListDataSourceItem<T>;

  /** The item after the dragged item when dragging started. */
  #itemAfterDragItem?: ListDataSourceItem<T>;

  /** Pending sizing mode; a manual request also allows columns to shrink. */
  #pendingColumnWidthsGrowOnly?: boolean;

  /** Prevent recursive scroll syncing between the header and body. */
  #scrollSyncing = false;

  /** Animation frame scheduled to update the sticky group. */
  #stickyUpdateFrame?: number;

  /** Shadow roots with scroll listeners for sticky group updates. */
  #stickyScrollRoots: ShadowRoot[] = [];

  /** Scroller currently observed for sticky group size changes. */
  #stickyScroller?: HTMLElement;

  #onStickyScroll = (): void => {
    this.#scheduleStickyGroupUpdate();
  };

  #stickyResizeObserver = new ResizeObserver(() => this.#scheduleStickyGroupUpdate());

  /** We need to know when the user drags items outside of the grid. */
  #onWindowDragOver = (event: DragEvent) => {
    const grid = event.composedPath().find(el => el instanceof Grid);

    if (!grid || grid !== this) {
      this.#restoreDraggedItemPosition();
      this.requestUpdate();
    }
  };

  /** Observe the grid width. */
  #resizeObserver = new ResizeObserver(entries => {
    const {
      contentBoxSize: [{ inlineSize }]
    } = entries[0];

    this.style.setProperty('--sl-grid-width', `${inlineSize}px`);

    if (this.renderRoot.querySelector<HTMLElement>('[part="bulk-actions"]:popover-open')) {
      const toolbar = this.renderRoot.querySelector('sl-tool-bar') as ToolBar;
      toolbar?.forceRecalculation();
    }

    // Update the scroll state
    this.#onScroll();
  });

  /** The sorters for this grid. */
  #sorters: Array<GridSorter<T>> = [];

  /** The debounce timer for sorters. */
  #sorterDebounceTimer?: ReturnType<typeof setTimeout>;

  /** The virtualizer instance for the grid. */
  #virtualizer?: VirtualizerHostElement[typeof virtualizerRef];

  /** Flag to skip the next focus announcement (e.g. after a click that already announced). */
  #skipNextFocusAnnounce = false;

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

  /**
   * Whether you can drag rows in the grid. If you use the drag-handle column, then this property is
   * automatically set by the column to 'between'.
   */
  @property({ attribute: 'draggable-rows' }) draggableRows?: GridDraggableRows;

  /** @internal Emits when a drag operation is starting. */
  @event({ name: 'sl-grid-dragstart' }) dragStartEvent!: EventEmitter<SlDragStartEvent<T>>;

  /** @internal Emits when a drag operation has finished. */
  @event({ name: 'sl-grid-dragend' }) dragEndEvent!: EventEmitter<SlDragEndEvent<T>>;

  /** @internal Emits when an item has been dropped. */
  @event({ name: 'sl-grid-drop', cancelable: true }) dropEvent!: EventEmitter<SlDropEvent<T>>;

  /**
   * Determines if or what kind of drop target the given item is: - boolean: the item is valid drop
   * target based on the draggableRows value - 'between': the item is a valid drop target between -
   * 'on-top': the item is a valid drop target to drop on top of
   */
  @property({ attribute: false }) dropFilter?: GridDropFilter;

  /** @internal Provides clarity when 'between-or-on-top' is the active draggableRows value. */
  @property({ reflect: true, attribute: 'drop-target-mode' }) dropTargetMode?:
    | 'between'
    | 'on-grid'
    | 'on-top';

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

  /**
   * Hide the skip links. Use when there are not tab stops in the table or the table only has a few
   * rows with limited tab stops.
   */
  @property({ type: Boolean, reflect: true, attribute: 'no-skip-links' }) noSkipLinks?: boolean;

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

  /**
   * The format of all Boolean totals. Use `grand-totals-menu` on the grid to let users change it.
   *
   * @default 'fraction'
   */
  @property({ reflect: true, attribute: 'grand-totals-format' })
  grandTotalsFormat?: GridGrandTotalsFormat;

  /** Show the format menu for the Boolean totals in the summary row. */
  @property({ type: Boolean, attribute: 'grand-totals-menu' })
  grandTotalsMenu?: boolean;

  /** @internal Whether the grand totals format menu is open. */
  @state() grandTotalsMenuOpen = false;

  /**
   * Where the grand totals row is displayed. The grand totals row is only shown when at least one
   * column has a `grand-totals-type` or `grandTotals`.
   *
   * @default 'bottom'
   */
  @property({ reflect: true, attribute: 'grand-totals-position' })
  grandTotalsPosition?: GridGrandTotalsPosition;

  /**
   * Whether the totals are calculated for all the rows matching the active filters (`all`) or only
   * for the rows on the current page (`page`).
   *
   * @default 'all'
   */
  @property({ reflect: true, attribute: 'grand-totals-scope' })
  grandTotalsScope?: GridGrandTotalsScope;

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
    this.#keyboard.refresh();
    this.addEventListener('keydown', this.#keyboard.onNavigationKeyDown, true);
    window.addEventListener('scroll', this.#onStickyScroll, true);
    let root = this.getRootNode();
    while (root instanceof ShadowRoot) {
      root.addEventListener('scroll', this.#onStickyScroll, true);
      this.#stickyScrollRoots.push(root);
      root = root.host.getRootNode();
    }

    if (this.hasUpdated && !this.#initialColumnWidthsReady) {
      void this.#initializeColumnWidths();
    }

    if (this.hasUpdated) {
      this.#stickyResizeObserver.observe(this.thead);
      this.#scheduleStickyGroupUpdate();
    }
  }

  override disconnectedCallback(): void {
    this.removeEventListener('keydown', this.#keyboard.onNavigationKeyDown, true);
    this.#keyboard.disconnect();
    this.#initialColumnWidthsGeneration++;
    this.#dataSource?.removeEventListener('sl-update', this.#onDataSourceUpdate);
    this.#dataSource?.removeEventListener('sl-selection-change', this.#onSelectionChange);

    this.#bulkActionsObserver.disconnect();
    this.#resizeObserver?.disconnect();
    this.#stickyResizeObserver.disconnect();
    window.removeEventListener('scroll', this.#onStickyScroll, true);
    this.#stickyScrollRoots.forEach(root =>
      root.removeEventListener('scroll', this.#onStickyScroll, true)
    );
    this.#stickyScrollRoots = [];
    this.#stickyScroller = undefined;

    if (this.#stickyUpdateFrame !== undefined) {
      cancelAnimationFrame(this.#stickyUpdateFrame);
      this.#stickyUpdateFrame = undefined;
    }
    this.#clearDragArm();
    window.removeEventListener('dragover', this.#onWindowDragOver);

    if (this.#filterDebounceTimer) {
      clearTimeout(this.#filterDebounceTimer);
    }

    if (this.#sorterDebounceTimer) {
      clearTimeout(this.#sorterDebounceTimer);
    }

    super.disconnectedCallback();
  }

  override async firstUpdated(): Promise<void> {
    this.setProxyTarget(this.table);

    this.#bulkActionsObserver.observe(this, {
      attributes: true,
      attributeFilter: ['aria-disabled', 'disabled'],
      childList: true,
      subtree: true
    });

    this.tbody.addEventListener('scroll', () => this.#onBodyScroll(), { passive: true });
    this.thead.addEventListener('scroll', () => this.#onHeaderScroll(), { passive: true });
    this.tbody.addEventListener('focusin', (event: FocusEvent) => this.#onFocusIn(event));
    this.#stickyResizeObserver.observe(this.thead);

    await this.#initializeColumnWidths();
  }

  async #initializeColumnWidths(): Promise<void> {
    const generation = this.#initialColumnWidthsGeneration,
      isCurrent = () => this.isConnected && generation === this.#initialColumnWidthsGeneration;

    // Workaround for https://github.com/lit/lit/issues/4232
    await new Promise(resolve => requestAnimationFrame(resolve));
    if (!isCurrent()) return;

    const host = this.tbody as VirtualizerHostElement;
    this.#virtualizer = host[virtualizerRef];
    this.#virtualizer?.disconnected();
    this.#virtualizer?.connected();

    try {
      if (this.dataSource?.items.length) {
        await this.#virtualizer?.layoutComplete;
      }
      if (!isCurrent()) return;
      await this.recalculateColumnWidths();
      if (isCurrent()) {
        this.#initialColumnWidthsReady = true;
        this.requestUpdate();
      }
    } catch (error) {
      // Disconnecting the virtualizer rejects its pending layout promise.
      if (isCurrent()) throw error;
    }
  }

  override willUpdate(changes: PropertyValues<this>): void {
    if (changes.has('dataSource') && this.dataSource) {
      this.#updateDataSource();
    }

    if (changes.has('items')) {
      this.dataSource = this.items
        ? new ArrayListDataSource(this.items, { selects: this.selects })
        : undefined;

      if (this.dataSource) {
        this.#updateDataSource();
      }
    }

    if (changes.has('selects') && this.dataSource?.selects !== this.selects) {
      this.dataSource!.selects = this.selects;
    }

    if (changes.has('scopedElements')) {
      this.#addScopedElements(this.scopedElements);
    }

    if (changes.has('ellipsizeText')) {
      this.#headerRows.at(-1)?.forEach(col => (col.ellipsizeText = this.ellipsizeText));
    }

    if (changes.has('grandTotalsMenu') && !this.grandTotalsMenu) {
      this.grandTotalsMenuOpen = false;
    }

    // Group header texts can change after the first render; keep the copied labels up to date
    this.#setColumnAccessibility(this.#columnDefinitions);
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (
      this.grandTotalsMenuOpen &&
      !this.renderRoot.querySelector('tr[part~="grand-totals-row"] sl-menu-button')
    ) {
      this.grandTotalsMenuOpen = false;
    }

    if (this.#hasBottomGrandTotals && this.tfoot) {
      this.#syncScrollLeft(this.tbody, this.tfoot);
    }

    if (this.arrowNavigation) {
      this.#keyboard.refresh();
    } else if (changes.has('arrowNavigation')) {
      this.#keyboard.disconnect();
    }
  }

  override render(): TemplateResult {
    const arrows = this.arrowNavigation,
      items = this.dataSource?.items ?? [],
      stickyIndex = this.stickyGroup
        ? Number(
            Object.keys(items).find(
              key => Object.getOwnPropertyDescriptor(items, key)?.value === this.stickyGroup
            ) ?? -1
          )
        : -1;
    return html`
      <slot
        @sl-column-update=${this.#onColumnUpdate}
        @slotchange=${this.#onSlotChange}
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
                  ${this.renderGroupRow(this.stickyGroup, stickyIndex, true)}
                </div>
              `
            : nothing
        }
      </div>
      ${
        !arrows && !this.noSkipLinks
          ? html`
              <a
                id="table-start"
                href="#table-end"
                class="skip-link-start"
                @click=${(e: Event & { target: HTMLSlotElement }) => this.#onSkipTo(e, 'end')}
                @focus=${(e: Event & { target: HTMLSlotElement }) => this.#onSkipToFocus(e, 'top')}>
                ${msg('Skip to end of table', { id: 'sl.grid.skipToEndOfTable' })}
              </a>
            `
          : nothing
      }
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
        aria-colcount=${this.#headerRows.at(-1)?.length || 0}
        aria-rowcount=${this.#headerRowCount + this.#bodyRowCount + Number(this.#hasGrandTotals)}
        part="table"
        style=${
          !this.#initialColumnWidthsReady &&
          this.#headerRows.some(row => row.some(col => !col.hidden && col.autoWidth))
            ? 'visibility: hidden'
            : nothing
        }
        aria-owns=${ifDefined(arrows && this.stickyGroup ? 'grid-sticky-group' : undefined)}
        role=${arrows ? 'grid' : 'table'}>
        <caption></caption>
        <thead
          @sl-filter-change=${this.#onFilterChange}
          @sl-filter-register=${this.#onFilterRegister}
          @sl-sorter-change=${this.#onSorterChange}
          @sl-sorter-register=${this.#onSorterRegister}
          part="thead">
          ${this.#headerRows.map(row => this.renderHeaderRow(row))}
          ${this.grandTotalsPosition === 'top' ? this.renderGrandTotalsRow() : nothing}
        </thead>
        <tbody
          id="tbody"
          tabindex=${ifDefined(arrows ? -1 : undefined)}
          part="tbody"
          @rangeChanged=${() => {
            void this.#scheduleColumnWidthCalculation(true);
            this.#scheduleStickyGroupUpdate();
          }}>
          ${virtualize({
            layout: { type: GridFlowLayout },
            items: this.#headerRows.length ? (this.dataSource?.items ?? []) : [],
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
          this.scrollbar || this.#hasBottomGrandTotals
            ? html`
                <tfoot @scroll=${this.#onFooterScroll}>
                  ${this.#hasBottomGrandTotals ? this.renderGrandTotalsRow() : nothing}
                  ${
                    this.scrollbar
                      ? html`
                          <tr class="scrollbar" role="presentation">
                            <td role="presentation">
                              <sl-scrollbar scroller="tbody"></sl-scrollbar>
                            </td>
                          </tr>
                        `
                      : nothing
                  }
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

      ${
        !arrows && !this.noSkipLinks
          ? html`
              <a
                id="table-end"
                href="#table-start"
                class="skip-link-end"
                @focus=${(e: Event & { target: HTMLSlotElement }) => this.#onSkipToFocus(e, 'bottom')}
                @click=${(e: Event & { target: HTMLSlotElement }) => this.#onSkipTo(e, 'start')}
                >${msg('Skip to start of table', { id: 'sl.grid.skipToStartOfTable' })}</a
              >
            `
          : nothing
      }
    `;
  }

  renderStyles(): TemplateResult | typeof nothing {
    const rows = this.#headerRows;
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
          :where(tbody tr:not([part~='group']) td, thead tr th, tr[part~='grand-totals-row'] td):nth-child(${index + 1}) {
            flex-grow: ${col.grow};
            inline-size: ${col.width || '100'}px;
            justify-content: ${col.computedAlign};
            ${col.computedType === 'number' || col.computedType === 'date' ? 'font-variant-numeric: tabular-nums;' : ''}
            ${col.sticky ? 'position: sticky;' : ''}
            ${
              col.sticky
                ? col.stickyPosition === 'start'
                  ? `inset-inline-start: ${this.#getStickyColumnOffset(index)}px;`
                  : `inset-inline-end: ${this.#getStickyColumnOffset(index)}px;`
                : ''
            }
            ${col.renderStyles()?.toString() ?? ''}
          }
          `;
      })}
    `;
  }

  renderHeaderRow(columns: Array<GridColumn<T>>): TemplateResult {
    const rowCount = this.#countHeaderRows([columns]),
      precedingRows = this.#headerRows.slice(0, Math.max(0, this.#headerRows.indexOf(columns))),
      offset = this.#countHeaderRows(precedingRows);

    return html`
      ${Array.from({ length: rowCount }).map(
        (_, rowIndex) => html`
          <tr aria-rowindex=${offset + rowIndex + 1} role="row">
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

  /**
   * Renders the grand totals row with the totals of the columns. The row is only rendered when at
   * least one column has grand totals configured. Override this method if you want to customize how
   * the whole row is rendered.
   */
  renderGrandTotalsRow(): TemplateResult | typeof nothing {
    const columns = this.#headerRows.at(-1) ?? [];

    if (!this.#hasGrandTotals) {
      return nothing;
    }

    const totals = this.#calculateGrandTotals(columns),
      summaryColumn = columns.find(
        col =>
          !col.hidden &&
          !(col instanceof GridSelectionColumn) &&
          !(col instanceof GridDragHandleColumn)
      ),
      formatColumns = columns.filter(
        col => col.grandTotalsType === 'boolean' && col.grandTotals === undefined
      ),
      showMenu = !!this.grandTotalsMenu && formatColumns.length > 0;

    return html`
      <tr
        aria-rowindex=${
          this.#headerRowCount + (this.grandTotalsPosition === 'top' ? 0 : this.#bodyRowCount) + 1
        }
        part="grand-totals-row"
        role="row">
        ${columns.map(col =>
          col.renderGrandTotals(totals.get(col), {
            summary: col === summaryColumn,
            menu: showMenu && col === summaryColumn,
            highlighted: showMenu && this.grandTotalsMenuOpen && formatColumns.includes(col),
            formatColumns
          })
        )}
      </tr>
    `;
  }

  renderItem(item: ListDataSourceItem<T>, index: number): TemplateResult {
    return item.type === 'group'
      ? this.renderGroupRow(item, index)
      : this.renderItemRow(item, index);
  }

  renderItemRow(item: ListDataSourceDataItem<T>, index: number): TemplateResult {
    const rows = this.#headerRows,
      active = this.activeRow === item.data,
      selected = this.dataSource?.isSelected(item),
      parts = [
        'row',
        index % 2 === 0 ? 'odd' : 'even',
        ...(selected ? ['selected'] : []),
        ...(active ? ['active'] : []),
        ...(isListDataSourceDataItem(this.#dragItem) && this.#dragItem.data === item.data
          ? ['dragging']
          : []),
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
        @click=${() => this.#onClickRow(item, index + 1)}
        @mousedown=${this.#onDragHandleStart}
        @touchstart=${this.#onDragHandleStart}
        @dragstart=${(event: DragEvent) => this.#onDragStart(event, item)}
        @dragenter=${(event: DragEvent) => this.#onDragEnter(event, item)}
        @dragover=${(event: DragEvent) => this.#onDragOver(event, item)}
        @dragend=${(event: DragEvent) => this.#onDragEnd(event, item)}
        @drop=${(event: DragEvent) => this.#onDrop(event, item)}
        aria-rowindex=${this.#bodyRowOffset + index + 1}
        aria-selected=${ariaSelected}
        index=${index}
        role="row"
        part=${parts.join(' ')}>
        ${rows[rows.length - 1].map(col => col.renderData(item))}
      </tr>
    `;
  }

  renderGroupRow(item: ListDataSourceGroupItem<T>, index: number, sticky = false): TemplateResult {
    const draggable = !!this.#columnDefinitions.find(
        col => !col.hidden && col instanceof GridDragHandleColumn
      ),
      groupDraggable =
        draggable &&
        !!item.members?.length &&
        (this.draggableRows === 'between' || this.draggableRows === 'between-or-on-top'),
      hidden = !sticky && !!this.stickyGroup && Object.is(this.stickyGroup.id, item.id);

    return html`
      <tr
        @mousedown=${this.#onDragHandleStart}
        @touchstart=${this.#onDragHandleStart}
        @dragover=${(event: DragEvent) => this.#onGroupDragOver(event, item)}
        @dragstart=${(event: DragEvent) => this.#onDragStart(event, item)}
        @dragend=${(event: DragEvent) => this.#onDragEnd(event, item)}
        @drop=${(event: DragEvent) => this.#onGroupDrop(event, item)}
        aria-hidden=${hidden ? 'true' : 'false'}
        id=${ifDefined(sticky ? 'grid-sticky-group' : undefined)}
        aria-rowindex=${sticky && !this.arrowNavigation ? nothing : this.#bodyRowOffset + index + 1}
        class=${sticky ? 'sticky-group-content' : ''}
        .draggable=${groupDraggable}
        .inert=${hidden}
        role=${sticky && !this.arrowNavigation ? 'presentation' : 'row'}
        part="group"
        index=${index}>
        <td
          aria-colindex=${ifDefined(this.arrowNavigation ? '1' : undefined)}
          part="group-header"
          role=${this.arrowNavigation ? 'gridcell' : sticky ? 'presentation' : 'cell'}>
          ${hidden ? nothing : this.#renderGroupHeader(item)}
        </td>
      </tr>
    `;
  }

  #renderGroupHeader(item: ListDataSourceGroupItem<T>): GridGroupHeader {
    const collapsed = this.dataSource?.isGroupCollapsed(item.id),
      draggable = !!this.#columnDefinitions.find(
        col => !col.hidden && col instanceof GridDragHandleColumn
      ),
      groupHeaderClasses = this.#getGroupHeaderClasses(),
      groupHeaderStyles = this.#getGroupHeaderStyles(),
      selectable = !!this.#columnDefinitions.find(
        col => !col.hidden && col instanceof GridSelectionColumn
      );

    let header = this.#groupHeaders.get(item);

    if (!header) {
      header = this.shadowRoot!.createElement('sl-grid-group-header');
      header.addEventListener('sl-select', event => this.#onGroupSelect(event, item));
      header.addEventListener('sl-toggle', event => this.#onGroupToggle(event, item));
      this.#groupHeaders.set(item, header);
    }

    header.className = groupHeaderClasses.join(' ');
    header.collapsed = collapsed;
    header.dragHandle = draggable;
    header.groupLabel = item.label;
    header.selectable = selectable;
    header.selected = item.selected ?? 'none';
    header.style.cssText = groupHeaderStyles ?? '';

    render(
      this.groupHeaderRenderer?.(item) ??
        html`
          <span slot="group-heading">
            ${item.label} ${typeof item.count === 'number' ? `(${item.count})` : nothing}
          </span>
        `,
      header,
      {
        host: this,
        creationScope: this.renderOptions.creationScope
      }
    );

    return header;
  }

  /** Updates the `width` of all columns which have `autoWidth` set to `true`. */
  async recalculateColumnWidths(): Promise<void> {
    await this.#scheduleColumnWidthCalculation(false);
  }

  #scheduleColumnWidthCalculation(growOnly: boolean): Promise<void> {
    if (!this.isConnected) {
      return Promise.resolve();
    }

    // A manual recalculation takes precedence over automatic grow-only requests.
    this.#pendingColumnWidthsGrowOnly = (this.#pendingColumnWidthsGrowOnly ?? true) && growOnly;
    return (this.#columnWidthCalculation ??= this.#flushColumnWidthCalculations());
  }

  async #flushColumnWidthCalculations(): Promise<void> {
    try {
      while (this.isConnected && this.#pendingColumnWidthsGrowOnly !== undefined) {
        // Combine range changes arriving within a frame into a single measurement.
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
        const growOnly = this.#pendingColumnWidthsGrowOnly;
        this.#pendingColumnWidthsGrowOnly = undefined;
        await this.#recalculateColumnWidths(growOnly);
        // Requests arriving while cells or fonts update are measured in the next pass.
      }
    } finally {
      this.#columnWidthCalculation = undefined;
      this.#pendingColumnWidthsGrowOnly = undefined;
    }
  }

  async #recalculateColumnWidths(growOnly = false): Promise<void> {
    // The virtualizer renders the new range asynchronously. Custom cell renderers
    // must also finish rendering before their intrinsic sizes can be measured.
    await this.updateComplete;
    if (!this.isConnected || !this.#headerRows.length) {
      return;
    }

    if (this.#headerRows.at(-1)!.some(col => !col.hidden && col.autoWidth)) {
      await Promise.all(
        Array.from(this.tbody.querySelectorAll('*'))
          .filter((element): element is LitElement => element instanceof LitElement)
          .map(element => element.updateComplete)
      );
      await document.fonts.ready;
    }

    // Column definitions may have changed while custom content or fonts were loading.
    const rows = this.#headerRows;
    if (!this.isConnected || !rows.length) {
      return;
    }

    const measurements = rows[rows.length - 1]
        .filter(col => !col.hidden && col.autoWidth)
        .map(col => {
          const index = rows[rows.length - 1].indexOf(col),
            cells = Array.from(
              this.renderRoot.querySelectorAll<HTMLElement>(
                `:where(tbody tr:not([part~='group']) td, th, tr[part~='grand-totals-row'] td):nth-child(${index + 1})`
              )
            ).map(cell => ({
              cell,
              inlineSize: cell.style.inlineSize,
              flexGrow: cell.style.flexGrow
            }));

          return { col, cells, width: growOnly ? (col.width ?? 0) : 0 };
        }),
      cells = measurements.flatMap(measurement => measurement.cells);

    try {
      // Batch all writes before reading any geometry to avoid layout per cell.
      cells.forEach(({ cell }) => {
        cell.style.flexGrow = '0';
        cell.style.inlineSize = 'max-content';
      });

      measurements.forEach(measurement => {
        measurement.width = measurement.cells.reduce(
          (width, { cell }) => Math.max(width, cell.getBoundingClientRect().width),
          measurement.width
        );
      });
    } finally {
      cells.forEach(({ cell, inlineSize, flexGrow }) => {
        cell.style.inlineSize = inlineSize;
        cell.style.flexGrow = flexGrow;
      });
    }

    measurements.forEach(({ col, width }) => {
      col.width = width;
    });

    const columns = this.#columnDefinitions.filter(col => !col.hidden);

    // Since we set an explicit width for the `<thead>` and `<tbody>`, we also need
    // to set an explicit width for all the `<tr>` elements. Otherwise, the sticky columns
    // will not be sticky when you scroll horizontally.
    const rowWidth = columns.reduce((acc, cur) => acc + Number(cur?.width ?? 0), 0);
    this.style.setProperty('--sl-grid-row-width', `${rowWidth}px`);

    const scrollbarMarginInlineStart = columns
        .filter(col => col.stickyPosition === 'start')
        .reduce((acc, cur) => acc + Number(cur?.width ?? 0), 0),
      scrollbarMarginInlineEnd = columns
        .filter(col => col.stickyPosition === 'end')
        .reduce((acc, cur) => acc + Number(cur?.width ?? 0), 0);

    this.style.setProperty(
      '--sl-grid-scrollbar-margin-inline',
      `${scrollbarMarginInlineStart}px ${scrollbarMarginInlineEnd}px`
    );

    this.style.setProperty(
      '--sl-grid-scrollbar-inline-size',
      `calc(var(--sl-grid-width) - ${scrollbarMarginInlineStart + scrollbarMarginInlineEnd}px)`
    );

    // Manually trigger the scrollbar to update its thumb size since the scrollbar
    // is monitoring the `<tbody>` element and the width of that may not have changed,
    // only the contents of the element may have changed width.
    this.renderRoot.querySelector('sl-scrollbar')?.updateThumbSize();

    // Update the scrollbar position
    this.#onScroll();

    this.requestUpdate();
  }

  #onCancelSelection(): void {
    this.dataSource?.deselectAll();
    this.dataSource?.update();
  }

  #onClickRow(item: ListDataSourceDataItem<T>, index: number): void {
    if (this.rowAction === 'activate') {
      this.dataSource?.deselectAll();
      this.dataSource?.update();

      if (this.activeRow === item.data) {
        this.activeRow = undefined; // Deselect if the same row is clicked again
      } else {
        this.activeRow = item.data;
      }

      // Capture the clicked row state before emitting: listeners may synchronously mutate activeRow.
      const isNowActive = this.activeRow === item.data;

      this.activeRowChangeEvent.emit(this.activeRow);
      this.#announceSelection(item, index, isNowActive);
    } else if (this.rowAction === 'select') {
      this.dataSource?.toggle(item);
      this.dataSource?.update();
      this.#announceSelection(item, index);
    } else {
      return;
    }

    this.#skipNextFocusAnnounce = true;

    // Reset the flag soon so it only skips focus events from this click (e.g. focus moving to a button in the row)
    setTimeout(() => (this.#skipNextFocusAnnounce = false));
  }

  #onColumnUpdate(event: Event & { target: GridColumn<T> }): void {
    this.#addScopedElements(event.target.scopedElements);

    // When the contents of a column group change, the flattened header rows and the
    // accessibility metadata (group header ids, column indexes) need to be rebuilt.
    if (event.target instanceof GridColumnGroup && this.#columnDefinitions.length) {
      this.#updateColumns(this.#columnDefinitions);
      this.requestUpdate();

      // Refresh the row width, scrollbar measurements and auto-width columns for the new layout
      void this.recalculateColumnWidths();
    }
  }

  #announceSelection(item: ListDataSourceDataItem<T>, index: number, selected?: boolean): void {
    const isSelected =
      selected !== undefined
        ? selected
        : this.rowAction === 'activate'
          ? this.activeRow === item.data
          : !!this.dataSource?.isSelected(item);

    const rowNumber = index + this.#bodyRowOffset;

    announce(
      isSelected
        ? msg(str`Row ${rowNumber} activated`, { id: 'sl.grid.rowActivated' })
        : msg(str`Row ${rowNumber} deactivated`, { id: 'sl.grid.rowDeactivated' }),
      'polite'
    );
  }

  #onFocusIn(event: FocusEvent): void {
    const path = event.composedPath(),
      focused = path[0],
      cellIndex = path.findIndex(el => el instanceof HTMLTableCellElement),
      // Some custom controls focus a tiny input while drawing their focus indicator on the host.
      control =
        (cellIndex >= 0
          ? path
              .slice(0, cellIndex)
              .find(
                (el): el is HTMLElement => el instanceof HTMLElement && el.localName.includes('-')
              )
          : undefined) ?? event.target;

    if (
      control instanceof Element &&
      focused instanceof Element &&
      this.tfoot?.querySelector('[part~="grand-totals-row"]')
    ) {
      requestAnimationFrame(() => this.#scrollFocusedControlAboveFooter(control, focused));
    }

    // Skip the focus announcement if it was triggered by a click that is already announced
    if (this.#skipNextFocusAnnounce) {
      this.#skipNextFocusAnnounce = false;
      return;
    }

    const row = (event.target as HTMLElement)?.closest?.('tr');

    if (!row || this.rowAction !== 'activate' || !row.part.contains('active')) {
      return;
    }

    const index = row.getAttribute('aria-rowindex');

    if (index) {
      const rowNumber = Number(index);

      // Use 'assertive' so the user knows right away which row they are in
      announce(
        msg(str`In activated row ${rowNumber}`, { id: 'sl.grid.inActivatedRow' }),
        'assertive',
        true
      );
    }
  }

  #scrollFocusedControlAboveFooter(control: Element, focused: Element): void {
    const footer = this.tfoot;

    if (
      !control.isConnected ||
      !focused.isConnected ||
      !focused.matches(':focus') ||
      !footer?.querySelector('[part~="grand-totals-row"]')
    ) {
      return;
    }

    const controlRect = control.getBoundingClientRect(),
      footerRect = footer.getBoundingClientRect();

    if (
      controlRect.bottom <= footerRect.top ||
      controlRect.top >= footerRect.bottom ||
      controlRect.right <= footerRect.left ||
      controlRect.left >= footerRect.right
    ) {
      return;
    }

    let ancestor: Element | null = footer;

    while (ancestor) {
      const root = ancestor.getRootNode();
      ancestor = ancestor.parentElement ?? (root instanceof ShadowRoot ? root.host : null);

      if (
        ancestor instanceof HTMLElement &&
        /(auto|scroll|hidden|overlay)/.test(getComputedStyle(ancestor).overflowY) &&
        ancestor.scrollHeight > ancestor.clientHeight
      ) {
        ancestor.scrollBy({ top: controlRect.bottom - footerRect.top + 2, behavior: 'instant' });
        return;
      }
    }

    window.scrollBy({ top: controlRect.bottom - footerRect.top + 2, behavior: 'instant' });
  }

  #onDataSourceUpdate = () => {
    this.requestUpdate();
    // Do not wait for the directive's deferred config update to invalidate the rendered rows.
    if (this.#virtualizer) {
      this.#virtualizer.items = this.dataSource?.items;
    }
    this.#scheduleStickyGroupUpdate();
    // A data source can refresh existing rows while retaining its items array.
    // In that case the virtualizer does not emit a rangeChanged event.
    void this.#scheduleColumnWidthCalculation(true);
  };

  #onDragHandleStart = (event: MouseEvent | TouchEvent): void => {
    const row = event.currentTarget as HTMLTableRowElement,
      handle = event
        .composedPath()
        .find(
          (element): element is HTMLElement =>
            element instanceof HTMLElement && element.part.contains('drag-handle')
        );

    if (!row.draggable || !handle || handle.part.contains('fixed')) {
      return;
    }

    this.#clearDragArm();
    this.#dragArmedRow = row;
    window.addEventListener('mouseup', this.#onDragHandleRelease, { once: true });
    window.addEventListener('touchend', this.#onDragHandleRelease, { once: true });
    window.addEventListener('touchcancel', this.#onDragHandleRelease, { once: true });
    window.addEventListener('blur', this.#onDragHandleRelease, { once: true });
  };

  #onDragHandleRelease = (): void => {
    const row = this.#dragArmedRow;

    this.#clearDragArm();

    // Group rows contain their own native draggable handle. Data rows need the draggable
    // attribute removed when a handle press ends without starting a drag.
    if (row && !row.part.contains('group')) {
      row.removeAttribute('draggable');
    }
  };

  #clearDragArm(): void {
    this.#dragArmedRow = undefined;
    window.removeEventListener('mouseup', this.#onDragHandleRelease);
    window.removeEventListener('touchend', this.#onDragHandleRelease);
    window.removeEventListener('touchcancel', this.#onDragHandleRelease);
    window.removeEventListener('blur', this.#onDragHandleRelease);
  }

  #onDragStart(event: DragEvent, item: ListDataSourceItem<T>): void {
    const row = event.currentTarget as HTMLTableRowElement;

    // Native draggable elements inside a cell, such as images, also emit drag events. Only start
    // dragging a grid row when its handle armed this specific pointer gesture.
    if (this.#dragArmedRow !== row) {
      return;
    }

    this.#clearDragArm();

    event.stopPropagation();

    window.addEventListener('dragover', this.#onWindowDragOver);

    const rowRect = row.getBoundingClientRect();

    if (isSafari) {
      // Safari doesn't position drag images from transformed elements properly so we need to
      // switch to use top temporarily. See https://bugs.webkit.org/show_bug.cgi?id=267811
      const transform = row.style.transform;
      row.style.top = /translate\(0px, (.+)\)/.exec(transform)?.at(1) ?? '';
      row.style.transform = 'none';
      requestAnimationFrame(() => {
        row.style.top = '';
        row.style.transform = transform;
      });
    }

    event.dataTransfer!.effectAllowed = 'move';
    event.dataTransfer!.setData('text/plain', String(item.id));

    // Create a clone of the row for the drag image
    this.#dragClone = this.#cloneRowForDragging(row, item);
    this.renderRoot.appendChild(this.#dragClone);
    event.dataTransfer!.setDragImage(
      this.#dragClone,
      event.clientX - rowRect.left,
      event.clientY - rowRect.top
    );

    this.#dragItem = item;
    const items = this.dataSource?.items ?? [],
      dragItemIndex = items.indexOf(item);
    this.#itemBeforeDragItem = items[dragItemIndex - 1];
    this.#itemAfterDragItem = items[dragItemIndex + 1];

    // Update styles in the next frame, after the drag image has been created
    requestAnimationFrame(() => {
      if (this.draggableRows !== 'between-or-on-top') {
        this.dropTargetMode = this.draggableRows;
      }

      this.requestUpdate();
    });

    this.dragStartEvent.emit({ grid: this, item });
  }

  #onDragEnter(_event: DragEvent, item: ListDataSourceDataItem<T>): void {
    if (this.#dragItem === item || this.view.isFixedItem(item.data)) {
      return;
    }
  }

  #onDragOver(event: DragEvent, item: ListDataSourceDataItem<T>): void {
    if (!this.#dragItem) {
      return;
    }

    event.preventDefault();

    const { draggableRows, dropFilter } = this;

    // Reset any drop targets
    this.renderRoot
      .querySelectorAll('.drop-target')
      .forEach(el => el.classList.remove('drop-target'));

    if (draggableRows === 'on-grid' && dropFilter?.(item)) {
      this.tbody.classList.add('drop-target');
    } else {
      const row = event
          .composedPath()
          .find((el): el is HTMLTableRowElement => el instanceof HTMLTableRowElement),
        fixed = !!row?.part.contains('fixed');

      if (!row || fixed) {
        return;
      } else if (
        draggableRows === 'between' ||
        (draggableRows === 'between-or-on-top' && this.dropTargetMode === 'between')
      ) {
        const { top, height } = row.getBoundingClientRect();

        // If the cursor is in the top half of the row, make this row the drop target
        this.dataSource?.reorder(
          this.#dragItem,
          item,
          event.clientY < top + height / 2 ? 'before' : 'after'
        );

        this.requestUpdate();
      } else if (
        draggableRows === 'on-top' ||
        (draggableRows === 'between-or-on-top' && this.dropTargetMode === 'on-top')
      ) {
        if (dropFilter?.(item.data)) {
          row?.classList.add('drop-target');
        }
      }
    }
  }

  #onGroupDragOver(event: DragEvent, item: ListDataSourceGroupItem<T>): void {
    if (
      !this.#dragItem ||
      !(
        this.draggableRows === 'between' ||
        (this.draggableRows === 'between-or-on-top' && this.dropTargetMode === 'between')
      )
    ) {
      return;
    }

    event.preventDefault();

    this.renderRoot
      .querySelectorAll('.drop-target')
      .forEach(el => el.classList.remove('drop-target'));

    const row = event
      .composedPath()
      .find((el): el is HTMLTableRowElement => el instanceof HTMLTableRowElement);

    if (!row || !item.members?.length) {
      return;
    }

    row.classList.add('drop-target');
  }

  #onDragEnd(event: DragEvent, item: ListDataSourceItem<T>): void {
    if (!this.#dragItem) {
      return;
    }

    window.removeEventListener('dragover', this.#onWindowDragOver);

    const row = event
      .composedPath()
      .find((el): el is HTMLTableRowElement => el instanceof HTMLTableRowElement);

    // Data rows are armed by their handle for each gesture. Group rows keep their
    // rendered draggable state so the same group can be dragged again.
    if (row && !row.part.contains('group')) {
      row.removeAttribute('draggable');
    }

    // Reset any drop targets
    this.renderRoot
      .querySelectorAll('.drop-target')
      .forEach(el => el.classList.remove('drop-target'));

    this.#dragItem = this.dropTargetMode = this.#itemBeforeDragItem = undefined;
    this.#itemAfterDragItem = undefined;

    this.#dragClone?.remove();
    this.#dragClone = undefined;

    // Force rerender immediately so drag-and-drop reordering becomes visible right away.
    this.view.refresh();

    this.dragEndEvent.emit({ grid: this, item });
  }

  #onDrop(event: DragEvent, item: ListDataSourceDataItem<T>): void {
    if (!this.#dragItem) {
      return;
    }

    if (this.draggableRows === 'on-grid') {
      this.dropEvent.emit({ grid: this, item: this.#dragItem, position: 'on-grid' });
    } else if (
      this.draggableRows === 'on-top' ||
      (this.draggableRows === 'between-or-on-top' && this.dropTargetMode === 'on-top')
    ) {
      this.dropEvent.emit({
        grid: this,
        item: this.#dragItem,
        relativeItem: item.data,
        position: 'on-top'
      });
    } else if (
      this.draggableRows === 'between' ||
      (this.draggableRows === 'between-or-on-top' && this.dropTargetMode === 'between')
    ) {
      const row = event
          .composedPath()
          .find((el): el is HTMLTableRowElement => el instanceof HTMLTableRowElement),
        { top, height } = row?.getBoundingClientRect() ?? { top: 0, height: 0 },
        position = event.clientY < top + height / 2 ? 'before' : 'after';

      const proceeded = this.dropEvent.emit({
        grid: this,
        item: this.#dragItem,
        relativeItem: item.data,
        position
      });

      if (!proceeded) {
        this.#restoreDraggedItemPosition();
      }

      // Items are already reordered during dragover; avoid reordering again on drop.

      this.requestUpdate();
    }
  }

  #onGroupDrop(event: DragEvent, item: ListDataSourceGroupItem<T>): void {
    if (
      !this.#dragItem ||
      !(
        this.draggableRows === 'between' ||
        (this.draggableRows === 'between-or-on-top' && this.dropTargetMode === 'between')
      )
    ) {
      return;
    }

    const row = event
        .composedPath()
        .find((el): el is HTMLTableRowElement => el instanceof HTMLTableRowElement),
      members = item.members;

    if (!row || !members?.length) {
      return;
    }

    const { top, height } = row.getBoundingClientRect(),
      position = event.clientY < top + height / 2 ? 'before' : 'after',
      relativeItem = position === 'before' ? members[0] : members.at(-1);

    if (!relativeItem) {
      return;
    }

    if (
      this.dropEvent.emit({
        grid: this,
        item: this.#dragItem,
        relativeItem: relativeItem.data,
        position
      })
    ) {
      this.dataSource?.reorder(this.#dragItem, relativeItem, position);
    }
    this.requestUpdate();
  }

  #restoreDraggedItemPosition(): void {
    if (!this.#dragItem) {
      return;
    }

    if (this.#itemBeforeDragItem) {
      this.dataSource?.reorder(this.#dragItem, this.#itemBeforeDragItem, 'after');
      return;
    }

    if (this.#itemAfterDragItem) {
      this.dataSource?.reorder(this.#dragItem, this.#itemAfterDragItem, 'before');
    }
  }

  #onFilterRegister({ target }: SlFilterRegisterEvent & { target: GridFilter<T> }): void {
    this.#filters = [...this.#filters, target];

    if (this.#filterDebounceTimer) {
      clearTimeout(this.#filterDebounceTimer);
    }

    this.#filterDebounceTimer = setTimeout(() => {
      this.#applyFilters(target.active);
      this.#filterDebounceTimer = undefined;
    });
  }

  #onFilterChange(): void {
    this.#applyFilters(true);
  }

  #onGroupSelect(event: SlSelectEvent<boolean>, item: ListDataSourceItem<T>): void {
    if (event.detail) {
      this.dataSource?.select(item);
    } else {
      this.dataSource?.deselect(item);
    }

    this.dataSource?.update();
  }

  async #onGroupToggle(_event: SlToggleEvent<boolean>, item: ListDataSourceItem<T>): Promise<void> {
    const dataSource = this.dataSource,
      scrollLeft = this.tbody.scrollLeft,
      restoreRow = this.stickyGroup === item && !this.#findGroupRow(item.id),
      header = restoreRow
        ? this.renderRoot.querySelector<GridGroupHeader>(
            '.sticky-group-content sl-grid-group-header'
          )
        : undefined,
      focusPath = header ? this.#getGroupFocusPath(header) : undefined;

    dataSource?.toggleGroup(item.id);
    dataSource?.update();

    if (restoreRow && dataSource?.isGroupCollapsed(item.id)) {
      await this.updateComplete;
      if (!this.isConnected || this.dataSource !== dataSource) {
        return;
      }

      const options: ScrollIntoViewOptions = {
        behavior: 'instant',
        block: 'center',
        inline: 'nearest'
      };
      try {
        await this.#virtualizer?.layoutComplete;
        if (!this.isConnected || this.dataSource !== dataSource) {
          return;
        }
        if (!this.#findGroupRow(item.id)) {
          const items = dataSource.items;
          let index = 0;

          // Skip group members so locating a remote group does not fetch preceding pages.
          while (index < items.length && items[index] !== item) {
            const candidate = items[index];
            index +=
              candidate.type === 'group' && !dataSource.isGroupCollapsed(candidate.id)
                ? 1 + (candidate.members?.length ?? 0)
                : 1;
          }
          if (index === items.length) {
            return;
          }
          this.#virtualizer?.element(index)?.scrollIntoView(options);
          await this.#virtualizer?.layoutComplete;
        }
      } catch (error) {
        // Disconnecting the virtualizer rejects its pending layout promise.
        if (this.isConnected && this.dataSource === dataSource) throw error;
        return;
      }
      if (
        !this.isConnected ||
        this.dataSource !== dataSource ||
        !dataSource.isGroupCollapsed(item.id)
      ) {
        return;
      }

      // The virtualizer renders the row; native scrolling also reaches outer scroll containers.
      this.#findGroupRow(item.id)?.scrollIntoView(options);
      this.tbody.scrollLeft = scrollLeft;
      this.#onScroll();
      if (header && focusPath) {
        await header.updateComplete;
        this.#restoreGroupFocus(header, focusPath);
      }
    }
  }

  #onBodyScroll(): void {
    this.#onScroll();
  }

  #scheduleStickyGroupUpdate(): void {
    if (this.#stickyUpdateFrame !== undefined || !this.isConnected || !this.hasUpdated) {
      return;
    }

    this.#stickyUpdateFrame = requestAnimationFrame(() => {
      this.#stickyUpdateFrame = undefined;
      this.#updateStickyGroup();
    });
  }

  /**
   * Tracks the group crossing the bottom of the sticky grid header. The overlay keeps its header
   * available even when the virtualizer removes the original row.
   */
  #updateStickyGroup(): void {
    const headerRect = this.thead.getBoundingClientRect(),
      headerInset = parseFloat(getComputedStyle(this.thead).insetBlockStart),
      boundary = headerRect.bottom,
      rows = Array.from(this.tbody.querySelectorAll<HTMLTableRowElement>('tr[index]'), row => ({
        row,
        rect: row.getBoundingClientRect()
      })),
      activeRow = rows.find(({ rect }) => rect.top <= boundary && rect.bottom > boundary),
      item = activeRow
        ? this.dataSource?.items[Number(activeRow.row.getAttribute('index'))]
        : undefined;

    let group = item?.type === 'group' ? item : item?.group;

    // A group header at the boundary is already visible in its original row.
    // Collapsed groups have no member rows for a sticky header to accompany.
    if (
      (item?.type === 'group' && activeRow?.rect.top === boundary) ||
      (group && this.dataSource?.isGroupCollapsed(group.id))
    ) {
      group = undefined;
    }

    this.style.setProperty(
      '--_sticky-grid-header-height',
      `${headerRect.height + (Number.isFinite(headerInset) ? headerInset : 0)}px`
    );

    this.#setStickyGroup(group);

    const scroller = this.renderRoot.querySelector<HTMLElement>('.sticky-group-scroller'),
      content = this.renderRoot.querySelector<HTMLElement>('.sticky-group-content'),
      next = rows.find(({ row, rect }) => row.part.contains('group') && rect.top > boundary);

    if (this.#stickyScroller !== scroller) {
      if (this.#stickyScroller) {
        this.#stickyResizeObserver.unobserve(this.#stickyScroller);
      }

      this.#stickyScroller = scroller ?? undefined;

      if (scroller) {
        this.#stickyResizeObserver.observe(scroller);
      }
    }

    if (!scroller || !content || !group) {
      return;
    }

    scroller.scrollLeft = this.tbody.scrollLeft;

    // Move the current header upward only when the next group starts overlapping it.
    const height = scroller.offsetHeight,
      offset = next ? Math.min(0, next.rect.top - boundary - height) : 0;

    this.style.setProperty('--_sticky-group-row-height', `${height}px`);
    content.style.translate = `0 ${offset}px`;
  }

  #setStickyGroup(group: ListDataSourceGroupItem<T> | undefined): void {
    if (this.stickyGroup === group) {
      return;
    }

    const previous = this.stickyGroup,
      source = previous
        ? this.renderRoot.querySelector<GridGroupHeader>(
            '.sticky-group-content sl-grid-group-header'
          )
        : this.#findGroupRow(group?.id)?.querySelector<GridGroupHeader>('sl-grid-group-header'),
      sameGroup = !!previous && !!group && Object.is(previous.id, group.id),
      focusPath = !sameGroup && source ? this.#getGroupFocusPath(source) : undefined;

    if (!sameGroup && group) {
      const row = this.#findGroupRow(group.id);

      if (row) {
        // Preserve the original row's height before its header moves into the overlay.
        this.style.setProperty(
          '--_sticky-group-row-height',
          `${row.getBoundingClientRect().height}px`
        );
      }
    }

    this.stickyGroup = group;

    // Moving the retained header can lose focus; restore it once the grid and header have rendered.
    void this.updateComplete.then(async () => {
      if (focusPath && this.stickyGroup === group) {
        const target = previous
          ? this.#findGroupRow(previous.id)?.querySelector<GridGroupHeader>('sl-grid-group-header')
          : this.renderRoot.querySelector<GridGroupHeader>(
              '.sticky-group-content sl-grid-group-header'
            );

        if (target) {
          await target.updateComplete;
          this.#restoreGroupFocus(target, focusPath);
        }
      }

      this.#scheduleStickyGroupUpdate();
    });
  }

  #findGroupRow(id: unknown): HTMLTableRowElement | undefined {
    return Array.from(this.tbody.querySelectorAll<HTMLTableRowElement>('tr[part~="group"]')).find(
      row => Object.is(this.dataSource?.items[Number(row.getAttribute('index'))]?.id, id)
    );
  }

  #getGroupFocusPath(group: GridGroupHeader): Array<number | 'shadow'> | undefined {
    let active = this.shadowRoot?.activeElement ?? null;

    while (active?.shadowRoot?.activeElement) {
      active = active.shadowRoot.activeElement;
    }

    const path: Array<number | 'shadow'> = [];
    let node: Node | null = active;

    while (node && node !== group) {
      const parent: Node | null = node.parentNode;

      if (!parent) {
        return undefined;
      }
      path.unshift(Array.from(parent.childNodes).indexOf(node as ChildNode));

      if (parent instanceof ShadowRoot) {
        path.unshift('shadow');
        node = parent.host;
      } else {
        node = parent;
      }
    }
    return node === group ? path : undefined;
  }

  #restoreGroupFocus(group: GridGroupHeader, path: Array<number | 'shadow'>): void {
    let node: Node | null = group;

    for (const step of path) {
      node =
        step === 'shadow'
          ? node instanceof Element
            ? node.shadowRoot
            : null
          : (node?.childNodes[step] ?? null);
    }

    if (node instanceof HTMLElement) {
      node.focus({ preventScroll: true });
    }
  }

  #onHeaderScroll(): void {
    if (this.thead.scrollLeft === this.tbody.scrollLeft) {
      return;
    }

    this.#syncScrollLeft(this.thead, this.tbody);
    this.#onScroll();
  }

  #onFooterScroll = (): void => {
    if (this.tfoot.scrollLeft === this.tbody.scrollLeft) {
      return;
    }

    // Scrolling the grand totals row (e.g. by moving focus to the format menu) scrolls the body
    this.#syncScrollLeft(this.tfoot, this.tbody);
    this.#onScroll();
  };

  #onScroll(): void {
    const { offsetWidth, scrollLeft, scrollWidth } = this.tbody;

    this.scrollbar = scrollWidth > offsetWidth;
    this.#syncScrollLeft(this.tbody, this.thead);
    this.#scheduleStickyGroupUpdate();

    if (this.#hasBottomGrandTotals && this.tfoot) {
      this.#syncScrollLeft(this.tbody, this.tfoot);
    }

    this.toggleAttribute('scrollable', this.scrollbar);
    this.toggleAttribute('scrollable-start', this.scrollbar && scrollLeft > 0);
    this.toggleAttribute(
      'scrollable-end',
      this.scrollbar && Math.round(scrollLeft) < scrollWidth - offsetWidth
    );
  }

  #syncScrollLeft(source: HTMLElement, target: HTMLElement): void {
    if (this.#scrollSyncing || target.scrollLeft === source.scrollLeft) {
      return;
    }

    this.#scrollSyncing = true;
    target.scrollLeft = source.scrollLeft;
    this.#scrollSyncing = false;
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

  #onSkipTo(event: Event & { target: HTMLSlotElement }, destination: string): void {
    // Not all frameworks work well with hash links, so we need to prevent the default behavior and focus the target manually
    event.preventDefault();
    this.table?.scrollIntoView({
      behavior: 'instant',
      block: destination as ScrollLogicalPosition
    });
    (this.renderRoot.querySelector(`#table-${destination}`) as HTMLLinkElement).focus();
  }

  #onSkipToFocus(e: Event & { target: HTMLSlotElement }, position: 'top' | 'bottom') {
    if (!('anchorName' in document.documentElement.style)) {
      const bottomAnchor = this.tfoot ?? this.tbody.querySelector('tr:last-of-type');
      positionPopover(e.target, position === 'top' ? this.thead : bottomAnchor, {
        position: `${position}-start`
      });
    }
  }

  async #onSlotChange(event: Event & { target: HTMLSlotElement }): Promise<void> {
    const elements = event.target.assignedElements({ flatten: true }),
      columns = elements.filter((el): el is GridColumn<T> => el instanceof GridColumn);

    columns.forEach((col, index) => {
      this.#addScopedElements(col.scopedElements);

      col.grid = this;

      if (this.dataSource) {
        col.itemsChanged();
      }

      if (this.ellipsizeText) {
        col.ellipsizeText = this.ellipsizeText;
      }

      if (col.sticky) {
        if (index === 0) {
          col.stickyOrder = 'first';
          col.stickyPosition = 'start';
        } else if (index === columns.length - 1) {
          col.stickyOrder = columns.at(index - 1)?.sticky ? 'last' : 'first';
          col.stickyPosition = 'end';
        } else if (columns.at(index - 1)?.sticky) {
          col.stickyPosition = columns.at(index - 1)!.stickyPosition;

          if (!columns.at(index + 1)?.sticky) {
            col.stickyOrder = 'last';
          }
        } else {
          col.stickyOrder = 'first';
          col.stickyPosition = 'end';
        }
      }

      if (col instanceof GridFilterColumn) {
        const { value } = this.dataSource?.filters.get(col.id) || {};
        if (value) {
          // oxlint-disable-next-line typescript/no-base-to-string
          col.value = String(value);
        }
      } else if (col instanceof GridSortColumn && this.dataSource?.sort) {
        const sort = this.dataSource.sort;

        if ('path' in sort && sort.path === col.path) {
          col.direction = sort.direction;
        } else if ('sorter' in sort && sort.sorter === col.sorter) {
          col.direction = sort.direction;
        }
      }
    });

    // Wait for all the columns to update; the column group especially
    // needs time for the slotchange event to fire.
    await Promise.allSettled(columns.map(async col => await col.updateComplete));

    // Cleanup any columns that are no longer in the slot, and rebuild the header rows
    this.#updateColumns(columns);

    // Recalculate the column widths
    await this.recalculateColumnWidths();
  }

  #onSorterChange({ target }: Event & { target: GridSorter<T> }): void {
    if (!target.direction) {
      // Remove the sort if the direction is not set
      this.dataSource?.removeSort();
    }

    this.#sorters.filter(sorter => sorter !== target).forEach(sorter => sorter.reset());
    this.#applySorters(true);
  }

  #onSorterRegister({ target }: SlSorterRegisterEvent & { target: GridSorter<T> }): void {
    this.#sorters = [...this.#sorters, target];

    if (this.#sorterDebounceTimer) {
      clearTimeout(this.#sorterDebounceTimer);
    }

    this.#sorterDebounceTimer = setTimeout(() => {
      this.#applySorters(this.#sorters.some(s => s.direction));
      this.#sorterDebounceTimer = undefined;
    });
  }

  #addScopedElements(scopedElements?: Record<string, typeof HTMLElement>): void {
    if (scopedElements) {
      for (const [tagName, klass] of Object.entries(scopedElements)) {
        if (!this.registry?.get(tagName)) {
          this.registry?.define(tagName, klass);
        }
      }
    }
  }

  #applyFilters(update = false): void {
    this.#filters.forEach(f => {
      const id = f.column.id,
        empty = (Array.isArray(f.value) && f.value.length === 0) || !f.value;

      if (!empty && (f.filter || f.path)) {
        this.dataSource?.addFilter(id, f.filter! || f.path!, f.value);
      } else if (empty) {
        this.dataSource?.removeFilter(id);
      } else {
        console.warn(
          `The column ${id} is missing a filter or path. Either provide a path or a filter function, otherwise the filter cannot not work.`
        );

        this.dataSource?.removeFilter(id);
      }
    });

    if (update) {
      if (this.#dataSourceUpdateTimer) {
        clearTimeout(this.#dataSourceUpdateTimer);
      }

      this.#dataSourceUpdateTimer = setTimeout(() => this.dataSource?.update(), 10);
    }

    // Let the filter columns know that the filter has changed
    this.stateChangeEvent.emit({ grid: this });
  }

  #applySorters(update = false): void {
    const sorter = this.#sorters.find(sorter => !!sorter.direction);

    if (sorter && (sorter.sorter || sorter.path)) {
      this.dataSource?.setSort(sorter.sorter! || sorter.path!, sorter.direction ?? 'asc');
    } else if (sorter) {
      console.warn(
        `The column ${sorter?.column.id} is missing a sorter or path. Either provide a path or a sorter function, otherwise the sorter cannot not work.`
      );
    }

    if (update) {
      if (this.#dataSourceUpdateTimer) {
        clearTimeout(this.#dataSourceUpdateTimer);
      }

      this.#dataSourceUpdateTimer = setTimeout(() => this.dataSource?.update(), 10);
    }

    // Let the sort columns know that the sort has changed
    this.stateChangeEvent.emit({ grid: this });
  }

  #cloneRowForDragging(row: HTMLTableRowElement, item: ListDataSourceItem<T>): HTMLTableRowElement {
    const clone = document.createElement('tr');
    clone.setAttribute('aria-hidden', 'true');
    clone.style.background = 'transparent';
    clone.style.border = 'var(--sl-size-borderWidth-default) solid var(--sl-color-border-plain)';
    clone.style.borderRadius = 'var(--sl-size-borderRadius-default)';
    clone.style.cursor = 'grabbing';
    clone.style.overflow = 'clip';
    clone.style.width = row.getBoundingClientRect().width + 'px';

    if (isListDataSourceDataItem(item)) {
      render(
        html`${this.#columnDefinitions.filter(col => !col.hidden).map(col => col.renderData(item))}`,
        clone,
        {
          creationScope: this.shadowRoot as unknown as Document
        }
      );
    }

    Array.from(clone.querySelectorAll('td')).forEach((cell: HTMLElement, index: number) => {
      cell.style.background = 'var(--sl-elevation-surface-raised-default)';
      cell.style.flexGrow = '0';
      cell.style.width = row.children[index].getBoundingClientRect().width + 'px';
    });

    return clone;
  }

  /**
   * Flattens the column groups.
   *
   * So the following column definitions: - group 1 - column 1 - column 2 - group 2 - column 3 -
   * column 4 - group 3 - column 5
   *
   * Will be flattened to: [ [ group 1, group 2, group 3 ], [ column 1, column 2, column 3, column
   * 4, column 5 ] ]
   */
  #flattenColumnGroups(columns: Array<GridColumn<T>>): Array<Array<GridColumn<T>>> {
    const groups = columns.filter(
      (col): col is GridColumnGroup<T> => col instanceof GridColumnGroup
    );

    if (groups.length) {
      return [groups, groups.flatMap(group => this.#flattenColumnGroups(group.columns)).flat()];
    } else {
      return [columns];
    }
  }

  #setColumnAccessibility(
    columns: Array<GridColumn<T>>,
    startIndex = 1,
    parentGroup?: GridColumnGroup<T>
  ): number {
    let currentIndex = startIndex;

    columns.forEach(col => {
      // Hidden columns are still rendered, so they are counted like any other column
      const parentHeaderIds = parentGroup
        ? [...parentGroup.groupHeaderIds, parentGroup.headerCellId].filter(
            (value): value is string => !!value
          )
        : [];
      col.groupHeaderIds = parentHeaderIds;
      col.groupHeaderLabels = parentGroup
        ? [...parentGroup.groupHeaderLabels, parentGroup.headerLabelText].filter(Boolean)
        : [];
      col.columnIndex = currentIndex;

      if (col instanceof GridColumnGroup) {
        const childColumns = col.columns as Array<GridColumn<T>>;

        currentIndex = this.#setColumnAccessibility(childColumns, currentIndex, col);
        col.columnSpan = Math.max(currentIndex - col.columnIndex, 1);
      } else {
        col.columnSpan = 1;
        currentIndex += 1;
      }
    });

    return currentIndex;
  }

  #getGroupHeaderClasses(): string[] {
    const columns = this.#getStickyStartColumns();

    if (!columns.length) {
      return [];
    }

    return [
      `group-sticky-start-${columns.at(-1)?.stickyOrder ?? (columns.length > 1 ? 'last' : 'first')}`
    ];
  }

  #getGroupHeaderStyles(): string | undefined {
    const columns = this.#getStickyStartColumns();

    if (!columns.length) {
      return undefined;
    }

    const inlineSize = columns.reduce((acc, col) => acc + this.#getColumnWidth(col), 0);

    return `--sl-grid-group-header-sticky-inline-size: ${inlineSize}px;`;
  }

  /** Returns the left offset, taking any sticky columns into account. */
  #getStickyColumnOffset(index: number): number {
    let columns: Array<GridColumn<T>>;

    if (this.#columnDefinitions[index].stickyPosition === 'end') {
      columns = this.#columnDefinitions.slice(index, this.#columnDefinitions.length - 1).reverse();
    } else {
      columns = this.#columnDefinitions.slice(0, index);
    }

    return columns
      .filter(col => !col.hidden)
      .reduce((acc, col) => acc + this.#getColumnWidth(col), 0);
  }

  #countHeaderRows(rows: Array<Array<GridColumn<T>>>): number {
    return rows.reduce(
      (total, columns) =>
        total + columns.reduce((count, column) => Math.max(count, column.headerRowCount), 0),
      0
    );
  }

  get #headerRowCount(): number {
    return this.#countHeaderRows(this.#headerRows);
  }

  get #bodyRowCount(): number {
    return this.#headerRows.length ? (this.dataSource?.items.length ?? 0) : 0;
  }

  get #bodyRowOffset(): number {
    return (
      this.#headerRowCount + Number(this.grandTotalsPosition === 'top' && this.#hasGrandTotals)
    );
  }

  /** Whether at least one column has grand totals configured. */
  get #hasGrandTotals(): boolean {
    return !!this.#headerRows.at(-1)?.some(col => col.grandTotalsType || col.grandTotals);
  }

  /** Whether the grand totals row is rendered in the footer. */
  get #hasBottomGrandTotals(): boolean {
    return this.grandTotalsPosition !== 'top' && this.#hasGrandTotals;
  }

  /**
   * Calculates the totals for the grand totals row. The totals are calculated over all rows
   * matching the active filters (not only the current page, unless `grandTotalsScope` is `page`)
   * and never over group rows. Data sources that don't have all the rows available (such as the
   * `FetchListDataSource`) provide the raw totals themselves.
   *
   * The totals are calculated on every render, so they always reflect in-place edits of the rows
   * (followed by `requestUpdate()`), without having to invalidate a cache. That costs time
   * proportional to the number of rows and totals columns. For very large datasets, use a
   * `FetchListDataSource` that returns the raw totals from the server instead.
   */
  #calculateGrandTotals(columns: Array<GridColumn<T>>): Map<GridColumn<T>, GridGrandTotals> {
    const dataSource = this.dataSource,
      totals = new Map<GridColumn<T>, GridGrandTotals>(),
      pageItems =
        this.grandTotalsScope === 'page' && dataSource?.pagination ? dataSource.items : undefined,
      pageHasPlaceholders =
        pageItems?.some(
          item =>
            isListDataSourceDataItem(item) && (item.data as unknown) === ListDataSourcePlaceholder
        ) ?? false,
      // Only read `items` when paginated: without pagination the items of a remote data source
      // span the whole dataset, and reading them would fetch every unloaded page
      rows = (pageItems ?? dataSource?.filteredItems)
        ?.filter((item): item is ListDataSourceDataItem<T> => isListDataSourceDataItem(item))
        .filter(item => (item.data as unknown) !== ListDataSourcePlaceholder)
        .map(item => item.data);

    for (const col of columns) {
      if (!col.grandTotalsType || !col.path) {
        continue;
      }

      const path = col.path as string,
        result = pageHasPlaceholders
          ? undefined
          : rows
            ? calculateGrandTotals(rows.map(row => getValueByPath(row, col.path!)))
            : (dataSource?.grandTotals?.[path] as GridGrandTotals | undefined);

      if (result) {
        totals.set(col, result);
      }
    }

    return totals;
  }

  #getStickyStartColumns(): Array<GridColumn<T>> {
    return this.#columnDefinitions.filter(
      col => !col.hidden && col.sticky && col.stickyPosition === 'start'
    );
  }

  #getColumnWidth(col: GridColumn<T>): number {
    return col.width || 100;
  }

  /** Applies new column definitions and cleans up the sort/filter state of removed columns. */
  #updateColumns(columns: Array<GridColumn<T>>): void {
    const previous = this.#headerRows.at(-1) ?? [];

    this.#columnDefinitions = columns;
    this.#headerRows = this.#flattenColumnGroups(columns);
    this.#setColumnAccessibility(columns);

    const current = this.#headerRows.at(-1) ?? [],
      removed = previous.filter(col => !current.includes(col));

    if (removed.length) {
      removed.forEach(col => this.#removeColumn(col));
      this.dataSource?.update();
      this.stateChangeEvent.emit({ grid: this });
    }
  }

  #removeColumn(col: GridColumn): void {
    if (col instanceof GridSortColumn) {
      if (col.direction) {
        // If the grid was sorted on this column, remove the sort
        this.dataSource?.removeSort();
      }

      this.#sorters = this.#sorters.filter(s => s !== col.sorterElement);
    }

    if (col instanceof GridFilterColumn) {
      this.#filters = this.#filters.filter(f => f !== col.filterElement);

      // Otherwise an active filter keeps hiding rows after its control is gone
      this.dataSource?.removeFilter(col.id);
    }
  }

  #updateDataSource(): void {
    this.#applyFilters();
    this.#applySorters();

    // Debounce updating the data source to avoid unnecessary re-renders
    if (this.#dataSourceUpdateTimer) {
      clearTimeout(this.#dataSourceUpdateTimer);
    }

    this.#dataSourceUpdateTimer = setTimeout(() => this.dataSource?.update(), 10);

    this.stateChangeEvent.emit({ grid: this });
  }
}
