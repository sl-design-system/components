import { type ReactiveController } from 'lit';
import { GridColumnGroup } from './column-group.js';
import { GridColumn } from './column.js';
import { type Grid } from './grid.js';
import { type GridSortFilter } from './sort-filter.js';

/** The width of a column which isn't sized yet. */
const DEFAULT_WIDTH = 100;

/** Reads the columns from the slot of the grid, and determines how they relate to each other. */
// oxlint-disable-next-line typescript/no-explicit-any
export class GridColumns<T = any> implements ReactiveController {
  /** The columns and column groups in the slot of the grid. */
  #definitions: Array<GridColumn<T>> = [];

  #grid: Grid<T>;

  /** The columns per row in the header; column groups have their own row. */
  #headerRows: Array<Array<GridColumn<T>>> = [];

  #sortFilter: GridSortFilter<T>;

  /** The number of `<tr>` elements in the header. */
  get headerRowCount(): number {
    return this.#headerRows.reduce(
      (count, columns) => count + Math.max(0, ...columns.map(column => column.headerRowCount)),
      0
    );
  }

  get headerRows(): Array<Array<GridColumn<T>>> {
    return this.#headerRows;
  }

  /** The columns that have cells in the body, so without the column groups. */
  get leaves(): Array<GridColumn<T>> {
    return this.#headerRows.at(-1) ?? [];
  }

  /** The columns and column groups in the slot of the grid that aren't hidden. */
  get visible(): Array<GridColumn<T>> {
    return this.#definitions.filter(col => !col.hidden);
  }

  constructor(grid: Grid<T>, sortFilter: GridSortFilter<T>) {
    this.#grid = grid;
    this.#sortFilter = sortFilter;
    this.#grid.addController(this);
  }

  hostUpdate(): void {
    // Group header texts can change after the first render; keep the copied labels up to date
    this.#setAccessibility(this.#definitions);
  }

  /** The cells are rendered by the grid, so it needs to know the custom elements inside them. */
  addScopedElements(scopedElements?: Record<string, typeof HTMLElement>): void {
    const { registry } = this.#grid;

    for (const [tagName, klass] of Object.entries(scopedElements ?? {})) {
      if (!registry?.get(tagName)) {
        registry?.define(tagName, klass);
      }
    }
  }

  /** Returns the combined width of the columns, for positioning sticky elements next to them. */
  getInlineSize(columns: Array<GridColumn<T>>): number {
    return columns.reduce((total, { width }) => total + (width || DEFAULT_WIDTH), 0);
  }

  /** Returns the inline offset of a sticky column, taking the other sticky columns into account. */
  getStickyOffset(index: number): number {
    const columns =
      this.#definitions[index].stickyPosition === 'end'
        ? this.#definitions.slice(index, -1)
        : this.#definitions.slice(0, index);

    return this.getInlineSize(columns.filter(col => !col.hidden));
  }

  onColumnUpdate = ({ target }: Event & { target: GridColumn<T> }): void => {
    this.addScopedElements(target.scopedElements);

    // When the contents of a column group change, the flattened header rows and the
    // accessibility metadata (group header ids, column indexes) need to be rebuilt.
    if (target instanceof GridColumnGroup && this.#definitions.length) {
      this.#update(this.#definitions);
      this.#grid.requestUpdate();

      // Refresh the row width, scrollbar measurements and auto-width columns for the new layout
      void this.#grid.recalculateColumnWidths();
    }
  };

  onSlotChange = async ({ target }: Event & { target: HTMLSlotElement }): Promise<void> => {
    const columns = target
      .assignedElements({ flatten: true })
      .filter((el): el is GridColumn<T> => el instanceof GridColumn);

    columns.forEach((col, index) => {
      this.addScopedElements(col.scopedElements);

      col.grid = this.#grid;

      if (this.#grid.dataSource) {
        col.itemsChanged();
      }

      if (this.#grid.ellipsizeText) {
        col.ellipsizeText = this.#grid.ellipsizeText;
      }

      if (col.sticky) {
        this.#setSticky(col, index, columns);
      }

      this.#sortFilter.restoreFilter(col);
    });

    // Wait for all the columns to update; the column group especially
    // needs time for the slotchange event to fire.
    await Promise.allSettled(columns.map(async col => await col.updateComplete));

    // Cleanup any columns that are no longer in the slot, and rebuild the header rows
    this.#update(columns);

    await this.#grid.recalculateColumnWidths();
  };

  /**
   * Flattens the column groups.
   *
   * So the following column definitions:
   *
   *     - group 1
   *       - column 1
   *       - column 2
   *     - group 2
   *       - column 3
   *
   * Will be flattened to: `[[group 1, group 2], [column 1, column 2, column 3]]`
   */
  #flatten(columns: Array<GridColumn<T>>): Array<Array<GridColumn<T>>> {
    const groups = columns.filter(
      (col): col is GridColumnGroup<T> => col instanceof GridColumnGroup
    );

    return groups.length
      ? [groups, groups.flatMap(group => this.#flatten(group.columns)).flat()]
      : [columns];
  }

  #setAccessibility(
    columns: Array<GridColumn<T>>,
    startIndex = 1,
    parentGroup?: GridColumnGroup<T>
  ): number {
    let currentIndex = startIndex;

    columns.forEach(col => {
      col.groupHeaderIds = parentGroup
        ? [...parentGroup.groupHeaderIds, parentGroup.headerCellId].filter(Boolean)
        : [];
      col.groupHeaderLabels = parentGroup
        ? [...parentGroup.groupHeaderLabels, parentGroup.headerLabelText].filter(Boolean)
        : [];
      // Hidden columns are still rendered, so they are counted like any other column
      col.columnIndex = currentIndex;

      if (col instanceof GridColumnGroup) {
        currentIndex = this.#setAccessibility(
          col.columns as Array<GridColumn<T>>,
          currentIndex,
          col
        );
        col.columnSpan = Math.max(currentIndex - col.columnIndex, 1);
      } else {
        col.columnSpan = 1;
        currentIndex += 1;
      }
    });

    return currentIndex;
  }

  #setSticky(col: GridColumn<T>, index: number, columns: Array<GridColumn<T>>): void {
    const previous = columns[index - 1];

    if (index === 0) {
      col.stickyOrder = 'first';
      col.stickyPosition = 'start';
    } else if (index === columns.length - 1) {
      col.stickyOrder = previous.sticky ? 'last' : 'first';
      col.stickyPosition = 'end';
    } else if (previous.sticky) {
      col.stickyPosition = previous.stickyPosition;

      if (!columns[index + 1].sticky) {
        col.stickyOrder = 'last';
      }
    } else {
      col.stickyOrder = 'first';
      col.stickyPosition = 'end';
    }
  }

  /** Applies new column definitions and cleans up the sort/filter state of removed columns. */
  #update(columns: Array<GridColumn<T>>): void {
    const previous = this.leaves;

    this.#definitions = columns;
    this.#headerRows = this.#flatten(columns);
    this.#setAccessibility(columns);

    const removed = previous.filter(col => !this.leaves.includes(col));

    if (removed.length) {
      removed.forEach(col => this.#sortFilter.removeColumn(col));
      this.#grid.dataSource?.update();
      this.#grid.stateChangeEvent.emit({ grid: this.#grid });
    }
  }
}
