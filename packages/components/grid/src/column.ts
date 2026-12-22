import { msg, str } from '@lit/localize';
import {
  type ListDataSourceDataItem,
  ListDataSourcePlaceholder
} from '@sl-design-system/data-source';
import { type MenuButton } from '@sl-design-system/menu';
import {
  type EventEmitter,
  type PathKeys,
  dasherize,
  event,
  getNameByPath,
  getValueByPath
} from '@sl-design-system/shared';
import { parseISODate } from '@sl-design-system/shared/date.js';
import { LocaleMixin } from '@sl-design-system/shared/mixins/locale.js';
import {
  type CSSResult,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html,
  nothing
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { ref } from 'lit/directives/ref.js';
import {
  type GridGrandTotals,
  type GridGrandTotalsFormat,
  type GridGrandTotalsType,
  formatGrandTotals,
  getGrandTotalsFormats,
  resolveGrandTotalsFormat
} from './grand-totals.js';
import { type Grid } from './grid.js';

declare global {
  interface GlobalEventHandlersEventMap {
    'sl-column-update': SlColumnUpdateEvent;
  }

  interface HTMLElementTagNameMap {
    'sl-grid-column': GridColumn;
  }
}

/** Custom for aligning the content in the cells. */
export type GridColumnAlignment = 'start' | 'center' | 'end';

/**
 * The type of the values in a column. The type determines the default alignment and how values are
 * formatted. Values in a `string` column, or a column without a type, are rendered as is and
 * aligned to the start of the cell. Values in a `number` column are formatted using
 * `Intl.NumberFormat` and aligned to the end of the cell. Values in a `date` column are formatted
 * using `Intl.DateTimeFormat` and aligned to the start of the cell. Both `number` and `date`
 * columns use tabular numbers so the digits line up.
 */
export type GridColumnType = 'string' | 'number' | 'date';

/** Options for formatting the values in a column; which ones apply depends on the column type. */
export type GridColumnFormatOptions = Intl.NumberFormatOptions | Intl.DateTimeFormatOptions;

/** Custom renderer type for column headers. */
// oxlint-disable-next-line typescript/no-explicit-any
export type GridColumnHeaderRenderer<T = any> = (
  column: GridColumn<T>
) => string | undefined | TemplateResult;

/** Custom renderer type for column cells. */
// oxlint-disable-next-line typescript/no-explicit-any
export type GridColumnDataRenderer<T = any> = (model: T) => string | undefined | TemplateResult;

/** Custom renderer type for the cells in the grand totals row. */
// oxlint-disable-next-line typescript/no-explicit-any
export type GridColumnGrandTotalsRenderer<T = any> = (
  totals: GridGrandTotals | undefined,
  column: GridColumn<T>
) => string | undefined | TemplateResult;

/** Custom type for providing parts to a cell. */
// oxlint-disable-next-line typescript/no-explicit-any
export type GridColumnParts<T = any> = (model: T) => string | undefined;

/**
 * Callback that returns additional row context appended to the column label for form controls
 * inside a cell. Return only the row context (e.g. "John Doe"), not the full label.
 */
// oxlint-disable-next-line typescript/no-explicit-any
export type GridColumnFormControlLabel<T = any> = (model: T) => string | undefined;

// oxlint-disable-next-line typescript/no-explicit-any
export type SlColumnUpdateEvent<T = any> = CustomEvent<{ grid: Grid; column: GridColumn<T> }>;

let nextHeaderCellId = 0;

/**
 * Converts a `Date`, timestamp or date string to a valid `Date`, or returns `undefined`. ISO 8601
 * date-only strings are parsed as local dates, so their calendar day is preserved.
 */
const toDate = (value: unknown): Date | undefined => {
  let date: Date | undefined;

  if (value instanceof Date) {
    date = value;
  } else if (typeof value === 'number') {
    date = new Date(value);
  } else if (typeof value === 'string' && value.trim()) {
    date = parseISODate(value) ?? new Date(value);
  }

  return date && !Number.isNaN(date.getTime()) ? date : undefined;
};

/**
 * The base column component for the grid. It defines how the header, data and grand totals cells of
 * a column are rendered. The cells are rendered by the parent grid, so the parts below are exposed
 * on the grid.
 *
 * @csspart header - The header cell (`<th>`) of the column
 * @csspart data - A data cell (`<td>`) of the column
 * @csspart grand-totals - The cell (`<td>`) of the column in the grand totals row
 * @csspart placeholder - A data cell of a row that is still loading; combined with `data`
 * @csspart <path> - The dasherized `path` of the column (dots replaced by dashes), set on every cell of the column
 * @csspart <custom> - Any custom parts set via the `parts` property
 */
// oxlint-disable-next-line typescript/no-explicit-any
export class GridColumn<T = any> extends LocaleMixin(LitElement) {
  #averageObserver?: ResizeObserver;

  /** Cached date formatter; reset when the locale or format options change. */
  #dateTimeFormat?: Intl.DateTimeFormat;

  /** The parent grid. */
  #grid?: Grid<T>;

  /** Stable id for the rendered header cell. */
  #headerCellId = `sl-grid-column-header-${nextHeaderCellId++}`;

  /** Cached number formatter; reset when the locale or format options change. */
  #numberFormat?: Intl.NumberFormat;

  #observeAverage = (element?: Element): void => {
    this.#averageObserver?.disconnect();

    const measurement = element?.querySelector('.grand-totals-average-measure');
    if (element && measurement) {
      this.#averageObserver ??= new ResizeObserver(entries => {
        const container = entries[0]?.target.closest('.grand-totals-average'),
          full = container?.querySelector('.grand-totals-average-measure');

        if (container && full) {
          container.toggleAttribute(
            'data-abbreviated',
            full.getBoundingClientRect().width > container.getBoundingClientRect().width
          );
        }
      });
      this.#averageObserver.observe(element);
      this.#averageObserver.observe(measurement);
    }
  };

  #observeSummary = (element?: Element): void => {
    if (!element) {
      queueMicrotask(() => {
        if (!this.#summaryElement?.isConnected) {
          this.#summaryObserver?.disconnect();
          this.#summaryMutationObserver?.disconnect();
          this.#summaryElement = undefined;
        }
      });
      return;
    }

    this.#summaryObserver?.disconnect();
    this.#summaryMutationObserver?.disconnect();
    this.#summaryElement = element;

    const update = (): void => {
      const label = element.querySelector<HTMLElement>('.grand-totals-summary-label'),
        value = element.querySelector<HTMLElement>('.grand-totals-summary-value'),
        scope = element.querySelector<HTMLElement>('.grand-totals-scope');

      if (label && value && scope) {
        const gap = parseFloat(getComputedStyle(element).columnGap) || 0,
          range = document.createRange();
        range.selectNodeContents(value);
        element.toggleAttribute(
          'data-scope-overflow',
          label.getBoundingClientRect().width +
            range.getBoundingClientRect().width +
            scope.getBoundingClientRect().width +
            2 * gap >
            element.getBoundingClientRect().width
        );
      }
    };
    this.#summaryObserver = new ResizeObserver(update);
    this.#summaryMutationObserver = new MutationObserver(update);
    this.#summaryMutationObserver.observe(element, {
      childList: true,
      characterData: true,
      subtree: true
    });
    this.#summaryObserver.observe(element);
    element
      .querySelectorAll(
        '.grand-totals-summary-label, .grand-totals-summary-value, .grand-totals-scope'
      )
      .forEach(child => this.#summaryObserver!.observe(child));
  };

  /** The state changed event callback. */
  #onStateChanged = () => this.stateChanged();

  /** The scoped elements set on this column. */
  #scopedElements: Record<string, typeof HTMLElement>;

  #summaryElement?: Element;
  #summaryMutationObserver?: MutationObserver;
  #summaryObserver?: ResizeObserver;

  /** Actual width of the column. */
  #width?: number;

  /**
   * The alignment of the content within the column. When not set, this defaults to `end` for
   * columns with `type="number"` and to `start` otherwise.
   */
  @property() align?: GridColumnAlignment;

  /** @internal The 1-based column index used for accessibility metadata. */
  columnIndex = 1;

  /** @internal The number of leaf columns represented by this column. */
  columnSpan = 1;

  /**
   * Automatically sets the width of the column based on the column contents when this is set to
   * `true`.
   *
   * The calculation considers the rows currently rendered in DOM (a bit more than what is currently
   * visible). As new rows are rendered, the column can grow to fit longer content, but does not
   * shrink while scrolling. If existing cell content changes, call `grid.recalculateColumnWidths()`
   * to update the widths.
   *
   * Hidden columns are ignored in the calculation and their widths are not automatically updated
   * when you show a column that was initially hidden.
   *
   * You can manually trigger the auto sizing behavior again by calling
   * `grid.recalculateColumnWidths()`.
   *
   * The column width may still grow larger when `grow` is not 0.
   */
  @property({ type: Boolean, attribute: 'auto-width' }) autoWidth?: boolean;

  /**
   * @internal The internal scoped elements for this column. This is defined separately so it doesn't
   * get overridden by the public `scopedElements` property.
   */
  get baseScopedElements(): Record<string, typeof HTMLElement> {
    return {};
  }

  /** @internal Emits when the column definition has changed. */
  @event({ name: 'sl-column-update' }) columnUpdateEvent!: EventEmitter<SlColumnUpdateEvent<T>>;

  /** This will ellipsize the text in the `<td>` elements when it overflows. */
  @property({ type: Boolean, attribute: 'ellipsize-text' })
  ellipsizeText?: boolean;

  /**
   * Options for formatting the values. For `number` columns these are passed to
   * `Intl.NumberFormat`, for currencies, percentages, units, fraction digits, etc. For `date`
   * columns these are passed to `Intl.DateTimeFormat`, for date and time styles, time zones, etc.
   * Options that do not apply to the formatter are ignored. Not used for `string` columns.
   *
   * @see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/NumberFormat/NumberFormat#options}
   * @see {@link https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl/DateTimeFormat/DateTimeFormat#options}
   */
  @property({ type: Object, attribute: 'format-options' }) formatOptions?: GridColumnFormatOptions;

  /** Optional column label for form controls rendered inside a cell. */
  @property({ attribute: 'form-control-column-label' })
  formControlColumnLabel?: string;

  /** Optional row context to add to form controls rendered inside a cell. */
  @property({ attribute: false })
  formControlLabel?: GridColumnFormControlLabel<T>;

  /** The parent grid instance. */
  @property({ attribute: false })
  set grid(value: Grid<T> | undefined) {
    this.#grid?.removeEventListener('sl-grid-state-change', this.#onStateChanged);
    this.#grid = value;
    this.#grid?.addEventListener('sl-grid-state-change', this.#onStateChanged);
  }

  get grid(): Grid<T> | undefined {
    return this.#grid;
  }

  /**
   * The ratio with which the column will grow relative to the other columns. A ratio of 0 means the
   * column width is fixed.
   *
   * @see {@link https://developer.mozilla.org/en-US/docs/Web/CSS/flex-grow}
   */
  @property({ type: Number }) grow = 1;

  /** The label for the column header. Can contain custom HTML. */
  @property() header?: string | GridColumnHeaderRenderer;

  /** Whether the column header text should be visually hidden. */
  @property({ type: Boolean, attribute: 'hide-header-text' })
  hideHeaderText?: boolean;

  /** The number of header rows for this column. */
  headerRowCount = 1;

  /** @internal IDs of ancestor group headers that apply to this column header. */
  groupHeaderIds: string[] = [];

  /** @internal Text labels of ancestor group headers; used to name form controls in cells. */
  groupHeaderLabels: string[] = [];

  /** The path to the value for this column. */
  @property() path?: PathKeys<T>;

  /** Custom parts to be set on the `<td>` so it can be styled externally. */
  @property() parts?: string | GridColumnParts<T>;

  /** Renderer function for the column value of each cell. */
  @property({ attribute: false }) renderer?: GridColumnDataRenderer<T>;

  get scopedElements(): Record<string, typeof HTMLElement> {
    return this.#scopedElements;
  }

  /**
   * The custom elements used for rendering this column. Since the rendering the column cells is
   * done in the parent grid component, the custom elements need to be registered in the parent
   * grid.
   */
  @property({ attribute: false })
  set scopedElements(value: Record<string, typeof HTMLElement> | undefined) {
    this.#scopedElements = { ...this.baseScopedElements, ...value };
  }

  /** Whether this column is sticky when the user scrolls horizontally. */
  @property({ type: Boolean }) sticky?: boolean;

  /**
   * Custom content for the cell of this column in the grand totals row. When set, this replaces the
   * content that is calculated from `grandTotalsType`.
   */
  @property({ attribute: false }) grandTotals?: string | GridColumnGrandTotalsRenderer<T>;

  /**
   * Maximum fraction digits for an average total, from 0 to 100. Defaults to 1. Set this to match
   * the precision used by the column's cell renderer.
   */
  @property({ type: Number, attribute: 'grand-totals-average-fraction-digits' })
  grandTotalsAverageFractionDigits?: number;

  /** The format of a number total. Boolean totals use the grid's `grandTotalsFormat` instead. */
  @property({ attribute: 'grand-totals-format' })
  grandTotalsFormat?: GridGrandTotalsFormat;

  /** A label that is displayed after the total, for example "students". */
  @property({ attribute: 'grand-totals-label' }) grandTotalsLabel?: string;

  /** Maximum fraction digits for a sum total, from 0 to 100. Defaults to 2. */
  @property({ type: Number, attribute: 'grand-totals-sum-fraction-digits' })
  grandTotalsSumFractionDigits?: number;

  /**
   * The kind of data in this column, which determines what the total shows and which formats are
   * available: `number` (sum or average), `text` (count of non-empty values) or `boolean` (count,
   * fraction or percentage). Columns without a type show a dash in the grand totals row.
   */
  @property({ attribute: 'grand-totals-type' })
  grandTotalsType?: GridGrandTotalsType;

  /** Whether this column is the first or last sticky column. */
  @state() stickyOrder?: 'first' | 'last';

  /** The position where the column should be sticky: at the start of the grid, or at the end. */
  @state() stickyPosition?: 'start' | 'end';

  /**
   * The type of the values in this column. This sets the default alignment and formatting of the
   * values. When not set, the column behaves as a `string` column. A custom `renderer` replaces the
   * formatting, but keeps the alignment and tabular numbers.
   *
   * This applies to columns that render the value, such as `sl-grid-column`, `sl-grid-sort-column`
   * and `sl-grid-filter-column`. It has no effect on columns that render their own content: the
   * text field, select, selection and drag handle columns, and column groups.
   */
  @property() type?: GridColumnType;

  set width(value: number | undefined) {
    this.#width = value;
  }

  /** Width of the cells for this column in pixels. */
  @property({ type: Number })
  get width(): number | undefined {
    return this.#width;
  }

  constructor() {
    super();

    this.#scopedElements = this.baseScopedElements;
  }

  override connectedCallback(): void {
    super.connectedCallback();

    // If width and autoWidth are not set, set autoWidth to true
    if (this.width === undefined && this.autoWidth === undefined) {
      this.autoWidth = true;
    }
  }

  override disconnectedCallback(): void {
    this.#averageObserver?.disconnect();
    this.#summaryMutationObserver?.disconnect();
    this.#summaryObserver?.disconnect();
    this.#grid?.removeEventListener('sl-grid-state-change', this.#onStateChanged);
    this.#grid = undefined;

    super.disconnectedCallback();
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (changes.has('formatOptions') || changes.has('locale')) {
      this.#dateTimeFormat = undefined;
      this.#numberFormat = undefined;
    }

    // The cells are rendered by the grid, so it needs to rerender when the formatting changes
    if (
      this.hasUpdated &&
      (changes.has('type') || changes.has('formatOptions') || changes.has('locale'))
    ) {
      this.grid?.requestUpdate();
    }
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    // The grid renders the grand totals cells, so it needs to render again when a property that
    // affects them changes after the initial render, for example when custom content arrives
    // asynchronously.
    if (
      changes.has('grandTotals') ||
      changes.has('grandTotalsAverageFractionDigits') ||
      changes.has('grandTotalsFormat') ||
      changes.has('grandTotalsLabel') ||
      changes.has('grandTotalsSumFractionDigits') ||
      changes.has('grandTotalsType')
    ) {
      this.#grid?.requestUpdate();
    }
  }

  /**
   * This method is called when the contents of the grid has changed. This happens when the items
   * property is directly set or when the data source has changed.
   */
  itemsChanged(): void {}

  /**
   * This method is called when the state of the grid has changed. This happens for examples when a
   * filter or sorting changes.
   */
  stateChanged(): void {}

  /** @internal The alignment used for rendering; falls back to the default for the column type. */
  get computedAlign(): GridColumnAlignment {
    return this.align ?? (this.computedType === 'number' ? 'end' : 'start');
  }

  /**
   * @internal The type used for rendering. Columns that render their own content instead of the
   * value, such as form controls or a checkbox, override this to return `undefined`, so `type` has
   * no effect on their alignment, formatting or font settings.
   */
  get computedType(): GridColumnType | undefined {
    return this.type;
  }

  /** @internal */
  get headerCellId(): string {
    return this.#headerCellId;
  }

  /**
   * @internal The `aria-labelledby` value for data and grand totals cells. Grouped leaf headers are
   * plain cells, so they can't be found as column headers. Name the cell by its group header(s) and
   * column header instead (e.g. "Name First name"); the rendered value is still read as the
   * content. This applies to every cell in a grouped column, including empty cells and cells with
   * custom templates.
   */
  get cellLabelledBy(): string | undefined {
    return this.groupHeaderIds.length > 0
      ? [...this.groupHeaderIds, this.headerCellId].join(' ')
      : undefined;
  }

  /** @internal */
  get headerIds(): string {
    return this.headerCellId;
  }

  /**
   * @internal The role for the header cell. Headers inside a column group are exposed as cells, so
   * VoiceOver reads them only once and doesn't pair them with the wrong group header.
   */
  get headerRole(): 'cell' | 'columnheader' | 'gridcell' {
    if (!this.groupHeaderIds.length) return 'columnheader';
    return this.grid?.arrowNavigation ? 'gridcell' : 'cell';
  }

  /** @internal The scope for the header cell; only column headers have a scope. */
  get headerScope(): 'col' | undefined {
    return this.headerRole === 'columnheader' ? 'col' : undefined;
  }

  /** @internal */
  get headerAriaLabel(): string | undefined {
    if (!this.hideHeaderText) {
      return undefined;
    }

    // Don't use `formControlColumnLabel` here: that only applies to controls inside the cells
    const headerLabel = typeof this.header === 'string' ? this.header.trim() : '';

    return headerLabel || (this.path ? getNameByPath(this.path) : undefined);
  }

  /** @internal Text label used for header announcements and form-control labels. */
  get headerLabelText(): string {
    const formControlColumnLabel = this.formControlColumnLabel?.trim(),
      headerLabel = typeof this.header === 'string' ? this.header.trim() : '';

    return formControlColumnLabel || headerLabel || (this.path ? getNameByPath(this.path) : '');
  }

  /**
   * This method renders the `<th>` element and all the related attributes, classes and content.
   * Override this method if you want to customize how a header is rendered. Do not override this if
   * you only want to change the classes, contents or parts of the header. See this specific methods
   * for that.
   */
  renderHeaderRow(index: number): TemplateResult | typeof nothing {
    if (index >= this.headerRowCount) {
      return nothing;
    }

    const classes = this.getClasses(),
      parts = ['header', ...this.getParts()];

    return html`
      <th
        aria-colindex=${String(this.columnIndex)}
        aria-label=${ifDefined(this.headerAriaLabel)}
        class=${ifDefined(classes.join(' ') || undefined)}
        id=${this.headerCellId}
        part=${parts.join(' ')}
        role=${this.headerRole}
        scope=${ifDefined(this.headerScope)}>
        ${this.renderHeaderLabel()}
      </th>
    `;
  }

  /**
   * This method renders the label for the header. This is used to render the content of the `<th>`
   * element. Override this method if you want to customize how a header label is rendered. Do not
   * override this if you only want to change the classes, contents or parts of the header.
   */
  renderHeaderLabel(): string | undefined | TemplateResult {
    if (this.header) {
      if (typeof this.header === 'string') {
        return this.hideHeaderText ? undefined : this.header;
      }

      return this.header(this);
    } else if (this.path) {
      return this.hideHeaderText ? undefined : getNameByPath(this.path);
    }

    return undefined;
  }

  /**
   * This method renders the `<td>` element and all the related attributes, classes and content.
   * Override this method if you want to customize how a cell is rendered. Do not override this if
   * you only want to change the classes, contents or parts of the cell. See this specific methods
   * for that.
   */
  renderData(item: ListDataSourceDataItem<T>): TemplateResult {
    const classes = this.getClasses(item.data),
      data = this.getDisplayValue(item.data),
      parts = ['data', ...this.getParts(item.data)],
      labelledBy = this.cellLabelledBy;

    if (this.ellipsizeText && typeof data === 'string') {
      return html`
        <td
          data-grid-column=${this.headerCellId}
          aria-labelledby=${ifDefined(labelledBy)}
          aria-colindex=${String(this.columnIndex)}
          class=${ifDefined(classes.join(' ') || undefined)}
          headers=${this.headerIds}
          part=${parts.join(' ')}
          role=${this.grid?.arrowNavigation ? 'gridcell' : 'cell'}>
          <sl-ellipsize-text>${data}</sl-ellipsize-text>
        </td>
      `;
    } else {
      return html`
        <td
          data-grid-column=${this.headerCellId}
          aria-labelledby=${ifDefined(labelledBy)}
          aria-colindex=${String(this.columnIndex)}
          class=${ifDefined(classes.join(' ') || undefined)}
          headers=${this.headerIds}
          part=${parts.join(' ')}
          role=${this.grid?.arrowNavigation ? 'gridcell' : 'cell'}>
          ${data}
        </td>
      `;
    }
  }

  /**
   * This method renders the `<td>` element for the grand totals row. Override this method if you
   * want to customize how the grand totals cell is rendered. Do not override this if you only want
   * to change the content; use the `grandTotals`, `grandTotalsType` and `grandTotalsFormat`
   * properties for that.
   */
  renderGrandTotals(
    totals?: GridGrandTotals,
    options?: {
      formatColumns?: Array<GridColumn<T>>;
      highlighted?: boolean;
      menu?: boolean;
      summary?: boolean;
    }
  ): TemplateResult {
    const classes = this.getClasses(),
      parts = ['grand-totals', ...this.getParts()],
      content = this.renderGrandTotalsContent(totals),
      average = msg('average', { id: 'sl.grid.grandTotals.averageFull' }),
      // Truncate long text, like in the data cells, and show the full text in a tooltip
      display =
        this.grandTotals === undefined &&
        this.grandTotalsType === 'number' &&
        this.getGrandTotalsFormat() === 'average' &&
        typeof content === 'string' &&
        content.startsWith(`${average} `)
          ? this.#renderAdaptiveAverage(content, average)
          : this.ellipsizeText && typeof content === 'string'
            ? html`<sl-ellipsize-text>${content}</sl-ellipsize-text>`
            : content;

    return html`
      <td
        aria-labelledby=${ifDefined(this.cellLabelledBy)}
        aria-colindex=${String(this.columnIndex)}
        class=${ifDefined(classes.join(' ') || undefined)}
        headers=${this.headerIds}
        part=${parts.join(' ')}
        ?data-grand-totals-highlighted=${options?.highlighted}
        role=${this.grid?.arrowNavigation ? 'gridcell' : 'cell'}>
        ${
          options?.summary
            ? html`
                <span class="grand-totals-with-menu">
                  <span ${ref(this.#observeSummary)} class="grand-totals-summary">
                    <strong class="grand-totals-summary-label"
                      >${msg('Summary:', { id: 'sl.grid.grandTotals.summary' })}</strong
                    >
                    <span class="grand-totals-summary-content">
                      <span class="grand-totals-summary-value"
                        >${this.grandTotalsType || this.grandTotals !== undefined ? display : nothing}</span
                      >
                      ${this.#renderGrandTotalsScope()}
                    </span>
                  </span>
                  ${options.menu ? this.renderGrandTotalsMenu(options.formatColumns ?? []) : nothing}
                </span>
              `
            : display
        }
      </td>
    `;
  }

  /** Renders the content of the grand totals cell; the calculated total or the custom content. */
  renderGrandTotalsContent(totals?: GridGrandTotals): string | undefined | TemplateResult {
    if (typeof this.grandTotals === 'function') {
      return this.grandTotals(totals, this);
    } else if (typeof this.grandTotals === 'string') {
      return this.grandTotals;
    } else if (!this.grandTotalsType) {
      return this.#renderUnavailableGrandTotals();
    }

    const format = this.getGrandTotalsFormat(),
      digits =
        format === 'sum'
          ? this.grandTotalsSumFractionDigits
          : format === 'average'
            ? this.grandTotalsAverageFractionDigits
            : undefined,
      value = formatGrandTotals(totals, this.grandTotalsType, format, this.grid?.locale, digits);

    if (value === '-') {
      return this.#renderUnavailableGrandTotals();
    }

    const prefix =
        format === 'average' ? `${msg('average', { id: 'sl.grid.grandTotals.averageFull' })} ` : '',
      suffix = this.grandTotalsLabel ? ` ${this.grandTotalsLabel}` : '';

    return `${prefix}${value}${suffix}`;
  }

  /** Renders the menu for changing the format of the totals. */
  renderGrandTotalsMenu(columns: Array<GridColumn<T>>): TemplateResult {
    const format = resolveGrandTotalsFormat('boolean', this.grid?.grandTotalsFormat),
      count = columns.length,
      title =
        count === 1
          ? msg('Change format of 1 column', { id: 'sl.grid.grandTotals.changeFormatOne' })
          : msg(str`Change format of ${count} columns`, {
              id: 'sl.grid.grandTotals.changeFormat'
            }),
      columnNames = columns
        .map(column => column.headerLabelText)
        .filter(Boolean)
        .join(', '),
      labels: Record<string, string> = {
        count: msg('Count', { id: 'sl.grid.grandTotals.format.count' }),
        fraction: msg('Fractions', {
          id: 'sl.grid.grandTotals.format.fraction'
        }),
        percentage: msg('Percentage', {
          id: 'sl.grid.grandTotals.format.percentage'
        })
      };

    return html`
      <sl-menu-button
        @sl-toggle=${(event: CustomEvent<boolean>) => {
          if (this.grid) this.grid.grandTotalsMenuOpen = event.detail;
        }}
        aria-label=${msg('Totals format', {
          id: 'sl.grid.grandTotals.formatMenu'
        })}
        fill="ghost"
        size="sm"
        variant="secondary">
        <sl-icon name="ellipsis-vertical" slot="button"></sl-icon>
        <sl-menu-item-group selects="single">
          <span slot="header">${title}<span class="visually-hidden">: ${columnNames}</span></span>
          ${getGrandTotalsFormats('boolean').map(
            option => html`
              <sl-menu-item
                @sl-select=${(event: Event) => this.#onGrandTotalsFormatSelect(event, option)}
                ?selected=${option === format}
                selectable>
                ${labels[option]}
              </sl-menu-item>
            `
          )}
        </sl-menu-item-group>
      </sl-menu-button>
    `;
  }

  /** Returns the format that applies to this column's total. */
  getGrandTotalsFormat(): GridGrandTotalsFormat | undefined {
    if (!this.grandTotalsType) {
      return undefined;
    }

    return resolveGrandTotalsFormat(
      this.grandTotalsType,
      this.grandTotalsType === 'boolean' ? this.grid?.grandTotalsFormat : this.grandTotalsFormat
    );
  }

  /** Override this method to provide internal styling for a cell. */
  renderStyles(): CSSResult | void {}

  /**
   * Returns an array of strings that are set as class attribute on the `<td>` element. This is used
   * for styling the cells internally. Override this method if you want to add custom classes to the
   * cells.
   */
  getClasses(_item?: T): string[] {
    const classes: string[] = [];

    if (this.sticky && this.stickyOrder && this.stickyPosition) {
      classes.push(`sticky-${this.stickyPosition}-${this.stickyOrder}`);
    } else if (this.sticky && this.stickyPosition) {
      classes.push(`sticky-${this.stickyPosition}`);
    }

    return classes;
  }

  /**
   * Returns the display value for the given item. This is used to render the cell content. The
   * logic here is as follows: 1. If a renderer is set, it will be used to render the cell content.
   * 2. If the item is a placeholder, a skeleton will be returned. 3. If a path is set, the value
   * will be retrieved from the item using the path. 4. If no path is set, the value 'No path set'
   * will be returned.
   *
   * Override this method if you want to change the way the cell content is rendered.
   */
  getDisplayValue(item: T): unknown {
    if (this.renderer) {
      return this.renderer(item);
    } else if (item === ListDataSourcePlaceholder) {
      return html`
        <sl-skeleton style="inline-size: ${Math.max(Math.random() * 100, 30)}%"></sl-skeleton>
      `;
    } else if (this.path) {
      return this.formatValue(getValueByPath(item, this.path));
    } else {
      return 'No path set';
    }
  }

  /**
   * Formats a value based on the `type` of the column. A `date` column accepts `Date` objects,
   * timestamps and date strings. Values that cannot be formatted for the type, such as `null`, a
   * string in a number column or an invalid date, are returned as is.
   */
  formatValue(value: unknown): unknown {
    if (this.computedType === 'number' && typeof value === 'number' && !Number.isNaN(value)) {
      this.#numberFormat ??= new Intl.NumberFormat(this.locale, this.formatOptions);

      return this.#numberFormat.format(value);
    } else if (this.computedType === 'date') {
      const date = toDate(value);

      if (date) {
        this.#dateTimeFormat ??= new Intl.DateTimeFormat(this.locale, this.formatOptions);

        return this.#dateTimeFormat.format(date);
      }
    }

    return value;
  }

  /** Returns a label for form controls rendered inside this column. */
  getFormControlLabel(item: T): string {
    const columnLabel = this.headerLabelText,
      // Loading rows contain a placeholder instead of data, which the callback cannot handle
      rowLabel =
        item === ListDataSourcePlaceholder ? undefined : this.formControlLabel?.(item)?.trim();

    return [...this.groupHeaderLabels, columnLabel, rowLabel].filter(Boolean).join(' ');
  }

  /**
   * Returns an array of strings that are set as part attributes on the `<td>` element. This is used
   * for styling the cells externally. Override this method if you want to add custom parts to the
   * cells.
   */
  getParts(item?: T): string[] {
    let parts: string[] = [];

    if (typeof this.parts === 'string') {
      parts = this.parts.split(' ');
    } else if (typeof this.parts === 'function' && item) {
      parts = this.parts(item)?.split(' ') ?? [];
    }

    if (item === ListDataSourcePlaceholder) {
      parts.push('placeholder');
    }

    if (this.path) {
      parts.push(dasherize(this.path.replaceAll('.', '-')));
    }

    return parts;
  }

  /** Clarifies which rows the totals cover when the data is paginated. */
  #renderGrandTotalsScope(): TemplateResult | typeof nothing {
    if (!this.grid?.dataSource?.pagination) {
      return nothing;
    }

    const page = this.grid.grandTotalsScope === 'page',
      label = page
        ? msg('This page', { id: 'sl.grid.grandTotals.thisPage' })
        : msg('All pages', { id: 'sl.grid.grandTotals.allPages' }),
      description = page
        ? msg('Summary of this page', { id: 'sl.grid.grandTotals.summaryThisPage' })
        : msg('Summary over all pages', { id: 'sl.grid.grandTotals.summaryAllPages' });

    return html`
      <span class="grand-totals-scope">(${label})</span>
      <sl-infotip class="grand-totals-scope-info" size="sm" describes=${label}
        >${description}</sl-infotip
      >
    `;
  }

  #onGrandTotalsFormatSelect(event: Event, format: GridGrandTotalsFormat): void {
    if (this.grid) {
      this.grid.grandTotalsFormat = format;
    }

    // The menu item group stops the `sl-select` event, so the menu button never gets a chance
    // to close the menu. Close it here, once the selection has been made.
    const menuButton = (event.target as HTMLElement).closest<MenuButton>('sl-menu-button');

    if (menuButton?.menu) {
      const restoreFocus = menuButton.menu.matches(':focus-within');

      menuButton.menu.hidePopover();
      if (restoreFocus) {
        menuButton.button.focus();
      }
    }
  }

  #renderAdaptiveAverage(content: string, average: string): TemplateResult {
    const abbreviated = `${msg('avg.', { id: 'sl.grid.grandTotals.average' })}${content.slice(average.length)}`,
      display = (text: string) =>
        this.ellipsizeText ? html`<sl-ellipsize-text>${text}</sl-ellipsize-text>` : text;

    return html`
      <span
        ${ref(this.#observeAverage)}
        class="grand-totals-average"
        style="text-align: ${this.align ?? 'start'}">
        <span class="visually-hidden">${content}</span>
        <span aria-hidden="true" class="grand-totals-average-full">${display(content)}</span>
        <span aria-hidden="true" class="grand-totals-average-short">${display(abbreviated)}</span>
        <span aria-hidden="true" class="grand-totals-average-measure">${content}</span>
      </span>
    `;
  }

  #renderUnavailableGrandTotals(): TemplateResult {
    return html`
      <span aria-hidden="true">-</span>
      <span class="visually-hidden"
        >${msg('Not applicable', { id: 'sl.grid.grandTotals.notApplicable' })}</span
      >
    `;
  }
}
