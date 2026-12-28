import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { spy } from 'sinon';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import './register.js';
import { TabGroup, type TabsAlignment } from './tab-group.js';
import { type Tab } from './tab.js';

describe('sl-tab-group', () => {
  let el: TabGroup;

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-tab-group>
          <sl-tab>Tab 1</sl-tab>
          <sl-tab>Tab 2</sl-tab>
          <sl-tab disabled>Tab 3</sl-tab>
          <sl-tab-panel>Panel 1</sl-tab-panel>
          <sl-tab-panel>Panel 2</sl-tab-panel>
          <sl-tab-panel>Panel 3</sl-tab-panel>
        </sl-tab-group>
      `);

      // We need to wait for the RovingTabindexController to do its thing
      await new Promise(resolve => setTimeout(resolve, 50));
    });

    it('should have a horizontal layout', () => {
      expect(el).not.to.have.attribute('vertical');
      expect(el.vertical).not.to.be.true;
    });

    it('should have a vertical layout when set', async () => {
      el.vertical = true;
      await el.updateComplete;

      expect(el).to.have.attribute('vertical');
    });

    it('should align tabs to start', () => {
      expect(el).not.to.have.attribute('align-tabs');
      expect(el.alignTabs).to.be.undefined;
    });

    ['start', 'center', 'end', 'stretch'].forEach(align => {
      it(`should support ${align} alignment of tabs`, async () => {
        el.alignTabs = align as TabsAlignment;
        await el.updateComplete;

        expect(el).to.have.attribute('align-tabs', align);
        expect(el.renderRoot.querySelector('.fade-container')).to.have.style(
          'justify-content',
          align === 'start' ? 'normal' : align
        );
      });
    });

    it('should link the tabs to the panels', () => {
      const tabs = el.querySelectorAll('sl-tab'),
        panels = el.querySelectorAll('sl-tab-panel');

      tabs.forEach((tab, i) => {
        expect(tab).to.have.attribute('id');
        expect(tab).to.have.attribute('aria-controls', panels[i].id);
        expect(panels[i]).to.have.attribute('id');
        expect(panels[i]).to.have.attribute('aria-labelledby', tab.id);
      });
    });

    it('should have a tablist with role tablist', () => {
      const tablist = el.renderRoot.querySelector('[part="tablist"]');

      expect(tablist).to.exist;
      expect(tablist).to.have.attribute('role', 'tablist');
    });

    it('should not have a menu button', async () => {
      await el.updateComplete;
      const menuButton = el.renderRoot.querySelector('sl-menu-button');

      expect(menuButton).not.to.exist;
    });

    it('should not have a selected tab', () => {
      const tabs = el.querySelectorAll('sl-tab[selected]'),
        panels = el.querySelectorAll('sl-tab-panel[aria-hidden="false"]');

      expect(tabs).to.have.lengthOf(0);
      expect(panels).to.have.lengthOf(0);
    });

    it('should select the second tab when clicked', () => {
      el.querySelector<HTMLElement>('sl-tab:nth-of-type(2)')?.click();

      const tabs = el.querySelectorAll('sl-tab[selected]'),
        panels = el.querySelectorAll('sl-tab-panel[aria-hidden="false"]');

      expect(tabs).to.have.lengthOf(1);
      expect(tabs[0]).to.have.text('Tab 2');
      expect(panels).to.have.lengthOf(1);
      expect(panels[0]).to.have.text('Panel 2');
    });

    it('should emit an sl-tab-change event when the tab changes', () => {
      const onTabChange = spy();

      let selectedTabIndex = -1;
      el.addEventListener('sl-tab-change', event => {
        onTabChange();

        selectedTabIndex = event.detail;
      });

      el.querySelector<HTMLElement>('sl-tab:nth-of-type(2)')?.click();

      expect(onTabChange).to.have.been.calledOnce;
      expect(selectedTabIndex).to.equal(1);
    });

    it('should support keyboard navigation using the arrow keys, including disabled tabs', async () => {
      const tabs = el.querySelectorAll('sl-tab');

      tabs[0].focus();

      expect(document.activeElement).to.equal(tabs[0]);

      await userEvent.keyboard('{ArrowRight}');
      await el.updateComplete;

      expect(document.activeElement).to.equal(tabs[1]);

      // Third tab is disabled, but should still be focusable
      await userEvent.keyboard('{ArrowRight}');
      await el.updateComplete;

      expect(document.activeElement).to.equal(tabs[2]);

      await userEvent.keyboard('{ArrowRight}');
      await el.updateComplete;

      expect(document.activeElement).to.equal(tabs[0]);

      await userEvent.keyboard('{ArrowLeft}');
      await el.updateComplete;

      expect(document.activeElement).to.equal(tabs[2]);
    });

    it('should focus a disabled tab using the End key', async () => {
      const tabs = el.querySelectorAll('sl-tab');

      tabs[0].focus();
      await userEvent.keyboard('{End}');
      await el.updateComplete;

      expect(document.activeElement).to.equal(tabs[2]);
    });

    it('should mark the disabled tab with aria-disabled', () => {
      const tabs = el.querySelectorAll('sl-tab');

      expect(tabs[0]).not.to.have.attribute('aria-disabled');
      expect(tabs[1]).not.to.have.attribute('aria-disabled');
      expect(tabs[2]).to.have.attribute('aria-disabled', 'true');
    });

    it('should not select a disabled tab when pressing the Enter key', async () => {
      const onTabChange = spy(),
        tabs = el.querySelectorAll('sl-tab');

      el.addEventListener('sl-tab-change', onTabChange);

      tabs[0].focus();
      await userEvent.keyboard('{End}');
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      expect(tabs[2]).not.to.have.attribute('selected');
      expect(el.querySelectorAll('sl-tab-panel')[2]).to.have.attribute('aria-hidden', 'true');
      expect(onTabChange).not.to.have.been.called;
    });

    it('should not select a disabled tab when pressing the Space key', async () => {
      const onTabChange = spy(),
        tabs = el.querySelectorAll('sl-tab');

      el.addEventListener('sl-tab-change', onTabChange);

      tabs[0].focus();
      await userEvent.keyboard('{End}');
      await userEvent.keyboard(' ');
      await el.updateComplete;

      expect(tabs[2]).not.to.have.attribute('selected');
      expect(el.querySelectorAll('sl-tab-panel')[2]).to.have.attribute('aria-hidden', 'true');
      expect(onTabChange).not.to.have.been.called;
    });

    it('should not select a disabled tab when clicked', async () => {
      const onTabChange = spy(),
        tabs = el.querySelectorAll('sl-tab');

      el.addEventListener('sl-tab-change', onTabChange);

      tabs[2].click();
      await el.updateComplete;

      expect(tabs[2]).not.to.have.attribute('selected');
      expect(el.querySelectorAll('sl-tab-panel')[2]).to.have.attribute('aria-hidden', 'true');
      expect(onTabChange).not.to.have.been.called;
    });

    it('should select a different tab when pressing the Enter key', async () => {
      const first = el.querySelector<HTMLElement>('sl-tab:first-of-type');

      first?.focus();

      await userEvent.keyboard('{ArrowRight}');
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve));

      const selectedTab = el.querySelector('sl-tab[selected]') as HTMLElement,
        selectedPanel = el.querySelector('sl-tab-panel[aria-hidden="false"]') as HTMLElement;

      expect(selectedTab).to.have.text('Tab 2');
      expect(selectedPanel).to.have.text('Panel 2');
    });

    it('should select a different tab when pressing the Space key', async () => {
      const first = el.querySelector<HTMLElement>('sl-tab:first-of-type');

      first?.focus();

      // Wraps around to the disabled third tab first, then moves to the second tab
      await userEvent.keyboard('{ArrowLeft}');
      await userEvent.keyboard('{ArrowLeft}');
      await userEvent.keyboard('{Space}');

      const selectedTab = el.querySelector('sl-tab[selected]') as HTMLElement,
        selectedPanel = el.querySelector('sl-tab-panel[aria-hidden="false"]') as HTMLElement;

      expect(selectedTab).to.have.text('Tab 2');
      expect(selectedPanel).to.have.text('Panel 2');
    });
  });

  describe('page scrolling', () => {
    let scroller: HTMLElement;

    beforeEach(async () => {
      scroller = await fixture(html`
        <div style="block-size: 200px; overflow: auto">
          <sl-tab-group>
            <sl-tab selected>Selected</sl-tab>
            <sl-tab>Regular</sl-tab>
            <sl-tab disabled>Disabled</sl-tab>
            <sl-tab href="javascript:void(0)">Link</sl-tab>
          </sl-tab-group>
          <div style="block-size: 2000px"></div>
        </div>
      `);

      // We need to wait for the RovingTabindexController to do its thing
      await new Promise(resolve => setTimeout(resolve, 50));
    });

    ['Selected', 'Regular', 'Disabled', 'Link'].forEach((name, index) => {
      it(`should not scroll when pressing Space on a tab: ${name.toLowerCase()}`, async () => {
        const tab = scroller.querySelectorAll('sl-tab')[index];

        tab.focus();
        expect(document.activeElement).to.equal(tab);

        await userEvent.keyboard('{Space}');

        // Keyboard scrolling is animated, so give it time to start
        await new Promise(resolve => setTimeout(resolve, 200));

        expect(scroller.scrollTop).to.equal(0);
        expect(tab.hasAttribute('selected')).to.equal(name !== 'Disabled');
      });
    });
  });

  describe('activation', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-tab-group>
          <sl-tab selected>Tab 1</sl-tab>
          <sl-tab>Tab 2</sl-tab>
          <sl-tab>Tab 3</sl-tab>
        </sl-tab-group>
      `);

      // We need to wait for the RovingTabindexController to do its thing
      await new Promise(resolve => setTimeout(resolve, 50));
    });

    it('should not have an explicit activation', () => {
      expect(el.activation).to.be.undefined;
    });

    it('should default to manual activation', () => {
      const tab = el.querySelector<Tab>('sl-tab:nth-of-type(2)');

      tab?.focus();

      expect(tab).not.to.have.attribute('selected');
      expect(tab?.selected).not.to.be.true;
    });

    it('should have automatic activation when set', async () => {
      const tab = el.querySelector<Tab>('sl-tab:nth-of-type(2)');

      el.activation = 'auto';
      await el.updateComplete;

      tab?.focus();

      expect(tab).to.have.attribute('selected');
      expect(tab?.selected).to.be.true;
    });

    it('should not select a disabled tab on focus with automatic activation', async () => {
      const onTabChange = spy(),
        tab = el.querySelector<Tab>('sl-tab:nth-of-type(2)')!;

      el.addEventListener('sl-tab-change', onTabChange);
      el.activation = 'auto';
      tab.disabled = true;
      await el.updateComplete;
      await tab.updateComplete;

      tab.focus();

      expect(document.activeElement).to.equal(tab);
      expect(tab).not.to.have.attribute('selected');
      expect(el.querySelector('sl-tab:first-of-type')).to.have.attribute('selected');
      expect(onTabChange).not.to.have.been.called;
    });
  });

  describe('selected', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-tab-group>
          <sl-tab>Tab 1</sl-tab>
          <sl-tab selected>Tab 2</sl-tab>
          <sl-tab>Tab 3</sl-tab>
          <sl-tab-panel>Panel 1</sl-tab-panel>
          <sl-tab-panel>Panel 2</sl-tab-panel>
          <sl-tab-panel>Panel 3</sl-tab-panel>
        </sl-tab-group>
      `);
    });

    it('should select the second tab by default', () => {
      expect(el.querySelector('sl-tab[selected]')).to.have.text('Tab 2');
      expect(el.querySelector('sl-tab-panel[aria-hidden="false"]')).to.have.text('Panel 2');
    });

    it('should not scroll the page when the tab group is resized', async () => {
      const scrollTo = spy(window, 'scrollTo');

      el.style.width = '200px';
      await el.updateComplete;
      await new Promise(resolve => requestAnimationFrame(resolve));

      expect(scrollTo).not.to.have.been.called;

      scrollTo.restore();
    });
  });

  describe('no panels', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-tab-group>
          <sl-tab>Tab 1</sl-tab>
          <sl-tab>Tab 2</sl-tab>
        </sl-tab-group>
      `);
    });

    it('should not have put aria-controls attributes on the tabs', () => {
      const noControls = Array.from(el.querySelectorAll('sl-tab')).every(
        tab => !tab.hasAttribute('aria-controls')
      );

      expect(noControls).to.be.true;
    });
  });

  describe('horizontal overflow', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-tab-group style="width: 50px">
          <sl-tab>Tab 1</sl-tab>
          <sl-tab>Tab 2</sl-tab>
          <sl-tab disabled>Tab 3</sl-tab>
          <sl-tab-panel>Panel 1</sl-tab-panel>
          <sl-tab-panel>Panel 2</sl-tab-panel>
          <sl-tab-panel>Panel 3</sl-tab-panel>
        </sl-tab-group>
      `);

      // We need to wait for the RovingTabindexController to do its thing
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    it('should have a menu button', () => {
      const menuButton = el.renderRoot.querySelector('sl-menu-button');

      expect(menuButton).to.exist;
    });

    it('should have menu items for all the tabs', () => {
      const menuItems = Array.from(el.renderRoot.querySelectorAll('sl-menu-item')).map(menuItem =>
        menuItem.textContent?.trim()
      );

      expect(menuItems).to.eql(['Tab 1', 'Tab 2', 'Tab 3']);
    });

    it('should disable the menu items for disabled tabs', () => {
      const menuItems = Array.from(el.renderRoot.querySelectorAll('sl-menu-item')).map(
        menuItem => menuItem.getAttribute('aria-disabled') === 'true'
      );

      expect(menuItems).to.eql([false, false, true]);
    });

    it('should select the tab when clicking a menu item', () => {
      el.renderRoot.querySelector<HTMLElement>('sl-menu-item:nth-of-type(2)')?.click();

      const selectedTab = el.querySelector('sl-tab[selected]') as HTMLElement,
        selectedPanel = el.querySelector('sl-tab-panel[aria-hidden="false"]') as HTMLElement;

      expect(selectedTab).to.have.text('Tab 2');
      expect(selectedPanel).to.have.text('Panel 2');
    });

    it('should not change the selected tab or panel when clicking a disabled menu item', () => {
      const secondItem = el.renderRoot.querySelector<HTMLElement>('sl-menu-item:nth-of-type(2)'),
        disabledItem = el.renderRoot.querySelector<HTMLElement>('sl-menu-item:nth-of-type(3)');

      secondItem?.click();
      disabledItem?.click();

      const selectedTab = el.querySelector('sl-tab[selected]') as HTMLElement,
        selectedPanel = el.querySelector('sl-tab-panel[aria-hidden="false"]') as HTMLElement;

      expect(selectedTab).to.have.text('Tab 2');
      expect(selectedPanel).to.have.text('Panel 2');
    });
  });

  describe('vertical overflow', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-tab-group style="height: 50px" vertical>
          <sl-tab>Tab 1</sl-tab>
          <sl-tab>Tab 2</sl-tab>
          <sl-tab disabled>Tab 3</sl-tab>
          <sl-tab-panel>Panel 1</sl-tab-panel>
          <sl-tab-panel>Panel 2</sl-tab-panel>
          <sl-tab-panel>Panel 3</sl-tab-panel>
        </sl-tab-group>
      `);

      // We need to wait for the RovingTabindexController to do its thing
      await new Promise(resolve => setTimeout(resolve, 100));
    });

    it('should have a menu button', async () => {
      await el.updateComplete;
      const menuButton = el.renderRoot.querySelector('sl-menu-button');

      expect(menuButton).to.exist;
    });
  });

  describe('links with menu button', () => {
    let tab: Tab;
    let link: HTMLAnchorElement;

    beforeEach(async () => {
      el = await fixture(html`
        <sl-tab-group style="width: 50px">
          <sl-tab href="javascript:void(0)">One</sl-tab>
          <sl-tab href="javascript:void(0)">Two</sl-tab>
          <sl-tab disabled href="javascript:void(0)">Disabled</sl-tab>
          <sl-tab href="javascript:void(0)">Four</sl-tab>
        </sl-tab-group>
      `);

      // We need to wait for the RovingTabindexController to do its thing
      await new Promise(resolve => setTimeout(resolve, 100));

      tab = el.querySelector('sl-tab')!;
      link = tab.renderRoot.querySelector('a')!;
    });

    it('should have a menu button', async () => {
      await el.updateComplete;

      const menuButton = el.renderRoot.querySelector('sl-menu-button');

      expect(menuButton).to.exist;
    });

    it('should click the tab link when the user clicks the menu item', () => {
      const onClick = spy();

      link.addEventListener('click', onClick);

      const menuButton = el.renderRoot.querySelector('sl-menu-button'),
        menuItems = menuButton!.querySelectorAll('sl-menu-item');

      menuItems[0].click();

      expect(onClick).to.have.been.called;
    });
  });
});
