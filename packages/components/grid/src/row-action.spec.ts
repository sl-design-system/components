import { ArrayListDataSource } from '@sl-design-system/data-source';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { spy } from 'sinon';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { type Grid } from './grid.js';
import './register.js';
import { waitForGridToRenderData } from './utils.js';

type Person = { firstName: string };

// `ariaNotify()` in the shared package passes messages on after a delay
const waitForAnnouncement = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 200));

describe('sl-grid row action', () => {
  const messages: unknown[][] = [],
    // Not every browser supports `ariaNotify()`
    original = Object.getOwnPropertyDescriptor(document, 'ariaNotify');
  let el: Grid<Person>;

  const row = (index: number): HTMLTableRowElement =>
    el.renderRoot.querySelectorAll<HTMLTableRowElement>('tbody tr')[index];

  beforeEach(async () => {
    Object.defineProperty(document, 'ariaNotify', {
      configurable: true,
      value: (...args: unknown[]) => messages.push(args)
    });

    el = await fixture(html`
      <sl-grid
        .dataSource=${new ArrayListDataSource([{ firstName: 'John' }, { firstName: 'Jane' }], {
          selects: 'multiple'
        })}
        row-action="activate">
        <sl-grid-column path="firstName"></sl-grid-column>
      </sl-grid>
    `);
    await waitForGridToRenderData(el);
    await waitForAnnouncement();
    messages.length = 0;
  });

  afterEach(() => {
    if (original) {
      Object.defineProperty(document, 'ariaNotify', original);
    } else {
      delete (document as Partial<Document>).ariaNotify;
    }
  });

  it('should announce an activated row once when the click also moves focus', async () => {
    row(0).click();
    row(0).dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await waitForAnnouncement();

    expect(messages).to.deep.equal([['Row 2 activated']]);

    await el.updateComplete;
    row(0).dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await waitForAnnouncement();

    expect(messages[1]).to.deep.equal(['In activated row 2', { priority: 'high' }]);
  });

  it('should announce the same row number with arrow navigation', async () => {
    el.arrowNavigation = true;
    row(1).click();
    await waitForAnnouncement();

    expect(messages).to.deep.equal([['Row 3 activated']]);

    row(1).dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await waitForAnnouncement();

    expect(messages[1]).to.deep.equal(['In activated row 3', { priority: 'high' }]);
  });

  it('should announce the clicked row when a listener changes the active row', async () => {
    el.addEventListener('sl-grid-active-row-change', () => (el.activeRow = undefined));
    row(0).click();
    await waitForAnnouncement();

    expect(messages).to.deep.equal([['Row 2 activated']]);
  });

  it('should clear the selection when activating a row', async () => {
    const onSelectionChange = spy();

    el.dataSource!.select(el.dataSource!.items[1]);
    el.addEventListener('sl-grid-selection-change', onSelectionChange);
    row(0).click();
    await el.updateComplete;

    expect(el.dataSource!.selected).to.equal(0);
    expect(onSelectionChange).to.have.been.called;
    expect(el.activeRow).to.deep.equal({ firstName: 'John' });
  });

  it('should update the current data source when a listener replaces it while activating', () => {
    const previous = el.dataSource!,
      replacement = new ArrayListDataSource([{ firstName: 'Jack' }], { selects: 'multiple' }),
      previousUpdate = spy(previous, 'update'),
      update = spy(replacement, 'update');

    previous.select(previous.items[1]);
    previous.addEventListener('sl-selection-change', () => (el.dataSource = replacement), {
      once: true
    });
    row(0).click();

    expect(el.dataSource).to.equal(replacement);
    expect(previousUpdate).not.to.have.been.called;
    expect(update).to.have.been.calledOnce;
  });

  it('should use the current data source when a listener replaces it while selecting', async () => {
    const previous = el.dataSource!,
      replacement = new ArrayListDataSource([{ firstName: 'Jack' }], { selects: 'multiple' }),
      previousUpdate = spy(previous, 'update'),
      update = spy(replacement, 'update');

    el.rowAction = 'select';
    previous.addEventListener('sl-selection-change', () => (el.dataSource = replacement), {
      once: true
    });
    row(0).click();

    expect(el.dataSource).to.equal(replacement);
    expect(previousUpdate).not.to.have.been.called;
    expect(update).to.have.been.calledOnce;

    await waitForAnnouncement();

    // The row is selected in the previous data source, but not in the current one
    expect(messages).to.deep.equal([['Row 2 deactivated']]);
  });

  it('should not do anything without a row action', async () => {
    el.rowAction = undefined;
    row(0).click();
    row(0).dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    await waitForAnnouncement();

    expect(el.activeRow).to.be.undefined;
    expect(messages).to.be.empty;
  });

  it('should cancel the selection from the bulk actions', async () => {
    const popover = el.renderRoot.querySelector<HTMLElement>('[part="bulk-actions"]')!;

    el.dataSource!.select(el.dataSource!.items[0]);
    await el.updateComplete;

    expect(popover).to.match(':popover-open');
    expect(popover.querySelector('span')).to.have.trimmed.text('1 of 2 selected');

    popover.querySelector<HTMLElement>(':scope > sl-button')!.click();
    await el.updateComplete;

    expect(popover).not.to.match(':popover-open');
    expect(el.dataSource!.selected).to.equal(0);
    await expect.poll(() => row(0).part.contains('selected')).to.equal(false);
  });
});
