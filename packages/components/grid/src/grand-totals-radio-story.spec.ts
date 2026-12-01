import { type Radio } from '@sl-design-system/radio-group';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type Grid } from './grid.js';
import { RadioColumns } from './stories/grand-totals.stories.js';
import { waitForGridToRenderData } from './utils.js';

describe('grand totals radio columns story', () => {
  let grid: Grid, rows: HTMLTableRowElement[], radios: Radio[];

  beforeEach(async () => {
    const content = RadioColumns.render!({}, {} as never),
      container = await fixture<HTMLDivElement>(html`<div>${content}</div>`);

    grid = container.querySelector<Grid>('sl-grid')!;
    await waitForGridToRenderData(grid);

    rows = Array.from(grid.tbody.querySelectorAll('tr'));
    radios = Array.from(rows[0].querySelectorAll<Radio>('sl-radio'));
    await userEvent.click(radios[0]);
    await grid.updateComplete;
  });

  it('should select and focus the next radio in the same row and update totals', async () => {
    const nextRowRadios = Array.from(rows[1].querySelectorAll<Radio>('sl-radio')),
      nextRowChecked = nextRowRadios.map(radio => radio.checked),
      totals = () =>
        Array.from(grid.renderRoot.querySelectorAll('tr[part~="grand-totals-row"] td'))
          .slice(1, 4)
          .map(cell => Number(cell.textContent?.trim().split('/')[0])),
      previousTotals = totals();

    await userEvent.keyboard('{ArrowRight}');
    await grid.updateComplete;

    expect(grid.shadowRoot!.activeElement).to.equal(radios[1]);
    expect(radios.map(radio => radio.checked)).to.deep.equal([false, true, false]);
    expect(radios.map(radio => radio.tabIndex)).to.deep.equal([-1, 0, -1]);
    expect(nextRowRadios.map(radio => radio.checked)).to.deep.equal(nextRowChecked);
    expect(totals()).to.deep.equal([
      previousTotals[0] - 1,
      previousTotals[1] + 1,
      previousTotals[2]
    ]);
  });

  it('should wrap in both directions and support vertical arrow keys', async () => {
    await userEvent.keyboard('{ArrowLeft}');
    await grid.updateComplete;

    expect(grid.shadowRoot!.activeElement).to.equal(radios[2]);
    expect(radios[2].checked).to.be.true;

    await userEvent.keyboard('{ArrowUp}');
    await grid.updateComplete;

    expect(grid.shadowRoot!.activeElement).to.equal(radios[1]);
    expect(radios[1].checked).to.be.true;

    await userEvent.keyboard('{ArrowDown}{ArrowRight}');
    await grid.updateComplete;

    expect(grid.shadowRoot!.activeElement).to.equal(radios[0]);
    expect(radios.map(radio => radio.checked)).to.deep.equal([true, false, false]);
  });

  it('should tab to the selected radio in the next row', async () => {
    await userEvent.tab();

    const nextRowRadios = Array.from(rows[1].querySelectorAll<Radio>('sl-radio')),
      selected = nextRowRadios.find(radio => radio.checked);

    expect(nextRowRadios.map(radio => radio.tabIndex).filter(index => index === 0)).to.have.length(
      1
    );
    expect(grid.shadowRoot!.activeElement).to.equal(selected);
  });

  it('should select a radio on click', async () => {
    await userEvent.click(radios[1]);
    await grid.updateComplete;

    expect(radios.map(radio => radio.checked)).to.deep.equal([false, true, false]);
  });

  it('should select a focused radio on Space', async () => {
    radios[1].focus();
    await userEvent.keyboard(' ');
    await grid.updateComplete;

    expect(radios.map(radio => radio.checked)).to.deep.equal([false, true, false]);
  });

  it('should select a focused radio on Enter', async () => {
    radios[1].focus();
    await userEvent.keyboard('{Enter}');
    await grid.updateComplete;

    expect(radios.map(radio => radio.checked)).to.deep.equal([false, true, false]);
  });
});
