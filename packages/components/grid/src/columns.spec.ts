import { fixture } from '@sl-design-system/vitest-browser-lit';
import { LitElement, html } from 'lit';
import { spy } from 'sinon';
import { describe, expect, it } from 'vitest';
import { type GridColumn } from './column.js';
import { type Grid } from './grid.js';
import './register.js';
import { waitForGridToRenderData } from './utils.js';

type Person = { firstName: string; lastName: string; email: string };

const items: Person[] = [{ firstName: 'John', lastName: 'Doe', email: 'john@example.com' }];

describe('sl-grid columns', () => {
  let el: Grid<Person>;

  const columns = (): GridColumn[] => Array.from(el.querySelectorAll('sl-grid-column')),
    sticky = (): Array<string | undefined> =>
      columns().map(({ stickyOrder: order, stickyPosition: position }) =>
        order || position ? `${position}-${order}` : undefined
      ),
    cells = (): HTMLTableCellElement[] =>
      Array.from(el.renderRoot.querySelectorAll<HTMLTableCellElement>('tbody td'));

  it('should determine the position and order of sticky columns', async () => {
    el = await fixture(html`
      <sl-grid .items=${items}>
        <sl-grid-column path="firstName" sticky width="100"></sl-grid-column>
        <sl-grid-column path="lastName" sticky width="150"></sl-grid-column>
        <sl-grid-column path="email" width="200"></sl-grid-column>
        <sl-grid-column path="firstName" sticky width="250"></sl-grid-column>
        <sl-grid-column path="lastName" sticky width="300"></sl-grid-column>
      </sl-grid>
    `);
    await waitForGridToRenderData(el);

    expect(sticky()).to.deep.equal([
      'start-first',
      'start-last',
      undefined,
      'end-first',
      'end-last'
    ]);

    const styles = cells().map(cell => getComputedStyle(cell));

    expect(styles.map(({ position }) => position)).to.deep.equal([
      'sticky',
      'sticky',
      'static',
      'sticky',
      'sticky'
    ]);
    expect(styles[0].insetInlineStart).to.equal('0px');
    expect(styles[1].insetInlineStart).to.equal('100px');
    expect(styles[4].insetInlineEnd).to.equal('0px');
  });

  it('should order a single sticky column on either side first', async () => {
    el = await fixture(html`
      <sl-grid .items=${items}>
        <sl-grid-column path="firstName" sticky></sl-grid-column>
        <sl-grid-column path="lastName"></sl-grid-column>
        <sl-grid-column path="email" sticky></sl-grid-column>
      </sl-grid>
    `);
    await waitForGridToRenderData(el);

    expect(sticky()).to.deep.equal(['start-first', undefined, 'end-first']);
  });

  it('should ellipsize the text in every column, including columns added later', async () => {
    el = await fixture(html`
      <sl-grid ellipsize-text .items=${items}>
        <sl-grid-column path="firstName"></sl-grid-column>
      </sl-grid>
    `);
    await waitForGridToRenderData(el);

    const column = document.createElement('sl-grid-column');
    column.path = 'lastName';
    el.append(column);

    await expect.poll(() => cells().length).to.equal(2);

    expect(cells().every(cell => cell.querySelector('sl-ellipsize-text'))).to.be.true;

    el.ellipsizeText = false;
    await el.updateComplete;
    await expect.poll(() => el.renderRoot.querySelector('sl-ellipsize-text')).to.equal(null);
  });

  it('should tell the columns that the items changed when they are added', async () => {
    const column = document.createElement('sl-grid-column'),
      itemsChanged = spy(column, 'itemsChanged');

    column.path = 'firstName';
    el = await fixture(html`<sl-grid .items=${items}>${column}</sl-grid>`);
    await waitForGridToRenderData(el);

    expect(itemsChanged).to.have.been.calledOnce;
    expect(column.grid).to.equal(el);
  });

  it('should register the scoped elements of the grid and its columns', async () => {
    class FromGrid extends LitElement {}
    class FromColumn extends LitElement {}

    el = await fixture(html`
      <sl-grid .items=${items} .scopedElements=${{ 'from-grid': FromGrid }}>
        <sl-grid-column
          path="firstName"
          .renderer=${() => html`<from-grid></from-grid><from-column></from-column>`}
          .scopedElements=${{ 'from-column': FromColumn }}></sl-grid-column>
      </sl-grid>
    `);
    await waitForGridToRenderData(el);

    expect(el.renderRoot.querySelector('from-grid')).to.be.an.instanceof(FromGrid);
    expect(el.renderRoot.querySelector('from-column')).to.be.an.instanceof(FromColumn);
  });

  it('should render the header rows and column styles through its public methods', async () => {
    el = await fixture(html`
      <sl-grid .items=${items}>
        <sl-grid-column-group header="Name">
          <sl-grid-column path="firstName"></sl-grid-column>
          <sl-grid-column path="lastName"></sl-grid-column>
        </sl-grid-column-group>
        <sl-grid-column-group header="Contact">
          <sl-grid-filter-column path="email"></sl-grid-filter-column>
        </sl-grid-column-group>
      </sl-grid>
    `);
    await waitForGridToRenderData(el);

    const renderHeaderRow = spy(el, 'renderHeaderRow'),
      renderStyles = spy(el, 'renderStyles'),
      renderItem = spy(el, 'renderItem'),
      renderItemRow = spy(el, 'renderItemRow');

    el.requestUpdate();
    await el.updateComplete;
    await expect.poll(() => renderItem.called).to.equal(true);

    // The group headers are followed by the headers of the columns, which take up two rows
    expect(renderHeaderRow).to.have.been.calledTwice;
    expect(renderHeaderRow.firstCall.args[0].map(({ header }) => header)).to.deep.equal([
      'Name',
      'Contact'
    ]);
    expect(renderHeaderRow.firstCall.args[1]).to.equal(0);
    expect(renderHeaderRow.secondCall.args[0].map(({ path }) => path as string)).to.deep.equal([
      'firstName',
      'lastName',
      'email'
    ]);
    expect(renderHeaderRow.secondCall.args[1]).to.equal(1);
    expect(renderStyles).to.have.been.calledOnce;
    expect(renderItemRow).to.have.been.calledWith(el.dataSource!.items[0], 0);
    expect(el.thead.rows).to.have.length(3);
  });
});
