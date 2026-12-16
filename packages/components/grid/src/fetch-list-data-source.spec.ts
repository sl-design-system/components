import {
  FetchListDataSource,
  type FetchListDataSourceCallbackResult
} from '@sl-design-system/data-source';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { spy } from 'sinon';
import { describe, expect, it } from 'vitest';
import { server, userEvent } from 'vitest/browser';
import { type Grid } from './grid.js';
import './register.js';

async function tab(options?: { shift?: boolean }): Promise<void> {
  if (server.browser === 'webkit' && server.platform === 'darwin') {
    await userEvent.keyboard(
      options?.shift ? '{Alt>}{Shift>}{Tab}{/Shift}{/Alt}' : '{Alt>}{Tab}{/Alt}'
    );
  } else {
    await userEvent.tab(options);
  }
}

describe('sl-grid with a FetchListDataSource', () => {
  it.each(['PageDown', 'Ctrl+End', 'reentry', 'Tab away', 'click outside'])(
    'should preserve focus ownership when a delayed row loads after %s',
    async action => {
      type Item = { id: number };
      const pendingPages = new Map<
        number,
        ReturnType<typeof Promise.withResolvers<FetchListDataSourceCallbackResult<Item>>>
      >();
      const dataSource = new FetchListDataSource<Item>({
        size: 1000,
        pageSize: 10,
        getId: item => item.id,
        fetchPage: ({ page, pageSize }) => {
          if (page === 0) {
            return Promise.resolve({
              items: Array.from({ length: pageSize }, (_, id) => ({ id })),
              totalItems: 1000
            });
          }

          let pending = pendingPages.get(page);

          if (!pending) {
            pending = Promise.withResolvers<FetchListDataSourceCallbackResult<Item>>();
            pendingPages.set(page, pending);
          }

          return pending.promise;
        }
      });
      const wrapper = await fixture<HTMLDivElement>(html`
        <div>
          <div style="block-size: 240px; overflow: auto">
            <sl-grid arrow-navigation .dataSource=${dataSource}>
              <sl-grid-column path="id" width="160"></sl-grid-column>
            </sl-grid>
          </div>
          <button id="after" type="button">After</button>
          <p id="outside">Outside the grid</p>
        </div>
      `);
      const grid = wrapper.querySelector<Grid<Item>>('sl-grid')!,
        row = action === 'Ctrl+End' ? 999 : 10,
        page = Math.floor(row / 10),
        cell = (): HTMLTableCellElement | null => grid.tbody.querySelector(`tr[index="${row}"] td`);

      await expect.poll(() => grid.tbody.querySelector('td')?.textContent?.trim()).toBe('0');

      grid.tbody.rows[0].cells[0].focus();

      await userEvent.keyboard(action === 'Ctrl+End' ? '{Control>}{End}{/Control}' : '{PageDown}');

      await expect
        .poll(() => cell() !== null && grid.shadowRoot!.activeElement === cell())
        .toBe(true);
      await expect.poll(() => pendingPages.has(page)).toBe(true);

      if (action === 'reentry') {
        await tab();
        await tab({ shift: true });

        expect(grid.shadowRoot!.activeElement).toBe(cell());
      } else if (action === 'Tab away') {
        await tab();

        expect(document.activeElement?.id).toBe('after');
      } else if (action === 'click outside') {
        await userEvent.click(wrapper.querySelector('#outside')!);
      }

      const placeholder = cell()!;

      pendingPages.get(page)!.resolve({
        items: Array.from({ length: 10 }, (_, index) => ({ id: page * 10 + index })),
        totalItems: 1000
      });

      await expect.poll(() => cell()?.textContent?.trim()).toBe(String(row));

      expect(placeholder.isConnected).toBe(false);

      if (action === 'Tab away') {
        expect(document.activeElement?.id).toBe('after');
      } else if (action === 'click outside') {
        expect(grid.table.matches(':focus-within')).toBe(false);
      } else {
        await expect
          .poll(() => cell() !== null && grid.shadowRoot!.activeElement === cell())
          .toBe(true);

        await userEvent.keyboard('{ArrowUp}');

        await expect
          .poll(() => grid.shadowRoot!.activeElement?.closest('tr')?.getAttribute('index'))
          .toBe(String(row - 1));
      }
    }
  );

  it('should not fetch unloaded pages when restoring arrow navigation after a data refresh', async () => {
    type Item = { id: number };

    const pending = Promise.withResolvers<FetchListDataSourceCallbackResult<Item>>(),
      requestedPages: number[] = [];

    let refreshing = false;

    const dataSource = new FetchListDataSource<Item>({
      size: 2000,
      pageSize: 20,
      getId: item => item.id,
      fetchPage: ({ page, pageSize }) => {
        if (refreshing) {
          requestedPages.push(page);

          return pending.promise.then(({ totalItems }) => ({
            items: Array.from({ length: pageSize }, (_, index) => ({
              id: page * pageSize + index
            })),
            totalItems
          }));
        }

        return Promise.resolve({
          items: Array.from({ length: pageSize }, (_, index) => ({ id: page * pageSize + index })),
          totalItems: 2000
        });
      }
    });

    const container = await fixture<HTMLDivElement>(html`
      <div style="block-size: 240px; overflow: auto">
        <sl-grid arrow-navigation .dataSource=${dataSource}>
          <sl-grid-column path="id" width="160"></sl-grid-column>
        </sl-grid>
      </div>
    `);

    const grid = container.querySelector<Grid<Item>>('sl-grid')!;

    await expect.poll(() => grid.tbody.querySelector('td')?.textContent?.trim()).toBe('0');

    grid.tbody.rows[0].cells[0].focus();
    refreshing = true;
    dataSource.update();
    await grid.updateComplete;
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    // Rendering the visible range may reload its pages; restoring an identity must
    // not walk all 100 pages while those replacement requests are still pending.
    expect(requestedPages.length).toBeGreaterThan(0);
    expect(Math.max(...requestedPages)).toBeLessThan(10);
    expect(new Set(requestedPages).size).toBeLessThan(10);

    pending.resolve({
      items: Array.from({ length: 20 }, (_, id) => ({ id })),
      totalItems: 2000
    });

    await expect.poll(() => grid.tbody.querySelector('td')?.textContent?.trim()).toBe('0');
  });

  it('should not duplicate pending requests when two grids mount and rerender with separate data sources', async () => {
    type Item = { id: number };
    const request = Promise.withResolvers<FetchListDataSourceCallbackResult<Item>>();
    const fetchPage = spy(() => request.promise);
    const first = new FetchListDataSource({ fetchPage, pageSize: 30 });
    const second = new FetchListDataSource({ fetchPage, pageSize: 30 });

    // Start loading before mounting, so the grid's initial update overlaps the request.
    void first.items[0];
    void second.items[0];

    const container = await fixture<HTMLDivElement>(html`
      <div>
        <div style="height: 200px">
          <sl-grid .dataSource=${first}><sl-grid-column path="id"></sl-grid-column></sl-grid>
        </div>
        <div style="height: 200px">
          <sl-grid .dataSource=${second}><sl-grid-column path="id"></sl-grid-column></sl-grid>
        </div>
      </div>
    `);

    const grids = container.querySelectorAll<Grid<Item>>('sl-grid');
    await new Promise(resolve => setTimeout(resolve, 50));

    grids.forEach(grid => grid.requestUpdate());
    await Promise.all(Array.from(grids, grid => grid.updateComplete));
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(fetchPage.callCount).to.equal(2);

    request.resolve({ items: [{ id: 1 }], totalItems: 1 });

    await expect
      .poll(() => grids[0].renderRoot.querySelector('td')?.textContent?.trim())
      .to.equal('1');
    await expect
      .poll(() => grids[1].renderRoot.querySelector('td')?.textContent?.trim())
      .to.equal('1');
    expect(fetchPage.callCount).to.equal(2);
  });

  it('should not duplicate pending requests when two grids mount and rerender with a shared data source', async () => {
    type Item = { id: number };
    const request = Promise.withResolvers<FetchListDataSourceCallbackResult<Item>>();
    const fetchPage = spy(() => request.promise);
    const first = new FetchListDataSource({ fetchPage, pageSize: 30 });
    const second = first;

    // Start loading before mounting, so the grid's initial update overlaps the request.
    void first.items[0];
    void second.items[0];

    const container = await fixture<HTMLDivElement>(html`
      <div>
        <div style="height: 200px">
          <sl-grid .dataSource=${first}><sl-grid-column path="id"></sl-grid-column></sl-grid>
        </div>
        <div style="height: 200px">
          <sl-grid .dataSource=${second}><sl-grid-column path="id"></sl-grid-column></sl-grid>
        </div>
      </div>
    `);

    const grids = container.querySelectorAll<Grid<Item>>('sl-grid');
    await new Promise(resolve => setTimeout(resolve, 50));

    grids.forEach(grid => grid.requestUpdate());
    await Promise.all(Array.from(grids, grid => grid.updateComplete));
    await new Promise(resolve => setTimeout(resolve, 50));

    expect(fetchPage.callCount).to.equal(1);

    request.resolve({ items: [{ id: 1 }], totalItems: 1 });

    await expect
      .poll(() => grids[0].renderRoot.querySelector('td')?.textContent?.trim())
      .to.equal('1');
    await expect
      .poll(() => grids[1].renderRoot.querySelector('td')?.textContent?.trim())
      .to.equal('1');
    expect(fetchPage.callCount).to.equal(1);
  });
});
