import { type Icon } from '@sl-design-system/icon';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { type MockInstance, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { FlatTreeDataSource } from './flat-tree-data-source.js';
import { NestedTreeDataSource } from './nested-tree-data-source.js';
import './register.js';
import { type TreeDataSourceNode } from './tree-data-source.js';
import { type TreeNode } from './tree-node.js';
import { type Tree } from './tree.js';
import { Basic, Selectable } from './tree.stories.js';

declare global {
  interface ARIAMixin {
    // Explicitly declare this since older versions of
    // TypeScript's lib.dom.d.ts don't have it yet.
    ariaControlsElements: readonly Element[] | null;
  }
}

interface FlatDataNode {
  id: number;
  expandable: boolean;
  level: number;
  name: string;
}

interface NestedDataNode {
  id: number;
  name: string;
  description?: string;
  children?: NestedDataNode[];
}

const flatData: FlatDataNode[] = [
  {
    id: 0,
    expandable: true,
    level: 0,
    name: 'Actions'
  },
  {
    id: 1,
    expandable: false,
    level: 1,
    name: 'Button'
  },
  {
    id: 2,
    expandable: true,
    level: 0,
    name: 'Navigation'
  },
  {
    id: 3,
    expandable: true,
    level: 1,
    name: 'Tree'
  },
  {
    id: 4,
    expandable: false,
    level: 2,
    name: 'Flat Data Source'
  },
  {
    id: 5,
    expandable: false,
    level: 2,
    name: 'Nested Data Source'
  }
];

const nestedData: NestedDataNode[] = [
  {
    id: 0,
    name: 'Actions',
    description: 'Actions description',
    children: [{ id: 1, name: 'Button', description: 'Button description' }]
  },
  {
    id: 2,
    name: 'Navigation',
    description: 'Navigation description',
    children: [
      {
        id: 3,
        name: 'Tree',
        children: [
          { id: 4, name: 'Flat Data Source' },
          { id: 5, name: 'Nested Data Source' }
        ]
      }
    ]
  }
];

describe('sl-tree', () => {
  let el: Tree;

  it('should toggle H3B disabled state in the Basic story while its branch is collapsed', async () => {
    const source = new FlatTreeDataSource(
        [
          { id: 1, name: 'Parent', level: 0 },
          { id: 2, name: 'H3B', level: 1 }
        ],
        {
          getId: ({ id }) => id,
          getLabel: ({ name }) => name,
          getLevel: ({ level }) => level,
          isExpandable: ({ level }) => level === 0,
          isExpanded: () => true,
          isSelected: ({ name }) => name === 'H3B'
        }
      ),
      content = Basic.render!({ dataSource: source, hideGuides: false }, {} as never),
      container = await fixture<HTMLDivElement>(html`<div>${content}</div>`),
      checkbox = container.querySelector<HTMLInputElement>('input[type="checkbox"]')!,
      tree = container.querySelector<Tree>('sl-tree')!,
      parent = source.nodes[0],
      node = parent.children![0];

    await userEvent.click(checkbox);
    await tree.updateComplete;

    expect(node.disabled).to.be.true;
    expect(node.selected).to.be.true;
    expect(tree.renderRoot.querySelector('[id="2"]')).to.have.attribute('aria-disabled', 'true');

    source.collapse(parent);
    await tree.updateComplete;
    await userEvent.click(checkbox);

    expect(node.disabled).to.be.false;
    expect(node.selected).to.be.true;

    source.expand(parent);
    await tree.updateComplete;

    expect(tree.renderRoot.querySelector('[id="2"]')).not.to.have.attribute('aria-disabled');
  });

  it('should toggle Biology disabled state in the Selectable story while its branch is collapsed', async () => {
    const source = new NestedTreeDataSource<NestedDataNode>(
        [{ id: 1, name: 'Science', children: [{ id: 2, name: 'Biology' }] }],
        {
          getId: ({ id }) => id,
          getLabel: ({ name }) => name,
          getChildren: ({ children }) => children,
          isExpandable: ({ children }) => !!children,
          isExpanded: () => true,
          isSelected: ({ name }) => name === 'Biology',
          multiple: true
        }
      ),
      content = Selectable.render!({ dataSource: source, hideGuides: true }, {} as never),
      container = await fixture<HTMLDivElement>(html`<div>${content}</div>`),
      checkbox = container.querySelector<HTMLInputElement>('input[type="checkbox"]')!,
      tree = container.querySelector<Tree>('sl-tree')!,
      parent = source.nodes[0],
      node = parent.children![0];

    await userEvent.click(checkbox);
    await tree.updateComplete;

    expect(node.disabled).to.be.true;
    expect(node.selected).to.be.true;
    expect(tree.renderRoot.querySelector('[id="2"]')).to.have.attribute('aria-disabled', 'true');

    source.collapse(parent);
    await tree.updateComplete;
    await userEvent.click(checkbox);

    expect(node.disabled).to.be.false;
    expect(node.selected).to.be.true;

    source.expand(parent);
    await tree.updateComplete;

    expect(tree.renderRoot.querySelector('[id="2"]')).not.to.have.attribute('aria-disabled');
  });

  it('should update Science to indeterminate when Biology is re-enabled after selecting Science', async () => {
    const source = new NestedTreeDataSource<NestedDataNode>(
        [
          {
            id: 1,
            name: 'Science',
            children: [
              { id: 2, name: 'Biology', children: [{ id: 4, name: 'Cell Structure' }] },
              { id: 3, name: 'Chemistry', children: [{ id: 5, name: 'Chemical Bonding' }] }
            ]
          }
        ],
        {
          getId: ({ id }) => id,
          getLabel: ({ name }) => name,
          getChildren: ({ children }) => children,
          isExpandable: ({ children }) => !!children,
          isSelectable: ({ children }) => !!children,
          isExpanded: ({ name }) => name === 'Science',
          multiple: true
        }
      ),
      content = Selectable.render!({ dataSource: source, hideGuides: true }, {} as never),
      container = await fixture<HTMLDivElement>(html`<div>${content}</div>`),
      checkbox = container.querySelector<HTMLInputElement>('input[type="checkbox"]')!,
      tree = container.querySelector<Tree>('sl-tree')!,
      science = source.nodes[0],
      [biology, chemistry] = science.children!,
      scienceRow = tree.renderRoot.querySelector<HTMLElement>('sl-tree-node[id="1"]')!;

    await userEvent.click(checkbox);
    await tree.updateComplete;

    expect(biology.disabled).to.be.true;
    expect(biology.selected).not.to.be.true;

    scienceRow.focus();
    await userEvent.keyboard('{Space}');
    await tree.updateComplete;
    await expect.poll(() => scienceRow.getAttribute('aria-selected')).to.equal('true');

    expect(science.selected).to.be.true;
    expect(science.indeterminate).to.be.false;
    expect(source.selection.has(science)).to.be.true;
    expect(chemistry.selected).to.be.true;
    expect(biology.selected).not.to.be.true;
    expect(scienceRow.shadowRoot?.querySelector('sl-checkbox')).to.have.property('checked', true);

    await userEvent.click(checkbox);
    await tree.updateComplete;
    await expect.poll(() => scienceRow.getAttribute('aria-selected')).to.equal('false');

    expect(biology.disabled).to.be.false;
    expect(biology.selected).not.to.be.true;
    expect(chemistry.selected).to.be.true;
    expect(science.selected).to.be.false;
    expect(science.indeterminate).to.be.true;
    expect(source.selection.has(science)).to.be.false;
    expect(scienceRow.shadowRoot?.querySelector('sl-checkbox')).to.have.property(
      'indeterminate',
      true
    );
  });

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-tree></sl-tree>`);
    });

    it('should have a treegrid role', () => {
      const wrapper = el.renderRoot.querySelector('[part="wrapper"]');

      expect(wrapper).to.have.attribute('role', 'treegrid');
    });

    it('should expose the dimensions of an empty treegrid', () => {
      expect(el.wrapper).to.have.attribute('aria-colcount', '1');
      expect(el.wrapper).to.have.attribute('aria-rowcount', '0');
    });

    it('should not hide the indentation guides', () => {
      expect(el).to.not.have.attribute('hide-guides');
      expect(el.hideGuides).not.to.be.true;
    });

    it('should not have a data source', () => {
      expect(el.dataSource).to.be.undefined;
    });

    it('should proxy the aria-label attribute to the wrapper element', async () => {
      const wrapper = el.renderRoot.querySelector('[part="wrapper"]');

      el.setAttribute('aria-label', 'Label');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el).to.not.have.attribute('aria-label');
      expect(wrapper).to.have.attribute('aria-label', 'Label');
    });

    it('should proxy the aria-labelledby attribute to the wrapper element', async () => {
      const wrapper = el.renderRoot.querySelector('[part="wrapper"]');

      el.setAttribute('aria-labelledby', 'id');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el).to.not.have.attribute('aria-labelledby');
      expect(wrapper).to.have.attribute('aria-labelledby', 'id');
    });

    it('should not have any tree nodes', () => {
      const nodes = el.renderRoot.querySelectorAll('sl-tree-node');

      expect(nodes).to.have.lengthOf(0);
    });
  });

  it('should forward the disabled state when expanding a flat-data branch', async () => {
    const source = new FlatTreeDataSource(
      [
        { id: 1, name: 'Lower school', level: 0, disabled: false },
        { id: 2, name: 'M1B', level: 1, disabled: true }
      ],
      {
        getId: ({ id }) => id,
        getLabel: ({ name }) => name,
        getLevel: ({ level }) => level,
        isDisabled: ({ disabled }) => disabled,
        isExpandable: ({ level }) => level === 0
      }
    );

    el = await fixture(html`<sl-tree .dataSource=${source}></sl-tree>`);
    expect(el.renderRoot.querySelectorAll('sl-tree-node')).to.have.length(1);

    source.expand(source.nodes[0]);
    await el.updateComplete;

    const nodes = el.renderRoot.querySelectorAll('sl-tree-node');

    expect(nodes).to.have.length(2);
    await nodes[1].updateComplete;

    expect(nodes[0].disabled).not.to.be.true;
    expect(nodes[0]).not.to.have.attribute('aria-disabled');
    expect(nodes[1].disabled).to.be.true;
    expect(nodes[1]).to.have.attribute('disabled');
    expect(nodes[1]).to.have.attribute('aria-disabled', 'true');
  });

  it('should expose all expanded rows in the row count when only some rows are rendered', async () => {
    type Item = { id: number; children?: Item[] };

    const source = new NestedTreeDataSource<Item>(
      [
        {
          id: 0,
          children: Array.from({ length: 100 }, (_, index) => ({ id: index + 1 }))
        }
      ],
      {
        getChildren: item => ('children' in item ? item.children : undefined),
        getId: ({ id }) => id,
        getLabel: ({ id }) => `Node ${id}`,
        isExpandable: item => 'children' in item,
        isExpanded: () => true
      }
    );

    el = await fixture(html`
      <sl-tree
        .dataSource=${source}
        .renderer=${(node: TreeDataSourceNode<{ id: number }>) =>
          html`<span style="display: inline-block; block-size: 32px">${node.label}</span>`}
        style="block-size: 128px; overflow: auto"></sl-tree>
    `);

    await expect
      .poll(() => el.renderRoot.querySelectorAll('sl-tree-node').length)
      .to.be.greaterThan(0);
    // `expect.poll` only exposes the `Date` overload of `within`, so check the upper bound here
    expect(el.renderRoot.querySelectorAll('sl-tree-node')).to.have.length.within(1, 100);

    expect(source.items).to.have.length(101);
    expect(el.wrapper).to.have.attribute('aria-rowcount', '101');
    expect(el.wrapper).to.have.attribute('aria-colcount', '1');

    el.scrollTop = 1000;

    await expect
      .poll(() => Number(el.renderRoot.querySelector('sl-tree-node')?.ariaRowIndex ?? 0))
      .to.be.greaterThan(1);

    expect(el.renderRoot.querySelectorAll('sl-tree-node').length).to.be.lessThan(101);
    expect(el.wrapper).to.have.attribute('aria-rowcount', '101');
    el.renderRoot.querySelectorAll('sl-tree-node').forEach(node => {
      expect(node.ariaRowIndex).to.equal(String(Number(node.getAttribute('data-index')) + 1));
    });
  });

  describe('accessibility', () => {
    let ds: NestedTreeDataSource;

    beforeEach(async () => {
      ds = new NestedTreeDataSource(nestedData, {
        getAriaDescription: ({ description }) => description ?? undefined,
        getChildren: ({ children }) => children,
        getId: item => item.id,
        getLabel: ({ name }) => name,
        isExpandable: ({ children }) => !!children,
        isExpanded: () => true
      });

      el = await fixture(html`<sl-tree .dataSource=${ds}></sl-tree>`);
    });

    it('should expose the dimensions of the treegrid', () => {
      expect(el.wrapper).to.have.attribute('aria-colcount', '1');
      expect(el.wrapper).to.have.attribute('aria-rowcount', '6');
    });

    it('should update the row count and indices when a branch is collapsed', async () => {
      ds.collapse(ds.nodes[0]);
      await el.updateComplete;

      const rowIndices = Array.from(el.renderRoot.querySelectorAll('sl-tree-node')).map(
        node => node.ariaRowIndex
      );

      expect(el.wrapper).to.have.attribute('aria-rowcount', '5');
      expect(rowIndices).to.deep.equal(['1', '2', '3', '4', '5']);
    });

    it('should have an aria-label for each node', () => {
      const labels = Array.from(el.renderRoot.querySelectorAll('sl-tree-node')).map(
        node => node.ariaLabel
      );

      expect(labels).to.deep.equal([
        'Actions',
        'Button',
        'Navigation',
        'Tree',
        'Flat Data Source',
        'Nested Data Source'
      ]);
    });

    it('should have an aria-description for each node if provided', () => {
      const descriptions = Array.from(el.renderRoot.querySelectorAll('sl-tree-node')).map(
        node => node.ariaDescription
      );

      expect(descriptions).to.deep.equal([
        'Actions description',
        'Button description',
        'Navigation description',
        null,
        null,
        null
      ]);
    });

    it('should have an aria-level for each node', () => {
      const levels = Array.from(el.renderRoot.querySelectorAll('sl-tree-node')).map(
        node => node.ariaLevel
      );

      expect(levels).to.deep.equal(['1', '2', '1', '2', '3', '3']);
    });

    it('should have an aria-rowindex for each node', () => {
      const rowIndices = Array.from(el.renderRoot.querySelectorAll('sl-tree-node')).map(
        node => node.ariaRowIndex
      );

      expect(rowIndices).to.deep.equal(['1', '2', '3', '4', '5', '6']);
    });

    it('should have an aria-posinset for each node', () => {
      const posInSet = Array.from(el.renderRoot.querySelectorAll('sl-tree-node')).map(
        node => node.ariaPosInSet
      );

      expect(posInSet).to.deep.equal(['1', '1', '2', '1', '1', '2']);
    });

    it('should have an aria-setsize for each node', () => {
      const setSize = Array.from(el.renderRoot.querySelectorAll('sl-tree-node')).map(
        node => node.ariaSetSize
      );

      expect(setSize).to.deep.equal(['2', '1', '2', '1', '2', '2']);
    });

    it('should have an aria-controls for each node with children', () => {
      const nodes = Array.from(el.renderRoot.querySelectorAll('sl-tree-node')),
        controls = nodes.map(node => node.ariaControlsElements);

      expect(controls).to.have.length(6);
      expect(controls[0]).to.deep.equal([nodes[1]]);
      expect(controls[1]).to.be.null;
      expect(controls[2]).to.deep.equal([nodes[3]]);
      expect(controls[3]).to.deep.equal([nodes[4], nodes[5]]);
      expect(controls[4]).to.be.null;
      expect(controls[5]).to.be.null;
    });
  });

  describe('keyboard navigation', () => {
    let ds: FlatTreeDataSource;

    beforeEach(async () => {
      ds = new FlatTreeDataSource(flatData, {
        getIcon: ({ expandable }, expanded) =>
          !expandable ? 'far-file' : `far-folder${expanded ? '-open' : ''}`,
        getId: item => item.id,
        getLabel: ({ name }) => name,
        getLevel: ({ level }) => level,
        isExpandable: ({ expandable }) => expandable,
        isExpanded: ({ name }) => ['Navigation', 'Tree'].includes(name)
      });

      el = await fixture(html`<sl-tree .dataSource=${ds}></sl-tree>`);
    });

    it('should have a tabindex of 0 for the first node', () => {
      const firstNode = el.renderRoot.querySelector('sl-tree-node');

      expect(firstNode).to.have.attribute('tabindex', '0');
    });

    it('should have a tabindex of -1 for all other nodes', () => {
      const tabIndices = Array.from(
        el.renderRoot.querySelectorAll<HTMLElement>('sl-tree-node:not(:first-of-type)')
      ).map(node => node.tabIndex);

      expect(tabIndices).to.deep.equal([-1, -1, -1, -1]);
    });

    it('should focus the first tree node when focusing the tree', () => {
      el.focus();

      expect(el.shadowRoot?.activeElement).to.match('sl-tree-node:nth-of-type(1)');
    });

    it('should focus the next/previous tree nodes when pressing the up/down arrow keys', async () => {
      el.focus();

      await userEvent.keyboard('{ArrowDown}');
      expect(el.shadowRoot?.activeElement).to.match('sl-tree-node:nth-of-type(2)');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('Navigation');

      await userEvent.keyboard('{ArrowDown}');
      expect(el.shadowRoot?.activeElement).to.match('sl-tree-node:nth-of-type(3)');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('Tree');

      await userEvent.keyboard('{ArrowUp}');
      expect(el.shadowRoot?.activeElement).to.match('sl-tree-node:nth-of-type(2)');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('Navigation');
    });

    it('should move the roving tabindex to a node that gets focus without the keyboard', async () => {
      const tree = el.renderRoot.querySelector<HTMLElement>('sl-tree-node:nth-of-type(3)')!;

      tree.focus();
      await el.updateComplete;

      const tabbable = Array.from(
        el.renderRoot.querySelectorAll<HTMLElement>('sl-tree-node[tabindex="0"]')
      ).map(node => node.ariaLabel);

      expect(tabbable).to.deep.equal(['Tree']);
    });

    it('should expand and collapse tree nodes when pressing the right/left arrow keys', async () => {
      el.focus();

      // Expand first node
      await userEvent.keyboard('{ArrowRight}');

      // Wait for the tree nodes to update
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el.shadowRoot?.activeElement).to.match('sl-tree-node:nth-of-type(1)');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('Actions');
      expect(el.shadowRoot?.activeElement).to.have.property('expanded', true);

      // Move focus to the next node
      await userEvent.keyboard('{ArrowRight}');

      expect(el.shadowRoot?.activeElement).to.match('sl-tree-node:nth-of-type(2)');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('Button');

      // Move focus to the previous (first) node
      await userEvent.keyboard('{ArrowLeft}');

      expect(el.shadowRoot?.activeElement).to.match('sl-tree-node:nth-of-type(1)');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('Actions');

      // Collapse first node
      await userEvent.keyboard('{ArrowLeft}');

      // Wait for the tree nodes to update
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el.shadowRoot?.activeElement).to.match('sl-tree-node:nth-of-type(1)');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('Actions');
      expect(el.shadowRoot?.activeElement).to.have.property('expanded', false);
    });

    it('should focus the parent node when pressing the left arrow on a leaf node', async () => {
      el.renderRoot.querySelector<HTMLElement>('sl-tree-node:nth-of-type(5)')?.focus();

      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('Nested Data Source');

      await userEvent.keyboard('{ArrowLeft}');

      expect(el.shadowRoot?.activeElement).to.match('sl-tree-node:nth-of-type(3)');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('Tree');
    });

    it('should do nothing when pressing the right arrow on a leaf node', async () => {
      el.renderRoot.querySelector<HTMLElement>('sl-tree-node:nth-of-type(4)')?.focus();

      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('Flat Data Source');

      await userEvent.keyboard('{ArrowRight}');

      expect(el.shadowRoot?.activeElement).to.match('sl-tree-node:nth-of-type(4)');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('Flat Data Source');
    });

    it('should expand all siblings that are at the same level when pressing *', async () => {
      el.renderRoot.querySelector<HTMLElement>('sl-tree-node:nth-of-type(2)')?.focus();

      await userEvent.keyboard('*');

      // Wait for the tree nodes to update
      await new Promise(resolve => setTimeout(resolve, 50));

      const nodes = Array.from(el.renderRoot.querySelectorAll('sl-tree-node'));

      expect(nodes).to.have.lengthOf(6);
      expect(nodes.every(n => !n.expandable || n.expanded)).to.be.true;
    });
  });

  describe('using flat data', () => {
    let ds: FlatTreeDataSource;

    beforeEach(async () => {
      ds = new FlatTreeDataSource(flatData, {
        getIcon: ({ expandable }, expanded) =>
          !expandable ? 'far-file' : `far-folder${expanded ? '-open' : ''}`,
        getId: item => item.id,
        getLabel: ({ name }) => name,
        getLevel: ({ level }) => level,
        isExpandable: ({ expandable }) => expandable,
        isExpanded: ({ name }) => ['Navigation', 'Tree'].includes(name)
      });

      el = await fixture(html`<sl-tree .dataSource=${ds}></sl-tree>`);
    });

    it('should render the visible tree nodes', () => {
      const nodes = Array.from(el.renderRoot.querySelectorAll('sl-tree-node')),
        names = nodes.map(node => node.textContent?.trim());

      expect(nodes).to.have.lengthOf(5);
      expect(names).to.deep.equal([
        'Actions',
        'Navigation',
        'Tree',
        'Flat Data Source',
        'Nested Data Source'
      ]);
    });

    it('should render the tree nodes with the correct icons', () => {
      const icons = Array.from(el.renderRoot.querySelectorAll<Icon>('sl-tree-node sl-icon')).map(
        icon => icon.name
      );

      expect(icons).to.deep.equal([
        'far-folder',
        'far-folder-open',
        'far-folder-open',
        'far-file',
        'far-file'
      ]);
    });

    it('should render the tree nodes with indentation guides', () => {
      const nodes = Array.from(el.renderRoot.querySelectorAll('sl-tree-node')),
        guides = nodes.map(node => node.renderRoot.querySelector('sl-indent-guides')!);

      expect(guides).to.have.lengthOf(5);
      expect(guides.map(g => g.level)).to.deep.equal([0, 0, 1, 2, 2]);
    });

    it('should render the tree nodes with proper ARIA attributes', () => {
      const nodes = Array.from(el.renderRoot.querySelectorAll('sl-tree-node'));

      expect(nodes.map(g => g.ariaLabel)).to.deep.equal([
        'Actions',
        'Navigation',
        'Tree',
        'Flat Data Source',
        'Nested Data Source'
      ]);
      expect(nodes.map(g => g.ariaLevel)).to.deep.equal(['1', '1', '2', '3', '3']);
      expect(nodes.map(g => g.ariaPosInSet)).to.deep.equal(['1', '2', '1', '1', '2']);
      expect(nodes.map(g => g.ariaRowIndex)).to.deep.equal(['1', '2', '3', '4', '5']);
      expect(nodes.map(g => g.ariaSetSize)).to.deep.equal(['2', '2', '1', '2', '2']);
    });
  });

  describe('using nested data', () => {
    let ds: NestedTreeDataSource;

    beforeEach(async () => {
      ds = new NestedTreeDataSource(nestedData, {
        getChildren: ({ children }) => children,
        getIcon: ({ children }, expanded) =>
          !children ? 'far-file' : `far-folder${expanded ? '-open' : ''}`,
        getId: item => item.id,
        getLabel: ({ name }) => name,
        isExpandable: ({ children }) => !!children,
        isExpanded: ({ name }) => ['Navigation', 'Tree'].includes(name)
      });

      el = await fixture(html`<sl-tree .dataSource=${ds}></sl-tree>`);
    });

    it('should render the visible tree nodes', () => {
      const nodes = Array.from(el.renderRoot.querySelectorAll('sl-tree-node')),
        names = nodes.map(node => node.textContent?.trim());

      expect(nodes).to.have.lengthOf(5);
      expect(names).to.deep.equal([
        'Actions',
        'Navigation',
        'Tree',
        'Flat Data Source',
        'Nested Data Source'
      ]);
    });

    it('should render the tree nodes with the correct icons', () => {
      const icons = Array.from(el.renderRoot.querySelectorAll<Icon>('sl-tree-node sl-icon')).map(
        icon => icon.name
      );

      expect(icons).to.deep.equal([
        'far-folder',
        'far-folder-open',
        'far-folder-open',
        'far-file',
        'far-file'
      ]);
    });

    it('should render the tree nodes with indentation guides', () => {
      const nodes = Array.from(el.renderRoot.querySelectorAll('sl-tree-node')),
        guides = nodes.map(node => node.renderRoot.querySelector('sl-indent-guides')!);

      expect(guides).to.have.lengthOf(5);
      expect(guides.map(g => g.level)).to.deep.equal([0, 0, 1, 2, 2]);
    });
  });

  describe('keyboard navigation with custom content', () => {
    let ds: FlatTreeDataSource;

    beforeEach(async () => {
      ds = new FlatTreeDataSource(flatData, {
        getId: item => item.id,
        getLabel: ({ name }) => name,
        getLevel: ({ level }) => level,
        isExpandable: ({ expandable }) => expandable,
        isExpanded: () => true
      });

      el = await fixture(html`
        <sl-tree
          .dataSource=${ds}
          .renderer=${(node: TreeDataSourceNode<FlatDataNode>) => html`
            <span>${node.label}</span>
            <button id="btn-${node.id}">Button</button>
          `}></sl-tree>
      `);
      await el.updateComplete;
    });

    it('should focus the next tree node when pressing ArrowDown while a button in the node has focus', async () => {
      const node1 = el.renderRoot.querySelector('sl-tree-node[data-index="1"]') as HTMLElement,
        btn1 = node1.querySelector('#btn-1') as HTMLElement;

      btn1.focus();

      await userEvent.keyboard('{ArrowDown}');

      await new Promise(resolve => requestAnimationFrame(resolve));

      const activeElement = el.shadowRoot?.activeElement as HTMLElement;

      expect(activeElement?.dataset?.index).to.equal('2');
      expect(activeElement?.ariaLabel).to.equal('Navigation');
    });

    it('should focus the previous tree node when pressing ArrowUp while a button in the node has focus', async () => {
      const node1 = el.renderRoot.querySelector('sl-tree-node[data-index="1"]') as HTMLElement,
        btn1 = node1.querySelector('#btn-1') as HTMLElement;

      btn1.focus();

      await userEvent.keyboard('{ArrowUp}');

      await new Promise(resolve => requestAnimationFrame(resolve));

      const activeElement = el.shadowRoot?.activeElement as HTMLElement;

      expect(activeElement?.dataset?.index).to.equal('0');
      expect(activeElement?.ariaLabel).to.equal('Actions');
    });
  });
  describe('loading children', () => {
    interface LazyItem {
      id: string;
      name: string;
      expandable?: boolean;
    }

    const children = (parent: string, count = 2): LazyItem[] =>
      Array.from({ length: count }, (_, i) => ({ id: `${parent}-${i}`, name: `${parent} ${i}` }));

    let ds: NestedTreeDataSource<LazyItem>;
    let ariaNotify: MockInstance<Document['ariaNotify']>;
    let resolvers: Map<string, (children: LazyItem[]) => void>;

    const messages = (): string[] => ariaNotify.mock.calls.map(([message]) => message);

    const rowByLabel = (label: string): TreeNode | undefined =>
      Array.from(el.renderRoot.querySelectorAll<TreeNode>('sl-tree-node')).find(
        node => node.ariaLabel === label
      );

    const loadingRows = (): TreeNode[] =>
      Array.from(el.renderRoot.querySelectorAll<TreeNode>('sl-tree-node')).filter(
        node => node.type === 'placeholder' || node.type === 'skeleton'
      );

    const setup = async (getChildrenCount?: (item: LazyItem) => number | undefined) => {
      ds = new NestedTreeDataSource<LazyItem>(
        [
          { id: 'fruits', name: 'Fruits', expandable: true },
          { id: 'nuts', name: 'Nuts' },
          { id: 'vegetables', name: 'Vegetables', expandable: true }
        ],
        {
          loadChildren: item => new Promise(resolve => resolvers.set(item.id, resolve)),
          getChildren: () => undefined,
          getChildrenCount,
          getId: ({ id }) => id,
          getLabel: ({ name }) => name,
          isExpandable: ({ expandable }) => !!expandable
        }
      );

      el = await fixture(html`<sl-tree .dataSource=${ds}></sl-tree>`);
    };

    beforeEach(async () => {
      resolvers = new Map();
      ariaNotify = vi.spyOn(document, 'ariaNotify').mockImplementation(() => {});

      await setup();
    });

    afterEach(() => {
      ariaNotify.mockRestore();
    });

    it('should not let the loading row be focused', async () => {
      ds.expand(ds.nodes[0]);
      await el.updateComplete;

      const [placeholder] = loadingRows();

      expect(placeholder).to.exist;
      expect(placeholder).not.to.have.attribute('tabindex');
      expect(placeholder.inert).to.be.true;
    });

    it('should not let the skeleton rows be focused', async () => {
      await setup(({ expandable }) => (expandable ? 2 : undefined));

      ds.expand(ds.nodes[0]);
      await el.updateComplete;

      const skeletons = loadingRows();

      expect(skeletons).to.have.length(2);
      expect(skeletons.map(node => node.id)).to.deep.equal([
        'fruits-skeleton-0',
        'fruits-skeleton-1'
      ]);
      skeletons.forEach(node => {
        expect(node).not.to.have.attribute('tabindex');
        expect(node).not.to.have.attribute('aria-rowindex');
        expect(node.inert).to.be.true;
      });
    });

    it('should leave the loading rows out of the row count and indices', async () => {
      ds.expand(ds.nodes[0]);
      await el.updateComplete;

      expect(el.wrapper).to.have.attribute('aria-rowcount', '3');
      expect(rowByLabel('Nuts')).to.have.attribute('aria-rowindex', '2');

      resolvers.get('fruits')!(children('Fruits'));

      await expect.poll(() => el.wrapper.getAttribute('aria-rowcount')).to.equal('5');
      expect(rowByLabel('Nuts')).to.have.attribute('aria-rowindex', '4');
    });

    it('should skip the loading row when pressing the down arrow on a loading node', async () => {
      el.focus();

      await userEvent.keyboard('{ArrowRight}');
      await expect.poll(() => loadingRows().length).to.equal(1);

      await userEvent.keyboard('{ArrowDown}');

      await expect.poll(() => el.shadowRoot?.activeElement).to.equal(rowByLabel('Nuts'));
    });

    it('should skip the loading row when pressing the up arrow', async () => {
      ds.expand(ds.nodes[0]);
      await el.updateComplete;

      rowByLabel('Nuts')!.focus();
      await userEvent.keyboard('{ArrowUp}');

      await expect.poll(() => el.shadowRoot?.activeElement).to.equal(rowByLabel('Fruits'));
    });

    it('should stay on a loading node when pressing the right arrow', async () => {
      ds.expand(ds.nodes[0]);
      await el.updateComplete;

      el.focus();
      await userEvent.keyboard('{ArrowRight}');
      await new Promise(resolve => requestAnimationFrame(resolve));

      expect(el.shadowRoot?.activeElement).to.equal(rowByLabel('Fruits'));
    });

    it('should skip a trailing loading row when pressing End', async () => {
      ds.expand(ds.nodes[2]);
      await el.updateComplete;

      el.focus();
      await userEvent.keyboard('{End}');

      await expect.poll(() => el.shadowRoot?.activeElement).to.equal(rowByLabel('Vegetables'));
    });

    it('should keep focus on the same node when children above it finish loading', async () => {
      ds.expand(ds.nodes[0]);
      await el.updateComplete;

      el.focus();
      await userEvent.keyboard('{End}');
      await expect.poll(() => el.shadowRoot?.activeElement).to.equal(rowByLabel('Vegetables'));

      resolvers.get('fruits')!(children('Fruits', 3));

      await expect.poll(() => loadingRows().length).to.equal(0);
      await new Promise(resolve => requestAnimationFrame(resolve));

      const vegetables = rowByLabel('Vegetables');

      expect(el.shadowRoot?.activeElement).to.equal(vegetables);
      expect(vegetables).to.have.attribute('tabindex', '0');
      expect(
        Array.from(el.renderRoot.querySelectorAll('sl-tree-node[tabindex="0"]'))
      ).to.have.length(1);
    });

    it('should keep focus when loaded children push the focused row out of the rendered range', async () => {
      el = await fixture(
        html`<sl-tree .dataSource=${ds} style="block-size: 128px; overflow: auto"></sl-tree>`
      );

      ds.expand(ds.nodes[0]);
      await el.updateComplete;

      el.focus();
      await userEvent.keyboard('{End}');
      await expect.poll(() => el.shadowRoot?.activeElement).to.equal(rowByLabel('Vegetables'));

      resolvers.get('fruits')!(children('Fruits', 50));

      await expect.poll(() => el.wrapper.getAttribute('aria-rowcount')).to.equal('53');
      await expect
        .poll(() => el.shadowRoot?.activeElement?.getAttribute('aria-rowindex'))
        .to.equal('53');
      expect(el.shadowRoot?.activeElement).to.have.attribute('aria-label', 'Vegetables');
    });

    it('should announce when a node starts and finishes loading', async () => {
      ds.expand(ds.nodes[0]);

      await expect.poll(messages).to.deep.equal(['Fruits items are being loaded']);

      resolvers.get('fruits')!(children('Fruits'));

      await expect
        .poll(messages)
        .to.deep.equal(['Fruits items are being loaded', 'Fruits item loading finished']);
    });

    it('should announce nodes that load at the same time together', async () => {
      ds.expand(ds.nodes[0]);
      ds.expand(ds.nodes[2]);

      await expect.poll(messages).to.deep.equal(['Fruits and Vegetables items are being loaded']);

      resolvers.get('fruits')!(children('Fruits'));
      resolvers.get('vegetables')!(children('Vegetables'));

      await expect
        .poll(messages)
        .to.deep.equal([
          'Fruits and Vegetables items are being loaded',
          'Fruits and Vegetables item loading finished'
        ]);
    });

    it('should not announce that loading finished for a node collapsed while loading', async () => {
      ds.expand(ds.nodes[0]);
      await expect.poll(messages).to.have.length(1);

      ds.collapse(ds.nodes[0]);
      resolvers.get('fruits')!(children('Fruits'));
      // Longer than the tree's batching delay plus the delay in `ariaNotify()`
      await new Promise(resolve => setTimeout(resolve, 400));

      expect(messages()).to.deep.equal(['Fruits items are being loaded']);
    });

    it('should not announce a node that loads within the same moment', async () => {
      ds.expand(ds.nodes[0]);
      resolvers.get('fruits')!(children('Fruits'));
      // Longer than the tree's batching delay plus the delay in `ariaNotify()`
      await new Promise(resolve => setTimeout(resolve, 400));

      expect(messages()).to.deep.equal([]);
    });
  });
});
