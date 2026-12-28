import { Button } from '@sl-design-system/button';
import '@sl-design-system/button/register.js';
import { ArrayListDataSource, type ListDataSource } from '@sl-design-system/data-source';
import { type Option } from '@sl-design-system/listbox';
import { type Select } from '@sl-design-system/select';
import '@sl-design-system/select/register.js';
import {
  getForwardedAccessibleName,
  getForwardedAriaAttribute,
  isForwardedDisabled
} from '@sl-design-system/shared/helpers/forward-aria.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { spy, stub } from 'sinon';
import { beforeEach, describe, expect, it } from 'vitest';
import { Paginator } from './paginator.js';
import './register.js';

// `ariaNotify()` in the shared package passes messages on after a delay
const waitForAnnouncement = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 200));

describe('sl-paginator', () => {
  let el: Paginator;

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-paginator total-items="200"></sl-paginator>`);
    });

    it('should ignore negative page values', async () => {
      el.page = -10;
      await el.updateComplete;

      expect(el.page).to.equal(0);
    });

    it('should ignore page values greater than the total number of pages', async () => {
      el.page = 100;
      await el.updateComplete;

      expect(el.page).to.equal(19);
    });

    it('should have a disabled previous button', () => {
      const button = el.renderRoot.querySelector<Button>(':nth-child(1 of sl-button.nav)');

      expect(button).to.exist;
      expect(getForwardedAccessibleName(button!)).to.equal('Go to the previous page (0)');
      expect(isForwardedDisabled(button!)).to.be.true;
    });

    it('should enable the previous button when the current page is not the first', async () => {
      el.page = 1;
      await el.updateComplete;

      const button = el.renderRoot.querySelector<Button>(':nth-child(1 of sl-button.nav)');

      expect(button).to.exist;
      expect(isForwardedDisabled(button!)).to.be.false;
    });

    it('should have a enabled next button', () => {
      const button = el.renderRoot.querySelector<Button>(':nth-child(2 of sl-button.nav)');

      expect(button).to.exist;
      expect(getForwardedAccessibleName(button!)).to.equal('Go to the next page (2)');
      expect(isForwardedDisabled(button!)).to.be.false;
    });

    it('should disable the next button when the current page is the last', async () => {
      el.page = 19;
      await el.updateComplete;

      const button = el.renderRoot.querySelector<Button>(':nth-child(2 of sl-button.nav)');

      expect(button).to.exist;
      expect(isForwardedDisabled(button!)).to.be.true;
    });

    it('should have the current page set to the first page', () => {
      const button = el.renderRoot.querySelector<Button>('sl-button.current');

      expect(button).to.exist;
      expect(getForwardedAccessibleName(button!)).to.equal('1');
      expect(getForwardedAriaAttribute(button!, 'aria-current')).to.equal('page');
    });

    it('should render the current page as a primary outline button by default', () => {
      const currentPage = el.renderRoot.querySelector<Button>('sl-button.current'),
        otherPage = el.renderRoot.querySelector<Button>(':nth-child(2 of sl-button.page)');

      expect(currentPage?.fill).to.equal('outline');
      expect(currentPage?.variant).to.equal('primary');
      expect(otherPage?.fill).to.equal('ghost');
      expect(otherPage?.variant).to.be.undefined;
    });

    it('should render the current page as a primary solid button when emphasis is bold', async () => {
      el.emphasis = 'bold';
      await el.updateComplete;

      const currentPage = el.renderRoot.querySelector<Button>('sl-button.current');

      expect(currentPage?.fill).to.equal('solid');
      expect(currentPage?.variant).to.equal('primary');
    });

    it('should have a page size of 10', () => {
      const buttons = el.renderRoot.querySelectorAll('sl-button.page'),
        labels = Array.from(buttons).map(button => button.textContent?.trim());

      expect(el.pageSize).to.equal(10);
      expect(buttons).to.have.lengthOf(20);
      expect(labels).to.deep.equal(Array.from({ length: 20 }).map((_, i) => `${i + 1}`));
    });

    it('should only show 10 pages', () => {
      const buttons = Array.from(el.renderRoot.querySelectorAll<Button>('sl-button.page')).filter(
        button => button.style.display !== 'none'
      );

      const labels = buttons.map(button => button.textContent?.trim());

      expect(buttons).to.have.lengthOf(10);
      expect(labels).to.deep.equal(['1', '2', '3', '4', '5', '6', '7', '8', '9', '20']);
    });

    it('should have a select element with all the pages', () => {
      const select = el.renderRoot.querySelector('sl-select'),
        // oxlint-disable-next-line typescript/no-unsafe-return
        options = Array.from(select?.querySelectorAll('sl-option') ?? []).map(o => o.value);

      expect(select).to.exist;
      expect(options).to.have.lengthOf(20);
      expect(options).to.deep.equal(Array.from({ length: 20 }).map((_, i) => i));
    });

    it('should label the mobile page select without duplicating the selected page number', async () => {
      el.page = 1;
      await el.updateComplete;

      const select = el.renderRoot.querySelector<Select>('sl-select');

      expect(select).to.exist;
      await select!.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(select!.button).to.have.attribute('aria-label', 'Page');
    });

    it('should have a menu button with hidden pages before the last page if the current page is near the start', () => {
      const menuButton = el.renderRoot.querySelector('sl-menu-button'),
        pages = Array.from(menuButton?.querySelectorAll('sl-menu-item') ?? []).map(o =>
          o.textContent?.trim()
        );

      expect(menuButton).to.exist;
      expect(pages).to.have.lengthOf(10);
      expect(pages).to.deep.equal(['10', '11', '12', '13', '14', '15', '16', '17', '18', '19']);
    });

    it('should have a menu button with hidden pages after the first page if the current page is near the end', async () => {
      el.page = 19;
      await el.updateComplete;

      const menuButton = el.renderRoot.querySelector('sl-menu-button'),
        pages = Array.from(menuButton?.querySelectorAll('sl-menu-item') ?? []).map(o =>
          o.textContent?.trim()
        );

      expect(menuButton).to.exist;
      expect(pages).to.have.lengthOf(10);
      expect(pages).to.deep.equal(['2', '3', '4', '5', '6', '7', '8', '9', '10', '11']);
    });

    it('should have two menu buttons with hidden pages if the current page is in the middle', async () => {
      el.page = 10;
      await el.updateComplete;

      const menuButtons = Array.from(el.renderRoot.querySelectorAll('sl-menu-button')),
        startPages = Array.from(menuButtons[0].querySelectorAll('sl-menu-item')).map(o =>
          o.textContent?.trim()
        ),
        endPages = Array.from(menuButtons[1].querySelectorAll('sl-menu-item')).map(o =>
          o.textContent?.trim()
        );

      expect(menuButtons).to.have.lengthOf(2);
      expect(startPages).to.deep.equal(['2', '3', '4', '5', '6', '7']);
      expect(endPages).to.deep.equal(['15', '16', '17', '18', '19']);
    });

    it('should increment the current page when the next button is clicked', async () => {
      const button = el.renderRoot.querySelector<Button>(':nth-child(2 of sl-button.nav)');

      button?.click();
      await el.updateComplete;

      expect(el.page).to.equal(1);

      const currentPage = el.renderRoot.querySelector<Button>('sl-button.current');
      expect(getForwardedAccessibleName(currentPage!)).to.equal('2');
      expect(getForwardedAriaAttribute(currentPage!, 'aria-current')).to.equal('page');
    });

    it('should update the current page when a page button is clicked', async () => {
      el.renderRoot.querySelector<Button>(':nth-child(3 of sl-button.page)')?.click();
      await el.updateComplete;

      expect(el.page).to.equal(2);

      const currentPage = el.renderRoot.querySelector<Button>('sl-button.current');
      expect(getForwardedAccessibleName(currentPage!)).to.equal('3');
      expect(getForwardedAriaAttribute(currentPage!, 'aria-current')).to.equal('page');
    });

    it('should update the current page when a menu item is clicked', async () => {
      el.renderRoot.querySelector('sl-menu-item')?.click();
      await el.updateComplete;

      expect(el.page).to.equal(9);

      const currentPage = el.renderRoot.querySelector<Button>('sl-button.current');
      expect(getForwardedAccessibleName(currentPage!)).to.equal('10');
      expect(getForwardedAriaAttribute(currentPage!, 'aria-current')).to.equal('page');
    });

    it('should move focus to the selected page when a menu item is clicked', async () => {
      const menuButtons = Array.from(el.renderRoot.querySelectorAll<HTMLElement>('sl-menu-button')),
        menuButton = menuButtons.find(button =>
          Array.from(button.querySelectorAll('sl-menu-item')).some(
            item => item.textContent?.trim() === '12'
          )
        ),
        trigger = menuButton?.shadowRoot?.querySelector<Button>('sl-button');

      expect(menuButton).to.exist;
      expect(trigger).to.exist;

      const opened = new Promise<CustomEvent<boolean>>(resolve =>
        menuButton!.addEventListener('sl-toggle', event => resolve(event as CustomEvent<boolean>), {
          once: true
        })
      );

      trigger!.click();

      expect((await opened).detail).to.be.true;

      const menuItem = Array.from(menuButton!.querySelectorAll('sl-menu-item')).find(
        item => item.textContent?.trim() === '12'
      );

      expect(menuItem).to.exist;

      menuItem!.focus();

      const closed = new Promise<CustomEvent<boolean>>(resolve =>
        menuButton!.addEventListener('sl-toggle', event => resolve(event as CustomEvent<boolean>), {
          once: true
        })
      );

      menuItem!.click();

      expect((await closed).detail).to.be.false;

      await el.updateComplete;
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve(undefined)));

      const currentPage = el.renderRoot.querySelector<Button>('sl-button.current');

      expect(el.page).to.equal(11);
      expect(currentPage?.textContent?.trim()).to.equal('12');
      expect((el.renderRoot as ShadowRoot).activeElement).to.equal(currentPage);
    });

    it('should update the current page when the page property is changed', async () => {
      el.page = 5;
      await el.updateComplete;

      const currentPage = el.renderRoot.querySelector<Button>('sl-button.current');
      expect(getForwardedAccessibleName(currentPage!)).to.equal('6');
      expect(getForwardedAriaAttribute(currentPage!, 'aria-current')).to.equal('page');
    });

    it('should decrement the current page when the previous button is clicked', async () => {
      el.page = 10;
      await el.updateComplete;

      el.renderRoot.querySelector<Button>(':nth-child(1 of sl-button.nav')?.click();
      await el.updateComplete;

      expect(el.page).to.equal(9);

      const currentPage = el.renderRoot.querySelector<Button>('sl-button.current');
      expect(getForwardedAccessibleName(currentPage!)).to.equal('10');
      expect(getForwardedAriaAttribute(currentPage!, 'aria-current')).to.equal('page');
    });

    it('should emit an sl-page-change event when the page has changed', async () => {
      const onPageChange = spy();

      el.addEventListener('sl-page-change', onPageChange);
      el.renderRoot.querySelector<Button>(':nth-child(5 of sl-button.page)')?.click();
      await el.updateComplete;

      expect(onPageChange).to.have.been.calledOnce;
      expect(onPageChange).to.have.been.calledWithMatch({ detail: 4 });
    });
  });

  describe('announcement', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-paginator page="5" total-items="200"></sl-paginator>`);
    });

    it('should announce the current page after clicking the previous button', async () => {
      await waitForAnnouncement();

      const ariaNotify = spy(document, 'ariaNotify');

      el.renderRoot.querySelector<Button>(':nth-child(1 of sl-button.nav)')?.click();
      await el.updateComplete;
      await waitForAnnouncement();

      ariaNotify.restore();

      expect(ariaNotify).to.have.been.calledOnce;
      expect(ariaNotify).to.have.been.calledWith('Page 5 of 20');
    });

    it('should announce the current page after clicking the next button', async () => {
      await waitForAnnouncement();

      const ariaNotify = spy(document, 'ariaNotify');

      el.renderRoot.querySelector<Button>(':nth-child(2 of sl-button.nav)')?.click();
      await el.updateComplete;
      await waitForAnnouncement();

      ariaNotify.restore();

      expect(ariaNotify).to.have.been.calledOnce;
      expect(ariaNotify).to.have.been.calledWith('Page 7 of 20');
    });

    it('should only announce the latest page when clicking the next button quickly', async () => {
      const ariaNotify = spy(document, 'ariaNotify'),
        next = el.renderRoot.querySelector<Button>(':nth-child(2 of sl-button.nav)');

      next?.click();
      await el.updateComplete;
      next?.click();
      await el.updateComplete;
      await waitForAnnouncement();

      ariaNotify.restore();

      expect(ariaNotify).to.have.been.calledOnceWithExactly('Page 8 of 20');
    });

    it('should not announce the page when another page is selected right after', async () => {
      const ariaNotify = spy(document, 'ariaNotify');

      el.renderRoot.querySelector<Button>(':nth-child(2 of sl-button.nav)')?.click();
      await el.updateComplete;
      el.renderRoot.querySelector<Button>('sl-button.page')?.click();
      await el.updateComplete;
      await waitForAnnouncement();

      ariaNotify.restore();

      expect(el.page).to.equal(0);
      expect(ariaNotify).not.to.have.been.called;
    });

    it('should not announce the page when the page property is changed right after', async () => {
      const ariaNotify = spy(document, 'ariaNotify');

      el.renderRoot.querySelector<Button>(':nth-child(2 of sl-button.nav)')?.click();
      await el.updateComplete;
      el.page = 0;
      await el.updateComplete;
      await waitForAnnouncement();

      ariaNotify.restore();

      expect(ariaNotify).not.to.have.been.called;
    });

    it('should not announce the page after the paginator is removed', async () => {
      const ariaNotify = spy(document, 'ariaNotify');

      el.renderRoot.querySelector<Button>(':nth-child(2 of sl-button.nav)')?.click();
      el.remove();
      await waitForAnnouncement();

      ariaNotify.restore();

      expect(ariaNotify).not.to.have.been.called;
    });
  });

  describe('dataSource', () => {
    let ds: ListDataSource;

    beforeEach(async () => {
      ds = new ArrayListDataSource(Array.from({ length: 80 }, (_, index) => ({ nr: index + 1 })));

      el = await fixture(html`<sl-paginator .dataSource=${ds}></sl-paginator>`);
    });

    it('should have sane defaults', () => {
      expect(el.page).to.equal(0);
      expect(el.pageSize).to.equal(10);
      expect(el.totalItems).to.equal(80);
    });

    it('should update the paginator when the data source changes', async () => {
      ds.setPage(5);
      ds.setPageSize(15);
      ds.update();
      await el.updateComplete;

      expect(el.page).to.equal(5);
      expect(el.pageSize).to.equal(15);

      const currentPage = el.renderRoot.querySelector<Button>('sl-button.current');
      expect(getForwardedAccessibleName(currentPage!)).to.equal('6');
    });

    it('should update the data source when the current page changes', async () => {
      el.renderRoot.querySelector<Button>(':nth-child(2 of sl-button.nav)')?.click();
      await el.updateComplete;

      expect(ds.page).to.equal(1);
    });

    it('should set the current page to the first page when the page size changes', async () => {
      ds.setPageSize(5);
      ds.update();
      await el.updateComplete;

      expect(el.page).to.equal(0);
    });

    it('should set the current page to the first page when the size has changed', async () => {
      stub(ds, 'size').get(() => 100);

      ds.update();
      await el.updateComplete;

      expect(el.page).to.equal(0);
    });

    it('should announce the current page when the page size has changed', async () => {
      await waitForAnnouncement();

      const ariaNotify = spy(document, 'ariaNotify');

      ds.setPageSize(5);
      ds.update();
      await el.updateComplete;
      await waitForAnnouncement();

      ariaNotify.restore();

      expect(ariaNotify).to.have.been.calledOnce;
      expect(ariaNotify).to.have.been.calledWith('Page 1 of 16');
    });

    it('should announce the current page when the size has changed', async () => {
      await waitForAnnouncement();

      const ariaNotify = spy(document, 'ariaNotify');

      stub(ds, 'size').get(() => 100);
      ds.update();
      await el.updateComplete;
      await waitForAnnouncement();

      ariaNotify.restore();

      expect(ariaNotify).to.have.been.calledOnce;
      expect(ariaNotify).to.have.been.calledWith('Page 1 of 10');
    });
  });

  describe('width', () => {
    it('should have a large width when there is enough space', async () => {
      el = await fixture(html`<sl-paginator total-items="200"></sl-paginator>`);
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(el).to.have.attribute('width', 'lg');
      expect(el.width).to.equal('lg');
    });

    it('should have a medium width when there is limited space', async () => {
      el = await fixture(
        html`<sl-paginator total-items="200" style="inline-size: 500px;"></sl-paginator>`
      );
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(el).to.have.attribute('width', 'md');
      expect(el.width).to.equal('md');
    });

    it('should have a small width when there is very limited space', async () => {
      el = await fixture(
        html`<sl-paginator total-items="200" style="inline-size: 450px;"></sl-paginator>`
      );
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(el).to.have.attribute('width', 'sm');
      expect(el.width).to.equal('sm');
    });

    it('should have an extra small width when there is very limited space', async () => {
      el = await fixture(
        html`<sl-paginator total-items="200" style="inline-size: 400px;"></sl-paginator>`
      );
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(el).to.have.attribute('width', 'xs');
      expect(el.width).to.equal('xs');
    });

    it('should not grow larger than the initial set width', async () => {
      el = await fixture(html`<sl-paginator total-items="200" width="md"></sl-paginator>`);
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(el).to.have.attribute('width', 'md');
      expect(el.width).to.equal('md');
    });

    it('should shrink smaller than the initial set width', async () => {
      el = await fixture(
        html`<sl-paginator total-items="200" width="md" style="inline-size: 400px;"></sl-paginator>`
      );
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(el).to.have.attribute('width', 'xs');
      expect(el.width).to.equal('xs');
    });

    describe('visible pages', () => {
      beforeEach(async () => {
        el = await fixture(html`<sl-paginator total-items="200"></sl-paginator>`);

        await new Promise(resolve => setTimeout(resolve, 100));
      });

      it('should display 10 pages when the width is lg', () => {
        const buttons = Array.from(el.renderRoot.querySelectorAll<Button>('sl-button.page')).filter(
          button => button.style.display !== 'none'
        );

        expect(buttons).to.have.lengthOf(10);
      });

      it('should display 8 pages when the width is md', async () => {
        el.width = 'md';
        await el.updateComplete;

        const buttons = Array.from(el.renderRoot.querySelectorAll<Button>('sl-button.page')).filter(
          button => button.style.display !== 'none'
        );

        expect(buttons).to.have.lengthOf(8);
      });

      it('should display 6 pages when the width is sm', async () => {
        el.width = 'sm';
        await el.updateComplete;

        const buttons = Array.from(el.renderRoot.querySelectorAll<Button>('sl-button.page')).filter(
          button => button.style.display !== 'none'
        );

        expect(buttons).to.have.lengthOf(6);
      });

      it('should display the select instead when the width is xs', async () => {
        const wrapper = el.renderRoot.querySelector('.wrapper')!;

        expect(getComputedStyle(wrapper).display).to.equal('none');

        el.width = 'xs';
        await el.updateComplete;

        expect(getComputedStyle(wrapper).display).not.to.equal('none');
      });

      it('should not show any buttons when the width is xs', async () => {
        el.width = 'xs';
        await el.updateComplete;

        const buttons = Array.from(el.renderRoot.querySelectorAll<Button>('sl-button')).filter(
          b => getComputedStyle(b).display !== 'none'
        );

        expect(buttons).to.have.lengthOf(0);
      });

      it('should not wrap page numbers in select options when the width is xs', async () => {
        el.width = 'xs';
        await el.updateComplete;

        const option = el.renderRoot.querySelector<Option>('sl-option:nth-of-type(10)')!,
          wrapper = option.renderRoot.querySelector('[part="wrapper"]')!;

        expect(getComputedStyle(wrapper).whiteSpace).to.equal('nowrap');
      });
    });
  });
});
