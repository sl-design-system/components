import { spy } from 'sinon';
import { beforeEach, describe, expect, expectTypeOf, it } from 'vitest';
import { type DataSourceFilter } from './data-source.js';
import {
  FetchListDataSource,
  type FetchListDataSourceCallback,
  type FetchListDataSourceCallbackOptions,
  type FetchListDataSourceCallbackResult
} from './fetch-list-data-source.js';
import {
  type ListDataSourceDataItem,
  type ListDataSourceGroupItem,
  ListDataSourcePlaceholder,
  isListDataSourceGroupItem
} from './list-data-source.js';
import { type Person, people } from './list-data-source.spec.js';

describe('FetchListDataSource', () => {
  let ds: FetchListDataSource<Person>;

  it('should retain the group on unloaded placeholders', () => {
    const request = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>(),
      source = new FetchListDataSource<Person>({
        groups: [{ id: 'A', size: 20, collapsed: false }],
        pageSize: 10,
        fetchPage: () => request.promise
      }),
      group = source.items[0] as ListDataSourceGroupItem<Person>,
      placeholder = source.items[1] as ListDataSourceDataItem<Person>;

    expect(placeholder.data).to.equal(ListDataSourcePlaceholder);
    expect(placeholder.group).to.equal(group);
  });

  it('should recover from empty results without totalItems and without pagination', async () => {
    ds = new FetchListDataSource({
      pageSize: 2,
      pagination: false,
      fetchPage: ({ filters }) =>
        Promise.resolve(
          filters?.length ? { items: [], totalItems: 0 } : { items: people.slice(0, 2) }
        )
    });

    ds.addFilter('firstName', 'firstName', 'xyz');
    void ds.items[0];
    await new Promise(resolve => setTimeout(resolve));

    expect(ds.size).to.equal(0);

    ds.removeFilter('firstName');
    ds.update();
    await new Promise(resolve => setTimeout(resolve));

    expect(ds.size).to.equal(2);
    expect(ds.items.length).to.equal(2);
    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.equal(people[0]);
  });

  it('should recover from empty results without totalItems and with pagination', async () => {
    ds = new FetchListDataSource({
      pageSize: 2,
      pagination: true,
      fetchPage: ({ filters }) =>
        Promise.resolve(
          filters?.length ? { items: [], totalItems: 0 } : { items: people.slice(0, 2) }
        )
    });

    ds.addFilter('firstName', 'firstName', 'xyz');
    void ds.items[0];
    await new Promise(resolve => setTimeout(resolve));

    expect(ds.size).to.equal(0);

    ds.removeFilter('firstName');
    ds.update();
    await new Promise(resolve => setTimeout(resolve));

    expect(ds.size).to.equal(2);
    expect(ds.items.length).to.equal(2);
    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.equal(people[0]);
  });

  it('should grow the size to include a fetched page when totalItems is omitted', async () => {
    ds = new FetchListDataSource({
      size: 1,
      pageSize: 2,
      pagination: true,
      fetchPage: () => Promise.resolve({ items: people.slice(2, 4) })
    });

    ds.setPage(1);
    ds.update();
    void ds.items[0];
    await new Promise(resolve => setTimeout(resolve));

    expect(ds.size).to.equal(4);
    expect(ds.items.length).to.equal(2);
    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.equal(people[2]);
  });

  it('should invalidate an underestimated total after fetching a later page', async () => {
    const source = new FetchListDataSource<Person>({
      size: 1,
      pageSize: 2,
      pagination: true,
      selects: 'multiple',
      getId: item => item.id,
      fetchPage: () => Promise.resolve({ items: people.slice(2, 4) })
    });

    source.setPage(1);
    source.update();
    void source.items[0];
    await expect.poll(() => source.size).to.equal(4);
    source.selectAll();
    source.deselect(source.items[0]);

    expect(source.totalSize).to.equal(4);
    expect(source.selected).to.equal(3);
    expect(source.isSelectAllToggled()).to.be.true;
    expect(source.isSelected(source.items[1])).to.be.true;
  });

  it('should invalidate an underestimated supplied group size', async () => {
    const source = new FetchListDataSource<Person>({
      groups: [{ id: 'A', size: 1, collapsed: false }],
      pageSize: 2,
      selects: 'multiple',
      getId: item => item.id,
      fetchPage: () => Promise.resolve({ items: people.slice(0, 2) })
    });

    // Initialize the expanded group's unloaded member slots before requesting its first page.
    const group = source.items[0] as ListDataSourceGroupItem<Person>;
    group.members = Array.from({ length: 1 });
    source.items.push(...group.members);

    void source.items[1];
    await expect.poll(() => source.size).to.equal(2);
    source.selectAll();
    source.deselect(source.items[1]);

    expect(source.totalSize).to.equal(2);
    expect(source.selected).to.equal(1);
    expect(source.isSelectAllToggled()).to.be.true;
    expect(source.isSelected(source.items[2])).to.be.true;
  });

  it('should preserve a larger known size when totalItems is omitted', async () => {
    ds = new FetchListDataSource({
      size: 10,
      pageSize: 2,
      pagination: true,
      fetchPage: () => Promise.resolve({ items: people.slice(2, 4) })
    });

    ds.setPage(1);
    ds.update();
    void ds.items[0];
    await new Promise(resolve => setTimeout(resolve));

    expect(ds.size).to.equal(10);
    expect(ds.items.length).to.equal(2);
    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.equal(people[2]);
  });

  it('should reuse unchanged nested options, cycles and function-based filters and sorting', async () => {
    const request = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    const fetchPage = spy(() => request.promise);
    const query: { values: string[]; self?: unknown } = { values: ['Regular'] };
    query.self = query;
    ds = new FetchListDataSource({ fetchPage, pageSize: 2 });
    const getFetchOptions = ds.getFetchOptions.bind(ds);
    ds.getFetchOptions = (...args) => ({ ...getFetchOptions(...args), query });
    ds.addFilter('membership', person => person.membership === 'Regular', ['Regular']);
    ds.setSort((a, b) => a.firstName.localeCompare(b.firstName), 'asc');

    void ds.items[0];
    ds.update();
    void ds.items[0];

    expect(fetchPage).to.have.been.calledOnce;

    request.resolve({ items: [people[0]], totalItems: 1 });
    await new Promise(resolve => setTimeout(resolve));

    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.equal(people[0]);
  });

  it('should clear grand totals when a custom fetch option changes', async () => {
    let query = 'first';
    const fetchPage = spy(() =>
      Promise.resolve({
        items: [],
        grandTotals: { membership: { nonEmpty: 1 } }
      })
    );
    ds = new FetchListDataSource<Person>({ fetchPage, pageSize: 2 });
    const getFetchOptions = ds.getFetchOptions.bind(ds);
    ds.getFetchOptions = (...args) => ({ ...getFetchOptions(...args), query });

    void ds.items[0];
    await expect.poll(() => ds.grandTotals).toEqual({ membership: { nonEmpty: 1 } });

    query = 'second';
    ds.update();

    expect(ds.grandTotals).toBeUndefined();
  });

  it('should clear grand totals when the fetch callback changes', async () => {
    const fetchPage = () =>
      Promise.resolve({
        items: [],
        grandTotals: { membership: { nonEmpty: 1 } }
      });
    ds = new FetchListDataSource<Person>({ fetchPage, pageSize: 2 });

    void ds.items[0];
    await expect.poll(() => ds.grandTotals).toEqual({ membership: { nonEmpty: 1 } });

    ds.fetchPage = () => Promise.resolve({ items: [] });
    ds.update();

    expect(ds.grandTotals).toBeUndefined();
  });

  it('should keep grand totals when only the page or page size changes', async () => {
    const fetchPage = () =>
      Promise.resolve({
        items: [],
        grandTotals: { membership: { nonEmpty: 1 } }
      });
    ds = new FetchListDataSource<Person>({ fetchPage, pageSize: 2, pagination: true });

    void ds.items[0];
    await expect.poll(() => ds.grandTotals).toEqual({ membership: { nonEmpty: 1 } });

    ds.setPage(1);
    ds.update();
    expect(ds.grandTotals).toEqual({ membership: { nonEmpty: 1 } });

    ds.setPageSize(3);
    ds.update();
    expect(ds.grandTotals).toEqual({ membership: { nonEmpty: 1 } });
  });

  it('should keep grand totals while sorted rows load, but clear them when filters also change', async () => {
    const request = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>(),
      totals = { membership: { nonEmpty: 2 } },
      fetchPage = spy((options: FetchListDataSourceCallbackOptions<Person>) =>
        options.sort
          ? request.promise
          : Promise.resolve({ items: people.slice(0, 2), grandTotals: totals, totalItems: 2 })
      );
    ds = new FetchListDataSource<Person>({ fetchPage, pageSize: 2 });

    void ds.items[0];
    await expect.poll(() => ds.grandTotals).toEqual(totals);

    ds.setSort('firstName', 'desc');
    ds.update();
    void ds.items[0];

    expect(ds.grandTotals).toEqual(totals);
    expect(fetchPage).to.have.been.calledTwice;
    expect(fetchPage.secondCall.args[0].sort).toEqual({ by: 'firstName', direction: 'desc' });

    request.resolve({ items: [people[1], people[0]], grandTotals: totals, totalItems: 2 });
    await expect
      .poll(() => (ds.items[0] as ListDataSourceDataItem<Person>).data)
      .toEqual(people[1]);

    ds.removeSort();
    ds.update();

    expect(ds.grandTotals).toEqual(totals);

    ds.setSort('firstName', 'asc');
    ds.addFilter('firstName', 'firstName', 'Ann');
    ds.update();

    expect(ds.grandTotals).toBeUndefined();
  });

  it('should invalidate a pending request after mutating an array filter in place', async () => {
    const previous = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    const current = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    let calls = 0;
    const fetchPage = spy(() => (++calls === 1 ? previous.promise : current.promise));
    const values = ['Regular'];
    ds = new FetchListDataSource({ fetchPage, pageSize: 2 });

    ds.addFilter('membership', 'membership', values);

    void ds.items[0];
    values.push('Premium');
    ds.update();
    void ds.items[0];

    expect(fetchPage).to.have.been.calledTwice;

    current.resolve({ items: [people[1]], totalItems: 1 });
    await new Promise(resolve => setTimeout(resolve));
    previous.resolve({ items: people, totalItems: people.length });
    await new Promise(resolve => setTimeout(resolve));

    expect(ds.size).to.equal(1);
    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.equal(people[1]);
  });

  it('should invalidate a pending request after mutating a nested custom option in place', async () => {
    const previous = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    const current = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    let calls = 0;
    const fetchPage = spy(() => (++calls === 1 ? previous.promise : current.promise));
    const values = ['Regular'];
    const query = { membership: { values } };
    ds = new FetchListDataSource({ fetchPage, pageSize: 2 });

    const getFetchOptions = ds.getFetchOptions.bind(ds);
    ds.getFetchOptions = (...args) => ({ ...getFetchOptions(...args), query });

    void ds.items[0];
    values.push('Premium');
    ds.update();
    void ds.items[0];

    expect(fetchPage).to.have.been.calledTwice;

    current.resolve({ items: [people[1]], totalItems: 1 });
    await new Promise(resolve => setTimeout(resolve));
    previous.resolve({ items: people, totalItems: people.length });
    await new Promise(resolve => setTimeout(resolve));

    expect(ds.size).to.equal(1);
    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.equal(people[1]);
  });

  it('should reuse a pending page request across updates without pagination', async () => {
    const request = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    const fetchPage = spy(() => request.promise);
    ds = new FetchListDataSource({ fetchPage, pageSize: 2, pagination: false });

    void ds.items[0];
    ds.update();
    ds.update();
    void ds.items[0];
    void ds.items[1];

    expect(fetchPage).to.have.been.calledOnce;

    request.resolve({ items: people.slice(0, 2), totalItems: people.length });
    await new Promise(resolve => setTimeout(resolve));

    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.equal(people[0]);
    expect((ds.items[1] as ListDataSourceDataItem<Person>).data).to.equal(people[1]);

    // A completed request must still be invalidated by an explicit update.
    ds.update();
    void ds.items[0];

    expect(fetchPage).to.have.been.calledTwice;
    await new Promise(resolve => setTimeout(resolve));
  });

  it('should reuse a pending page request across updates with pagination', async () => {
    const request = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    const fetchPage = spy(() => request.promise);
    ds = new FetchListDataSource({ fetchPage, pageSize: 2, pagination: true });

    void ds.items[0];
    ds.update();
    ds.update();
    void ds.items[0];
    void ds.items[1];

    expect(fetchPage).to.have.been.calledOnce;

    request.resolve({ items: people.slice(0, 2), totalItems: people.length });
    await new Promise(resolve => setTimeout(resolve));

    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.equal(people[0]);
    expect((ds.items[1] as ListDataSourceDataItem<Person>).data).to.equal(people[1]);

    // A completed request must still be invalidated by an explicit update.
    ds.update();
    void ds.items[0];

    expect(fetchPage).to.have.been.calledTwice;
    await new Promise(resolve => setTimeout(resolve));
  });

  it('should ignore an outdated response after changing the filter', async () => {
    const previous = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    const current = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    let calls = 0;
    const fetchPage = spy(() => (++calls === 1 ? previous.promise : current.promise));
    ds = new FetchListDataSource({ fetchPage, pageSize: 2 });

    void ds.items[0];

    ds.addFilter('firstName', 'firstName', 'xyz');

    ds.update();
    void ds.items[0];
    current.resolve({ items: [people[1]], totalItems: 1 });
    await new Promise(resolve => setTimeout(resolve));

    const onUpdate = spy();
    ds.addEventListener('sl-update', onUpdate);
    previous.resolve({ items: people.slice(0, 2), totalItems: people.length });
    await new Promise(resolve => setTimeout(resolve));

    expect(ds.size).to.equal(1);
    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.equal(people[1]);
    expect(onUpdate).not.to.have.been.called;
  });

  it('should ignore an outdated response after changing the sort', async () => {
    const previous = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    const current = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    let calls = 0;
    const fetchPage = spy(() => (++calls === 1 ? previous.promise : current.promise));
    ds = new FetchListDataSource({ fetchPage, pageSize: 2 });

    void ds.items[0];

    ds.setSort('firstName', 'desc');

    ds.update();
    void ds.items[0];
    current.resolve({ items: [people[1]], totalItems: 1 });
    await new Promise(resolve => setTimeout(resolve));

    const onUpdate = spy();
    ds.addEventListener('sl-update', onUpdate);
    previous.resolve({ items: people.slice(0, 2), totalItems: people.length });
    await new Promise(resolve => setTimeout(resolve));

    expect(ds.size).to.equal(1);
    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.equal(people[1]);
    expect(onUpdate).not.to.have.been.called;
  });

  it('should ignore an outdated response after changing the page size', async () => {
    const previous = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    const current = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    let calls = 0;
    const fetchPage = spy(() => (++calls === 1 ? previous.promise : current.promise));
    ds = new FetchListDataSource({ fetchPage, pageSize: 2 });

    void ds.items[0];

    ds.setPageSize(3);

    ds.update();
    void ds.items[0];
    current.resolve({ items: [people[1]], totalItems: 1 });
    await new Promise(resolve => setTimeout(resolve));

    const onUpdate = spy();
    ds.addEventListener('sl-update', onUpdate);
    previous.resolve({ items: people.slice(0, 2), totalItems: people.length });
    await new Promise(resolve => setTimeout(resolve));

    expect(ds.size).to.equal(1);
    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.equal(people[1]);
    expect(onUpdate).not.to.have.been.called;
  });

  it('should ignore an outdated response after changing the fetch callback', async () => {
    const previous = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    const current = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    let calls = 0;
    const fetchPage = spy(() => (++calls === 1 ? previous.promise : current.promise));
    ds = new FetchListDataSource({ fetchPage, pageSize: 2 });

    void ds.items[0];

    ds.fetchPage = () => current.promise;

    ds.update();
    void ds.items[0];
    current.resolve({ items: [people[1]], totalItems: 1 });
    await new Promise(resolve => setTimeout(resolve));

    const onUpdate = spy();
    ds.addEventListener('sl-update', onUpdate);
    previous.resolve({ items: people.slice(0, 2), totalItems: people.length });
    await new Promise(resolve => setTimeout(resolve));

    expect(ds.size).to.equal(1);
    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.equal(people[1]);
    expect(onUpdate).not.to.have.been.called;
  });

  it('should ignore an outdated response after changing a custom fetch option', async () => {
    const previous = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    const current = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    let calls = 0;
    const fetchPage = spy(() => (++calls === 1 ? previous.promise : current.promise));
    ds = new FetchListDataSource({ fetchPage, pageSize: 2 });

    void ds.items[0];

    const getFetchOptions = ds.getFetchOptions.bind(ds);
    ds.getFetchOptions = (...args) => ({ ...getFetchOptions(...args), query: 'changed' });

    ds.update();
    void ds.items[0];
    current.resolve({ items: [people[1]], totalItems: 1 });
    await new Promise(resolve => setTimeout(resolve));

    const onUpdate = spy();
    ds.addEventListener('sl-update', onUpdate);
    previous.resolve({ items: people.slice(0, 2), totalItems: people.length });
    await new Promise(resolve => setTimeout(resolve));

    expect(ds.size).to.equal(1);
    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.equal(people[1]);
    expect(onUpdate).not.to.have.been.called;
  });

  it('should keep pending requests independent across data source instances', async () => {
    const request = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    const fetchPage = spy(() => request.promise);
    const sources = [
      new FetchListDataSource({ fetchPage, pageSize: 30 }),
      new FetchListDataSource({ fetchPage, pageSize: 30 })
    ];

    for (const source of sources) {
      void source.items[0];
      source.update();
      void source.items[0];
    }

    expect(fetchPage).to.have.been.calledTwice;
    request.resolve({ items: people, totalItems: people.length });
    await new Promise(resolve => setTimeout(resolve));

    expect((sources[0].items[0] as ListDataSourceDataItem<Person>).data).to.equal(people[0]);
    expect((sources[1].items[0] as ListDataSourceDataItem<Person>).data).to.equal(people[0]);
  });

  it('should reuse a pending request when an equivalent filter is reapplied', async () => {
    const request = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    const fetchPage = spy(() => request.promise);
    ds = new FetchListDataSource({ fetchPage, pageSize: 2 });

    ds.addFilter('firstName', 'firstName', 'John');
    void ds.items[0];
    ds.addFilter('firstName', 'firstName', 'John');
    ds.update();
    void ds.items[0];

    expect(fetchPage).to.have.been.calledOnce;
    request.resolve({ items: [people[0]], totalItems: 1 });
    await new Promise(resolve => setTimeout(resolve));

    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.equal(people[0]);
  });

  it('should reuse a pending refetch after clearing an empty filter result', async () => {
    const request = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();
    const fetchPage = spy<FetchListDataSourceCallback<Person>>(({ filters }) =>
      filters?.length ? Promise.resolve({ items: [], totalItems: 0 }) : request.promise
    );
    ds = new FetchListDataSource({ fetchPage, pageSize: 2 });

    ds.addFilter('firstName', 'firstName', 'xyz');
    void ds.items[0];
    await new Promise(resolve => setTimeout(resolve));

    ds.removeFilter('firstName');
    ds.update();
    ds.update();

    expect(fetchPage).to.have.been.calledTwice;

    request.resolve({ items: people.slice(0, 2), totalItems: people.length });
    await new Promise(resolve => setTimeout(resolve));

    expect(ds.size).to.equal(people.length);
    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.equal(people[0]);
  });

  it('should refetch after removing a filter with no results without pagination', async () => {
    const fetchPage = spy<FetchListDataSourceCallback<Person>>(({ filters, page, pageSize }) => {
      const items = filters?.length ? people.slice(0, 0) : people;

      return Promise.resolve({
        items: items.slice(page * pageSize, (page + 1) * pageSize),
        totalItems: items.length
      });
    });

    ds = new FetchListDataSource<Person>({ fetchPage, pageSize: 2, pagination: false });

    void ds.items[0];
    await new Promise(resolve => setTimeout(resolve));

    ds.addFilter('firstName', 'firstName', 'xyz');
    ds.update();
    void ds.items[0];
    await new Promise(resolve => setTimeout(resolve));

    expect(ds.size).to.equal(0);
    expect(ds.items.length).to.equal(0);

    ds.removeFilter('firstName');
    ds.update();

    expect(fetchPage).to.have.been.calledThrice;

    void ds.items[0];
    await new Promise(resolve => setTimeout(resolve));

    expect(fetchPage).to.have.been.calledThrice;
    expect(fetchPage.lastCall.args[0]).to.include({ page: 0, pageSize: 2 });
    expect(fetchPage.lastCall.args[0].filters).to.deep.equal([]);
    expect(ds.size).to.equal(people.length);
    expect(ds.items.length).to.equal(people.length);
    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.deep.equal(people[0]);
  });

  it('should refetch after removing a filter with no results with pagination', async () => {
    const fetchPage = spy<FetchListDataSourceCallback<Person>>(({ filters, page, pageSize }) => {
      const items = filters?.length ? people.slice(0, 0) : people;

      return Promise.resolve({
        items: items.slice(page * pageSize, (page + 1) * pageSize),
        totalItems: items.length
      });
    });

    ds = new FetchListDataSource<Person>({ fetchPage, pageSize: 2, pagination: true });

    void ds.items[0];
    await new Promise(resolve => setTimeout(resolve));

    ds.addFilter('firstName', 'firstName', 'xyz');
    ds.update();
    void ds.items[0];
    await new Promise(resolve => setTimeout(resolve));

    expect(ds.size).to.equal(0);
    expect(ds.items.length).to.equal(0);

    ds.removeFilter('firstName');
    ds.update();

    expect(fetchPage).to.have.been.calledThrice;

    void ds.items[0];
    await new Promise(resolve => setTimeout(resolve));

    expect(fetchPage).to.have.been.calledThrice;
    expect(fetchPage.lastCall.args[0]).to.include({ page: 0, pageSize: 2 });
    expect(fetchPage.lastCall.args[0].filters).to.deep.equal([]);
    expect(ds.size).to.equal(people.length);
    expect(ds.items.length).to.equal(ds.pageSize);
    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.deep.equal(people[0]);
  });

  it('should refetch after removing a filter with limited results without pagination', async () => {
    const fetchPage = spy<FetchListDataSourceCallback<Person>>(({ filters, page, pageSize }) => {
      const items = filters?.length ? people.slice(0, 1) : people;

      return Promise.resolve({
        items: items.slice(page * pageSize, (page + 1) * pageSize),
        totalItems: items.length
      });
    });

    ds = new FetchListDataSource<Person>({ fetchPage, pageSize: 2, pagination: false });

    void ds.items[0];
    await new Promise(resolve => setTimeout(resolve));

    ds.addFilter('firstName', 'firstName', 'xyz');
    ds.update();
    void ds.items[0];
    await new Promise(resolve => setTimeout(resolve));

    expect(ds.size).to.equal(1);
    expect(ds.items.length).to.equal(1);

    ds.removeFilter('firstName');
    ds.update();

    void ds.items[0];
    await new Promise(resolve => setTimeout(resolve));

    expect(fetchPage).to.have.been.calledThrice;
    expect(fetchPage.lastCall.args[0]).to.include({ page: 0, pageSize: 2 });
    expect(fetchPage.lastCall.args[0].filters).to.deep.equal([]);
    expect(ds.size).to.equal(people.length);
    expect(ds.items.length).to.equal(people.length);
    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.deep.equal(people[0]);
  });

  it('should refetch after removing a filter with limited results with pagination', async () => {
    const fetchPage = spy<FetchListDataSourceCallback<Person>>(({ filters, page, pageSize }) => {
      const items = filters?.length ? people.slice(0, 1) : people;

      return Promise.resolve({
        items: items.slice(page * pageSize, (page + 1) * pageSize),
        totalItems: items.length
      });
    });

    ds = new FetchListDataSource<Person>({ fetchPage, pageSize: 2, pagination: true });

    void ds.items[0];
    await new Promise(resolve => setTimeout(resolve));

    ds.addFilter('firstName', 'firstName', 'xyz');
    ds.update();
    void ds.items[0];
    await new Promise(resolve => setTimeout(resolve));

    expect(ds.size).to.equal(1);
    expect(ds.items.length).to.equal(1);

    ds.removeFilter('firstName');
    ds.update();

    void ds.items[0];
    await new Promise(resolve => setTimeout(resolve));

    expect(fetchPage).to.have.been.calledThrice;
    expect(fetchPage.lastCall.args[0]).to.include({ page: 0, pageSize: 2 });
    expect(fetchPage.lastCall.args[0].filters).to.deep.equal([]);
    expect(ds.size).to.equal(people.length);
    expect(ds.items.length).to.equal(ds.pageSize);
    expect((ds.items[0] as ListDataSourceDataItem<Person>).data).to.deep.equal(people[0]);
  });

  it('should provide typed filter options to the fetchPage callback', () => {
    const fetchPage: FetchListDataSourceCallback<Person> = options => {
      expectTypeOf(options.filters).toEqualTypeOf<Array<DataSourceFilter<Person>> | undefined>();
      expectTypeOf(options.filters?.[0]?.by).toEqualTypeOf<
        DataSourceFilter<Person>['by'] | undefined
      >();

      return Promise.resolve({ items: [] });
    };

    expectTypeOf(fetchPage).toEqualTypeOf<FetchListDataSourceCallback<Person>>();
  });

  describe('defaults', () => {
    beforeEach(() => {
      ds = new FetchListDataSource<Person>({
        fetchPage: ({ page, pageSize }) => {
          const start = page * pageSize,
            end = Math.min(start + pageSize, people.length);

          return Promise.resolve({ items: people.slice(start, end), totalItems: people.length });
        },
        pageSize: 2
      });
    });

    it('should have a size', () => {
      expect(ds.size).to.equal(FetchListDataSource.defaultSize);
    });

    it('should update the size after fetching for the first time', async () => {
      ds.update();

      // oxlint-disable-next-line chai-friendly/no-unused-expressions
      ds.items[0];

      // Wait for the fetch to complete
      await new Promise(resolve => setTimeout(resolve));

      expect(ds.size).to.equal(people.length);
    });

    it('should have a page', () => {
      expect(ds.page).to.equal(0);
    });

    it('should have a page size', () => {
      expect(ds.pageSize).to.equal(2);
    });

    it('should not fetch the first page when calling update()', () => {
      spy(ds, 'fetchPage');

      ds.update();

      expect(ds.fetchPage).not.to.have.been.called;
    });

    it('should emit an update event when calling update()', () => {
      const onUpdate = spy();

      ds.addEventListener('sl-update', onUpdate);
      ds.update();

      expect(onUpdate).to.have.been.calledOnce;
      expect(onUpdate).to.have.been.calledWithMatch({ detail: { dataSource: ds } });
    });

    it('should return a placeholder item when the item is not yet available', async () => {
      ds.update();

      let item = ds.items[0] as ListDataSourceDataItem<Person>;
      expect(item.data).to.equal(ListDataSourcePlaceholder);

      await new Promise(resolve => setTimeout(resolve));

      item = ds.items[0] as ListDataSourceDataItem<Person>;
      expect(item.data).to.deep.equal(people[0]);
    });

    describe('fetchPage', () => {
      beforeEach(() => ds.update());

      it('should be called when accessing the first item', () => {
        spy(ds, 'fetchPage');

        // oxlint-disable-next-line chai-friendly/no-unused-expressions
        ds.items[0];

        expect(ds.fetchPage).to.have.been.calledOnce;
        expect(ds.fetchPage).to.have.been.calledWithMatch({ page: 0, pageSize: 2 });
      });

      it('should not be called again when accessing another item on the same page', () => {
        spy(ds, 'fetchPage');

        ds.items.at(0);
        expect(ds.fetchPage).to.have.been.calledOnce;

        ds.items.at(1);
        expect(ds.fetchPage).to.have.been.calledOnce;
      });

      it('should be called for the second page when accessing an item with a greater index than the page size', () => {
        spy(ds, 'fetchPage');

        ds.items.at(3);

        expect(ds.fetchPage).to.have.been.calledOnce;
        expect(ds.fetchPage).to.have.been.calledWithMatch({ page: 1, pageSize: 2 });
      });

      it('should be called for the last page when accessing the last item', () => {
        spy(ds, 'fetchPage');

        ds.items.at(-1);

        expect(ds.fetchPage).to.have.been.calledOnce;
        expect(ds.fetchPage).to.have.been.calledWithMatch({ page: 4, pageSize: 2 });
      });

      it('should update the size when the total items are returned', async () => {
        ds.items.at(0);

        await new Promise(resolve => setTimeout(resolve));

        expect(ds.size).to.equal(people.length);
      });

      it('should provide the page and page size when fetching a page', () => {
        spy(ds, 'fetchPage');

        ds.items.at(2);

        expect(ds.fetchPage).to.have.been.calledOnce;
        expect(ds.fetchPage).to.have.been.calledWithMatch({ page: 1, pageSize: 2 });
      });

      it('should provide any custom options when fetching a page', () => {
        spy(ds, 'fetchPage');

        ds.getFetchOptions = (group, page, pageSize) => ({ group, page, pageSize, foo: 'bar' });
        ds.items.at(0);

        expect(ds.fetchPage).to.have.been.calledOnce;
        expect(ds.fetchPage).to.have.been.calledWithMatch({ foo: 'bar' });
      });

      it('should provide filter options when fetching a page', () => {
        let options: FetchListDataSourceCallbackOptions | undefined;

        ds.fetchPage = _options => {
          options = _options;

          return Promise.resolve({ items: [...people], totalItems: people.length });
        };

        ds.addFilter('membership', 'membership', 'Regular');
        ds.addFilter('profession', 'profession', 'Gastroenterologist');
        ds.items.at(0);

        expect(options).to.not.be.undefined;
        expect(options?.filters).to.have.length(2);
        expect(options?.filters).to.deep.equal([
          { id: 'membership', by: 'membership', value: 'Regular' },
          { id: 'profession', by: 'profession', value: 'Gastroenterologist' }
        ]);
      });

      it('should invalidate cached data and call fetchPage again when adding a filter and calling update()', () => {
        const fetchPageSpy = spy(ds, 'fetchPage');

        // First fetch to populate cache
        ds.items.at(0);
        expect(fetchPageSpy).to.have.been.calledOnce;

        // Add a filter and call update() - this should invalidate cache
        ds.addFilter('membership', 'membership', 'Regular');
        ds.update();

        // Access the data again - this should trigger another fetch due to cache invalidation
        ds.items.at(0);
        expect(fetchPageSpy).to.have.been.calledTwice;
        expect(fetchPageSpy.secondCall.args[0].filters).to.have.length(1);
        expect(fetchPageSpy.secondCall.args[0].filters).to.deep.equal([
          { id: 'membership', by: 'membership', value: 'Regular' }
        ]);
      });

      it('should provide sort options when fetching a page', () => {
        spy(ds, 'fetchPage');

        ds.setSort('firstName', 'desc');
        ds.items.at(0);

        expect(ds.fetchPage).to.have.been.calledOnce;
        expect(ds.fetchPage).to.have.been.calledWithMatch({
          sort: { by: 'firstName', direction: 'desc' }
        });
      });

      it('should emit an update event after fetching a page', async () => {
        const onUpdate = spy();

        ds.update();
        ds.addEventListener('sl-update', onUpdate);
        ds.items.at(0);

        expect(onUpdate).not.to.have.been.called;

        await new Promise(resolve => setTimeout(resolve));

        expect(onUpdate).to.have.been.calledOnce;
      });
    });
  });

  describe('pagination', () => {
    beforeEach(() => {
      ds = new FetchListDataSource<Person>({
        fetchPage: ({ page, pageSize }) => {
          const start = page * pageSize,
            end = Math.min(start + pageSize, people.length);

          return Promise.resolve({ items: people.slice(start, end), totalItems: people.length });
        },
        pageSize: 2,
        pagination: true
      });
    });

    it('should have a page', () => {
      expect(ds.page).to.equal(0);
    });

    it('should have a page size', () => {
      expect(ds.pageSize).to.equal(2);
    });

    it('should have an array of items with the same length as the page size', async () => {
      ds.update();

      // oxlint-disable-next-line chai-friendly/no-unused-expressions
      ds.items[0];

      // Wait for the fetch to complete
      await new Promise(resolve => setTimeout(resolve));

      expect(ds.items.length).to.equal(ds.pageSize);
    });

    it('should have an array of items that is smaller than the page size on the last page', async () => {
      ds.setPage(2);
      ds.update();

      // oxlint-disable-next-line chai-friendly/no-unused-expressions
      ds.items[0];

      // Wait for the fetch to complete
      await new Promise(resolve => setTimeout(resolve));

      expect(ds.items.length).to.equal(1);
    });

    describe('fetchPage', () => {
      beforeEach(() => ds.update());

      it('should be called with the current page', () => {
        spy(ds, 'fetchPage');

        ds.setPage(1);

        // oxlint-disable-next-line chai-friendly/no-unused-expressions
        ds.items[0];

        expect(ds.fetchPage).to.have.been.calledOnce;
        expect(ds.fetchPage).to.have.been.calledWithMatch({ page: 1, pageSize: 2 });
      });
    });
  });

  describe('select all with fetched totals', () => {
    it('should use the fetched total of 5 rows when deselecting', async () => {
      const rows = Array.from({ length: 5 }, (_, id) => ({ id })),
        source = new FetchListDataSource({
          fetchPage: () => Promise.resolve({ items: rows, totalItems: 5 }),
          getId: item => item.id,
          pageSize: 5,
          selects: 'multiple'
        });

      void source.items[0];
      await expect.poll(() => source.size).to.equal(5);
      source.selectAll();
      const loaded = [...source.items];

      loaded.slice(0, 3).forEach(item => source.deselect(item));
      expect(source.selected).to.equal(2);
      expect(source.isSelectAllToggled()).to.be.true;
      expect(loaded.slice(-2).every(item => source.isSelected(item))).to.be.true;

      loaded.slice(-2).forEach(item => source.deselect(item));
      expect(source.selected).to.equal(0);
      expect(source.isSelectAllToggled()).to.be.false;
    });

    it('should use the fetched total of 12 rows when deselecting', async () => {
      const rows = Array.from({ length: 12 }, (_, id) => ({ id })),
        source = new FetchListDataSource({
          fetchPage: () => Promise.resolve({ items: rows, totalItems: 12 }),
          getId: item => item.id,
          pageSize: 12,
          selects: 'multiple'
        });

      void source.items[0];
      await expect.poll(() => source.size).to.equal(12);
      source.selectAll();
      const loaded = [...source.items];

      loaded.slice(0, 10).forEach(item => source.deselect(item));
      expect(source.selected).to.equal(2);
      expect(source.isSelectAllToggled()).to.be.true;
      expect(loaded.slice(-2).every(item => source.isSelected(item))).to.be.true;

      loaded.slice(-2).forEach(item => source.deselect(item));
      expect(source.selected).to.equal(0);
      expect(source.isSelectAllToggled()).to.be.false;
    });

    it('should not reset select-all against an estimated total', async () => {
      const rows = Array.from({ length: 10 }, (_, id) => ({ id })),
        source = new FetchListDataSource({
          fetchPage: () => Promise.resolve({ items: rows }),
          getId: item => item.id,
          pageSize: 10,
          selects: 'multiple'
        });

      void source.items[0];
      await expect
        .poll(() => (source.items[0] as ListDataSourceDataItem<{ id: number }>).data)
        .to.deep.equal(rows[0]);
      source.selectAll();
      [...source.items].forEach(item => source.deselect(item));

      // The server has not supplied a total, so additional selected rows may still exist.
      expect(source.isSelectAllToggled()).to.be.true;
      expect(source.isSelected({ id: 10, type: 'data' })).to.be.true;
    });

    it('should use a known total even when the first fetch is filtered', async () => {
      const source = new FetchListDataSource({
        size: people.length,
        filters: [{ id: 'name', by: 'firstName', value: 'Ann' }],
        fetchPage: () => Promise.resolve({ items: people.slice(0, 2), totalItems: 2 }),
        getId: item => item.id,
        pageSize: 10,
        selects: 'multiple'
      });

      void source.items[0];
      await expect.poll(() => source.size).to.equal(2);
      source.selectAll();
      [...source.items].forEach(item => source.deselect(item));

      expect(source.totalSize).to.equal(people.length);
      expect(source.selected).to.equal(people.length - 2);
      expect(source.isSelectAllToggled()).to.be.true;
    });

    it('should update the aggregate lower bound when only one remote group total is known', async () => {
      const fetchPage = spy(() => Promise.resolve({ items: people.slice(0, 2), totalItems: 2 })),
        source = new FetchListDataSource<Person>({
          size: 1,
          groups: [{ id: 'A', collapsed: false }, { id: 'B' }],
          pageSize: 2,
          selects: 'multiple',
          getId: item => item.id,
          fetchPage
        }),
        group = source.items[0] as ListDataSourceGroupItem<Person>;

      expect(group.members).to.exist;
      void source.items[1];
      await expect.poll(() => source.size).to.equal(2);

      source.selectAll();
      source.deselect(source.items[1]);

      expect(source.totalSize).to.equal(2);
      expect(source.selected).to.equal(1);
      expect(source.isSelectAllToggled()).to.be.true;
      expect(source.isSelected(source.items[2])).to.be.true;
      expect(fetchPage).to.have.been.calledOnce;
      expect(fetchPage).to.have.been.calledWithMatch({ group: 'A' });
    });

    it('should use the combined known group sizes as the unfiltered total', () => {
      const source = new FetchListDataSource({
        groups: [
          { id: 'A', size: 2 },
          { id: 'B', size: 3 }
        ],
        fetchPage: () => Promise.resolve({ items: [] }),
        pageSize: 10,
        selects: 'multiple'
      });

      source.selectAll();
      expect(source.totalSize).to.equal(5);
      expect(source.selected).to.equal(5);
      for (let id = 0; id < 5; id++) {
        source.deselect({ id, type: 'data' });
      }
      expect(source.selected).to.equal(0);
      expect(source.isSelectAllToggled()).to.be.false;
    });

    it('should use a filtered total as a lower bound when the supplied total is too small', async () => {
      const source = new FetchListDataSource<{ id: number }>({
        size: 1,
        pageSize: 1,
        pagination: true,
        selects: 'multiple',
        filters: [{ id: 'matching', by: () => true }],
        getId: item => item.id,
        fetchPage: () => Promise.resolve({ items: [{ id: 0 }], totalItems: 12 })
      });

      void source.items[0];
      await expect.poll(() => source.size).to.equal(12);
      source.selectAll();
      source.deselect(source.items[0]);

      expect(source.totalSize).to.equal(12);
      expect(source.selected).to.equal(11);
      expect(source.isSelectAllToggled()).to.be.true;
      expect(source.isSelected({ id: 11, type: 'data' })).to.be.true;
    });

    it('should use a filtered total as a lower bound even when the fetched page is empty', async () => {
      const source = new FetchListDataSource<{ id: number }>({
        size: 1,
        pageSize: 1,
        pagination: true,
        selects: 'multiple',
        filters: [{ id: 'matching', by: () => true }],
        fetchPage: () => Promise.resolve({ items: [], totalItems: 12 })
      });

      void source.items[0];
      await expect.poll(() => source.size).to.equal(12);
      source.selectAll();
      source.deselect({ id: 0, type: 'data' });

      expect(source.totalSize).to.equal(12);
      expect(source.selected).to.equal(11);
      expect(source.isSelectAllToggled()).to.be.true;
    });

    it('should reset stale exclusions when an unfiltered refresh shrinks the dataset', async () => {
      let rows = Array.from({ length: 10 }, (_, id) => ({ id }));
      const source = new FetchListDataSource<{ id: number }>({
          pageSize: 10,
          selects: 'multiple',
          getId: item => item.id,
          fetchPage: () => Promise.resolve({ items: rows, totalItems: rows.length })
        }),
        onSelectionChange = spy(() => ({ total: source.totalSize, selected: source.selected }));

      void source.items[0];
      await expect
        .poll(() => (source.items[0] as ListDataSourceDataItem<{ id: number }>).data)
        .to.deep.equal(rows[0]);
      source.selectAll();
      [...source.items].slice(0, 8).forEach(item => source.deselect(item));
      expect(source.selected).to.equal(2);

      source.addEventListener('sl-selection-change', onSelectionChange);
      rows = rows.slice(8);
      source.update();
      void source.items[0];
      await expect.poll(() => source.totalSize).to.equal(2);

      expect(source.selected).to.equal(0);
      expect(source.selection.size).to.equal(0);
      expect(source.isSelectAllToggled()).to.be.false;
      expect([...source.items].every(item => !source.isSelected(item))).to.be.true;
      expect(onSelectionChange).to.have.been.calledOnce;
      expect(onSelectionChange.firstCall.returnValue).to.deep.equal({ total: 2, selected: 0 });
    });

    it('should preserve select-all without exclusions when an unfiltered refresh shrinks the dataset', async () => {
      let rows = Array.from({ length: 10 }, (_, id) => ({ id }));
      const source = new FetchListDataSource<{ id: number }>({
        pageSize: 10,
        selects: 'multiple',
        getId: item => item.id,
        fetchPage: () => Promise.resolve({ items: rows, totalItems: rows.length })
      });

      void source.items[0];
      await expect
        .poll(() => (source.items[0] as ListDataSourceDataItem<{ id: number }>).data)
        .to.deep.equal(rows[0]);
      source.selectAll();
      rows = rows.slice(8);
      source.update();
      void source.items[0];
      await expect.poll(() => source.totalSize).to.equal(2);

      expect(source.selected).to.equal(2);
      expect(source.isSelectAllToggled()).to.be.true;
      expect([...source.items].every(item => source.isSelected(item))).to.be.true;
    });

    it('should retain the unfiltered total when a filtered response arrives', async () => {
      const source = new FetchListDataSource<Person>({
        fetchPage: ({ filters }) =>
          Promise.resolve({
            items: filters?.length ? people.slice(0, 2) : people,
            totalItems: filters?.length ? 2 : people.length
          }),
        getId: item => item.id,
        pageSize: 10,
        selects: 'multiple'
      });

      void source.items[0];
      await expect.poll(() => source.size).to.equal(people.length);
      source.selectAll();
      source.addFilter('name', 'firstName', 'Ann');
      source.update();
      void source.items[0];
      await expect.poll(() => source.size).to.equal(2);

      [...source.items].forEach(item => source.deselect(item));
      expect(source.totalSize).to.equal(people.length);
      expect(source.selected).to.equal(people.length - 2);
      expect(source.isSelectAllToggled()).to.be.true;
    });
  });

  describe('group selection', () => {
    beforeEach(() => {
      ds = new FetchListDataSource<Person>({
        fetchPage: () => Promise.resolve({ items: [] }),
        groups: [{ id: 'Premium', label: 'Premium', size: 2 }],
        pageSize: 2,
        selects: 'multiple'
      });
    });

    it('should keep the group selected after update, even when no members are present', () => {
      const group = ds.items.at(0);

      expect(isListDataSourceGroupItem(group)).to.be.true;
      if (!isListDataSourceGroupItem(group)) {
        throw new Error('Expected the first item to be a group');
      }

      expect(group.members).to.be.undefined;

      ds.select(group);
      expect(ds.isSelected(group)).to.be.true;

      ds.update();

      const updatedGroup = ds.items.at(0);

      expect(isListDataSourceGroupItem(updatedGroup)).to.be.true;
      if (!isListDataSourceGroupItem(updatedGroup)) {
        throw new Error('Expected the first item to remain a group after update');
      }

      expect(updatedGroup.members).to.be.undefined;
      expect(ds.isSelected(updatedGroup)).to.be.true;
    });
  });

  describe('expanding a collapsed group', () => {
    it('should fetch an expanded group again after it was empty and the filter is removed', async () => {
      const fetchPage = spy<FetchListDataSourceCallback<Person>>(({ filters }) =>
        Promise.resolve(
          filters?.length
            ? { items: [], totalItems: 0 }
            : { items: people.slice(0, 2), totalItems: 2 }
        )
      );

      ds = new FetchListDataSource<Person>({
        fetchPage,
        getId: item => item.id,
        groups: [{ id: 'A' }],
        pageSize: 10
      });

      ds.expandGroup('A');
      ds.addFilter('firstName', 'firstName', 'xyz');
      ds.update();

      // The group is empty with the filter applied; only the header remains
      await expect.poll(() => [...ds.items].length).to.equal(1);

      ds.removeFilter('firstName');
      ds.update();

      await expect
        .poll(
          () =>
            [...ds.items].filter(
              i => i.type === 'data' && (i.data as unknown) !== ListDataSourcePlaceholder
            ).length
        )
        .to.equal(2);
    });

    it('should select a partially loaded group', async () => {
      // The second page only resolves when the test says so
      const secondPage = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();

      ds = new FetchListDataSource<Person>({
        fetchPage: ({ page }) =>
          page === 0
            ? Promise.resolve({ items: people.slice(0, 2), totalItems: 4 })
            : secondPage.promise,
        getId: item => item.id,
        groups: [{ id: 'A' }],
        pageSize: 2,
        selects: 'multiple'
      });

      ds.expandGroup('A');
      ds.update();

      await expect
        .poll(
          () =>
            [...ds.items].filter(
              i => i.type === 'data' && (i.data as unknown) !== ListDataSourcePlaceholder
            ).length
        )
        .to.equal(2);

      const group = ds.items[0] as ListDataSourceGroupItem<Person>;

      expect(() => ds.select(group)).not.to.throw();
      expect(ds.isSelected(group)).to.be.true;
      expect(ds.isSelected(group.members![0])).to.be.true;
      expect(ds.isSelected(group.members![1])).to.be.true;

      secondPage.resolve({ items: people.slice(2, 4), totalItems: 4 });

      await expect.poll(() => group.members?.[3]?.data).to.equal(people[3]);

      // The rows that arrived later are selected too
      expect(ds.isSelected(group)).to.be.true;
      expect(ds.isSelected(group.members![2])).to.be.true;
      expect(ds.isSelected(group.members![3])).to.be.true;
    });

    it('should keep selecting arriving rows when one row of a selected partially loaded group was deselected', async () => {
      const secondPage = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();

      ds = new FetchListDataSource<Person>({
        fetchPage: ({ page }) =>
          page === 0
            ? Promise.resolve({ items: people.slice(0, 2), totalItems: 4 })
            : secondPage.promise,
        getId: item => item.id,
        groups: [{ id: 'A' }],
        pageSize: 2,
        selects: 'multiple'
      });

      ds.expandGroup('A');
      ds.update();

      await expect
        .poll(
          () =>
            [...ds.items].filter(
              i => i.type === 'data' && (i.data as unknown) !== ListDataSourcePlaceholder
            ).length
        )
        .to.equal(2);

      const group = ds.items[0] as ListDataSourceGroupItem<Person>;

      ds.select(group);
      ds.deselect(group.members![0]);

      expect(ds.isSelected(group.members![0])).to.be.false;
      expect(ds.isSelected(group.members![1])).to.be.true;

      secondPage.resolve({ items: people.slice(2, 4), totalItems: 4 });

      await expect.poll(() => group.members?.[3]?.data).to.equal(people[3]);

      // Only the explicitly deselected row stays deselected
      expect(ds.isSelected(group.members![0])).to.be.false;
      expect(ds.isSelected(group.members![1])).to.be.true;
      expect(ds.isSelected(group.members![2])).to.be.true;
      expect(ds.isSelected(group.members![3])).to.be.true;
    });

    it('should deselect the rows of a group that was deselected while all items are selected', async () => {
      ds = new FetchListDataSource<Person>({
        fetchPage: () => Promise.resolve({ items: people.slice(0, 2), totalItems: 2 }),
        getId: item => item.id,
        groups: [{ id: 'A' }],
        pageSize: 10,
        selects: 'multiple'
      });

      const group = ds.items[0] as ListDataSourceGroupItem<Person>;

      ds.selectAll();
      ds.deselect(group);

      ds.expandGroup('A');
      ds.update();

      await expect
        .poll(() => {
          // Accessing the items triggers the fetch
          void [...ds.items];
          return group.members?.[1]?.data;
        })
        .to.equal(people[1]);
      expect(ds.isSelected(group)).to.be.false;
      expect(ds.isSelected(group.members![0])).to.be.false;
      expect(ds.isSelected(group.members![1])).to.be.false;
    });

    it('should keep selecting arriving rows when only one row was deselected while all items are selected', async () => {
      const secondPage = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();

      ds = new FetchListDataSource<Person>({
        fetchPage: ({ page }) =>
          page === 0
            ? Promise.resolve({ items: people.slice(0, 2), totalItems: 4 })
            : secondPage.promise,
        getId: item => item.id,
        groups: [{ id: 'A' }],
        pageSize: 2,
        selects: 'multiple'
      });

      ds.expandGroup('A');
      ds.update();

      await expect
        .poll(
          () =>
            [...ds.items].filter(
              i => i.type === 'data' && (i.data as unknown) !== ListDataSourcePlaceholder
            ).length
        )
        .to.equal(2);

      const group = ds.items[0] as ListDataSourceGroupItem<Person>;

      ds.selectAll();
      ds.deselect(group.members![0]);

      // Deselecting a single row also marks the group as deselected, but not explicitly
      expect(ds.isSelected(group)).to.be.false;

      secondPage.resolve({ items: people.slice(2, 4), totalItems: 4 });

      await expect.poll(() => group.members?.[3]?.data).to.equal(people[3]);
      expect(ds.isSelected(group.members![0])).to.be.false;
      expect(ds.isSelected(group.members![1])).to.be.true;
      expect(ds.isSelected(group.members![2])).to.be.true;
      expect(ds.isSelected(group.members![3])).to.be.true;
    });

    it('should not mark a partially loaded group as selected with single selection', async () => {
      ds = new FetchListDataSource<Person>({
        // The second page never loads, so the last member stays unloaded
        fetchPage: ({ page }) =>
          page === 0
            ? Promise.resolve({ items: people.slice(0, 2), totalItems: 3 })
            : new Promise(() => {}),
        getId: item => item.id,
        groups: [{ id: 'A' }],
        pageSize: 2,
        selects: 'single'
      });

      ds.expandGroup('A');
      ds.update();

      await expect
        .poll(
          () =>
            [...ds.items].filter(
              i => i.type === 'data' && (i.data as unknown) !== ListDataSourcePlaceholder
            ).length
        )
        .to.equal(2);

      const group = ds.items[0] as ListDataSourceGroupItem<Person>;

      ds.select(group);

      // Only one member can be selected, so the group as a whole is not selected
      expect(ds.selected).to.equal(1);
      expect(ds.isSelected(group)).to.be.false;
    });

    it('should keep the only row of a group selected with single selection', async () => {
      ds = new FetchListDataSource<Person>({
        fetchPage: () => Promise.resolve({ items: people.slice(0, 1), totalItems: 1 }),
        getId: item => item.id,
        groups: [{ id: 'A' }],
        pageSize: 10,
        selects: 'single'
      });

      ds.expandGroup('A');
      ds.update();

      await expect
        .poll(() => {
          // Accessing the items triggers the fetch
          void [...ds.items];

          return (ds.items[0] as ListDataSourceGroupItem<Person>).members?.[0]?.data;
        })
        .to.equal(people[0]);

      const group = ds.items[0] as ListDataSourceGroupItem<Person>;

      ds.select(group.members![0]);

      expect(ds.selected).to.equal(1);
      expect(ds.isSelected(group.members![0])).to.be.true;
      expect(ds.isSelected(group)).to.be.true;
    });

    it('should not select the rows of later pages when only the loaded rows were selected', async () => {
      const secondPage = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();

      ds = new FetchListDataSource<Person>({
        fetchPage: ({ page }) =>
          page === 0
            ? Promise.resolve({ items: people.slice(0, 2), totalItems: 4 })
            : secondPage.promise,
        getId: item => item.id,
        groups: [{ id: 'A' }],
        pageSize: 2,
        selects: 'multiple'
      });

      ds.expandGroup('A');
      ds.update();

      await expect
        .poll(
          () =>
            [...ds.items].filter(
              i => i.type === 'data' && (i.data as unknown) !== ListDataSourcePlaceholder
            ).length
        )
        .to.equal(2);

      const group = ds.items[0] as ListDataSourceGroupItem<Person>;

      ds.select(group.members![0]);
      ds.select(group.members![1]);

      // Two of the four rows are not loaded yet, so the group is not fully selected
      expect(ds.isSelected(group)).to.be.false;

      secondPage.resolve({ items: people.slice(2, 4), totalItems: 4 });

      await expect.poll(() => group.members?.[3]?.data).to.equal(people[3]);
      expect(ds.isSelected(group)).to.be.false;
      expect(ds.isSelected(group.members![2])).to.be.false;
      expect(ds.isSelected(group.members![3])).to.be.false;
    });

    it('should keep a group excluded when one of its rows is selected again', async () => {
      const secondPage = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();

      ds = new FetchListDataSource<Person>({
        fetchPage: ({ page }) =>
          page === 0
            ? Promise.resolve({ items: people.slice(0, 2), totalItems: 4 })
            : secondPage.promise,
        getId: item => item.id,
        groups: [{ id: 'A' }],
        pageSize: 2,
        selects: 'multiple'
      });

      const loadedCount = (): number =>
        [...ds.items].filter(
          i => i.type === 'data' && (i.data as unknown) !== ListDataSourcePlaceholder
        ).length;

      ds.expandGroup('A');
      ds.update();

      await expect.poll(loadedCount).to.equal(2);

      const group = ds.items[0] as ListDataSourceGroupItem<Person>;

      ds.selectAll();
      ds.deselect(group);
      ds.select(group.members![0]);

      secondPage.resolve({ items: people.slice(2, 4), totalItems: 4 });

      await expect.poll(() => group.members?.[3]?.data).to.equal(people[3]);

      const expectOnlyFirstRowSelected = (): void => {
        expect(ds.isSelected(group.members![0])).to.be.true;
        expect(ds.isSelected(group.members![1])).to.be.false;
        expect(ds.isSelected(group.members![2])).to.be.false;
        expect(ds.isSelected(group.members![3])).to.be.false;
      };

      expectOnlyFirstRowSelected();

      // A refresh fetches all pages again
      ds.update();

      await expect.poll(loadedCount).to.equal(4);
      expectOnlyFirstRowSelected();
    });

    it('should keep a row selected again with toggleItems when the group is refetched', async () => {
      const secondPage = Promise.withResolvers<FetchListDataSourceCallbackResult<Person>>();

      ds = new FetchListDataSource<Person>({
        fetchPage: ({ page }) =>
          page === 0
            ? Promise.resolve({ items: people.slice(0, 2), totalItems: 4 })
            : secondPage.promise,
        getId: item => item.id,
        groups: [{ id: 'A' }],
        pageSize: 2,
        selects: 'multiple'
      });

      const loadedCount = (): number =>
        [...ds.items].filter(
          i => i.type === 'data' && (i.data as unknown) !== ListDataSourcePlaceholder
        ).length;

      ds.expandGroup('A');
      ds.update();

      await expect.poll(loadedCount).to.equal(2);

      const group = ds.items[0] as ListDataSourceGroupItem<Person>;

      ds.selectAll();
      ds.deselect(group);
      ds.toggleItems([group.members![0]], true);

      secondPage.resolve({ items: people.slice(2, 4), totalItems: 4 });

      await expect.poll(() => group.members?.[3]?.data).to.equal(people[3]);

      // A refresh fetches all pages again
      ds.update();

      await expect.poll(loadedCount).to.equal(4);
      expect(ds.isSelected(group.members![0])).to.be.true;
      expect(ds.isSelected(group.members![1])).to.be.false;
      expect(ds.isSelected(group.members![2])).to.be.false;
      expect(ds.isSelected(group.members![3])).to.be.false;
    });

    it('should keep a deselected row deselected after the group is refetched', async () => {
      ds = new FetchListDataSource<Person>({
        fetchPage: () => Promise.resolve({ items: people.slice(0, 2), totalItems: 2 }),
        getId: item => item.id,
        groups: [{ id: 'A' }],
        pageSize: 10,
        selects: 'multiple'
      });

      const loadedCount = (): number =>
        [...ds.items].filter(
          i => i.type === 'data' && (i.data as unknown) !== ListDataSourcePlaceholder
        ).length;

      ds.expandGroup('A');
      ds.update();

      await expect.poll(loadedCount).to.equal(2);

      const group = ds.items[0] as ListDataSourceGroupItem<Person>;

      ds.select(group);
      ds.deselect(group.members![0]);

      expect(ds.isSelected(group)).to.be.false;

      // A refresh, as the grid does, fetches the members again
      ds.update();

      await expect.poll(loadedCount).to.equal(2);
      expect(ds.isSelected(group.members![0])).to.be.false;
      expect(ds.isSelected(group.members![1])).to.be.true;
    });

    it('should fetch and show the items of the group after it is expanded', async () => {
      const fetchPage = spy(() => Promise.resolve({ items: people.slice(0, 2), totalItems: 2 }));

      ds = new FetchListDataSource<Person>({
        fetchPage,
        getId: item => item.id,
        groups: [{ id: 'A', label: 'A' }],
        pageSize: 10
      });

      expect(ds.items.length).to.equal(1);

      ds.expandGroup('A');
      ds.update();

      // Accessing the items (as a grid does when rendering) triggers the fetch
      await expect.poll(() => [...ds.items].length).to.equal(3);
      expect(fetchPage).to.have.been.calledWithMatch({ group: 'A' });
    });

    it('should still show the items of an expanded group after another group is expanded', async () => {
      const fetchPage = spy(({ group }: { group: unknown }) =>
        Promise.resolve({
          items: group === 'A' ? people.slice(0, 2) : people.slice(2, 4),
          totalItems: 2
        })
      );

      ds = new FetchListDataSource<Person>({
        fetchPage,
        getId: item => item.id,
        groups: [
          { id: 'A', size: 2 },
          { id: 'B', size: 2 }
        ],
        pageSize: 10
      });

      ds.expandGroup('A');
      ds.update();

      await expect
        .poll(
          () =>
            [...ds.items].filter(
              i => i.type === 'data' && (i.data as unknown) !== ListDataSourcePlaceholder
            ).length
        )
        .to.equal(2);

      ds.expandGroup('B');
      ds.update();

      await expect
        .poll(
          () =>
            [...ds.items].filter(
              i => i.type === 'data' && (i.data as unknown) !== ListDataSourcePlaceholder
            ).length
        )
        .to.equal(4);
    });
  });
});
