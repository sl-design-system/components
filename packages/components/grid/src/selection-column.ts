import { msg } from '@lit/localize';
import { Checkbox } from '@sl-design-system/checkbox';
import {
  type ListDataSourceDataItem,
  type ListDataSourceItem,
  ListDataSourcePlaceholder,
  isListDataSourceDataItem
} from '@sl-design-system/data-source';
import { type SlChangeEvent } from '@sl-design-system/shared/events.js';
import { type PropertyValues, type TemplateResult, html, nothing } from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { GridColumn, type GridColumnType } from './column.js';

declare global {
  interface HTMLElementTagNameMap {
    'sl-grid-selection-column': GridSelectionColumn;
  }
}

/** A grid column that can be used to select items in the grid. */
// oxlint-disable-next-line typescript/no-explicit-any
export class GridSelectionColumn<T = any> extends GridColumn<T> {
  /** Counter used to generate unique ids for the hidden row labels. */
  #nextRowLabelId = 0;

  /** Ids of the hidden row labels; item ids are not guaranteed to be valid or unique strings. */
  #rowLabelIds = new WeakMap<ListDataSourceItem<T>, string>();

  /** @internal */
  override get baseScopedElements(): Record<string, typeof HTMLElement> {
    return { 'sl-checkbox': Checkbox };
  }

  /** @internal This column renders checkboxes, so `type` does not apply. */
  override get computedType(): GridColumnType | undefined {
    return undefined;
  }

  /** Set this property to true to select all rows in the grid. */
  @property({ type: Boolean, attribute: 'select-all' }) selectAll?: boolean;

  override connectedCallback(): void {
    super.connectedCallback();

    this.grow = 0;
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (changes.has('grid') && this.grid) {
      this.grid.selects = 'multiple';
    }

    if (changes.has('grid') && this.grid?.dataSource) {
      this.grid.dataSource.selects = 'multiple';
    }

    if (changes.has('grid') && this.selectAll) {
      this.grid?.dataSource?.selectAll();
    }
  }

  override renderHeaderRow(index: number): TemplateResult | typeof nothing {
    if (index === 0) {
      const dataSource = this.grid?.dataSource,
        items = dataSource?.filters.size
          ? dataSource.filteredItems?.filter(isListDataSourceDataItem<T>)
          : undefined,
        checked = items
          ? !!items.length && items.every(item => dataSource!.isSelected(item))
          : !!dataSource?.selected && dataSource.areAllSelected(),
        indeterminate = items
          ? !checked && items.some(item => dataSource!.isSelected(item))
          : dataSource?.areSomeSelected(),
        classes = this.getClasses();

      return html`
        <th
          aria-colindex=${String(this.columnIndex)}
          class=${ifDefined(classes.join(' ') || undefined)}
          id=${this.headerCellId}
          part="header selection"
          role=${this.headerRole}
          scope=${ifDefined(this.headerScope)}>
          <sl-checkbox
            @sl-change=${({ detail }: SlChangeEvent<boolean>) => this.#onToggleAll(detail)}
            ?checked=${checked}
            ?disabled=${items?.length === 0 || dataSource?.size === 0}
            ?indeterminate=${indeterminate}
            aria-label=${msg('Select all rows', {
              id: 'sl.grid.selectAllRows'
            })}
            class="selection-toggle"
            size="sm"></sl-checkbox>
        </th>
      `;
    } else {
      const classes = this.getClasses();

      return html`
        <th
          aria-colindex=${String(this.columnIndex)}
          class=${ifDefined(classes.join(' ') || undefined)}
          part="header selection-placeholder"
          role=${this.headerRole}
          scope=${ifDefined(this.headerScope)}></th>
      `;
    }
  }

  override renderData(item: ListDataSourceDataItem<T>): TemplateResult {
    const classes = this.getClasses(item.data),
      // Row context (e.g. the student's name) makes the name unique: "Select row John Doe"
      rowLabel =
        item.data === ListDataSourcePlaceholder
          ? undefined
          : this.formControlLabel?.(item.data)?.trim(),
      rowLabelId = this.#getRowLabelId(item);

    return html`
      <td
        aria-colindex=${String(this.columnIndex)}
        data-grid-column=${this.headerCellId}
        @click=${this.#onClick}
        aria-labelledby=${ifDefined(
          // Only the group header(s); the leaf header contains the "Select all rows" checkbox
          this.groupHeaderIds.length > 0 ? this.groupHeaderIds.join(' ') : undefined
        )}
        class=${ifDefined(classes.join(' ') || undefined)}
        headers=${this.headerIds}
        part="data selection"
        role=${this.grid?.arrowNavigation ? 'gridcell' : 'cell'}>
        ${
          rowLabel
            ? html`
                <span hidden id=${rowLabelId}>
                  ${msg('Select row', { id: 'sl.grid.selectRow' })} ${rowLabel}
                </span>
              `
            : nothing
        }
        <sl-checkbox
          @sl-change=${() => this.#onToggle(item)}
          ?checked=${item.selected}
          aria-label=${ifDefined(
            rowLabel ? undefined : msg('Select row', { id: 'sl.grid.selectRow' })
          )}
          aria-labelledby=${ifDefined(rowLabel ? rowLabelId : undefined)}
          class="selection-toggle"
          size="sm"></sl-checkbox>
      </td>
    `;
  }

  #getRowLabelId(item: ListDataSourceItem<T>): string {
    let id = this.#rowLabelIds.get(item);

    if (!id) {
      id = `${this.headerCellId}-row-${this.#nextRowLabelId++}`;
      this.#rowLabelIds.set(item, id);
    }

    return id;
  }

  #onClick(event: Event & { target: HTMLElement }): void {
    // If the user clicks in the cell with the checkbox, but not on the checkbox itself,
    // we want to toggle the checkbox anyway. This is helpful for touch devices.
    if (event.target instanceof HTMLTableCellElement) {
      event.preventDefault();
      event.stopPropagation();

      event.target.querySelector<HTMLElement>('sl-checkbox')?.click();
    }
  }

  #onToggle(item: ListDataSourceItem<T>): void {
    this.selectAll = false;

    this.grid?.dataSource?.toggle(item);
    this.grid?.dataSource?.update();
  }

  #onToggleAll(checked: boolean): void {
    this.selectAll = checked;

    const dataSource = this.grid?.dataSource;

    if (dataSource?.filters.size && dataSource.filteredItems) {
      // Select the filtered data, including rows outside the current page or collapsed groups.
      // Keep selections hidden by the filter unchanged and emit a single selection event.
      dataSource.toggleItems(dataSource.filteredItems.filter(isListDataSourceDataItem<T>), checked);
    } else if (checked) {
      dataSource?.selectAll();
    } else {
      dataSource?.deselectAll();
    }

    dataSource?.update();
  }
}
