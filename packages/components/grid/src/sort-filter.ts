import { type ReactiveController } from 'lit';
import { type GridColumn } from './column.js';
import { GridFilterColumn } from './filter-column.js';
import { type GridFilter, type SlFilterRegisterEvent } from './filter.js';
import { type Grid } from './grid.js';
import { GridSortColumn } from './sort-column.js';
import { type GridSorter, type SlSorterRegisterEvent } from './sorter.js';

/**
 * Applies the sorters and filters in the header of the grid to the data source. They register
 * themselves with an event when they are rendered.
 */
// oxlint-disable-next-line typescript/no-explicit-any
export class GridSortFilter<T = any> implements ReactiveController {
  /** Timer for debouncing the registration of filters. */
  #filterTimer?: ReturnType<typeof setTimeout>;

  /** The filters for this grid. */
  #filters: Array<GridFilter<T>> = [];

  #grid: Grid<T>;

  /** Timer for debouncing the registration of sorters. */
  #sorterTimer?: ReturnType<typeof setTimeout>;

  /** The sorters for this grid. */
  #sorters: Array<GridSorter<T>> = [];

  /** Timer for debouncing data source updates. */
  #updateTimer?: ReturnType<typeof setTimeout>;

  constructor(grid: Grid<T>) {
    this.#grid = grid;
    this.#grid.addController(this);
  }

  hostDisconnected(): void {
    clearTimeout(this.#filterTimer);
    clearTimeout(this.#sorterTimer);
  }

  /** Applies the current sorters and filters to a new data source. */
  applyToDataSource(): void {
    this.#applyFilters();
    this.#applySorters();
    this.#updateDataSource();

    this.#grid.stateChangeEvent.emit({ grid: this.#grid });
  }

  /** Removes the sorter and filter of a column that is no longer part of the grid. */
  removeColumn(column: GridColumn<T>): void {
    const { dataSource } = this.#grid;

    if (column instanceof GridSortColumn) {
      if (column.direction) {
        // If the grid was sorted on this column, remove the sort
        dataSource?.removeSort();
      }

      this.#sorters = this.#sorters.filter(sorter => sorter !== column.sorterElement);
    }

    if (column instanceof GridFilterColumn) {
      this.#filters = this.#filters.filter(filter => filter !== column.filterElement);

      // Otherwise an active filter keeps hiding rows after its control is gone
      dataSource?.removeFilter(column.id);
    }
  }

  /** Shows the value the data source already filters on in the column with that filter. */
  restoreFilter(column: GridColumn<T>): void {
    if (column instanceof GridFilterColumn) {
      const { value } = this.#grid.dataSource?.filters.get(column.id) || {};

      if (value) {
        // oxlint-disable-next-line typescript/no-base-to-string
        column.value = String(value);
      }
    }
  }

  onFilterChange = (): void => this.#applyFilters(true);

  onFilterRegister = ({ target }: SlFilterRegisterEvent & { target: GridFilter<T> }): void => {
    this.#filters = [...this.#filters, target];

    clearTimeout(this.#filterTimer);
    this.#filterTimer = setTimeout(() => this.#applyFilters(target.active));
  };

  onSorterChange = ({ target }: Event & { target: GridSorter<T> }): void => {
    if (!target.direction) {
      // Remove the sort if the direction is not set
      this.#grid.dataSource?.removeSort();
    }

    this.#sorters.filter(sorter => sorter !== target).forEach(sorter => sorter.reset());
    this.#applySorters(true);
  };

  onSorterRegister = ({ target }: SlSorterRegisterEvent & { target: GridSorter<T> }): void => {
    this.#sorters = [...this.#sorters, target];

    clearTimeout(this.#sorterTimer);
    this.#sorterTimer = setTimeout(() =>
      this.#applySorters(this.#sorters.some(sorter => sorter.direction))
    );
  };

  #applyFilters(update = false): void {
    const { dataSource } = this.#grid;

    this.#filters.forEach(({ column: { id }, filter, path, value }) => {
      const empty = (Array.isArray(value) && value.length === 0) || !value;

      if (!empty && (filter || path)) {
        dataSource?.addFilter(id, filter! || path!, value);
        return;
      }

      if (!empty) {
        console.warn(
          `The column ${id} is missing a filter or path. Either provide a path or a filter function, otherwise the filter cannot not work.`
        );
      }

      dataSource?.removeFilter(id);
    });

    if (update) {
      this.#updateDataSource();
    }

    // Let the filter columns know that the filter has changed
    this.#grid.stateChangeEvent.emit({ grid: this.#grid });
  }

  #applySorters(update = false): void {
    const active = this.#sorters.find(sorter => !!sorter.direction);

    if (active) {
      const { column, direction, path, sorter } = active;

      if (sorter || path) {
        this.#grid.dataSource?.setSort(sorter! || path!, direction!);
      } else {
        console.warn(
          `The column ${column.id} is missing a sorter or path. Either provide a path or a sorter function, otherwise the sorter cannot not work.`
        );
      }
    }

    if (update) {
      this.#updateDataSource();
    }

    // Let the sort columns know that the sort has changed
    this.#grid.stateChangeEvent.emit({ grid: this.#grid });
  }

  /** Debounce updating the data source to avoid unnecessary re-renders. */
  #updateDataSource(): void {
    clearTimeout(this.#updateTimer);
    this.#updateTimer = setTimeout(() => this.#grid.dataSource?.update(), 10);
  }
}
