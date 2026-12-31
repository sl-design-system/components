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
import { type Grid, type GridDraggableRows } from './grid.js';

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
  item: ListDataSourceDataItem;
  mode: GridDraggableRows;
  /**
   * Whether the row itself moves with every key press. If not, only the target is shown until the
   * user drops the row; for example because the data source can't reorder.
   */
  live: boolean;
  start: Anchor & { index: number };
  /** Whether the cell around the handle has the focus, instead of the handle itself. */
  focusCell?: boolean;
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

/**
 * Whether assistive technology simulated pressing the mouse button; an actual press has pressure.
 * NVDA does this in browse mode, followed by a click that looks the same as one with a mouse.
 */
const isSimulatedPress = ({ pointerType, pressure }: PointerEvent): boolean =>
  pointerType === 'mouse' && pressure === 0;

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
  /** Where the last item was found; the next one is most likely close to it. */
  #lastIndex = 0;
  #listeners?: AbortController;
  #observer = new MutationObserver(() => this.#keepFocus());
  #session?: Session;
  #simulatedPress = false;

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
    this.#grid.addEventListener('pointerdown', this.#onPointerDown, true);
  }

  hostDisconnected(): void {
    const session = this.#session;

    this.#grid.removeEventListener('click', this.#onClick, true);
    this.#grid.removeEventListener('keydown', this.#onKeyDown, true);
    this.#grid.removeEventListener('pointerdown', this.#onPointerDown, true);

    this.#focusRequest++;
    clearTimeout(this.#announcement);

    if (session) {
      // The row was never dropped
      this.#end();
      this.#restore(session);
      // The grid no longer listens to the data source
      this.#grid.requestUpdate();
      this.#grid.dragEndEvent.emit({ grid: this.#grid, item: session.item });
    }
  }

  hostUpdated(): void {
    const session = this.#session;

    if (!session) {
      return;
    }

    const item = this.#getItem(session.item.id);

    // Stop moving when the row is no longer there, or can no longer be dragged
    if (!item || this.#isFixed(item.data)) {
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
      ...(this.getStartIndex(item) !== undefined ? ['moving'] : []),
      ...(target && isSameItem(target.row, item)
        ? [
            target.position === 'on-top' || item.type === 'group'
              ? 'drop-target'
              : `drop-${target.position}`
          ]
        : [])
    ];
  }

  /** Returns where the row of the given item started, or `undefined` if the user isn't moving it. */
  getStartIndex(item: ListDataSourceItem): number | undefined {
    return this.#session && isSameItem(item, this.#session.item)
      ? this.#session.start.index
      : undefined;
  }

  /** Assistive technology activates the handle with a click instead of a key press. */
  #onClick = (event: MouseEvent): void => {
    const handle = event.composedPath().find(node => this.#isHandle(node)),
      // In Firefox there is no press before the click, but the click has no pointer type
      simulated =
        event.detail !== 0 &&
        (this.#simulatedPress || (event as Partial<PointerEvent>).pointerType === '');

    this.#simulatedPress = false;

    // Ignore clicks with a pointer
    if (!handle || (event.detail !== 0 && !simulated)) {
      return;
    }

    // Don't activate or select the row
    event.stopPropagation();

    // The key presses that follow have to end up at the handle
    handle.focus();
    this.#toggle(handle);

    if (simulated && this.#session) {
      // In browse mode, NVDA uses the arrow keys itself. It only passes them on when an element such
      // as a cell gets the focus, and stops doing so when the focus returns to the handle.
      this.#session.focusCell = true;
      this.#focusHandle(this.#session.item.id);
    }
  };

  #onKeyDown = (event: KeyboardEvent): void => {
    const { key } = event,
      [target] = event.composedPath(),
      modifier = event.altKey || event.ctrlKey || event.metaKey || event.shiftKey,
      onHandle = this.#isHandle(target);

    if (
      event.isComposing ||
      !(onHandle || (this.#session && (target === this.#grid.tbody || this.#isMovingCell(target))))
    ) {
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
        !this.#isMovingCell(active) &&
        !this.#isMovingHandle(active)
      ) {
        this.#leave();
      }
    });
  };

  #onPointerDown = (event: PointerEvent): void => {
    this.#simulatedPress = isSimulatedPress(event);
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

    if (session) {
      this.#end();
      this.#restore(session);
      this.#finish(session, { canceled: true, restoreFocus });
    }
  }

  #drop(restoreFocus = true): void {
    const session = this.#session,
      grid = this.#grid,
      dataSource = grid.dataSource,
      item = session && this.#getItem(session.item.id);

    if (!session || !item || !dataSource) {
      return;
    }

    const { live, mode, start, target } = session,
      // The row may not be there yet, if the application still has to move it
      location = !live && target ? this.#getLocation(target.item, target.position) : undefined;

    let proceeded = true;

    this.#end();

    if (mode === 'on-grid') {
      proceeded = grid.dropEvent.emit({ grid, item, position: 'on-grid' });
    } else if (target?.position === 'on-top') {
      proceeded = grid.dropEvent.emit({
        grid,
        item,
        relativeItem: target.item.data as unknown,
        position: 'on-top'
      });
    } else if (mode === 'on-top') {
      // There is no row to drop on
      proceeded = false;
    } else {
      if (target) {
        dataSource.reorder(item, target.item, target.position);
      }

      const relative = target ?? this.#getRelativeItem(item);

      if (relative && (target || this.#indexOf(item) !== start.index)) {
        proceeded = grid.dropEvent.emit({
          grid,
          item,
          relativeItem: relative.item.data as unknown,
          position: relative.position
        });
      } else {
        // The row is back where it started; also undo any change relative to filtered out rows
        this.#restore(session);
      }

      if (!proceeded) {
        this.#restore(session);
      }
    }

    this.#finish(session, { canceled: !proceeded, location, restoreFocus });
  }

  /** Stop listening, before anything else happens which could end the session again. */
  #end(): void {
    this.#session = undefined;
    // Don't scroll back to the row when the user is already somewhere else
    this.#focusRequest++;
    this.#observer.disconnect();
    this.#listeners?.abort();
    this.#listeners = undefined;
    this.#grid.tbody.classList.remove('drop-target');
  }

  #finish(
    { item: { id }, item }: Session,
    options: { canceled: boolean; location?: string; restoreFocus: boolean }
  ): void {
    const current = this.#getItem(id),
      location = (!options.canceled && options.location) || this.#getLocation(current) || '';

    this.#announce(
      options.canceled
        ? msg(str`Move canceled. ${location}`, { id: 'sl.grid.moveCanceled' })
        : msg(str`Row dropped. ${location}`, { id: 'sl.grid.rowDropped' })
    );

    this.#grid.requestUpdate();
    this.#grid.dragEndEvent.emit({ grid: this.#grid, item: current ?? item });

    if (options.restoreFocus) {
      void this.#reveal(id);
    }
  }

  #focusHandle(id: unknown): void {
    const handle = this.#getRow(id)?.querySelector<HTMLElement>('[part~="drag-handle-button"]'),
      cell = handle?.closest('td'),
      active = this.#activeElement,
      { ownerDocument, tbody } = this.#grid;

    // Never take the focus away from another element
    if (
      active
        ? active !== tbody && active !== handle && active !== cell
        : ownerDocument.activeElement !== ownerDocument.body
    ) {
      return;
    }

    if (cell && this.#session?.focusCell) {
      if (!cell.hasAttribute('tabindex')) {
        cell.tabIndex = -1;
        cell.addEventListener('blur', () => cell.removeAttribute('tabindex'), { once: true });
      }

      cell.focus({ preventScroll: true });
    } else if (handle) {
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

  /** Returns a description of the position of the item, or of the drop target next to it. */
  #getLocation(
    item?: ListDataSourceDataItem,
    position: DropTarget['position'] = 'on-top'
  ): string | undefined {
    const dataSource = this.#grid.dataSource;

    if (!item || !dataSource) {
      return undefined;
    }

    const moving = this.#session && this.#getItem(this.#session.item.id),
      members = item.group?.members;

    let extra = 0,
      offset = position === 'after' ? 2 : 1;

    if (position !== 'on-top' && moving) {
      if (!isSameGroup(moving, item)) {
        extra = 1;
      } else if (this.#indexOf(moving) < this.#indexOf(item)) {
        // The rows in between shift when the row leaves its current position
        offset--;
      }
    }

    if (item.group && members) {
      const group = item.group.label ?? String(item.group.id),
        // The members of a remote group are undefined until they are loaded
        row =
          members.findIndex(
            (member: ListDataSourceDataItem | undefined) => member?.id === item.id
          ) + offset,
        total = members.length + extra;

      return msg(str`${group}, position ${row} of ${total}`, { id: 'sl.grid.groupRowPosition' });
    }

    const page = dataSource.pagination ? dataSource.page * dataSource.pageSize : 0,
      row = page + this.#indexOf(item) + offset,
      total = (item.group ? dataSource.items.length : dataSource.size) + extra;

    return msg(str`Position ${row} of ${total}`, { id: 'sl.grid.rowPosition' });
  }

  /** Returns the target between the rows at `index - 1` and `index`, if the row can go there. */
  #getTargetBetween(
    item: ListDataSourceDataItem,
    index: number,
    mode: GridDraggableRows
  ): DropTarget | undefined {
    const { dataSource } = this.#grid,
      previous = dataSource!.items[index - 1],
      next = dataSource!.items[index];

    if (previous?.type === 'group' && dataSource!.isGroupCollapsed(previous.id)) {
      const last = previous.members?.at(-1);

      return isLoadedDataItem(last) ? { item: last, position: 'after', row: previous } : undefined;
    }

    const target: DropTarget | undefined = isLoadedDataItem(previous)
      ? { item: previous, position: 'after', row: previous }
      : isLoadedDataItem(next)
        ? { item: next, position: 'before', row: next }
        : undefined;

    if (!target) {
      return undefined;
    }

    const current = this.#indexOf(item),
      neighbors = [previous, next].filter(
        row => isLoadedDataItem(row) && isSameGroup(row, target.item)
      ) as ListDataSourceDataItem[],
      allowed = neighbors.some(
        ({ data }) =>
          !this.#isFixed(data) &&
          (mode === 'between' || [true, 'between'].includes(this.#grid.dropFilter?.(data) ?? true))
      ),
      isStart = (index > current ? index - 1 : index) === this.#session?.start.index,
      // Using a pointer, the row can always be dropped on the header of another group
      isEdgeOfOtherGroup =
        mode === 'between' && neighbors.length === 1 && !isSameGroup(target.item, item);

    return allowed || isStart || isEdgeOfOtherGroup ? target : undefined;
  }

  /**
   * Returns the next place to drop the row, `undefined` for its current place, or the current
   * target if there is no other place in that direction.
   */
  #getNextTarget(
    item: ListDataSourceDataItem,
    direction: -1 | 1,
    { mode, target }: Session
  ): DropTarget | undefined {
    const { dataSource, dropFilter } = this.#grid,
      items = dataSource!.items,
      current = this.#indexOf(item) * 2 + 1,
      offset = { before: -1, 'on-top': 0, after: 1 };

    // The rows are the odd steps, the places in between are the even steps
    let step = target ? this.#indexOf(target.row) * 2 + 1 + offset[target.position] : current;

    if (step === current) {
      step += direction;
    }

    for (step += direction; step >= 0 && step <= items.length * 2; step += direction) {
      const between = step % 2 === 0,
        row = items[(step - 1) / 2];

      if (Math.abs(step - current) <= 1) {
        if (mode === 'on-top') {
          continue;
        }

        return undefined;
      } else if (between) {
        const next = mode === 'on-top' ? undefined : this.#getTargetBetween(item, step / 2, mode);

        if (next) {
          return next;
        }
      } else if (row?.type === 'data') {
        if (!isLoadedDataItem(row)) {
          break;
        } else if (
          mode !== 'between' &&
          [true, 'on-top'].includes(dropFilter?.(row.data) ?? true)
        ) {
          return { item: row, position: 'on-top', row };
        }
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
    const items = this.#grid.dataSource?.items ?? [],
      { length } = items,
      isAt = (index: number): boolean =>
        isSameItem(
          Object.getOwnPropertyDescriptor(items, index)?.value as ListDataSourceItem | undefined,
          item
        );

    // Search outwards from the last item; the lookups while moving are for rows close together
    const start = Math.min(this.#lastIndex, Math.max(length - 1, 0));

    for (let distance = 0; distance < length; distance++) {
      for (const index of [start - distance, start + distance]) {
        if (index >= 0 && index < length && isAt(index)) {
          this.#lastIndex = index;

          return index;
        }
      }
    }

    return -1;
  }

  /** Whether the drag handle column doesn't allow the row of the given item to be dragged. */
  #isFixed(data: unknown): boolean {
    return this.#grid.renderRoot
      .querySelector<HTMLSlotElement>('slot:not([name])')!
      .assignedElements({ flatten: true })
      .flatMap(element => (element instanceof GridColumnGroup ? element.columns : [element]))
      .some(column => column instanceof GridDragHandleColumn && column.isFixed(data));
  }

  #isHandle(node?: EventTarget | null): node is HTMLElement {
    return (
      node instanceof HTMLElement &&
      node.part.contains('drag-handle-button') &&
      this.#grid.tbody.contains(node)
    );
  }

  #isMovingCell(node?: EventTarget | null): boolean {
    return (
      node instanceof HTMLTableCellElement &&
      this.#isMovingHandle(node.querySelector('[part~="drag-handle-button"]'))
    );
  }

  #isMovingHandle(node?: EventTarget | null): boolean {
    return (
      !!this.#session &&
      this.#isHandle(node) &&
      node.closest('tr') === this.#getRow(this.#session.item.id)
    );
  }

  /**
   * To move a row, Lit takes it out of the DOM and inserts it somewhere else. The focused row then
   * loses the focus, and screen readers read the handle again when it comes back, instead of the
   * new position. Move the rows around it instead, which gives the same result.
   */
  #keepFocusedRowInDOM(): void {
    const { tbody } = this.#grid,
      insert = (node: Node, reference: Node | null) =>
        Node.prototype.insertBefore.call(tbody, node, reference);

    tbody.insertBefore = <T extends Node>(node: T, reference: Node | null): T => {
      const active = this.#activeElement;

      if (node.parentNode !== tbody || !active || !node.contains(active)) {
        insert(node, reference);
      } else if (
        !reference ||
        node.compareDocumentPosition(reference) & Node.DOCUMENT_POSITION_FOLLOWING
      ) {
        while (node.nextSibling !== reference) {
          insert(node.nextSibling!, node);
        }
      } else if (reference !== node) {
        let previous: Node;

        do {
          previous = node.previousSibling!;
          insert(previous, node.nextSibling);
        } while (previous !== reference);
      }

      return node;
    };
  }

  /** The virtualizer can remove the focused row; put the focus back before the next key press. */
  #keepFocus(): void {
    if (this.#session) {
      this.#focusHandle(this.#session.item.id);
    }
  }

  /**
   * The focus moved elsewhere. The row stays where it is shown, but isn't dropped on a target which
   * the user didn't confirm.
   */
  #leave(): void {
    if (this.#session?.mode === 'between' && this.#session.live) {
      this.#session.target = undefined;
      this.#drop(false);
    } else {
      this.#cancel(false);
    }
  }

  #move(direction: -1 | 1): void {
    const session = this.#session,
      dataSource = this.#grid.dataSource,
      item = session && this.#getItem(session.item.id);

    if (!session || !item || !dataSource) {
      return;
    }

    if (session.mode !== 'on-grid') {
      const next = this.#getNextTarget(item, direction, session);

      if (session.live && next && isSameGroup(next.item, item)) {
        if (session.target) {
          // The row is still in its own group
          session.target = undefined;
        } else {
          const index = this.#indexOf(item),
            anchor = this.#getAnchor(item.id);

          dataSource.reorder(item, next.item, next.position as 'before' | 'after');

          if (this.#indexOf(item) === index) {
            if (dataSource.sort) {
              // The data source keeps showing the rows in the same order
              this.#restore({ item, start: anchor });
            } else {
              // The data source can't reorder; leave moving the row to the application
              session.live = false;
              session.target = next;
            }
          }
        }
      } else {
        session.target = next;
      }
    }

    this.#announce(this.#getMoveMessage(session));
    this.#grid.requestUpdate();
    void this.#reveal(item.id, session.target?.row);
  }

  #getMoveMessage({ item, mode, target }: Session): string {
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

    return this.#getLocation(this.#getItem(item.id)) ?? '';
  }

  #restore({ item, start }: { item: ListDataSourceDataItem; start: Anchor }): void {
    const { dataSource } = this.#grid,
      items = dataSource instanceof ArrayListDataSource ? dataSource.unfilteredItems : undefined,
      // The neighbor may have been removed in the meantime
      ifPresent = (anchor?: ListDataSourceItem) =>
        anchor && (items ? items.some(({ id }) => id === anchor.id) : this.#indexOf(anchor) !== -1)
          ? anchor
          : undefined;

    this.#grid.restoreItemPosition(item, ifPresent(start.before), ifPresent(start.after));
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
    const grid = this.#grid,
      { draggableRows: mode } = grid;

    if (!mode || this.#isFixed(item.data)) {
      return;
    }

    this.#session = {
      item,
      mode,
      live: mode === 'between',
      start: { ...this.#getAnchor(item.id), index: this.#indexOf(item) }
    };

    const listeners = new AbortController(),
      options = { capture: true, signal: listeners.signal };

    this.#listeners = listeners;
    grid.renderRoot.addEventListener('focusout', this.#onFocusOut, options);
    grid.ownerDocument.addEventListener(
      'pointerdown',
      event => {
        const onHandle = event.composedPath().some(node => this.#isMovingHandle(node));

        // The click that follows a simulated press on the handle drops the row
        if (!onHandle || !isSimulatedPress(event)) {
          this.#leave();
        }
      },
      options
    );
    this.#observer.observe(grid.tbody, { childList: true });
    this.#keepFocusedRowInDOM();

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
      if (this.#isMovingHandle(handle)) {
        this.#drop();

        return;
      }

      this.#leave();
    }

    const item = this.#grid.dataSource?.items[Number(handle.closest('tr')?.getAttribute('index'))];

    if (isLoadedDataItem(item)) {
      this.#start(item);
    }
  }
}
