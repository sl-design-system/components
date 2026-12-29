import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { spy } from 'sinon';
import { beforeEach, describe, expect, it } from 'vitest';
import { type Grid } from './grid.js';
import './register.js';
import { waitForGridToRenderData } from './utils.js';

describe('sl-grid skip links', () => {
  let el: Grid;

  const link = (id: string): HTMLAnchorElement | null => el.renderRoot.querySelector(`#${id}`);

  beforeEach(async () => {
    el = await fixture(html`
      <sl-grid .items=${[{ firstName: 'John' }, { firstName: 'Jane' }]}>
        <sl-grid-column path="firstName"></sl-grid-column>
      </sl-grid>
    `);
    await waitForGridToRenderData(el);
  });

  it('should render a link before and after the table', () => {
    const start = link('table-start')!,
      end = link('table-end')!;

    expect(start).to.have.class('skip-link-start');
    expect(start).to.have.attribute('href', '#table-end');
    expect(start).to.have.trimmed.text('Skip to end of table');
    expect(start.compareDocumentPosition(el.table)).to.equal(Node.DOCUMENT_POSITION_FOLLOWING);

    expect(end).to.have.class('skip-link-end');
    expect(end).to.have.attribute('href', '#table-start');
    expect(end).to.have.trimmed.text('Skip to start of table');
    expect(end.compareDocumentPosition(el.table)).to.equal(Node.DOCUMENT_POSITION_PRECEDING);
  });

  it('should move focus to the other link instead of following it', () => {
    const scrollIntoView = spy(el.table, 'scrollIntoView'),
      click = (id: string): MouseEvent => {
        const event = new MouseEvent('click', { bubbles: true, cancelable: true, composed: true });

        link(id)!.dispatchEvent(event);

        return event;
      };

    expect(click('table-start').defaultPrevented).to.be.true;
    expect(el.shadowRoot!.activeElement).to.equal(link('table-end'));
    expect(scrollIntoView).to.have.been.calledOnceWithExactly({
      behavior: 'instant',
      block: 'end'
    });

    expect(click('table-end').defaultPrevented).to.be.true;
    expect(el.shadowRoot!.activeElement).to.equal(link('table-start'));
    expect(scrollIntoView.secondCall).to.have.been.calledWithExactly({
      behavior: 'instant',
      block: 'start'
    });
  });

  it('should not render the links when they are turned off', async () => {
    el.noSkipLinks = true;
    await el.updateComplete;

    expect(el).to.have.attribute('no-skip-links');
    expect(link('table-start')).to.equal(null);
    expect(link('table-end')).to.equal(null);
  });

  it('should not render the links with arrow navigation', async () => {
    el.arrowNavigation = true;
    await el.updateComplete;

    expect(link('table-start')).to.equal(null);
    expect(link('table-end')).to.equal(null);
  });
});
