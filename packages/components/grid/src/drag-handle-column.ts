import { msg, str } from '@lit/localize';
import { type ListDataSourceDataItem } from '@sl-design-system/data-source';
import { Icon } from '@sl-design-system/icon';
import { getValueByPath } from '@sl-design-system/shared';
import { type PropertyValues, type TemplateResult, html, nothing } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { GridColumn, type GridColumnType } from './column.js';

declare global {
  interface HTMLElementTagNameMap {
    'sl-grid-drag-handle-column': GridDragHandleColumn;
  }
}

/**
 * A grid column that can be used to drag and drop rows.
 *
 * If you want drag and drop behavior to be conditional, you can use the `path` property to specify
 * a path to a value in the data item. If the value at that path is truthy, the row will be
 * draggable. If the value is falsy, the row will not be draggable.
 *
 * The drag handle can also be used with the keyboard: press Enter or Space to start moving the row,
 * use the up and down arrow keys to choose a position and press Enter or Space again to drop it.
 * Press Escape to put the row back.
 */
// oxlint-disable-next-line typescript/no-explicit-any
export class GridDragHandleColumn<T = any> extends GridColumn<T> {
  /** @internal */
  override get baseScopedElements(): Record<string, typeof HTMLElement> {
    return { 'sl-icon': Icon };
  }

  /** @internal This column renders a drag handle, so `type` does not apply. */
  override get computedType(): GridColumnType | undefined {
    return undefined;
  }

  override connectedCallback(): void {
    super.connectedCallback();

    this.grow = 0;
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (changes.has('grid') && this.grid) {
      this.grid.draggableRows ??= 'between';
    }
  }

  override renderHeaderRow(index: number): TemplateResult {
    // Only the first header row gets the stable id and the label; other rows
    // (e.g. when a filter column adds a second header row) are empty placeholders.
    const first = index === 0;

    return html`
      <th
        aria-colindex=${String(this.columnIndex)}
        id=${ifDefined(first ? this.headerCellId : undefined)}
        part="header drag-handle"
        role=${this.headerRole}
        scope=${ifDefined(this.headerScope)}>
        ${
          first
            ? html`
                <span class="visually-hidden">${msg('Reorder', { id: 'sl.grid.reorder' })}</span>
                <span hidden id=${`${this.headerCellId}-instructions`}
                  >${msg('Press Enter or Space to start moving the row.', {
                    id: 'sl.grid.moveRowInstructions'
                  })}</span
                >
              `
            : nothing
        }
      </th>
    `;
  }

  override renderData(item: ListDataSourceDataItem<T>, index?: number): TemplateResult {
    const classes = this.getClasses(item.data),
      draggable = !this.isFixed(item.data),
      startIndex = this.grid?.getMoveStartIndex(item),
      moving = startIndex !== undefined;

    // FIXME: Once `pointerdown` works properly in WebKit, use that instead
    // of `mousedown` and `touchstart`. See https://bugs.webkit.org/show_bug.cgi?id=267852
    //
    // The handle isn't a `<button>`, because Firefox doesn't start dragging a row from a button.
    return html`
      <td
        aria-colindex=${String(this.columnIndex)}
        class=${ifDefined(classes.join(' ') || undefined)}
        data-grid-column=${this.headerCellId}
        @mousedown=${(event: Event & { target: HTMLElement }) =>
          this.#onStartDrag(event, item.data)}
        @touchstart=${(event: Event & { target: HTMLElement }) =>
          this.#onStartDrag(event, item.data)}
        aria-labelledby=${ifDefined(
          // The cell has no text, so name it by its group header(s) and the "Reorder" header
          this.groupHeaderIds.length > 0
            ? [...this.groupHeaderIds, this.headerCellId].join(' ')
            : undefined
        )}
        headers=${this.headerIds}
        part="data drag-handle ${draggable ? '' : 'fixed'}"
        role=${this.grid?.arrowNavigation ? 'gridcell' : 'cell'}>
        ${
          draggable
            ? html`
                <div
                  aria-describedby=${ifDefined(moving ? undefined : `${this.headerCellId}-instructions`)}
                  aria-label=${this.#getLabel(startIndex ?? index)}
                  aria-pressed=${moving ? 'true' : 'false'}
                  part="drag-handle-button"
                  role="button"
                  tabindex="0">
                  <sl-icon name="grip-lines"></sl-icon>
                </div>
              `
            : nothing
        }
      </td>
    `;
  }

  /** @internal Whether the row of the given item can't be dragged. */
  isFixed(item: T): boolean {
    return !!this.path && !getValueByPath(item, this.path);
  }

  /**
   * Returns the name of the handle. While moving a row, pass the index where it started: when the
   * name changes, screen readers can read the handle again instead of the new position.
   */
  #getLabel(index?: number): string {
    if (index === undefined) {
      return msg('Reorder', { id: 'sl.grid.reorder' });
    }

    const { page = 0, pageSize = 0, pagination } = this.grid?.dataSource ?? {},
      row = (pagination ? page * pageSize : 0) + index + 1;

    return msg(str`Row ${row}, reorder`, { id: 'sl.grid.reorderRow' });
  }

  #onStartDrag(event: Event & { target: HTMLElement }, item: T): void {
    if (!this.isFixed(item)) {
      // In order for native drag and drop to work, the row must have the `draggable` attribute.
      event.target.closest('tr')?.setAttribute('draggable', 'true');
    }
  }
}
