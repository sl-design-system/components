import { msg, str } from '@lit/localize';
import { type VirtualizerHostElement, virtualizerRef } from '@lit-labs/virtualizer/virtualize.js';
import {
  ArrayListDataSource,
  type ListDataSourceDataItem,
  type ListDataSourceItem,
  ListDataSourcePlaceholder,
  isListDataSourceDataItem
} from '@sl-design-system/data-source';
import { ariaNotify } from '@sl-design-system/shared/helpers/aria-notify.js';
import { type ReactiveController } from 'lit';
import { GridColumnGroup } from './column-group.js';
import { GridDragHandleColumn } from './drag-handle-column.js';
import { type Grid } from './grid.js';

/** The place where the row ends up when the user drops it; the row itself hasn't moved there yet. */
interface DropTarget {
  /** The data item to drop the row before, after or on top of. */
  item: ListDataSourceDataItem;
  position: 'before' | 'after' | 'on-top';
  /** The item of the row that shows the drop indicator; this is a group when it is collapsed. */
  row: ListDataSourceItem;
}

/** The neighbors of an item, used to put the item back. */
interface Anchor {
  before?: ListDataSourceItem;
  after?: ListDataSourceItem;
}

interface Session {
  id: unknown;
  mode: 'between' | 'on-top' | 'on-grid';
  start: Anchor & { index: number };
  target?: DropTarget;
}

const navigationKeys = [
  'ArrowUp',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'Home',
  'End',
  'PageUp',
  'PageDown'
];

const isSameItem = (a?: ListDataSourceItem, b?: ListDataSourceItem): boolean =>
  !!a && !!b && a.type === b.type && a.id === b.id;

const isSameGroup = (a: ListDataSourceItem, b: ListDataSourceItem): boolean =>
  (a.type === 'group' ? a.id : a.group?.id) === (b.type === 'group' ? b.id : b.group?.id);

const isLoadedDataItem = (item?: ListDataSourceItem): item is ListDataSourceDataItem =>
  isListDataSourceDataItem(item) && item.id !== ListDataSourcePlaceholder;

/**
 * Moves rows using the keyboard, starting from the focused drag handle. The controller listens for
 * the events itself; the grid only uses it to render the state of the rows.
 */
export class GridKeyboardDrag implements ReactiveController {
  #announcement?: ReturnType<typeof setTimeout>;
  #focusRequest = 0;
  #grid: Grid;
  #listeners?: AbortController;
  #observer = new MutationObserver(() => this.#keepFocus());
  #session?: Session;

  /** Whether the user is moving a row. */
  get active(): boolean {
    return !!this.#session;
  }

  constructor(grid: Grid) {
    this.#grid = grid;
    this.#grid.addController(this);
  }

  hostConnected(): void {
    // This runs before the grid adds its own listeners, so while moving a row the arrow keys don't
    // navigate
    this.#grid.addEventListener('click', this.#onClick, true);
    this.#grid.addEventListener('keydown', this.#onKeyDown, true);
  }

  hostDisconnected(): void {
    const session = this.#session;

    this.#grid.removeEventListener('click', this.#onClick, true);
    this.#grid.removeEventListener('keydown', this.#onKeyDown, true);

    this.#focusRequest++;
    clearTimeout(this.#announcement);

    if (session) {
      // The row was never dropped
      this.#end();
      this.#restore(session.id, session.start);
      // The grid no longer listens to the data source
      this.#grid.requestUpdate();
    }
  }

  hostUpdated(): void {
    const session = this.#session;

    if (!session) {
      return;
    }

    const item = this.#getItem(session.id);

    // Stop moving when the row is no longer there, or can no longer be dragged
    if (!item || this.#isFixed(item)) {
      this.#cancel(false);
    } else if (session.target && this.#indexOf(session.target.row) === -1) {
      session.target = undefined;
      this.#grid.requestUpdate();
    }
  }

  /** Returns the parts for the row of the given item. */
  getParts(item: ListDataSourceItem): string[] {
    const target = this.#session?.target;

    return [
      ...(this.isMoving(item) ? ['moving'] : []),
      ...(target && isSameItem(target.row, item)
        ? [
            target.position === 'on-top' || item.type === 'group'
              ? 'drop-target'
              : `drop-${target.position}`
          ]
        : [])
    ];
  }

  /** Whether the user is moving the row of the given item. */
  isMoving(item: ListDataSourceItem): boolean {
    return !!this.#session && item.type === 'data' && item.id === this.#session.id;
  }

  /** Assistive technology activates the handle with a click instead of a key press. */
  #onClick = (event: MouseEvent): void => {
    const handle = event.composedPath().find(node => this.#isHandle(node));

    // Ignore clicks with a pointer
    if (!handle || event.detail !== 0) {
      return;
    }

    // Don't activate or select the row
    event.stopPropagation();

    // The key presses that follow have to end up at the handle
    handle.focus();
    this.#toggle(handle);
  };

  #onKeyDown = (event: KeyboardEvent): void => {
    const { key } = event,
      [target] = event.composedPath(),
      modifier = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey,
      onHandle = this.#isHandle(target);

    if (event.isComposing || !(onHandle || (this.#session && target === this.#grid.tbody))) {
      return;
    }

    if ((key === 'Enter' || key === ' ') && !modifier) {
      // Holding the key down shouldn't keep switching between moving and dropping
      if (!event.repeat) {
        if (this.#session) {
          this.#drop();
        } else if (onHandle) {
          this.#toggle(target);
        }
      }
    } else if (!this.#session) {
      return;
    } else if (key === 'Escape') {
      this.#cancel();
    } else if (navigationKeys.includes(key)) {
      if ((key === 'ArrowUp' || key === 'ArrowDown') && !modifier) {
        this.#move(key === 'ArrowUp' ? -1 : 1);
      }
    } else {
      return;
    }

    // Don't scroll the page, close a surrounding dialog or navigate between cells
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  #onFocusOut = (): void => {
    const session = this.#session;

    // Moving the row in the DOM also removes the focus, but then the observer has put it back
    setTimeout(() => {
      const active = this.#activeElement;

      if (
        this.#session === session &&
        this.#grid.ownerDocument.hasFocus() &&
        active !== this.#grid.tbody &&
        !this.#isMovingHandle(active)
      ) {
        this.#leave();
      }
    });
  };

  get #activeElement(): Element | null {
    return this.#grid.shadowRoot!.activeElement;
  }

  #announce(message: string): void {
    // Only the last position matters when the user moves quickly
    clearTimeout(this.#announcement);
    this.#announcement = ariaNotify(message, { priority: 'high' });
  }

  #cancel(restoreFocus = true): void {
    const session = this.#session;

    if (!session) {
      return;
    }

    const item = this.#getItem(session.id);

    this.#end();
    this.#restore(session.id, session.start);
    this.#finish(session, item, true, restoreFocus);
  }

  #drop(restoreFocus = true): void {
    const session = this.#session,
      grid = this.#grid,
      dataSource = grid.dataSource,
      item = session && this.#getItem(session.id);

    if (!session || !item || !dataSource) {
      return;
    }

    const { id, mode, start, target } = session;
    let proceeded = true;

    this.#end();

    if (mode === 'on-grid') {
      grid.dropEvent.emit({ grid, item, position: 'on-grid' });
    } else if (mode === 'on-top') {
      if (target) {
        grid.dropEvent.emit({
          grid,
          item,
          relativeItem: target.item.data as unknown,
          position: 'on-top'
        });
      }
    } else {
      const relative = target ?? this.#getRelativeItem(item);

      if (target) {
        dataSource.reorder(item, target.item, target.position as 'before' | 'after');
      }

      if (relative && (target || this.#indexOf(item) !== start.index)) {
        proceeded = grid.dropEvent.emit({
          grid,
          item,
          relativeItem: relative.item.data as unknown,
          position: relative.position
        });
      } else {
        // The row is back where it started; also undo any change relative to filtered out rows
        this.#restore(id, start);
      }

      if (!proceeded) {
        this.#restore(id, start);
      }
    }

    this.#finish(session, item, !proceeded, restoreFocus);
  }

  /** Stop listening, before anything else happens which could end the session again. */
  #end(): void {
    this.#session = undefined;
    this.#observer.disconnect();
    this.#listeners?.abort();
    this.#listeners = undefined;
    this.#grid.tbody.classList.remove('drop-target');
  }

  #finish(
    { id }: Session,
    item: ListDataSourceDataItem | undefined,
    canceled: boolean,
    restoreFocus: boolean
  ): void {
    const location = this.#getLocation(this.#getItem(id)) ?? '';

    this.#announce(
      canceled
        ? msg(str`Move canceled. ${location}`, { id: 'sl.grid.moveCanceled' })
        : msg(str`Row dropped. ${location}`, { id: 'sl.grid.rowDropped' })
    );

    this.#grid.requestUpdate();

    if (item) {
      this.#grid.dragEndEvent.emit({ grid: this.#grid, item });
    }

    if (restoreFocus) {
      void this.#reveal(id);
    }
  }

  #focusHandle(id: unknown): void {
    const handle = this.#getRow(id)?.querySelector<HTMLElement>('[part~="drag-handle-button"]'),
      active = this.#activeElement,
      { ownerDocument, tbody } = this.#grid;

    // Never take the focus away from another element
    if (active ? active !== tbody : ownerDocument.activeElement !== ownerDocument.body) {
      return;
    }

    if (handle) {
      handle.focus({ preventScroll: true });
    } else if (this.#session && !active) {
      // The virtualizer removed the row; keep receiving key presses
      tbody.focus({ preventScroll: true });
    }
  }

  #getAnchor(id: unknown): Anchor {
    const { dataSource } = this.#grid,
      // Include filtered out rows, so the row can go back to exactly the same position
      items = dataSource instanceof ArrayListDataSource ? dataSource.unfilteredItems : undefined,
      index = items
        ? items.findIndex(item => item.id === id)
        : this.#indexOf({ id, type: 'data' } as ListDataSourceDataItem),
      source = items ?? dataSource?.items ?? [];

    return { before: source[index - 1], after: source[index + 1] };
  }

  #getItem(id: unknown): ListDataSourceDataItem | undefined {
    const index = this.#indexOf({ id, type: 'data' } as ListDataSourceDataItem);

    return index === -1
      ? undefined
      : (this.#grid.dataSource!.items[index] as ListDataSourceDataItem);
  }

  /** Returns a description of the position of the item, or of the given position next to it. */
  #getLocation(item?: ListDataSourceDataItem, position?: 'before' | 'after'): string | undefined {
    const dataSource = this.#grid.dataSource;

    if (!item || !dataSource) {
      return undefined;
    }

    const extra = position ? 1 : 0,
      offset = position === 'after' ? 2 : 1,
      members = item.group?.members;

    if (item.group && members) {
      const group = item.group.label ?? String(item.group.id),
        row = members.findIndex(member => member.id === item.id) + offset,
        total = members.length + extra;

      return msg(str`${group}, position ${row} of ${total}`, { id: 'sl.grid.groupRowPosition' });
    }

    const page = dataSource.pagination ? dataSource.page * dataSource.pageSize : 0,
      row = page + this.#indexOf(item) + offset,
      total = (item.group ? dataSource.items.length : dataSource.size) + extra;

    return msg(str`Position ${row} of ${total}`, { id: 'sl.grid.rowPosition' });
  }

  #getMode(): Session['mode'] | undefined {
    const { draggableRows, dropTargetMode } = this.#grid;

    if (draggableRows === 'between-or-on-top') {
      return dropTargetMode === 'on-top' ? 'on-top' : 'between';
    }

    return ['between', 'on-top', 'on-grid'].includes(draggableRows as string)
      ? draggableRows
      : undefined;
  }

  /** Returns the next drop target in another group, or `undefined` for the row's own group. */
  #getNextGroupTarget(
    item: ListDataSourceDataItem,
    direction: -1 | 1,
    target?: DropTarget
  ): DropTarget | undefined {
    const { dataSource } = this.#grid,
      items = dataSource!.items,
      start = this.#indexOf(target?.row ?? item);

    if (target?.row.type === 'data') {
      const previous = items[start - 1];

      if (direction === 1 && target.position === 'before') {
        return { ...target, position: 'after' };
      } else if (
        direction === -1 &&
        target.position === 'after' &&
        !(previous?.type === 'data' && isSameGroup(previous, target.row))
      ) {
        return { ...target, position: 'before' };
      }
    }

    for (let index = start + direction; index >= 0 && index < items.length; index += direction) {
      const row = items[index];

      if (row.type === 'group') {
        const last = dataSource!.isGroupCollapsed(row.id) ? row.members?.at(-1) : undefined;

        if (last) {
          return { item: last, position: 'after', row };
        }
      } else if (!isLoadedDataItem(row)) {
        break;
      } else if (isSameGroup(row, item)) {
        return undefined;
      } else {
        const position =
          direction === 1 && !(target?.row.type === 'data' && isSameGroup(row, target.row))
            ? 'before'
            : 'after';

        return { item: row, position, row };
      }
    }

    return target;
  }

  /** Returns the next row to drop on, or the current target if there is none. */
  #getNextOnTopTarget(
    item: ListDataSourceDataItem,
    direction: -1 | 1,
    target?: DropTarget
  ): DropTarget | undefined {
    const { dataSource, dropFilter } = this.#grid,
      items = dataSource!.items;

    for (
      let index = this.#indexOf(target?.row ?? item) + direction;
      index >= 0 && index < items.length;
      index += direction
    ) {
      const row = items[index];

      if (row.type === 'group' || isSameItem(row, item)) {
        continue;
      } else if (!isLoadedDataItem(row)) {
        break;
      }

      const allowed = dropFilter?.(row.data) ?? true;

      if (allowed && allowed !== 'between') {
        return { item: row, position: 'on-top', row };
      }
    }

    return target;
  }

  /** Describes where the row was dropped, relative to a neighbor in the same group. */
  #getRelativeItem(
    item: ListDataSourceDataItem
  ): { item: ListDataSourceDataItem; position: 'before' | 'after' } | undefined {
    const items = this.#grid.dataSource!.items,
      index = this.#indexOf(item),
      previous = items[index - 1],
      next = items[index + 1];

    if (isLoadedDataItem(previous) && isSameGroup(previous, item)) {
      return { item: previous, position: 'after' };
    } else if (isLoadedDataItem(next) && isSameGroup(next, item)) {
      return { item: next, position: 'before' };
    }

    return undefined;
  }

  #getRow(id: unknown): HTMLTableRowElement | null {
    const index = this.#indexOf({ id, type: 'data' } as ListDataSourceDataItem);

    return this.#grid.tbody.querySelector<HTMLTableRowElement>(`tr[index="${index}"]`);
  }

  /** Returns the index of the item, without making a remote data source fetch other items. */
  #indexOf(item: ListDataSourceItem): number {
    const items = this.#grid.dataSource?.items ?? [];

    return Number(
      Object.keys(items).find(key =>
        isSameItem(
          Object.getOwnPropertyDescriptor(items, key)?.value as ListDataSourceItem | undefined,
          item
        )
      ) ?? -1
    );
  }

  /** Whether the drag handle column doesn't allow the row of the given item to be dragged. */
  #isFixed(item: ListDataSourceDataItem): boolean {
    return this.#grid.renderRoot
      .querySelector<HTMLSlotElement>('slot:not([name])')!
      .assignedElements({ flatten: true })
      .flatMap(element => (element instanceof GridColumnGroup ? element.columns : [element]))
      .some(column => column instanceof GridDragHandleColumn && column.isFixed(item.data));
  }

  #isHandle(node?: EventTarget | null): node is HTMLElement {
    return (
      node instanceof HTMLElement &&
      node.part.contains('drag-handle-button') &&
      this.#grid.tbody.contains(node)
    );
  }

  #isMovingHandle(node?: EventTarget | null): boolean {
    return (
      !!this.#session &&
      this.#isHandle(node) &&
      node.closest('tr') === this.#getRow(this.#session.id)
    );
  }

  /** Moving a row in the DOM removes the focus; put it back before the next key press. */
  #keepFocus(): void {
    if (this.#session) {
      this.#focusHandle(this.#session.id);
    }
  }

  /**
   * The focus moved elsewhere. The row stays where it is shown, but isn't dropped on a target which
   * the user didn't confirm.
   */
  #leave(): void {
    if (this.#session?.mode === 'between') {
      this.#session.target = undefined;
      this.#drop(false);
    } else {
      this.#cancel(false);
    }
  }

  #move(direction: -1 | 1): void {
    const session = this.#session,
      item = session && this.#getItem(session.id);

    if (!session || !item) {
      return;
    }

    if (session.mode === 'on-top') {
      session.target = this.#getNextOnTopTarget(item, direction, session.target);
    } else if (session.mode === 'between') {
      const { dataSource } = this.#grid,
        index = this.#indexOf(item),
        neighbor = dataSource!.items[index + direction];

      if (!session.target && isLoadedDataItem(neighbor) && isSameGroup(neighbor, item)) {
        const anchor = this.#getAnchor(session.id);

        dataSource!.reorder(item, neighbor, direction === 1 ? 'after' : 'before');

        // A sorted data source keeps showing the rows in the same order
        if (this.#indexOf(item) === index) {
          this.#restore(session.id, anchor);
        }
      } else {
        session.target = this.#getNextGroupTarget(item, direction, session.target);
      }
    }

    this.#announce(this.#getMoveMessage(session));
    this.#grid.requestUpdate();
    void this.#reveal(session.id, session.target?.row);
  }

  #getMoveMessage({ id, mode, target }: Session): string {
    if (mode === 'on-grid') {
      return msg('Press Enter or Space to drop the row on the grid. Press Escape to cancel.', {
        id: 'sl.grid.dropOnGridInstructions'
      });
    } else if (target?.position === 'on-top') {
      const location = this.#getLocation(target.item) ?? '';

      return msg(str`On top of: ${location}`, { id: 'sl.grid.dropOnTopOf' });
    } else if (target) {
      return this.#getLocation(target.item, target.position) ?? '';
    } else if (mode === 'on-top') {
      return msg('No row to drop on', { id: 'sl.grid.noDropTarget' });
    }

    return this.#getLocation(this.#getItem(id)) ?? '';
  }

  #restore(id: unknown, { before, after }: Anchor): void {
    this.#grid.restoreItemPosition({ id, type: 'data' } as ListDataSourceDataItem, before, after);
  }

  /** Scrolls to the row after it has moved, and makes sure its handle has the focus. */
  async #reveal(id: unknown, target?: ListDataSourceItem): Promise<void> {
    const request = ++this.#focusRequest,
      grid = this.#grid,
      item = target ?? ({ id, type: 'data' } as ListDataSourceDataItem),
      virtualizer = (grid.tbody as VirtualizerHostElement)[virtualizerRef],
      getRow = () =>
        grid.tbody.querySelector<HTMLTableRowElement>(`tr[index="${this.#indexOf(item)}"]`),
      isCurrent = () => request === this.#focusRequest && grid.isConnected,
      layout = async (): Promise<void> => {
        // There is no new layout when the visible rows stay the same
        await Promise.race([
          virtualizer?.layoutComplete.catch(() => undefined),
          new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
        ]);
      };

    await grid.updateComplete;
    await layout();

    if (!isCurrent()) {
      return;
    }

    if (!getRow() && this.#indexOf(item) !== -1) {
      virtualizer?.element(this.#indexOf(item))?.scrollIntoView({ block: 'nearest' });
      await layout();

      if (!isCurrent()) {
        return;
      }
    }

    getRow()?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    this.#focusHandle(id);

    // Scrolling can render rows with a different height than estimated, which moves this row again
    await layout();

    if (isCurrent()) {
      getRow()?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    }
  }

  #start(item: ListDataSourceDataItem): void {
    const mode = this.#getMode(),
      grid = this.#grid;

    if (!mode || this.#isFixed(item)) {
      return;
    }

    this.#session = {
      id: item.id,
      mode,
      start: { ...this.#getAnchor(item.id), index: this.#indexOf(item) }
    };

    const listeners = new AbortController(),
      options = { capture: true, signal: listeners.signal };

    this.#listeners = listeners;
    grid.renderRoot.addEventListener('focusout', this.#onFocusOut, options);
    grid.ownerDocument.addEventListener('pointerdown', () => this.#leave(), options);
    this.#observer.observe(grid.tbody, { childList: true });

    if (mode === 'on-grid') {
      grid.tbody.classList.add('drop-target');
    }

    const location = this.#getLocation(item) ?? '';

    this.#announce(
      mode === 'on-grid'
        ? this.#getMoveMessage(this.#session)
        : msg(
            str`Moving row. ${location}. Use the up and down arrow keys to choose a position, Enter or Space to drop, or Escape to cancel.`,
            { id: 'sl.grid.movingRow' }
          )
    );

    grid.requestUpdate();
    grid.dragStartEvent.emit({ grid, item });
  }

  #toggle(handle: HTMLElement): void {
    if (this.#session) {
      const moving = this.#isMovingHandle(handle);

      this.#drop();

      if (moving) {
        return;
      }
    }

    const item = this.#grid.dataSource?.items[Number(handle.closest('tr')?.getAttribute('index'))];

    if (isLoadedDataItem(item)) {
      this.#start(item);
    }
  }
}
