import { ArrayListDataSource, isListDataSourceDataItem } from '@sl-design-system/data-source';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { spy, stub } from 'sinon';
import { describe, expect, it } from 'vitest';
import { type GridFilterColumn } from './filter-column.js';
import { type Grid } from './grid.js';
import './register.js';
import { type GridSortColumn } from './sort-column.js';
import { waitForGridToRenderData } from './utils.js';

type Person = { firstName: string; lastName: string };

const people: Person[] = [
    { firstName: 'John', lastName: 'Doe' },
    { firstName: 'Alice', lastName: 'Smith' },
    { firstName: 'Jane', lastName: 'Brown' }
  ],
  // Registering is debounced, and the data source is updated 10ms after that
  settle = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 50));

describe('sl-grid sorting and filtering', () => {
  let el: Grid<Person>;

  const order = (): string[] =>
    el.dataSource!.items.filter(isListDataSourceDataItem<Person>).map(({ data }) => data.firstName);

  it('should sort on the direction set on the column', async () => {
    el = await fixture(html`
      <sl-grid .items=${people}>
        <sl-grid-sort-column direction="asc" path="firstName"></sl-grid-sort-column>
      </sl-grid>
    `);
    await settle();

    expect(el.dataSource!.sort).to.deep.equal({ by: 'firstName', direction: 'asc' });
    expect(order()).to.deep.equal(['Alice', 'Jane', 'John']);
  });

  it('should restore the sort of the data source on the matching column', async () => {
    const dataSource = new ArrayListDataSource(people);

    dataSource.setSort('lastName', 'desc');
    el = await fixture(html`
      <sl-grid .dataSource=${dataSource}>
        <sl-grid-sort-column path="firstName"></sl-grid-sort-column>
        <sl-grid-sort-column path="lastName"></sl-grid-sort-column>
      </sl-grid>
    `);
    await settle();

    const columns = Array.from(el.querySelectorAll<GridSortColumn>('sl-grid-sort-column'));

    expect(columns.map(({ direction }) => direction)).to.deep.equal([undefined, 'desc']);
    expect(dataSource.sort).to.deep.equal({ by: 'lastName', direction: 'desc' });
    expect(order()).to.deep.equal(['Alice', 'John', 'Jane']);
  });

  it('should restore the filter of the data source on the matching column', async () => {
    const dataSource = new ArrayListDataSource(people);

    dataSource.addFilter('first-name', 'firstName', 'Alice');
    el = await fixture(html`
      <sl-grid .dataSource=${dataSource}>
        <sl-grid-filter-column id="first-name" path="firstName"></sl-grid-filter-column>
        <sl-grid-filter-column id="last-name" path="lastName"></sl-grid-filter-column>
      </sl-grid>
    `);
    await settle();

    const columns = Array.from(el.querySelectorAll<GridFilterColumn>('sl-grid-filter-column'));

    expect(columns.map(({ value }) => value)).to.deep.equal(['Alice', undefined]);
    expect(columns[0].filterElement?.active).to.be.true;
    expect(Array.from(dataSource.filters.keys())).to.deep.equal(['first-name']);
    expect(order()).to.deep.equal(['Alice']);
  });

  it('should reset the other sorters when sorting on a different column', async () => {
    el = await fixture(html`
      <sl-grid .items=${people}>
        <sl-grid-sort-column direction="asc" path="firstName"></sl-grid-sort-column>
        <sl-grid-sort-column path="lastName"></sl-grid-sort-column>
      </sl-grid>
    `);
    await settle();

    const [first, last] = Array.from(el.querySelectorAll<GridSortColumn>('sl-grid-sort-column'));

    last.sorterElement!.renderRoot.querySelector('sl-button')!.click();
    await settle();

    expect(first.sorterElement!.direction).to.be.undefined;
    expect(last.sorterElement!.direction).to.equal('asc');
    expect(order()).to.deep.equal(['Jane', 'John', 'Alice']);
  });

  it('should remove the sort when the sorted column is removed', async () => {
    el = await fixture(html`
      <sl-grid .items=${people}>
        <sl-grid-sort-column direction="asc" path="firstName"></sl-grid-sort-column>
        <sl-grid-sort-column path="lastName"></sl-grid-sort-column>
      </sl-grid>
    `);
    await settle();

    const onStateChange = spy();

    el.addEventListener('sl-grid-state-change', onStateChange);
    el.querySelector('sl-grid-sort-column')!.remove();
    await settle();

    expect(el.dataSource!.sort).to.be.undefined;
    expect(order()).to.deep.equal(['John', 'Alice', 'Jane']);
    expect(onStateChange).to.have.been.calledOnce;
  });

  it('should keep the sort when another column is removed', async () => {
    el = await fixture(html`
      <sl-grid .items=${people}>
        <sl-grid-sort-column direction="asc" path="firstName"></sl-grid-sort-column>
        <sl-grid-sort-column path="lastName"></sl-grid-sort-column>
      </sl-grid>
    `);
    await settle();

    el.querySelector('sl-grid-sort-column:last-of-type')!.remove();
    await settle();

    expect(el.dataSource!.sort).to.deep.equal({ by: 'firstName', direction: 'asc' });
  });

  it('should warn about a sorted column without a path or sorter', async () => {
    const warn = stub(console, 'warn');

    try {
      el = await fixture(html`
        <sl-grid .items=${people}>
          <sl-grid-sort-column direction="asc" id="no-path"></sl-grid-sort-column>
        </sl-grid>
      `);
      await settle();

      expect(warn).to.have.been.calledWithMatch(
        'The column no-path is missing a sorter or path. Either provide a path or a sorter function'
      );
      expect(el.dataSource!.sort).to.be.undefined;
    } finally {
      warn.restore();
    }
  });

  it('should warn about an active filter without a path or filter', async () => {
    const warn = stub(console, 'warn');

    try {
      el = await fixture(html`
        <sl-grid .items=${people}>
          <sl-grid-filter-column id="no-path" value="John"></sl-grid-filter-column>
        </sl-grid>
      `);
      await settle();

      expect(warn).to.have.been.calledWithMatch(
        'The column no-path is missing a filter or path. Either provide a path or a filter function'
      );
      expect(el.dataSource!.filters.size).to.equal(0);
      expect(order()).to.have.length(3);
    } finally {
      warn.restore();
    }
  });

  it('should not register sorters and filters after the grid is removed', async () => {
    el = await fixture(html`
      <sl-grid .items=${people}>
        <sl-grid-column path="lastName"></sl-grid-column>
      </sl-grid>
    `);
    await settle();

    const setSort = spy(el.dataSource!, 'setSort'),
      addFilter = spy(el.dataSource!, 'addFilter'),
      column = document.createElement('sl-grid-filter-column'),
      registered = new Promise(resolve =>
        el.renderRoot.addEventListener('sl-filter-register', resolve, { once: true })
      );

    column.direction = 'asc';
    column.path = 'firstName';
    column.value = 'John';
    el.append(column);
    await registered;
    el.remove();
    await settle();

    expect(setSort).not.to.have.been.called;
    expect(addFilter).not.to.have.been.called;
  });

  it('should emit state changes and update the new data source when it is replaced', async () => {
    el = await fixture(html`
      <sl-grid .items=${people}>
        <sl-grid-sort-column direction="asc" path="firstName"></sl-grid-sort-column>
      </sl-grid>
    `);
    await settle();

    const dataSource = new ArrayListDataSource(people),
      onStateChange = spy(),
      update = spy(dataSource, 'update');

    el.addEventListener('sl-grid-state-change', onStateChange);
    el.dataSource = dataSource;
    await el.updateComplete;

    // Once for the filters, once for the sorters and once for the data source itself
    expect(onStateChange).to.have.been.calledThrice;
    expect(update).not.to.have.been.called;

    await settle();

    expect(update).to.have.been.calledOnce;
    expect(dataSource.sort).to.deep.equal({ by: 'firstName', direction: 'asc' });
    expect(order()).to.deep.equal(['Alice', 'Jane', 'John']);
  });

  it('should apply a new selection mode to the data source', async () => {
    el = await fixture(html`
      <sl-grid .items=${people}>
        <sl-grid-column path="firstName"></sl-grid-column>
      </sl-grid>
    `);
    await waitForGridToRenderData(el);

    el.selects = 'single';
    await el.updateComplete;

    expect(el.dataSource!.selects).to.equal('single');
  });
});
