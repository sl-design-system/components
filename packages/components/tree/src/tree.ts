import { msg, str } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Icon } from '@sl-design-system/icon';
import { type EventEmitter, event } from '@sl-design-system/shared';
import { type SlChangeEvent, type SlSelectEvent } from '@sl-design-system/shared/events.js';
import { ariaNotify } from '@sl-design-system/shared/helpers/aria-notify.js';
import { ObserveAttributesMixin } from '@sl-design-system/shared/mixins/observe-attributes.js';
import { Skeleton } from '@sl-design-system/skeleton';
import { Spinner } from '@sl-design-system/spinner';
import { VirtualizerController } from '@sl-design-system/virtual-list';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html,
  nothing
} from 'lit';
import { property, query } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import { type RefOrCallback, ref } from 'lit/directives/ref.js';
import { repeat } from 'lit/directives/repeat.js';
import { TreeDataSource, type TreeDataSourceNode } from './tree-data-source.js';
import { TreeNode } from './tree-node.js';
import styles from './tree.css' with { type: 'css' };

declare global {
  interface HTMLElementTagNameMap {
    'sl-tree': Tree;
  }
}

// oxlint-disable-next-line typescript/no-explicit-any
export type TreeItemRenderer<T = any> = (item: TreeDataSourceNode<T>) => TemplateResult | undefined;

/**
 * How long the tree collects loading changes before it announces them, so that nodes that start or
 * finish loading together share a single announcement.
 */
const LOADING_ANNOUNCEMENT_DELAY = 100;

/** How many frames the tree waits for a row to be rendered before it gives up focusing it. */
const FOCUS_ATTEMPTS = 10;

/** How many frames in a row a row must keep focus before the tree stops watching it. */
const FOCUS_STABLE_FRAMES = 2;

/** Rows that stand in for children that are still loading. */
// oxlint-disable-next-line typescript/no-explicit-any
const isLoadingRow = (item?: TreeDataSourceNode<any>): boolean =>
  item?.type === 'placeholder' || item?.type === 'skeleton';

/** A tree component. Use this if you have hierarchical data that you want to visualize. */
// oxlint-disable-next-line typescript/no-explicit-any
export class Tree<T = any> extends ObserveAttributesMixin(ScopedElementsMixin(LitElement), [
  'aria-describedby',
  'aria-label',
  'aria-labelledby'
]) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-icon': Icon,
      'sl-skeleton': Skeleton,
      'sl-spinner': Spinner,
      'sl-tree-node': TreeNode
    };
  }

  /** @internal */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true
  };

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** Timer for the next loading announcement. */
  #announceTimer?: ReturnType<typeof setTimeout>;

  /** The data model for the tree. */
  #dataSource?: TreeDataSource<T>;

  /**
   * The node that has the roving tabindex. This is tracked by node instead of by index, because the
   * index of a node changes when children above it finish loading.
   */
  #focusedNode?: TreeDataSourceNode<T>;

  /** Identifies the latest request to focus a row, so earlier requests can stop. */
  #focusRequest = 0;

  /** The node whose row should get focus once it is rendered. */
  #nodeToFocus?: TreeDataSourceNode<T>;

  /** The index of the row with the roving tabindex at the last update. */
  #lastFocusedIndex?: number;

  /** Expanded nodes whose children were loading at the last update. */
  #loadingNodes = new Set<TreeDataSourceNode<T>>();

  /** Nodes that finished loading their children since the last announcement. */
  #loadingFinished = new Set<TreeDataSourceNode<T>>();

  /** Nodes that started loading their children since the last announcement. */
  #loadingStarted = new Set<TreeDataSourceNode<T>>();

  /** The number of rows exposed to assistive technology; loading rows are hidden. */
  #rowCount = 0;

  /** The `aria-rowindex` of each item, or undefined for loading rows. */
  #rowIndices: Array<number | undefined> = [];

  /** The items that `#rowCount` and `#rowIndices` were calculated for. */
  #rowIndicesItems?: Array<TreeDataSourceNode<T>>;

  /** Manages the virtual list of tree nodes. */
  #virtualizer = new VirtualizerController(this, {
    count: this.dataSource?.items.length ?? 0,
    estimateSize: () => 32, // this doesn't need to be exact
    gap: 2, // var(--sl-size-025)
    overscan: 3, // render a few extra nodes outside of the viewport
    getItemKey: (index: number): number | string => {
      return this.dataSource?.items?.at(index)?.id?.toString() ?? index;
    }
  });

  get dataSource() {
    return this.#dataSource;
  }

  /**
   * The model for the tree.
   *
   * @type {TreeDataSource<T> | undefined}
   */
  @property({ attribute: false })
  set dataSource(dataSource: TreeDataSource<T> | undefined) {
    if (this.#dataSource) {
      this.#dataSource.removeEventListener('sl-update', this.#onUpdate);
      this.#dataSource.removeEventListener('sl-selection-change', this.#onSelectionChange);
    }

    this.#dataSource = dataSource;
    this.#focusedNode = undefined;
    this.#resetLoading();
    this.#dataSource?.addEventListener('sl-update', this.#onUpdate);
    this.#dataSource?.addEventListener('sl-selection-change', this.#onSelectionChange);
    this.#dataSource?.update();
  }

  /** Hides the indentation guides when set. */
  @property({ type: Boolean, attribute: 'hide-guides' }) hideGuides?: boolean;

  /** Custom renderer function for tree items. */
  @property({ attribute: false }) renderer?: TreeItemRenderer<T>;

  /**
   * The custom elements used for rendering this tree. If you are using a custom renderer to render
   * the tree nodes, any custom elements you use in the renderer need to be specified via this
   * property. Otherwise those custom elements will not initialize, since the tree uses a Scoped
   * Custom Element Registry.
   */
  @property({ attribute: false }) scopedElements?: Record<string, typeof HTMLElement>;

  /** @internal Emits when the user selects a tree node. */
  @event({ name: 'sl-select' }) selectEvent!: EventEmitter<SlSelectEvent<TreeDataSourceNode<T>>>;

  /** @internal */
  @query('[part="wrapper"]') wrapper!: HTMLElement;

  override connectedCallback(): void {
    super.connectedCallback();

    const selected = this.dataSource?.items.find(item => item.selected);
    if (selected) {
      this.#focusedNode = selected;
    }
  }

  override disconnectedCallback(): void {
    this.#resetLoading();

    super.disconnectedCallback();
  }

  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    this.setAttributesTarget(this.wrapper);
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (changes.has('dataSource')) {
      if (this.dataSource?.multiple) {
        this.wrapper?.setAttribute('aria-multiselectable', 'true');
      } else {
        this.wrapper?.setAttribute('aria-multiselectable', 'false');
      }
    }

    this.#lastFocusedIndex = this.#focusedIndex();
    this.#updateRowIndices(this.dataSource?.items ?? []);

    if (changes.has('scopedElements') && this.scopedElements) {
      for (const [tagName, klass] of Object.entries(this.scopedElements)) {
        if (!this.registry?.get(tagName)) {
          this.registry?.define(tagName, klass);
        }
      }
    }
  }

  override render(): TemplateResult {
    const items = this.dataSource?.items ?? [],
      focusedIndex = this.#focusedIndex(),
      rootIds = this.dataSource?.nodes.map(child => String(child.id)).join(' '),
      virtualizer = this.#virtualizer.instance,
      virtualItems = virtualizer.getVirtualItems();

    // Use role `treegrid` instead of `tree`; treegrid is a better
    // match for accessibility due to the use of Virtualizer: we can't
    // use a group role to wrap the children of a tree node, because
    // that would mess up the virtualization.
    return html`
      <div
        aria-colcount="1"
        aria-rowcount=${this.#rowCount}
        aria-controls=${ifDefined(rootIds)}
        aria-owns=${ifDefined(rootIds)}
        @focusin=${this.#onFocusin}
        part="wrapper"
        role="treegrid"
        style="block-size: ${virtualizer.getTotalSize()}px">
        <div
          class="starter"
          style="translate: 0px ${
            (virtualItems[0]?.start ?? 0) - (virtualizer.options.scrollMargin ?? 0)
          }px">
          ${repeat(
            virtualItems,
            virtualItem => virtualItem.key,
            virtualItem => {
              const item = items[virtualItem.index],
                icon = item.expanded ? item.expandedIcon : item.icon;

              let tabIndex: string | undefined;
              if (!isLoadingRow(item)) {
                tabIndex = virtualItem.index === focusedIndex ? '0' : '-1';
              }

              /**
               * Aria-label is added to improve a11y for Safari and VO - without it the content of
               * each row is not being read. Maybe we will be able to use in the future:
               * ariaControlsElements and/or ariaOwnsElements instead of aria-owns and
               * aria-controls. Aria-owns and aria-controls are not working properly with shadow DOM
               * boundary, in the future we will need to add ariaControlsElements and
               * ariaOwnsElements to sl-tree-node (for the gridcell inside).
               */
              return html`
                <sl-tree-node
                  @sl-change=${(event: SlChangeEvent<boolean>) => this.#onChange(event, item)}
                  @sl-select=${this.#onSelect}
                  @sl-toggle=${() => this.#onToggle(item)}
                  @keydown=${this.#onKeydown}
                  data-index=${virtualItem.index}
                  ${
                    ref(
                      virtualizer.measureElement as RefOrCallback<Element>
                    ) /* must be *after* data-index */
                  }
                  ?disabled=${item.disabled}
                  ?expandable=${item.expandable}
                  ?expanded=${item.expanded}
                  ?indeterminate=${item.indeterminate}
                  ?last-node-in-level=${item.lastNodeInLevel}
                  ?multiple=${this.dataSource?.multiple}
                  ?selectable=${item.selectable}
                  ?selected=${item.selected}
                  .level=${item.level}
                  .levelGuides=${this.hideGuides ? undefined : item.levelGuides}
                  .node=${item}
                  .type=${item.type}
                  aria-controls=${ifDefined(
                    item.children?.map(child => String(child.id)).join(' ')
                  )}
                  aria-description=${ifDefined(item.description || undefined)}
                  aria-label=${item.label}
                  aria-level=${item.level + 1}
                  aria-owns=${ifDefined(item.children?.map(child => String(child.id)).join(' '))}
                  aria-posinset=${
                    item.parent?.children
                      ? (item.parent.children?.indexOf(item) ?? -1) + 1
                      : (this.dataSource?.nodes.indexOf(item) ?? -1) + 1
                  }
                  aria-rowindex=${ifDefined(this.#rowIndices[virtualItem.index])}
                  aria-setsize=${ifDefined(
                    item.parent ? item.parent.children?.length : this.dataSource?.size
                  )}
                  id=${item.id}
                  tabindex=${ifDefined(tabIndex)}>
                  ${
                    this.renderer?.(item) ??
                    html`
                      ${icon ? html`<sl-icon size="sm" .name=${icon}></sl-icon>` : nothing}
                      <span>${item.label}</span>
                    `
                  }
                </sl-tree-node>
              `;
            }
          )}
        </div>
      </div>
    `;
  }

  #onChange(event: SlChangeEvent<boolean>, node: TreeDataSourceNode<T>): void {
    if (event.detail) {
      this.dataSource?.select(node);
    } else {
      this.dataSource?.deselect(node);
    }

    this.selectEvent.emit(node);
  }

  /**
   * Keeps the roving tabindex on the row that has focus, also when it got focus another way than
   * the keyboard, such as a click.
   */
  #onFocusin(event: FocusEvent): void {
    const row = (event.target as Element).closest<TreeNode<T>>('sl-tree-node');

    if (row?.node && !isLoadingRow(row.node) && row.node !== this.#focusedNode) {
      this.#focusedNode = row.node;
      this.requestUpdate();
    }
  }

  #onKeydown(event: KeyboardEvent): void {
    const target = event.currentTarget as TreeNode<T>;

    // Expands all siblings that are at the same level as the current node.
    // See https://www.w3.org/WAI/ARIA/apg/patterns/treeview/#keyboardinteraction
    if (event.key === '*') {
      event.preventDefault();

      const treeNode = target.node as TreeDataSourceNode<T>,
        siblings = treeNode.parent?.children ?? this.dataSource?.items;

      if (Array.isArray(siblings)) {
        siblings
          .filter(sibling => sibling !== treeNode && sibling.expandable)
          .forEach(sibling => this.dataSource?.expand(sibling, false));
      }

      this.dataSource?.update();
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();

      const index = this.#nextFocusableIndex(
        parseInt(target.dataset['index'] ?? '0'),
        event.key === 'ArrowDown' ? 1 : -1
      );

      if (index !== undefined) {
        this.#scrollAndFocusNode(index);
      }
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();

      // Start from the other end, so the search wraps around to the first or last row
      const count = this.dataSource?.items.length ?? 0,
        index =
          event.key === 'Home'
            ? this.#nextFocusableIndex(count - 1, 1)
            : this.#nextFocusableIndex(0, -1);

      if (index !== undefined) {
        this.#scrollAndFocusNode(index);
      }
    } else if (event.key === 'ArrowLeft' && !target.expanded) {
      event.preventDefault();

      const index = target.node?.parent ? this.dataSource?.items.indexOf(target.node.parent) : -1;
      if (index !== undefined && index !== -1) {
        this.#scrollAndFocusNode(index);
      }
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();

      // Don't move into the children while they are still loading
      const index = parseInt(target.dataset['index'] ?? '0') + 1,
        next = this.dataSource?.items[index];

      if (next && !isLoadingRow(next) && next.level > target.level) {
        this.#scrollAndFocusNode(index);
      }
    }
  }

  #onSelect(event: SlSelectEvent<TreeDataSourceNode<T>>): void {
    event.preventDefault();
    event.stopPropagation();

    this.#scrollAndFocusNode(this.dataSource?.items.indexOf(event.detail) ?? 0);

    this.dataSource?.select(event.detail);
    this.selectEvent.emit(event.detail);
  }

  #onSelectionChange = (): void => {
    this.requestUpdate();
  };

  #onToggle(node: TreeDataSourceNode<T>): void {
    this.dataSource?.toggle(node);
  }

  #onUpdate = (): void => {
    const items = this.dataSource?.items ?? [],
      active = this.shadowRoot?.activeElement,
      rowHasFocus =
        (active instanceof TreeNode && active.node === this.#focusedNode) ||
        // The row may already have lost focus to an earlier update that moved it out of view
        (!!this.#nodeToFocus && this.#nodeToFocus === this.#focusedNode);

    this.#virtualizer.updateOptions({ count: items.length });

    // When the focused node is no longer visible (for example because its parent collapsed),
    // move the roving tabindex to the nearest visible ancestor.
    let focusedNode = this.#focusedNode;
    while (focusedNode && !items.includes(focusedNode)) {
      focusedNode = focusedNode.parent;
    }
    this.#focusedNode = focusedNode;

    this.#trackLoading(items);
    this.requestUpdate();

    // When children above the focused row finish loading, the row moves down. Scroll it into
    // view again, so the virtualizer keeps it rendered and the row keeps focus.
    const index = this.#focusedIndex();
    if (rowHasFocus && index !== this.#lastFocusedIndex && index !== undefined) {
      this.#scrollAndFocusNode(index);
    }
  };

  #announceLoading = (): void => {
    this.#announceTimer = undefined;

    const started = Array.from(this.#loadingStarted, node => node.label),
      finished = Array.from(this.#loadingFinished, node => node.label);

    this.#loadingStarted.clear();
    this.#loadingFinished.clear();

    if (started.length) {
      const names = this.#formatList(started);

      ariaNotify(msg(str`${names} items are being loaded`, { id: 'sl.tree.loadingStarted' }));
    }

    if (finished.length) {
      const names = this.#formatList(finished);

      ariaNotify(msg(str`${names} item loading finished`, { id: 'sl.tree.loadingFinished' }));
    }
  };

  /** Returns the index of the row with the roving tabindex. */
  #focusedIndex(): number | undefined {
    const items = this.dataSource?.items ?? [];

    if (this.#focusedNode) {
      const index = items.indexOf(this.#focusedNode);
      if (index !== -1) {
        return index;
      }
    }

    const index = items.findIndex(item => !isLoadingRow(item));

    return index === -1 ? undefined : index;
  }

  #formatList(names: string[]): string {
    try {
      return new Intl.ListFormat(document.documentElement.lang || undefined, {
        type: 'conjunction'
      }).format(names);
    } catch {
      return names.join(', ');
    }
  }

  /**
   * Returns the index of the next row in the given direction that can receive focus, wrapping
   * around at either end. Rows for children that are still loading are skipped.
   */
  #nextFocusableIndex(from: number, direction: 1 | -1): number | undefined {
    const items = this.dataSource?.items ?? [],
      count = items.length;

    for (let step = 1; step <= count; step++) {
      const index = (((from + step * direction) % count) + count) % count;

      if (!isLoadingRow(items[index])) {
        return index;
      }
    }

    return undefined;
  }

  #resetLoading(): void {
    clearTimeout(this.#announceTimer);

    this.#announceTimer = undefined;
    this.#loadingNodes.clear();
    this.#loadingStarted.clear();
    this.#loadingFinished.clear();
  }

  #scrollAndFocusNode(index: number): void {
    this.#virtualizer.instance.scrollToIndex(index);

    const focusedIndex = this.#focusedIndex(),
      currentlyFocusedNode = this.renderRoot.querySelector<HTMLElement>(
        `[data-index="${focusedIndex}"]`
      );

    if (currentlyFocusedNode && focusedIndex !== index) {
      currentlyFocusedNode.tabIndex = -1;
    }

    const node = this.dataSource?.items[index];
    if (node) {
      this.#nodeToFocus = node;
      this.#focusWhenRendered(node, ++this.#focusRequest, FOCUS_ATTEMPTS);
    }
  }

  /**
   * Focuses the row of the given node once the virtualizer has rendered it. The virtualizer can
   * take a few frames to settle after rows were added (it first renders the new rows, then measures
   * them and trims the rendered range), so this keeps checking until the row stayed focused for
   * `FOCUS_STABLE_FRAMES` frames, or it runs out of attempts.
   */
  #focusWhenRendered(
    node: TreeDataSourceNode<T>,
    request: number,
    attempts: number,
    focusedFrames = 0
  ): void {
    requestAnimationFrame(() => {
      // A later request took over
      if (request !== this.#focusRequest) {
        return;
      }

      // Don't take focus back when the user moved it out of the tree in the meantime
      const active = document.activeElement;
      if (active && active !== document.body && !this.matches(':focus-within')) {
        this.#nodeToFocus = undefined;
        return;
      }

      // Look the row up by node: its index changes when rows above it are added or removed
      const index = this.dataSource?.items.indexOf(node) ?? -1,
        row = this.renderRoot.querySelector<TreeNode<T>>(`[data-index="${index}"]`);

      if (index === -1) {
        this.#nodeToFocus = undefined;
        return;
      }

      if (row?.node === node) {
        if (this.shadowRoot?.activeElement !== row) {
          row.tabIndex = 0;
          row.focus();
        }

        this.#focusedNode = node;
        focusedFrames++;
      } else {
        this.#virtualizer.instance.scrollToIndex(index);
        focusedFrames = 0;
      }

      if (focusedFrames >= FOCUS_STABLE_FRAMES || attempts <= 1) {
        this.#nodeToFocus = undefined;
      } else {
        this.#focusWhenRendered(node, request, attempts - 1, focusedFrames);
      }
    });
  }

  /**
   * Compares the expanded nodes whose children are loading with the previous update, and queues an
   * announcement for the nodes that started or finished loading.
   */
  #trackLoading(items: Array<TreeDataSourceNode<T>>): void {
    const loading = new Set(items.filter(item => item.expanded && !!item.childrenLoading));

    for (const node of loading) {
      if (!this.#loadingNodes.has(node)) {
        this.#loadingStarted.add(node);
      }
    }

    for (const node of this.#loadingNodes) {
      // A node that was collapsed while loading has not finished; say nothing about it.
      if (!loading.has(node) && !node.childrenLoading) {
        if (this.#loadingStarted.has(node)) {
          // Started and finished before anything was announced, so there is nothing to report
          this.#loadingStarted.delete(node);
        } else {
          this.#loadingFinished.add(node);
        }
      }
    }

    this.#loadingNodes = loading;

    if ((this.#loadingStarted.size || this.#loadingFinished.size) && !this.#announceTimer) {
      this.#announceTimer = setTimeout(this.#announceLoading, LOADING_ANNOUNCEMENT_DELAY);
    }
  }

  /** Numbers the rows for assistive technology, leaving out the hidden loading rows. */
  #updateRowIndices(items: Array<TreeDataSourceNode<T>>): void {
    if (items === this.#rowIndicesItems) {
      return;
    }

    let rowIndex = 0;

    this.#rowIndices = items.map(item => (isLoadingRow(item) ? undefined : ++rowIndex));
    this.#rowCount = rowIndex;
    this.#rowIndicesItems = items;
  }
}
