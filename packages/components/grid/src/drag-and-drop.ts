import { type Constructor } from '@open-wc/dedupe-mixin';
import {
  type ListDataSourceDataItem,
  type ListDataSourceGroupItem,
  type ListDataSourceItem,
  isListDataSourceDataItem
} from '@sl-design-system/data-source';
import { type EventEmitter, event, isSafari } from '@sl-design-system/shared';
import { type LitElement, type ReactiveController, html, render } from 'lit';
import { property } from 'lit/decorators.js';
import { type GridColumn } from './column.js';
import {
  type Grid,
  type GridDraggableRows,
  type GridDropFilter,
  type SlDragEndEvent,
  type SlDragStartEvent,
  type SlDropEvent
} from './grid.js';

export interface GridDragAndDropMixinInterface {
  /** @internal */
  readonly dragAndDrop: GridDragAndDrop;
  /** Whether you can drag rows in the grid; the drag-handle column sets this to 'between'. */
  draggableRows?: GridDraggableRows;
  /** @internal */
  dragStartEvent: EventEmitter<SlDragStartEvent>;
  /** @internal */
  dragEndEvent: EventEmitter<SlDragEndEvent>;
  /** @internal */
  dropEvent: EventEmitter<SlDropEvent>;
  /** Determines if or what kind of drop target the given item is. */
  dropFilter?: GridDropFilter;
  /** @internal */
  dropTargetMode?: 'between' | 'on-grid' | 'on-top';
}

/** Mixin that adds the API for dragging rows; the grid binds the `dragAndDrop` handlers to its rows. */
export function GridDragAndDropMixin<T extends Constructor<LitElement>>(
  constructor: T
): T & Constructor<GridDragAndDropMixinInterface> {
  class GridDragAndDropImpl extends constructor {
    /** @internal Handles the drag events of the rows. */
    readonly dragAndDrop = new GridDragAndDrop(this as unknown as Grid);

    /**
     * Whether you can drag rows in the grid. If you use the drag-handle column, then this property
     * is automatically set by the column to 'between'.
     */
    @property({ attribute: 'draggable-rows' }) draggableRows?: GridDraggableRows;

    /** @internal Emits when a drag operation is starting. */
    @event({ name: 'sl-grid-dragstart' }) dragStartEvent!: EventEmitter<SlDragStartEvent>;

    /** @internal Emits when a drag operation has finished. */
    @event({ name: 'sl-grid-dragend' }) dragEndEvent!: EventEmitter<SlDragEndEvent>;

    /** @internal Emits when an item has been dropped. */
    @event({ name: 'sl-grid-drop', cancelable: true }) dropEvent!: EventEmitter<SlDropEvent>;

    /**
     * Determines if or what kind of drop target the given item is: - boolean: the item is valid
     * drop target based on the draggableRows value - 'between': the item is a valid drop target
     * between - 'on-top': the item is a valid drop target to drop on top of
     */
    @property({ attribute: false }) dropFilter?: GridDropFilter;

    /** @internal Provides clarity when 'between-or-on-top' is the active draggableRows value. */
    @property({ reflect: true, attribute: 'drop-target-mode' }) dropTargetMode?:
      | 'between'
      | 'on-grid'
      | 'on-top';
  }

  return GridDragAndDropImpl;
}

/** Handles dragging rows with a pointer, starting from the drag handle in the row. */
export class GridDragAndDrop implements ReactiveController {
  /** The copy of the row; used for the drag image. */
  #clone?: HTMLTableRowElement;

  #grid: Grid;

  /** The item being dragged. */
  #item?: ListDataSourceItem;

  /** Where rows can be dropped; with `between-or-on-top` this depends on the `dropTargetMode`. */
  get #mode(): GridDraggableRows | undefined {
    const { draggableRows, dropTargetMode } = this.#grid;

    return draggableRows === 'between-or-on-top' ? dropTargetMode : draggableRows;
  }

  /** The items before and after the dragged item when dragging started. */
  #neighbors: { before?: ListDataSourceItem; after?: ListDataSourceItem } = {};

  /** The row whose drag handle started the current pointer gesture. */
  #pressed?: { row: HTMLTableRowElement; listeners: AbortController };

  constructor(grid: Grid) {
    this.#grid = grid;
    this.#grid.addController(this);
  }

  hostDisconnected(): void {
    this.#releaseHandle();
    window.removeEventListener('dragover', this.#onWindowDragOver);
  }

  /** Whether the row of the given item is being dragged. */
  isDragging(item: ListDataSourceDataItem): boolean {
    return isListDataSourceDataItem(this.#item) && this.#item.data === item.data;
  }

  onDragEnd(event: DragEvent, item: ListDataSourceItem): void {
    if (!this.#item) {
      return;
    }

    window.removeEventListener('dragover', this.#onWindowDragOver);

    this.#resetDraggable(this.#findRow(event));
    this.#clearDropTargets();

    this.#clone?.remove();
    this.#clone = this.#item = this.#grid.dropTargetMode = undefined;
    this.#neighbors = {};

    // Force rerender immediately so drag-and-drop reordering becomes visible right away.
    this.#grid.view.refresh();

    this.#grid.dragEndEvent.emit({ grid: this.#grid, item });
  }

  onDragOver(event: DragEvent, item: ListDataSourceDataItem): void {
    if (!this.#item) {
      return;
    }

    event.preventDefault();
    this.#clearDropTargets();

    const { dataSource, draggableRows, dropFilter, tbody } = this.#grid;

    if (draggableRows === 'on-grid' && dropFilter?.(item)) {
      tbody.classList.add('drop-target');
      return;
    }

    const row = this.#findRow(event);

    if (row.part.contains('fixed')) {
      return;
    }

    if (this.#mode === 'between') {
      dataSource?.reorder(this.#item, item, this.#getPosition(event, row));
      this.#grid.requestUpdate();
    } else if (this.#mode === 'on-top' && dropFilter?.(item.data)) {
      row.classList.add('drop-target');
    }
  }

  /** Starts dragging the row; the cells of the given columns are used for the drag image. */
  onDragStart(event: DragEvent, item: ListDataSourceItem, columns: GridColumn[]): void {
    const row = event.currentTarget as HTMLTableRowElement;

    // Native draggable elements inside a cell, such as images, also emit drag events. Only start
    // dragging a grid row when its handle armed this specific pointer gesture.
    if (this.#pressed?.row !== row) {
      return;
    }

    this.#releaseHandle();

    event.stopPropagation();

    window.addEventListener('dragover', this.#onWindowDragOver);

    const { dataSource, renderRoot } = this.#grid,
      { left, top } = row.getBoundingClientRect();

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

    this.#clone = this.#cloneRow(row, item, columns);
    renderRoot.appendChild(this.#clone);
    event.dataTransfer!.setDragImage(this.#clone, event.clientX - left, event.clientY - top);

    const items = dataSource?.items ?? [],
      index = items.indexOf(item);

    this.#item = item;
    this.#neighbors = { before: items[index - 1], after: items[index + 1] };

    // Update styles in the next frame, after the drag image has been created
    requestAnimationFrame(() => {
      const { draggableRows } = this.#grid;

      if (draggableRows !== 'between-or-on-top') {
        this.#grid.dropTargetMode = draggableRows;
      }

      this.#grid.requestUpdate();
    });

    this.#grid.dragStartEvent.emit({ grid: this.#grid, item });
  }

  onDrop(event: DragEvent, item: ListDataSourceDataItem): void {
    if (!this.#item) {
      return;
    }

    if (this.#grid.draggableRows === 'on-grid') {
      this.#emitDrop('on-grid');
    } else if (this.#mode === 'on-top') {
      this.#emitDrop('on-top', item);
    } else if (this.#mode === 'between') {
      // Items are already reordered during dragover; avoid reordering again on drop.
      if (!this.#emitDrop(this.#getPosition(event, this.#findRow(event)), item)) {
        this.#restorePosition();
      }

      this.#grid.requestUpdate();
    }
  }

  onGroupDragOver(event: DragEvent, group: ListDataSourceGroupItem): void {
    if (!this.#item || this.#mode !== 'between') {
      return;
    }

    event.preventDefault();
    this.#clearDropTargets();

    if (group.members?.length) {
      this.#findRow(event).classList.add('drop-target');
    }
  }

  /** Dropping a row on the header of a group moves it to the start or end of that group. */
  onGroupDrop(event: DragEvent, { members }: ListDataSourceGroupItem): void {
    if (!this.#item || this.#mode !== 'between') {
      return;
    }

    const position = this.#getPosition(event, this.#findRow(event)),
      relativeItem = members?.at(position === 'before' ? 0 : -1);

    if (!relativeItem) {
      return;
    }

    if (this.#emitDrop(position, relativeItem)) {
      this.#grid.dataSource?.reorder(this.#item, relativeItem, position);
    }

    this.#grid.requestUpdate();
  }

  onHandlePress = (event: MouseEvent | TouchEvent): void => {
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

    this.#releaseHandle();

    const listeners = new AbortController(),
      onRelease = () => {
        this.#releaseHandle();

        // The press ended without starting a drag
        this.#resetDraggable(row);
      };

    this.#pressed = { row, listeners };

    for (const type of ['mouseup', 'touchend', 'touchcancel', 'blur']) {
      window.addEventListener(type, onRelease, { signal: listeners.signal });
    }
  };

  /** We need to know when the user drags items outside of the grid. */
  #onWindowDragOver = (event: DragEvent): void => {
    const grid = event
      .composedPath()
      .find(el => (el as Partial<Grid>).dragAndDrop instanceof GridDragAndDrop);

    if (grid !== this.#grid) {
      this.#restorePosition();
      this.#grid.requestUpdate();
    }
  };

  #clearDropTargets(): void {
    this.#grid.renderRoot
      .querySelectorAll('.drop-target')
      .forEach(el => el.classList.remove('drop-target'));
  }

  #cloneRow(
    row: HTMLTableRowElement,
    item: ListDataSourceItem,
    columns: GridColumn[]
  ): HTMLTableRowElement {
    const clone = document.createElement('tr');
    clone.setAttribute('aria-hidden', 'true');
    clone.style.background = 'transparent';
    clone.style.border = 'var(--sl-size-borderWidth-default) solid var(--sl-color-border-plain)';
    clone.style.borderRadius = 'var(--sl-size-borderRadius-default)';
    clone.style.cursor = 'grabbing';
    clone.style.overflow = 'clip';
    clone.style.width = row.getBoundingClientRect().width + 'px';

    if (isListDataSourceDataItem(item)) {
      render(html`${columns.map(col => col.renderData(item))}`, clone, {
        creationScope: this.#grid.shadowRoot as unknown as Document
      });
    }

    Array.from(clone.querySelectorAll('td')).forEach((cell: HTMLElement, index: number) => {
      cell.style.background = 'var(--sl-elevation-surface-raised-default)';
      cell.style.flexGrow = '0';
      cell.style.width = row.children[index].getBoundingClientRect().width + 'px';
    });

    return clone;
  }

  /** Emits the drop event; returns false when it was canceled. */
  #emitDrop(
    position: 'before' | 'after' | 'on-grid' | 'on-top',
    relativeItem?: ListDataSourceDataItem
  ): boolean {
    return this.#grid.dropEvent.emit({
      grid: this.#grid,
      item: this.#item!,
      ...(relativeItem && { relativeItem: relativeItem.data as unknown }),
      position
    });
  }

  /** Returns the row that the event handler is bound to, or a row nested inside of it. */
  #findRow(event: DragEvent): HTMLTableRowElement {
    return event
      .composedPath()
      .find((el): el is HTMLTableRowElement => el instanceof HTMLTableRowElement)!;
  }

  /** Returns `before` when the pointer is in the top half of the row. */
  #getPosition({ clientY }: DragEvent, row: HTMLTableRowElement): 'before' | 'after' {
    const { height, top } = row.getBoundingClientRect();

    return clientY < top + height / 2 ? 'before' : 'after';
  }

  #releaseHandle(): void {
    this.#pressed?.listeners.abort();
    this.#pressed = undefined;
  }

  /**
   * Data rows are made draggable by their handle for each gesture. Group rows keep their rendered
   * draggable state so the same group can be dragged again.
   */
  #resetDraggable(row: HTMLTableRowElement): void {
    if (!row.part.contains('group')) {
      row.removeAttribute('draggable');
    }
  }

  #restorePosition(): void {
    const { after, before } = this.#neighbors;

    if (this.#item && before) {
      this.#grid.dataSource?.reorder(this.#item, before, 'after');
    } else if (this.#item && after) {
      this.#grid.dataSource?.reorder(this.#item, after, 'before');
    }
  }
}
