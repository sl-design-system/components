import { Avatar } from '@sl-design-system/avatar';
import '@sl-design-system/avatar/register.js';
import { ListDataSourcePlaceholder } from '@sl-design-system/data-source';
import { Person } from '@sl-design-system/example-data';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { beforeEach, describe, expect, it } from 'vitest';
import { type GridColumn, GridColumnDataRenderer } from './column.js';
import { type Grid } from './grid.js';
import './register.js';

describe('sl-column', () => {
  let el: Grid;
  let cells: HTMLElement[];

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="firstName"></sl-grid-column>
          <sl-grid-column path="lastName"></sl-grid-column>
          <sl-grid-column path="age" align="end" grow="3" header="Current age"></sl-grid-column>
        </sl-grid>
      `);
      el.items = [
        { firstName: 'John', lastName: 'Doe', age: 20 },
        { firstName: 'Jane', lastName: 'Smith', age: 40 }
      ];
      await el.updateComplete;

      // Give grid time to render the table structure
      await new Promise(resolve => setTimeout(resolve, 100));
      await el.updateComplete;

      cells = Array.from(el.renderRoot.querySelectorAll('tbody tr:first-of-type td'));
    });

    it('should render column headers', () => {
      const columns = Array.from(el.renderRoot.querySelectorAll('th')).map(col =>
        col.textContent?.trim()
      );

      expect(columns).to.deep.equal(['First name', 'Last name', 'Current age']);
    });

    it('should expose the header label on the th', () => {
      const headers = Array.from(el.renderRoot.querySelectorAll('th'));

      headers.forEach((header, index) => {
        expect(header).not.to.have.attribute('aria-label');
        expect(header).not.to.have.attribute('aria-labelledby');
        expect(header.querySelector('span')).not.to.exist;
        expect(header.textContent?.trim()).to.equal(
          ['First name', 'Last name', 'Current age'][index]
        );
      });
    });

    it('should visually hide the header text when set', async () => {
      el.querySelector('sl-grid-column')!.hideHeaderText = true;
      el.requestUpdate();
      await el.updateComplete;

      const header = el.renderRoot.querySelector('th');

      expect(header).to.have.attribute('aria-label', 'First name');
      expect(header?.textContent?.trim()).to.equal('');
    });

    it('should not use the form control column label as the hidden header label', async () => {
      const column = el.querySelector('sl-grid-column')!;

      column.hideHeaderText = true;
      column.formControlColumnLabel = 'Action';
      el.requestUpdate();
      await el.updateComplete;

      expect(el.renderRoot.querySelector('th')).to.have.attribute('aria-label', 'First name');
      expect(column.getFormControlLabel({ firstName: 'John' })).to.equal('Action');
    });

    it('should not have a type', () => {
      const columns = Array.from(el.querySelectorAll('sl-grid-column'));

      expect(columns.map(column => column.type)).to.deep.equal([undefined, undefined, undefined]);
    });

    it('should not format the values', () => {
      expect(cells.map(cell => cell.textContent?.trim())).to.deep.equal(['John', 'Doe', '20']);
    });

    it('should have the right justify-content value', () => {
      expect(cells.map(cell => getComputedStyle(cell).justifyContent)).to.deep.equal([
        'start',
        'start',
        'end'
      ]);
    });

    it('should have the right grow value', () => {
      expect(cells.map(cell => getComputedStyle(cell).flexGrow)).to.deep.equal(['1', '1', '3']);
    });

    it('should have the right parts', () => {
      expect(cells.map(cell => cell.getAttribute('part'))).to.deep.equal([
        'data first-name',
        'data last-name',
        'data age'
      ]);
    });

    it('should not override the value of ungrouped cells with aria-labelledby', () => {
      cells.forEach((cell, index) => {
        expect(cell).not.to.have.attribute('aria-labelledby');
        expect(cell.textContent?.trim()).to.equal(['John', 'Doe', '20'][index]);
      });
    });

    it('should not ellipsize the text in the cells', () => {
      expect(el.renderRoot.querySelector('sl-ellipsize-text')).not.to.exist;
    });

    it('should ellipsize the text in the cells when set', async () => {
      el.ellipsizeText = true;
      await el.updateComplete;

      expect(
        Array.from(el.renderRoot.querySelectorAll('tbody tr:first-of-type td')).map(
          cell => cell.firstElementChild?.tagName === 'SL-ELLIPSIZE-TEXT'
        )
      ).to.deep.equal([true, true, false]);
    });

    it('should ellipsize the text in the cells when set on the column', async () => {
      el.querySelector('sl-grid-column')!.ellipsizeText = true;
      el.requestUpdate();
      await el.updateComplete;

      expect(
        Array.from(el.renderRoot.querySelectorAll('tbody tr:first-of-type td')).map(
          cell => cell.firstElementChild?.tagName === 'SL-ELLIPSIZE-TEXT'
        )
      ).to.deep.equal([true, false, false]);
    });

    it('should keep cell padding when ellipsized text adds a tooltip', async () => {
      el.querySelector('sl-grid-column')!.ellipsizeText = true;
      el.requestUpdate();
      await el.updateComplete;

      const cell = el.renderRoot.querySelector<HTMLTableCellElement>(
        'tbody tr:first-of-type td:first-of-type'
      )!;

      const { paddingBlockStart: beforeStart, paddingBlockEnd: beforeEnd } = getComputedStyle(cell);

      cell.append(document.createElement('sl-tooltip'));

      const { paddingBlockStart: afterStart, paddingBlockEnd: afterEnd } = getComputedStyle(cell);

      expect(afterStart).to.equal(beforeStart);
      expect(afterEnd).to.equal(beforeEnd);
    });
  });

  describe('path', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="foo"></sl-grid-column>
          <sl-grid-column path="bar"></sl-grid-column>
          <sl-grid-column></sl-grid-column>
        </sl-grid>
      `);
      el.items = [{ foo: 'Foo' }];
      await el.updateComplete;

      // Give grid time to render the table structure
      await new Promise(resolve => setTimeout(resolve, 100));
      await el.updateComplete;
    });

    it('should render "No path set" for the column that has no path', () => {
      const cells = Array.from(el.renderRoot.querySelectorAll('tbody td')).map(el =>
        el.textContent?.trim()
      );

      expect(cells).to.deep.equal(['Foo', '', 'No path set']);
    });
  });

  describe('form control label', () => {
    it('should fall back to the path label when the header is empty', async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column header=" " path="address.zip"></sl-grid-column>
        </sl-grid>
      `);

      const column = el.querySelector('sl-grid-column')!;

      expect(column.getFormControlLabel({ address: { zip: '12345' } })).to.equal('Zip');
    });

    it('should use the form control column label when provided', async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column
            form-control-column-label="Postal code"
            path="address.zip"></sl-grid-column>
        </sl-grid>
      `);

      const column = el.querySelector('sl-grid-column')!;

      expect(column.getFormControlLabel({ address: { zip: '12345' } })).to.equal('Postal code');
    });

    it('should add trimmed row context when provided', async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="status" .formControlLabel=${() => ' John Doe '}></sl-grid-column>
        </sl-grid>
      `);

      const column = el.querySelector('sl-grid-column')!;

      expect(column.getFormControlLabel({ status: 'Available' })).to.equal('Status John Doe');
    });
  });

  describe('empty string value', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="foo"></sl-grid-column>
        </sl-grid>
      `);
      el.items = [{ foo: 'Bar' }, { foo: '' }];
      await el.updateComplete;

      // Give grid time to render the table structure
      await new Promise(resolve => setTimeout(resolve, 100));
      await el.updateComplete;
    });

    it('should render nothing', () => {
      const data = Array.from(el.renderRoot.querySelectorAll('tbody td')).map(el =>
        el.textContent?.trim()
      );

      expect(data).to.deep.equal(['Bar', '']);
    });

    it('should not set aria-labelledby or an id on ungrouped cells', () => {
      const dataCells = Array.from(el.renderRoot.querySelectorAll('tbody td'));

      expect(dataCells[0].getAttribute('aria-labelledby')).to.equal(null);
      expect(dataCells[0].id).to.equal('');
      expect(dataCells[1].getAttribute('aria-labelledby')).to.equal(null);
      expect(dataCells[1].id).to.equal('');
    });
  });

  describe('custom renderer', () => {
    beforeEach(async () => {
      const avatarRenderer: GridColumnDataRenderer<Person> = ({ firstName, lastName }) => {
        return html`
          <sl-avatar .displayName=${[firstName, lastName].join(' ')} size="sm"></sl-avatar>
        `;
      };

      el = await fixture(html`
        <sl-grid>
          <sl-grid-column
            header="Person"
            .renderer=${avatarRenderer}
            .scopedElements=${{ 'sl-avatar': Avatar }}></sl-grid-column>
          <sl-grid-column path="age" parts="number"></sl-grid-column>
        </sl-grid>
      `);
      el.items = [
        { firstName: 'John', lastName: 'Doe', age: 20 },
        { firstName: 'Jane', lastName: 'Smith', age: 40 }
      ];
      await el.updateComplete;

      // Give grid time to render the table structure
      await new Promise(resolve => setTimeout(resolve, 100));
      await el.updateComplete;

      cells = Array.from(el.renderRoot.querySelectorAll('tbody tr:first-of-type td'));
    });

    it('should render the elements set with the custom renderer', () => {
      const avatar = cells[0].querySelector('sl-avatar');

      expect(avatar).to.exist;
      expect(
        (avatar as unknown as Avatar).shadowRoot?.querySelector('[part="name"]')?.textContent
      ).to.equal('John Doe');
    });

    it('should have the right parts, including one set on the column', () => {
      expect(cells.map(cell => cell.getAttribute('part'))).to.deep.equal([
        'data',
        'data number age'
      ]);
    });
  });

  describe('skeleton', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="firstName"></sl-grid-column>
          <sl-grid-column path="lastName"></sl-grid-column>
        </sl-grid>
      `);
      el.items = [ListDataSourcePlaceholder];
      await el.updateComplete;

      // Give grid time to render the table structure
      await new Promise(resolve => setTimeout(resolve, 100));
      await el.updateComplete;

      cells = Array.from(el.renderRoot.querySelectorAll('tbody tr:first-of-type td'));
    });

    it('should render skeleton cells', () => {
      const skeletons = Array.from(el.renderRoot.querySelectorAll('td > *')).map(el => el.tagName);

      expect(skeletons).to.deep.equal(['SL-SKELETON', 'SL-SKELETON']);
    });
  });

  describe('sticky columns', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="firstName" sticky></sl-grid-column>
          <sl-grid-column path="lastName"></sl-grid-column>
          <sl-grid-column path="age"></sl-grid-column>
        </sl-grid>
      `);
      el.items = [
        { firstName: 'John', lastName: 'Doe', age: 20 },
        { firstName: 'Jane', lastName: 'Smith', age: 40 }
      ];
      await el.updateComplete;

      // Give grid time to render the table structure
      await new Promise(resolve => setTimeout(resolve, 100));
      await el.updateComplete;

      cells = Array.from(el.renderRoot.querySelectorAll('tbody tr:first-of-type td'));
    });

    it('should add sticky class when sticky is set on first column', () => {
      expect(cells[0].classList.contains('sticky-start-first')).to.be.true;
    });

    it('should not add sticky class to non-sticky columns', () => {
      expect(cells[1].className).to.not.match(/sticky/);
      expect(cells[2].className).to.not.match(/sticky/);
    });

    it('should add sticky classes to header cells', () => {
      const headerCells = Array.from(el.renderRoot.querySelectorAll('thead tr th'));

      expect(headerCells[0].classList.contains('sticky-start-first')).to.be.true;
      expect(headerCells[1].className).to.not.match(/sticky/);
      expect(headerCells[2].className).to.not.match(/sticky/);
    });

    it('should update classes when sticky property changes', async () => {
      const column = el.querySelector('sl-grid-column');
      column!.sticky = false;
      el.requestUpdate();
      await el.updateComplete;

      const updatedCells = Array.from(el.renderRoot.querySelectorAll('tbody tr:first-of-type td'));

      expect(updatedCells[0].className).to.not.match(/sticky/);
    });

    it('should support sticky on last column', async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="firstName"></sl-grid-column>
          <sl-grid-column path="lastName"></sl-grid-column>
          <sl-grid-column path="age" sticky></sl-grid-column>
        </sl-grid>
      `);
      el.items = [{ firstName: 'John', lastName: 'Doe', age: 20 }];
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 100));
      await el.updateComplete;

      const endCells = Array.from(el.renderRoot.querySelectorAll('tbody tr:first-of-type td'));

      expect(endCells[2].classList.contains('sticky-end-first')).to.be.true;
    });

    it('should support multiple consecutive sticky columns', async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="firstName" sticky></sl-grid-column>
          <sl-grid-column path="lastName" sticky></sl-grid-column>
          <sl-grid-column path="age"></sl-grid-column>
        </sl-grid>
      `);
      el.items = [{ firstName: 'John', lastName: 'Doe', age: 20 }];
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 100));
      await el.updateComplete;

      const allCells = Array.from(el.renderRoot.querySelectorAll('tbody tr:first-of-type td'));

      expect(allCells[0].classList.contains('sticky-start-first')).to.be.true;
      expect(allCells[1].classList.contains('sticky-start-last')).to.be.true;
      expect(allCells[2].className).to.not.match(/sticky/);
    });
  });

  describe('number type', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="name"></sl-grid-column>
          <sl-grid-column path="price" type="number" locale="en-US"></sl-grid-column>
          <sl-grid-column
            path="discount"
            type="number"
            locale="en-US"
            align="start"
            .formatOptions=${{ style: 'percent' }}></sl-grid-column>
        </sl-grid>
      `);
      el.items = [
        { name: 'Notebook', price: 1234.5, discount: 0.25 },
        { name: 'Pen', price: null, discount: 0 }
      ];
      await el.updateComplete;

      // Give grid time to render the table structure
      await new Promise(resolve => setTimeout(resolve, 100));
      await el.updateComplete;

      cells = Array.from(el.renderRoot.querySelectorAll('tbody tr:first-of-type td'));
    });

    it('should format the values', () => {
      expect(cells.map(cell => cell.textContent?.trim())).to.deep.equal([
        'Notebook',
        '1,234.5',
        '25%'
      ]);
    });

    it('should not format values that are not numbers', () => {
      const secondRow = Array.from(el.renderRoot.querySelectorAll('tbody tr:nth-of-type(2) td'));

      expect(secondRow.map(cell => cell.textContent?.trim())).to.deep.equal(['Pen', '', '0%']);
    });

    it('should align the values to the end by default', () => {
      expect(cells.map(cell => getComputedStyle(cell).justifyContent)).to.deep.equal([
        'start',
        'end',
        'start'
      ]);
    });

    it('should align the header to the end by default', () => {
      const headers = Array.from(el.renderRoot.querySelectorAll('th'));

      expect(getComputedStyle(headers[1]).justifyContent).to.equal('end');
    });

    it('should use tabular numbers', () => {
      expect(cells.map(cell => getComputedStyle(cell).fontVariantNumeric)).to.deep.equal([
        'normal',
        'tabular-nums',
        'tabular-nums'
      ]);
    });

    it('should rerender when the format options change', async () => {
      const column = el.querySelectorAll('sl-grid-column')[1];
      column.formatOptions = { style: 'currency', currency: 'EUR' };
      await column.updateComplete;
      await el.updateComplete;

      const cell = el.renderRoot.querySelector('tbody tr:first-of-type td:nth-child(2)');

      expect(cell?.textContent?.trim()).to.equal('€1,234.50');
    });

    it('should not format values when a custom renderer is set', async () => {
      const column = el.querySelectorAll('sl-grid-column')[1];
      column.renderer = ({ price }: { price: number }) => `Price: ${price}`;
      await column.updateComplete;
      el.requestUpdate();
      await el.updateComplete;

      const cell = el.renderRoot.querySelector('tbody tr:first-of-type td:nth-child(2)');

      expect(cell?.textContent?.trim()).to.equal('Price: 1234.5');
      expect(getComputedStyle(cell!).justifyContent).to.equal('end');
    });
  });

  describe('date type', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-column path="name"></sl-grid-column>
          <sl-grid-column path="createdAt" type="date" locale="en-US"></sl-grid-column>
          <sl-grid-column
            path="updatedAt"
            type="date"
            locale="en-US"
            .formatOptions=${{ dateStyle: 'medium', timeZone: 'UTC' }}></sl-grid-column>
        </sl-grid>
      `);
      el.items = [
        { name: 'Report', createdAt: new Date(2024, 2, 5), updatedAt: '2024-03-15T12:00:00Z' },
        { name: 'Draft', createdAt: null, updatedAt: 'not a date' },
        { name: 'Notes', createdAt: Date.UTC(2024, 0, 1, 12), updatedAt: '' }
      ];
      await el.updateComplete;

      // Give grid time to render the table structure
      await new Promise(resolve => setTimeout(resolve, 100));
      await el.updateComplete;
    });

    const getRow = (index: number): string[] =>
      Array.from(el.renderRoot.querySelectorAll(`tbody tr:nth-of-type(${index}) td`)).map(
        cell => cell.textContent?.trim() ?? ''
      );

    it('should format Date objects and date strings', () => {
      expect(getRow(1)).to.deep.equal(['Report', '3/5/2024', 'Mar 15, 2024']);
    });

    it('should keep the calendar day of date-only strings', async () => {
      el.items = [{ name: 'Deadline', createdAt: '2024-11-29', updatedAt: '' }];
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(getRow(1)[1]).to.equal('11/29/2024');
    });

    it('should format timestamps', () => {
      expect(getRow(3)[1]).to.equal('1/1/2024');
    });

    it('should not format values that are not valid dates', () => {
      expect(getRow(2)).to.deep.equal(['Draft', '', 'not a date']);
      expect(getRow(3)[2]).to.equal('');
    });

    it('should align the values to the start by default', () => {
      const cells = Array.from(el.renderRoot.querySelectorAll('tbody tr:first-of-type td'));

      expect(cells.map(cell => getComputedStyle(cell).justifyContent)).to.deep.equal([
        'start',
        'start',
        'start'
      ]);
    });

    it('should use tabular numbers', () => {
      const cells = Array.from(el.renderRoot.querySelectorAll('tbody tr:first-of-type td'));

      expect(cells.map(cell => getComputedStyle(cell).fontVariantNumeric)).to.deep.equal([
        'normal',
        'tabular-nums',
        'tabular-nums'
      ]);
    });

    it('should rerender when the type changes', async () => {
      const column = el.querySelectorAll('sl-grid-column')[1];
      column.type = 'string';
      await column.updateComplete;
      await el.updateComplete;

      expect(getRow(3)[1]).to.equal(String(Date.UTC(2024, 0, 1, 12)));
    });
  });

  describe('columns that ignore the type', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-grid>
          <sl-grid-selection-column type="number"></sl-grid-selection-column>
          <sl-grid-text-field-column path="price" type="number"></sl-grid-text-field-column>
          <sl-grid-select-column
            path="size"
            type="number"
            .options=${[1, 2, 3].map(String)}></sl-grid-select-column>
          <sl-grid-drag-handle-column type="date"></sl-grid-drag-handle-column>
        </sl-grid>
      `);
      el.items = [{ price: 1234.5, size: '2' }];
      await el.updateComplete;

      // Give grid time to render the table structure
      await new Promise(resolve => setTimeout(resolve, 100));
      await el.updateComplete;

      cells = Array.from(el.renderRoot.querySelectorAll('tbody tr:first-of-type td'));
    });

    it('should not have a computed type', () => {
      const columns = Array.from(el.children) as GridColumn[];

      expect(columns.map(column => column.computedType)).to.deep.equal([
        undefined,
        undefined,
        undefined,
        undefined
      ]);
    });

    it('should not align the cells to the end', () => {
      // The drag handle column centers its own cells
      expect(cells.map(cell => getComputedStyle(cell).justifyContent)).to.deep.equal([
        'start',
        'start',
        'start',
        'center'
      ]);
    });

    it('should not use tabular numbers', () => {
      expect(cells.map(cell => getComputedStyle(cell).fontVariantNumeric)).to.deep.equal([
        'normal',
        'normal',
        'normal',
        'normal'
      ]);
    });

    it('should still honor an explicit alignment', async () => {
      const column = el.querySelector('sl-grid-text-field-column')!;
      column.align = 'end';
      el.requestUpdate();
      await el.updateComplete;

      expect(getComputedStyle(cells[1]).justifyContent).to.equal('end');
    });
  });
});
