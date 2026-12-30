import { type VirtualizerHostElement, virtualizerRef } from '@lit-labs/virtualizer/virtualize.js';
import { type ListDataSourceGroupItem } from '@sl-design-system/data-source';
import { type SlSelectEvent } from '@sl-design-system/shared/events.js';
import { type ReactiveController, html, nothing, render } from 'lit';
import { type GridColumns } from './columns.js';
import { GridDragHandleColumn } from './drag-handle-column.js';
import { type Grid } from './grid.js';
import { type GridGroupHeader } from './group-header.js';
import { type GridScrollSync } from './scroll-sync.js';
import { GridSelectionColumn } from './selection-column.js';

/** The child node indices leading from an element to a node inside it, across shadow roots. */
type FocusPath = Array<number | 'shadow'>;

/** Returns the path from the element to the focused element inside it, if any. */
const getFocusPath = (root: ShadowRoot | null, element: Element): FocusPath | undefined => {
  let active = root?.activeElement ?? null;

  while (active?.shadowRoot?.activeElement) {
    active = active.shadowRoot.activeElement;
  }

  const path: FocusPath = [];
  let node: Node | null = active;

  while (node && node !== element) {
    const parent: Node | null = node.parentNode;

    if (!parent) {
      return undefined;
    }

    path.unshift(Array.from(parent.childNodes).indexOf(node as ChildNode));

    if (parent instanceof ShadowRoot) {
      path.unshift('shadow');
      node = parent.host;
    } else {
      node = parent;
    }
  }

  return node === element ? path : undefined;
};

/** Focuses the element at the path returned by `getFocusPath()`. */
const restoreFocus = (element: Element, path: FocusPath): void => {
  let node: Node | null | undefined = element;

  for (const step of path) {
    node = step === 'shadow' ? (node as Element | undefined)?.shadowRoot : node?.childNodes[step];
  }

  if (node instanceof HTMLElement) {
    node.focus({ preventScroll: true });
  }
};

/**
 * Renders the headers of the groups, and keeps the header of the current group below the header of
 * the grid while the user scrolls through the rows in that group.
 */
// oxlint-disable-next-line typescript/no-explicit-any
export class GridGroups<T = any> implements ReactiveController {
  #columns: GridColumns<T>;

  /** Animation frame scheduled to update the sticky group. */
  #frame?: number;

  #grid: Grid<T>;

  /** Reuse each group's controls when moving between its virtualized row and the sticky header. */
  #headers = new WeakMap<ListDataSourceGroupItem<T>, GridGroupHeader>();

  #resizeObserver = new ResizeObserver(() => this.scheduleUpdate());

  /** The rendered sticky group, which is observed for size changes. */
  #scroller?: HTMLElement;

  /** Listeners for scroll containers outside of the grid. */
  #scrollListeners?: AbortController;

  #scrollSync: GridScrollSync;

  get #stickyHeader(): GridGroupHeader | null {
    return this.#grid.renderRoot.querySelector('.sticky-group-content sl-grid-group-header');
  }

  /** The index of the sticky group in the data source, or -1. */
  get stickyIndex(): number {
    const items = this.#grid.dataSource?.items ?? [],
      { stickyGroup } = this.#grid;

    // Reading an item of a lazy data source can request a page, so only look at the loaded items
    return stickyGroup
      ? Number(
          Object.keys(items).find(
            key => Object.getOwnPropertyDescriptor(items, key)?.value === stickyGroup
          ) ?? -1
        )
      : -1;
  }

  constructor(grid: Grid<T>, columns: GridColumns<T>, scrollSync: GridScrollSync) {
    this.#grid = grid;
    this.#columns = columns;
    this.#scrollSync = scrollSync;
    this.#grid.addController(this);
  }

  hostConnected(): void {
    const { signal } = (this.#scrollListeners = new AbortController()),
      options = { capture: true, signal },
      onScroll = () => this.scheduleUpdate();

    window.addEventListener('scroll', onScroll, options);

    // Scroll events don't leave the shadow root they are in
    let root = this.#grid.getRootNode();
    while (root instanceof ShadowRoot) {
      root.addEventListener('scroll', onScroll, options);
      root = root.host.getRootNode();
    }

    if (this.#grid.hasUpdated) {
      this.#resizeObserver.observe(this.#grid.thead);
      this.scheduleUpdate();
    }
  }

  hostDisconnected(): void {
    this.#resizeObserver.disconnect();
    this.#scrollListeners?.abort();
    this.#scroller = undefined;

    if (this.#frame !== undefined) {
      cancelAnimationFrame(this.#frame);
      this.#frame = undefined;
    }
  }

  hostUpdated(): void {
    if (!this.#grid.hasUpdated) {
      this.#resizeObserver.observe(this.#grid.thead);
    }
  }

  /** Whether the header of the given group is shown below the header of the grid. */
  isSticky(group: ListDataSourceGroupItem<T>): boolean {
    const { stickyGroup } = this.#grid;

    return !!stickyGroup && Object.is(stickyGroup.id, group.id);
  }

  renderHeader(group: ListDataSourceGroupItem<T>): GridGroupHeader {
    const { dataSource, renderOptions, shadowRoot } = this.#grid,
      { visible } = this.#columns,
      stickyColumns = visible.filter(col => col.sticky && col.stickyPosition === 'start');

    let header = this.#headers.get(group);

    if (!header) {
      header = shadowRoot!.createElement('sl-grid-group-header');
      header.addEventListener('sl-select', event => this.#onSelect(event, group));
      header.addEventListener('sl-toggle', () => void this.#onToggle(group));
      this.#headers.set(group, header);
    }

    header.collapsed = dataSource?.isGroupCollapsed(group.id);
    header.dragHandle = visible.some(col => col instanceof GridDragHandleColumn);
    header.groupLabel = group.label;
    header.selectable = visible.some(col => col instanceof GridSelectionColumn);
    header.selected = group.selected ?? 'none';

    if (stickyColumns.length) {
      const order = stickyColumns.at(-1)?.stickyOrder,
        inlineSize = this.#columns.getInlineSize(stickyColumns);

      header.className = `group-sticky-start-${order ?? (stickyColumns.length > 1 ? 'last' : 'first')}`;
      header.style.cssText = `--sl-grid-group-header-sticky-inline-size: ${inlineSize}px;`;
    } else {
      header.className = header.style.cssText = '';
    }

    render(
      this.#grid.groupHeaderRenderer?.(group) ??
        html`
          <span slot="group-heading">
            ${group.label} ${typeof group.count === 'number' ? `(${group.count})` : nothing}
          </span>
        `,
      header,
      { host: this.#grid, creationScope: renderOptions.creationScope }
    );

    return header;
  }

  scheduleUpdate(): void {
    if (this.#frame !== undefined || !this.#grid.isConnected || !this.#grid.hasUpdated) {
      return;
    }

    this.#frame = requestAnimationFrame(() => {
      this.#frame = undefined;
      this.#update();
    });
  }

  #onSelect(event: SlSelectEvent<boolean>, group: ListDataSourceGroupItem<T>): void {
    if (event.detail) {
      this.#grid.dataSource?.select(group);
    } else {
      this.#grid.dataSource?.deselect(group);
    }

    // Selection listeners may have replaced the data source
    this.#grid.dataSource?.update();
  }

  async #onToggle(group: ListDataSourceGroupItem<T>): Promise<void> {
    const { dataSource, stickyGroup, tbody } = this.#grid,
      { scrollLeft } = tbody,
      // The original row was removed by the virtualizer, so there is nothing to return to yet
      restoreRow = stickyGroup === group && !this.#findRow(group.id),
      header = restoreRow ? this.#stickyHeader : undefined,
      focusPath = header && getFocusPath(this.#grid.shadowRoot, header);

    dataSource?.toggleGroup(group.id);
    dataSource?.update();

    if (!restoreRow || !dataSource?.isGroupCollapsed(group.id)) {
      return;
    }

    const isCurrent = () => this.#grid.isConnected && this.#grid.dataSource === dataSource,
      virtualizer = (tbody as VirtualizerHostElement)[virtualizerRef],
      options: ScrollIntoViewOptions = { behavior: 'instant', block: 'center', inline: 'nearest' };

    await this.#grid.updateComplete;
    if (!isCurrent()) {
      return;
    }

    try {
      await virtualizer?.layoutComplete;
      if (!isCurrent()) {
        return;
      }

      if (!this.#findRow(group.id)) {
        const { items } = dataSource;
        let index = 0;

        // Skip group members so locating a remote group does not fetch preceding pages.
        while (index < items.length && items[index] !== group) {
          const candidate = items[index];
          index +=
            candidate.type === 'group' && !dataSource.isGroupCollapsed(candidate.id)
              ? 1 + (candidate.members?.length ?? 0)
              : 1;
        }

        if (index === items.length) {
          return;
        }

        virtualizer?.element(index)?.scrollIntoView(options);
        await virtualizer?.layoutComplete;
      }
    } catch (error) {
      // Disconnecting the virtualizer rejects its pending layout promise.
      if (isCurrent()) throw error;
      return;
    }

    if (!isCurrent() || !dataSource.isGroupCollapsed(group.id)) {
      return;
    }

    // The virtualizer renders the row; native scrolling also reaches outer scroll containers.
    this.#findRow(group.id)?.scrollIntoView(options);
    tbody.scrollLeft = scrollLeft;
    this.#scrollSync.update();

    if (header && focusPath) {
      await header.updateComplete;
      restoreFocus(header, focusPath);
    }
  }

  #findRow(id: unknown): HTMLTableRowElement | undefined {
    const { dataSource, tbody } = this.#grid;

    return Array.from(tbody.querySelectorAll<HTMLTableRowElement>('tr[part~="group"]')).find(row =>
      Object.is(dataSource?.items[Number(row.getAttribute('index'))]?.id, id)
    );
  }

  #findRowHeader(id: unknown): GridGroupHeader | null | undefined {
    return this.#findRow(id)?.querySelector<GridGroupHeader>('sl-grid-group-header');
  }

  #setStickyGroup(group: ListDataSourceGroupItem<T> | undefined): void {
    const { shadowRoot, stickyGroup: previous, style } = this.#grid;

    if (previous === group) {
      return;
    }

    const source = previous ? this.#stickyHeader : this.#findRowHeader(group?.id),
      sameGroup = !!previous && !!group && Object.is(previous.id, group.id),
      focusPath = !sameGroup && source ? getFocusPath(shadowRoot, source) : undefined;

    if (!sameGroup && group) {
      const row = this.#findRow(group.id);

      if (row) {
        // Preserve the original row's height before its header moves into the overlay.
        style.setProperty('--_sticky-group-row-height', `${row.getBoundingClientRect().height}px`);
      }
    }

    this.#grid.stickyGroup = group;

    // Moving the retained header can lose focus; restore it once the grid and header have rendered.
    void this.#grid.updateComplete.then(async () => {
      if (focusPath && this.#grid.stickyGroup === group) {
        const target = previous ? this.#findRowHeader(previous.id) : this.#stickyHeader;

        if (target) {
          await target.updateComplete;
          restoreFocus(target, focusPath);
        }
      }

      this.scheduleUpdate();
    });
  }

  /**
   * Tracks the group crossing the bottom of the sticky grid header. The overlay keeps its header
   * available even when the virtualizer removes the original row.
   */
  #update(): void {
    const { dataSource, renderRoot, style, tbody, thead } = this.#grid,
      headerRect = thead.getBoundingClientRect(),
      headerInset = parseFloat(getComputedStyle(thead).insetBlockStart),
      boundary = headerRect.bottom,
      rows = Array.from(tbody.querySelectorAll<HTMLTableRowElement>('tr[index]'), row => ({
        row,
        rect: row.getBoundingClientRect()
      })),
      activeRow = rows.find(({ rect }) => rect.top <= boundary && rect.bottom > boundary),
      item = activeRow && dataSource?.items[Number(activeRow.row.getAttribute('index'))];

    let group = item?.type === 'group' ? item : item?.group;

    // A group header at the boundary is already visible in its original row.
    // Collapsed groups have no member rows for a sticky header to accompany.
    if (
      (item?.type === 'group' && activeRow?.rect.top === boundary) ||
      (group && dataSource?.isGroupCollapsed(group.id))
    ) {
      group = undefined;
    }

    style.setProperty(
      '--_sticky-grid-header-height',
      `${headerRect.height + (Number.isFinite(headerInset) ? headerInset : 0)}px`
    );

    this.#setStickyGroup(group);

    const scroller = renderRoot.querySelector<HTMLElement>('.sticky-group-scroller'),
      content = renderRoot.querySelector<HTMLElement>('.sticky-group-content'),
      next = rows.find(({ row, rect }) => row.part.contains('group') && rect.top > boundary);

    if (this.#scroller !== scroller) {
      if (this.#scroller) {
        this.#resizeObserver.unobserve(this.#scroller);
      }

      this.#scroller = scroller ?? undefined;

      if (scroller) {
        this.#resizeObserver.observe(scroller);
      }
    }

    if (!scroller || !content || !group) {
      return;
    }

    scroller.scrollLeft = tbody.scrollLeft;

    // Move the current header upward only when the next group starts overlapping it.
    const height = scroller.offsetHeight,
      offset = next ? Math.min(0, next.rect.top - boundary - height) : 0;

    style.setProperty('--_sticky-group-row-height', `${height}px`);
    content.style.translate = `0 ${offset}px`;
  }
}
