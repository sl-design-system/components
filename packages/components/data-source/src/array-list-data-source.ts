import { type PathKeys, getStringByPath, getValueByPath } from '@sl-design-system/shared';
import { parseISODate } from '@sl-design-system/shared/date.js';
import { type DataSourceFilterFunction, type DataSourceSortFunction } from './data-source.js';
import {
  ListDataSource,
  type ListDataSourceDataItem,
  type ListDataSourceGroupItem,
  type ListDataSourceItem,
  type ListDataSourceOptions,
  isListDataSourceDataItem,
  isListDataSourceGroupItem
} from './list-data-source.js';

/**
 * Returns the time of a `Date` or ISO 8601 date string, or `undefined` for other values. Invalid
 * dates return `NaN`.
 */
const toTime = (value: unknown): number | undefined => {
  if (value instanceof Date) {
    return value.getTime();
  } else if (typeof value === 'string') {
    return parseISODate(value)?.getTime();
  }

  return undefined;
};

/** Compares two times; invalid times (`NaN`) sort before valid times, like empty values. */
const compareTimes = (a: number, b: number): number => {
  if (Number.isNaN(a) || Number.isNaN(b)) {
    return Number.isNaN(a) === Number.isNaN(b) ? 0 : Number.isNaN(a) ? -1 : 1;
  }

  return a - b;
};

/**
 * A data source that can be used to filter, group by, sort, and paginate an array of items. Use
 * this data source when you have all the data you need in memory and you don't need to load any
 * additional data.
 */
// oxlint-disable-next-line typescript/no-explicit-any
export class ArrayListDataSource<T = any> extends ListDataSource<T> {
  /** The groups within the data source. */
  #groups?: Map<unknown, ListDataSourceGroupItem>;

  /** The filtered, grouped and sorted items. */
  #items: Array<ListDataSourceDataItem<T>> = [];

  /** Unfiltered group membership, rebuilt when the dataset changes. */
  #groupMembers = new Map<unknown, Array<ListDataSourceDataItem<T>>>();

  /** The mapped array of items, as provided in the constructor. */
  #mappedItems: Array<ListDataSourceDataItem<T>> = [];

  /** The options for the data source. */
  #options: ListDataSourceOptions<T>;

  /** Optional manual group order, set when groups are explicitly reordered. */
  #reorderedGroupIds?: unknown[];

  /** The items, including any group items. This is used for rendering the list. */
  #viewItems: Array<ListDataSourceItem<T>> = [];

  override get filteredItems(): Array<ListDataSourceDataItem<T>> {
    return this.#items;
  }

  get items() {
    return this.#viewItems;
  }

  get size(): number {
    return this.#items.length;
  }

  get totalSize(): number {
    return this.#mappedItems.length;
  }

  get unfilteredItems() {
    return this.#mappedItems;
  }

  constructor(items: T[], options: ListDataSourceOptions<T> = {}) {
    super(options);

    this.#options = options;

    this.setData(items);
    this.update(false);
  }

  override reorder(
    item: ListDataSourceItem<T>,
    relativeItem: ListDataSourceItem<T>,
    position: 'before' | 'after'
  ): void {
    if (isListDataSourceDataItem(item) && isListDataSourceDataItem(relativeItem)) {
      const from = this.#mappedItems.findIndex(mappedItem => mappedItem.id === item.id),
        to = this.#mappedItems.findIndex(mappedItem => mappedItem.id === relativeItem.id);

      if (from === -1 || to === -1 || from === to) {
        return;
      }

      const [mappedItem] = this.#mappedItems.splice(from, 1);

      this.#mappedItems.splice(
        to + (position === 'before' ? 0 : 1) + (from < to ? -1 : 0),
        0,
        mappedItem
      );
      this.update(false);
      return;
    }

    if (!isListDataSourceGroupItem(item)) {
      return;
    }

    const targetGroupId = isListDataSourceGroupItem(relativeItem)
      ? relativeItem.id
      : relativeItem.groupId;

    if (targetGroupId === undefined || targetGroupId === item.id) {
      return;
    }

    const groupIds = Array.from(new Set(this.#mappedItems.map(({ groupId }) => groupId))),
      from = groupIds.indexOf(item.id),
      to = groupIds.indexOf(targetGroupId);

    if (from === -1 || to === -1 || from === to) {
      return;
    }

    const orderedGroupIds = [...groupIds],
      [draggedGroupId] = orderedGroupIds.splice(from, 1);

    orderedGroupIds.splice(
      to + (position === 'before' ? 0 : 1) + (from < to ? -1 : 0),
      0,
      draggedGroupId
    );

    this.#reorderedGroupIds = orderedGroupIds;

    const itemsByGroup = this.#mappedItems.reduce<Map<unknown, Array<ListDataSourceDataItem<T>>>>(
      (acc, mappedItem) => {
        const key = mappedItem.groupId;

        if (!acc.has(key)) {
          acc.set(key, []);
        }

        acc.get(key)!.push(mappedItem);

        return acc;
      },
      new Map()
    );

    this.#mappedItems = orderedGroupIds.flatMap(groupId => itemsByGroup.get(groupId) ?? []);
    this.update(false);
  }

  /** Returns the selected data objects (raw {@link T} items). */
  getSelectedItems(): T[] {
    return this.#mappedItems.filter(item => this.isSelected(item)).map(item => item.data);
  }

  /** Update the data source with a new array of items. */
  setData(items: T[]): void {
    const options = this.#options;

    this.#groups = undefined;
    this.#mappedItems = items.map(item => ({
      id: options.getId?.(item) ?? (item as { id: unknown }).id ?? item,
      groupId:
        options.getGroupId?.(item) ??
        (options.groupBy ? getValueByPath(item, options.groupBy) : undefined),
      type: 'data',
      data: item,
      selected: options.isSelected?.(item)
    }));

    this.#groupMembers.clear();
    this.#mappedItems.forEach(item => {
      let members = this.#groupMembers.get(item.groupId);

      if (!members) {
        members = [];
        this.#groupMembers.set(item.groupId, members);
      }
      members.push(item);
    });

    if (this.#reorderedGroupIds?.length) {
      const availableGroupIds = Array.from(new Set(this.#mappedItems.map(item => item.groupId)));

      this.#reorderedGroupIds = this.#reorderedGroupIds.filter(groupId =>
        availableGroupIds.includes(groupId)
      );

      availableGroupIds.forEach(groupId => {
        if (!this.#reorderedGroupIds!.includes(groupId)) {
          this.#reorderedGroupIds!.push(groupId);
        }
      });
    }

    // Remove any selected ids that no longer exist in the new dataset
    const validIds = new Set(this.#mappedItems.map(item => item.id));
    let selectionChanged = false;

    for (const id of this.selection) {
      if (!validIds.has(id)) {
        this.selection.delete(id);
        selectionChanged = true;
      }
    }

    if (selectionChanged) {
      this.dispatchEvent(
        new CustomEvent('sl-selection-change', {
          detail: { selection: this.selection }
        })
      );
    }
  }

  update(emitEvent = true): void {
    let items = this.#mappedItems.map(item => ({ ...item, selected: this.isSelected(item) }));

    if (this.filters.size) {
      const filters = Array.from(this.filters.values());

      const pathFilters = filters
        .filter(f => typeof f.by === 'string')
        .reduce(
          (acc, { by, value }) => {
            const path = by as PathKeys<T>;

            if (!acc[path]) {
              acc[path] = [];
            }

            if (Array.isArray(value)) {
              acc[path].push(...(value as unknown[]));
            } else {
              acc[path].push(value);
            }
            return acc;
          },
          {} as Record<PathKeys<T>, unknown[]>
        );

      for (const [path, values] of Object.entries<unknown[]>(pathFilters)) {
        /**
         * Convert the value to a string and trim it, so we can match an empty string to: - '' - ' '
         * - null - undefined
         */
        items = items.filter(
          ({ data: item }) =>
            item &&
            values.includes(
              getValueByPath(item, path as PathKeys<T>)
                ?.toString()
                ?.trim() ?? ''
            )
        );
      }

      filters
        .filter(f => typeof f.by === 'function')
        .forEach(({ by, value }) => {
          items = items.filter(
            ({ data: item }) => item && (by as DataSourceFilterFunction<T>)(item, value)
          );
        });
    }

    if (this.sort) {
      let sortFn: DataSourceSortFunction<T>;

      if (typeof this.sort.by === 'function') {
        sortFn = this.sort.by;
      } else {
        const path = this.sort.by as PathKeys<T>;

        sortFn = (a: T, b: T): number => {
          // Compare dates and ISO 8601 date strings by time: the string representation of a
          // `Date` starts with the weekday, and ISO strings can have different offsets
          const timeA = toTime(getValueByPath(a, path)),
            timeB = toTime(getValueByPath(b, path));

          if (timeA !== undefined && timeB !== undefined) {
            return compareTimes(timeA, timeB);
          }

          const valueA = getStringByPath(a, path),
            valueB = getStringByPath(b, path);

          const numberA = Number(valueA),
            numberB = Number(valueB);

          if (!isNaN(numberA) && !isNaN(numberB)) {
            return numberA - numberB;
          }

          return valueA.toLowerCase() === valueB.toLowerCase()
            ? 0
            : valueA.toLowerCase() < valueB.toLowerCase()
              ? -1
              : 1;
        };
      }

      items.sort(({ data: a }, { data: b }) => {
        const result = sortFn(a, b);

        return this.sort?.direction === 'asc' ? result : -result;
      });
    }

    this.#items = items;

    // From here on out, we are only doing purely visual operations,
    // such as adding group items and pagination.
    let viewItems: Array<ListDataSourceItem<T>> = [...items];

    if (this.groupBy) {
      const groupedItems = [...items];

      this.#groups ??= this.#determineGroups();

      if (this.#reorderedGroupIds?.length) {
        groupedItems.sort((a, b) => {
          const idxA = this.#reorderedGroupIds!.indexOf(a.groupId),
            idxB = this.#reorderedGroupIds!.indexOf(b.groupId);

          if (idxA !== -1 && idxB !== -1 && idxA !== idxB) {
            return idxA - idxB;
          }

          const labelA = this.#groups?.get(a.groupId)?.label ?? '',
            labelB = this.#groups?.get(b.groupId)?.label ?? '';

          return labelA.localeCompare(labelB);
        });
      } else {
        // Sort by group label by default.
        groupedItems.sort((a, b) => {
          const labelA = this.#groups?.get(a.groupId)?.label ?? '',
            labelB = this.#groups?.get(b.groupId)?.label ?? '';

          return labelA.localeCompare(labelB);
        });
      }

      // Insert group items into the viewItems array
      const grouped: Array<ListDataSourceItem<T>> = [];

      let currentGroup: ListDataSourceGroupItem<T> | undefined = undefined,
        currentGroupSelected = false,
        count = 0;

      for (const item of groupedItems) {
        count++;

        if (item.groupId !== currentGroup?.id) {
          currentGroup = this.#groups?.get(item.groupId);

          if (currentGroup) {
            currentGroupSelected = this.isSelected(currentGroup);
            currentGroup.members = [];
            grouped.push(currentGroup);
          }

          count = 1;
        }

        if (currentGroup) {
          currentGroup.count = count;
          currentGroup.members?.push(item);
          item.group = currentGroup;

          if (currentGroupSelected) {
            item.selected = true;
          }
        }

        // Only push the item if the group is not collapsed
        if (!this.isGroupCollapsed(currentGroup?.id)) {
          grouped.push(item);
        }
      }

      grouped
        .filter(item => isListDataSourceGroupItem(item))
        .forEach(item => {
          if (item.members?.every(member => member.selected)) {
            item.selected = 'all';
          } else if (item.members?.some(member => member.selected)) {
            item.selected = 'some';
          } else {
            item.selected = 'none';
          }
        });

      if (this.groupSort) {
        const sortFn =
          this.groupSort.by ??
          ((a, b) => {
            const valueA = isListDataSourceGroupItem(a)
                ? (a.label ?? String(a.id))
                : (a.group?.label ?? String(a.group?.id)),
              valueB = isListDataSourceGroupItem(b)
                ? (b.label ?? String(b.id))
                : (b.group?.label ?? String(b.group?.id));

            const result = valueA.localeCompare(valueB);

            return this.groupSort?.direction === 'desc' ? -result : result;
          });

        grouped.sort(sortFn);
      }

      viewItems = grouped;
    }

    if (this.pagination) {
      const start = (this.page ?? 0) * this.pageSize,
        end = Math.min(start + this.pageSize, this.size);

      viewItems = viewItems.slice(start, end);
    }

    this.#viewItems = viewItems;

    if (emitEvent) {
      this.dispatchEvent(new CustomEvent('sl-update', { detail: { dataSource: this } }));
    }
  }

  protected override areAllGroupMembersSelected(group: ListDataSourceGroupItem<T>): boolean {
    const members = this.#groupMembers.get(group.id) ?? [];

    return !!members.length && members.every(member => this.isSelected(member));
  }

  #determineGroups(): Map<unknown, ListDataSourceGroupItem> {
    const groups = new Map<unknown, ListDataSourceGroupItem>(),
      groupLabels = new Map<unknown, string>();

    this.unfilteredItems.forEach(item => {
      const group = item.groupId;

      if (!groups.has(group)) {
        let label = groupLabels.get(group);
        if (!label) {
          label = this.groupLabelPath
            ? getStringByPath(item.data, this.groupLabelPath)
            : String(group);
          groupLabels.set(group, label);
        }

        groups.set(group, {
          id: group,
          label,
          size: 0,
          type: 'group'
        });
      }

      const groupItem = groups.get(group);

      if (groupItem) {
        groupItem.size = (groupItem.size ?? 0) + 1;
      }
    });

    return groups;
  }
}
