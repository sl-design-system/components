import { msg, str } from '@lit/localize';
import { type ListDataSourceDataItem } from '@sl-design-system/data-source';
import { ariaNotify } from '@sl-design-system/shared/helpers/aria-notify.js';
import { type Grid } from './grid.js';

/** Activates or selects a row when the user clicks on it, and announces this to screen readers. */
// oxlint-disable-next-line typescript/no-explicit-any
export class GridRowAction<T = any> {
  #grid: Grid<T>;

  get #headerRowCount(): number {
    return this.#grid.thead?.querySelectorAll('tr').length ?? 0;
  }

  /** Whether to skip the next focus announcement, after a click that already announced the row. */
  #skipNextFocus = false;

  constructor(grid: Grid<T>) {
    this.#grid = grid;
  }

  /** Performs the row action for the given item; the index starts at 1. */
  onClick(item: ListDataSourceDataItem<T>, index: number): void {
    const { rowAction } = this.#grid;

    // Selection listeners may synchronously replace the data source, so don't keep a reference to it
    if (rowAction === 'activate') {
      this.#grid.dataSource?.deselectAll();
      this.#grid.dataSource?.update();

      // Deactivate the row if it is clicked again
      const active = this.#grid.activeRow !== item.data;

      this.#grid.activeRow = active ? item.data : undefined;
      this.#grid.activeRowChangeEvent.emit(this.#grid.activeRow);

      // Listeners may synchronously change `activeRow`; always announce the row that was clicked
      this.#announce(index, active);
    } else if (rowAction === 'select') {
      this.#grid.dataSource?.toggle(item);
      this.#grid.dataSource?.update();

      this.#announce(index, !!this.#grid.dataSource?.isSelected(item));
    } else {
      return;
    }

    this.#skipNextFocus = true;

    // Reset the flag soon so it only skips focus events from this click (e.g. focus moving to a button in the row)
    setTimeout(() => (this.#skipNextFocus = false));
  }

  onFocusIn = (event: FocusEvent): void => {
    if (this.#skipNextFocus) {
      this.#skipNextFocus = false;
      return;
    }

    const row = (event.target as HTMLElement)?.closest?.('tr');

    if (!row || this.#grid.rowAction !== 'activate' || !row.part.contains('active')) {
      return;
    }

    const index = Number(row.getAttribute('aria-rowindex'));

    if (index) {
      // With arrow navigation, the header rows are already part of the index
      const rowNumber = index + (this.#grid.arrowNavigation ? 0 : this.#headerRowCount);

      // Use 'high' priority so the user knows right away which row they are in
      ariaNotify(msg(str`In activated row ${rowNumber}`, { id: 'sl.grid.inActivatedRow' }), {
        priority: 'high'
      });
    }
  };

  #announce(index: number, active: boolean): void {
    const rowNumber = index + this.#headerRowCount;

    ariaNotify(
      active
        ? msg(str`Row ${rowNumber} activated`, { id: 'sl.grid.rowActivated' })
        : msg(str`Row ${rowNumber} deactivated`, { id: 'sl.grid.rowDeactivated' })
    );
  }
}
