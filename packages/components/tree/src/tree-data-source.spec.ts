import { beforeEach, describe, expect, it } from 'vitest';
import { NestedTreeDataSource } from './nested-tree-data-source.js';
import {
  TreeDataSource,
  type TreeDataSourceNode,
  type TreeDataSourceOptions
} from './tree-data-source';

type TestItem = {
  id: number | string;
  name: string;
  children?: TestItem[];
};

const TEST_ITEMS: TestItem[] = [
  { id: 1, name: 'Item 1' },
  { id: 2, name: 'Item 2' },
  { id: '2.1', name: 'Item 2.1' },
  { id: '2.2', name: 'Item 2.2' }
];

const TEST_NODES: Array<TreeDataSourceNode<TestItem>> = [
  {
    id: 1,
    dataNode: TEST_ITEMS[0],
    expandable: false,
    expanded: false,
    label: 'Item 1',
    level: 0,
    type: 'node'
  },
  {
    id: 2,
    dataNode: TEST_ITEMS[1],
    expandable: true,
    expanded: true,
    label: 'Item 2',
    level: 0,
    type: 'node'
  },
  {
    id: '2.1',
    dataNode: TEST_ITEMS[2],
    expandable: false,
    expanded: false,
    label: 'Item 2.1',
    level: 1,
    type: 'node'
  },
  {
    id: '2.2',
    dataNode: TEST_ITEMS[3],
    expandable: false,
    expanded: false,
    label: 'Item 2.2',
    level: 1,
    type: 'node'
  }
];

TEST_NODES[1].children = [TEST_NODES[2], TEST_NODES[3]];
TEST_NODES[2].parent = TEST_NODES[1];
TEST_NODES[3].parent = TEST_NODES[1];

class TestTreeDataSource extends TreeDataSource<TestItem> {
  override nodes: Array<TreeDataSourceNode<TestItem>>;
  override items: Array<TreeDataSourceNode<TestItem>>;
  override size: number;

  constructor(
    nodes: Array<TreeDataSourceNode<TestItem>>,
    options?: TreeDataSourceOptions<TestItem>
  ) {
    super(options);

    this.items = this.nodes = nodes;
    this.size = this.nodes.length;
  }

  override update(): void {}
}

describe('TreeDataSource', () => {
  let ds: TestTreeDataSource;

  describe('disabled descendants', () => {
    type Item = { id: number; disabled: boolean; selected: boolean; children?: Item[] };

    let source: NestedTreeDataSource<Item>;

    beforeEach(() => {
      source = new NestedTreeDataSource<Item>(
        [
          {
            id: 1,
            disabled: false,
            selected: false,
            children: [
              { id: 2, disabled: true, selected: true },
              { id: 3, disabled: true, selected: false },
              { id: 4, disabled: false, selected: false }
            ]
          }
        ],
        {
          getId: ({ id }) => id,
          getLabel: ({ id }) => String(id),
          getChildren: item => ('children' in item ? item.children : undefined),
          isDisabled: ({ disabled }) => disabled,
          isSelected: ({ selected }) => selected,
          isExpandable: item => 'children' in item,
          isExpanded: () => true,
          multiple: true
        }
      );
      source.update();
    });

    it('should preserve disabled descendants when selecting and deselecting an ancestor', () => {
      const parent = source.nodes[0],
        [selected, unselected, enabled] = parent.children!;

      source.select(parent);

      expect(selected.selected).to.be.true;
      expect(unselected.selected).to.be.false;
      expect(enabled.selected).to.be.true;
      expect(source.selection.has(selected)).to.be.true;
      expect(source.selection.has(unselected)).to.be.false;

      source.deselect(parent);

      expect(selected.selected).to.be.true;
      expect(unselected.selected).to.be.false;
      expect(enabled.selected).to.be.false;
      expect(source.selection.has(selected)).to.be.true;
      expect(source.selection.has(unselected)).to.be.false;
    });

    it('should keep a parent selected after synchronizing an unchecked disabled child', () => {
      type Item = { id: number; disabled: boolean; children?: Item[] };

      const source = new NestedTreeDataSource<Item>(
          [
            {
              id: 1,
              disabled: false,
              children: [
                { id: 2, disabled: false },
                { id: 3, disabled: true }
              ]
            }
          ],
          {
            getId: ({ id }) => id,
            getLabel: ({ id }) => String(id),
            getChildren: item => ('children' in item ? item.children : undefined),
            isDisabled: ({ disabled }) => disabled,
            isExpandable: item => 'children' in item,
            multiple: true
          }
        ),
        parent = source.nodes[0],
        [enabled, disabled] = parent.children!;

      source.select(parent);

      expect(parent.selected).to.be.true;
      expect(parent.indeterminate).to.be.false;
      expect(source.selection.has(parent)).to.be.true;
      expect(enabled.selected).to.be.true;
      expect(disabled.selected).not.to.be.true;

      source.update();

      expect(enabled.selected).to.be.true;
      expect(disabled.selected).not.to.be.true;
      expect(parent.selected).to.be.true;
      expect(parent.indeterminate).to.be.false;
      expect(source.selection.has(parent)).to.be.true;
    });

    it('should preserve disabled descendants during bulk selection updates', () => {
      const [selected, unselected, enabled] = source.nodes[0].children!;

      source.selectAll();

      expect(selected.selected).to.be.true;
      expect(unselected.selected).to.be.false;
      expect(enabled.selected).to.be.true;

      source.deselectAll();

      expect(selected.selected).to.be.true;
      expect(unselected.selected).to.be.false;
      expect(enabled.selected).to.be.false;
      expect(source.selection.has(selected)).to.be.true;
      expect(source.selection.has(unselected)).to.be.false;
    });

    it('should continue cascading to enabled descendants beneath a disabled branch', () => {
      const parent = source.nodes[0],
        branch = parent.children![1],
        child = { ...parent.children![2], id: 5, parent: branch };

      branch.expandable = true;
      branch.children = [child];
      branch.indeterminate = true;

      source.select(parent);
      source.update();

      expect(branch.selected).to.be.false;
      expect(branch.indeterminate).to.be.true;
      expect(source.selection.has(branch)).to.be.false;
      expect(child.selected).to.be.true;
      expect(source.selection.has(child)).to.be.true;

      source.deselect(parent);
      source.update();

      expect(branch.selected).to.be.false;
      expect(branch.indeterminate).to.be.true;
      expect(source.selection.has(branch)).to.be.false;
      expect(child.selected).to.be.false;
      expect(source.selection.has(child)).to.be.false;
    });

    it('should preserve a disabled parent when synchronizing enabled descendants', () => {
      const parent = source.nodes[0],
        enabled = parent.children![2];

      parent.disabled = true;
      parent.selected = false;
      parent.indeterminate = true;
      source.selection.delete(parent);
      parent.children![0].disabled = false;
      parent.children![1].disabled = false;
      parent.children![1].selected = true;
      source.select(enabled);
      source.update();

      expect(parent.selected).to.be.false;
      expect(parent.indeterminate).to.be.true;
      expect(source.selection.has(parent)).to.be.false;
      expect(enabled.selected).to.be.true;
    });
  });

  describe('defaults', () => {
    beforeEach(() => {
      ds = new TestTreeDataSource(TEST_NODES);
    });

    it('should not support multiple selection', () => {
      expect(ds.multiple).not.to.be.true;
    });

    it('should have a nodes property', () => {
      expect(ds.nodes).to.be.an('array');
    });

    it('should have an items property', () => {
      expect(ds.items).to.be.an('array');
    });

    it('should have a size property', () => {
      expect(ds.size).to.be.a('number');
    });

    it('should have an empty selection', () => {
      expect(ds.selection.size).to.equal(0);
    });

    it('should not have a filter', () => {
      expect(ds.filters).to.be.empty;
    });

    it('should not have a sort', () => {
      expect(ds.sort).to.be.undefined;
    });
  });

  describe('filtering', () => {
    beforeEach(() => {
      ds = new TestTreeDataSource(TEST_NODES);
    });

    it('should throw an error when calling addFilter', () => {
      expect(() => ds.addFilter('dummy', 'dummy')).to.throw(
        'Filtering is not yet supported in tree data sources.'
      );
    });

    it('should throw an error when calling removeFilter', () => {
      expect(() => ds.removeFilter('dummy')).to.throw(
        'Filtering is not yet supported in tree data sources.'
      );
    });
  });

  describe('selection', () => {
    describe('single', () => {
      beforeEach(() => {
        ds = new TestTreeDataSource(TEST_NODES);
      });

      it('should not support multiple selection', () => {
        expect(ds.multiple).not.to.be.true;
      });

      it('should start with an empty selection', () => {
        expect(ds.selection.size).to.equal(0);
      });

      it('should only allow a single selected node at a time', () => {
        ds.select(ds.nodes[0]);
        expect(ds.selection.size).to.equal(1);

        ds.select(ds.nodes[1]);
        expect(ds.selection.size).to.equal(1);
      });

      it('should replace an initially selected disabled node when selecting an enabled node', () => {
        const source = new NestedTreeDataSource(
            [
              { id: 1, disabled: true, selected: true },
              { id: 2, disabled: false, selected: false }
            ],
            {
              getId: ({ id }) => id,
              getLabel: ({ id }) => String(id),
              getChildren: () => undefined,
              isDisabled: ({ disabled }) => disabled,
              isExpandable: () => false,
              isSelected: ({ selected }) => selected
            }
          ),
          [disabled, enabled] = source.nodes;

        expect(source.multiple).not.to.be.true;
        expect(disabled.selected).to.be.true;
        expect(source.selection.has(disabled)).to.be.true;

        source.select(enabled);

        expect(disabled.selected).to.be.false;
        expect(enabled.selected).to.be.true;
        expect(Array.from(source.selection)).to.deep.equal([enabled]);
      });

      it('should allow deselecting the currently selected node', () => {
        ds.select(ds.nodes[0]);
        expect(ds.selection.size).to.equal(1);

        ds.deselect(ds.nodes[0]);
        expect(ds.selection.size).to.equal(0);
      });

      it('should allow deselecting all nodes', () => {
        ds.select(ds.nodes[0]);
        expect(ds.selection.size).to.equal(1);

        ds.deselectAll();
        expect(ds.selection.size).to.equal(0);
      });
    });

    describe('multiple', () => {
      beforeEach(() => {
        ds = new TestTreeDataSource(TEST_NODES, { multiple: true });
      });

      it('should support multiple selection', () => {
        expect(ds.multiple).to.be.true;
      });

      it('should start with an empty selection', () => {
        expect(ds.selection.size).to.equal(0);
      });

      it('should allow multiple selected nodes', () => {
        ds.select(ds.nodes[0]);
        expect(ds.selection.size).to.equal(1);

        ds.select(ds.nodes[1]);
        expect(ds.selection.size).to.equal(4);
      });

      it('should allow deselecting a node', () => {
        ds.select(ds.nodes[0]);
        ds.select(ds.nodes[1]);
        expect(ds.selection.size).to.equal(4);

        ds.deselect(ds.nodes[0]);
        expect(ds.selection.size).to.equal(3);
      });

      it('should allow selecting all nodes', () => {
        ds.selectAll();
        expect(ds.selection.size).to.equal(TEST_ITEMS.length);
      });

      it('should allow deselecting all nodes', () => {
        ds.select(ds.nodes[0]);
        ds.select(ds.nodes[1]);
        expect(ds.selection.size).to.equal(4);

        ds.deselectAll();
        expect(ds.selection.size).to.equal(0);
      });

      it('should select all child nodes when a parent node is selected', () => {
        ds.select(ds.nodes[1]);

        expect(ds.nodes[2].selected).to.be.true;
        expect(ds.nodes[3].selected).to.be.true;
      });

      it('should deselect all child nodes when a parent node is deselected', () => {
        ds.select(ds.nodes[1]);
        ds.deselect(ds.nodes[1]);

        expect(ds.nodes[2].selected).to.be.false;
        expect(ds.nodes[3].selected).to.be.false;
      });

      it('should mark a parent node as indeterminate when some of its children are selected', () => {
        ds.select(ds.nodes[2]);

        expect(ds.nodes[1].indeterminate).to.be.true;
        expect(ds.nodes[1].selected).to.be.false;
      });

      it('should mark a parent node as selected when all its children are selected', () => {
        ds.select(ds.nodes[2]);
        ds.select(ds.nodes[3]);

        expect(ds.nodes[1].indeterminate).to.be.false;
        expect(ds.nodes[1].selected).to.be.true;
      });
    });
  });

  describe('sorting', () => {
    beforeEach(() => {
      ds = new TestTreeDataSource(TEST_NODES);
    });

    it('should have a sort after calling setSort', () => {
      ds.setSort('name', 'asc');

      expect(ds.sort).to.deep.equal({ by: 'name', direction: 'asc' });
    });

    it('should remove the sort after calling removeSort', () => {
      ds.setSort('name', 'asc');
      ds.removeSort();

      expect(ds.sort).to.be.undefined;
    });
  });
});
