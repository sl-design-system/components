import {
  type ListDataSourceDataItem,
  ListDataSourcePlaceholder
} from '@sl-design-system/data-source';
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
 * Defines which property of the data a column shows and how it is displayed.
 *
 * @omit-method itemsChanged - Not documented until custom columns are covered in the documentation.
 * @omit-method stateChanged - Not documented until custom columns are covered in the documentation.
 */
// oxlint-disable-next-line typescript/no-explicit-any
export class GridColumn<T = any> extends LocaleMixin(LitElement) {
  /** Cached date formatter; reset when the locale or format options change. */
  #dateTimeFormat?: Intl.DateTimeFormat;

  /** The parent grid. */
  #grid?: Grid<T>;

  /** Stable id for the rendered header cell. */
  #headerCellId = `sl-grid-column-header-${nextHeaderCellId++}`;

  /** Cached number formatter; reset when the locale or format options change. */
  #numberFormat?: Intl.NumberFormat;

  /** The state changed event callback. */
  #onStateChanged = () => this.stateChanged();

  /** The scoped elements set on this column. */
  #scopedElements: Record<string, typeof HTMLElement>;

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

  /**
   * @private Internal Communication between columns and the grid.
   * @internal Emits when the column definition has changed.
   */
  @event({ name: 'sl-column-update' }) columnUpdateEvent!: EventEmitter<SlColumnUpdateEvent<T>>;

  /** This will ellipsize the text in the `<td>` elements when it overflows. */
  @property({ type: Boolean, attribute: 'ellipsize-text' }) ellipsizeText?: boolean;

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
  @property({ attribute: 'form-control-column-label' }) formControlColumnLabel?: string;

  /** Optional row context to add to form controls rendered inside a cell. */
  @property({ attribute: false }) formControlLabel?: GridColumnFormControlLabel<T>;

  /**
   * The parent grid instance.
   *
   * @ignore
   */
  @property({ attribute: false })
  set grid(value: Grid<T> | undefined) {
    this.#grid?.removeEventListener('sl-grid-state-change', this.#onStateChanged);
    this.#grid = value;
    this.#grid?.addEventListener('sl-grid-state-change', this.#onStateChanged);
  }

  /** @ignore */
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
  @property({ type: Boolean, attribute: 'hide-header-text' }) hideHeaderText?: boolean;

  /**
   * The number of header rows for this column.
   *
   * @ignore
   */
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
   * Whether this column is the first or last sticky column.
   *
   * @ignore
   */
  @state() stickyOrder?: 'first' | 'last';

  /**
   * The position where the column should be sticky: at the start of the grid, or at the end.
   *
   * @ignore
   */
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

  override disconnectedCallback(): void {
    this.#grid?.removeEventListener('sl-grid-state-change', this.#onStateChanged);
    this.#grid = undefined;

    super.disconnectedCallback();
  }

  /**
   * This method is called when the contents of the grid has changed. This happens when the items
   * property is directly set or when the data source has changed.
   */
  itemsChanged(): void {}

  /**
   * This method is called when the state of the grid has changed. This happens for example when a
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
      // Grouped leaf headers are plain cells, so they can't be found as column headers. Name the
      // data cell by its group header(s) and column header instead (e.g. "Name First name"); the
      // rendered value is still read as the content. This applies to every cell in a grouped
      // column, including empty cells and cells with custom templates.
      labelledBy =
        this.groupHeaderIds.length > 0
          ? [...this.groupHeaderIds, this.headerCellId].join(' ')
          : undefined;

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
}
