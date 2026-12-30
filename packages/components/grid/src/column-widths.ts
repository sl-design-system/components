import { type VirtualizerHostElement, virtualizerRef } from '@lit-labs/virtualizer/virtualize.js';
import { LitElement, type ReactiveController } from 'lit';
import { type GridColumn } from './column.js';
import { type GridColumns } from './columns.js';
import { type Grid } from './grid.js';
import { type GridScrollSync } from './scroll-sync.js';

const nextFrame = (): Promise<void> =>
    new Promise(resolve => requestAnimationFrame(() => resolve())),
  sumWidths = (columns: GridColumn[]): number =>
    columns.reduce((total, { width }) => total + Number(width ?? 0), 0);

/**
 * Sizes the columns that have `autoWidth` set to their contents, and updates the CSS custom
 * properties that depend on the width of the columns.
 */
// oxlint-disable-next-line typescript/no-explicit-any
export class GridColumnWidths<T = any> implements ReactiveController {
  /** The active sizing task, shared by automatic and manual requests. */
  #calculation?: Promise<void>;

  #columns: GridColumns<T>;

  /** Invalidates pending initialization when the grid is disconnected. */
  #generation = 0;

  #grid: Grid<T>;

  /** Pending sizing mode; a manual request also allows columns to shrink. */
  #pendingGrowOnly?: boolean;

  /** Whether the columns have been sized to the initial virtualized range. */
  #ready = false;

  #scrollSync: GridScrollSync;

  #virtualizer?: VirtualizerHostElement[typeof virtualizerRef];

  /** Whether there are columns that still have to be sized; hide the table until then. */
  get pending(): boolean {
    return (
      !this.#ready &&
      this.#columns.headerRows.some(row => row.some(col => !col.hidden && col.autoWidth))
    );
  }

  /** The virtualizer of the grid, once it has been initialized. */
  get virtualizer(): VirtualizerHostElement[typeof virtualizerRef] {
    return this.#virtualizer;
  }

  constructor(grid: Grid<T>, columns: GridColumns<T>, scrollSync: GridScrollSync) {
    this.#grid = grid;
    this.#columns = columns;
    this.#scrollSync = scrollSync;
    this.#grid.addController(this);
  }

  hostConnected(): void {
    if (this.#grid.hasUpdated && !this.#ready) {
      void this.#initialize();
    }
  }

  hostDisconnected(): void {
    this.#generation++;
  }

  hostUpdated(): void {
    if (!this.#grid.hasUpdated) {
      void this.#initialize();
    }
  }

  /**
   * Sizes the columns to the rows that are currently rendered. Requests are combined, so the
   * columns are measured at most once per frame.
   *
   * @param growOnly Whether the columns keep their current width if their contents are narrower.
   */
  recalculate(growOnly: boolean): Promise<void> {
    if (!this.#grid.isConnected) {
      return Promise.resolve();
    }

    // A manual recalculation takes precedence over automatic grow-only requests.
    this.#pendingGrowOnly = (this.#pendingGrowOnly ?? true) && growOnly;
    return (this.#calculation ??= this.#flush());
  }

  async #flush(): Promise<void> {
    try {
      while (this.#grid.isConnected && this.#pendingGrowOnly !== undefined) {
        // Combine range changes arriving within a frame into a single measurement.
        await nextFrame();
        const growOnly = this.#pendingGrowOnly;
        this.#pendingGrowOnly = undefined;
        await this.#resize(growOnly);
        // Requests arriving while cells or fonts update are measured in the next pass.
      }
    } finally {
      this.#calculation = undefined;
      this.#pendingGrowOnly = undefined;
    }
  }

  async #initialize(): Promise<void> {
    const generation = this.#generation,
      isCurrent = () => this.#grid.isConnected && generation === this.#generation;

    // Workaround for https://github.com/lit/lit/issues/4232
    await nextFrame();
    if (!isCurrent()) return;

    this.#virtualizer = (this.#grid.tbody as VirtualizerHostElement)[virtualizerRef];
    this.#virtualizer?.disconnected();
    this.#virtualizer?.connected();

    try {
      if (this.#grid.dataSource?.items.length) {
        await this.#virtualizer?.layoutComplete;
      }
      if (!isCurrent()) return;
      await this.#grid.recalculateColumnWidths();
      if (isCurrent()) {
        this.#ready = true;
        this.#grid.requestUpdate();
      }
    } catch (error) {
      // Disconnecting the virtualizer rejects its pending layout promise.
      if (isCurrent()) throw error;
    }
  }

  /** Sets the width of the columns to the width of their widest cell. */
  #measure(columns: Array<GridColumn<T>>, growOnly: boolean): void {
    const measurements = columns.map(col => {
        const index = this.#columns.leaves.indexOf(col),
          cells = Array.from(
            this.#grid.renderRoot.querySelectorAll<HTMLElement>(
              `:where(tbody tr:not([part~='group']) td, th):nth-child(${index + 1})`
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

    measurements.forEach(({ col, width }) => (col.width = width));
  }

  async #resize(growOnly: boolean): Promise<void> {
    const autoWidthColumns = () => this.#columns.leaves.filter(col => !col.hidden && col.autoWidth);

    // The virtualizer renders the new range asynchronously. Custom cell renderers
    // must also finish rendering before their intrinsic sizes can be measured.
    await this.#grid.updateComplete;
    if (!this.#grid.isConnected || !this.#columns.headerRows.length) {
      return;
    }

    if (autoWidthColumns().length) {
      await Promise.all(
        Array.from(this.#grid.tbody.querySelectorAll('*'))
          .filter((element): element is LitElement => element instanceof LitElement)
          .map(element => element.updateComplete)
      );
      await document.fonts.ready;
    }

    // Column definitions may have changed while custom content or fonts were loading.
    if (!this.#grid.isConnected || !this.#columns.headerRows.length) {
      return;
    }

    this.#measure(autoWidthColumns(), growOnly);
    this.#updateStyles();

    // Manually trigger the scrollbar to update its thumb size since the scrollbar
    // is monitoring the `<tbody>` element and the width of that may not have changed,
    // only the contents of the element may have changed width.
    this.#grid.renderRoot.querySelector('sl-scrollbar')?.updateThumbSize();

    this.#scrollSync.update();
    this.#grid.requestUpdate();
  }

  #updateStyles(): void {
    const { style } = this.#grid,
      columns = this.#columns.visible,
      start = sumWidths(columns.filter(col => col.stickyPosition === 'start')),
      end = sumWidths(columns.filter(col => col.stickyPosition === 'end'));

    // Since we set an explicit width for the `<thead>` and `<tbody>`, we also need
    // to set an explicit width for all the `<tr>` elements. Otherwise, the sticky columns
    // will not be sticky when you scroll horizontally.
    style.setProperty('--sl-grid-row-width', `${sumWidths(columns)}px`);

    // The scrollbar only spans the columns that aren't sticky
    style.setProperty('--sl-grid-scrollbar-margin-inline', `${start}px ${end}px`);
    style.setProperty(
      '--sl-grid-scrollbar-inline-size',
      `calc(var(--sl-grid-width) - ${start + end}px)`
    );
  }
}
