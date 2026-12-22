import { spy } from 'sinon';
import { beforeEach, describe, expect, it } from 'vitest';
import { ArrayListDataSource } from './array-list-data-source.js';
import {
  LIST_DATA_SOURCE_DEFAULT_PAGE_SIZE,
  type ListDataSourceDataItem,
  type ListDataSourceGroupItem,
  isListDataSourceDataItem,
  isListDataSourceGroupItem
} from './list-data-source.js';
import { type Person, people } from './list-data-source.spec.js';

describe('ArrayListDataSource', () => {
  let ds: ArrayListDataSource<Person>;

  describe('basics', () => {
    beforeEach(() => {
      ds = new ArrayListDataSource(people);
    });

    it('should not have filtered any items', () => {
      const items = ds.items.filter(item => isListDataSourceDataItem(item)).map(({ data }) => data);

      expect(items).to.have.length(people.length);
      expect(items).to.deep.equal(people);
    });

    it('should have items with type data', () => {
      const allData = ds.items.map(({ type }) => type).every(type => type === 'data');

      expect(allData).to.be.true;
    });

    it('should have the unfiltered items', () => {
      expect(ds.unfilteredItems).to.have.length(people.length);
    });

    it('should have a size', () => {
      expect(ds.size).to.equal(people.length);
    });

    it('should have a total size', () => {
      expect(ds.totalSize).to.equal(people.length);
    });

    it('should not have filtering', () => {
      expect(ds.filters.size).to.equal(0);
    });

    it('should not have grouping', () => {
      expect(ds.groupBy).to.be.undefined;
      expect(ds.groupLabelPath).to.be.undefined;
    });

    it('should not have any selected items', () => {
      expect(ds.selection.size).to.equal(0);
    });

    it('should not have a selection mode', () => {
      expect(ds.selects).to.be.undefined;
    });

    it('should not have sorting', () => {
      expect(ds.sort).to.be.undefined;
    });

    it('should not have pagination', () => {
      expect(ds.pagination).not.to.be.true;
    });

    it('should default to the first page', () => {
      expect(ds.page).to.equal(0);
    });

    it('should default to a page size of DATA_SOURCE_DEFAULT_PAGE_SIZE', () => {
      expect(ds.pageSize).to.equal(LIST_DATA_SOURCE_DEFAULT_PAGE_SIZE);
    });

    it('should emit an sl-update event when calling update()', () => {
      const onUpdate = spy();

      ds.addEventListener('sl-update', onUpdate);
      ds.update();

      expect(onUpdate).to.have.been.calledOnce;
    });

    it('should not emit an sl-update event when calling update(false)', () => {
      const onUpdate = spy();

      ds.addEventListener('sl-update', onUpdate);
      ds.update(false);

      expect(onUpdate).not.to.have.been.called;
    });
  });

  describe('filtering', () => {
    beforeEach(() => {
      ds = new ArrayListDataSource(people);
    });

    it('should filter by path', () => {
      ds.addFilter('id', 'profession', 'Gastroenterologist');
      ds.update();

      expect(ds.items).to.have.length(2);
      expect(
        ds.items
          .filter(item => isListDataSourceDataItem(item))
          .every(({ data: { profession } }) => profession === 'Gastroenterologist')
      ).to.be.true;
    });

    it('should filter the same path using an OR operator', () => {
      ds.addFilter('id1', 'membership', 'Regular');
      ds.addFilter('id2', 'membership', 'Premium');
      ds.update();

      expect(ds.items).to.have.length(4);
      expect(
        ds.items
          .filter(item => isListDataSourceDataItem(item))
          .every(({ data: { membership } }) => ['Regular', 'Premium'].includes(membership))
      ).to.be.true;
    });

    it('should filter numbers as well as strings', () => {
      ds.addFilter('id', 'id', '1');
      ds.update();

      expect(ds.items).to.have.length(1);
      expect(ds.items[0].id).to.equal(1);
    });

    it('should filter whitespace, null and undefined as blank values', () => {
      ds.addFilter('id', 'pictureUrl', '');
      ds.update();

      expect(ds.items).to.have.length(4);
      expect(ds.items.map(({ id }) => id)).to.deep.equal([1, 211, 201, 3]);
    });

    it('should filter by function', () => {
      ds.addFilter('search', ({ firstName, lastName }) => {
        return /Ann/.test(firstName) || /Ann/.test(lastName);
      });
      ds.update();

      expect(ds.items).to.have.length(2);
      expect(
        ds.items
          .filter(item => isListDataSourceDataItem(item))
          .every(({ data }) => /Ann/.test(data.firstName) || /Ann/.test(data.lastName))
      ).to.be.true;
    });

    it('should combine filters', () => {
      ds.addFilter('id1', 'profession', 'Gastroenterologist');
      ds.addFilter('id2', 'status', 'Busy');
      ds.addFilter('id3', ({ firstName }) => /Bob/.test(firstName));
      ds.update();

      expect(ds.items).to.have.length(1);

      const { data } = ds.items[0] as ListDataSourceDataItem<Person>;
      expect(data.firstName).to.equal('Bob');
      expect(data.profession).to.equal('Gastroenterologist');
      expect(data.status).to.equal('Busy');
    });

    it('should reset the filtered items when removing a filter', () => {
      ds.addFilter('id', 'profession', 'Gastroenterologist');
      ds.update();

      expect(ds.items).to.have.length(2);

      ds.removeFilter('id');
      ds.update();

      expect(ds.items).to.have.length(people.length);
    });

    it('should have unfiltered items when filtered', () => {
      ds.addFilter('id', 'profession', 'Gastroenterologist');
      ds.update();

      expect(ds.items).to.have.length(2);
      expect(ds.unfilteredItems).to.have.length(people.length);
    });
  });

  describe('grouping', () => {
    describe('basic', () => {
      beforeEach(() => {
        ds = new ArrayListDataSource(people, { groupBy: 'profession' });
      });

      it('should group by path', () => {
        expect(ds.groupBy).to.equal('profession');
      });

      it('should not have an increased size when grouping', () => {
        expect(ds.size).to.equal(people.length);
      });

      it('should have an increased length to account for the group items', () => {
        expect(ds.items.length).to.equal(people.length + 4);
      });

      it('should have group items at the start of each group', () => {
        const types = ds.items.map(({ type }) => type);

        expect(types).to.deep.equal([
          'group',
          'data',
          'group',
          'data',
          'data',
          'group',
          'data',
          'group',
          'data'
        ]);
      });

      it('should have expanded groups by default', () => {
        const groups = ds.items.filter(item => isListDataSourceGroupItem(item));

        expect(groups.some(({ id }) => ds.isGroupCollapsed(id))).to.be.false;
      });

      it('should hide the group members when the group is collapsed', () => {
        const group = ds.items.filter(item => isListDataSourceGroupItem(item)).at(0)!;

        ds.collapseGroup(group.id);
        ds.update();

        const types = ds.items.map(({ type }) => type);

        expect(types).to.deep.equal([
          'group',
          'group',
          'data',
          'data',
          'group',
          'data',
          'group',
          'data'
        ]);
      });
    });

    describe('sorting', () => {
      it('should sort the groups in a descending direction', () => {
        ds = new ArrayListDataSource(people, { groupBy: 'profession', groupSortDirection: 'desc' });

        const groupLabels = ds.items
          .filter(item => isListDataSourceGroupItem(item))
          .map(({ label }) => label);

        expect(groupLabels).to.deep.equal([
          'Ophthalmologist',
          'Nephrologist',
          'Gastroenterologist',
          'Endocrinologist'
        ]);
      });

      it('should sort the groups using a custom function', () => {
        ds = new ArrayListDataSource(people, {
          groupBy: 'profession',
          groupSortBy: (a, b) => {
            const valueA = (isListDataSourceGroupItem(a) ? a.label : a.group?.label) ?? '',
              valueB = (isListDataSourceGroupItem(b) ? b.label : b.group?.label) ?? '';

            if (valueA === valueB) {
              return 0;
            } else if (valueA === 'Nephrologist') {
              return -1;
            } else if (valueB === 'Nephrologist') {
              return 1;
            } else {
              return valueA?.localeCompare(valueB);
            }
          }
        });

        const groupLabels = ds.items
          .filter(item => isListDataSourceGroupItem(item))
          .map(({ label }) => label);

        expect(groupLabels).to.deep.equal([
          'Nephrologist',
          'Endocrinologist',
          'Gastroenterologist',
          'Ophthalmologist'
        ]);
      });
    });

    describe('with a label path', () => {
      beforeEach(() => {
        ds = new ArrayListDataSource(people, {
          groupBy: 'profession',
          groupLabelPath: 'membership'
        });
      });

      it('should use the label path for the group label', () => {
        const groupLabels = ds.items
          .filter(item => isListDataSourceGroupItem(item))
          .map(({ label }) => label);

        expect(groupLabels).to.deep.equal(['Premium', 'Regular', 'Regular', 'VIP']);
      });
    });
  });

  describe('pagination', () => {
    beforeEach(() => {
      ds = new ArrayListDataSource(people, { pagination: true, page: 1, pageSize: 3 });
    });

    it('should paginate people', () => {
      const firstNames = ds.items
        .filter(item => isListDataSourceDataItem(item))
        .map(({ data: { firstName } }) => firstName);

      expect(firstNames).to.deep.equal(['Ann', 'Bob']);
    });

    it('should update pagination after changing the page', () => {
      ds.setPage(0);
      ds.update();

      const firstNames = ds.items
        .filter(item => isListDataSourceDataItem(item))
        .map(({ data: { firstName } }) => firstName);

      expect(firstNames).to.deep.equal(['Ann', 'John', 'Jane']);
    });

    it('should update pagination after changing the page size', () => {
      ds.setPageSize(2);
      ds.update();

      const firstNames = ds.items
        .filter(item => isListDataSourceDataItem(item))
        .map(({ data: { firstName } }) => firstName);

      expect(firstNames).to.deep.equal(['Jane', 'Ann']);
    });
  });

  describe('selection', () => {
    describe('none', () => {
      beforeEach(() => {
        ds = new ArrayListDataSource(people);
      });

      it('should not have a selected any items', () => {
        expect(ds.selection.size).to.equal(0);
      });

      it('should do nothing when calling select()', () => {
        spy(ds.selection, 'add');

        ds.select(ds.items.at(0)!);

        expect(ds.selection.add).not.to.have.been.called;
      });

      it('should do nothing when calling deselect()', () => {
        spy(ds.selection, 'delete');

        ds.deselect(ds.items.at(0)!);

        expect(ds.selection.delete).not.to.have.been.called;
      });

      it('should do nothing when calling toggle()', () => {
        spy(ds.selection, 'add');
        spy(ds.selection, 'delete');

        ds.toggle(ds.items.at(0)!);

        expect(ds.selection.add).not.to.have.been.called;
        expect(ds.selection.delete).not.to.have.been.called;
      });

      it('should always return false when calling isSelected()', () => {
        expect(ds.isSelected(ds.items.at(0))).to.be.false;
      });
    });

    describe('single select', () => {
      beforeEach(() => {
        ds = new ArrayListDataSource(people, { selects: 'single' });
      });

      it('should have a selection mode', () => {
        expect(ds.selects).to.equal('single');
      });

      it('should select an item', () => {
        ds.select(ds.items.at(0)!);

        expect(ds.selection.size).to.equal(1);
        expect(ds.isSelected(ds.items.at(0))).to.be.true;
      });

      it('should deselect the previous item when calling select()', () => {
        ds.select(ds.items.at(0)!);
        ds.select(ds.items.at(1)!);

        expect(ds.selection.size).to.equal(1);
        expect(ds.isSelected(ds.items.at(0))).to.be.false;
        expect(ds.isSelected(ds.items.at(1))).to.be.true;
      });

      it('should deselect an item', () => {
        ds.select(ds.items.at(0)!);
        ds.deselect(ds.items.at(0)!);

        expect(ds.selection.size).to.equal(0);
        expect(ds.isSelected(ds.items.at(0))).to.be.false;
      });

      it('should toggle an item', () => {
        ds.toggle(ds.items.at(0)!);

        expect(ds.selection.size).to.equal(1);
        expect(ds.isSelected(ds.items.at(0))).to.be.true;

        ds.toggle(ds.items.at(0)!);

        expect(ds.selection.size).to.equal(0);
        expect(ds.isSelected(ds.items.at(0))).to.be.false;
      });
    });

    describe('multiple select', () => {
      beforeEach(() => {
        ds = new ArrayListDataSource(people, { selects: 'multiple' });
      });

      it('should have a selection mode', () => {
        expect(ds.selects).to.equal('multiple');
      });

      it('should select an item', () => {
        ds.select(ds.items.at(0)!);

        expect(ds.selection.size).to.equal(1);
        expect(ds.isSelected(ds.items.at(0))).to.be.true;
      });

      it('should select multiple items when calling select()', () => {
        ds.select(ds.items.at(0)!);
        ds.select(ds.items.at(1)!);

        expect(ds.selection.size).to.equal(2);
        expect(ds.isSelected(ds.items.at(0))).to.be.true;
        expect(ds.isSelected(ds.items.at(1))).to.be.true;
      });

      it('should deselect an item', () => {
        ds.select(ds.items.at(0)!);
        ds.deselect(ds.items.at(0)!);

        expect(ds.selection.size).to.equal(0);
        expect(ds.isSelected(ds.items.at(0))).to.be.false;
      });

      it('should toggle an item', () => {
        ds.toggle(ds.items.at(0)!);

        expect(ds.selection.size).to.equal(1);
        expect(ds.isSelected(ds.items.at(0))).to.be.true;

        ds.toggle(ds.items.at(0)!);

        expect(ds.selection.size).to.equal(0);
        expect(ds.isSelected(ds.items.at(0))).to.be.false;
      });
    });

    describe('select all', () => {
      beforeEach(() => {
        ds = new ArrayListDataSource(people, { selects: 'multiple' });
      });

      it('should toggle isSelectAllToggled() after calling selectAll()', () => {
        expect(ds.isSelectAllToggled()).to.be.false;

        ds.selectAll();

        expect(ds.isSelectAllToggled()).to.be.true;
      });

      it('should toggle isSelectAllToggled() after calling deselectAll()', () => {
        ds.selectAll();
        expect(ds.isSelectAllToggled()).to.be.true;

        ds.deselectAll();
        expect(ds.isSelectAllToggled()).to.be.false;
      });

      it('should toggle isSelectAllToggled() after calling deselect() on every item', () => {
        ds.selectAll();
        expect(ds.isSelectAllToggled()).to.be.true;

        ds.items.forEach(item => ds.deselect(item));
        expect(ds.isSelectAllToggled()).to.be.false;
      });

      it('should clear the selection when calling selectAll()', () => {
        ds.select(ds.items.at(0)!);
        ds.selectAll();

        expect(ds.selection.size).to.equal(0);
      });

      it('should list all items as selected even though the selection is empty', () => {
        ds.selectAll();
        ds.update();

        expect(ds.selection.size).to.equal(0);
        expect(
          ds.items.filter(item => isListDataSourceDataItem(item)).every(({ selected }) => selected)
        ).to.be.true;
      });

      it('should add a selection for every not selected item', () => {
        ds.selectAll();
        ds.deselect(ds.items.at(0)!);

        expect(ds.selection.size).to.equal(1);
        expect(ds.selection.has(ds.items.at(0)?.id)).to.be.true;
        expect(ds.isSelected(ds.items.at(0))).to.be.false;
      });

      it('should return a boolean when calling areAllSelected()', () => {
        expect(ds.areAllSelected()).to.be.false;

        ds.selectAll();
        expect(ds.areAllSelected()).to.be.true;

        ds.deselect(ds.items.at(0)!);
        expect(ds.areAllSelected()).to.be.false;
      });

      it('should return a boolean when calling areSomeSelected()', () => {
        expect(ds.areSomeSelected()).to.be.false;

        ds.selectAll();
        expect(ds.areSomeSelected()).to.be.false;

        ds.deselect(ds.items.at(0)!);
        expect(ds.areSomeSelected()).to.be.true;
      });
    });

    it('should preserve a selected singleton group member in single-selection batches', () => {
      const source = new ArrayListDataSource([{ id: 1, group: 'A' }], {
          selects: 'single',
          groupBy: 'group'
        }),
        group = source.items.find(isListDataSourceGroupItem)!,
        item = source.filteredItems[0];

      source.toggleItems([item], true);

      expect(source.selected).to.equal(1);
      expect(source.isSelected(item)).to.be.true;
      expect(source.isSelected(group)).to.be.true;
      source.toggleItems([item], false);
      expect(source.selected).to.equal(0);
      expect(source.isSelected(group)).to.be.false;
    });

    it('should replace group markers when successive single-selection batches select different groups', () => {
      const source = new ArrayListDataSource(
          [
            { id: 1, group: 'A' },
            { id: 2, group: 'B' }
          ],
          { selects: 'single', groupBy: 'group' }
        ),
        [first, second] = source.filteredItems,
        onSelectionChange = spy();

      source.toggleItems([first], true);
      source.update();
      source.addEventListener('sl-selection-change', onSelectionChange);
      source.toggleItems([second], true);
      source.update();

      expect(source.selected).to.equal(1);
      expect(source.isSelected(first)).to.be.false;
      expect(source.isSelected(second)).to.be.true;
      expect(
        source.items.filter(isListDataSourceDataItem).map(item => item.selected)
      ).to.deep.equal([false, true]);
      expect(
        source.items.filter(isListDataSourceGroupItem).map(group => source.isSelected(group))
      ).to.deep.equal([false, true]);
      expect(onSelectionChange).to.have.been.calledOnce;
    });

    it('should preserve single-selection group markers for an empty batch', () => {
      const source = new ArrayListDataSource([{ id: 1, group: 'A' }], {
          selects: 'single',
          groupBy: 'group'
        }),
        item = source.filteredItems[0];

      source.toggleItems([item], true);
      source.toggleItems([], true);
      source.update();

      expect(source.selected).to.equal(1);
      expect(source.isSelected(item)).to.be.true;
      expect(source.isSelected(source.items.find(isListDataSourceGroupItem))).to.be.true;
    });

    it('should preserve single-selection group markers when deselecting an unrelated row', () => {
      const source = new ArrayListDataSource(
          [
            { id: 1, group: 'A' },
            { id: 2, group: 'B' }
          ],
          { selects: 'single', groupBy: 'group' }
        ),
        [first, second] = source.filteredItems;

      source.toggleItems([first], true);
      source.toggleItems([second], false);
      source.update();

      expect(source.selected).to.equal(1);
      expect(source.isSelected(first)).to.be.true;
      expect(
        source.items.filter(isListDataSourceGroupItem).map(group => source.isSelected(group))
      ).to.deep.equal([true, false]);
    });

    it('should use updated unfiltered membership after replacing the dataset', () => {
      const source = new ArrayListDataSource([{ id: 1, group: 'A' }], {
        selects: 'multiple',
        groupBy: 'group'
      });

      source.toggleItems(source.filteredItems, true);
      source.setData([
        { id: 1, group: 'A' },
        { id: 2, group: 'A' }
      ]);
      source.update();
      source.toggleItems([source.filteredItems[0]], true);

      const group = source.items.find(isListDataSourceGroupItem)!;

      expect(source.selected).to.equal(1);
      expect(source.isSelected(group)).to.be.false;
      expect(source.isSelected(source.filteredItems[1])).to.be.false;
    });

    it('should reconcile many groups without scanning the full dataset for each group', () => {
      const count = 300,
        source = new ArrayListDataSource(
          Array.from({ length: count }, (_, id) => ({ id, group: id })),
          { selects: 'multiple', groupBy: 'group' }
        );
      let membershipReads = 0;

      source.unfilteredItems.forEach(item => {
        const groupId = item.groupId;

        Object.defineProperty(item, 'groupId', {
          configurable: true,
          get: () => {
            membershipReads++;
            return groupId;
          }
        });
      });
      source.toggleItems(source.filteredItems, true);

      expect(source.selected).to.equal(count);
      expect(
        source.items.filter(isListDataSourceGroupItem).every(group => source.isSelected(group))
      ).to.be.true;
      expect(membershipReads).to.be.at.most(count * 2);
    });

    describe('group select', () => {
      beforeEach(() => {
        ds = new ArrayListDataSource(people, { selects: 'multiple', groupBy: 'profession' });
      });

      it('should select all items in a group when calling select() with the group', () => {
        const group = ds.items
          .filter(item => isListDataSourceGroupItem(item))
          .find(({ id }) => id === 'Gastroenterologist')!;

        ds.select(group);

        expect(ds.selection.size).to.equal(2);
        expect(ds.isSelected(group)).to.be.true;
        expect(ds.isSelected(group.members?.at(0))).to.be.true;
        expect(ds.isSelected(group.members?.at(1))).to.be.true;
      });

      it('should deselect all items in a group when calling deselect() with the group', () => {
        const group = ds.items
          .filter(item => isListDataSourceGroupItem(item))
          .find(({ id }) => id === 'Gastroenterologist')!;

        ds.select(group);
        expect(ds.selection.size).to.equal(2);

        ds.deselect(group);

        expect(ds.selection.size).to.equal(0);
        expect(ds.isSelected(group.members?.at(0))).to.be.false;
        expect(ds.isSelected(group.members?.at(1))).to.be.false;
      });

      it('should deselect the group if an item in the group is deselected', () => {
        const group = ds.items
          .filter(item => isListDataSourceGroupItem(item))
          .find(({ id }) => id === 'Gastroenterologist')!;

        ds.select(group);
        expect(ds.selection.size).to.equal(2);

        ds.deselect(group.members!.at(0)!);

        expect(ds.selection.size).to.equal(1);
        expect(ds.isSelected(group)).to.be.false;
        expect(ds.isSelected(group.members?.at(0))).to.be.false;
        expect(ds.isSelected(group.members?.at(1))).to.be.true;
      });

      it('should select the group if all items in the group are selected', () => {
        const group = ds.items
          .filter(item => isListDataSourceGroupItem(item))
          .find(({ id }) => id === 'Gastroenterologist')!;

        ds.select(group.members!.at(0)!);
        ds.select(group.members!.at(1)!);

        expect(ds.selection.size).to.equal(2);
        expect(ds.isSelected(group)).to.be.true;
        expect(ds.isSelected(group.members?.at(0))).to.be.true;
        expect(ds.isSelected(group.members?.at(1))).to.be.true;
      });

      it('should not select the full group when selecting a single filtered member', () => {
        const groupId = 'Gastroenterologist';

        ds.addFilter('member', 'firstName', 'Bob');
        ds.update();

        const filteredGroup = ds.items
            .filter(item => isListDataSourceGroupItem(item))
            .find(({ id }) => id === groupId)!,
          filteredMember = filteredGroup.members!.at(0)!;

        expect(filteredGroup.members).to.have.length(1);

        ds.select(filteredMember);
        ds.update();

        ds.removeFilter('member');
        ds.update();

        const fullGroup = ds.items
            .filter(item => isListDataSourceGroupItem(item))
            .find(({ id }) => id === groupId)!,
          bob = fullGroup.members!.find(member => member.data.firstName === 'Bob')!,
          ann = fullGroup.members!.find(member => member.data.firstName === 'Ann')!;

        expect(ds.isSelected(fullGroup)).to.be.false;
        expect(ds.isSelected(bob)).to.be.true;
        expect(ds.isSelected(ann)).to.be.false;
      });

      it('should not keep a full group marker when selecting a filtered group header', () => {
        const groupId = 'Gastroenterologist';

        ds.addFilter('member', 'firstName', 'Bob');
        ds.update();

        const filteredGroup = ds.items
          .filter(item => isListDataSourceGroupItem(item))
          .find(({ id }) => id === groupId)!;

        expect(filteredGroup.members).to.have.length(1);

        ds.select(filteredGroup);
        ds.update();

        ds.removeFilter('member');
        ds.update();

        const fullGroup = ds.items
            .filter(item => isListDataSourceGroupItem(item))
            .find(({ id }) => id === groupId)!,
          bob = fullGroup.members!.find(member => member.data.firstName === 'Bob')!,
          ann = fullGroup.members!.find(member => member.data.firstName === 'Ann')!;

        expect(ds.isSelected(fullGroup)).to.be.false;
        expect(fullGroup.selected).to.equal('some');
        expect(ds.isSelected(bob)).to.be.true;
        expect(ds.isSelected(ann)).to.be.false;
        expect(bob.selected).to.be.true;
        expect(ann.selected).to.be.false;
      });

      it('should restore selected group state when all unfiltered members are selected again', () => {
        const groupId = 'Gastroenterologist',
          fullGroup = ds.items
            .filter(item => isListDataSourceGroupItem(item))
            .find(({ id }) => id === groupId)!;

        ds.select(fullGroup);
        expect(ds.isSelected(fullGroup)).to.be.true;

        ds.addFilter('member', 'firstName', 'Bob');
        ds.update();

        const filteredGroup = ds.items
            .filter(item => isListDataSourceGroupItem(item))
            .find(({ id }) => id === groupId)!,
          filteredMember = filteredGroup.members!.at(0)!;

        expect(filteredGroup.members).to.have.length(1);

        ds.deselect(filteredMember);
        ds.select(filteredMember);

        ds.removeFilter('member');
        ds.update();

        const restoredGroup = ds.items
            .filter(item => isListDataSourceGroupItem(item))
            .find(({ id }) => id === groupId)!,
          [firstMember, secondMember] = restoredGroup.members!;

        expect(ds.isSelected(restoredGroup)).to.be.true;
        expect(ds.isSelected(firstMember)).to.be.true;
        expect(ds.isSelected(secondMember)).to.be.true;

        ds.toggle(restoredGroup);

        expect(ds.isSelected(restoredGroup)).to.be.false;
        expect(ds.isSelected(firstMember)).to.be.false;
        expect(ds.isSelected(secondMember)).to.be.false;
      });
    });

    describe('getSelectedItems', () => {
      it('should return an empty array when nothing is selected', () => {
        ds = new ArrayListDataSource(people, { selects: 'single' });

        expect(ds.getSelectedItems()).to.deep.equal([]);
      });

      it('should return the selected item in single select mode', () => {
        ds = new ArrayListDataSource(people, { selects: 'single' });
        ds.select(ds.items.at(0)!);

        const selected = ds.getSelectedItems();

        expect(selected).to.have.length(1);
        expect(selected[0]).to.equal(people[0]);
      });

      it('should return all selected items in multiple select mode', () => {
        ds = new ArrayListDataSource(people, { selects: 'multiple' });
        ds.select(ds.items.at(0)!);
        ds.select(ds.items.at(1)!);

        const selected = ds.getSelectedItems();

        expect(selected).to.have.length(2);
        expect(selected).to.include(people[0]);
        expect(selected).to.include(people[1]);
      });

      it('should return the raw data objects, not wrapped items', () => {
        ds = new ArrayListDataSource(people, { selects: 'single' });
        ds.select(ds.items.at(0)!);

        const selected = ds.getSelectedItems();

        expect(selected[0]).to.not.have.property('type');
        expect(selected[0]).to.have.property('firstName');
      });

      it('should not include deselected items', () => {
        ds = new ArrayListDataSource(people, { selects: 'multiple' });
        ds.select(ds.items.at(0)!);
        ds.select(ds.items.at(1)!);
        ds.deselect(ds.items.at(0)!);

        const selected = ds.getSelectedItems();

        expect(selected).to.have.length(1);
        expect(selected[0]).to.equal(people[1]);
      });

      it('should return all items when selectAll is used', () => {
        ds = new ArrayListDataSource(people, { selects: 'multiple' });
        ds.selectAll();
        ds.update();

        const selected = ds.getSelectedItems();

        expect(selected).to.have.length(people.length);
      });

      it('should exclude items deselected after selectAll', () => {
        ds = new ArrayListDataSource(people, { selects: 'multiple' });
        ds.selectAll();
        ds.update();
        ds.deselect(ds.items.at(0)!);

        const selected = ds.getSelectedItems();

        expect(selected).to.have.length(people.length - 1);
        expect(selected).to.not.include(people[0]);
      });

      it('should return an empty array when selects is not set', () => {
        ds = new ArrayListDataSource(people);

        expect(ds.getSelectedItems()).to.deep.equal([]);
      });
    });
  });

  describe('sorting', () => {
    beforeEach(() => {
      ds = new ArrayListDataSource(people, { sortBy: 'firstName', sortDirection: 'asc' });
    });

    it('should have a sorting', () => {
      expect(ds.sort).to.deep.equal({ by: 'firstName', direction: 'asc' });
    });

    it('should have sorted the items in the constructor', () => {
      const firstNames = ds.items
        .filter(item => isListDataSourceDataItem(item))
        .map(({ data: { firstName } }) => firstName);

      expect(firstNames).to.deep.equal(['Ann', 'Ann', 'Bob', 'Jane', 'John']);
    });

    it('should sort in a descending direction', () => {
      ds.setSort('firstName', 'desc');
      ds.update();

      const firstNames = ds.items
        .filter(item => isListDataSourceDataItem(item))
        .map(({ data: { firstName } }) => firstName);

      expect(firstNames).to.deep.equal(['John', 'Jane', 'Bob', 'Ann', 'Ann']);
    });

    it('should sort numbers', () => {
      ds.setSort('id', 'desc');
      ds.update();

      const ids = ds.items.filter(item => isListDataSourceDataItem(item)).map(({ id }) => id);

      expect(ids).to.deep.equal([211, 201, 32, 3, 1]);
    });

    it('should sort dates', () => {
      const dates = [
        new Date(2024, 0, 3), // Wednesday
        new Date(2024, 0, 1), // Monday
        new Date(2024, 0, 6) // Saturday
      ];

      // Use a loose item type, since `PathKeys` recurses infinitely into the members of `Date`
      const dateDs = new ArrayListDataSource<Record<string, unknown>>(
        dates.map(date => ({ date })),
        { sortBy: 'date', sortDirection: 'asc' }
      );

      const sorted = dateDs.items
        .filter(item => isListDataSourceDataItem(item))
        .map(({ data: { date } }) => (date as Date).getDate());

      expect(sorted).to.deep.equal([1, 3, 6]);
    });

    it('should sort invalid dates before valid dates', () => {
      const dateDs = new ArrayListDataSource<Record<string, unknown>>(
        [
          { id: 'jan-3', date: new Date(2024, 0, 3) },
          { id: 'invalid', date: new Date('invalid') },
          { id: 'jan-1', date: new Date(2024, 0, 1) }
        ],
        { sortBy: 'date', sortDirection: 'asc' }
      );

      const ids = dateDs.items
        .filter(item => isListDataSourceDataItem(item))
        .map(({ data: { id } }) => id);

      expect(ids).to.deep.equal(['invalid', 'jan-1', 'jan-3']);
    });

    it('should sort ISO date strings with different offsets by time', () => {
      const dateDs = new ArrayListDataSource<Record<string, unknown>>(
        [
          { id: 'utc', date: '2024-01-01T23:00:00Z' },
          { id: 'offset', date: '2024-01-02T00:00:00+02:00' },
          { id: 'date-only', date: '2023-12-31' }
        ],
        { sortBy: 'date', sortDirection: 'asc' }
      );

      const ids = dateDs.items
        .filter(item => isListDataSourceDataItem(item))
        .map(({ data: { id } }) => id);

      expect(ids).to.deep.equal(['date-only', 'offset', 'utc']);
    });

    it('should reset the original order when removing a sort', () => {
      ds.setSort('profession', 'asc');
      ds.update();

      let professions = ds.items
        .filter(item => isListDataSourceDataItem(item))
        .map(({ data: { profession } }) => profession);

      expect(professions).to.deep.equal([
        'Endocrinologist',
        'Gastroenterologist',
        'Gastroenterologist',
        'Nephrologist',
        'Ophthalmologist'
      ]);

      ds.removeSort();
      ds.update();

      professions = ds.items
        .filter(item => isListDataSourceDataItem(item))
        .map(({ data: { profession } }) => profession);

      expect(professions).to.deep.equal([
        'Endocrinologist',
        'Nephrologist',
        'Ophthalmologist',
        'Gastroenterologist',
        'Gastroenterologist'
      ]);
    });
  });

  describe('updating', () => {
    beforeEach(() => {
      ds = new ArrayListDataSource(people);
    });

    it('should replace items when setData is called with new data', () => {
      const newPeople: Person[] = [
        {
          id: 100,
          firstName: 'Alice',
          lastName: 'Wonder',
          profession: 'Surgeon',
          status: 'Available',
          membership: 'Regular'
        }
      ];

      ds.setData(newPeople);
      ds.update();

      const items = ds.items.filter(item => isListDataSourceDataItem(item)).map(({ data }) => data);

      expect(items).to.have.length(1);
      expect(items[0]).to.deep.equal(newPeople[0]);
    });

    it('should update size after setData', () => {
      const newPeople: Person[] = [
        {
          id: 100,
          firstName: 'Alice',
          lastName: 'Wonder',
          profession: 'Surgeon',
          status: 'Available',
          membership: 'Regular'
        },
        {
          id: 101,
          firstName: 'Bob',
          lastName: 'Builder',
          profession: 'Surgeon',
          status: 'Busy',
          membership: 'Premium'
        }
      ];

      ds.setData(newPeople);
      ds.update();

      expect(ds.size).to.equal(2);
      expect(ds.totalSize).to.equal(2);
    });

    it('should handle setData with an empty array', () => {
      ds.setData([]);
      ds.update();

      expect(ds.items).to.have.length(0);
      expect(ds.size).to.equal(0);
    });

    it('should preserve filters when updating data', () => {
      ds.addFilter('status', 'status', 'Available');
      ds.update();

      const newPeople: Person[] = [
        {
          id: 100,
          firstName: 'Alice',
          lastName: 'Wonder',
          profession: 'Surgeon',
          status: 'Available',
          membership: 'Regular'
        },
        {
          id: 101,
          firstName: 'Bob',
          lastName: 'Builder',
          profession: 'Surgeon',
          status: 'Busy',
          membership: 'Premium'
        }
      ];

      ds.setData(newPeople);
      ds.update();

      const items = ds.items.filter(item => isListDataSourceDataItem(item)).map(({ data }) => data);

      expect(items).to.have.length(1);
      expect(items[0].firstName).to.equal('Alice');
    });

    it('should preserve sorting when updating data', () => {
      ds.setSort('firstName', 'asc');
      ds.update();

      const newPeople: Person[] = [
        {
          id: 100,
          firstName: 'Charlie',
          lastName: 'Brown',
          profession: 'Surgeon',
          status: 'Available',
          membership: 'Regular'
        },
        {
          id: 101,
          firstName: 'Alice',
          lastName: 'Wonder',
          profession: 'Surgeon',
          status: 'Available',
          membership: 'Premium'
        }
      ];

      ds.setData(newPeople);
      ds.update();

      const items = ds.items.filter(item => isListDataSourceDataItem(item)).map(({ data }) => data);

      expect(items[0].firstName).to.equal('Alice');
      expect(items[1].firstName).to.equal('Charlie');
    });

    it('should preserve selection when updating data', () => {
      ds = new ArrayListDataSource(people, { selects: 'multiple' });

      ds.select(ds.items.at(0)!);
      ds.select(ds.items.at(2)!);

      expect(ds.selection.size).to.equal(2);

      ds.setData([...people]);
      ds.update();

      expect(ds.selection.size).to.equal(2);
      expect(ds.isSelected(ds.items.at(0))).to.be.true;
      expect(ds.isSelected(ds.items.at(2))).to.be.true;
    });

    it('should remove selection for deleted items after setData', () => {
      ds = new ArrayListDataSource(people, { selects: 'multiple' });

      ds.select(ds.items.at(0)!);
      ds.select(ds.items.at(1)!);

      expect(ds.selection.size).to.equal(2);

      // Remove the first person from the data
      ds.setData(people.slice(1));
      ds.update();

      expect(ds.selection.size).to.equal(1);
      expect(ds.isSelected(ds.items.at(0))).to.be.true;
    });

    it('should emit sl-selection-change when a selected item is removed', () => {
      ds = new ArrayListDataSource(people, { selects: 'multiple' });

      ds.select(ds.items.at(0)!);

      const onSelectionChange = spy();
      ds.addEventListener('sl-selection-change', onSelectionChange);

      // Remove the first person (which is selected)
      ds.setData(people.slice(1));

      expect(onSelectionChange).to.have.been.calledOnce;
    });

    it('should not emit sl-selection-change when no selected items are removed', () => {
      ds = new ArrayListDataSource(people, { selects: 'multiple' });

      ds.select(ds.items.at(0)!);

      const onSelectionChange = spy();
      ds.addEventListener('sl-selection-change', onSelectionChange);

      // Replace data but keep all items (selection stays intact)
      ds.setData([...people]);

      expect(onSelectionChange).not.to.have.been.called;
    });

    it('should recalculate groups after setData and update', () => {
      ds = new ArrayListDataSource(people, { groupBy: 'profession' });

      const groupsBefore = ds.items
        .filter(item => isListDataSourceGroupItem(item))
        .map(({ label }) => label);

      expect(groupsBefore).to.deep.equal([
        'Endocrinologist',
        'Gastroenterologist',
        'Nephrologist',
        'Ophthalmologist'
      ]);

      // Replace with data that has different professions
      ds.setData([
        {
          id: 100,
          firstName: 'Alice',
          lastName: 'Wonder',
          profession: 'Surgeon',
          status: 'Available',
          membership: 'Regular'
        },
        {
          id: 101,
          firstName: 'Bob',
          lastName: 'Builder',
          profession: 'Dermatologist',
          status: 'Busy',
          membership: 'Premium'
        }
      ]);
      ds.update();

      const groupsAfter = ds.items
        .filter(item => isListDataSourceGroupItem(item))
        .map(({ label }) => label);

      expect(groupsAfter).to.deep.equal(['Dermatologist', 'Surgeon']);
    });

    it('should remember collapsed group state after setData when the group still exists', () => {
      ds = new ArrayListDataSource(people, { groupBy: 'profession' });

      // Collapse the 'Nephrologist' group
      ds.collapseGroup('Nephrologist');
      ds.update();

      expect(ds.isGroupCollapsed('Nephrologist')).to.be.true;

      // Update with data that still contains the 'Nephrologist' group
      ds.setData([
        {
          id: 1,
          firstName: 'Ann',
          lastName: 'A',
          profession: 'Nephrologist',
          status: 'Available',
          membership: 'Regular'
        },
        {
          id: 2,
          firstName: 'Bob',
          lastName: 'B',
          profession: 'Endocrinologist',
          status: 'Busy',
          membership: 'Premium'
        }
      ]);
      ds.update();

      expect(ds.isGroupCollapsed('Nephrologist')).to.be.true;
      expect(ds.isGroupCollapsed('Endocrinologist')).to.be.false;

      // Verify the collapsed group's members are hidden
      const types = ds.items.map(({ type }) => type);

      expect(types).to.deep.equal(['group', 'data', 'group']);
    });

    it('should remember collapsed state even for groups no longer present in the data', () => {
      ds = new ArrayListDataSource(people, { groupBy: 'profession' });

      // Collapse 'Ophthalmologist'
      ds.collapseGroup('Ophthalmologist');
      ds.update();

      expect(ds.isGroupCollapsed('Ophthalmologist')).to.be.true;

      // Replace with data that does not contain 'Ophthalmologist'
      ds.setData([
        {
          id: 1,
          firstName: 'Ann',
          lastName: 'A',
          profession: 'Surgeon',
          status: 'Available',
          membership: 'Regular'
        },
        {
          id: 2,
          firstName: 'Bob',
          lastName: 'B',
          profession: 'Dermatologist',
          status: 'Busy',
          membership: 'Premium'
        }
      ]);
      ds.update();

      // The collapsed state is still remembered
      expect(ds.isGroupCollapsed('Ophthalmologist')).to.be.true;
      expect(ds.isGroupCollapsed('Surgeon')).to.be.false;
      expect(ds.isGroupCollapsed('Dermatologist')).to.be.false;
    });
  });

  describe('reordering', () => {
    it('should persist reordered items', () => {
      ds = new ArrayListDataSource(people);

      const ann = ds.items.find(
          (item): item is ListDataSourceDataItem<Person> =>
            isListDataSourceDataItem(item) && item.data.id === 1
        )!,
        bob = ds.items.find(
          (item): item is ListDataSourceDataItem<Person> =>
            isListDataSourceDataItem(item) && item.data.id === 32
        )!;

      ds.reorder(bob, ann, 'before');

      const ids = ds.items
        .filter((item): item is ListDataSourceDataItem<Person> => isListDataSourceDataItem(item))
        .map(({ data }) => data.id);

      expect(ids).to.deep.equal([32, 1, 211, 201, 3]);
    });

    it('should persist reordered items within a group', () => {
      ds = new ArrayListDataSource(people, { groupBy: 'profession' });

      const annJohnson = ds.items.find(
          (item): item is ListDataSourceDataItem<Person> =>
            isListDataSourceDataItem(item) && item.data.id === 3
        )!,
        bob = ds.items.find(
          (item): item is ListDataSourceDataItem<Person> =>
            isListDataSourceDataItem(item) && item.data.id === 32
        )!;

      ds.reorder(bob, annJohnson, 'before');

      const gastroGroupMembers = ds.items
        .filter(
          (item): item is ListDataSourceDataItem<Person> =>
            isListDataSourceDataItem(item) && item.data.profession === 'Gastroenterologist'
        )
        .map(({ data }) => data.id);

      expect(gastroGroupMembers).to.deep.equal([32, 3]);

      ds.update();

      const persistedGroupMembers = ds.items
        .filter(
          (item): item is ListDataSourceDataItem<Person> =>
            isListDataSourceDataItem(item) && item.data.profession === 'Gastroenterologist'
        )
        .map(({ data }) => data.id);

      expect(persistedGroupMembers).to.deep.equal([32, 3]);
    });

    it('should reorder complete groups when dragging a group', () => {
      ds = new ArrayListDataSource(people, { groupBy: 'profession' });

      const groups = ds.items.filter((item): item is ListDataSourceGroupItem<Person> =>
          isListDataSourceGroupItem(item)
        ),
        endocrinologist = groups.find(group => group.label === 'Endocrinologist')!,
        gastroenterologist = groups.find(group => group.label === 'Gastroenterologist')!;

      ds.reorder(gastroenterologist, endocrinologist, 'before');

      const groupLabels = ds.items
        .filter((item): item is ListDataSourceGroupItem<Person> => isListDataSourceGroupItem(item))
        .map(({ label }) => label);

      expect(groupLabels).to.deep.equal([
        'Gastroenterologist',
        'Endocrinologist',
        'Nephrologist',
        'Ophthalmologist'
      ]);
    });

    it('should keep items from filtered out groups when reordering visible groups', () => {
      ds = new ArrayListDataSource(people, { groupBy: 'profession' });

      ds.addFilter('visible-group-1', 'profession', 'Endocrinologist');
      ds.addFilter('visible-group-2', 'profession', 'Gastroenterologist');
      ds.update();

      const visibleGroups = ds.items.filter((item): item is ListDataSourceGroupItem<Person> =>
          isListDataSourceGroupItem(item)
        ),
        endocrinologist = visibleGroups.find(group => group.label === 'Endocrinologist')!,
        gastroenterologist = visibleGroups.find(group => group.label === 'Gastroenterologist')!;

      ds.reorder(gastroenterologist, endocrinologist, 'before');

      const allIds = people.map(({ id }) => id).sort((a, b) => a - b),
        unfilteredIds = ds.unfilteredItems.map(({ data }) => data.id).sort((a, b) => a - b);

      expect(ds.totalSize).to.equal(people.length);
      expect(unfilteredIds).to.deep.equal(allIds);
    });
  });
});
