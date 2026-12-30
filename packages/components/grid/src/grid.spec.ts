import { type VirtualizerHostElement, virtualizerRef } from '@lit-labs/virtualizer/virtualize.js';
import { Avatar } from '@sl-design-system/avatar';
import { Button } from '@sl-design-system/button';
import '@sl-design-system/button/register.js';
import { type Checkbox } from '@sl-design-system/checkbox';
import {
  ArrayListDataSource,
  FetchListDataSource,
  type ListDataSourceGroupItem,
  ListDataSourcePlaceholder,
  isListDataSourceDataItem
} from '@sl-design-system/data-source';
import '@sl-design-system/menu/register.js';
import { type ToolBar } from '@sl-design-system/tool-bar';
import '@sl-design-system/tooltip/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { LitElement, type TemplateResult, html, render } from 'lit';
import { type SinonSpy, spy, stub } from 'sinon';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type GridColumn, type GridColumnDataRenderer } from './column.js';
import { type Grid, type SlActiveRowChangeEvent } from './grid.js';
import { type GridGroupHeader } from './group-header.js';
import './register.js';
import { waitForGridToRenderData } from './utils.js';

// `ariaNotify()` in the shared package passes messages on after a delay
const waitForAnnouncement = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 200));

type Person = { firstName: string; lastName: string; email?: string; group?: string };
type Student = Person & { school: { id: number; name: string } };

describe('sl-grid', () => {
  let el: Grid<Person>;
  const multipleSelectItems = [
    { firstName: 'John', lastName: 'Doe' },
    { firstName: 'Jane', lastName: 'Smith' }
  ];

  const mountMultipleSelectGrid = async (bulkActions?: unknown): Promise<Grid<Person>> => {
    el = await fixture(html`
      <sl-grid .items=${multipleSelectItems}>
        <sl-grid-selection-column></sl-grid-selection-column>
        <sl-grid-column path="firstName"></sl-grid-column>
        <sl-grid-column path="lastName"></sl-grid-column>
        ${bulkActions}
      </sl-grid>
    `);

    await waitForGridToRenderData(el);

    return el;
  };

  describe('keyboard focus after selection changes', () => {
    const expectFocusToBePreserved = async (
      mode: 'activate' | 'single' | 'multiple',
      key: 'Enter' | 'Space'
    ): Promise<void> => {
      const items = [
        { firstName: 'John', lastName: 'Doe' },
        { firstName: 'Jane', lastName: 'Smith' },
        { firstName: 'Sam', lastName: 'Jones' }
      ];

      el = await fixture(html`
        <sl-grid
          .items=${items}
          .rowAction=${mode === 'activate' ? 'activate' : mode === 'single' ? 'select' : undefined}
          .selects=${mode === 'single' ? 'single' : undefined}>
          ${mode === 'multiple' ? html`<sl-grid-selection-column></sl-grid-selection-column>` : ''}
          <sl-grid-column
            path="firstName"
            width="200"
            .scopedElements=${{ 'sl-button': Button }}
            .renderer=${({ firstName }: Person) => html`<sl-button>${firstName}</sl-button>`}></sl-grid-column>
        </sl-grid>
      `);
      await waitForGridToRenderData(el);
      await el.updateComplete;

      await expect.poll(() => getComputedStyle(el.table).visibility).toBe('visible');

      const selector = mode === 'multiple' ? 'sl-checkbox input' : 'sl-button',
        rows = el.tbody.querySelectorAll('tr'),
        control = rows[1].querySelector<HTMLElement>(selector)!,
        nextControl =
          mode === 'multiple'
            ? rows[1].querySelector<HTMLElement>('sl-button')!
            : rows[2].querySelector<HTMLElement>(selector)!;

      control.focus();

      expect(el.shadowRoot!.activeElement).to.equal(control);

      for (const selected of [true, false]) {
        await userEvent.keyboard(`{${key}}`);

        await expect
          .poll(() =>
            el.tbody
              .querySelectorAll('tr')[1]
              .getAttribute(mode === 'activate' ? 'aria-selected' : 'part')
          )
          .to.equal(
            mode === 'activate' ? String(selected) : `row even${selected ? ' selected' : ''}`
          );

        expect(control.isConnected).to.be.true;

        expect(el.shadowRoot!.activeElement).to.equal(control);
      }

      await userEvent.tab();

      expect(el.shadowRoot!.activeElement).to.equal(nextControl);
    };

    it('should preserve focus when toggling activation with Enter', async () => {
      await expectFocusToBePreserved('activate', 'Enter');
    });

    it('should preserve focus when toggling activation with Space', async () => {
      await expectFocusToBePreserved('activate', 'Space');
    });

    it('should preserve focus when toggling single selection with Enter', async () => {
      await expectFocusToBePreserved('single', 'Enter');
    });

    it('should preserve focus when toggling single selection with Space', async () => {
      await expectFocusToBePreserved('single', 'Space');
    });

    it('should preserve focus when toggling multiple selection with Space', async () => {
      await expectFocusToBePreserved('multiple', 'Space');
    });

    it('should preserve the focused control and Tab order when records are replaced under stable IDs', async () => {
      const items = [
          { id: 1, firstName: 'John', lastName: 'Doe' },
          { id: 2, firstName: 'Jane', lastName: 'Smith' },
          { id: 3, firstName: 'Sam', lastName: 'Jones' }
        ],
        dataSource = new ArrayListDataSource(items);
      el = await fixture(html`
        <sl-grid .dataSource=${dataSource}>
          <sl-grid-column
            path="firstName"
            width="200"
            .scopedElements=${{ 'sl-button': Button }}
            .renderer=${({ firstName }: Person) => html`<sl-button>${firstName}</sl-button>`}></sl-grid-column>
        </sl-grid>
      `);
      await waitForGridToRenderData(el);

      await expect.poll(() => getComputedStyle(el.table).visibility).toBe('visible');

      const rows = el.tbody.querySelectorAll('tr'),
        control = rows[1].querySelector<HTMLElement>('sl-button')!,
        nextControl = rows[2].querySelector<HTMLElement>('sl-button')!;
      control.focus();

      expect(el.shadowRoot!.activeElement).to.equal(control);

      dataSource.setData(items.map(item => ({ ...item, firstName: `${item.firstName} updated` })));
      dataSource.update();

      await expect.poll(() => control.textContent?.trim()).to.equal('Jane updated');

      expect(el.tbody.querySelectorAll('tr')[1].querySelector('sl-button')).to.equal(control);

      expect(control.isConnected).to.be.true;

      expect(el.shadowRoot!.activeElement).to.equal(control);

      await userEvent.tab();

      expect(el.shadowRoot!.activeElement).to.equal(nextControl);
    });

    it('should preserve focus and scroll position when selecting a row after scrolling down', async () => {
      const items = Array.from({ length: 40 }, (_, i) => ({
        firstName: `First ${i}`,
        lastName: `Last ${i}`
      }));

      const wrapper = await fixture<HTMLDivElement>(html`
        <div style="height: 300px; overflow: auto;">
          <sl-grid .items=${items} row-action="select" selects="single">
            <sl-grid-column
              path="firstName"
              width="200"
              .scopedElements=${{ 'sl-button': Button }}
              .renderer=${({ firstName }: Person) => html`<sl-button>${firstName}</sl-button>`}></sl-grid-column>
          </sl-grid>
        </div>
      `);
      const grid = wrapper.querySelector('sl-grid') as Grid;
      await waitForGridToRenderData(grid);
      await grid.updateComplete;

      wrapper.scrollTop = 400;
      await new Promise(r => setTimeout(r, 50));
      const rows = grid.tbody.querySelectorAll('tr');
      const targetRow = rows[rows.length - 2];
      const button = targetRow.querySelector<HTMLElement>('sl-button')!;
      button.focus();

      const scrollAfterFocus = wrapper.scrollTop;
      await userEvent.keyboard('{Space}');
      await grid.updateComplete;

      expect(wrapper.scrollTop).to.equal(scrollAfterFocus);

      expect(grid.shadowRoot!.activeElement).to.equal(button);
    });
  });

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid
          .items=${[
            { firstName: 'John', lastName: 'Doe' },
            { firstName: 'Jane', lastName: 'Smith' }
          ]}>
          <sl-grid-column path="firstName"></sl-grid-column>
          <sl-grid-column path="lastName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);
    });

    it('should not have the row-action property set', () => {
      expect(el).not.to.have.attribute('row-action');

      expect(el.rowAction).to.be.undefined;
    });

    it('should render a table with header and body', () => {
      const table = el.renderRoot.querySelector('table');

      expect(table).to.exist;

      expect(table).to.have.attribute('role', 'table');

      expect(table).to.contain('thead');

      expect(table).to.contain('tbody');
    });

    it('should render column headers', () => {
      const columns = Array.from(el.renderRoot.querySelectorAll('th')).map(col =>
        col.textContent?.trim()
      );

      expect(columns).to.deep.equal(['First name', 'Last name']);
    });

    it('should render table rows', () => {
      const rows = Array.from(el.renderRoot.querySelectorAll('tbody tr')).map(row =>
        Array.from(row.querySelectorAll('td')).map(cell => cell.textContent?.trim())
      );

      expect(rows).to.deep.equal([
        ['John', 'Doe'],
        ['Jane', 'Smith']
      ]);
    });

    it('should render aria-rowindex values starting at 1', () => {
      const rowIndices = Array.from(el.renderRoot.querySelectorAll('tbody tr')).map(row =>
        row.getAttribute('aria-rowindex')
      );

      expect(rowIndices).to.deep.equal(['1', '2']);
    });

    it('should not have aria-selected when no row action or selection is configured', () => {
      const rows = el.renderRoot.querySelectorAll<HTMLTableRowElement>('tbody tr');

      rows.forEach(row => {
        expect(row).not.to.have.attribute('aria-selected');
      });
    });
  });

  describe('variable row heights', () => {
    const expectRowsToFit = async (length: number) => {
      await expect.poll(() => el.tbody.querySelectorAll('tr').length).toBe(length);

      await expect
        .poll(() => {
          const rows = Array.from(el.tbody.querySelectorAll('tr'), row =>
              row.getBoundingClientRect()
            ),
            body = el.tbody.getBoundingClientRect();

          // Include borders and pixel rounding, but no stale estimated whitespace.
          return Math.abs(body.height - rows.reduce((height, row) => height + row.height, 0));
        })
        .toBeLessThanOrEqual(2);

      await expect
        .poll(() => {
          const rows = Array.from(el.tbody.querySelectorAll('tr'), row =>
            row.getBoundingClientRect()
          );

          return rows.slice(1).every((row, index) => Math.abs(row.top - rows[index].bottom) <= 1);
        })
        .toBe(true);
      await expect
        .poll(() => {
          const body = el.tbody.getBoundingClientRect(),
            lastRow = el.tbody.querySelector('tr:last-of-type')!.getBoundingClientRect();

          return Math.abs(body.bottom - lastRow.bottom);
        })
        .toBeLessThanOrEqual(2);
    };

    const checkFilteredRows = async (count: number) => {
      const dataSource = new ArrayListDataSource<Person>([
        ...Array.from({ length: 20 }, (_, index) => ({
          firstName: `Short ${index}`,
          lastName: 'Doe'
        })),
        ...Array.from({ length: count }, (_, index) => ({
          firstName: 'This is a really long description of a profession '.repeat(8 - index * 3),
          lastName: 'Long'
        }))
      ]);

      el = await fixture(html`
        <sl-grid style="width: 300px" .dataSource=${dataSource}>
          <sl-grid-column path="firstName" width="200" grow="0"></sl-grid-column>
          <sl-grid-column path="lastName" width="100" grow="0"></sl-grid-column>
        </sl-grid>
      `);
      await waitForGridToRenderData(el);

      await expect.poll(() => getComputedStyle(el.table).visibility).toBe('visible');

      dataSource.addFilter('height', 'lastName', 'Long');
      dataSource.update();

      await expectRowsToFit(count);

      dataSource.removeFilter('height');
      dataSource.update();

      await expect.poll(() => el.tbody.querySelectorAll('tr').length).toBeGreaterThan(count);

      dataSource.addFilter('height', 'firstName', 'Short 0');
      dataSource.update();
      await expectRowsToFit(1);

      dataSource.addFilter('height', 'lastName', 'Missing');
      dataSource.update();

      await expect.poll(() => el.tbody.querySelectorAll('tr').length).toBe(0);

      dataSource.addFilter('height', 'lastName', 'Long');
      dataSource.update();
      await expectRowsToFit(count);
    };

    it('should fit one long row after filtering', async () => {
      await checkFilteredRows(1);
    });

    it('should fit two long rows after filtering', async () => {
      await checkFilteredRows(2);
    });

    it('should replace distinct loading rows when fetched pages resolve out of order', async () => {
      const resolvers: Array<(result: { items: Person[]; totalItems: number }) => void> = [],
        dataSource = new FetchListDataSource<Person>({
          pageSize: 3,
          size: 6,
          fetchPage: ({ page }) =>
            new Promise(resolve => {
              resolvers[page] = resolve;
            })
        }),
        people = ['John', 'Jane', 'Alice', 'Bob', 'Mary', 'Eve'].map(firstName => ({
          firstName,
          lastName: 'Test'
        }));

      el = await fixture(html`
        <sl-grid .dataSource=${dataSource}>
          <sl-grid-column path="firstName"></sl-grid-column>
        </sl-grid>
      `);
      await waitForGridToRenderData(el);

      await expect.poll(() => el.tbody.querySelectorAll('td[part~="placeholder"]').length).toBe(6);

      await expect.poll(() => typeof resolvers[1]).toBe('function');

      el.requestUpdate();
      await el.updateComplete;

      resolvers[1]({ items: people.slice(3), totalItems: 6 });

      await expect.poll(() => el.tbody.querySelectorAll('td[part~="placeholder"]').length).toBe(3);

      el.requestUpdate();
      await el.updateComplete;

      resolvers[0]({ items: people.slice(0, 3), totalItems: 6 });

      await expect
        .poll(() =>
          Array.from(el.tbody.querySelectorAll('tr'), row =>
            row.querySelector('td')?.textContent?.trim()
          )
        )
        .to.deep.equal(people.map(person => person.firstName));

      expect(el.tbody.querySelectorAll('td[part~="placeholder"]')).to.have.length(0);
    });

    it('should fit wrapped rows after replacing measured placeholders with a smaller fetched result', async () => {
      let resolveFetch!: (result: { items: Person[]; totalItems: number }) => void;
      const pendingFetch = new Promise<{ items: Person[]; totalItems: number }>(resolve => {
          resolveFetch = resolve;
        }),
        dataSource = new FetchListDataSource<Person>({
          pageSize: 20,
          fetchPage: () => pendingFetch
        }),
        initialItems = dataSource.items,
        items = [
          {
            firstName: 'This is a really long description of a profession '.repeat(8),
            lastName: 'First'
          },
          {
            firstName: 'This is a really long description of a profession '.repeat(5),
            lastName: 'Second'
          }
        ];

      el = await fixture(html`
        <sl-grid style="width: 300px" .dataSource=${dataSource}>
          <sl-grid-column path="firstName" width="200" grow="0"></sl-grid-column>
          <sl-grid-column path="lastName" width="100" grow="0"></sl-grid-column>
        </sl-grid>
      `);
      await waitForGridToRenderData(el);

      await expect.poll(() => el.tbody.querySelectorAll('td[part~="placeholder"]').length).toBe(20);

      // Do not resolve the fetch until the ten placeholder rows have actually
      // been measured and positioned, so their indices populate the old cache.
      await expectRowsToFit(10);
      resolveFetch({ items, totalItems: items.length });

      await expect.poll(() => el.tbody.querySelectorAll('td[part~="placeholder"]').length).toBe(0);

      await expect.poll(() => dataSource.size).toBe(2);

      expect(dataSource.items).not.to.equal(initialItems);

      await expectRowsToFit(2);

      const rows = el.tbody.querySelectorAll('tr');

      expect(rows[0].textContent).to.contain(items[0].firstName);

      expect(rows[1].textContent).to.contain(items[1].firstName);

      expect(rows[0].getBoundingClientRect().height).to.be.greaterThan(
        rows[1].getBoundingClientRect().height
      );
    });
  });

  describe('automatic column widths', () => {
    it('should retry initial sizing when fonts finish while the grid is detached', async () => {
      let resolveFonts!: (fonts: FontFaceSet) => void,
        fontsRequested = false;
      const pendingFonts = new Promise<FontFaceSet>(resolve => {
          resolveFonts = resolve;
        }),
        fontsReady = stub(document.fonts, 'ready').get(() => {
          fontsRequested = true;
          return pendingFonts;
        });

      try {
        el = await fixture(html`
          <sl-grid .items=${[{ firstName: 'A very long student name', lastName: 'Smith' }]}>
            <sl-grid-column path="firstName"></sl-grid-column>
          </sl-grid>
        `);
        await waitForGridToRenderData(el);

        // Wait for sizing to request fonts; the initial layout may already be complete.

        await expect.poll(() => fontsRequested).toBe(true);

        expect(getComputedStyle(el.table).visibility).to.equal('hidden');

        const parent = el.parentElement!;
        el.remove();
        resolveFonts(document.fonts);
        // Allow the interrupted sizing pass to finish before reconnecting.
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
        const measure = spy(el, 'recalculateColumnWidths');
        try {
          parent.append(el);

          await expect.poll(() => getComputedStyle(el.table).visibility).toBe('visible');

          expect(measure).to.have.been.called;

          expect(el.querySelector<GridColumn>('sl-grid-column')!.width).to.be.greaterThan(100);
        } finally {
          measure.restore();
        }
      } finally {
        resolveFonts(document.fonts);
        fontsReady.restore();
      }
    });

    it('should ignore an interrupted layout from an earlier connection and retry sizing', async () => {
      el = await fixture(html`
        <sl-grid .items=${[{ firstName: 'A very long student name', lastName: 'Smith' }]}>
          <sl-grid-column path="firstName"></sl-grid-column>
        </sl-grid>
      `);
      let rejectLayout!: (reason: Error) => void,
        layoutRequested = false;
      const interruptedLayout = new Promise<void>((_, reject) => {
          rejectLayout = reject;
        }),
        virtualizer = (el.tbody as VirtualizerHostElement)[virtualizerRef]!,
        layoutComplete = stub(virtualizer, 'layoutComplete').get(() => {
          layoutRequested = true;
          return interruptedLayout;
        });
      try {
        await expect.poll(() => layoutRequested).toBe(true);

        expect(getComputedStyle(el.table).visibility).to.equal('hidden');

        const parent = el.parentElement!;
        el.remove();
        layoutComplete.restore();
        parent.append(el);
        // Rejection may arrive after reconnection; it belongs to the old attempt.
        rejectLayout(new Error('Virtualizer disconnected'));

        await expect.poll(() => getComputedStyle(el.table).visibility).toBe('visible');

        expect(el.querySelector<GridColumn>('sl-grid-column')!.width).to.be.greaterThan(100);
      } finally {
        layoutComplete.restore();
      }
    });

    it('should reveal the initial table only after its automatic widths are ready', async () => {
      let resolveFonts!: (fonts: FontFaceSet) => void;
      const pendingFonts = new Promise<FontFaceSet>(resolve => {
          resolveFonts = resolve;
        }),
        fontsReady = stub(document.fonts, 'ready').get(() => pendingFonts);

      try {
        el = await fixture(html`
          <sl-grid
            style="inline-size: 320px"
            .items=${[{ firstName: 'A very long student name', lastName: 'Smith' }]}>
            <sl-grid-column grow="3" path="firstName"></sl-grid-column>
            <sl-grid-column path="lastName"></sl-grid-column>
          </sl-grid>
        `);
        await waitForGridToRenderData(el);

        expect(getComputedStyle(el.table).visibility).to.equal('hidden');

        resolveFonts(document.fonts);

        await expect.poll(() => getComputedStyle(el.table).visibility).toBe('visible');

        const widths = () =>
            Array.from(el.thead.querySelectorAll('th')).map(
              cell => cell.getBoundingClientRect().width
            ),
          initialWidths = widths();

        expect(el.querySelector<GridColumn>('sl-grid-column')!.width).to.be.greaterThan(100);

        // Observe actual paints after reveal, including virtualizer range updates.
        for (let frame = 0; frame < 10; frame++) {
          await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

          expect(widths()).to.deep.equal(initialWidths);
        }
      } finally {
        resolveFonts(document.fonts);
        fontsReady.restore();
      }
    });

    it('should reveal an empty grid without waiting for data to arrive', async () => {
      el = await fixture(html`
        <sl-grid .items=${[]}>
          <sl-grid-column path="firstName"></sl-grid-column>
        </sl-grid>
      `);

      await expect.poll(() => el.thead.querySelector('th')?.textContent?.trim()).toBe('First name');

      await expect.poll(() => getComputedStyle(el.table).visibility).toBe('visible');
    });

    it('should fit custom cell content at 320px after rendering', async () => {
      el = await fixture(html`
        <sl-grid
          style="inline-size: 320px"
          .items=${[{ firstName: 'Jacob van der Moore', lastName: 'Gymnasium Sankt Georg' }]}>
          <sl-grid-column
            .scopedElements=${{ 'sl-avatar': Avatar }}
            .renderer=${(person: Person) => html`<sl-avatar size="sm" .displayName=${person.firstName}></sl-avatar>`}></sl-grid-column>
          <sl-grid-column ellipsize-text path="lastName"></sl-grid-column>
        </sl-grid>
      `);
      await waitForGridToRenderData(el);

      await expect
        .poll(() => {
          const avatar = el.renderRoot.querySelector<Avatar>('sl-avatar'),
            name = avatar?.renderRoot.querySelector<HTMLElement>('[part="name"]'),
            slot = el.renderRoot
              .querySelector('sl-ellipsize-text')
              ?.shadowRoot?.querySelector('slot');
          return (
            !!name &&
            !!slot &&
            name.clientWidth >= name.scrollWidth &&
            slot.clientWidth >= slot.scrollWidth
          );
        })
        .toBe(true);
    });

    it('should wait for fonts before reading cell geometry', async () => {
      el = await fixture(html`
        <sl-grid style="inline-size: 320px" .items=${[{ firstName: 'Jane', lastName: 'Smith' }]}>
          <sl-grid-column path="firstName"></sl-grid-column>
          <sl-grid-column path="lastName"></sl-grid-column>
        </sl-grid>
      `);
      await waitForGridToRenderData(el);
      await el.recalculateColumnWidths();

      let resolveFonts!: (fonts: FontFaceSet) => void,
        fontsRequested = false,
        sizing: Promise<void> | undefined;
      const pendingFonts = new Promise<FontFaceSet>(resolve => {
          resolveFonts = resolve;
        }),
        fontsReady = stub(document.fonts, 'ready').get(() => {
          fontsRequested = true;
          return pendingFonts;
        }),
        measurement = spy(),
        getRect = Element.prototype.getBoundingClientRect,
        geometry = stub(Element.prototype, 'getBoundingClientRect').callsFake(
          function (this: Element) {
            if (this instanceof HTMLTableCellElement && this.getRootNode() === el.renderRoot) {
              measurement();
            }
            return getRect.call(this);
          }
        );

      try {
        sizing = el.recalculateColumnWidths();

        // Wait until the sizing pass reaches the controlled font-readiness promise.

        await expect.poll(() => fontsRequested).toBe(true);

        expect(measurement).not.to.have.been.called;

        resolveFonts(document.fonts);
        await sizing;

        expect(measurement).to.have.been.called;

        expect(el.querySelector<GridColumn>('sl-grid-column')!.width).to.be.greaterThan(0);
      } finally {
        resolveFonts(document.fonts);
        try {
          await sizing;
        } finally {
          geometry.restore();
          fontsReady.restore();
        }
      }
    });

    it('should coalesce requests and remeasure a range changed while cells update', async () => {
      el = await fixture(html`
        <sl-grid .items=${[{ firstName: 'Jane', lastName: 'Smith' }]}>
          <sl-grid-column
            .scopedElements=${{ 'sl-avatar': Avatar }}
            .renderer=${(person: Person) => html`<sl-avatar size="sm" .displayName=${person.firstName}></sl-avatar>`}></sl-grid-column>
        </sl-grid>
      `);
      await waitForGridToRenderData(el);
      await el.recalculateColumnWidths();

      const avatar = el.renderRoot.querySelector<Avatar>('sl-avatar')!,
        cell = el.renderRoot.querySelector<HTMLTableCellElement>('th')!,
        measurement = spy(cell, 'getBoundingClientRect');
      let releaseUpdate!: () => void;
      const pendingUpdate = new Promise<boolean>(resolve => {
          releaseUpdate = () => resolve(true);
        }),
        updateComplete = stub(avatar, 'updateComplete').get(() => pendingUpdate);

      try {
        const requests = [el.recalculateColumnWidths(), el.recalculateColumnWidths()];
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

        expect(measurement).not.to.have.been.called;

        // These requests arrive while the first pass is awaiting custom content.
        for (let index = 0; index < 5; index++) {
          el.tbody.dispatchEvent(new Event('rangeChanged'));
        }
        requests.push(el.recalculateColumnWidths());
        releaseUpdate();
        await Promise.all(requests);

        expect(measurement).to.have.been.calledTwice;
      } finally {
        releaseUpdate();
        updateComplete.restore();
        measurement.restore();
      }
    });

    it('should batch cell measurements and restore styles even if a measurement fails', async () => {
      el = await fixture(html`
        <sl-grid .items=${[{ firstName: 'Jane', lastName: 'Smith' }]}>
          <sl-grid-column path="firstName"></sl-grid-column>
          <sl-grid-column path="lastName"></sl-grid-column>
        </sl-grid>
      `);
      await waitForGridToRenderData(el);
      await el.recalculateColumnWidths();

      // Initial sizing also uses the scheduler. Finish it before injecting a
      // failure into the separate, explicitly requested measurement below.

      await expect.poll(() => getComputedStyle(el.table).visibility).toBe('visible');

      const cells = Array.from(el.renderRoot.querySelectorAll<HTMLElement>('th, tbody td')),
        firstCell = cells[0],
        lastCell = cells[cells.length - 1],
        getFirstRect = firstCell.getBoundingClientRect.bind(firstCell),
        firstMeasurement = stub(firstCell, 'getBoundingClientRect').callsFake(() => {
          expect(cells.every(cell => cell.style.inlineSize === 'max-content')).to.be.true;

          expect(cells.every(cell => cell.style.flexGrow === '0')).to.be.true;

          return getFirstRect();
        }),
        failedMeasurement = stub(lastCell, 'getBoundingClientRect').throws('Measurement failed');
      firstCell.style.inlineSize = '150px';
      firstCell.style.flexGrow = '2';

      try {
        await expect(el.recalculateColumnWidths()).rejects.toThrow('Measurement failed');

        expect(firstMeasurement).to.have.been.calledOnce;

        expect(firstCell.style.inlineSize).to.equal('150px');

        expect(firstCell.style.flexGrow).to.equal('2');

        expect(
          cells.slice(1).every(cell => cell.style.inlineSize === '' && cell.style.flexGrow === '')
        ).to.be.true;
      } finally {
        firstMeasurement.restore();
        failedMeasurement.restore();
      }

      // A failed pass must not leave the scheduler stuck on a rejected task.
      await el.recalculateColumnWidths();

      expect(firstCell.style.inlineSize).to.equal('150px');

      expect(firstCell.style.flexGrow).to.equal('2');
    });

    it('should skip custom content and font waits for fixed columns while updating their layout', async () => {
      el = await fixture(html`
        <sl-grid style="inline-size: 320px" .items=${[{ firstName: 'Jane', lastName: 'Smith' }]}>
          <sl-grid-column
            sticky
            width="220"
            .scopedElements=${{ 'sl-avatar': Avatar }}
            .renderer=${(person: Person) => html`<sl-avatar size="sm" .displayName=${person.firstName}></sl-avatar>`}></sl-grid-column>
          <sl-grid-column width="400" path="lastName"></sl-grid-column>
          <sl-grid-column .hidden=${true} path="firstName"></sl-grid-column>
        </sl-grid>
      `);
      await waitForGridToRenderData(el);
      await el.recalculateColumnWidths();

      const avatar = el.renderRoot.querySelector<Avatar>('sl-avatar')!,
        fixedColumn = el.querySelector<GridColumn>('sl-grid-column')!,
        cellUpdate = stub(avatar, 'updateComplete').get(() => {
          throw new Error('Fixed columns must not wait for custom content');
        }),
        fontsReady = stub(document.fonts, 'ready').get(() => {
          throw new Error('Fixed columns must not wait for fonts');
        });

      try {
        fixedColumn.width = 240;
        await el.recalculateColumnWidths();

        expect(el.style.getPropertyValue('--sl-grid-row-width')).to.equal('640px');

        expect(el.style.getPropertyValue('--sl-grid-scrollbar-margin-inline')).to.equal(
          '240px 0px'
        );

        expect(el.style.getPropertyValue('--sl-grid-scrollbar-inline-size')).to.equal(
          'calc(var(--sl-grid-width) - 240px)'
        );

        // Range changes in a fixed-width grid must use the same fast path.
        el.tbody.dispatchEvent(new Event('rangeChanged'));
        await el.recalculateColumnWidths();
      } finally {
        cellUpdate.restore();
        fontsReady.restore();
      }
    });

    it('should grow when a data source refreshes rows without changing its items array or range', async () => {
      const items = [{ firstName: 'Jane', lastName: 'Smith' }],
        dataSource = new ArrayListDataSource(items);
      el = await fixture(html`
        <sl-grid style="inline-size: 320px" .dataSource=${dataSource}>
          <sl-grid-column ellipsize-text path="firstName"></sl-grid-column>
          <sl-grid-column width="80" path="lastName"></sl-grid-column>
        </sl-grid>
      `);
      await waitForGridToRenderData(el);
      await el.recalculateColumnWidths();

      const column = el.querySelector<GridColumn>('sl-grid-column')!,
        initialWidth = column.width!,
        renderedItems = dataSource.items,
        itemsGetter = stub(dataSource, 'items').get(() => renderedItems),
        rangeChanges = spy();
      el.tbody.addEventListener('rangeChanged', rangeChanges);

      try {
        items[0].firstName = 'A much longer name updated in the same existing row';
        dataSource.update();

        await expect.poll(() => column.width).toBeGreaterThan(initialWidth);
        await expect
          .poll(() => {
            const text = el.renderRoot.querySelector('sl-ellipsize-text'),
              slot = text?.shadowRoot?.querySelector('slot');
            return (
              text?.textContent === items[0].firstName &&
              !!slot &&
              slot.clientWidth >= slot.scrollWidth
            );
          })
          .toBe(true);

        expect(rangeChanges).not.to.have.been.called;
      } finally {
        el.tbody.removeEventListener('rangeChanged', rangeChanges);
        itemsGetter.restore();
      }
    });

    it('should grow when scrolling reveals longer content and retain the width on return', async () => {
      const items = Array.from({ length: 200 }, (_, index) => ({
          firstName: index === 199 ? 'A much longer name at the end of the list' : 'Jane',
          lastName: 'Smith'
        })),
        scroller = await fixture<HTMLDivElement>(html`
          <div style="block-size: 256px; inline-size: 320px; overflow: auto">
            <sl-grid .items=${items}>
              <sl-grid-column ellipsize-text path="firstName"></sl-grid-column>
              <sl-grid-column path="lastName" width="80"></sl-grid-column>
            </sl-grid>
          </div>
        `);
      el = scroller.querySelector<Grid<Person>>('sl-grid')!;
      await waitForGridToRenderData(el);
      const column = el.querySelector<GridColumn>('sl-grid-column')!;

      await expect.poll(() => column.width).toBeGreaterThan(0);

      const initialWidth = column.width!;

      expect(el.renderRoot.textContent).not.to.contain(items[199].firstName);

      scroller.scrollTop = scroller.scrollHeight;

      await expect.poll(() => el.renderRoot.textContent).toContain(items[199].firstName);

      await expect.poll(() => column.width).toBeGreaterThan(initialWidth);

      const grownWidth = column.width;

      await expect
        .poll(() => {
          const text = Array.from(el.renderRoot.querySelectorAll('sl-ellipsize-text')).find(
              element => element.textContent === items[199].firstName
            ),
            slot = text?.shadowRoot?.querySelector('slot');
          return !!slot && slot.clientWidth >= slot.scrollWidth;
        })
        .toBe(true);

      scroller.scrollTop = 0;

      await expect.poll(() => el.renderRoot.textContent).not.toContain(items[199].firstName);

      expect(column.width).to.equal(grownWidth);
    });

    it('should grow for newly rendered rows without shrinking or changing fixed columns', async () => {
      el = await fixture(html`
        <sl-grid style="inline-size: 320px" .items=${[{ firstName: 'Jane', lastName: 'Smith' }]}>
          <sl-grid-column ellipsize-text path="firstName"></sl-grid-column>
          <sl-grid-column path="lastName" width="80"></sl-grid-column>
        </sl-grid>
      `);
      await waitForGridToRenderData(el);
      const [auto, fixed] = el.querySelectorAll<GridColumn>('sl-grid-column');

      await expect.poll(() => auto.width).toBeGreaterThan(0);

      const initialWidth = auto.width!;

      el.items = [
        { firstName: 'A much longer name rendered later in the grid', lastName: 'Smith' }
      ];

      await expect.poll(() => auto.width).toBeGreaterThan(initialWidth);

      const grownWidth = auto.width;

      await expect
        .poll(() => {
          const slot = el.renderRoot
            .querySelector('sl-ellipsize-text')
            ?.shadowRoot?.querySelector('slot');
          return !!slot && slot.clientWidth >= slot.scrollWidth;
        })
        .toBe(true);

      el.items = [{ firstName: 'Jane', lastName: 'Smith' }];
      await el.updateComplete;
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

      expect(auto.width).to.equal(grownWidth);

      expect(fixed.width).to.equal(80);
    });
  });

  describe('column groups', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid
          .items=${[
            {
              firstName: 'John',
              lastName: 'Doe',
              school: { name: 'Example School', city: 'Example City', country: 'Example Country' }
            }
          ]}>
          <sl-grid-column-group header="Name">
            <sl-grid-column path="firstName"></sl-grid-column>
            <sl-grid-column path="lastName"></sl-grid-column>
          </sl-grid-column-group>
          <sl-grid-column-group header="School">
            <sl-grid-column path="school.name"></sl-grid-column>
            <sl-grid-column path="school.city"></sl-grid-column>
            <sl-grid-column path="school.country"></sl-grid-column>
          </sl-grid-column-group>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);
    });

    it('should scope group headers and leaf headers correctly', () => {
      const headers = Array.from(el.renderRoot.querySelectorAll('th'));

      expect(headers[0]).to.have.attribute('role', 'cell');

      expect(headers[0]).not.to.have.attribute('aria-hidden');

      expect(headers[1]).to.have.attribute('role', 'cell');

      expect(headers[1]).not.to.have.attribute('aria-hidden');

      headers.slice(2).forEach(header => {
        expect(header).to.have.attribute('role', 'cell');
      });

      const firstNameHeaderId = headers[2].id,
        lastNameHeaderId = headers[3].id,
        schoolNameHeaderId = headers[4].id,
        cityHeaderId = headers[5].id,
        countryHeaderId = headers[6].id,
        cells = Array.from(el.renderRoot.querySelectorAll('tbody td'));

      expect(headers[0]).not.to.have.attribute('aria-hidden');

      expect(headers[1]).not.to.have.attribute('aria-hidden');

      expect(headers[2]).to.have.attribute('aria-colindex', '1');

      expect(headers[2]).not.to.have.attribute('headers');

      expect(headers[2]).not.to.have.attribute('abbr');

      expect(headers[2]).not.to.have.attribute('aria-label');

      expect(headers[3]).to.have.attribute('aria-colindex', '2');

      expect(headers[3]).not.to.have.attribute('headers');

      expect(headers[3]).not.to.have.attribute('abbr');

      expect(headers[3]).not.to.have.attribute('aria-label');

      expect(headers[4]).to.have.attribute('aria-colindex', '3');

      expect(headers[4]).not.to.have.attribute('headers');

      expect(headers[4]).not.to.have.attribute('abbr');

      expect(headers[4]).not.to.have.attribute('aria-label');

      expect(headers[5]).to.have.attribute('aria-colindex', '4');

      expect(headers[5]).not.to.have.attribute('headers');

      expect(headers[5]).not.to.have.attribute('abbr');

      expect(headers[5]).not.to.have.attribute('aria-label');

      expect(headers[6]).to.have.attribute('aria-colindex', '5');

      expect(headers[6]).not.to.have.attribute('headers');

      expect(headers[6]).not.to.have.attribute('abbr');

      expect(headers[6]).not.to.have.attribute('aria-label');

      expect(cells[0]).to.have.attribute('headers', `${firstNameHeaderId}`);

      expect(cells[1]).to.have.attribute('headers', `${lastNameHeaderId}`);

      expect(cells[2]).to.have.attribute('headers', `${schoolNameHeaderId}`);

      expect(cells[3]).to.have.attribute('headers', `${cityHeaderId}`);

      expect(cells[4]).to.have.attribute('headers', `${countryHeaderId}`);

      const nameGroupHeaderId = headers[0].id,
        schoolGroupHeaderId = headers[1].id;

      expect(cells[0]).to.have.attribute(
        'aria-labelledby',
        `${nameGroupHeaderId} ${firstNameHeaderId}`
      );

      expect(cells[1]).to.have.attribute(
        'aria-labelledby',
        `${nameGroupHeaderId} ${lastNameHeaderId}`
      );

      expect(cells[2]).to.have.attribute(
        'aria-labelledby',
        `${schoolGroupHeaderId} ${schoolNameHeaderId}`
      );

      expect(cells[3]).to.have.attribute(
        'aria-labelledby',
        `${schoolGroupHeaderId} ${cityHeaderId}`
      );

      expect(cells[4]).to.have.attribute(
        'aria-labelledby',
        `${schoolGroupHeaderId} ${countryHeaderId}`
      );
    });
  });

  describe('column group header changes', () => {
    it('should update the group label of nested columns when the group header changes', async () => {
      const grid: Grid<Person> = await fixture(html`
        <sl-grid .items=${[{ firstName: 'John', lastName: 'Doe' }]}>
          <sl-grid-column-group header="Name">
            <sl-grid-column path="firstName"></sl-grid-column>
          </sl-grid-column-group>
        </sl-grid>
      `);

      await waitForGridToRenderData(grid);

      const column = grid.querySelector('sl-grid-column')!,
        group = grid.querySelector('sl-grid-column-group')!;

      expect(column.getFormControlLabel({ firstName: 'John', lastName: 'Doe' })).to.equal(
        'Name First name'
      );

      group.header = 'Person';

      // No manual update of the grid: the group has to notify it
      await group.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(column.getFormControlLabel({ firstName: 'John', lastName: 'Doe' })).to.equal(
        'Person First name'
      );
    });
  });

  describe('column group with filter columns', () => {
    it('should keep the surviving filter registered after removing the first column', async () => {
      const grid: Grid<Person> = await fixture(html`
        <sl-grid
          .items=${[
            { firstName: 'John', lastName: 'Doe' },
            { firstName: 'Jane', lastName: 'Smith' }
          ]}>
          <sl-grid-column-group header="Name">
            <sl-grid-filter-column path="firstName"></sl-grid-filter-column>
            <sl-grid-filter-column path="lastName"></sl-grid-filter-column>
          </sl-grid-column-group>
        </sl-grid>
      `);

      await waitForGridToRenderData(grid);

      grid.querySelector('sl-grid-filter-column')!.remove();

      await new Promise(resolve => setTimeout(resolve, 50));
      await grid.updateComplete;

      const column = grid.querySelector('sl-grid-filter-column')!,
        filterElement = column.filterElement!;

      expect(filterElement.isConnected).to.be.true;

      filterElement.value = 'Doe';
      filterElement.filterChangeEvent.emit({ column, value: 'Doe' });

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(grid.dataSource?.items).to.have.length(1);
    });
  });

  describe('multiple select', () => {
    beforeEach(async () => {
      await mountMultipleSelectGrid();
    });

    it('should show the keyboard focus indicator on selection checkboxes', async () => {
      await expect.poll(() => el.renderRoot.querySelectorAll('sl-checkbox').length).toBe(3);
      await expect
        .poll(() => getComputedStyle(el.renderRoot.querySelector('table')!).visibility)
        .toBe('visible');

      el.style.setProperty('--sl-color-border-focused', 'rgb(1, 2, 3)');
      await userEvent.keyboard('{Tab}');

      for (const selector of [
        'thead sl-checkbox',
        'tbody tr:first-child sl-checkbox',
        'tbody tr:last-child sl-checkbox'
      ]) {
        const checkbox = el.renderRoot.querySelector<Checkbox>(selector)!;
        checkbox.focus();

        expect(checkbox.input.matches(':focus-visible')).to.be.true;

        const inner = checkbox.renderRoot.querySelector<HTMLElement>('[part="inner"]')!;

        await expect.poll(() => getComputedStyle(inner).outlineColor).toBe('rgb(1, 2, 3)');

        checkbox.blur();

        await expect.poll(() => getComputedStyle(inner).outlineColor).toBe('rgba(0, 0, 0, 0)');
      }
    });

    it('should not show the keyboard focus indicator when clicking a selection checkbox', async () => {
      await expect
        .poll(() => getComputedStyle(el.renderRoot.querySelector('table')!).visibility)
        .toBe('visible');

      const checkbox = el.renderRoot.querySelector<Checkbox>('thead sl-checkbox')!;

      await userEvent.click(checkbox);

      await expect
        .poll(() => {
          const current = el.renderRoot.querySelector<Checkbox>('thead sl-checkbox')!;
          return getComputedStyle(current.renderRoot.querySelector<HTMLElement>('[part="inner"]')!)
            .outlineColor;
        })
        .toBe('rgba(0, 0, 0, 0)');
    });

    it('should toggle the "selected" part of the row when clicking in the selection column', async () => {
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td[part~="selection"]')
        ?.click();
      await new Promise(resolve => setTimeout(resolve));

      const row = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:first-of-type');

      expect(row?.part.contains('selected')).to.be.true;
    });

    it('should not toggle the "selected" part of the row when clicking anywhere in the row', async () => {
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td:last-of-type')
        ?.click();
      await new Promise(resolve => setTimeout(resolve));

      const selectedRow = el.renderRoot.querySelector<HTMLTableRowElement>(
        'tbody tr[part~="selected"]'
      );

      expect(selectedRow).to.be.null;
    });

    it('should support multiple selection by clicking different rows', async () => {
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td[part~="selection"]')
        ?.click();
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:last-of-type td[part~="selection"]')
        ?.click();
      await new Promise(resolve => setTimeout(resolve));

      const rows = el.renderRoot.querySelectorAll<HTMLTableRowElement>(
        'tbody tr[part~="selected"]'
      );

      expect(rows).to.have.lengthOf(2);
    });

    it('should emit an sl-grid-selection-change event when the selection changes', () => {
      const onSelectionChange = spy();

      el.addEventListener('sl-grid-selection-change', onSelectionChange);

      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td[part~="selection"]')
        ?.click();
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:last-of-type td[part~="selection"]')
        ?.click();

      expect(onSelectionChange).to.have.been.calledTwice;
    });

    it('should call toggle() on the data source when a row is selected', () => {
      const toggleSpy = spy(el.dataSource!, 'toggle');

      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td[part~="selection"]')
        ?.click();

      expect(toggleSpy).to.have.been.calledOnce;

      expect(toggleSpy.firstCall.args[0]).to.have.property('data', el.items?.at(0));
    });

    it('should select 2 of 48 rows after typing sop in the student filter', async () => {
      const students = Array.from({ length: 48 }, (_, index) => ({
        firstName: index === 0 ? 'Sophie' : index === 1 ? 'Sophia' : `Student ${index}`,
        lastName: `Last name ${index}`
      }));

      el = await fixture(html`
        <sl-grid .items=${students}>
          <sl-grid-selection-column></sl-grid-selection-column>
          <sl-grid-filter-column header="Student" path="firstName"></sl-grid-filter-column>
          <sl-grid-column path="lastName"></sl-grid-column>
        </sl-grid>
      `);
      await waitForGridToRenderData(el);

      const searchField = el.renderRoot
        .querySelector('sl-grid-filter')!
        .renderRoot.querySelector('sl-search-field')!;

      // The grid hides the table until it has measured the auto-width columns. Typing into the
      // hidden input cannot focus it, so the keystrokes would be lost.
      await expect.element(searchField.input).toBeVisible();

      await userEvent.type(searchField.input, 'sop');

      await expect.poll(() => el.dataSource?.size).to.equal(2);

      await userEvent.click(el.renderRoot.querySelector<HTMLElement>('thead sl-checkbox')!);

      await expect.poll(() => el.dataSource?.selected).to.equal(2);

      expect(el.renderRoot.textContent).to.contain('2 of 48 selected');

      searchField.clear();

      await expect.poll(() => el.dataSource?.size).to.equal(48);

      expect(el.dataSource?.selected).to.equal(2);
    });

    it('should toggle a row on the first mouse click after filtering', async () => {
      el = await fixture(html`
        <sl-grid .items=${multipleSelectItems}>
          <sl-grid-selection-column></sl-grid-selection-column>
          <sl-grid-filter-column path="firstName"></sl-grid-filter-column>
        </sl-grid>
      `);
      await waitForGridToRenderData(el);
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

      const searchField = el.renderRoot
        .querySelector('sl-grid-filter')!
        .renderRoot.querySelector('sl-search-field')!;

      await userEvent.click(searchField.input);
      await userEvent.type(searchField.input, 'Jane');

      await expect.poll(() => el.dataSource?.size).to.equal(1);

      const getCheckbox = (): Checkbox =>
        el.renderRoot.querySelector<Checkbox>('tbody sl-checkbox')!;

      // Keep the mouse pressed while the input's native change event refreshes the data source.
      // Replacing the row between mousedown and mouseup would swallow the checkbox click.
      await userEvent.click(getCheckbox(), { delay: 100 });

      await expect.poll(() => el.dataSource?.selected).to.equal(1);

      expect(getCheckbox().checked).to.be.true;

      await userEvent.click(getCheckbox(), { delay: 100 });

      await expect.poll(() => el.dataSource?.selected).to.equal(0);

      expect(getCheckbox().checked).to.be.false;
    });

    it('should toggle a row on the first mouse click after clearing a filter', async () => {
      el = await fixture(html`
        <sl-grid .items=${multipleSelectItems}>
          <sl-grid-selection-column></sl-grid-selection-column>
          <sl-grid-filter-column path="firstName"></sl-grid-filter-column>
        </sl-grid>
      `);
      await waitForGridToRenderData(el);
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

      const searchField = el.renderRoot
        .querySelector('sl-grid-filter')!
        .renderRoot.querySelector('sl-search-field')!;

      await userEvent.click(searchField.input);
      await userEvent.type(searchField.input, 'Jane');

      await expect.poll(() => el.dataSource?.size).to.equal(1);

      await userEvent.clear(searchField.input);

      await expect.poll(() => el.dataSource?.size).to.equal(2);

      const getCheckbox = (): Checkbox =>
        el.renderRoot.querySelector<Checkbox>('tbody sl-checkbox')!;

      // Keep the mouse pressed while the input's native change event refreshes the data source.
      // Replacing the row between mousedown and mouseup would swallow the checkbox click.
      await userEvent.click(getCheckbox(), { delay: 100 });

      await expect.poll(() => el.dataSource?.selected).to.equal(1);

      expect(getCheckbox().checked).to.be.true;

      await userEvent.click(getCheckbox(), { delay: 100 });

      await expect.poll(() => el.dataSource?.selected).to.equal(0);

      expect(getCheckbox().checked).to.be.false;
    });

    it('should disable select-all for empty filter results without retaining a checked state', async () => {
      const dataSource = el.dataSource as ArrayListDataSource<Person>;

      dataSource.addFilter('name', 'firstName', 'Nobody');
      dataSource.update();
      await el.updateComplete;
      const checkbox = el.renderRoot.querySelector<Checkbox>('thead sl-checkbox')!;

      expect(checkbox).to.have.attribute('disabled');

      checkbox.click();
      await el.updateComplete;

      expect(checkbox.checked).not.to.be.true;

      expect(dataSource.selected).to.equal(0);

      dataSource.removeFilter('name');
      dataSource.update();
      await el.updateComplete;

      expect(checkbox).not.to.have.attribute('disabled');

      expect(checkbox.checked).not.to.be.true;
    });

    it('should select only filtered rows with the header checkbox', async () => {
      const dataSource = el.dataSource as ArrayListDataSource<Person>;

      dataSource.addFilter('name', 'firstName', 'John');
      dataSource.update();
      await el.updateComplete;

      el.renderRoot.querySelector<HTMLElement>('thead sl-checkbox')!.click();
      await el.updateComplete;

      expect(dataSource.getSelectedItems()).to.deep.equal([multipleSelectItems[0]]);

      expect(dataSource.selected).to.equal(1);

      expect(el.renderRoot.querySelector('thead sl-checkbox')).to.have.property('checked', true);

      expect(el.renderRoot.querySelector('thead sl-checkbox')).not.to.have.attribute(
        'indeterminate'
      );

      dataSource.removeFilter('name');
      dataSource.update();
      await el.updateComplete;

      expect(dataSource.getSelectedItems()).to.deep.equal([multipleSelectItems[0]]);

      expect(el.renderRoot.querySelector('thead sl-checkbox')).not.to.have.attribute('checked');

      expect(el.renderRoot.querySelector('thead sl-checkbox')).to.have.property(
        'indeterminate',
        true
      );
    });

    it('should preserve hidden selections when deselecting filtered rows', async () => {
      const dataSource = el.dataSource as ArrayListDataSource<Person>,
        onSelectionChange = spy();

      dataSource.selectAll();
      dataSource.addFilter('name', 'firstName', 'John');
      dataSource.update();
      await el.updateComplete;
      el.addEventListener('sl-grid-selection-change', onSelectionChange);

      el.renderRoot.querySelector<HTMLElement>('thead sl-checkbox')!.click();
      await el.updateComplete;

      expect(dataSource.getSelectedItems()).to.deep.equal([multipleSelectItems[1]]);

      expect(dataSource.selected).to.equal(1);

      expect(onSelectionChange).to.have.been.calledOnce;

      expect(el.renderRoot.querySelector('thead sl-checkbox')).not.to.have.attribute('checked');

      expect(el.renderRoot.querySelector('thead sl-checkbox')).not.to.have.attribute(
        'indeterminate'
      );
    });

    it('should reflect selection in the current filter rather than hidden rows', async () => {
      const dataSource = el.dataSource as ArrayListDataSource<Person>;

      dataSource.select(dataSource.items[1]);
      dataSource.addFilter('name', 'firstName', 'John');
      dataSource.update();
      await el.updateComplete;

      expect(el.renderRoot.querySelector('thead sl-checkbox')).not.to.have.attribute('checked');

      expect(el.renderRoot.querySelector('thead sl-checkbox')).not.to.have.attribute(
        'indeterminate'
      );

      el.renderRoot.querySelector<HTMLElement>('thead sl-checkbox')!.click();
      await el.updateComplete;

      expect(dataSource.getSelectedItems()).to.deep.equal(multipleSelectItems);

      expect(el.renderRoot.querySelector('thead sl-checkbox')).to.have.attribute('checked');
    });

    it('should select filtered rows across pages', async () => {
      const people: Person[] = [
          { firstName: 'John', lastName: 'Doe', group: 'A' },
          { firstName: 'Jane', lastName: 'Smith', group: 'A' },
          { firstName: 'John', lastName: 'Brown', group: 'B' }
        ],
        dataSource = new ArrayListDataSource(people, {
          selects: 'multiple',
          pagination: true,
          pageSize: 1
        });

      dataSource.addFilter('name', 'firstName', 'John');
      dataSource.update();
      el.dataSource = dataSource;
      await el.updateComplete;

      el.renderRoot.querySelector<HTMLElement>('thead sl-checkbox')!.click();
      await el.updateComplete;

      expect(dataSource.getSelectedItems()).to.deep.equal([people[0], people[2]]);

      expect(dataSource.selected).to.equal(2);

      expect(el.renderRoot.querySelector('thead sl-checkbox')).to.have.attribute('checked');

      dataSource.removeFilter('name');
      dataSource.update();
      await el.updateComplete;

      expect(dataSource.getSelectedItems()).to.deep.equal([people[0], people[2]]);

      expect(el.renderRoot.querySelector('thead sl-checkbox')).to.have.attribute('indeterminate');
    });

    it('should select filtered rows in collapsed groups', async () => {
      const people: Person[] = [
          { firstName: 'John', lastName: 'Doe', group: 'A' },
          { firstName: 'Jane', lastName: 'Smith', group: 'A' },
          { firstName: 'John', lastName: 'Brown', group: 'B' }
        ],
        dataSource = new ArrayListDataSource(people, {
          selects: 'multiple',
          groupBy: 'group',
          pagination: false,
          pageSize: 1
        });

      dataSource.collapseGroup('B');
      dataSource.addFilter('name', 'firstName', 'John');
      dataSource.update();
      el.dataSource = dataSource;
      await el.updateComplete;

      el.renderRoot.querySelector<HTMLElement>('thead sl-checkbox')!.click();
      await el.updateComplete;

      expect(dataSource.getSelectedItems()).to.deep.equal([people[0], people[2]]);

      expect(dataSource.selected).to.equal(2);

      expect(el.renderRoot.querySelector('thead sl-checkbox')).to.have.attribute('checked');

      dataSource.removeFilter('name');
      dataSource.update();
      await el.updateComplete;

      expect(dataSource.getSelectedItems()).to.deep.equal([people[0], people[2]]);

      expect(el.renderRoot.querySelector('thead sl-checkbox')).to.have.attribute('indeterminate');
    });

    it('should synchronize group selection after selecting filtered rows', async () => {
      const people: Person[] = [
          { firstName: 'John', lastName: 'Doe', group: 'A' },
          { firstName: 'Jane', lastName: 'Smith', group: 'A' },
          { firstName: 'Alice', lastName: 'Brown', group: 'B' }
        ],
        dataSource = new ArrayListDataSource(people, { selects: 'multiple', groupBy: 'group' }),
        onSelectionChange = spy();

      dataSource.addFilter('group', 'group', 'A');
      dataSource.update();
      el.dataSource = dataSource;
      await el.updateComplete;
      el.addEventListener('sl-grid-selection-change', onSelectionChange);

      el.renderRoot.querySelector<HTMLElement>('thead sl-checkbox')!.click();
      await el.updateComplete;

      const group = dataSource.items.find(item => item.type === 'group')!;

      expect(dataSource.isSelected(group)).to.be.true;

      expect(onSelectionChange).to.have.been.calledOnce;

      dataSource.toggle(group);

      expect(dataSource.getSelectedItems()).to.deep.equal([]);
    });

    it('should restore group selection after deselecting and reselecting filtered rows in select-all mode', async () => {
      const people: Person[] = [
          { firstName: 'John', lastName: 'Doe', group: 'A' },
          { firstName: 'Jane', lastName: 'Smith', group: 'A' },
          { firstName: 'Alice', lastName: 'Brown', group: 'B' }
        ],
        dataSource = new ArrayListDataSource(people, { selects: 'multiple', groupBy: 'group' }),
        onSelectionChange = spy();

      dataSource.selectAll();
      dataSource.addFilter('group', 'group', 'A');
      dataSource.update();
      el.dataSource = dataSource;
      await el.updateComplete;
      el.addEventListener('sl-grid-selection-change', onSelectionChange);

      el.renderRoot.querySelector<HTMLElement>('thead sl-checkbox')!.click();
      await el.updateComplete;
      onSelectionChange.resetHistory();
      el.renderRoot.querySelector<HTMLElement>('thead sl-checkbox')!.click();
      await el.updateComplete;

      const group = dataSource.items.find(item => item.type === 'group')!;

      expect(dataSource.isSelected(group)).to.be.true;

      expect(onSelectionChange).to.have.been.calledOnce;

      dataSource.toggle(group);

      expect(dataSource.getSelectedItems()).to.deep.equal([people[2]]);
    });

    it('should set the selects property on the new data source when items are updated', async () => {
      const newItems = [
        { firstName: 'Alice', lastName: 'Johnson' },
        { firstName: 'Bob', lastName: 'Wilson' }
      ];

      el.items = newItems;
      await el.updateComplete;

      expect(el.dataSource?.selects).to.equal('multiple');
    });
  });

  describe('drag and drop', () => {
    /** Start dragging the first row by its handle, and return the clone used as the drag image. */
    const startRowDrag = () => {
      const row = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr')!,
        dataTransfer = new DataTransfer(),
        setDragImage = spy(dataTransfer, 'setDragImage');

      const dispatch = (type: string) =>
        row.dispatchEvent(
          new DragEvent(type, { bubbles: true, composed: true, cancelable: true, dataTransfer })
        );

      row
        .querySelector('[part~="drag-handle"]')!
        .dispatchEvent(new MouseEvent('mousedown', { bubbles: true, composed: true }));
      dispatch('dragstart');

      expect(setDragImage).to.have.been.calledOnce;

      return {
        row,
        dragClone: setDragImage.firstCall.args[0],
        endDrag: () => dispatch('dragend')
      };
    };

    it('should remove the drag image clone before the next paint', async () => {
      el = await fixture(html`
        <sl-grid
          .items=${[
            { firstName: 'John', lastName: 'Doe' },
            { firstName: 'Jane', lastName: 'Smith' }
          ]}>
          <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
          <sl-grid-column path="firstName"></sl-grid-column>
        </sl-grid>
      `);
      await waitForGridToRenderData(el);

      const { row, dragClone, endDrag } = startRowDrag();

      expect(dragClone.isConnected).to.be.true;

      // Safari needs the clone in its own layer, on screen, to draw all of it
      expect(getComputedStyle(dragClone).position).to.equal('fixed');
      expect(dragClone.getBoundingClientRect().top).to.equal(row.getBoundingClientRect().top);
      expect(dragClone.getBoundingClientRect().left).to.equal(row.getBoundingClientRect().left);

      // The clone draws its own border, so the cells shouldn't add a second bottom border
      expect(dragClone.querySelectorAll('td')).to.have.length.greaterThan(0);
      dragClone.querySelectorAll('td').forEach(cell => {
        expect(getComputedStyle(cell).borderBlockEndStyle).to.equal('none');
      });

      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

      expect(dragClone.isConnected).to.be.false;
      expect(el.renderRoot.querySelectorAll('tr[aria-hidden="true"]')).to.have.lengthOf(0);

      endDrag();
    });

    it('should put the drag image clone on top of the row inside a transformed container', async () => {
      const container = await fixture(html`
        <div style="margin: 40px 0 0 60px; transform: translate(30px, 20px)">
          <sl-grid .items=${[{ firstName: 'John' }, { firstName: 'Jane' }]}>
            <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
            <sl-grid-column path="firstName"></sl-grid-column>
          </sl-grid>
        </div>
      `);
      el = container.querySelector<Grid<Person>>('sl-grid')!;
      await waitForGridToRenderData(el);

      const { row, dragClone, endDrag } = startRowDrag(),
        rowRect = row.getBoundingClientRect(),
        cloneRect = dragClone.getBoundingClientRect();

      expect(cloneRect.top).to.be.closeTo(rowRect.top, 0.5);
      expect(cloneRect.left).to.be.closeTo(rowRect.left, 0.5);

      endDrag();
    });

    it('should decode images in the drag image synchronously', async () => {
      const src = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';

      const avatarRenderer: GridColumnDataRenderer<{ name: string }> = ({ name }) => html`
        <img alt="" src=${src} />
        <sl-avatar .displayName=${name} .pictureUrl=${src}></sl-avatar>
      `;

      el = await fixture(html`
        <sl-grid .items=${[{ name: 'John Doe' }, { name: 'Jane Smith' }]}>
          <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
          <sl-grid-column
            path="name"
            .renderer=${avatarRenderer}
            .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-column>
        </sl-grid>
      `);
      await waitForGridToRenderData(el);

      const { row, dragClone, endDrag } = startRowDrag(),
        avatar = dragClone.querySelector<Avatar>('sl-avatar')!;

      // The browser takes the snapshot after all microtasks have run, but before the next task
      await new Promise<void>(resolve => {
        const { port1, port2 } = new MessageChannel();
        port1.onmessage = () => resolve();
        port2.postMessage(undefined);
      });

      expect(dragClone.querySelector('img')).to.have.property('decoding', 'sync');
      expect(avatar.renderRoot.querySelector('img')).to.have.property('decoding', 'sync');

      // The images in the grid itself are left alone
      expect(row.querySelector('img')).to.have.property('decoding', 'auto');

      endDrag();
    });

    it('should preserve the dragged row through successive reorder gestures', async () => {
      el = await fixture(html`
        <sl-grid
          .items=${[
            { firstName: 'John', lastName: 'Doe' },
            { firstName: 'Jane', lastName: 'Smith' },
            { firstName: 'Alice', lastName: 'Brown' }
          ]}>
          <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
          <sl-grid-column path="firstName"></sl-grid-column>
        </sl-grid>
      `);
      await waitForGridToRenderData(el);

      const onDrop = spy();
      el.addEventListener('sl-grid-drop', onDrop);
      const readOrder = () =>
        Array.from(el.renderRoot.querySelectorAll('tbody tr'), row =>
          row.querySelector('td:nth-child(2)')?.textContent?.trim()
        );

      for (const [sourceIndex, targetIndex, position, expectedOrder] of [
        [0, 2, 'after', ['Jane', 'Alice', 'John']],
        [2, 0, 'before', ['John', 'Jane', 'Alice']],
        [1, 2, 'after', ['John', 'Alice', 'Jane']]
      ] as const) {
        const rows = el.renderRoot.querySelectorAll<HTMLTableRowElement>('tbody tr'),
          sourceRow = rows[sourceIndex],
          targetRow = rows[targetIndex],
          transfer = new DataTransfer(),
          rect = targetRow.getBoundingClientRect(),
          clientY = position === 'before' ? rect.top + 1 : rect.bottom - 1;
        const dispatch = (row: HTMLTableRowElement, type: string) =>
          row.dispatchEvent(
            new DragEvent(type, {
              bubbles: true,
              composed: true,
              cancelable: true,
              dataTransfer: transfer,
              clientY
            })
          );

        sourceRow
          .querySelector('[part~="drag-handle"]')!
          .dispatchEvent(
            new MouseEvent('mousedown', { bubbles: true, composed: true, cancelable: true })
          );
        dispatch(sourceRow, 'dragstart');
        await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
        dispatch(targetRow, 'dragover');

        await expect.poll(readOrder).to.deep.equal(expectedOrder);

        // Replacing this element interrupts the browser's native drag-and-drop gesture.

        expect(sourceRow.isConnected).to.be.true;

        expect(sourceRow.part.contains('dragging')).to.be.true;

        expect(onDrop).not.to.have.been.called;

        dispatch(targetRow, 'drop');
        dispatch(sourceRow, 'dragend');
        await el.updateComplete;

        expect(onDrop).to.have.been.calledOnce;

        expect(sourceRow.part.contains('dragging')).to.be.false;

        onDrop.resetHistory();
      }
    });

    it('should use the default cursor for a non-draggable group row', async () => {
      const dataSource = new ArrayListDataSource<Person>(
        [
          { firstName: 'John', lastName: 'Doe', group: 'A' },
          { firstName: 'Jane', lastName: 'Smith', group: 'B' }
        ],
        { groupBy: 'group' }
      );

      el = await fixture(html`
        <sl-grid .dataSource=${dataSource}>
          <sl-grid-column path="firstName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const groupRow = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr[part~="group"]')!;

      expect(groupRow).to.have.attribute('draggable', 'false');

      expect(getComputedStyle(groupRow).cursor).to.equal('auto');
    });

    it('should ignore drag events from native draggable content when row dragging is disabled', async () => {
      el = await fixture(html`
        <sl-grid
          .items=${[
            { firstName: 'John', lastName: 'Doe' },
            { firstName: 'Jane', lastName: 'Smith' }
          ]}>
          <sl-grid-column
            header="Avatar"
            .renderer=${({ firstName }: Person) =>
              html`<img alt="" src="data:,${firstName}" />`}></sl-grid-column>
          <sl-grid-column path="firstName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const dataSource = el.dataSource!,
        reorderSpy = spy(dataSource, 'reorder'),
        dragStartSpy = spy(),
        firstRow = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr')!,
        image = firstRow.querySelector<HTMLImageElement>('img')!;

      el.addEventListener('sl-grid-dragstart', dragStartSpy);

      image.dispatchEvent(
        new DragEvent('dragstart', {
          bubbles: true,
          cancelable: true,
          composed: true,
          dataTransfer: new DataTransfer()
        })
      );
      document.body.dispatchEvent(
        new DragEvent('dragover', {
          bubbles: true,
          cancelable: true,
          composed: true,
          dataTransfer: new DataTransfer()
        })
      );
      image.dispatchEvent(
        new DragEvent('dragend', {
          bubbles: true,
          cancelable: true,
          composed: true,
          dataTransfer: new DataTransfer()
        })
      );

      expect(el.draggableRows).to.be.undefined;

      expect(firstRow).not.to.have.attribute('draggable');

      expect(dragStartSpy).not.to.have.been.called;

      expect(reorderSpy).not.to.have.been.called;

      expect(
        dataSource.items.filter(isListDataSourceDataItem<Person>).map(item => item.data.firstName)
      ).to.deep.equal(['John', 'Jane']);
    });

    it('should disarm a data row when a drag handle press does not start a drag', async () => {
      el = await fixture(html`
        <sl-grid
          .items=${[
            { firstName: 'John', lastName: 'Doe' },
            { firstName: 'Jane', lastName: 'Smith' }
          ]}>
          <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
          <sl-grid-column
            header="Avatar"
            .renderer=${({ firstName }: Person) =>
              html`<img alt="" src="data:,${firstName}" />`}></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const dragStartSpy = spy(),
        firstRow = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr')!,
        dragHandleCell = firstRow.querySelector<HTMLTableCellElement>('td[part*="drag-handle"]')!,
        image = firstRow.querySelector<HTMLImageElement>('img')!;

      el.addEventListener('sl-grid-dragstart', dragStartSpy);

      dragHandleCell.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      window.dispatchEvent(new MouseEvent('mouseup'));
      image.dispatchEvent(
        new DragEvent('dragstart', {
          bubbles: true,
          cancelable: true,
          composed: true,
          dataTransfer: new DataTransfer()
        })
      );

      expect(firstRow).not.to.have.attribute('draggable');

      expect(dragStartSpy).not.to.have.been.called;
    });

    it('should only start dragging a group row from its drag handle', async () => {
      const dataSource = new ArrayListDataSource<Person>(
        [
          { firstName: 'John', lastName: 'Doe', group: 'A' },
          { firstName: 'Jane', lastName: 'Smith', group: 'B' }
        ],
        { groupBy: 'group' }
      );

      el = await fixture(html`
        <sl-grid
          .dataSource=${dataSource}
          .groupHeaderRenderer=${() => html`<img alt="" src="data:,group" />`}>
          <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
          <sl-grid-column path="firstName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const dragStartSpy = spy(),
        groupRow = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr[part~="group"]')!,
        groupHeader = groupRow.querySelector<GridGroupHeader>('sl-grid-group-header')!,
        dragHandle = groupHeader.renderRoot.querySelector<HTMLElement>('[part="drag-handle"]')!,
        image = groupRow.querySelector<HTMLImageElement>('img')!;

      el.addEventListener('sl-grid-dragstart', dragStartSpy);

      dragHandle.dispatchEvent(
        new MouseEvent('mousedown', { bubbles: true, cancelable: true, composed: true })
      );
      window.dispatchEvent(new MouseEvent('mouseup'));
      image.dispatchEvent(
        new DragEvent('dragstart', {
          bubbles: true,
          cancelable: true,
          composed: true,
          dataTransfer: new DataTransfer()
        })
      );

      expect(groupRow).to.have.attribute('draggable', 'true');

      expect(dragStartSpy).not.to.have.been.called;
    });

    it('should restore the dragged row to its original position when it is dragged outside the grid', async () => {
      el = await fixture(html`
        <sl-grid
          .items=${[
            { firstName: 'John', lastName: 'Doe' },
            { firstName: 'Jane', lastName: 'Smith' },
            { firstName: 'Alice', lastName: 'Johnson' }
          ]}>
          <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
          <sl-grid-column path="firstName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const draggedRow = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr')!,
        dragHandleCell = draggedRow.querySelector<HTMLTableCellElement>('td[part*="drag-handle"]')!;

      dragHandleCell.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      draggedRow.dispatchEvent(
        new DragEvent('dragstart', {
          bubbles: true,
          cancelable: true,
          dataTransfer: new DataTransfer()
        })
      );
      document.body.dispatchEvent(
        new DragEvent('dragover', {
          bubbles: true,
          cancelable: true,
          composed: true,
          dataTransfer: new DataTransfer()
        })
      );
      draggedRow.dispatchEvent(
        new DragEvent('dragend', {
          bubbles: true,
          cancelable: true,
          dataTransfer: new DataTransfer()
        })
      );

      expect(
        el.dataSource?.items
          .filter(isListDataSourceDataItem<Person>)
          .map(item => item.data.firstName)
      ).to.deep.equal(['John', 'Jane', 'Alice']);
    });
  });

  describe('grouping', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid
          .dataSource=${new ArrayListDataSource<Student>(
            [
              {
                firstName: 'John',
                lastName: 'Doe',
                school: { id: 1, name: 'School A' }
              },
              {
                firstName: 'Jane',
                lastName: 'Smith',
                school: { id: 2, name: 'School B' }
              }
            ],
            {
              groupBy: 'school.id',
              groupLabelPath: 'school.name'
            }
          )}>
          <sl-grid-column path="firstName"></sl-grid-column>
          <sl-grid-column path="lastName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);
    });

    it('should render aria-rowindex values for group and data rows', () => {
      const rowIndices = Array.from(el.renderRoot.querySelectorAll('tbody tr')).map(row =>
        row.getAttribute('aria-rowindex')
      );

      expect(rowIndices).to.deep.equal(['1', '2', '3', '4']);
    });

    it('should name the grouped selection checkbox using aria-labelledby', async () => {
      el = await fixture(html`
        <sl-grid
          .dataSource=${new ArrayListDataSource<Student>(
            [
              {
                firstName: 'John',
                lastName: 'Doe',
                school: { id: 1, name: 'School A' }
              },
              {
                firstName: 'Jane',
                lastName: 'Smith',
                school: { id: 2, name: 'School B' }
              }
            ],
            {
              groupBy: 'school.id',
              groupLabelPath: 'school.name'
            }
          )}>
          <sl-grid-selection-column></sl-grid-selection-column>
          <sl-grid-column path="firstName"></sl-grid-column>
          <sl-grid-column path="lastName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const groupHeader = el.renderRoot.querySelector('sl-grid-group-header'),
        checkbox = groupHeader?.renderRoot.querySelector<Checkbox>('sl-checkbox'),
        [label, heading] = checkbox?.getProxyTarget()?.ariaLabelledByElements ?? [];

      expect(checkbox).to.exist;

      expect(label?.textContent?.trim()).to.equal('Select group');

      expect(heading).to.have.attribute('part', 'group-heading');
    });

    it('should name the row selection checkbox using the row label', async () => {
      el = await fixture(html`
        <sl-grid
          .dataSource=${new ArrayListDataSource<Person>([
            { firstName: 'John', lastName: 'Doe' },
            { firstName: 'Jane', lastName: 'Smith' }
          ])}>
          <sl-grid-selection-column
            .formControlLabel=${(s: Person) => `${s.firstName} ${s.lastName}`}></sl-grid-selection-column>
          <sl-grid-column path="firstName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const checkboxes = Array.from(el.renderRoot.querySelectorAll<Checkbox>('tbody sl-checkbox'));

      await Promise.all(checkboxes.map(checkbox => checkbox.updateComplete));

      const names = checkboxes.map(checkbox =>
        (checkbox.getProxyTarget()?.ariaLabelledByElements ?? [])
          .map(label => label.textContent?.replaceAll(/\s+/g, ' ').trim())
          .join(' ')
      );

      expect(names).to.deep.equal(['Select row John Doe', 'Select row Jane Smith']);
    });

    it('should not call the row label callback for placeholder rows', async () => {
      const label = spy((s: Person) => s.firstName);

      el = await fixture(html`
        <sl-grid
          .dataSource=${new ArrayListDataSource<Person>([{ firstName: 'John', lastName: 'Doe' }])}>
          <sl-grid-selection-column .formControlLabel=${label}></sl-grid-selection-column>
          <sl-grid-column path="firstName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const column = el.querySelector('sl-grid-selection-column')!;

      label.resetHistory();

      expect(() =>
        column.renderData({
          id: 0,
          data: ListDataSourcePlaceholder,
          selected: false,
          type: 'data'
        } as never)
      ).not.to.throw();

      expect(label).not.to.have.been.called;
    });

    it('should deselect the displayed rows when a partially selected group checkbox is unchecked', async () => {
      el = await fixture(html`
        <sl-grid
          .dataSource=${new ArrayListDataSource<Student>(
            [
              {
                firstName: 'John',
                lastName: 'Doe',
                school: { id: 1, name: 'School A' }
              },
              {
                firstName: 'Jane',
                lastName: 'Smith',
                school: { id: 1, name: 'School A' }
              },
              {
                firstName: 'Alex',
                lastName: 'Miller',
                school: { id: 2, name: 'School B' }
              }
            ],
            {
              groupBy: 'school.id',
              groupLabelPath: 'school.name'
            }
          )}>
          <sl-grid-selection-column></sl-grid-selection-column>
          <sl-grid-column path="firstName"></sl-grid-column>
          <sl-grid-column path="lastName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const groupHeader = el.renderRoot.querySelector('sl-grid-group-header');

      const selectedItem = el.dataSource?.items.find(
        item => item.type === 'data' && item.data.firstName === 'John'
      );

      expect(selectedItem).to.exist;

      el.dataSource?.select(selectedItem!);
      el.dataSource?.update();
      await waitForGridToRenderData(el);

      expect(el.dataSource?.isSelected(selectedItem)).to.be.true;

      groupHeader?.dispatchEvent(
        new CustomEvent('sl-select', { detail: false, bubbles: true, composed: true })
      );
      await waitForGridToRenderData(el);

      const selectedRows = Array.from(
        el.renderRoot.querySelectorAll<HTMLTableRowElement>("tbody tr:not([part~='group'])")
      ).filter(row => row.part.contains('selected'));

      expect(selectedRows).to.have.length(0);

      expect(el.dataSource?.selected).to.equal(0);

      expect(el.dataSource?.isSelected(selectedItem)).to.be.false;
    });

    it('should keep only the selected filtered row selected after clearing the filter', async () => {
      const students = [
        { firstName: 'Taylor', lastName: 'Brown', school: { id: 1, name: 'School A' } },
        { firstName: 'Alex', lastName: 'Miller', school: { id: 1, name: 'School A' } },
        { firstName: 'Jordan', lastName: 'Lee', school: { id: 2, name: 'School B' } }
      ];

      el = await fixture(html`
        <sl-grid
          .dataSource=${new ArrayListDataSource<Student>(students, {
            groupBy: 'school.id',
            groupLabelPath: 'school.name'
          })}>
          <sl-grid-selection-column></sl-grid-selection-column>
          <sl-grid-filter-column path="firstName"></sl-grid-filter-column>
          <sl-grid-column path="lastName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const filter = el.renderRoot.querySelector('sl-grid-filter')!,
        searchField = filter.renderRoot.querySelector('sl-search-field')!;

      searchField.value = 'Taylor';
      searchField.dispatchEvent(new CustomEvent('sl-change', { bubbles: true, composed: true }));
      await new Promise(resolve => setTimeout(resolve, 25));
      await waitForGridToRenderData(el);

      const filteredRows = Array.from(
          el.renderRoot.querySelectorAll<HTMLTableRowElement>("tbody tr:not([part~='group'])")
        ),
        taylorRow = filteredRows.find(row => row.textContent?.includes('Taylor'));

      expect(filteredRows).to.have.length(1);

      expect(taylorRow).to.exist;

      taylorRow!.querySelector<HTMLTableCellElement>('td[part~="selection"]')?.click();
      await new Promise(resolve => setTimeout(resolve));

      searchField.dispatchEvent(new CustomEvent('sl-clear', { bubbles: true, composed: true }));
      await new Promise(resolve => setTimeout(resolve, 25));
      await waitForGridToRenderData(el);

      const visibleRows = Array.from(
          el.renderRoot.querySelectorAll<HTMLTableRowElement>("tbody tr:not([part~='group'])")
        ),
        selectedRows = visibleRows.filter(row => row.part.contains('selected')),
        selectedNames = selectedRows.map(
          row => row.querySelectorAll<HTMLTableCellElement>('td')[1]?.textContent?.trim() ?? ''
        );

      expect(selectedRows).to.have.length(1);

      expect(selectedNames).to.deep.equal(['Taylor']);
    });

    it('should allow dropping a row on a group header', async () => {
      const dataSource = new ArrayListDataSource<Student>(
        [
          {
            firstName: 'John',
            lastName: 'Doe',
            school: { id: 1, name: 'School A' }
          },
          {
            firstName: 'Jane',
            lastName: 'Smith',
            school: { id: 2, name: 'School B' }
          }
        ],
        {
          groupBy: 'school.id',
          groupLabelPath: 'school.name'
        }
      );

      el = await fixture(html`
        <sl-grid .dataSource=${dataSource}>
          <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
          <sl-grid-column path="firstName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const reorderSpy = spy(dataSource, 'reorder'),
        dragHandleCell = el.renderRoot.querySelector<HTMLTableCellElement>(
          "tbody tr:not([part~='group']) td[part*='drag-handle']"
        )!,
        dataRow = dragHandleCell.closest('tr')!,
        targetGroupRow = Array.from(
          el.renderRoot.querySelectorAll<HTMLTableRowElement>("tbody tr[part~='group']")
        )[1],
        dragStartEvent = new DragEvent('dragstart', {
          bubbles: true,
          cancelable: true,
          dataTransfer: new DataTransfer()
        }),
        dropEvent = new DragEvent('drop', {
          bubbles: true,
          cancelable: true,
          clientY: targetGroupRow.getBoundingClientRect().bottom - 1,
          dataTransfer: new DataTransfer()
        });

      dragHandleCell.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      dataRow.dispatchEvent(dragStartEvent);
      targetGroupRow.dispatchEvent(
        new DragEvent('dragover', {
          bubbles: true,
          cancelable: true,
          clientY: targetGroupRow.getBoundingClientRect().bottom - 1,
          dataTransfer: new DataTransfer()
        })
      );

      expect(targetGroupRow.classList.contains('drop-target')).to.be.true;

      targetGroupRow.dispatchEvent(dropEvent);
      dataRow.dispatchEvent(
        new DragEvent('dragend', {
          bubbles: true,
          cancelable: true,
          dataTransfer: new DataTransfer()
        })
      );

      expect(reorderSpy).to.have.been.calledOnce;

      expect(reorderSpy.firstCall.args[1]).to.have.nested.property('data.school.name', 'School B');

      expect(reorderSpy.firstCall.args[2]).to.equal('after');
    });

    it('should not reorder when dropping a row on a group header if sl-grid-drop is canceled', async () => {
      const dataSource = new ArrayListDataSource<Student>(
        [
          {
            firstName: 'John',
            lastName: 'Doe',
            school: { id: 1, name: 'School A' }
          },
          {
            firstName: 'Jane',
            lastName: 'Smith',
            school: { id: 2, name: 'School B' }
          }
        ],
        {
          groupBy: 'school.id',
          groupLabelPath: 'school.name'
        }
      );

      el = await fixture(html`
        <sl-grid .dataSource=${dataSource}>
          <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
          <sl-grid-column path="firstName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const reorderSpy = spy(dataSource, 'reorder'),
        dragHandleCell = el.renderRoot.querySelector<HTMLTableCellElement>(
          "tbody tr:not([part~='group']) td[part*='drag-handle']"
        )!,
        dataRow = dragHandleCell.closest('tr')!,
        targetGroupRow = Array.from(
          el.renderRoot.querySelectorAll<HTMLTableRowElement>("tbody tr[part~='group']")
        )[1],
        dragStartEvent = new DragEvent('dragstart', {
          bubbles: true,
          cancelable: true,
          dataTransfer: new DataTransfer()
        }),
        dropEvent = new DragEvent('drop', {
          bubbles: true,
          cancelable: true,
          clientY: targetGroupRow.getBoundingClientRect().bottom - 1,
          dataTransfer: new DataTransfer()
        });

      el.addEventListener('sl-grid-drop', event => event.preventDefault());

      dragHandleCell.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      dataRow.dispatchEvent(dragStartEvent);
      targetGroupRow.dispatchEvent(
        new DragEvent('dragover', {
          bubbles: true,
          cancelable: true,
          clientY: targetGroupRow.getBoundingClientRect().bottom - 1,
          dataTransfer: new DataTransfer()
        })
      );
      targetGroupRow.dispatchEvent(dropEvent);

      expect(reorderSpy).not.to.have.been.called;
    });

    it('should allow repeatedly dragging and dropping an expanded group', async () => {
      const dataSource = new ArrayListDataSource<Student>(
        [
          {
            firstName: 'John',
            lastName: 'Doe',
            school: { id: 1, name: 'School A' }
          },
          {
            firstName: 'Jane',
            lastName: 'Smith',
            school: { id: 2, name: 'School B' }
          }
        ],
        {
          groupBy: 'school.id',
          groupLabelPath: 'school.name'
        }
      );

      el = await fixture(html`
        <sl-grid .dataSource=${dataSource}>
          <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
          <sl-grid-column path="firstName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const reorderSpy = spy(dataSource, 'reorder'),
        dragStartSpy = spy();

      el.addEventListener('sl-grid-dragstart', dragStartSpy);

      for (let attempt = 0; attempt < 3; attempt++) {
        const groupRows = Array.from(
            el.renderRoot.querySelectorAll<HTMLTableRowElement>("tbody tr[part~='group']")
          ),
          sourceGroupRow = groupRows.find(row => row.textContent?.includes('School A'))!,
          targetGroupRow = groupRows.find(row => row.textContent?.includes('School B'))!,
          sourceGroupHeader =
            sourceGroupRow.querySelector<GridGroupHeader>('sl-grid-group-header')!,
          dragHandle =
            sourceGroupHeader.renderRoot.querySelector<HTMLElement>('[part="drag-handle"]')!,
          position = attempt % 2 === 0 ? 'after' : 'before',
          clientY =
            position === 'after'
              ? targetGroupRow.getBoundingClientRect().bottom - 1
              : targetGroupRow.getBoundingClientRect().top + 1,
          dataTransfer = new DataTransfer();

        expect(sourceGroupRow).to.have.attribute('draggable', 'true');

        dragHandle.dispatchEvent(
          new MouseEvent('mousedown', { bubbles: true, cancelable: true, composed: true })
        );
        dragHandle.dispatchEvent(
          new DragEvent('dragstart', {
            bubbles: true,
            cancelable: true,
            composed: true,
            dataTransfer
          })
        );
        targetGroupRow.dispatchEvent(
          new DragEvent('dragover', { bubbles: true, cancelable: true, clientY, dataTransfer })
        );
        targetGroupRow.dispatchEvent(
          new DragEvent('drop', { bubbles: true, cancelable: true, clientY, dataTransfer })
        );
        dragHandle.dispatchEvent(
          new DragEvent('dragend', {
            bubbles: true,
            cancelable: true,
            composed: true,
            dataTransfer
          })
        );

        await waitForGridToRenderData(el);

        expect(dragStartSpy.callCount).to.equal(attempt + 1);

        expect(reorderSpy.callCount).to.equal(attempt + 1);

        expect(reorderSpy.lastCall.args[0]).to.have.property('type', 'group');

        expect(reorderSpy.lastCall.args[2]).to.equal(position);
        await expect
          .poll(() =>
            Array.from(el.tbody.querySelectorAll('tr[part~="group"]')).map(row =>
              row.textContent?.trim()
            )
          )
          .to.deep.equal(
            position === 'after'
              ? ['School B (1)', 'School A (1)']
              : ['School A (1)', 'School B (1)']
          );
      }
    });

    it('should allow repeatedly dragging and dropping a collapsed group', async () => {
      const dataSource = new ArrayListDataSource<Student>(
        [
          {
            firstName: 'John',
            lastName: 'Doe',
            school: { id: 1, name: 'School A' }
          },
          {
            firstName: 'Jane',
            lastName: 'Smith',
            school: { id: 2, name: 'School B' }
          }
        ],
        {
          groupBy: 'school.id',
          groupLabelPath: 'school.name'
        }
      );

      dataSource.collapseGroup(1);
      dataSource.collapseGroup(2);

      el = await fixture(html`
        <sl-grid .dataSource=${dataSource}>
          <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
          <sl-grid-column path="firstName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const reorderSpy = spy(dataSource, 'reorder'),
        dragStartSpy = spy();

      el.addEventListener('sl-grid-dragstart', dragStartSpy);

      for (let attempt = 0; attempt < 3; attempt++) {
        const groupRows = Array.from(
            el.renderRoot.querySelectorAll<HTMLTableRowElement>("tbody tr[part~='group']")
          ),
          sourceGroupRow = groupRows.find(row => row.textContent?.includes('School A'))!,
          targetGroupRow = groupRows.find(row => row.textContent?.includes('School B'))!,
          sourceGroupHeader =
            sourceGroupRow.querySelector<GridGroupHeader>('sl-grid-group-header')!,
          dragHandle =
            sourceGroupHeader.renderRoot.querySelector<HTMLElement>('[part="drag-handle"]')!,
          position = attempt % 2 === 0 ? 'after' : 'before',
          clientY =
            position === 'after'
              ? targetGroupRow.getBoundingClientRect().bottom - 1
              : targetGroupRow.getBoundingClientRect().top + 1,
          dataTransfer = new DataTransfer();

        expect(sourceGroupRow).to.have.attribute('draggable', 'true');

        dragHandle.dispatchEvent(
          new MouseEvent('mousedown', { bubbles: true, cancelable: true, composed: true })
        );
        dragHandle.dispatchEvent(
          new DragEvent('dragstart', {
            bubbles: true,
            cancelable: true,
            composed: true,
            dataTransfer
          })
        );
        targetGroupRow.dispatchEvent(
          new DragEvent('dragover', { bubbles: true, cancelable: true, clientY, dataTransfer })
        );
        targetGroupRow.dispatchEvent(
          new DragEvent('drop', { bubbles: true, cancelable: true, clientY, dataTransfer })
        );
        dragHandle.dispatchEvent(
          new DragEvent('dragend', {
            bubbles: true,
            cancelable: true,
            composed: true,
            dataTransfer
          })
        );

        await waitForGridToRenderData(el);

        expect(dragStartSpy.callCount).to.equal(attempt + 1);

        expect(reorderSpy.callCount).to.equal(attempt + 1);

        expect(reorderSpy.lastCall.args[0]).to.have.property('type', 'group');

        expect(reorderSpy.lastCall.args[2]).to.equal(position);
        await expect
          .poll(() =>
            Array.from(el.tbody.querySelectorAll('tr[part~="group"]')).map(row =>
              row.textContent?.trim()
            )
          )
          .to.deep.equal(
            position === 'after'
              ? ['School B (1)', 'School A (1)']
              : ['School A (1)', 'School B (1)']
          );
      }
    });

    it('should update the row order immediately when reordering items within one group', async () => {
      const dataSource = new ArrayListDataSource<Student>(
        [
          {
            firstName: 'John',
            lastName: 'Doe',
            school: { id: 1, name: 'School A' }
          },
          {
            firstName: 'Jane',
            lastName: 'Smith',
            school: { id: 1, name: 'School A' }
          },
          {
            firstName: 'Alice',
            lastName: 'Brown',
            school: { id: 2, name: 'School B' }
          }
        ],
        {
          groupBy: 'school.id',
          groupLabelPath: 'school.name'
        }
      );

      el = await fixture(html`
        <sl-grid .dataSource=${dataSource}>
          <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
          <sl-grid-column path="firstName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const sourceRow = Array.from(
          el.renderRoot.querySelectorAll<HTMLTableRowElement>("tbody tr:not([part~='group'])")
        )[0],
        dragHandleCell = sourceRow.querySelector<HTMLTableCellElement>('td[part*="drag-handle"]')!,
        targetRow = Array.from(
          el.renderRoot.querySelectorAll<HTMLTableRowElement>("tbody tr:not([part~='group'])")
        )[1],
        dragStartEvent = new DragEvent('dragstart', {
          bubbles: true,
          cancelable: true,
          dataTransfer: new DataTransfer()
        }),
        dragOverEvent = new DragEvent('dragover', {
          bubbles: true,
          cancelable: true,
          clientY: targetRow.getBoundingClientRect().bottom - 1,
          dataTransfer: new DataTransfer()
        }),
        dropEvent = new DragEvent('drop', {
          bubbles: true,
          cancelable: true,
          clientY: targetRow.getBoundingClientRect().bottom - 1,
          dataTransfer: new DataTransfer()
        }),
        dragEndEvent = new DragEvent('dragend', {
          bubbles: true,
          cancelable: true,
          dataTransfer: new DataTransfer()
        });

      dragHandleCell.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      sourceRow.dispatchEvent(dragStartEvent);
      targetRow.dispatchEvent(dragOverEvent);
      targetRow.dispatchEvent(dropEvent);

      const refreshSpy = spy(el.view, 'refresh');

      sourceRow.dispatchEvent(dragEndEvent);

      expect(refreshSpy).to.have.been.calledOnce;
    });

    it('should restore row order when a between drop is canceled', async () => {
      const dataSource = new ArrayListDataSource<Student>(
        [
          {
            firstName: 'John',
            lastName: 'Doe',
            school: { id: 1, name: 'School A' }
          },
          {
            firstName: 'Jane',
            lastName: 'Smith',
            school: { id: 1, name: 'School A' }
          },
          {
            firstName: 'Alice',
            lastName: 'Brown',
            school: { id: 2, name: 'School B' }
          }
        ],
        {
          groupBy: 'school.id',
          groupLabelPath: 'school.name'
        }
      );

      el = await fixture(html`
        <sl-grid .dataSource=${dataSource}>
          <sl-grid-drag-handle-column></sl-grid-drag-handle-column>
          <sl-grid-column path="firstName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const sourceRow = Array.from(
          el.renderRoot.querySelectorAll<HTMLTableRowElement>("tbody tr:not([part~='group'])")
        )[0],
        dragHandleCell = sourceRow.querySelector<HTMLTableCellElement>('td[part*="drag-handle"]')!,
        targetRow = Array.from(
          el.renderRoot.querySelectorAll<HTMLTableRowElement>("tbody tr:not([part~='group'])")
        )[1],
        dragStartEvent = new DragEvent('dragstart', {
          bubbles: true,
          cancelable: true,
          dataTransfer: new DataTransfer()
        }),
        dragOverEvent = new DragEvent('dragover', {
          bubbles: true,
          cancelable: true,
          clientY: targetRow.getBoundingClientRect().bottom - 1,
          dataTransfer: new DataTransfer()
        }),
        dropEvent = new DragEvent('drop', {
          bubbles: true,
          cancelable: true,
          clientY: targetRow.getBoundingClientRect().bottom - 1,
          dataTransfer: new DataTransfer()
        }),
        dragEndEvent = new DragEvent('dragend', {
          bubbles: true,
          cancelable: true,
          dataTransfer: new DataTransfer()
        });

      el.addEventListener('sl-grid-drop', event => event.preventDefault());

      dragHandleCell.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
      sourceRow.dispatchEvent(dragStartEvent);
      targetRow.dispatchEvent(dragOverEvent);
      targetRow.dispatchEvent(dropEvent);
      sourceRow.dispatchEvent(dragEndEvent);

      await waitForGridToRenderData(el);

      const reorderedRows = Array.from(
        el.renderRoot.querySelectorAll<HTMLTableRowElement>("tbody tr:not([part~='group'])")
      ).map(row => row.querySelector('td:last-of-type')?.textContent?.trim());

      expect(reorderedRows).to.deep.equal(['John', 'Jane', 'Alice']);
    });
  });

  describe('single select', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid
          .items=${[
            { firstName: 'John', lastName: 'Doe' },
            { firstName: 'Jane', lastName: 'Smith' },
            { firstName: 'Alice', lastName: 'Johnson' }
          ]}
          selects="single"
          row-action="select">
          <sl-grid-column path="firstName"></sl-grid-column>
          <sl-grid-column path="lastName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);
    });

    it('should have the selects property set to "single"', () => {
      expect(el.selects).to.equal('single');

      expect(el.dataSource?.selects).to.equal('single');
    });

    it('should set aria-selected="true" on the selected row', async () => {
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td:last-of-type')
        ?.click();
      await new Promise(resolve => setTimeout(resolve));

      const row = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:first-of-type'),
        otherRow = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:nth-of-type(2)');

      expect(row).to.have.attribute('aria-selected', 'true');

      expect(otherRow).to.have.attribute('aria-selected', 'false');
    });

    it('should toggle the "selected" part of the row when clicking in the row', async () => {
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td:last-of-type')
        ?.click();
      await new Promise(resolve => setTimeout(resolve));

      const row = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:first-of-type');

      expect(row?.part.contains('selected')).to.be.true;
    });

    it('should allow only one row to be selected at a time', async () => {
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td:last-of-type')
        ?.click();
      await new Promise(resolve => setTimeout(resolve));

      let selectedRows = el.renderRoot.querySelectorAll<HTMLTableRowElement>(
        'tbody tr[part~="selected"]'
      );

      expect(selectedRows).to.have.lengthOf(1);

      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:nth-of-type(2) td:last-of-type')
        ?.click();
      await new Promise(resolve => setTimeout(resolve));

      selectedRows = el.renderRoot.querySelectorAll<HTMLTableRowElement>(
        'tbody tr[part~="selected"]'
      );

      expect(selectedRows).to.have.lengthOf(1);

      const firstRow = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:first-of-type');

      expect(firstRow?.part.contains('selected')).to.be.false;

      const secondRow = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:nth-of-type(2)');

      expect(secondRow?.part.contains('selected')).to.be.true;
    });

    it('should deselect a row when clicking it again', async () => {
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td:last-of-type')
        ?.click();
      await new Promise(resolve => setTimeout(resolve));

      let row = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:first-of-type');

      expect(row?.part.contains('selected')).to.be.true;

      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td:last-of-type')
        ?.click();
      await new Promise(resolve => setTimeout(resolve));

      row = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:first-of-type');

      expect(row?.part.contains('selected')).to.be.false;
    });

    it('should emit an sl-grid-selection-change event when the selection changes', () => {
      const onSelectionChange = spy();

      el.addEventListener('sl-grid-selection-change', onSelectionChange);

      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td:last-of-type')
        ?.click();
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:nth-of-type(2) td:last-of-type')
        ?.click();

      expect(onSelectionChange).to.have.been.calledTwice;
    });

    it('should call toggle() on the data source when a row is selected', () => {
      const toggleSpy = spy(el.dataSource!, 'toggle');

      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td:last-of-type')
        ?.click();

      expect(toggleSpy).to.have.been.calledOnce;

      expect(toggleSpy.firstCall.args[0]).to.have.property('data', el.items?.at(0));
    });

    it('should set the selects property on the new data source when items are updated', async () => {
      const newItems = [
        { firstName: 'Alice', lastName: 'Johnson' },
        { firstName: 'Bob', lastName: 'Wilson' }
      ];

      el.items = newItems;
      await el.updateComplete;

      expect(el.dataSource?.selects).to.equal('single');
    });
  });

  describe('scrolling', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid
          .items=${[
            { firstName: 'John', lastName: 'Doe' },
            { firstName: 'Jane', lastName: 'Smith' }
          ]}
          style="inline-size: 320px">
          <sl-grid-selection-column sticky></sl-grid-selection-column>
          <sl-grid-sort-column grow="0" path="firstName" width="220"></sl-grid-sort-column>
          <sl-grid-sort-column grow="0" path="lastName" width="220"></sl-grid-sort-column>
          <sl-grid-sort-column grow="0" path="email" width="220"></sl-grid-sort-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);
    });

    it('should sync the body when the header is scrolled', () => {
      const thead = el.renderRoot.querySelector<HTMLTableSectionElement>('thead')!,
        tbody = el.renderRoot.querySelector<HTMLTableSectionElement>('tbody')!;

      thead.scrollLeft = 240;
      thead.dispatchEvent(new Event('scroll'));

      expect(tbody.scrollLeft).to.equal(thead.scrollLeft);
    });

    it('should sync the header when the body is scrolled', () => {
      const thead = el.renderRoot.querySelector<HTMLTableSectionElement>('thead')!,
        tbody = el.renderRoot.querySelector<HTMLTableSectionElement>('tbody')!;

      tbody.scrollLeft = 240;
      tbody.dispatchEvent(new Event('scroll'));

      expect(thead.scrollLeft).to.equal(tbody.scrollLeft);
    });

    it('should not report resize observer loop errors while scrolling', async () => {
      const errors: string[] = [],
        frames = () =>
          new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))),
        onError = (event: ErrorEvent) => {
          if (event.message.includes('ResizeObserver loop')) {
            errors.push(event.message);
          }
        };

      el = await fixture(html`
        <sl-grid
          .items=${Array.from({ length: 500 }, (_, index) => ({
            firstName: `Name ${index}`,
            lastName: 'Lorem ipsum dolor sit amet '.repeat((index * 7) % 9)
          }))}
          style="block-size: 300px; inline-size: 400px; overflow-y: auto">
          <sl-grid-column grow="0" path="firstName" width="100"></sl-grid-column>
          <sl-grid-column grow="0" path="lastName" width="300"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      // Let the initial render settle; this is only about scrolling.
      await frames();
      await frames();

      window.addEventListener('error', onError);

      try {
        for (let i = 0; i < 20; i++) {
          el.scrollTop += 120;
          await frames();
        }
      } finally {
        window.removeEventListener('error', onError);
      }

      expect(el.scrollTop).to.equal(2400);
      expect(errors).to.be.empty;
    });
  });

  describe.each(['activate', 'select'] as const)('row action %s backgrounds', rowAction => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid
          .items=${multipleSelectItems}
          row-action=${rowAction}
          style="
            --sl-color-background-input-interactive: rgb(0 0 0);
            --sl-color-background-selected-interactive-plain: rgb(0 80 160);
            --sl-opacity-interactive-plain-idle: 0.1;
            --sl-opacity-interactive-plain-hover: 0.2;
          ">
          ${rowAction === 'select' ? html`<sl-grid-selection-column></sl-grid-selection-column>` : ''}
          <sl-grid-column path="firstName" sticky></sl-grid-column>
          <sl-grid-column path="lastName"></sl-grid-column>
        </sl-grid>
      `);
      await waitForGridToRenderData(el);
      await userEvent.unhover(el);
    });

    const expectOverlay = (row: HTMLTableRowElement, color: string, opacity: number): void => {
      const reference = document.createElement('div');
      reference.style.backgroundImage = `linear-gradient(color-mix(in srgb, transparent, ${color} ${opacity * 100}%), color-mix(in srgb, transparent, ${color} ${opacity * 100}%))`;
      document.body.append(reference);
      const expected = getComputedStyle(reference).backgroundImage;
      reference.remove();

      for (const cell of row.cells) {
        expect(getComputedStyle(cell).backgroundImage).to.contain(expected);
      }
    };

    it('should render the idle and hover overlays on sticky and regular cells', async () => {
      const row = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr')!;

      expectOverlay(row, 'rgb(0 0 0)', 0.1);
      await userEvent.hover(row);
      expectOverlay(row, 'rgb(0 0 0)', 0.2);
    });

    it('should use the selected color after activating or selecting a row', async () => {
      let row = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr')!;

      row.click();
      await new Promise(resolve => setTimeout(resolve));
      await el.updateComplete;
      await waitForGridToRenderData(el);
      row = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr')!;

      expect(row.part.contains(rowAction === 'activate' ? 'active' : 'selected')).to.be.true;
      await userEvent.unhover(row);
      expectOverlay(row, 'rgb(0 80 160)', 0.1);
      await userEvent.hover(row);
      expectOverlay(row, 'rgb(0 80 160)', 0.2);
    });
  });

  describe('row action activate', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid
          .items=${[
            { firstName: 'John', lastName: 'Doe' },
            { firstName: 'Jane', lastName: 'Smith' }
          ]}
          row-action="activate">
          <sl-grid-column path="firstName"></sl-grid-column>
          <sl-grid-column path="lastName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);
    });

    it('should have the row-action property set to "activate"', () => {
      expect(el.rowAction).to.equal('activate');
    });

    it('should not have an active row by default', () => {
      const activeRow = el.renderRoot.querySelector('[part~="active"]');

      expect(activeRow).to.be.null;

      expect(el.activeRow).to.be.undefined;
    });

    it('should add the "active" part to the active row', async () => {
      el.activeRow = el.items!.at(1);
      await el.updateComplete;

      const row = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:last-of-type');

      expect(row?.part.contains('active')).to.be.true;
    });

    it('should toggle the "active" part of the row when clicking in the row', async () => {
      const tbody = el.renderRoot.querySelector('tbody')!;

      tbody.querySelector<HTMLTableRowElement>('tr:last-of-type')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(tbody.querySelector<HTMLTableRowElement>('tr:last-of-type')).to.match(
        '[part~="active"]'
      );

      expect(el.activeRow).to.deep.equal(el.items!.at(1));

      tbody.querySelector<HTMLTableRowElement>('tr:last-of-type')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(tbody.querySelector<HTMLTableRowElement>('tr:last-of-type')).to.not.match(
        '[part~="active"]'
      );

      expect(el.activeRow).to.be.undefined;
    });

    it('should emit an sl-grid-active-row-change event when clicking in the row', async () => {
      const onActiveRowChange = spy() as SinonSpy<[SlActiveRowChangeEvent], void>;

      el.addEventListener('sl-grid-active-row-change', onActiveRowChange);
      el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:last-of-type')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(onActiveRowChange).to.have.been.calledOnce;

      expect(onActiveRowChange.firstCall.args[0].detail).to.deep.equal(el.items!.at(1));
    });

    it('should set aria-selected="true" on the active row', async () => {
      el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:last-of-type')?.click();
      await new Promise(resolve => setTimeout(resolve));

      const row = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:last-of-type'),
        otherRow = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:first-of-type');

      expect(row).to.have.attribute('aria-selected', 'true');

      expect(otherRow).to.have.attribute('aria-selected', 'false');
    });

    it('should set aria-selected="false" when deactivating', async () => {
      el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:last-of-type')?.click();
      await new Promise(resolve => setTimeout(resolve));

      let row = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:last-of-type');

      expect(row).to.have.attribute('aria-selected', 'true');

      row?.click();
      await new Promise(resolve => setTimeout(resolve));

      row = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:last-of-type');

      expect(row).to.have.attribute('aria-selected', 'false');
    });

    it('should announce when activating a row', async () => {
      await waitForAnnouncement();

      const ariaNotify = spy(document, 'ariaNotify');

      el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:last-of-type')?.click();
      await new Promise(resolve => setTimeout(resolve));
      await waitForAnnouncement();

      ariaNotify.restore();

      expect(ariaNotify).to.have.been.calledOnce;

      expect(ariaNotify.firstCall.args).to.deep.equal(['Row 3 activated']);
    });

    it('should announce when deactivating a row', async () => {
      el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:last-of-type')?.click();
      await new Promise(resolve => setTimeout(resolve));

      await waitForAnnouncement();

      const ariaNotify = spy(document, 'ariaNotify');
      el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:last-of-type')?.click();
      await new Promise(resolve => setTimeout(resolve));
      await waitForAnnouncement();

      ariaNotify.restore();

      expect(ariaNotify).to.have.been.calledOnce;

      expect(ariaNotify.firstCall.args).to.deep.equal(['Row 3 deactivated']);
    });

    it('should announce with high priority when focusing into an active row', async () => {
      el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:first-of-type')?.click();
      await new Promise(resolve => setTimeout(resolve));

      const tbody = el.renderRoot.querySelector('tbody')!;
      tbody.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await new Promise(resolve => setTimeout(resolve));

      await waitForAnnouncement();

      const ariaNotify = spy(document, 'ariaNotify');

      const td = el.renderRoot.querySelector<HTMLTableCellElement>('tbody tr:first-of-type td');
      td?.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await new Promise(resolve => setTimeout(resolve));
      await waitForAnnouncement();

      ariaNotify.restore();

      expect(ariaNotify).to.have.been.calledOnce;

      expect(ariaNotify.firstCall.args).to.deep.equal(['In activated row 2', { priority: 'high' }]);
    });

    it('should keep active row cells highlighted and opaque with zero idle overlay opacity', async () => {
      el = await fixture(html`
        <sl-grid
          .items=${[
            { firstName: 'John', lastName: 'Doe' },
            { firstName: 'Jane', lastName: 'Smith' }
          ]}
          row-action="activate"
          style="
            --sl-elevation-surface-raised-default: rgb(255 255 255);
            --sl-color-background-input-interactive: rgb(0 0 0);
            --sl-color-background-selected-interactive-plain: rgb(0 80 160);
            --sl-color-background-selected-subtlest: transparent;
            --sl-color-background-accent-blue-bold: rgb(0 80 160);
            --sl-opacity-subtlest: 0.1;
            --sl-opacity-interactive-plain-idle: 0;
          ">
          <sl-grid-column path="firstName" sticky></sl-grid-column>
          <sl-grid-column path="lastName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      el.activeRow = el.items!.at(0);
      await el.updateComplete;

      await userEvent.unhover(el);

      const row = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:first-of-type')!,
        reference = document.createElement('div');
      reference.style.backgroundColor = 'color-mix(in srgb, rgb(0 80 160) 10%, rgb(255 255 255))';
      document.body.append(reference);
      const expected = getComputedStyle(reference).backgroundColor;
      reference.remove();

      expect(row.querySelector('td.sticky-start-first')).to.exist;
      for (const cell of row.cells) {
        const style = getComputedStyle(cell);

        expect(style.backgroundColor).to.equal(expected);

        expect(style.backgroundImage).to.contain('linear-gradient');

        expect(
          style.getPropertyValue('--_body-cell-background-interactive-opacity').trim()
        ).to.equal('0');
      }
    });

    it('should move and clear the persistent active background with the default theme', async () => {
      await userEvent.unhover(el);
      const getRows = (): HTMLTableRowElement[] =>
        Array.from(el.renderRoot.querySelectorAll<HTMLTableRowElement>('tbody tr'));
      const getBackground = (row: HTMLTableRowElement): string =>
        getComputedStyle(row.cells[0]).backgroundColor;
      const idleBackground = getBackground(getRows()[0]);

      expect(
        getComputedStyle(el).getPropertyValue('--sl-opacity-interactive-plain-idle').trim()
      ).to.equal('0');

      el.activeRow = el.items![0];
      await el.updateComplete;
      const activeBackground = getBackground(getRows()[0]);

      expect(activeBackground).to.not.equal(idleBackground);

      expect(getBackground(getRows()[1])).to.equal(idleBackground);

      el.activeRow = el.items![1];
      await el.updateComplete;

      expect(getBackground(getRows()[0])).to.equal(idleBackground);

      expect(getBackground(getRows()[1])).to.equal(activeBackground);

      el.activeRow = undefined;
      await el.updateComplete;
      for (const row of getRows()) {
        expect(getBackground(row)).to.equal(idleBackground);
      }
    });
  });

  describe('row action select', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid
          .items=${[
            { firstName: 'John', lastName: 'Doe' },
            { firstName: 'Jane', lastName: 'Smith' }
          ]}
          row-action="select">
          <sl-grid-selection-column></sl-grid-selection-column>
          <sl-grid-column path="firstName"></sl-grid-column>
          <sl-grid-column path="lastName"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);
    });

    it('should toggle the "selected" part of the row when clicking in the selection column', async () => {
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td[part~="selection"]')
        ?.click();
      await new Promise(resolve => setTimeout(resolve));

      let row = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:first-of-type');

      expect(row?.part.contains('selected')).to.be.true;

      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td[part~="selection"]')
        ?.click();
      await new Promise(resolve => setTimeout(resolve));

      row = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:first-of-type');

      expect(row?.part.contains('selected')).to.be.false;
    });

    it('should toggle the "selected" part of the row when clicking anywhere in the row', async () => {
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td:last-of-type')
        ?.click();
      await new Promise(resolve => setTimeout(resolve));

      let row = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:first-of-type');

      expect(row?.part.contains('selected')).to.be.true;

      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td:last-of-type')
        ?.click();
      await new Promise(resolve => setTimeout(resolve));

      row = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr:first-of-type');

      expect(row?.part.contains('selected')).to.be.false;
    });

    it('should support multiple selection by clicking different rows', async () => {
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td:last-of-type')
        ?.click();
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:last-of-type td:last-of-type')
        ?.click();
      await new Promise(resolve => setTimeout(resolve));

      const rows = el.renderRoot.querySelectorAll<HTMLTableRowElement>(
        'tbody tr[part~="selected"]'
      );

      expect(rows).to.have.lengthOf(2);
    });

    it('should emit an sl-grid-selection-change event when the selection changes', () => {
      const onSelectionChange = spy();

      el.addEventListener('sl-grid-selection-change', onSelectionChange);

      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td:last-of-type')
        ?.click();
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:last-of-type td:last-of-type')
        ?.click();

      expect(onSelectionChange).to.have.been.calledTwice;
    });

    it('should call toggle() on the data source when a row is selected', () => {
      const toggleSpy = spy(el.dataSource!, 'toggle');

      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td:last-of-type')
        ?.click();

      expect(toggleSpy).to.have.been.calledOnce;

      expect(toggleSpy.firstCall.args[0]).to.have.property('data', el.items?.at(0));
    });

    it('should announce when selecting a row', async () => {
      await waitForAnnouncement();

      const ariaNotify = spy(document, 'ariaNotify');

      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td:last-of-type')
        ?.click();
      await new Promise(resolve => setTimeout(resolve));
      await waitForAnnouncement();

      ariaNotify.restore();

      expect(ariaNotify).to.have.been.calledOnce;

      expect(ariaNotify.firstCall.args).to.deep.equal(['Row 2 activated']);
    });

    it('should announce when deselecting a row', async () => {
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td:last-of-type')
        ?.click();
      await new Promise(resolve => setTimeout(resolve));

      await waitForAnnouncement();

      const ariaNotify = spy(document, 'ariaNotify');

      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td:last-of-type')
        ?.click();
      await new Promise(resolve => setTimeout(resolve));
      await waitForAnnouncement();

      ariaNotify.restore();

      expect(ariaNotify).to.have.been.calledOnce;

      expect(ariaNotify.firstCall.args).to.deep.equal(['Row 2 deactivated']);
    });
  });

  describe('bulk actions', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid
          style="inline-size: 1200px"
          .items=${[
            { firstName: 'Sophie', lastName: 'Müller', email: 'sophie.muller@school1.edu' },
            { firstName: 'Luca', lastName: 'van Dijk', email: 'luca.vandijk@school4.edu' },
            { firstName: 'Clara', lastName: 'de Vries', email: 'clara.devries@school4.edu' }
          ]}>
          <sl-grid-selection-column></sl-grid-selection-column>
          <sl-grid-column path="firstName"></sl-grid-column>
          <sl-grid-column path="email"></sl-grid-column>
          <sl-button fill="outline" slot="bulk-actions" variant="inverted"
            >Duplicate to workspace</sl-button
          >
          <sl-button fill="outline" slot="bulk-actions" variant="inverted"
            >Move to folder</sl-button
          >
          <sl-menu-button slot="bulk-actions" variant="inverted" fill="outline">
            <span slot="button">More actions</span>
            <sl-menu-item>Export as PDF</sl-menu-item>
            <sl-menu-item>Archive selected</sl-menu-item>
          </sl-menu-button>
          <sl-button fill="outline" slot="bulk-actions" variant="inverted"
            >Assign to teacher</sl-button
          >
          <sl-button fill="outline" slot="bulk-actions" variant="inverted">Delete</sl-button>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);
    });

    it('should show the bulk-actions when rows are selected', async () => {
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td[part~="selection"]')
        ?.click();
      await new Promise(resolve => setTimeout(resolve, 100));

      const popover = el.renderRoot.querySelector<HTMLElement>('[part="bulk-actions"]');

      expect(popover).to.match(':popover-open');
    });

    it('should not overflow bulk-action buttons when there is enough space', async () => {
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td[part~="selection"]')
        ?.click();
      await new Promise(resolve => setTimeout(resolve, 100));

      const toolBar = el.renderRoot.querySelector<ToolBar>('sl-tool-bar');

      expect(toolBar).to.exist;

      expect(toolBar!.menuItems.length).to.equal(0);

      expect(toolBar!.items.filter(item => item.visible).length).to.equal(5);
    });

    it('should move bulk-action buttons into the overflow menu when the grid is narrow', async () => {
      el.style.inlineSize = '250px';
      await new Promise(resolve => setTimeout(resolve, 100));

      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td[part~="selection"]')
        ?.click();
      await new Promise(resolve => setTimeout(resolve, 150));

      const toolBar = el.renderRoot.querySelector<ToolBar>('sl-tool-bar');

      expect(toolBar).to.exist;

      expect(toolBar!.menuItems.length).to.equal(5);
    });

    it('should restore visible bulk-action buttons when the grid grows back', async () => {
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td[part~="selection"]')
        ?.click();
      await new Promise(resolve => setTimeout(resolve, 100));

      el.style.inlineSize = '250px';
      await new Promise(resolve => setTimeout(resolve, 150));

      const toolBar = el.renderRoot.querySelector<ToolBar>('sl-tool-bar');

      expect(toolBar).to.exist;

      expect(toolBar!.menuItems.length).to.equal(5);

      el.style.inlineSize = '1200px';
      await new Promise(resolve => setTimeout(resolve, 500));

      expect(toolBar!.menuItems.length).to.equal(0);

      expect(toolBar!.items.filter(item => item.visible).length).to.equal(5);
    });

    it('should have a tooltip on the cancel selection button', async () => {
      el.renderRoot
        .querySelector<HTMLTableCellElement>('tbody tr:first-of-type td[part~="selection"]')
        ?.click();
      await new Promise(resolve => setTimeout(resolve, 100));

      const cancelButton = el.renderRoot.querySelector<Button>('[part="bulk-actions"] > sl-button');
      await cancelButton?.updateComplete;

      expect(cancelButton).to.exist;

      expect(cancelButton).to.have.attribute('tooltip', 'Cancel selection');

      const tooltip = cancelButton!.renderRoot.querySelector('sl-tooltip');
      await tooltip?.updateComplete;

      expect(tooltip).to.exist;

      expect(tooltip).to.have.trimmed.text('Cancel selection');
    });
  });

  describe('group headers with sticky columns', () => {
    it('should remove Class B members when collapsing at Student 66 in the sticky grouping example', async () => {
      const dataSource = new ArrayListDataSource(
          Array.from({ length: 120 }, (_, index) => ({
            name: `Student ${index + 1}`,
            email: `student${index + 1}@example.com`,
            group: index < 60 ? 'Class A' : 'Class B'
          })),
          { groupBy: 'group', selects: 'multiple' }
        ),
        wrapper = await fixture<HTMLDivElement>(html`
          <div style="height: 320px; width: 450px; overflow: auto">
            <sl-grid
              .dataSource=${dataSource}
              .scopedElements=${{ 'sl-button': Button }}
              .groupHeaderRenderer=${(item: ListDataSourceGroupItem) => html`
                <span slot="group-heading">${item.label} (${item.count})</span>
                <sl-button size="sm">Add student</sl-button>
              `}>
              <sl-grid-selection-column sticky></sl-grid-selection-column>
              <sl-grid-column header="Student" path="name" sticky width="200"></sl-grid-column>
              <sl-grid-column header="Email" path="email" width="300"></sl-grid-column>
            </sl-grid>
          </div>
        `),
        grid = wrapper.querySelector<Grid>('sl-grid')!;

      await waitForGridToRenderData(grid);
      wrapper.scrollTop = 2400;
      await expect.poll(() => grid.tbody.querySelector('tr[index="67"]')).toBeTruthy();
      const row = grid.tbody.querySelector<HTMLTableRowElement>('tr[index="67"]')!,
        groupHeight = grid.renderRoot
          .querySelector<HTMLElement>('.sticky-group-content')!
          .getBoundingClientRect().height;
      wrapper.scrollTop +=
        row.getBoundingClientRect().top - grid.thead.getBoundingClientRect().bottom - groupHeight;
      await expect
        .poll(() => grid.renderRoot.querySelector('.sticky-group-content')?.textContent)
        .toContain('Class B');
      const sticky = grid.renderRoot.querySelector<HTMLElement>('.sticky-group-content')!,
        originalRow = grid.tbody.querySelector<HTMLTableRowElement>('tr[index="61"]')!,
        header = sticky.querySelector<GridGroupHeader>('sl-grid-group-header')!;
      wrapper.scrollTop += row.getBoundingClientRect().top - sticky.getBoundingClientRect().bottom;
      await expect
        .poll(() =>
          Math.abs(row.getBoundingClientRect().top - sticky.getBoundingClientRect().bottom)
        )
        .toBeLessThan(1);
      expect(originalRow.isConnected).to.be.true;

      await userEvent.click(header.renderRoot.querySelector<HTMLElement>('sl-button')!);
      await grid.updateComplete;
      expect(dataSource.isGroupCollapsed('Class B')).to.be.true;
      expect(grid.tbody.textContent).not.to.contain('Student 66');
      expect(
        Array.from(grid.tbody.querySelectorAll('tr[index]')).every(
          row => Number(row.getAttribute('index')) < dataSource.items.length
        )
      ).to.be.true;
      await expect.poll(() => originalRow.querySelector('sl-grid-group-header')).toBe(header);
    });

    it.each([2, 5, 60])(
      'should remove group members at a small sticky offset while the original header remains mounted (size: %s)',
      async size => {
        const dataSource = new ArrayListDataSource(
            Array.from({ length: size * 2 }, (_, index) => ({
              firstName: `${index < size ? 'Group A' : 'Group B'} person ${index}`,
              lastName: 'Example',
              group: index < size ? 'Group A' : 'Group B'
            })),
            { groupBy: 'group', selects: 'multiple' }
          ),
          wrapper = await fixture<HTMLDivElement>(html`
            <div style="height: 150px; width: 300px; overflow: auto">
              <sl-grid
                .dataSource=${dataSource}
                .scopedElements=${{ 'sl-button': Button }}
                .groupHeaderRenderer=${(item: ListDataSourceGroupItem<Person>) => html`
                  <span slot="group-heading">${item.label}</span>
                  <sl-button size="sm">Action</sl-button>
                `}
                .itemParts=${(person: Person) => (person.group === 'Group A' ? 'group-a' : 'group-b')}>
                <sl-grid-selection-column sticky></sl-grid-selection-column>
                <sl-grid-column path="firstName" sticky width="200"></sl-grid-column>
                <sl-grid-column path="lastName" width="300"></sl-grid-column>
              </sl-grid>
            </div>
          `),
          grid = wrapper.querySelector<Grid<Person>>('sl-grid')!;

        await waitForGridToRenderData(grid);
        wrapper.scrollTop = 40;
        await expect
          .poll(() => grid.renderRoot.querySelector('.sticky-group-content')?.textContent)
          .toContain('Group A');
        const originalRow = grid.tbody.querySelector<HTMLTableRowElement>('tr[index="0"]')!,
          header = grid.renderRoot.querySelector<GridGroupHeader>(
            '.sticky-group-content sl-grid-group-header'
          )!;
        expect(originalRow.isConnected).to.be.true;
        expect(grid.tbody.querySelectorAll('tr[part~="group-a"]').length).to.be.greaterThan(0);

        await userEvent.click(header.renderRoot.querySelector<HTMLElement>('sl-button')!);
        await grid.updateComplete;
        expect(dataSource.isGroupCollapsed('Group A')).to.be.true;
        expect(grid.tbody.querySelectorAll('tr[part~="group-a"]').length).to.equal(0);
        expect(grid.tbody.textContent).not.to.contain('Group A person');
        await expect
          .poll(() => grid.tbody.querySelectorAll('tr[part~="group-b"]').length)
          .toBeGreaterThan(0);
        await expect.poll(() => originalRow.querySelector('sl-grid-group-header')).toBe(header);
      }
    );

    it.each([100, 2000])(
      'should remove collapsed group rows without another scroll at scrollTop %s',
      async scrollTop => {
        const dataSource = new ArrayListDataSource(
            Array.from({ length: 300 }, (_, index) => ({
              firstName: `Person ${index}`,
              lastName: 'Example',
              group: index < 100 ? 'Group A' : index < 200 ? 'Group B' : 'Group C'
            })),
            { groupBy: 'group' }
          ),
          wrapper = await fixture<HTMLDivElement>(html`
            <div style="height: 250px; overflow: auto">
              <sl-grid
                .dataSource=${dataSource}
                .itemParts=${(person: Person) =>
                  person.group === 'Group A' ? 'group-a' : 'other-group'}>
                <sl-grid-column path="firstName" width="200"></sl-grid-column>
              </sl-grid>
            </div>
          `),
          grid = wrapper.querySelector<Grid<Person>>('sl-grid')!;

        await waitForGridToRenderData(grid);
        wrapper.scrollTop = scrollTop;
        await expect
          .poll(() => grid.renderRoot.querySelector('.sticky-group-content')?.textContent)
          .toContain('Group A');
        expect(grid.tbody.querySelectorAll('tr[part~="group-a"]').length).to.be.greaterThan(0);
        expect(!!grid.tbody.querySelector('tr[index="0"]')).to.equal(scrollTop === 100);

        const header = grid.renderRoot.querySelector<GridGroupHeader>(
          '.sticky-group-content sl-grid-group-header'
        )!;
        header.renderRoot.querySelector<HTMLElement>('sl-button')!.click();
        await grid.updateComplete;
        expect(dataSource.isGroupCollapsed('Group A')).to.be.true;
        expect(grid.tbody.querySelectorAll('tr[part~="group-a"]').length).to.equal(0);
      }
    );

    it.each([
      ['Group A', 2000],
      ['Group B', 6000],
      ['Group C', 10000]
    ] as const)(
      'should restore collapsed %s after its original row was virtualized',
      async (group, scrollTop) => {
        const dataSource = new ArrayListDataSource(
            Array.from({ length: 300 }, (_, index) => ({
              firstName: `Person ${index}`,
              lastName: 'Example',
              group: index < 100 ? 'Group A' : index < 200 ? 'Group B' : 'Group C'
            })),
            { groupBy: 'group' }
          ),
          wrapper = await fixture<HTMLDivElement>(html`
            <div style="height: 250px; width: 300px; overflow: auto">
              <sl-grid .dataSource=${dataSource}>
                <sl-grid-column path="firstName" sticky width="160"></sl-grid-column>
                <sl-grid-column path="lastName" width="300"></sl-grid-column>
              </sl-grid>
            </div>
          `),
          grid = wrapper.querySelector<Grid<Person>>('sl-grid')!;

        await waitForGridToRenderData(grid);
        grid.tbody.scrollLeft = 100;
        await expect.poll(() => grid.thead.scrollLeft).toBe(100);
        wrapper.scrollTop = scrollTop;
        await expect
          .poll(() => grid.renderRoot.querySelector('.sticky-group-content')?.textContent)
          .toContain(group);
        const index = dataSource.items.findIndex(
            item => item.type === 'group' && item.id === group
          ),
          header = grid.renderRoot.querySelector<GridGroupHeader>(
            '.sticky-group-content sl-grid-group-header'
          )!;
        await expect.poll(() => grid.tbody.querySelector(`tr[index="${index}"]`)).toBeNull();
        expect(grid.tbody.scrollLeft).to.equal(100);
        await userEvent.click(header.renderRoot.querySelector<HTMLElement>('sl-button')!);
        await expect.poll(() => dataSource.isGroupCollapsed(group)).toBe(true);

        await expect
          .poll(() => grid.tbody.querySelector(`tr[index="${index}"] sl-grid-group-header`))
          .toBe(header);
        expect(header.collapsed).to.be.true;
        expect(header.closest('tr')!.inert).to.be.false;
        await expect
          .poll(
            () => header.getBoundingClientRect().top - grid.thead.getBoundingClientRect().bottom
          )
          .toBeGreaterThanOrEqual(-1);
        await expect.poll(() => grid.shadowRoot!.activeElement).toBe(header);
        await expect
          .poll(
            () => header.getBoundingClientRect().bottom - wrapper.getBoundingClientRect().bottom
          )
          .toBeLessThanOrEqual(0);
        await expect.poll(() => grid.tbody.scrollLeft).toBe(100);
        await expect.poll(() => grid.thead.scrollLeft).toBe(100);

        await userEvent.click(header.renderRoot.querySelector<HTMLElement>('sl-button')!);
        await expect.poll(() => dataSource.isGroupCollapsed(group)).toBe(false);
        await expect
          .poll(() => grid.tbody.querySelector(`tr[index="${index + 1}"]`)?.textContent)
          .toContain('Person');
      }
    );

    it("should preserve each group's custom control state between its row and the sticky header", async () => {
      class GroupCounter extends LitElement {
        count = 0;

        override render(): TemplateResult {
          return html`<button
            @click=${() => {
              this.count++;
              this.requestUpdate();
            }}>
            ${this.count}
          </button>`;
        }
      }

      const dataSource = new ArrayListDataSource(
          Array.from({ length: 120 }, (_, index) => ({
            firstName: `Person ${index}`,
            lastName: 'Example',
            group: index < 60 ? 'Group A' : 'Group B'
          })),
          { groupBy: 'group' }
        ),
        wrapper = await fixture<HTMLDivElement>(html`
          <div style="height: 250px; overflow: auto">
            <sl-grid
              .dataSource=${dataSource}
              .scopedElements=${{ 'test-group-counter': GroupCounter }}
              .groupHeaderRenderer=${(item: ListDataSourceGroupItem<Person>) => html`
                <span slot="group-heading">${item.label}</span>
                <input aria-label="Group notes" />
                <test-group-counter></test-group-counter>
              `}>
              <sl-grid-column path="firstName" width="200"></sl-grid-column>
            </sl-grid>
          </div>
        `),
        grid = wrapper.querySelector<Grid<Person>>('sl-grid')!;

      await waitForGridToRenderData(grid);
      const original = grid.tbody.querySelector<GridGroupHeader>('sl-grid-group-header')!,
        input = original.querySelector('input')!,
        counter = original.querySelector<GroupCounter>('test-group-counter')!;
      input.value = 'Notes for A';
      await counter.updateComplete;
      counter.renderRoot.querySelector('button')!.click();
      await counter.updateComplete;

      wrapper.scrollTop = 100;
      await expect
        .poll(() =>
          grid.renderRoot.querySelector('.sticky-group-content input')?.getAttribute('aria-label')
        )
        .toBe('Group notes');
      expect(grid.renderRoot.querySelector('.sticky-group-content sl-grid-group-header')).to.equal(
        original
      );
      expect(grid.renderRoot.querySelector('.sticky-group-content input')).to.equal(input);
      expect(input.value).to.equal('Notes for A');
      expect(counter.count).to.equal(1);

      input.value = 'Updated notes for A';
      wrapper.scrollTop = wrapper.scrollHeight - wrapper.clientHeight;
      await expect
        .poll(() => grid.renderRoot.querySelector('.sticky-group-content')?.textContent)
        .toContain('Group B');
      const groupB = grid.renderRoot.querySelector<GridGroupHeader>(
          '.sticky-group-content sl-grid-group-header'
        )!,
        inputB = groupB.querySelector('input')!,
        counterB = groupB.querySelector<GroupCounter>('test-group-counter')!;
      expect(groupB).not.to.equal(original);
      expect(inputB.value).to.equal('');
      expect(counterB.count).to.equal(0);
      inputB.value = 'Notes for B';

      wrapper.scrollTop = 100;
      await expect
        .poll(() => grid.renderRoot.querySelector('.sticky-group-content')?.textContent)
        .toContain('Group A');
      expect(grid.renderRoot.querySelector('.sticky-group-content input')).to.equal(input);
      expect(input.value).to.equal('Updated notes for A');
      expect(counter.count).to.equal(1);

      wrapper.scrollTop = 0;
      await expect.poll(() => grid.renderRoot.querySelector('.sticky-group-content')).toBeNull();
      await expect.poll(() => grid.tbody.querySelector('sl-grid-group-header input')).toBe(input);
      expect(input.value).to.equal('Updated notes for A');
      expect(original.querySelector('test-group-counter')).to.equal(counter);
      expect(counter.renderRoot.querySelector('button')!.textContent?.trim()).to.equal('1');

      wrapper.scrollTop = wrapper.scrollHeight - wrapper.clientHeight;
      await expect
        .poll(() => grid.renderRoot.querySelector('.sticky-group-content input'))
        .toBe(inputB);
      expect(inputB.value).to.equal('Notes for B');
    });

    it('should align the sticky group header with a borderless grid body', async () => {
      const dataSource = new ArrayListDataSource(
          Array.from({ length: 60 }, (_, index) => ({
            firstName: `Person ${index}`,
            lastName: 'Example',
            group: 'Group A'
          })),
          { groupBy: 'group' }
        ),
        wrapper = await fixture<HTMLDivElement>(html`
          <div style="height: 250px; width: 300px; overflow: auto">
            <sl-grid no-border .dataSource=${dataSource}>
              <sl-grid-column path="firstName" sticky width="160"></sl-grid-column>
              <sl-grid-column path="lastName" width="300"></sl-grid-column>
            </sl-grid>
          </div>
        `),
        grid = wrapper.querySelector<Grid<Person>>('sl-grid')!;

      grid.style.setProperty('--sl-size-borderWidth-default', '2px');
      grid.style.setProperty('--sl-color-border-plain', 'black');
      await waitForGridToRenderData(grid);
      wrapper.scrollTop = 500;

      await expect.poll(() => grid.renderRoot.querySelector('.sticky-group-scroller')).toBeTruthy();

      const scroller = grid.renderRoot.querySelector<HTMLElement>('.sticky-group-scroller')!,
        content = scroller.querySelector<HTMLElement>('.sticky-group-content')!;

      expect(getComputedStyle(scroller).borderInlineStartWidth).to.equal('0px');

      expect(getComputedStyle(scroller).borderInlineEndWidth).to.equal('0px');

      expect(content.getBoundingClientRect().left).to.be.closeTo(
        grid.tbody.getBoundingClientRect().left,
        0.1
      );
    });

    it('should keep the current group below the sticky grid header after its row is virtualized', async () => {
      const dataSource = new ArrayListDataSource(
          Array.from({ length: 200 }, (_, index) => ({
            firstName: `Person ${index}`,
            lastName: 'Example',
            group: index < 100 ? 'Group A' : 'Group B'
          })),
          { groupBy: 'group' }
        ),
        wrapper = await fixture<HTMLDivElement>(html`
          <div style="height: 250px; width: 300px; overflow: auto">
            <sl-grid .dataSource=${dataSource}>
              <sl-grid-column-group header="Person">
                <sl-grid-column path="firstName" sticky width="160"></sl-grid-column>
                <sl-grid-column path="lastName" width="300"></sl-grid-column>
              </sl-grid-column-group>
            </sl-grid>
          </div>
        `),
        grid = wrapper.querySelector<Grid<Person>>('sl-grid')!;

      await waitForGridToRenderData(grid);
      grid.thead.style.insetBlockStart = '20px';
      wrapper.scrollTop = 2000;

      await expect
        .poll(() => {
          const bottom = grid.thead.getBoundingClientRect().bottom;
          return Array.from(grid.renderRoot.querySelectorAll('sl-grid-group-header')).some(
            header => {
              const rect = header.getBoundingClientRect();
              return !!header.textContent?.includes('Group A') && Math.abs(rect.top - bottom) < 2;
            }
          );
        })
        .toBe(true);

      expect(grid.thead.getBoundingClientRect().top).to.be.closeTo(
        wrapper.getBoundingClientRect().top + 20,
        1
      );
    });

    it('should push the current group out when the next group reaches it', async () => {
      const dataSource = new ArrayListDataSource(
          Array.from({ length: 200 }, (_, index) => ({
            firstName: `Person ${index}`,
            lastName: 'Example',
            group: index < 100 ? 'Group A' : 'Group B'
          })),
          { groupBy: 'group' }
        ),
        wrapper = await fixture<HTMLDivElement>(html`
          <div style="height: 250px; overflow: auto">
            <sl-grid .dataSource=${dataSource}>
              <sl-grid-column path="firstName" width="200"></sl-grid-column>
            </sl-grid>
          </div>
        `),
        grid = wrapper.querySelector<Grid<Person>>('sl-grid')!;

      await waitForGridToRenderData(grid);
      grid.style.setProperty('--sl-elevation-surface-raised-sunken', 'rgb(210, 220, 230)');
      wrapper.scrollTop = 3200;
      await expect
        .poll(() => {
          return Array.from(grid.tbody.querySelectorAll('tr[part~="group"]')).some(row =>
            row.textContent?.includes('Group B')
          );
        })
        .toBe(true);

      const next = Array.from(grid.tbody.querySelectorAll('tr[part~="group"]')).find(row =>
        row.textContent?.includes('Group B')
      )!;

      await expect.poll(() => grid.renderRoot.querySelector('.sticky-group-content')).toBeTruthy();

      // The virtualizer repositions rows once it has measured them, which can land after the row
      // first appears. Measure only once the row has stopped moving.
      let previousTop: number | undefined;
      await expect
        .poll(() => {
          const top = next.getBoundingClientRect().top,
            stable = top === previousTop;

          previousTop = top;
          return stable;
        })
        .toBe(true);

      const sticky = grid.renderRoot.querySelector<HTMLElement>('.sticky-group-content')!,
        height = sticky.getBoundingClientRect().height,
        boundary = grid.thead.getBoundingClientRect().bottom;
      wrapper.scrollTop += next.getBoundingClientRect().top - boundary - height / 2;

      await expect
        .poll(() => {
          return Math.abs(sticky.getBoundingClientRect().bottom - next.getBoundingClientRect().top);
        })
        .toBeLessThan(2);

      expect(sticky.getBoundingClientRect().top).to.be.lessThan(
        grid.thead.getBoundingClientRect().bottom
      );

      const scroller = grid.renderRoot.querySelector<HTMLElement>('.sticky-group-scroller')!,
        nextRect = next.getBoundingClientRect(),
        hit = grid.shadowRoot!.elementFromPoint(nextRect.left + 20, nextRect.top + 2);

      expect(getComputedStyle(scroller).backgroundColor).to.equal('rgba(0, 0, 0, 0)');

      expect(getComputedStyle(sticky).backgroundColor).to.equal('rgb(210, 220, 230)');

      expect(next.contains(hit)).to.be.true;

      const distance = () =>
        next.getBoundingClientRect().top - grid.thead.getBoundingClientRect().bottom;

      wrapper.scrollTop += distance();
      grid.thead.style.insetBlockStart = `${distance()}px`;
      // Layout snaps the inset to 1/64px, while the virtualizer can position rows at any fraction
      // (estimated sizes). The grid compares exact positions; a transform closes the remaining gap.
      grid.thead.style.translate = `0 ${distance()}px`;
      wrapper.dispatchEvent(new Event('scroll'));

      expect(next.getBoundingClientRect().top).to.equal(grid.thead.getBoundingClientRect().bottom);

      await expect.poll(() => grid.renderRoot.querySelector('.sticky-group-content')).toBeNull();

      expect(next.textContent).to.contain('Group B');

      expect(
        next.contains(
          grid.shadowRoot!.elementFromPoint(
            next.getBoundingClientRect().left + 20,
            next.getBoundingClientRect().top + 2
          )
        )
      ).to.be.true;

      wrapper.scrollTop += 1;
      await expect
        .poll(() => {
          const current = grid.renderRoot.querySelector<HTMLElement>('.sticky-group-content');
          return (
            current?.textContent?.includes('Group B') &&
            Math.abs(
              current.getBoundingClientRect().top - grid.thead.getBoundingClientRect().bottom
            ) < 1
          );
        })
        .toBe(true);
    });

    it('should not stick a collapsed group and should respond when it is expanded or collapsed', async () => {
      const dataSource = new ArrayListDataSource(
        Array.from({ length: 161 }, (_, index) => ({
          firstName: `Person ${index}`,
          lastName: 'Example',
          group: index < 80 ? 'Group A' : index === 80 ? 'Group B' : 'Group C'
        })),
        { groupBy: 'group' }
      );
      dataSource.collapseGroup('Group B');
      dataSource.update();

      const wrapper = await fixture<HTMLDivElement>(html`
          <div style="height: 250px; overflow: auto">
            <sl-grid .dataSource=${dataSource}>
              <sl-grid-column path="firstName" width="200"></sl-grid-column>
            </sl-grid>
          </div>
        `),
        grid = wrapper.querySelector<Grid<Person>>('sl-grid')!;

      await waitForGridToRenderData(grid);
      wrapper.scrollTop = 2600;
      await expect
        .poll(() =>
          Array.from(grid.tbody.querySelectorAll('tr[part~="group"]')).some(row =>
            row.textContent?.includes('Group B')
          )
        )
        .toBe(true);
      await expect
        .poll(() => grid.renderRoot.querySelector('.sticky-group-content')?.textContent)
        .toContain('Group A');

      const collapsedRow = Array.from(
        grid.tbody.querySelectorAll<HTMLTableRowElement>('tr[part~="group"]')
      ).find(row => row.textContent?.includes('Group B'))!;
      wrapper.scrollTop +=
        collapsedRow.getBoundingClientRect().top -
        grid.thead.getBoundingClientRect().bottom +
        collapsedRow.getBoundingClientRect().height / 2;

      await expect.poll(() => grid.renderRoot.querySelector('.sticky-group-content')).toBeNull();

      expect(collapsedRow.inert).to.be.false;

      expect(collapsedRow.querySelector('sl-grid-group-header')).to.exist;

      dataSource.expandGroup('Group B');
      dataSource.update();
      await expect
        .poll(() => grid.renderRoot.querySelector('.sticky-group-content')?.textContent)
        .toContain('Group B');

      const stickyHeader = grid.renderRoot.querySelector<GridGroupHeader>(
        '.sticky-group-content sl-grid-group-header'
      )!;
      await userEvent.click(stickyHeader.renderRoot.querySelector<HTMLElement>('sl-button')!);

      await expect.poll(() => dataSource.isGroupCollapsed('Group B')).toBe(true);

      await expect.poll(() => grid.renderRoot.querySelector('.sticky-group-content')).toBeNull();
      await expect
        .poll(() => {
          const header = collapsedRow.querySelector('sl-grid-group-header');
          return !!header && grid.shadowRoot!.activeElement === header;
        })
        .toBe(true);

      wrapper.scrollTop += collapsedRow.getBoundingClientRect().height;
      await expect
        .poll(() => grid.renderRoot.querySelector('.sticky-group-content')?.textContent)
        .toContain('Group C');
    });

    it.each(['toggle', 'action'] as const)(
      'should preserve %s focus when a group header becomes sticky and returns to its row',
      async control => {
        const dataSource = new ArrayListDataSource(
            Array.from({ length: 60 }, (_, index) => ({
              firstName: `Person ${index}`,
              lastName: 'Example',
              group: 'Group A'
            })),
            { groupBy: 'group' }
          ),
          wrapper = await fixture<HTMLDivElement>(html`
            <div style="height: 250px; overflow: auto">
              <sl-grid
                .dataSource=${dataSource}
                .groupHeaderRenderer=${(item: ListDataSourceGroupItem<Person>) => html`
                  <span slot="group-heading">${item.label}</span>
                  <button>Action</button>
                `}>
                <sl-grid-column path="firstName" width="200"></sl-grid-column>
              </sl-grid>
            </div>
          `),
          grid = wrapper.querySelector<Grid<Person>>('sl-grid')!;

        await waitForGridToRenderData(grid);
        const original = grid.tbody.querySelector<GridGroupHeader>('sl-grid-group-header')!,
          originalHeight = original.closest('tr')!.getBoundingClientRect().height;
        await original.updateComplete;
        (control === 'toggle'
          ? original.renderRoot.querySelector<HTMLElement>('sl-button')!
          : original.querySelector<HTMLButtonElement>('button')!
        ).focus();

        expect(grid.shadowRoot!.activeElement).to.equal(
          control === 'toggle' ? original : original.querySelector('button')
        );

        wrapper.scrollTop = 100;
        await expect
          .poll(() => {
            const sticky = grid.renderRoot.querySelector<GridGroupHeader>(
              '.sticky-group-content sl-grid-group-header'
            );
            return (
              sticky &&
              grid.shadowRoot!.activeElement ===
                (control === 'toggle' ? sticky : sticky.querySelector('button'))
            );
          })
          .toBe(true);
        const originalRow = grid.tbody.querySelector<HTMLTableRowElement>('tr[part~="group"]')!;

        expect(originalRow.inert).to.be.true;

        expect(originalRow).to.have.attribute('aria-hidden', 'true');

        expect(originalRow.querySelector('sl-grid-group-header')).not.to.exist;

        expect(originalRow.getBoundingClientRect().height).to.be.closeTo(originalHeight, 1);

        wrapper.scrollTop = 0;
        await expect
          .poll(() => {
            const restored = originalRow.querySelector('sl-grid-group-header');
            return (
              restored &&
              grid.shadowRoot!.activeElement ===
                (control === 'toggle' ? restored : restored.querySelector('button'))
            );
          })
          .toBe(true);

        expect(originalRow.inert).to.be.false;
      }
    );

    it('should keep the group visible while its rows are loading', async () => {
      const request = Promise.withResolvers<{ items: Person[]; totalItems: number }>(),
        dataSource = new FetchListDataSource<Person>({
          groups: [{ id: 'A', label: 'Group A', size: 100, collapsed: false }],
          pageSize: 20,
          fetchPage: () => request.promise
        }),
        wrapper = await fixture<HTMLDivElement>(html`
          <div style="height: 250px; overflow: auto">
            <sl-grid .dataSource=${dataSource}>
              <sl-grid-column path="firstName" width="200"></sl-grid-column>
            </sl-grid>
          </div>
        `),
        grid = wrapper.querySelector<Grid<Person>>('sl-grid')!;

      await waitForGridToRenderData(grid);
      wrapper.scrollTop = 1500;
      await expect
        .poll(() => {
          return grid.renderRoot
            .querySelector('.sticky-group-content')
            ?.textContent?.includes('Group A');
        })
        .toBe(true);
    });

    it('should respond to a scroll container inside a shadow root', async () => {
      const host = await fixture<HTMLDivElement>(html`<div></div>`),
        root = host.attachShadow({ mode: 'open' }),
        dataSource = new ArrayListDataSource(
          Array.from({ length: 60 }, (_, index) => ({
            firstName: `Person ${index}`,
            lastName: 'Example',
            group: 'Group A'
          })),
          { groupBy: 'group' }
        );
      render(
        html`
          <div style="height: 250px; overflow: auto">
            <sl-grid .dataSource=${dataSource}>
              <sl-grid-column path="firstName" width="200"></sl-grid-column>
            </sl-grid>
          </div>
        `,
        root
      );
      const wrapper = root.querySelector('div')!,
        grid = root.querySelector<Grid<Person>>('sl-grid')!;
      await waitForGridToRenderData(grid);
      wrapper.scrollTop = 1000;
      await expect
        .poll(() => {
          return grid.renderRoot
            .querySelector('.sticky-group-content')
            ?.textContent?.includes('Group A');
        })
        .toBe(true);
    });

    it('should keep sticky group controls usable while scrolling horizontally', async () => {
      const dataSource = new ArrayListDataSource(
          Array.from({ length: 100 }, (_, index) => ({
            firstName: `Person ${index}`,
            lastName: 'Example',
            group: 'Group A'
          })),
          { groupBy: 'group', selects: 'multiple' }
        ),
        action = spy(),
        wrapper = await fixture<HTMLDivElement>(html`
          <div style="height: 250px; width: 300px; overflow: auto">
            <sl-grid
              .dataSource=${dataSource}
              .groupHeaderRenderer=${(item: ListDataSourceGroupItem<Person>) => html`
                <span slot="group-heading">${item.label}</span>
                <button @click=${action}>Action</button>
              `}>
              <sl-grid-selection-column sticky></sl-grid-selection-column>
              <sl-grid-column path="firstName" sticky width="160"></sl-grid-column>
              <sl-grid-column path="lastName" width="300"></sl-grid-column>
            </sl-grid>
          </div>
        `),
        grid = wrapper.querySelector<Grid<Person>>('sl-grid')!;

      await waitForGridToRenderData(grid);
      wrapper.scrollTop = 1500;

      await expect.poll(() => grid.renderRoot.querySelector('.sticky-group-content')).toBeTruthy();
      grid.tbody.scrollLeft = 100;

      const header = grid.renderRoot.querySelector<GridGroupHeader>(
          '.sticky-group-content sl-grid-group-header'
        )!,
        heading = header.renderRoot.querySelector<HTMLElement>('[part="group-heading-wrapper"]')!,
        actionButton = header.querySelector<HTMLButtonElement>('button')!;
      await expect
        .poll(() => {
          return Math.abs(
            heading.getBoundingClientRect().left - grid.tbody.getBoundingClientRect().left
          );
        })
        .toBeLessThan(2);
      await userEvent.click(actionButton);

      expect(action).to.have.been.calledOnce;

      const checkbox = header.renderRoot.querySelector<Checkbox>('sl-checkbox')!;
      await userEvent.click(checkbox);

      await expect.poll(() => dataSource.selected).toBe(100);

      const toggle = header.renderRoot.querySelector<HTMLElement>('sl-button')!;
      await userEvent.click(toggle);

      await expect.poll(() => dataSource.isGroupCollapsed('Group A')).toBe(true);
    });

    it('should make the group header follow the sticky start columns', async () => {
      const dataSource = new ArrayListDataSource(
          [
            { firstName: 'John', lastName: 'Doe', group: 'Netherlands' },
            { firstName: 'Jane', lastName: 'Smith', group: 'Netherlands' }
          ],
          { groupBy: 'group' }
        ),
        groupHeaderRenderer = (item: ListDataSourceGroupItem<Person>) => {
          return html`
            <span slot="group-heading">${item.label} (${item.count})</span>
            <button type="button">Add student</button>
          `;
        };

      el = await fixture(html`
        <sl-grid
          style="inline-size: 250px;"
          .dataSource=${dataSource}
          .groupHeaderRenderer=${groupHeaderRenderer}>
          <sl-grid-column path="firstName" sticky width="120"></sl-grid-column>
          <sl-grid-column path="lastName" sticky width="220"></sl-grid-column>
          <sl-grid-column path="email" width="300"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);
      await el.updateComplete;

      const actionButton = el.renderRoot.querySelector<HTMLButtonElement>(
          'tbody tr[part~="group"] sl-grid-group-header button'
        ),
        groupCell = el.renderRoot.querySelector<HTMLTableCellElement>(
          'tbody tr[part~="group"] td[part~="group-header"]'
        ),
        groupHeader = el.renderRoot.querySelector<GridGroupHeader>(
          'tbody tr[part~="group"] sl-grid-group-header'
        ),
        actions = groupHeader?.renderRoot.querySelector<HTMLElement>('[part="actions"]'),
        headingWrapper = groupHeader?.renderRoot.querySelector<HTMLElement>(
          '[part="group-heading-wrapper"]'
        ),
        stickyCell = el.renderRoot.querySelector<HTMLTableCellElement>(
          'tbody tr:not([part~="group"]) td.sticky-start-first'
        ),
        tbody = el.renderRoot.querySelector<HTMLTableSectionElement>('tbody')!;

      expect(actionButton).to.exist;

      expect(groupHeader).to.exist;

      expect(groupCell).to.exist;

      expect(headingWrapper).to.exist;

      expect(actions).to.exist;

      expect(stickyCell).to.exist;

      expect(groupHeader).to.have.class('group-sticky-start-last');

      expect(
        groupHeader?.style.getPropertyValue('--sl-grid-group-header-sticky-inline-size')
      ).to.equal('340px');

      expect(getComputedStyle(headingWrapper!).position).to.equal('sticky');

      expect(getComputedStyle(headingWrapper!, '::after').content).to.equal('none');

      expect(getComputedStyle(actions!).position).to.equal('sticky');

      // The grid width (resize observer) and row width (after the first range is measured) arrive
      // asynchronously. Until both have, the body cannot scroll and `scrollLeft` stays at 0.
      await expect.poll(() => tbody.clientWidth).toBeLessThan(250);
      await expect.poll(() => tbody.scrollWidth).toBe(640);

      tbody.scrollLeft = 150;
      tbody.dispatchEvent(new Event('scroll'));

      expect(getComputedStyle(headingWrapper!, '::after').content).to.equal('""');

      expect(Math.round(groupCell!.getBoundingClientRect().width)).to.equal(640);

      expect(Math.round(groupHeader!.getBoundingClientRect().left)).to.equal(
        Math.round(groupCell!.getBoundingClientRect().left)
      );

      expect(Math.round(headingWrapper!.getBoundingClientRect().left)).to.equal(
        Math.round(stickyCell!.getBoundingClientRect().left)
      );

      expect(Math.round(actionButton!.getBoundingClientRect().right)).to.be.closeTo(
        Math.round(tbody.getBoundingClientRect().right - 12),
        1
      );
    });

    it('should count hidden columns in aria-colcount and column indices', async () => {
      el = await fixture(html`
        <sl-grid .items=${[{ firstName: 'John', lastName: 'Doe', email: 'j@d.nl' }]}>
          <sl-grid-column .hidden=${true} path="firstName"></sl-grid-column>
          <sl-grid-column path="lastName"></sl-grid-column>
          <sl-grid-column path="email"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);

      const cells = Array.from(el.renderRoot.querySelectorAll('tbody tr td'));

      expect(el.renderRoot.querySelector('table')).to.have.attribute('aria-colcount', '3');

      expect(cells.map(cell => cell.getAttribute('aria-colindex'))).to.deep.equal(['1', '2', '3']);
    });

    it('should use the sticky order from the last visible sticky start column', async () => {
      const dataSource = new ArrayListDataSource(
        [{ firstName: 'John', lastName: 'Doe', group: 'Netherlands' }],
        { groupBy: 'group' }
      );

      el = await fixture(html`
        <sl-grid style="inline-size: 250px;" .dataSource=${dataSource}>
          <sl-grid-column .hidden=${true} path="firstName" sticky width="120"></sl-grid-column>
          <sl-grid-column path="lastName" sticky width="220"></sl-grid-column>
          <sl-grid-column path="email" width="300"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);
      await el.updateComplete;

      const groupHeader = el.renderRoot.querySelector<GridGroupHeader>(
          'tbody tr[part~="group"] sl-grid-group-header'
        ),
        stickyCell = el.renderRoot.querySelector<HTMLTableCellElement>(
          'tbody tr:not([part~="group"]) td.sticky-start-last'
        );

      expect(stickyCell).to.exist;

      expect(groupHeader).to.have.class('group-sticky-start-last');

      expect(groupHeader).not.to.have.class('sticky-start-last');
    });

    it('should use the same width fallback for group headers and sticky offsets', async () => {
      const dataSource = new ArrayListDataSource(
        [{ firstName: 'John', lastName: 'Doe', group: 'Netherlands' }],
        { groupBy: 'group' }
      );

      el = await fixture(html`
        <sl-grid style="inline-size: 250px;" .dataSource=${dataSource}>
          <sl-grid-column path="firstName" sticky width="0"></sl-grid-column>
          <sl-grid-column path="lastName" sticky width="0"></sl-grid-column>
          <sl-grid-column path="email" width="300"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);
      await el.updateComplete;

      const groupHeader = el.renderRoot.querySelector<GridGroupHeader>(
          'tbody tr[part~="group"] sl-grid-group-header'
        ),
        stickyCell = el.renderRoot.querySelector<HTMLTableCellElement>(
          'tbody tr:not([part~="group"]) td.sticky-start-first'
        ),
        stickyBoundaryCell = el.renderRoot.querySelector<HTMLTableCellElement>(
          'tbody tr:not([part~="group"]) td.sticky-start-last'
        );

      expect(stickyCell).to.exist;

      expect(stickyBoundaryCell).to.exist;

      expect(
        groupHeader?.style.getPropertyValue('--sl-grid-group-header-sticky-inline-size')
      ).to.equal('200px');

      expect(Math.round(stickyCell!.getBoundingClientRect().width)).to.equal(100);

      expect(getComputedStyle(stickyBoundaryCell!).insetInlineStart).to.equal('100px');
    });

    it('should use group-specific sticky classes for group headers', async () => {
      const dataSource = new ArrayListDataSource(
        [{ firstName: 'John', lastName: 'Doe', group: 'Netherlands' }],
        { groupBy: 'group' }
      );

      el = await fixture(html`
        <sl-grid style="inline-size: 250px;" .dataSource=${dataSource}>
          <sl-grid-column path="firstName" sticky width="120"></sl-grid-column>
          <sl-grid-column path="lastName" sticky width="220"></sl-grid-column>
          <sl-grid-column .hidden=${true} path="email" sticky width="180"></sl-grid-column>
          <sl-grid-column path="email" width="300"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);
      await el.updateComplete;

      const groupHeader = el.renderRoot.querySelector<GridGroupHeader>(
        'tbody tr[part~="group"] sl-grid-group-header'
      );

      expect(groupHeader).to.have.class('group-sticky-start-last');

      expect(groupHeader).not.to.have.class('sticky-start-last');
    });

    it('should keep the last collapsed group row the same height as the other group rows', async () => {
      const dataSource = new ArrayListDataSource(
        [
          { firstName: 'John', lastName: 'Doe', group: 'A' },
          { firstName: 'Jane', lastName: 'Smith', group: 'B' }
        ],
        { groupBy: 'group' }
      );

      dataSource.collapseGroup('A');
      dataSource.collapseGroup('B');

      el = await fixture(html`
        <sl-grid .dataSource=${dataSource}>
          <sl-grid-column path="firstName" sticky width="100"></sl-grid-column>
          <sl-grid-column path="lastName" sticky width="100"></sl-grid-column>
          <sl-grid-column path="email" width="300"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);
      await el.updateComplete;

      const groupRows = Array.from(
        el.renderRoot.querySelectorAll<HTMLTableRowElement>('tbody tr[part~="group"]')
      );

      expect(groupRows).to.have.lengthOf(2);

      expect(
        getComputedStyle(groupRows[1].querySelector('td')!).getPropertyValue(
          'border-block-end-color'
        )
      ).to.equal('rgba(0, 0, 0, 0)');

      expect(groupRows.map(row => row.getBoundingClientRect().height)).to.deep.equal([
        groupRows[0].getBoundingClientRect().height,
        groupRows[0].getBoundingClientRect().height
      ]);
    });

    it('should keep the sticky horizontal scrollbar below the last row', async () => {
      const dataSource = new ArrayListDataSource(
        [{ firstName: 'John', lastName: 'Doe', group: 'A' }],
        { groupBy: 'group' }
      );
      dataSource.collapseGroup('A');

      el = await fixture(html`
        <sl-grid style="inline-size: 250px;" .dataSource=${dataSource}>
          <sl-grid-column path="firstName" width="200"></sl-grid-column>
          <sl-grid-column path="lastName" width="200"></sl-grid-column>
        </sl-grid>
      `);

      await waitForGridToRenderData(el);
      await el.updateComplete;

      const tfoot = el.renderRoot.querySelector<HTMLTableSectionElement>('tfoot'),
        row = el.renderRoot.querySelector<HTMLTableRowElement>('tbody tr[part~="group"]');

      expect(tfoot).to.exist;

      expect(row).to.exist;

      expect(
        getComputedStyle(row!.querySelector('td')!).getPropertyValue('border-block-end-color')
      ).not.to.equal('rgba(0, 0, 0, 0)');

      expect(Math.ceil(tfoot!.getBoundingClientRect().top)).to.be.at.least(
        Math.floor(row!.getBoundingClientRect().bottom)
      );
    });
  });
});
