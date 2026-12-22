import { type DataSourceFilter, type DataSourceSort } from './data-source.js';
import {
  ListDataSource,
  type ListDataSourceDataItem,
  type ListDataSourceGroupItem,
  type ListDataSourceItem,
  type ListDataSourceItemBase,
  type ListDataSourceMapping,
  type ListDataSourceOptions,
  ListDataSourcePlaceholder,
  isListDataSourceDataItem,
  isListDataSourceGroupItem
} from './list-data-source.js';

// oxlint-disable-next-line typescript/no-explicit-any
export interface FetchListDataSourceCallbackOptions<T = any> {
  filters?: Array<DataSourceFilter<T>>;
  group: FetchListDataSourceGroupItem<T>['id'];
  page: number;
  pageSize: number;
  sort?: DataSourceSort<T>;
  [key: string]: unknown;
}

export interface FetchListDataSourceCallbackResult<T> {
  items: T[];

  /**
   * Optional raw totals for the grand totals row of a grid, for all the items matching the active
   * filters (not just the fetched page). Use the same shape as `GridGrandTotals` in the grid
   * package: `{ [path]: { evaluated, sum, nonEmpty, trueCount, totalRecords } }`. Provide raw
   * values, not formatted strings, so the format can be changed without fetching again.
   *
   * Return the totals with every response. A response without `grandTotals` clears the totals, so
   * the grid shows a dash instead of totals for a previous query.
   */
  grandTotals?: Record<string, unknown>;

  totalItems?: number;
}

export type FetchListDataSourceCallback<T> = (
  options: FetchListDataSourceCallbackOptions<T>
) => Promise<FetchListDataSourceCallbackResult<T>>;

export type FetchListDataSourcePlaceholder<T> = (n: number) => T;

// oxlint-disable-next-line typescript/no-explicit-any
export interface FetchListDataSourceGroupItem<T = any> extends ListDataSourceGroupItem<T> {
  /** The pages that have been fetched for this group. */
  pages: Record<number, Promise<void> | undefined>;

  /** The start index of the group. */
  startIndex?: number;
}

export interface FetchListDataSourceOptions<T> extends ListDataSourceOptions<T> {
  /**
   * The function to call to fetch the data. This function should return a promise that resolves to
   * an object containing the items and the total number of items.
   */
  fetchPage: FetchListDataSourceCallback<T>;

  /**
   * An explicit array of groups. Use this when you initially only want to show the groups. The
   * groups can be collapsed by default. When the user expands a group, the items can then be loaded
   * on demand.
   */
  groups?: Array<Partial<ListDataSourceGroupItem> & { collapsed?: boolean }>;

  /** The number of items to fetch per page. */
  pageSize: number;

  /** Callback for customizing the placeholder value for the given index. */
  placeholder?: FetchListDataSourcePlaceholder<T>;

  /**
   * The total number of items in the data source. If not provided, the data source will use the
   * total number of items returned by the fetch function. This is useful when the data source is
   * paginated and the total number of items is not known in advance.
   */
  size?: number;
}

// oxlint-disable-next-line typescript/no-explicit-any
export type FetchListDataSourceEvent<T = any> = CustomEvent<FetchListDataSourceCallbackOptions<T>>;

export class FetchListDataSourceError extends Error {
  constructor(
    message: string,
    public response: Response
  ) {
    super(message);
  }
}

/** Symbol used as a placeholder for items that are being loaded. */
export const FetchListDataSourcePlaceholder = Symbol('FetchListDataSourcePlaceholder');

/** Symbol used as the ID for the dummy group when no groups are provided */
const FetchListDataSourceDummyGroup = Symbol('FetchListDataSourceDummyGroup');

interface PendingFetch<T> {
  callback: FetchListDataSourceCallback<T>;
  key: readonly unknown[];
  promise: Promise<void>;
}

// oxlint-disable-next-line typescript/no-explicit-any
export class FetchListDataSource<T = any> extends ListDataSource<T> {
  /** The default size of the item collection if not explicitly set. */
  static defaultSize = 10;

  /** The groups within the data source. */
  #groups: Map<unknown, FetchListDataSourceGroupItem<T>>;

  /** Array containing all the loaded items. */
  #items: Array<ListDataSourceItem<T>> = [];

  /** The mapping from the source items to the ListDataSourceItem. */
  #mapping: ListDataSourceMapping<T>;

  /** Proxy of the items array. */
  #proxy: Array<ListDataSourceItem<T>> = [];

  /** In-flight requests that can be reused while their fetch options remain unchanged. */
  #pending = new WeakMap<FetchListDataSourceGroupItem<T>, Map<number, PendingFetch<T>>>();

  /** Whether the unfiltered total is known rather than an estimate. */
  #totalSizeKnown: boolean;

  /** Known unfiltered totals for individual groups. Filtered responses do not update these. */
  #unfilteredGroupSizes = new Map<unknown, number>();

  /** Minimum group sizes established by fetched rows, independent of active filters. */
  #groupSizeLowerBounds = new Map<unknown, number>();

  /**
   * Ids of the groups the user explicitly deselected while "select all" is active. Unlike the group
   * marker, which is also set when a single row of the group is deselected, this tells that rows
   * arriving later for the group should be deselected as well.
   */
  #deselectedGroups = new Set<unknown>();

  /**
   * Ids of the groups the user explicitly selected. A group can also look selected because all of
   * its loaded rows were selected one by one; rows that arrive later are only selected for groups
   * in this set.
   */
  #selectedGroups = new Set<unknown>();

  /**
   * Ids of the rows that were selected again, per explicitly deselected group, while "select all"
   * is active. Rows arriving (again) for such a group are deselected, except for these rows.
   */
  #reselectedRows = new Map<unknown, Set<unknown>>();

  /**
   * Ids of the rows the user deselected, per explicitly selected group. Rows arriving later for
   * such a group are selected, except for these rows.
   */
  #deselectedRows = new Map<unknown, Set<unknown>>();

  /** The total number of items in the data source. */
  #totalSize: number;

  /** The raw totals for the grand totals row, as returned by the latest fetch. */
  #grandTotals?: Record<string, unknown>;

  /** The key of the fetch callback and dataset options for the current `#grandTotals`. */
  #grandTotalsKey?: readonly unknown[];

  /** The callback for retrieving data. */
  fetchPage: FetchListDataSourceCallback<T>;

  /** Returns placeholder data for items not yet loaded. */
  placeholder: FetchListDataSourcePlaceholder<T> = () => FetchListDataSourcePlaceholder as T;

  get items() {
    return this.#proxy;
  }

  get size(): number {
    return Array.from(this.#groups.values()).reduce((acc, group) => acc + (group.size ?? 0), 0);
  }

  override get grandTotals(): Record<string, unknown> | undefined {
    return this.#grandTotals;
  }

  get totalSize(): number {
    return this.#totalSize;
  }

  protected override get selectionSize(): number | undefined {
    return this.#totalSizeKnown ? this.totalSize : undefined;
  }

  constructor(options: FetchListDataSourceOptions<T>) {
    super(options);

    if (options.groups) {
      this.#groups = new Map(
        options.groups.map(group => [
          group.id,
          {
            ...group,
            id: group.id ?? group,
            type: 'group',
            members: Array.from({
              length: group.size ?? FetchListDataSource.defaultSize
            }),
            pages: {}
          }
        ])
      );

      // Initialize collapsed state from options
      for (const group of options.groups) {
        if (group.collapsed ?? true) {
          this.collapseGroup(group.id ?? group);
        }
      }
    } else {
      // Create a dummy group for managing the pages when no groups are provided
      this.#groups = new Map([
        [
          FetchListDataSourceDummyGroup,
          {
            id: FetchListDataSourceDummyGroup,
            type: 'group',
            members: Array.from({
              length: options.size ?? FetchListDataSource.defaultSize
            }),
            pages: {},
            size: options.size ?? FetchListDataSource.defaultSize
          }
        ]
      ]);
    }

    this.#mapping = {
      getGroupId: options.getGroupId,
      getId: options.getId ?? (item => item),
      isSelected: options.isSelected
    };

    this.#totalSize = options.size ?? FetchListDataSource.defaultSize;
    this.#totalSizeKnown = options.size !== undefined;
    if (options.groups || options.size !== undefined) {
      this.#groups.forEach(group => {
        if (group.size !== undefined) {
          this.#unfilteredGroupSizes.set(group.id, group.size);
        }
      });
    }
    this.#updateTotalSize();
    this.fetchPage = options.fetchPage;

    if (typeof options.pageSize === 'number') {
      this.setPageSize(options.pageSize);
    }

    if (options.placeholder) {
      this.placeholder = options.placeholder;
    }

    // Initialize the items array, but do not emit an event yet
    this.update(false);
  }

  override select(item: ListDataSourceItemBase, update = true): void {
    if (update) {
      if (isListDataSourceGroupItem<T>(item)) {
        this.#deselectedGroups.delete(item.id);
        this.#reselectedRows.delete(item.id);
        this.#deselectedRows.delete(item.id);
        this.#selectedGroups.add(item.id);
      } else if (isListDataSourceDataItem<T>(item)) {
        this.#recordRowSelected(item);
      }
    }

    super.select(item, update);
  }

  override deselect(item: ListDataSourceItemBase, update = true): void {
    if (update) {
      if (isListDataSourceGroupItem<T>(item)) {
        this.#deselectedGroups.add(item.id);
        this.#reselectedRows.delete(item.id);
        this.#deselectedRows.delete(item.id);
        this.#selectedGroups.delete(item.id);
      } else if (isListDataSourceDataItem<T>(item)) {
        this.#recordRowDeselected(item);
      }
    }

    super.deselect(item, update);
  }

  override selectAll(update = true): void {
    this.#deselectedRows.clear();
    this.#deselectedGroups.clear();
    this.#reselectedRows.clear();
    this.#selectedGroups.clear();
    super.selectAll(update);
  }

  override deselectAll(update = true): void {
    this.#deselectedRows.clear();
    this.#deselectedGroups.clear();
    this.#reselectedRows.clear();
    this.#selectedGroups.clear();
    super.deselectAll(update);
  }

  override toggleItems(items: Array<ListDataSourceDataItem<T>>, force: boolean): void {
    // The batch selects and deselects its rows without `update`, so the user's choice for each
    // row is recorded here. The group markers the batch reconciles afterwards are not.
    items.forEach(item =>
      force ? this.#recordRowSelected(item) : this.#recordRowDeselected(item)
    );

    super.toggleItems(items, force);
  }

  override reorder(
    _item: ListDataSourceItem<T>,
    _relativeItem: ListDataSourceItem<T>,
    _position: 'before' | 'after'
  ): void {
    console.log('Reordering items is not supported in FetchListDataSource');
  }

  update(emitEvent = true): void {
    // Drop totals when the fetch callback or dataset options change, so they are not shown next to
    // rows from a different query (or after a failed fetch). Pagination and sorting do not affect totals.
    if (this.#grandTotals) {
      const key = this.#getGrandTotalsKey(),
        previous = this.#grandTotalsKey;

      if (
        !previous ||
        previous.length !== key.length ||
        !previous.every((value, index) => Object.is(value, key[index]))
      ) {
        this.#grandTotals = undefined;
        this.#grandTotalsKey = undefined;
      }
    }

    // Reset the cached items
    this.#groups.forEach(group => {
      group.members = undefined;
      group.pages = {};

      this.#pending.get(group)?.forEach((request, page) => {
        const key = this.#getFetchOptionsKey(this.getFetchOptions(group, page, this.pageSize));

        if (
          request.callback === this.fetchPage &&
          request.key.length === key.length &&
          request.key.every((value, index) => Object.is(value, key[index]))
        ) {
          group.pages[page] = request.promise;
        } else {
          this.#pending.get(group)!.delete(page);
        }
      });
    });

    this.#items = this.#createItemsArray();
    this.#proxy = this.#createProxy(this.#items);

    if (emitEvent) {
      // An empty list has no items to access, so it cannot trigger a lazy fetch.
      // Refetch the current page explicitly to discover items after an update.
      if (this.#groups.has(FetchListDataSourceDummyGroup) && this.#items.length === 0) {
        this.#requestFetch(0);
      }

      this.dispatchEvent(new CustomEvent('sl-update', { detail: { dataSource: this } }));
    }
  }

  /**
   * Override this function if you are extending the `FetchListDataSource` class to provide any
   * additional options you may need when `fetchPage` is called.
   */
  getFetchOptions(
    group: FetchListDataSourceGroupItem<T>,
    page: number,
    pageSize: number
  ): FetchListDataSourceCallbackOptions<T> {
    return {
      filters: Array.from(this.filters.values()),
      group: group.id,
      page,
      pageSize,
      sort: this.sort
    };
  }

  /** Records that the user selected the row, so it survives refetching an excluded group. */
  #recordRowSelected(item: ListDataSourceDataItem<T>): void {
    if (item.group) {
      this.#deselectedRows.get(item.group.id)?.delete(item.id);
    }

    if (item.group && this.isSelectAllToggled() && this.#deselectedGroups.has(item.group.id)) {
      // The group stays excluded, only this row is selected again
      const rows = this.#reselectedRows.get(item.group.id) ?? new Set<unknown>();

      rows.add(item.id);
      this.#reselectedRows.set(item.group.id, rows);
    }
  }

  /** Records that the user deselected the row. */
  #recordRowDeselected(item: ListDataSourceDataItem<T>): void {
    if (item.group) {
      this.#reselectedRows.get(item.group.id)?.delete(item.id);

      // The group stays selected for rows that arrive later; only this row is excluded
      if (this.#selectedGroups.has(item.group.id)) {
        const rows = this.#deselectedRows.get(item.group.id) ?? new Set<unknown>();

        rows.add(item.id);
        this.#deselectedRows.set(item.group.id, rows);
      }
    }
  }

  #createItemsArray(): Array<ListDataSourceItem<T>> {
    if (this.#groups.has(FetchListDataSourceDummyGroup)) {
      const group = this.#groups.values().next().value!,
        size = group.size ?? FetchListDataSource.defaultSize;

      let length = size,
        startIndex = 0;

      if (this.pagination) {
        const pageCount = Math.ceil(size / this.pageSize),
          lastPageSize = size % this.pageSize;

        startIndex = this.page * this.pageSize;

        if (this.page === pageCount - 1 && lastPageSize > 0) {
          length = lastPageSize;
        } else {
          length = this.pageSize;
        }
      }

      // Make sure the members array is initialized
      group.members ??= Array.from({ length: size });

      if (this.pagination) {
        return group.members.slice(startIndex, startIndex + length);
      } else {
        return group.members;
      }
    } else {
      return this.#flattenGroups(this.#groups);
    }
  }

  #createProxy(items: Array<ListDataSourceItem<T>>): Array<ListDataSourceItem<T>> {
    // oxlint-disable-next-line typescript/no-this-alias
    const that = this;

    return new Proxy(items, {
      get: function (target, property) {
        const length = that.pagination ? Math.min(target.length, that.pageSize) : target.length;

        if (property === 'length') {
          return length;
        } else if (property === 'at') {
          return (n: number) => {
            let index = n;
            if (n < 0) {
              index = that.size + n;
            } else if (n >= that.size) {
              index = n % that.size;
            }

            return target[index] ?? that.#requestFetch(index);
          };
        } else if (property === Symbol.iterator) {
          return function* () {
            for (let i = 0; i < length; i++) {
              yield target[i] ?? that.#requestFetch(i);
            }
          };
        } else {
          const n = Number(property);
          if (!isNaN(n) && Math.round(n) === n) {
            if (n >= 0 && n < length) {
              return target[n] ?? that.#requestFetch(n);
            } else {
              return undefined;
            }
          }

          return target[property as keyof T[]];
        }
      }
    });
  }

  #flattenGroups(
    groups: Map<unknown, FetchListDataSourceGroupItem<T>>
  ): Array<ListDataSourceItem<T>> {
    const items: Array<ListDataSourceItem<T>> = [];

    let index = 0;

    groups.forEach(group => {
      items.push(group);

      group.startIndex = index;

      if (!this.isGroupCollapsed(group.id)) {
        // `update()` resets the members; initialize them again so the items of an expanded
        // group can be requested (lazily) when they are accessed
        // Always reserve at least one slot, so an empty group can fetch again after an update
        group.members ??= Array.from({
          length: Math.max(1, group.size ?? FetchListDataSource.defaultSize)
        });

        items.push(...group.members);
        index += group.members.length;
      }

      // Add 1 for the group header
      index++;
    });

    return items;
  }

  #getGroupAtIndex(index: number): FetchListDataSourceGroupItem<T> | undefined {
    let currentIndex = 0;

    for (const group of this.#groups.values()) {
      // Always count the group header itself
      let groupSize = 1;
      if (!this.isGroupCollapsed(group.id) && group.members) {
        groupSize += group.members.length;
      }

      if (index < currentIndex + groupSize) {
        return group;
      }

      currentIndex += groupSize;
    }

    return undefined;
  }

  #requestFetch(n: number): ListDataSourceItem<T> {
    const group = this.#getGroupAtIndex(n)!,
      { pageSize } = this,
      page = this.pagination
        ? this.page
        : Math.floor(
            (n -
              (this.#groups.has(FetchListDataSourceDummyGroup) ? 0 : (group.startIndex ?? 0) + 1)) /
              pageSize
          );

    if (!group.pages[page]) {
      const options = this.getFetchOptions(group, page, pageSize),
        callback = this.fetchPage,
        key = this.#getFetchOptionsKey(options);

      let pending = this.#pending.get(group);
      if (!pending) {
        pending = new Map();
        this.#pending.set(group, pending);
      }

      const request = (async () => await callback.call(this, options))()
        .finally(() => {
          if (pending.get(page)?.promise === request) {
            pending.delete(page);
          }
        })
        .then(res => {
          // An update with different options invalidates this response, even if it
          // arrives after the replacement request has completed.
          if (group.pages[page] !== request) {
            return;
          }

          // If the size of the group changes, or pagination is enabled, we need to
          // recreate the proxy to ensure that the array with items is up to date.
          // For grouped data the flattened items array holds copies of the group members, so
          // it also needs to be recreated when a group refetches pages it already had a size for.
          let recreateProxy = this.pagination || !this.#groups.has(FetchListDataSourceDummyGroup);

          // The totals do not depend on the page; the latest response wins. A response without
          // totals clears them, so stale totals are never shown for a different query.
          this.#grandTotals = res.grandTotals;
          this.#grandTotalsKey = res.grandTotals ? this.#getGrandTotalsKey() : undefined;

          if (res.totalItems !== undefined) {
            group.size = Number(res.totalItems);
          } else if (res.items.length > 0) {
            // Without a total, fetched items establish a lower bound for the size.
            group.size = Math.max(
              group.size ?? group.members?.length ?? 0,
              page * pageSize + res.items.length
            );
          }

          if (!options.filters?.length && res.totalItems !== undefined) {
            this.#unfilteredGroupSizes.set(group.id, Number(res.totalItems));
            this.#groupSizeLowerBounds.set(group.id, Number(res.totalItems));
          } else if (res.items.length > 0 || res.totalItems !== undefined) {
            const minimumSize = Math.max(
              this.#groupSizeLowerBounds.get(group.id) ?? 0,
              res.items.length > 0 ? page * pageSize + res.items.length : 0,
              Number(res.totalItems ?? 0)
            );

            this.#groupSizeLowerBounds.set(group.id, minimumSize);

            // Supplied totals can become stale as the remote dataset grows.
            if ((this.#unfilteredGroupSizes.get(group.id) ?? Infinity) < minimumSize) {
              this.#unfilteredGroupSizes.delete(group.id);
              this.#totalSizeKnown = false;
            }
          }
          const selectionChanged = this.#updateTotalSize();

          if (group.size !== undefined && group.size !== group.members?.length) {
            recreateProxy = true;

            const members = group.members ?? [];
            group.members = Array.from({ length: group.size });

            for (let i = 0; i < group.size; i++) {
              group.members[i] = members[i];
            }
          }

          const selectIncomingMembers =
            this.selects === 'multiple' &&
            !this.isSelectAllToggled() &&
            !this.#groups.has(FetchListDataSourceDummyGroup) &&
            this.#selectedGroups.has(group.id);

          const deselectIncomingMembers =
            this.isSelectAllToggled() &&
            !this.#groups.has(FetchListDataSourceDummyGroup) &&
            this.#deselectedGroups.has(group.id);

          let selectionTouched = false;

          for (let i = 0; i < res.items.length; i++) {
            const index = pageSize * page + i,
              item = res.items[i];

            const member: ListDataSourceDataItem<T> = {
              id: this.#mapping.getId!(item),
              type: 'data',
              data: item,
              group: this.#groups.has(FetchListDataSourceDummyGroup) ? undefined : group
            };

            group.members![index] = member;

            // Rows that arrive after their group was selected or deselected follow that choice
            if (selectIncomingMembers && !this.#deselectedRows.get(group.id)?.has(member.id)) {
              this.select(member, false);
              selectionTouched = true;
            } else if (
              deselectIncomingMembers &&
              !this.#reselectedRows.get(group.id)?.has(member.id)
            ) {
              this.deselect(member, false);
              selectionTouched = true;
            }
          }

          if (recreateProxy) {
            this.#items = this.#createItemsArray();
            this.#proxy = this.#createProxy(this.#items);
          }

          if (selectionChanged || selectionTouched) {
            this.dispatchEvent(new CustomEvent('sl-selection-change'));
          }
          this.dispatchEvent(new CustomEvent('sl-update', { detail: { dataSource: this } }));
        });

      group.pages[page] = request;
      pending.set(page, {
        callback,
        key,
        promise: request
      });
    }

    return {
      id: ListDataSourcePlaceholder,
      type: 'data',
      data: ListDataSourcePlaceholder,
      group: this.#groups.has(FetchListDataSourceDummyGroup) ? undefined : group
    } as ListDataSourceDataItem<T>;
  }

  #updateTotalSize(): boolean {
    if (this.#unfilteredGroupSizes.size !== this.#groups.size) {
      const minimumTotal = Array.from(this.#groups.keys()).reduce<number>(
        (total, id) =>
          total +
          Math.max(
            this.#unfilteredGroupSizes.get(id) ?? 0,
            this.#groupSizeLowerBounds.get(id) ?? 0
          ),
        0
      );

      if (minimumTotal > this.#totalSize) {
        this.#totalSize = minimumTotal;
        this.#totalSizeKnown = false;
      }
      return false;
    }

    const totalSize = Array.from(this.#unfilteredGroupSizes.values()).reduce(
        (total, size) => total + size,
        0
      ),
      selectionChanged = totalSize < this.#totalSize && this.selection.size > 0;

    // Remote pages cannot establish whether previously stored ids still exist after a shrink.
    // Reset their selection before publishing the smaller total instead of keeping stale ids.
    if (selectionChanged) {
      this.deselectAll(false);
    }
    this.#totalSize = totalSize;
    this.#totalSizeKnown = true;

    return selectionChanged;
  }

  /** Returns a comparable key for the fetch callback and its dataset options. */
  #getGrandTotalsKey(): readonly unknown[] {
    const group = this.#groups.values().next().value!,
      options = this.getFetchOptions(group, 0, this.pageSize),
      datasetOptions: Record<string, unknown> = {};

    for (const key of Object.keys(options)) {
      if (key !== 'page' && key !== 'pageSize' && key !== 'sort') {
        datasetOptions[key] = options[key];
      }
    }

    return [this.fetchPage, ...this.#getFetchOptionsKey(datasetOptions)];
  }

  /**
   * Capture array and plain-object contents without retaining mutable references. Functions and
   * symbols keep their identity. Unsupported objects and accessors conservatively prevent request
   * reuse rather than risk accepting stale data.
   */
  #getFetchOptionsKey(options: unknown): readonly unknown[] {
    const key: unknown[] = [],
      seen = new Map<object, number>();

    const visit = (value: unknown): void => {
      if (value === null || typeof value !== 'object') {
        key.push(typeof value, value);
        return;
      }

      if (seen.has(value)) {
        key.push('reference', seen.get(value));
        return;
      }

      seen.set(value, seen.size);
      const prototype: unknown = Object.getPrototypeOf(value);

      if (Array.isArray(value)) {
        key.push('array', value.length);
      } else if (value instanceof Date) {
        key.push('date', value.getTime());
      } else if (prototype === Object.prototype || prototype === null) {
        key.push('object', prototype);
      } else {
        key.push('unsupported', Symbol());
        return;
      }

      const properties = Reflect.ownKeys(value).filter(
        property => Object.getOwnPropertyDescriptor(value, property)?.enumerable
      );
      key.push(properties.length);

      for (const property of properties) {
        const descriptor = Object.getOwnPropertyDescriptor(value, property)!;
        key.push(property);
        if ('value' in descriptor) {
          visit(descriptor.value);
        } else {
          key.push('accessor', Symbol());
        }
      }
    };

    visit(options);
    return key;
  }
}
