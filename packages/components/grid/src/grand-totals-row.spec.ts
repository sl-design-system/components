import { configureLocalization } from '@lit/localize';
import { type Button } from '@sl-design-system/button';
import { Checkbox } from '@sl-design-system/checkbox';
import { ArrayListDataSource, FetchListDataSource } from '@sl-design-system/data-source';
import { templates as italianTemplates } from '@sl-design-system/locales/it.js';
import { templates as polishTemplates } from '@sl-design-system/locales/pl.js';
import { type MenuButton } from '@sl-design-system/menu';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type GridColumn } from './column.js';
import { type Grid } from './grid.js';
import './register.js';

interface Student {
  name: string;
  grade: number;
  present: boolean;
}

const students: Student[] = [
  { name: 'Ann', grade: 6, present: true },
  { name: 'Ben', grade: 8, present: true },
  { name: 'Cleo', grade: 4, present: false },
  { name: 'Dan', grade: 7, present: true },
  { name: 'Eve', grade: 5, present: false }
];

const { setLocale } = configureLocalization({
  sourceLocale: 'en',
  targetLocales: ['it', 'pl'],
  loadLocale: locale =>
    Promise.resolve({ templates: locale === 'it' ? italianTemplates : polishTemplates })
});

const wait = async (el: Grid): Promise<void> => {
  await el.updateComplete;
  await new Promise(resolve => setTimeout(resolve, 150));
  await el.updateComplete;
};

describe('sl-grid grand totals row', () => {
  let el: Grid<Student>;

  const getCells = (selector = 'tr[part~="grand-totals-row"]'): string[] =>
    Array.from(el.renderRoot.querySelectorAll(`${selector} td`)).map(cell => {
      // The text of the format menu is not part of the total
      const clone = cell.cloneNode(true) as HTMLElement;

      cell.querySelectorAll('.grand-totals-average').forEach((average, index) => {
        const visible = average.querySelector(
            average.hasAttribute('data-abbreviated')
              ? '.grand-totals-average-short'
              : '.grand-totals-average-full'
          ),
          cloneAverage = clone.querySelectorAll('.grand-totals-average')[index];

        cloneAverage?.replaceWith(document.createTextNode(visible?.textContent ?? ''));
      });
      clone.querySelectorAll('sl-menu-button').forEach(menu => menu.remove());
      clone
        .querySelectorAll('sl-infotip, .grand-totals-summary-label')
        .forEach(node => node.remove());
      clone.querySelectorAll('.visually-hidden').forEach(text => text.remove());

      return clone.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    });

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column
            path="name"
            grand-totals-type="text"
            grand-totals-label="students"></sl-grid-column>
          <sl-grid-column path="grade" grand-totals-type="number"></sl-grid-column>
          <sl-grid-column path="present" grand-totals-type="boolean"></sl-grid-column>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);
    });

    it('should render the grand totals row in the footer by default', () => {
      expect(el.renderRoot.querySelector('tfoot tr[part~="grand-totals-row"]')).to.exist;
      expect(el.renderRoot.querySelector('thead tr[part~="grand-totals-row"]')).not.to.exist;
    });

    it('should number the header, body and footer rows in table order', () => {
      const rows = el.renderRoot.querySelectorAll('tr[role="row"]');

      expect(el.table.getAttribute('aria-rowcount')).to.equal('7');
      expect(Array.from(rows, row => row.getAttribute('aria-rowindex'))).to.deep.equal([
        '1',
        '2',
        '3',
        '4',
        '5',
        '6',
        '7'
      ]);
    });

    it('should number top totals between the header and body rows', async () => {
      el.grandTotalsPosition = 'top';
      await wait(el);

      const rows = el.renderRoot.querySelectorAll('tr[role="row"]');

      expect(el.table.getAttribute('aria-rowcount')).to.equal('7');
      expect(el.thead.querySelector('tr[part~="grand-totals-row"]')).to.have.attribute(
        'aria-rowindex',
        '2'
      );
      expect(Array.from(rows, row => row.getAttribute('aria-rowindex'))).to.deep.equal([
        '1',
        '2',
        '3',
        '4',
        '5',
        '6',
        '7'
      ]);
    });

    it('should count the header and totals when there are no data rows', async () => {
      el.items = [];
      await wait(el);

      expect(el.table.getAttribute('aria-rowcount')).to.equal('2');
      expect(el.tfoot.querySelector('tr[part~="grand-totals-row"]')).to.have.attribute(
        'aria-rowindex',
        '2'
      );
    });

    it('should show the totals per column type', () => {
      expect(getCells()).to.deep.equal(['5 students', '30', '3 / 5']);
    });

    describe('row numbering', () => {
      it('should count grouped and filter header rows before the body and totals', async () => {
        el = await fixture(html`
          <sl-grid .items=${students}>
            <sl-grid-column-group header="Student">
              <sl-grid-filter-column path="name" grand-totals-type="text"></sl-grid-filter-column>
              <sl-grid-column path="grade" grand-totals-type="number"></sl-grid-column>
            </sl-grid-column-group>
          </sl-grid>
        `);
        await wait(el);

        const rows = el.renderRoot.querySelectorAll('tr[role="row"]');

        expect(el.table.getAttribute('aria-rowcount')).to.equal('9');
        expect(Array.from(rows, row => row.getAttribute('aria-rowindex'))).to.deep.equal([
          '1',
          '2',
          '3',
          '4',
          '5',
          '6',
          '7',
          '8',
          '9'
        ]);
      });

      it('should use the logical row count and positions for virtualized rows', async () => {
        const scroller = await fixture<HTMLDivElement>(html`
          <div style="block-size: 220px; overflow: auto">
            <sl-grid
              .items=${Array.from({ length: 100 }, (_, index) => ({
                name: `Student ${index}`
              }))}>
              <sl-grid-column path="name" grand-totals-type="text"></sl-grid-column>
            </sl-grid>
          </div>
        `);
        el = scroller.querySelector<Grid<Student>>('sl-grid')!;
        await wait(el);
        scroller.scrollTop = 1000;
        await expect
          .poll(() =>
            Math.max(
              ...Array.from(el.tbody.querySelectorAll('tr'), row =>
                Number(row.getAttribute('index'))
              )
            )
          )
          .toBeGreaterThan(20);

        const rows = Array.from(el.tbody.querySelectorAll('tr'));

        expect(el.table.getAttribute('aria-rowcount')).to.equal('102');
        expect(el.tfoot.querySelector('tr[part~="grand-totals-row"]')).to.have.attribute(
          'aria-rowindex',
          '102'
        );
        rows.forEach(row =>
          expect(Number(row.getAttribute('aria-rowindex'))).to.equal(
            Number(row.getAttribute('index')) + 2
          )
        );
      });

      it('should exclude the horizontal scrollbar from the table row count', async () => {
        el = await fixture(html`
          <sl-grid style="inline-size: 200px" .items=${students}>
            <sl-grid-column path="name" width="200" grand-totals-type="text"></sl-grid-column>
            <sl-grid-column path="grade" width="200"></sl-grid-column>
          </sl-grid>
        `);
        await wait(el);

        expect(el.tfoot.querySelector('tr.scrollbar')).to.exist;
        expect(el.table.getAttribute('aria-rowcount')).to.equal('7');
        expect(el.tfoot.querySelector('tr.scrollbar')).to.have.attribute('role', 'presentation');
        expect(el.tfoot.querySelector('tr.scrollbar td')).to.have.attribute('role', 'presentation');
      });
    });

    it('should have a grand totals part on each cell', () => {
      const cells = el.renderRoot.querySelectorAll('tr[part~="grand-totals-row"] td');

      expect(cells).to.have.length(3);
      cells.forEach(cell => expect(cell.getAttribute('part')).to.contain('grand-totals'));
    });

    it('should link each cell to its column header', () => {
      const header = el.renderRoot.querySelector('th')!,
        cell = el.renderRoot.querySelector('tr[part~="grand-totals-row"] td')!;

      expect(cell.getAttribute('headers')).to.equal(header.id);
    });

    it('should place the grand totals row at the top when grand-totals-position is top', async () => {
      el.grandTotalsPosition = 'top';
      await wait(el);

      expect(el.renderRoot.querySelector('thead tr[part~="grand-totals-row"]')).to.exist;
      expect(el.renderRoot.querySelector('tfoot tr[part~="grand-totals-row"]')).not.to.exist;
    });

    it('should show the totals when the position is top', async () => {
      el.grandTotalsPosition = 'top';
      await wait(el);

      expect(getCells()).to.deep.equal(['5 students', '30', '3 / 5']);
    });

    it('should use the sunken surface as background', () => {
      const cell = el.renderRoot.querySelector('tr[part~="grand-totals-row"] td')!;

      expect(getComputedStyle(cell).backgroundColor).not.to.equal('rgba(0, 0, 0, 0)');
    });
  });

  describe('focus visibility', () => {
    type FocusControl = 'button' | 'sl-button' | 'checkbox';

    const renderGrid = (
      scrolling: 'grid' | 'ancestor' | 'page',
      control: FocusControl = 'button'
    ) => html`
      <div
        style=${
          scrolling === 'ancestor'
            ? 'height: 220px; overflow-y: auto'
            : scrolling === 'page'
              ? 'margin-top: calc(100vh - 220px)'
              : ''
        }>
        <sl-grid
          style=${scrolling === 'grid' ? 'height: 220px; overflow-y: auto' : ''}
          .items=${Array.from({ length: 30 }, (_, index) => ({
            name: `Student ${index}`,
            grade: index
          }))}>
          <sl-grid-column
            path="name"
            grand-totals-type="text"
            .renderer=${({ name }: Student) =>
              control === 'checkbox'
                ? html`<sl-checkbox aria-label=${name}></sl-checkbox>`
                : control === 'sl-button'
                  ? html`<sl-button>${name}</sl-button>`
                  : html`<button>${name}</button>`}
            .scopedElements=${control === 'checkbox' ? { 'sl-checkbox': Checkbox } : undefined}>
          </sl-grid-column>
        </sl-grid>
      </div>
    `;

    const focusUnderFooter = async (
      container: HTMLElement,
      scrolling: 'grid' | 'ancestor' | 'page',
      controlKind: FocusControl = 'button',
      tallFooter = false
    ): Promise<HTMLElement> => {
      el = container.querySelector<Grid<Student>>('sl-grid')!;
      await wait(el);
      await expect.poll(() => getComputedStyle(el.table).visibility).to.equal('visible');

      if (tallFooter) {
        el.tfoot.querySelector<HTMLElement>('td')!.style.minBlockSize = '100px';
      }

      const scroller =
          scrolling === 'grid'
            ? el
            : scrolling === 'ancestor'
              ? container
              : document.scrollingElement!,
        selector =
          controlKind === 'checkbox'
            ? 'sl-checkbox'
            : controlKind === 'sl-button'
              ? 'sl-button'
              : 'button',
        rows = el.tbody.querySelectorAll('tr'),
        control = rows[6].querySelector<HTMLElement>(selector)!,
        footer = el.tfoot;

      rows[5].querySelector<HTMLElement>(selector)!.focus();
      scroller.scrollTop +=
        control.getBoundingClientRect().top - footer.getBoundingClientRect().top - 5;
      expect(control.getBoundingClientRect().top).to.be.greaterThan(
        footer.getBoundingClientRect().top
      );
      expect(control.getBoundingClientRect().bottom).to.be.lessThan(
        footer.getBoundingClientRect().bottom
      );
      await userEvent.tab();
      expect(control).to.match(':focus-within');

      return control;
    };

    it('should reveal a focused control behind totals in a scrollable grid', async () => {
      const container = await fixture<HTMLElement>(renderGrid('grid')),
        control = await focusUnderFooter(container, 'grid');

      await expect
        .poll(() => control.getBoundingClientRect().bottom)
        .to.be.lessThanOrEqual(el.tfoot.getBoundingClientRect().top);
    });

    it('should reveal a focused checkbox behind totals', async () => {
      const container = await fixture<HTMLElement>(renderGrid('grid', 'checkbox')),
        control = await focusUnderFooter(container, 'grid', 'checkbox');

      await expect
        .poll(() => control.getBoundingClientRect().bottom)
        .to.be.lessThanOrEqual(el.tfoot.getBoundingClientRect().top);
    });

    it('should reveal a focused control behind totals in a scrollable ancestor', async () => {
      const container = await fixture<HTMLElement>(renderGrid('ancestor', 'sl-button')),
        control = await focusUnderFooter(container, 'ancestor', 'sl-button'),
        focused = control.shadowRoot!.activeElement!;

      await expect
        .poll(() => focused.getBoundingClientRect().bottom)
        .to.be.lessThanOrEqual(el.tfoot.getBoundingClientRect().top);
    });

    it('should reveal a focused control behind totals when the page scrolls', async () => {
      const container = await fixture<HTMLElement>(renderGrid('page')),
        control = await focusUnderFooter(container, 'page');

      await expect
        .poll(() => control.getBoundingClientRect().bottom)
        .to.be.lessThanOrEqual(el.tfoot.getBoundingClientRect().top);
    });

    it('should account for a taller totals row', async () => {
      const container = await fixture<HTMLElement>(renderGrid('grid')),
        control = await focusUnderFooter(container, 'grid', 'button', true);

      expect(el.tfoot.getBoundingClientRect().height).to.be.greaterThan(90);
      await expect
        .poll(() => control.getBoundingClientRect().bottom)
        .to.be.lessThanOrEqual(el.tfoot.getBoundingClientRect().top);
    });
  });

  describe('format menu', () => {
    const menus = (): HTMLElement[] =>
      Array.from(
        el.renderRoot.querySelectorAll<HTMLElement>('tr[part~="grand-totals-row"] sl-menu-button')
      );

    it('should not show a format menu by default', async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="name" grand-totals-type="text"></sl-grid-column>
          <sl-grid-column path="present" grand-totals-type="boolean"></sl-grid-column>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);

      expect(menus()).to.have.length(0);
    });

    it('should not show a menu without boolean totals', async () => {
      el = await fixture(html`
        <sl-grid grand-totals-menu>
          <sl-grid-column path="name" grand-totals-type="text"></sl-grid-column>
          <sl-grid-column path="grade" grand-totals-type="number"></sl-grid-column>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);

      expect(menus()).to.have.length(0);
    });

    it('should show one menu in the first data column when enabled', async () => {
      el = await fixture(html`
        <sl-grid grand-totals-menu>
          <sl-grid-selection-column></sl-grid-selection-column>
          <sl-grid-column path="name" grand-totals-type="text"></sl-grid-column>
          <sl-grid-column path="present" grand-totals-type="boolean"></sl-grid-column>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);

      expect(menus()).to.have.length(1);
      expect(
        el.renderRoot.querySelector('tr[part~="grand-totals-row"] td:nth-child(2) sl-menu-button')
      ).to.exist;
    });

    it('should show a summary label in the first data column without a total', async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="name" grand-totals-type="text"></sl-grid-column>
          <sl-grid-column path="grade"></sl-grid-column>
          <sl-grid-column path="present" grand-totals-type="boolean"></sl-grid-column>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);

      expect(
        el.renderRoot.querySelector('.grand-totals-summary-label')?.textContent?.trim()
      ).to.equal('Summary:');
      expect(menus()).to.have.length(0);
    });
  });

  describe('without grand totals', () => {
    it('should not render a grand totals row when no column has a grand totals configured', async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="name"></sl-grid-column>
          <sl-grid-column path="grade"></sl-grid-column>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);

      expect(el.renderRoot.querySelector('tr[part~="grand-totals-row"]')).not.to.exist;
    });

    it('should show a dash in columns without grand totals', async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="name" grand-totals-type="text"></sl-grid-column>
          <sl-grid-column path="grade"></sl-grid-column>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);

      expect(getCells()).to.deep.equal(['5', '-']);
    });

    it('should announce unavailable totals instead of the visible dash', async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="name" grand-totals-type="text"></sl-grid-column>
          <sl-grid-column path="grade"></sl-grid-column>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);

      const cells = el.renderRoot.querySelectorAll('tr[part~="grand-totals-row"] td'),
        dash = cells[1].querySelector('[aria-hidden="true"]'),
        text = cells[1].querySelector<HTMLElement>('.visually-hidden')!;

      expect(dash?.textContent).to.equal('-');
      expect(text.textContent).to.equal('Not applicable');
      expect(getComputedStyle(text).clipPath).to.equal('inset(50%)');
      expect(cells[0].querySelector('.visually-hidden')).not.to.exist;
    });

    it('should preserve a custom dash as provided', async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="name" .grandTotals=${'-'}></sl-grid-column>
          <sl-grid-column path="grade" grand-totals-type="number"></sl-grid-column>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);

      const cell = el.renderRoot.querySelector('tr[part~="grand-totals-row"] td')!;

      expect(cell.querySelector('.grand-totals-summary-value')?.textContent?.trim()).to.equal('-');
      expect(cell.querySelector('[aria-hidden="true"]')).not.to.exist;
      expect(cell.querySelector('.visually-hidden')).not.to.exist;
    });
  });

  describe('property changes after render', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="name"></sl-grid-column>
          <sl-grid-column path="grade" grand-totals-type="number"></sl-grid-column>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);
    });

    it('should update the row when custom content is set later', async () => {
      const column = el.querySelector('sl-grid-column')!;

      column.grandTotals = '5 students';
      await wait(el);

      expect(getCells()).to.deep.equal(['5 students', '30']);

      column.grandTotals = '6 students';
      await wait(el);

      expect(getCells()).to.deep.equal(['6 students', '30']);
    });

    it('should render the row when the first grand totals property is set later', async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="name"></sl-grid-column>
          <sl-grid-column path="grade"></sl-grid-column>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);

      expect(el.renderRoot.querySelector('tr[part~="grand-totals-row"]')).not.to.exist;

      el.querySelectorAll('sl-grid-column')[1].grandTotalsType = 'number';
      await wait(el);

      expect(getCells()).to.deep.equal(['', '30']);
    });

    it('should update the row when the type or format changes', async () => {
      const column = el.querySelectorAll('sl-grid-column')[1];

      column.grandTotalsFormat = 'average';
      await wait(el);

      expect(getCells()[0]).to.equal('');
      expect(getCells()[1]).to.match(/^(average|avg\.)\s*6/);
    });

    it('should update sum and average precision independently', async () => {
      el.items = [
        { name: 'Ann', grade: 12.34, present: true },
        { name: 'Ben', grade: 5.67, present: false }
      ];
      const column = el.querySelectorAll('sl-grid-column')[1];
      await wait(el);

      expect(getCells()[1]).to.equal('18.01');

      column.grandTotalsSumFractionDigits = 0;
      await wait(el);

      expect(getCells()[1]).to.equal('18');

      el.items = [
        { name: 'Ann', grade: 12.35, present: true },
        { name: 'Ben', grade: 5.67, present: false }
      ];
      column.grandTotalsFormat = 'average';
      await wait(el);

      expect(getCells()[1]).to.match(/^(average|avg\.)\s*9$/);

      column.grandTotalsAverageFractionDigits = 2;
      await wait(el);

      expect(getCells()[1]).to.match(/^(average|avg\.)\s*9\.01$/);
    });
  });

  describe('number formatting locale', () => {
    it('should format data cells and grand totals independently', async () => {
      el = await fixture(html`
        <sl-grid locale="en-US" .items=${[{ grade: 12.35 }, { grade: 5.67 }]}>
          <sl-grid-column
            path="grade"
            type="number"
            locale="en-US"
            grand-totals-type="number"
            grand-totals-format="average"
            grand-totals-average-fraction-digits="2"
            .formatOptions=${{ maximumFractionDigits: 2 }}></sl-grid-column>
        </sl-grid>
      `);
      await wait(el);

      expect(
        Array.from(el.renderRoot.querySelectorAll('tbody td'), cell => cell.textContent?.trim())
      ).to.deep.equal(['12.35', '5.67']);
      expect(getCells()[0]).to.match(/^(average|avg\.)\s*9\.01$/);

      el.querySelector('sl-grid-column')!.formatOptions = { maximumFractionDigits: 1 };
      await wait(el);

      expect(
        Array.from(el.renderRoot.querySelectorAll('tbody td'), cell => cell.textContent?.trim())
      ).to.deep.equal(['12.4', '5.7']);
      expect(getCells()[0]).to.match(/^(average|avg\.)\s*9\.01$/);
    });

    it('should update existing totals when the document language changes', async () => {
      const originalLanguage = document.documentElement.lang;

      try {
        document.documentElement.lang = 'en';
        await new Promise(resolve => setTimeout(resolve));
        el = await fixture(html`
          <sl-grid .items=${[{ grade: 1.5 }, { grade: 2 }]}>
            <sl-grid-column path="grade" grand-totals-type="number"></sl-grid-column>
            <sl-grid-column
              path="grade"
              grand-totals-type="number"
              grand-totals-format="average"></sl-grid-column>
          </sl-grid>
        `);
        await wait(el);

        expect(getCells()).to.deep.equal(['3.5', 'average 1.8']);

        document.documentElement.lang = 'nl';

        await expect.poll(() => getCells()).to.deep.equal(['3,5', 'average 1,8']);
      } finally {
        document.documentElement.lang = originalLanguage;
        await new Promise(resolve => setTimeout(resolve));
      }
    });

    it('should use the grid locale override instead of the document language', async () => {
      const originalLanguage = document.documentElement.lang;

      try {
        document.documentElement.lang = 'en';
        await new Promise(resolve => setTimeout(resolve));
        el = await fixture(html`
          <sl-grid locale="nl" .items=${[{ grade: 1.5 }, { grade: 2 }]}>
            <sl-grid-column path="grade" grand-totals-type="number"></sl-grid-column>
          </sl-grid>
        `);
        await wait(el);

        expect(getCells()).to.deep.equal(['3,5']);

        document.documentElement.lang = 'en-GB';
        await new Promise(resolve => setTimeout(resolve));
        await el.updateComplete;

        expect(getCells()).to.deep.equal(['3,5']);

        el.locale = 'en';
        await el.updateComplete;

        expect(getCells()).to.deep.equal(['3.5']);
      } finally {
        document.documentElement.lang = originalLanguage;
        await new Promise(resolve => setTimeout(resolve));
      }
    });
  });

  describe('adaptive average label', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid style="width: 240px" .items=${students}>
          <sl-grid-column
            width="40"
            path="grade"
            grand-totals-type="number"
            grand-totals-format="average"></sl-grid-column>
        </sl-grid>
      `);
      await wait(el);
    });

    it('should use the full word when it fits and abbreviate when the column narrows', async () => {
      const average = el.renderRoot.querySelector<HTMLElement>('.grand-totals-average')!,
        measurement = average.querySelector<HTMLElement>('.grand-totals-average-measure')!;

      await expect.poll(() => average.hasAttribute('data-abbreviated')).toBe(false);
      expect(measurement.getBoundingClientRect().width).to.be.at.most(
        average.getBoundingClientRect().width
      );
      expect(getCells()).to.deep.equal(['average 6']);

      const padding = el.getBoundingClientRect().width - average.getBoundingClientRect().width,
        fullWidth = measurement.getBoundingClientRect().width;

      el.style.width = `${padding + fullWidth - 1}px`;
      await expect.poll(() => average.hasAttribute('data-abbreviated')).toBe(true);
      expect(measurement.getBoundingClientRect().width).to.be.greaterThan(
        average.getBoundingClientRect().width
      );
      expect(getCells()).to.deep.equal(['avg. 6']);
      expect(average.querySelector('.visually-hidden')?.textContent).to.equal('average 6');

      el.style.width = `${padding + fullWidth + 1}px`;
      await expect.poll(() => average.hasAttribute('data-abbreviated')).toBe(false);
      expect(getCells()).to.deep.equal(['average 6']);
    });

    it('should reconsider the available space when the total label changes', async () => {
      const average = el.renderRoot.querySelector<HTMLElement>('.grand-totals-average')!,
        column = el.querySelector<GridColumn<Student>>('sl-grid-column')!;

      await expect.poll(() => average.hasAttribute('data-abbreviated')).toBe(false);
      column.grandTotalsLabel = 'students with a grade in the selected school year';
      await wait(el);

      await expect.poll(() => average.hasAttribute('data-abbreviated')).toBe(true);
      expect(getCells()).to.deep.equal([
        'avg. 6 students with a grade in the selected school year'
      ]);

      column.grandTotalsLabel = undefined;
      await wait(el);
      await expect.poll(() => average.hasAttribute('data-abbreviated')).toBe(false);
    });

    it('should preserve ellipsizing in the summary', async () => {
      el.ellipsizeText = true;
      await wait(el);

      const average = el.renderRoot.querySelector<HTMLElement>('.grand-totals-average')!,
        measurement = average.querySelector<HTMLElement>('.grand-totals-average-measure')!;

      await expect.poll(() => average.hasAttribute('data-abbreviated')).toBe(false);
      expect(average.querySelector('.grand-totals-average-full sl-ellipsize-text')).to.exist;

      el.style.width = '105px';
      await expect.poll(() => average.hasAttribute('data-abbreviated')).toBe(true);
      expect(measurement.getBoundingClientRect().width).to.be.greaterThan(
        average.getBoundingClientRect().width
      );
      expect(
        average.querySelector('.grand-totals-average-short sl-ellipsize-text')?.textContent
      ).to.equal('avg. 6');
    });

    it('should keep adapting after moving the totals row to the top', async () => {
      el.grandTotalsPosition = 'top';
      await wait(el);

      const average = el.thead.querySelector<HTMLElement>('.grand-totals-average')!;

      el.style.width = '80px';
      await expect.poll(() => average.hasAttribute('data-abbreviated')).toBe(true);
      expect(getCells()).to.deep.equal(['avg. 6']);
    });

    it('should not overflow the header vertically when showing an average at the top', async () => {
      el.grandTotalsPosition = 'top';
      await wait(el);

      const average = el.thead.querySelector<HTMLElement>('.grand-totals-average')!;

      await expect.poll(() => average.hasAttribute('data-abbreviated')).toBe(false);
      expect(el.thead.scrollHeight).to.equal(el.thead.clientHeight);

      el.style.width = '80px';
      await expect.poll(() => average.hasAttribute('data-abbreviated')).toBe(true);
      expect(el.thead.scrollHeight).to.equal(el.thead.clientHeight);
    });

    it('should keep adapting after the grid is reconnected', async () => {
      const parent = el.parentElement!;

      el.remove();
      parent.append(el);
      await wait(el);

      const average = el.renderRoot.querySelector<HTMLElement>('.grand-totals-average')!;

      el.style.width = '80px';
      await expect.poll(() => average.hasAttribute('data-abbreviated')).toBe(true);
    });

    it('should use the full Polish word for screen readers even when abbreviated visually', async () => {
      try {
        await setLocale('pl');
        await wait(el);
        const average = el.renderRoot.querySelector<HTMLElement>('.grand-totals-average')!;

        await expect.poll(() => getCells()[0]).toBe('średnia 6');
        el.style.width = '80px';
        await expect.poll(() => average.hasAttribute('data-abbreviated')).toBe(true);
        expect(getCells()).to.deep.equal(['śr. 6']);
        expect(average.querySelector('.visually-hidden')?.textContent).to.equal('średnia 6');
        expect(average.querySelector('.grand-totals-average-short')).to.have.attribute(
          'aria-hidden',
          'true'
        );
      } finally {
        await setLocale('en');
      }
    });

    it('should use the short Italian average label when space is limited', async () => {
      try {
        await setLocale('it');
        await wait(el);

        const average = el.renderRoot.querySelector<HTMLElement>('.grand-totals-average')!,
          measurement = average.querySelector<HTMLElement>('.grand-totals-average-measure')!;

        await expect.poll(() => getCells()[0]).toBe('media 6');
        const padding = el.getBoundingClientRect().width - average.getBoundingClientRect().width,
          fullWidth = measurement.getBoundingClientRect().width;

        el.style.width = `${padding + fullWidth - 1}px`;
        await expect.poll(() => average.hasAttribute('data-abbreviated')).toBe(true);
        expect(getCells()).to.deep.equal(['med. 6']);
        const range = document.createRange();
        range.selectNodeContents(average.querySelector('.grand-totals-average-short')!);
        expect(range.getClientRects()).to.have.length(1);
        expect(average.querySelector('.visually-hidden')?.textContent).to.equal('media 6');
      } finally {
        await setLocale('en');
      }
    });
  });

  describe('formats', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid grand-totals-menu>
          <sl-grid-column path="name" grand-totals-type="text"></sl-grid-column>
          <sl-grid-column
            path="grade"
            grand-totals-type="number"
            grand-totals-format="average"></sl-grid-column>
          <sl-grid-column path="present" grand-totals-type="boolean"></sl-grid-column>
          <sl-grid-column
            path="present"
            grand-totals-type="boolean"
            grand-totals-format="count"></sl-grid-column>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);
    });

    it('should show averages with a label', () => {
      expect(getCells()[1]).to.match(/^(average|avg\.)\s*6/);
    });

    it('should apply the grid format to all boolean columns', async () => {
      el.grandTotalsFormat = 'percentage';
      await wait(el);

      expect(getCells().slice(2)).to.deep.equal(['60%', '60%']);
    });

    it('should render a format menu with the available formats', () => {
      const items = el.renderRoot.querySelectorAll('tr[part~="grand-totals-row"] sl-menu-item');

      expect(Array.from(items).map(item => item.textContent?.trim())).to.deep.equal([
        'Fractions',
        'Count',
        'Percentage'
      ]);
    });

    it('should render the format trigger as a small secondary ghost button', () => {
      const menu = el.renderRoot.querySelector<MenuButton>(
        'tr[part~="grand-totals-row"] sl-menu-button'
      )!;

      expect(menu.button.fill).to.equal('ghost');
      expect(menu.button.variant).to.equal('secondary');
      expect(menu.button.size).to.equal('sm');
    });

    it('should mark the current format in the menu', () => {
      const selected = el.renderRoot.querySelector(
        'tr[part~="grand-totals-row"] sl-menu-item[selected]'
      );

      expect(selected?.textContent?.trim()).to.equal('Fractions');
    });

    it('should change the format of the compatible columns when selecting a menu item', async () => {
      const item = el.renderRoot.querySelectorAll<HTMLElement>(
        'tr[part~="grand-totals-row"] sl-menu-item'
      )[2];

      item.click();
      await wait(el);

      expect(el.grandTotalsFormat).to.equal('percentage');
      expect(getCells()[2]).to.equal('60%');
      expect(getCells()[3]).to.equal('60%');
    });

    it('should highlight the affected totals while the menu is open', async () => {
      const menuButton = el.renderRoot.querySelector<MenuButton>(
          'tr[part~="grand-totals-row"] sl-menu-button'
        )!,
        cells = el.renderRoot.querySelectorAll('tr[part~="grand-totals-row"] td');

      menuButton.button.click();
      await expect.poll(() => cells[2].hasAttribute('data-grand-totals-highlighted')).toBe(true);
      expect(cells[3].hasAttribute('data-grand-totals-highlighted')).toBe(true);
      expect(cells[1].hasAttribute('data-grand-totals-highlighted')).toBe(false);
      expect(
        el.renderRoot.querySelector('sl-menu-item-group')?.getAttribute('aria-label')
      ).to.equal('Change format of 2 columns: Present, Present');

      menuButton.menu.hidePopover();
      await expect.poll(() => cells[2].hasAttribute('data-grand-totals-highlighted')).toBe(false);
    });

    it('should return focus to the format button after selecting an option with the keyboard', async () => {
      const menuButton = el.renderRoot.querySelector<MenuButton>(
        'tr[part~="grand-totals-row"] sl-menu-button'
      )!;

      menuButton.button.focus();
      await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}{Enter}');
      await wait(el);

      expect(el.grandTotalsFormat).to.equal('percentage');
      expect(menuButton.menu).not.to.match(':popover-open');
      expect(el.shadowRoot?.activeElement).to.equal(menuButton);
      expect(menuButton.shadowRoot?.activeElement).to.equal(menuButton.button);
    });

    it('should return focus to the format button after closing the menu with Escape', async () => {
      const menuButton = el.renderRoot.querySelector<MenuButton>(
        'tr[part~="grand-totals-row"] sl-menu-button'
      )!;

      menuButton.button.focus();
      await userEvent.keyboard('{ArrowDown}');
      expect(menuButton.menu).to.match(':popover-open');
      await userEvent.keyboard('{Escape}');
      await wait(el);

      expect(el.grandTotalsFormat).to.be.undefined;
      expect(menuButton.menu).not.to.match(':popover-open');
      expect(el.shadowRoot?.activeElement).to.equal(menuButton);
      expect(menuButton.shadowRoot?.activeElement).to.equal(menuButton.button);
    });

    it('should not move focus when an unfocused menu item is selected programmatically', async () => {
      const item = el.renderRoot.querySelectorAll<HTMLElement>(
        'tr[part~="grand-totals-row"] sl-menu-item'
      )[2];

      el.tabIndex = -1;
      el.focus();
      item.click();
      await wait(el);

      expect(el.grandTotalsFormat).to.equal('percentage');
      expect(document.activeElement).to.equal(el);
    });

    it('should have an accessible name for the menu', () => {
      const button = el.renderRoot.querySelector('tr[part~="grand-totals-row"] sl-menu-button'),
        native = button?.shadowRoot
          ?.querySelector('sl-button')
          ?.shadowRoot?.querySelector('button');

      expect(native?.getAttribute('aria-label')).to.equal('Totals format');
    });
  });

  describe('custom content', () => {
    it('should use a string as grand totals', async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="name" .grandTotals=${'Total'}></sl-grid-column>
          <sl-grid-column path="grade" grand-totals-type="number"></sl-grid-column>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);

      expect(getCells()).to.deep.equal(['Total', '30']);
    });

    it('should use a renderer with the totals', async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column
            path="grade"
            grand-totals-type="number"
            .grandTotals=${(totals?: { sum: number }) => `Sum: ${totals?.sum}`}></sl-grid-column>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);

      expect(getCells()).to.deep.equal(['Sum: 30']);
    });
  });

  describe('pagination and filtering', () => {
    let ds: ArrayListDataSource<Student>;

    beforeEach(async () => {
      ds = new ArrayListDataSource(students, { pagination: true, pageSize: 2 });

      el = await fixture(html`
        <sl-grid .dataSource=${ds}>
          <sl-grid-column
            path="name"
            grand-totals-type="text"
            grand-totals-label="students"></sl-grid-column>
          <sl-grid-column path="grade" grand-totals-type="number"></sl-grid-column>
        </sl-grid>
      `);
      await wait(el);
    });

    it('should calculate the totals over all pages', () => {
      expect(getCells()).to.deep.equal(['5 students (All pages)', '30']);
    });

    it('should count and number the rows on the current page', async () => {
      ds.setPage(2);
      ds.update();
      await wait(el);

      const rows = el.renderRoot.querySelectorAll('tr[role="row"]');

      expect(el.table.getAttribute('aria-rowcount')).to.equal('3');
      expect(Array.from(rows, row => row.getAttribute('aria-rowindex'))).to.deep.equal([
        '1',
        '2',
        '3'
      ]);
    });

    it('should not change the totals when the page changes', async () => {
      ds.setPage(1);
      await wait(el);

      expect(getCells()).to.deep.equal(['5 students (All pages)', '30']);
    });

    it('should not change the totals when the page size changes', async () => {
      ds.setPageSize(3);
      await wait(el);

      expect(getCells()).to.deep.equal(['5 students (All pages)', '30']);
    });

    it('should not change the totals when sorting', async () => {
      ds.setSort('grade', 'desc');
      ds.update();
      await wait(el);

      expect(getCells()).to.deep.equal(['5 students (All pages)', '30']);
    });

    it('should recalculate when a filter changes', async () => {
      ds.addFilter('present', item => item.present);
      ds.update();
      await wait(el);

      expect(getCells()).to.deep.equal(['3 students (All pages)', '21']);
    });

    it('should only use the current page when grand-totals-scope is page', async () => {
      el.grandTotalsScope = 'page';
      await wait(el);

      expect(getCells()).to.deep.equal(['2 students (This page)', '14']);
    });

    it('should replace the scope with an infotip when the summary is too narrow', async () => {
      el.style.width = '200px';
      const summary = el.renderRoot.querySelector<HTMLElement>('.grand-totals-summary')!,
        info = summary.querySelector<HTMLElement>('sl-infotip')!;

      await expect.poll(() => summary.hasAttribute('data-scope-overflow')).toBe(true);
      expect(getComputedStyle(info).display).not.to.equal('none');
      expect(info.textContent?.trim()).to.contain('Summary over all pages');

      el.style.width = '1000px';
      await expect.poll(() => summary.hasAttribute('data-scope-overflow')).toBe(false);
      expect(getComputedStyle(info).display).to.equal('none');
    });

    it.each([
      { scope: undefined, label: 'All pages', description: 'Summary over all pages' },
      { scope: 'page' as const, label: 'This page', description: 'Summary of this page' }
    ])(
      'should keep the $label scope beside the total until it no longer fits',
      async ({ scope, label, description }) => {
        el = await fixture(html`
          <sl-grid
            style="width: 1000px"
            grand-totals-menu
            .grandTotalsScope=${scope}
            .dataSource=${ds}>
            <sl-grid-column
              path="name"
              grand-totals-type="text"
              grand-totals-label="students"></sl-grid-column>
            <sl-grid-column path="present" grand-totals-type="boolean"></sl-grid-column>
          </sl-grid>
        `);
        await wait(el);

        const wrapper = el.renderRoot.querySelector<HTMLElement>('.grand-totals-with-menu')!,
          summary = wrapper.querySelector<HTMLElement>('.grand-totals-summary')!,
          heading = summary.querySelector<HTMLElement>('.grand-totals-summary-label')!,
          value = summary.querySelector<HTMLElement>('.grand-totals-summary-value')!,
          scopeText = summary.querySelector<HTMLElement>('.grand-totals-scope')!,
          info = summary.querySelector<HTMLElement>('sl-infotip')!,
          menu = wrapper.querySelector<MenuButton>('sl-menu-button')!,
          gap = parseFloat(getComputedStyle(summary).columnGap),
          menuGap = parseFloat(getComputedStyle(wrapper).columnGap),
          fullWidth =
            heading.getBoundingClientRect().width +
            value.getBoundingClientRect().width +
            scopeText.getBoundingClientRect().width +
            2 * gap +
            menu.getBoundingClientRect().width +
            menuGap;

        expect(scopeText.textContent?.trim()).to.equal(`(${label})`);
        expect(
          scopeText.getBoundingClientRect().left - value.getBoundingClientRect().right
        ).to.be.closeTo(gap, 0.1);
        wrapper.style.width = `${fullWidth + 1}px`;
        await expect.poll(() => summary.hasAttribute('data-scope-overflow')).toBe(false);
        expect(getComputedStyle(info).display).to.equal('none');

        wrapper.style.width = `${fullWidth - 1}px`;
        await expect.poll(() => summary.hasAttribute('data-scope-overflow')).toBe(true);
        expect(getComputedStyle(info).display).not.to.equal('none');
        expect(info.textContent?.trim()).to.contain(description);
        const infoButton = info.shadowRoot!.querySelector<Button>('sl-button')!;
        expect(infoButton.fill).to.equal('ghost');
        expect(infoButton.size).to.equal('sm');
        expect(getComputedStyle(infoButton.button).color).to.equal(
          getComputedStyle(menu.button.button).color
        );
        expect(getComputedStyle(infoButton.button).backgroundColor).to.equal(
          getComputedStyle(menu.button.button).backgroundColor
        );
        expect(infoButton.button.getBoundingClientRect().width).to.equal(
          menu.button.button.getBoundingClientRect().width
        );
        expect(infoButton.button.getBoundingClientRect().height).to.equal(
          menu.button.button.getBoundingClientRect().height
        );
        expect(
          info.getBoundingClientRect().left - value.getBoundingClientRect().right
        ).to.be.closeTo(gap, 0.1);
        expect(
          menu.getBoundingClientRect().left - summary.getBoundingClientRect().right
        ).to.be.closeTo(menuGap, 0.1);

        wrapper.style.width = `${fullWidth + 1}px`;
        await expect.poll(() => summary.hasAttribute('data-scope-overflow')).toBe(false);
      }
    );

    it('should keep the scope responsive after moving the summary to the top', async () => {
      el.grandTotalsPosition = 'top';
      await wait(el);
      el.style.width = '200px';

      const summary = el.thead.querySelector<HTMLElement>('.grand-totals-summary')!;
      await expect.poll(() => summary.hasAttribute('data-scope-overflow')).toBe(true);

      el.style.width = '1000px';
      await expect.poll(() => summary.hasAttribute('data-scope-overflow')).toBe(false);
    });
  });

  describe('grouping', () => {
    it('should not count group rows', async () => {
      const ds = new ArrayListDataSource(students, { groupBy: 'present' });

      el = await fixture(html`
        <sl-grid .dataSource=${ds}>
          <sl-grid-column path="name" grand-totals-type="text"></sl-grid-column>
          <sl-grid-column path="grade" grand-totals-type="number"></sl-grid-column>
        </sl-grid>
      `);
      await wait(el);

      expect(getCells()).to.deep.equal(['5', '30']);
    });
  });

  describe('column groups', () => {
    it('should label the totals cells by their group and column headers', async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column-group header="Results">
            <sl-grid-column path="name" grand-totals-type="text"></sl-grid-column>
            <sl-grid-column path="grade" grand-totals-type="number"></sl-grid-column>
          </sl-grid-column-group>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);

      const cells = el.renderRoot.querySelectorAll('tr[part~="grand-totals-row"] td');

      expect(cells).to.have.length(2);
      cells.forEach(cell => {
        const ids = cell.getAttribute('aria-labelledby')?.split(' ') ?? [];

        expect(ids).to.have.length(2);
        ids.forEach(id => expect(el.renderRoot.querySelector(`#${id}`)).to.exist);
      });
    });

    it('should not set aria-labelledby on totals cells outside a group', async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="grade" grand-totals-type="number"></sl-grid-column>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);

      expect(
        el.renderRoot
          .querySelector('tr[part~="grand-totals-row"] td')
          ?.hasAttribute('aria-labelledby')
      ).to.be.false;
    });
  });

  describe('fetch data source', () => {
    it('should show dashes for page-scoped totals while the page has placeholders', async () => {
      const grandTotals = {
        name: { evaluated: 0, nonEmpty: 4, sum: 0, totalRecords: 4, trueCount: 0 },
        present: { evaluated: 0, nonEmpty: 4, sum: 0, totalRecords: 4, trueCount: 2 }
      };
      const ds = new FetchListDataSource<Student>({
        size: 4,
        pageSize: 2,
        pagination: true,
        fetchPage: ({ page }) =>
          page === 0
            ? Promise.resolve({ items: [students[0]], totalItems: 4, grandTotals })
            : new Promise(() => {})
      });

      void ds.items[0];
      await expect.poll(() => ds.grandTotals).toEqual(grandTotals);

      el = await fixture(html`
        <sl-grid .dataSource=${ds} grand-totals-scope="page" grand-totals-format="count">
          <sl-grid-column path="name" grand-totals-type="text"></sl-grid-column>
          <sl-grid-column
            path="present"
            grand-totals-type="boolean"
            grand-totals-format="count"></sl-grid-column>
        </sl-grid>
      `);
      await wait(el);

      expect(getCells()).to.deep.equal(['- (This page)', '-']);

      ds.setPage(1);
      ds.update();
      await wait(el);

      expect(ds.grandTotals).to.deep.equal(grandTotals);
      expect(getCells()).to.deep.equal(['- (This page)', '-']);
    });

    it('should show zero page-scoped totals for an empty page', async () => {
      const ds = new FetchListDataSource<Student>({
        size: 0,
        pageSize: 2,
        pagination: true,
        fetchPage: () => new Promise(() => {})
      });

      el = await fixture(html`
        <sl-grid .dataSource=${ds} grand-totals-scope="page" grand-totals-format="count">
          <sl-grid-column path="name" grand-totals-type="text"></sl-grid-column>
          <sl-grid-column
            path="present"
            grand-totals-type="boolean"
            grand-totals-format="count"></sl-grid-column>
        </sl-grid>
      `);
      await wait(el);

      expect(getCells()).to.deep.equal(['0 (This page)', '0']);
    });

    it('should use the totals returned by the fetch callback', async () => {
      const ds = new FetchListDataSource<Student>({
        pageSize: 2,
        fetchPage: ({ page, pageSize }) =>
          Promise.resolve({
            items: students.slice(page * pageSize, page * pageSize + pageSize),
            grandTotals: {
              grade: {
                evaluated: 5,
                nonEmpty: 5,
                sum: 30,
                totalRecords: 5,
                trueCount: 0
              }
            },
            totalItems: students.length
          })
      });

      el = await fixture(html`
        <sl-grid .dataSource=${ds}>
          <sl-grid-column path="name"></sl-grid-column>
          <sl-grid-column path="grade" grand-totals-type="number"></sl-grid-column>
        </sl-grid>
      `);
      await wait(el);

      expect(ds.grandTotals).to.exist;
      expect(getCells()).to.deep.equal(['', '30']);
    });

    it('should show a dash while no totals are available', async () => {
      const ds = new FetchListDataSource<Student>({
        pageSize: 2,
        fetchPage: () => new Promise(() => {})
      });

      el = await fixture(html`
        <sl-grid .dataSource=${ds}>
          <sl-grid-column path="grade" grand-totals-type="number"></sl-grid-column>
        </sl-grid>
      `);
      await wait(el);

      expect(getCells()).to.deep.equal(['-']);
      const cell = el.renderRoot.querySelector('tr[part~="grand-totals-row"] td')!;

      expect(cell.querySelector('[aria-hidden="true"]')?.textContent).to.equal('-');
      expect(cell.querySelector('.visually-hidden')?.textContent).to.equal('Not applicable');
    });
  });

  describe('scrolling', () => {
    it('should keep the horizontal scrollbar below the grand totals row', async () => {
      el = await fixture(html`
        <sl-grid style="inline-size: 200px">
          <sl-grid-column path="name" grand-totals-type="text" width="200"></sl-grid-column>
          <sl-grid-column path="grade" grand-totals-type="number" width="200"></sl-grid-column>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);

      const grandTotals = el.renderRoot.querySelector('tfoot tr[part~="grand-totals-row"]')!,
        scrollbar = el.renderRoot.querySelector('tfoot tr.scrollbar')!;

      expect(scrollbar).to.exist;
      expect(grandTotals.compareDocumentPosition(scrollbar) & Node.DOCUMENT_POSITION_FOLLOWING).to
        .be.ok;
    });

    it('should scroll the grand totals row with the body', async () => {
      el = await fixture(html`
        <sl-grid style="inline-size: 200px">
          <sl-grid-column path="name" grand-totals-type="text" width="200"></sl-grid-column>
          <sl-grid-column path="grade" grand-totals-type="number" width="200"></sl-grid-column>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);

      el.tbody.scrollLeft = 80;
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(el.tfoot.scrollLeft).to.equal(el.tbody.scrollLeft);
    });

    it('should sync the footer when grand totals are enabled after horizontal scrolling', async () => {
      el = await fixture(html`
        <sl-grid style="inline-size: 200px">
          <sl-grid-column path="name" width="200"></sl-grid-column>
          <sl-grid-column path="grade" width="200"></sl-grid-column>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);

      el.tbody.scrollLeft = 80;
      await new Promise(resolve => setTimeout(resolve, 100));
      expect(el.tfoot.scrollLeft).not.to.equal(el.tbody.scrollLeft);

      el.querySelector('sl-grid-column')!.grandTotalsType = 'text';
      await wait(el);

      expect(el.tfoot.scrollLeft).to.equal(el.tbody.scrollLeft);
    });

    it('should sync the footer when grand totals move from top to bottom', async () => {
      el = await fixture(html`
        <sl-grid grand-totals-position="top" style="inline-size: 200px">
          <sl-grid-column path="name" width="200" grand-totals-type="text"></sl-grid-column>
          <sl-grid-column path="grade" width="200"></sl-grid-column>
        </sl-grid>
      `);
      el.items = students;
      await wait(el);

      el.tbody.scrollLeft = 80;
      await new Promise(resolve => setTimeout(resolve, 100));
      expect(el.tfoot.scrollLeft).not.to.equal(el.tbody.scrollLeft);

      el.grandTotalsPosition = 'bottom';
      await wait(el);

      expect(el.tfoot.scrollLeft).to.equal(el.tbody.scrollLeft);
    });
  });
});
