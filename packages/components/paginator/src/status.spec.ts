import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { type SinonSpy, spy } from 'sinon';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import './register.js';
import { PaginatorStatus } from './status.js';

// The status waits 100 ms, and `ariaNotify()` in the shared package another 150 ms
const waitForAnnouncement = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 300));

describe('sl-paginator-status', () => {
  let el: PaginatorStatus;

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-paginator-status></sl-paginator-status>`);
    });

    it('should have sane defaults', () => {
      expect(el.page).to.equal(0);
      expect(el.pageCount).to.equal(1);
      expect(el.pageSize).to.equal(10);
      expect(el.totalItems).to.equal(1);
    });

    it('should display the status', () => {
      expect(el.renderRoot).to.have.trimmed.text('1 - 1 of 1 item');
    });
  });

  describe('first page', () => {
    beforeEach(async () => {
      el = await fixture(
        html`<sl-paginator-status page-size="15" total-items="100"></sl-paginator-status>`
      );
    });

    it('should display the status', () => {
      expect(el.renderRoot).to.have.trimmed.text('1 - 15 of 100 items');
    });
  });

  describe('current page', () => {
    beforeEach(async () => {
      el = await fixture(
        html`<sl-paginator-status page="7" page-size="15" total-items="209"></sl-paginator-status>`
      );
    });

    it('should display the status', () => {
      expect(el.renderRoot).to.have.trimmed.text('106 - 120 of 209 items');
    });
  });

  describe('last page', () => {
    beforeEach(async () => {
      el = await fixture(
        html`<sl-paginator-status page="14" page-size="15" total-items="209"></sl-paginator-status>`
      );
    });

    it('should display the status', () => {
      expect(el.renderRoot).to.have.trimmed.text('196 - 209 of 209 items');
    });
  });

  describe('invalid page', () => {
    beforeEach(async () => {
      el = await fixture(
        html`<sl-paginator-status page-size="15" total-items="209"></sl-paginator-status>`
      );
    });

    it('should show the first page, if the page number is negative', async () => {
      el.page = -10;
      await el.updateComplete;

      expect(el.renderRoot).to.have.trimmed.text('1 - 15 of 209 items');
    });

    it('should show the last page, if the page number is too big', async () => {
      el.page = 400;
      await el.updateComplete;

      expect(el.renderRoot).to.have.trimmed.text('196 - 209 of 209 items');
    });
  });

  describe('announcements', () => {
    let ariaNotify: SinonSpy<Parameters<Document['ariaNotify']>>;

    beforeEach(async () => {
      await waitForAnnouncement();
      ariaNotify = spy(Document.prototype, 'ariaNotify');

      el = await fixture(
        html`<sl-paginator-status page="7" page-size="15" total-items="209"></sl-paginator-status>`
      );
    });

    afterEach(() => ariaNotify.restore());

    it('should announce the status', async () => {
      expect(ariaNotify).not.to.have.been.called;

      await waitForAnnouncement();

      expect(ariaNotify).to.have.been.calledOnce;

      expect(ariaNotify.lastCall.args).to.deep.equal(['Currently showing 106 to 120 of 209 items']);
    });

    it('should announce the status when the page changes', async () => {
      el.page = 8;
      await waitForAnnouncement();

      expect(ariaNotify).to.have.been.calledOnce;

      expect(ariaNotify.lastCall.args).to.deep.equal(['Currently showing 121 to 135 of 209 items']);
    });

    it('should announce the status when the page size changes', async () => {
      el.pageSize = 10;
      await waitForAnnouncement();

      expect(ariaNotify).to.have.been.calledOnce;

      expect(ariaNotify.lastCall.args).to.deep.equal(['Currently showing 71 to 80 of 209 items']);
    });

    it('should announce the status when the total number of items changes', async () => {
      el.totalItems = 300;
      await waitForAnnouncement();

      expect(ariaNotify).to.have.been.calledOnce;

      expect(ariaNotify.lastCall.args).to.deep.equal(['Currently showing 106 to 120 of 300 items']);
    });

    it('should only announce the last status when it changes again during the delay', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      try {
        el.page = 8;
        await el.updateComplete;
        vi.advanceTimersByTime(200);

        el.page = 9;
        await el.updateComplete;
        vi.advanceTimersByTime(500);
      } finally {
        vi.useRealTimers();
      }

      expect(ariaNotify.args).to.deep.equal([['Currently showing 136 to 150 of 209 items']]);
    });

    it('should not announce when removed during the delay', async () => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });

      try {
        el.page = 8;
        await el.updateComplete;
        vi.advanceTimersByTime(200);

        el.remove();
        vi.advanceTimersByTime(500);
      } finally {
        vi.useRealTimers();
      }

      expect(ariaNotify).not.to.have.been.called;
    });
  });

  describe('custom item label', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-paginator-status
          .itemLabel=${'books'}
          page="14"
          page-size="15"
          total-items="209"></sl-paginator-status>
      `);
    });

    it('should have a proper label', () => {
      expect(el.renderRoot).to.have.trimmed.text('196 - 209 of 209 books');
    });
  });
});
