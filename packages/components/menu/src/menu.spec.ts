import '@sl-design-system/switch/register.js';
import { fixture, oneEvent } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { type SinonSpy, spy, stub } from 'sinon';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { type MenuItem } from './menu-item.js';
import { type Menu } from './menu.js';
import './register.js';

describe('sl-menu', () => {
  let el: Menu;

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-menu>
          <sl-menu-item>Item 1</sl-menu-item>
          <sl-menu-item aria-disabled="true">Item 2</sl-menu-item>
          <sl-menu-item>
            Item 3
            <sl-menu slot="submenu">
              <sl-menu-item>Subitem 1</sl-menu-item>
              <sl-menu-item>Subitem 2</sl-menu-item>
            </sl-menu>
          </sl-menu-item>
        </sl-menu>
      `);
    });

    it('should have a menu role', () => {
      expect(el).to.have.attribute('role', 'menu');
    });

    it('should be a popover', () => {
      expect(el).to.have.attribute('popover');
    });

    it('should return undefined for deepestOpenMenu when closed', () => {
      expect(el.deepestOpenMenu).to.be.undefined;

      el.showPopover();

      expect(el.deepestOpenMenu).to.equal(el);

      el.hidePopover();

      expect(el.deepestOpenMenu).to.be.undefined;
    });

    it('should have a position', () => {
      expect(el.position).to.equal('right-start');
    });

    it('should not have an offset', () => {
      expect(el.offset).to.be.undefined;
    });

    it('should not have a selects mode', () => {
      expect(el.selects).to.be.undefined;
    });

    it('should not indent the menu items', () => {
      const slot = el.renderRoot.querySelector('slot')!;

      expect(slot).to.have.attribute('style', '--sl-menu-item-indent: 0');
    });
  });

  describe('anchor positioning', () => {
    const waitForLayout = () =>
      new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    let anchor: HTMLButtonElement;

    beforeEach(async () => {
      anchor = document.createElement('button');
      document.body.append(anchor);

      el = await fixture(html`
        <sl-menu>
          <sl-menu-item>Item 1</sl-menu-item>
        </sl-menu>
      `);

      el.anchorElement = anchor;
    });

    afterEach(() => anchor.remove());

    it('should close a standalone menu when its trigger is clicked again', async () => {
      anchor.addEventListener('click', () => el.togglePopover());

      await userEvent.click(anchor);
      await waitForLayout();

      expect(el).to.match(':popover-open');

      await userEvent.click(anchor);
      await waitForLayout();

      expect(el).not.to.match(':popover-open');
    });

    it('should position the menu and reflect the open state after native popovertarget activation', async () => {
      anchor.setAttribute('popovertarget', el.id);
      anchor.style.cssText = 'position: fixed; top: 200px; left: 100px';
      el.anchorElement = undefined;
      el.style.positionAnchor = '--missing-anchor';

      await userEvent.click(anchor);
      await waitForLayout();

      expect(el).to.match(':popover-open');
      expect(anchor).to.have.attribute('aria-expanded', 'true');
      expect(el.getBoundingClientRect().left).to.be.closeTo(
        anchor.getBoundingClientRect().right + 6,
        1
      );

      await userEvent.click(anchor);
      await waitForLayout();

      expect(el).not.to.match(':popover-open');
      expect(anchor).to.have.attribute('aria-expanded', 'false');
    });

    describe('boolean-only togglePopover', () => {
      beforeEach(() => {
        const toggle = HTMLElement.prototype.togglePopover,
          legacyToggle = stub(HTMLElement.prototype, 'togglePopover').callsFake(force =>
            force === undefined ? toggle.call(el) : toggle.call(el, Boolean(force))
          );

        return () => legacyToggle.restore();
      });

      it('should keep a closed menu closed when passed false', () => {
        expect(el.togglePopover(false)).to.equal(false);
        expect(el).not.to.match(':popover-open');
      });

      it('should keep a closed menu closed when force is false in the options', () => {
        expect(el.togglePopover({ force: false })).to.equal(false);
        expect(el).not.to.match(':popover-open');
      });

      it('should toggle without a force argument', () => {
        expect(el.togglePopover()).to.equal(true);
        expect(el.togglePopover()).to.equal(false);
      });
    });

    it('should use the anchor as the default popover source when toggling', () => {
      anchor.style.cssText = 'position: fixed; top: 200px; left: 100px';

      expect(el.togglePopover(true)).to.equal(true);
      expect(el.getBoundingClientRect().left).to.be.closeTo(
        anchor.getBoundingClientRect().right + 6,
        1
      );

      expect(anchor.style.anchorName).to.equal('');
      expect(el.togglePopover(false)).to.equal(false);
    });

    it('should use the anchor attribute when no anchorElement is set', () => {
      anchor.id = 'menu-trigger';
      anchor.style.cssText = 'position: fixed; top: 200px; left: 100px';

      el.anchorElement = undefined;
      el.setAttribute('anchor', anchor.id);

      el.showPopover();

      expect(el.getBoundingClientRect().left).to.be.closeTo(
        anchor.getBoundingClientRect().right + 6,
        1
      );

      expect(anchor).to.have.attribute('aria-expanded', 'true');
    });

    it('should respect an explicit source for one opening', () => {
      const other = document.createElement('button');

      other.style.cssText = 'position: fixed; top: 200px; left: 300px';
      document.body.append(other);

      try {
        el.showPopover({ source: other });

        expect(el.getBoundingClientRect().left).to.be.closeTo(
          other.getBoundingClientRect().right + 6,
          1
        );
        expect(other).to.have.attribute('aria-expanded', 'true');

        el.hidePopover();
        el.togglePopover();

        expect(anchor).to.have.attribute('aria-expanded', 'true');
        expect(other).not.to.have.attribute('aria-expanded');
      } finally {
        other.remove();
      }
    });

    it('should flip before scrolling when the menu fits on the other side', async () => {
      anchor.style.cssText = 'position: fixed; bottom: 100px; left: 100px';
      el.position = 'bottom-start';
      el.style.blockSize = '250px';
      await el.updateComplete;

      el.showPopover();
      await waitForLayout();

      const rect = el.getBoundingClientRect();

      expect(rect.height).to.be.closeTo(250, 1);
      expect(rect.bottom).to.be.closeTo(anchor.getBoundingClientRect().top - 6, 1);
    });

    it('should preserve an existing CSS anchor name', () => {
      const style = document.createElement('style');

      style.textContent =
        '.menu-test-anchor { anchor-name: --existing-anchor, --secondary-anchor !important }';
      document.head.append(style);
      anchor.classList.add('menu-test-anchor');

      try {
        el.showPopover();

        expect(getComputedStyle(anchor).anchorName).to.equal(
          '--existing-anchor, --secondary-anchor'
        );

        el.remove();

        expect(anchor.style.anchorName).to.equal('');
      } finally {
        style.remove();
      }
    });

    it('should target the specified anchor when another element has the same CSS name', async () => {
      const duplicate = document.createElement('button');

      anchor.style.cssText = 'position: fixed; top: 200px; left: 100px; anchor-name: --shared';
      duplicate.style.cssText = 'position: fixed; top: 400px; left: 600px; anchor-name: --shared';
      anchor.after(duplicate);
      el.position = 'right-start';

      try {
        el.showPopover();
        await waitForLayout();

        expect(el.getBoundingClientRect().left).to.be.closeTo(
          anchor.getBoundingClientRect().right + 6,
          1
        );
        expect(duplicate.style.anchorName).to.equal('--shared');
      } finally {
        duplicate.remove();
      }
    });

    describe('menus sharing a trigger', () => {
      let trigger: HTMLElement, second: Menu;

      beforeEach(async () => {
        trigger = document.createElement('sl-button');
        second = await fixture<Menu>(
          html`<sl-menu popover="manual"><sl-menu-item>Second</sl-menu-item></sl-menu>`
        );
        document.body.append(trigger);

        el.popover = 'manual';
        el.anchorElement = trigger;
        second.anchorElement = trigger;
      });

      afterEach(() => {
        el.remove();
        second.remove();
        trigger.remove();
      });

      function checkSharedAnchor(removed: Menu, remaining: Menu) {
        anchor.style.setProperty('anchor-name', 'none', 'important');
        el.anchorElement = anchor;
        second.anchorElement = anchor;

        el.showPopover();
        second.showPopover();

        removed.remove();

        expect(remaining.getBoundingClientRect().left).to.be.closeTo(
          anchor.getBoundingClientRect().right + 6,
          1
        );

        remaining.remove();

        expect(anchor.style.anchorName).to.equal('none');
        expect(anchor.style.getPropertyPriority('anchor-name')).to.equal('important');
      }

      function checkSharedTrigger(first: Menu, remaining: Menu, action: 'close' | 'remove') {
        el.showPopover();
        second.showPopover();

        expect(trigger).to.have.attribute('aria-expanded', 'true');
        expect(trigger).to.have.attribute('popover-opened');

        const dismiss = (menu: Menu) => (action === 'close' ? menu.hidePopover() : menu.remove());

        dismiss(first);

        expect(remaining).to.match(':popover-open');
        expect(trigger).to.have.attribute('aria-expanded', 'true');
        expect(trigger).to.have.attribute('popover-opened');

        dismiss(remaining);

        if (action === 'close') {
          expect(trigger).to.have.attribute('aria-expanded', 'false');
        } else {
          expect(trigger).not.to.have.attribute('aria-expanded');
        }

        expect(trigger).not.to.have.attribute('popover-opened');
      }

      it('should preserve the anchor after removing the first menu', () =>
        checkSharedAnchor(el, second));

      it('should preserve the anchor after removing the second menu', () =>
        checkSharedAnchor(second, el));

      it('should keep the trigger expanded when the first menu closes', () =>
        checkSharedTrigger(el, second, 'close'));

      it('should keep the trigger expanded when the second menu closes', () =>
        checkSharedTrigger(second, el, 'close'));

      it('should keep the trigger expanded when the first menu is removed', () =>
        checkSharedTrigger(el, second, 'remove'));

      it('should keep the trigger expanded when the second menu is removed', () =>
        checkSharedTrigger(second, el, 'remove'));

      it('should keep a shared trigger expanded when another menu opening is canceled', async () => {
        second.addEventListener('beforetoggle', event => event.preventDefault(), { once: true });

        el.showPopover();
        second.showPopover();
        await new Promise(resolve => requestAnimationFrame(resolve));

        expect(el).to.match(':popover-open');
        expect(second).not.to.match(':popover-open');
        expect(trigger).to.have.attribute('aria-expanded', 'true');
        expect(trigger).to.have.attribute('popover-opened');
      });
    });

    it('should preserve anchor names added externally while linked', () => {
      anchor.style.anchorName = '--existing';

      el.showPopover();
      anchor.style.anchorName += ', --external';

      el.remove();

      expect(anchor.style.anchorName).to.equal('--existing, --external');
    });

    it('should restore the previous inline anchor name declaration', () => {
      anchor.style.setProperty('anchor-name', 'none', 'important');

      el.showPopover();

      expect(anchor.style.anchorName).to.equal('none');

      el.remove();

      expect(anchor.style.getPropertyValue('anchor-name')).to.equal('none');
      expect(anchor.style.getPropertyPriority('anchor-name')).to.equal('important');
    });

    it('should detect a flipped menu overlapping the anchor with a negative offset', async () => {
      anchor.style.cssText = 'position: fixed; top: 200px; right: 10px; width: 100px';
      el.position = 'right-start';
      el.offset = -6;
      await el.updateComplete;

      el.showPopover();
      await waitForLayout();

      expect(el.getBoundingClientRect().right).to.be.closeTo(
        anchor.getBoundingClientRect().left + 6,
        1
      );
      expect(el.getPositionSide()).to.equal('left');
    });

    it('should resolve right when a negative offset moves the menu center left of the anchor center', async () => {
      anchor.style.cssText = 'position: fixed; top: 200px; left: 300px; width: 200px';
      el.style.inlineSize = '60px';
      el.position = 'right-start';
      el.offset = -150;
      await el.updateComplete;

      el.showPopover();
      await waitForLayout();

      expect(el.getBoundingClientRect().left).to.be.closeTo(350, 1);
      expect(el.getPositionSide()).to.equal('right');
    });

    it('should resolve top when a negative offset moves the menu center below the anchor center', async () => {
      anchor.style.cssText = 'position: fixed; top: 200px; left: 300px; height: 200px';
      el.style.blockSize = '60px';
      el.position = 'top-start';
      el.offset = -150;
      await el.updateComplete;

      el.showPopover();
      await waitForLayout();

      expect(el.getBoundingClientRect().bottom).to.be.closeTo(350, 1);
      expect(el.getPositionSide()).to.equal('top');
    });

    async function checkLabelResize(fallback: boolean) {
      anchor.style.cssText = `position: fixed; top: 100px; left: ${fallback ? 500 : 80}px`;
      el.position = fallback ? 'bottom-end' : 'bottom';
      await el.updateComplete;

      const supports = fallback ? stub(CSS, 'supports').returns(false) : undefined;

      try {
        el.showPopover();
        await waitForLayout();
        await waitForLayout();

        const before = el.getBoundingClientRect();

        el.querySelector('sl-menu-item')!.textContent = 'A much longer label for this menu item';

        await expect.poll(() => el.getBoundingClientRect().width).to.be.greaterThan(before.width);

        if (fallback) {
          await expect
            .poll(() => el.getBoundingClientRect().right)
            .to.be.closeTo(anchor.getBoundingClientRect().right, 1);
        } else {
          await expect.poll(() => el.getBoundingClientRect().left).to.be.closeTo(8, 1);
        }
      } finally {
        supports?.restore();
      }
    }

    it('should realign after changing a label with native positioning', () =>
      checkLabelResize(false));

    it('should realign after changing a label with fallback positioning', () =>
      checkLabelResize(true));

    it('should exclude scrollbar space from menu sizing and shifting', async () => {
      const { clientWidth, clientHeight } = document.documentElement,
        width = stub(window, 'innerWidth').value(clientWidth + 17),
        height = stub(window, 'innerHeight').value(clientHeight + 17);

      try {
        anchor.style.cssText = 'position: fixed; top: 100px; left: 100px';
        el.position = 'bottom-start';
        el.style.cssText = 'inline-size: 2000px; block-size: 2000px';
        await el.updateComplete;

        el.showPopover();
        await waitForLayout();

        const rect = el.getBoundingClientRect();

        expect(rect.left).to.be.closeTo(8, 1);
        expect(rect.right).to.be.closeTo(clientWidth - 8, 1);
        expect(rect.bottom).to.be.closeTo(clientHeight - 8, 1);
      } finally {
        width.restore();
        height.restore();
      }
    });

    it('should discard pending fallback coordinates when reopened on the same anchor', async () => {
      anchor.style.cssText = 'position: fixed; top: 100px; left: 100px';

      const supports = stub(CSS, 'supports').returns(false),
        setProperty = spy(el.style, 'setProperty');

      try {
        el.showPopover();
        await waitForLayout();

        // Start another asynchronous calculation, then reopen before it can finish.
        el.offset = 20;
        await el.updateComplete;
        el.hidePopover();

        el.offset = 6;
        await el.updateComplete;
        el.showPopover();
        await waitForLayout();

        const { right } = anchor.getBoundingClientRect();

        expect(setProperty).not.to.have.been.calledWith('--popover-x', `${right + 20}px`);
        expect(el.getBoundingClientRect().left).to.be.closeTo(right + 6, 1);
      } finally {
        setProperty.restore();
        supports.restore();
      }
    });

    async function checkViewportFlip(fallback: boolean) {
      // The menu and gap fit above the anchor, but leave only 5px at the viewport edge.
      anchor.style.cssText = 'position: fixed; top: 71px; left: 200px';
      el.position = 'top';
      el.style.blockSize = '60px';
      await el.updateComplete;

      const supports = fallback ? stub(CSS, 'supports').returns(false) : undefined;

      try {
        el.showPopover();
        await waitForLayout();

        expect(el.getBoundingClientRect().top).to.be.closeTo(
          anchor.getBoundingClientRect().bottom + 6,
          1
        );
      } finally {
        supports?.restore();
      }
    }

    it('should flip a native menu when only the viewport margin would overflow', () =>
      checkViewportFlip(false));

    it('should flip a fallback menu when only the viewport margin would overflow', () =>
      checkViewportFlip(true));

    it('should fall back when CSS anchor positioning is unavailable', async () => {
      anchor.style.cssText = 'position: fixed; top: 200px; right: 10px';

      const supports = stub(CSS, 'supports').returns(false);

      try {
        el.showPopover();

        await expect
          .poll(() => el.getBoundingClientRect().right)
          .to.be.closeTo(anchor.getBoundingClientRect().left - 6, 1);
        expect(el.getPositionSide()).to.equal('left');
      } finally {
        supports.restore();
      }
    });

    it('should fall back when the browser accepts CSS anchoring but misplaces the menu', async () => {
      anchor.style.cssText = 'position: fixed; top: 200px; left: 100px';
      el.style.positionAnchor = '--missing-anchor';

      el.showPopover();

      expect(el).to.have.attribute('data-position-fallback');

      await new Promise(resolve => requestAnimationFrame(resolve));

      expect(el.getBoundingClientRect().left).to.be.closeTo(
        anchor.getBoundingClientRect().right + 6,
        1
      );
    });

    it('should support an SVG element as the anchor', async () => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'),
        rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');

      svg.style.cssText = 'position: fixed; top: 100px; left: 100px';
      rect.setAttribute('width', '40');
      rect.setAttribute('height', '20');
      svg.append(rect);
      document.body.append(svg);

      try {
        el.anchorElement = rect;

        el.showPopover();

        await expect
          .poll(() => el.getBoundingClientRect().left)
          .to.be.closeTo(rect.getBoundingClientRect().right + 6, 1);
        expect(el.getBoundingClientRect().top).to.be.closeTo(rect.getBoundingClientRect().top, 1);
      } finally {
        svg.remove();
      }
    });

    it('should position itself relative to an anchor in a different shadow root', async () => {
      const host = document.createElement('div'),
        shadowRoot = host.attachShadow({ mode: 'open' }),
        shadowAnchor = document.createElement('button');

      shadowAnchor.style.cssText = 'position: fixed; inset: 50% auto auto 50%';
      shadowRoot.append(shadowAnchor);
      document.body.append(host);

      try {
        el.anchorElement = shadowAnchor;

        el.showPopover();

        await waitForLayout();

        const anchorRect = shadowAnchor.getBoundingClientRect(),
          menuRect = el.getBoundingClientRect();

        expect(menuRect.left).to.be.closeTo(anchorRect.right + 6, 1);
        expect(el.getPositionSide()).to.equal('right');

        el.hidePopover();
      } finally {
        host.remove();
      }
    });

    it('should position itself relative to an anchor inside a transformed ancestor', async () => {
      const container = document.createElement('div');

      container.style.transform = 'translateX(100px)';
      container.append(anchor, el);
      document.body.append(container);
      anchor.style.cssText = 'position: fixed; inset: 50% auto auto 50%';

      try {
        el.showPopover();
        await waitForLayout();

        const anchorRect = anchor.getBoundingClientRect(),
          menuRect = el.getBoundingClientRect();

        expect(menuRect.left).to.be.closeTo(anchorRect.right + 6, 1);
        expect(el.getPositionSide()).to.equal('right');
      } finally {
        container.remove();
      }
    });

    async function openAtEdge(position: Menu['position'], inset: string, direction = 'ltr') {
      anchor.style.cssText = `position: fixed; inset: ${inset}`;
      el.dir = direction;
      el.position = position;
      await el.updateComplete;

      el.showPopover();
      await waitForLayout();

      return el.getBoundingClientRect();
    }

    it('should keep right-start inside the top margin in LTR', async () => {
      const rect = await openAtEdge('right-start', '0 auto auto 50%');

      expect(rect.top).to.be.closeTo(8, 1);
    });

    it('should keep right-end inside the bottom margin in LTR', async () => {
      const rect = await openAtEdge('right-end', 'auto auto 0 50%');

      expect(document.documentElement.clientHeight - rect.bottom).to.be.closeTo(8, 1);
    });

    it('should keep right inside the top margin in LTR', async () => {
      const rect = await openAtEdge('right', '0 auto auto 50%');

      expect(rect.top).to.be.closeTo(8, 1);
    });

    it('should keep right inside the bottom margin in LTR', async () => {
      const rect = await openAtEdge('right', 'auto auto 0 50%');

      expect(document.documentElement.clientHeight - rect.bottom).to.be.closeTo(8, 1);
    });

    it('should keep bottom-start inside the left margin in LTR', async () => {
      const rect = await openAtEdge('bottom-start', '50% auto auto 0');

      expect(rect.left).to.be.closeTo(8, 1);
    });

    it('should keep bottom-end inside the right margin in LTR', async () => {
      const rect = await openAtEdge('bottom-end', '50% 0 auto auto');

      expect(document.documentElement.clientWidth - rect.right).to.be.closeTo(8, 1);
    });

    it('should keep bottom inside the left margin in LTR', async () => {
      const rect = await openAtEdge('bottom', '50% auto auto 0');

      expect(rect.left).to.be.closeTo(8, 1);
    });

    it('should keep bottom inside the right margin in LTR', async () => {
      const rect = await openAtEdge('bottom', '50% 0 auto auto');

      expect(document.documentElement.clientWidth - rect.right).to.be.closeTo(8, 1);
    });

    it('should keep bottom-start inside the right margin in RTL', async () => {
      const rect = await openAtEdge('bottom-start', '50% 0 auto auto', 'rtl');

      expect(document.documentElement.clientWidth - rect.right).to.be.closeTo(8, 1);
    });

    it('should keep bottom-end inside the left margin in RTL', async () => {
      const rect = await openAtEdge('bottom-end', '50% auto auto 0', 'rtl');

      expect(rect.left).to.be.closeTo(8, 1);
    });

    async function checkCanceledOpening(crossRoot: boolean) {
      const host = document.createElement('div'),
        trigger = document.createElement('sl-button');

      (crossRoot ? host.attachShadow({ mode: 'open' }) : host).append(trigger);
      document.body.append(host);

      el.anchorElement = trigger;
      el.style.setProperty('max-block-size', '200px', 'important');
      el.setAttribute('actual-placement', 'left-end');
      el.addEventListener('beforetoggle', event => event.preventDefault(), { once: true });

      try {
        el.showPopover();
        await waitForLayout();

        expect(el).not.to.match(':popover-open');
        expect(trigger).to.have.attribute('aria-expanded', 'false');
        expect(trigger).not.to.have.attribute('popover-opened');
        expect(el).to.have.attribute('actual-placement', 'left-end');
        expect(el.style.getPropertyValue('max-block-size')).to.equal('200px');
        expect(el.style.getPropertyPriority('max-block-size')).to.equal('important');
        expect(el.style.getPropertyValue('inset-block-start')).to.equal('');
        expect(el.style.getPropertyValue('inset-inline-start')).to.equal('');
        expect(el.style.getPropertyValue('--_menu-max-block-size')).to.equal('');
        expect(el.style.getPropertyValue('--_menu-max-inline-size')).to.equal('');

        el.showPopover();
        await waitForLayout();

        expect(el).to.match(':popover-open');
        expect(trigger).to.have.attribute('aria-expanded', 'true');
        expect(trigger).to.have.attribute('popover-opened');
      } finally {
        el.remove();
        host.remove();
      }
    }

    it('should clean up a canceled opening with an anchor in the same root', () =>
      checkCanceledOpening(false));

    it('should clean up a canceled opening with an anchor in another root', () =>
      checkCanceledOpening(true));

    it('should clear previous viewport limits when reopened without an anchor', async () => {
      anchor.style.cssText = 'position: fixed; top: 50%; left: 50%';

      el.showPopover();
      await waitForLayout();

      expect(el.style.getPropertyValue('--_menu-max-block-size')).not.to.equal('');
      expect(el.style.getPropertyValue('--_menu-max-inline-size')).not.to.equal('');

      el.hidePopover();
      el.anchorElement = undefined;

      el.showPopover();
      await waitForLayout();

      expect(el.style.getPropertyValue('--_menu-max-block-size')).to.equal('');
      expect(el.style.getPropertyValue('--_menu-max-inline-size')).to.equal('');
      expect(el.style.positionAnchor).to.equal('');
      expect(anchor).not.to.have.attribute('aria-expanded');
    });

    it('should preserve inline styles and placement across roots', async () => {
      const host = document.createElement('div'),
        shadowRoot = host.attachShadow({ mode: 'open' }),
        shadowAnchor = document.createElement('button');

      shadowRoot.append(shadowAnchor);
      document.body.append(host);

      el.anchorElement = shadowAnchor;
      el.style.setProperty('max-block-size', '300px', 'important');
      el.setAttribute('actual-placement', 'left-end');

      try {
        el.showPopover();
        await waitForLayout();

        el.hidePopover();

        expect(el.style.getPropertyValue('max-block-size')).to.equal('300px');
        expect(el.style.getPropertyPriority('max-block-size')).to.equal('important');
        expect(el.style.getPropertyValue('inset-inline-start')).to.equal('');
        expect(el).to.have.attribute('actual-placement', 'left-end');
      } finally {
        host.remove();
      }
    });

    it('should restore the old anchor when linking another anchor', () => {
      const nextAnchor = document.createElement('button');

      document.body.append(nextAnchor);
      anchor.style.setProperty('anchor-name', 'none', 'important');

      try {
        el.showPopover();
        el.hidePopover();

        el.anchorElement = nextAnchor;
        el.showPopover();

        expect(anchor.style.getPropertyValue('anchor-name')).to.equal('none');
        expect(anchor.style.getPropertyPriority('anchor-name')).to.equal('important');
        expect(anchor).not.to.have.attribute('aria-expanded');
        expect(nextAnchor).to.have.attribute('aria-expanded', 'true');
        expect(el.style.positionAnchor).to.equal(nextAnchor.style.anchorName);
      } finally {
        nextAnchor.remove();
      }
    });

    it('should map position and offset properties to CSS', async () => {
      el.position = 'bottom-end';
      el.offset = 12;
      await el.updateComplete;

      expect(el).to.have.attribute('position', 'bottom-end');
      expect(getComputedStyle(el).positionArea.split(' ').sort()).to.deep.equal(
        ['bottom', 'span-self-x-start'].sort()
      );
      expect(getComputedStyle(el).positionTryFallbacks).to.contain('flip-block flip-inline');
      expect(el.style.getPropertyValue('--_menu-offset')).to.equal('12px');
      expect(getComputedStyle(el).marginBlockStart).to.equal('12px');
      expect(getComputedStyle(el).marginInlineStart).to.equal('0px');
    });

    it('should scroll within the space available around the anchor', async () => {
      anchor.style.cssText = 'position: fixed; inset: 50% auto auto 50%';

      el.position = 'bottom';
      el.style.inlineSize = '200px';
      el.querySelector('sl-menu-item')!.style.minBlockSize = '120vh';
      await el.updateComplete;

      el.showPopover();

      await waitForLayout();

      const rect = el.getBoundingClientRect();

      expect(rect.top).to.be.at.least(0);
      expect(rect.bottom).to.be.at.most(document.documentElement.clientHeight);
      expect(el.scrollHeight).to.be.greaterThan(el.clientHeight);
    });

    it('should update available space when surrounding content moves the anchor', async () => {
      const container = document.createElement('div'),
        spacer = document.createElement('div');

      container.style.cssText = 'position: fixed; top: 50px; left: 100px';
      container.append(spacer, anchor);
      document.body.append(container);

      el.position = 'bottom-start';
      el.style.blockSize = '1000px';
      el.style.inlineSize = '180px';

      try {
        await el.updateComplete;

        el.showPopover();

        await expect
          .poll(() => el.getBoundingClientRect().bottom)
          .to.be.closeTo(document.documentElement.clientHeight - 8, 1);

        // Let the initial ResizeObserver delivery settle before moving the anchor.
        await waitForLayout();

        const previousRect = anchor.getBoundingClientRect(),
          previousLimit = el.getBoundingClientRect().height;

        spacer.style.height = '300px';

        await expect.poll(() => el.getBoundingClientRect().height).not.to.equal(previousLimit);

        const anchorRect = anchor.getBoundingClientRect(),
          menuRect = el.getBoundingClientRect(),
          expectedLimit =
            Math.max(anchorRect.top, document.documentElement.clientHeight - anchorRect.bottom) -
            6 -
            8;

        expect(anchorRect.top).to.be.closeTo(previousRect.top + 300, 1);
        expect(anchorRect.width).to.equal(previousRect.width);
        expect(anchorRect.height).to.equal(previousRect.height);
        expect(menuRect.height).to.be.closeTo(expectedLimit, 1);
        expect(menuRect.top).to.be.at.least(0);
        expect(menuRect.bottom).to.be.at.most(document.documentElement.clientHeight);
      } finally {
        el.remove();
        container.remove();
      }
    });

    it('should keep native positioning when scrolling the anchor container', async () => {
      const scroller = document.createElement('div');

      scroller.style.cssText =
        'position: fixed; top: 100px; left: 100px; height: 200px; overflow: auto';
      anchor.style.cssText = 'display: block; margin: 100px 0 400px';
      scroller.append(anchor);
      document.body.append(scroller);

      try {
        el.position = 'bottom-start';
        await el.updateComplete;

        el.showPopover();
        await waitForLayout();

        expect(el).not.to.have.attribute('data-position-fallback');

        scroller.scrollTop = 40;
        await waitForLayout();

        expect(scroller.scrollTop).to.equal(40);
        expect(el).not.to.have.attribute('data-position-fallback');
        expect(el.getBoundingClientRect().top).to.be.closeTo(
          anchor.getBoundingClientRect().bottom + 6,
          1
        );
      } finally {
        scroller.remove();
      }
    });

    async function checkScrollPosition(scrollTarget: 'inner' | 'outer' | 'slotted') {
      const host = document.createElement('div'),
        outerRoot = host.attachShadow({ mode: 'open' }),
        outerScroller = document.createElement('div'),
        innerHost = document.createElement('div'),
        innerRoot = innerHost.attachShadow({ mode: 'open' }),
        innerScroller = document.createElement('div'),
        content = document.createElement('div');

      host.style.cssText = 'position: fixed; top: 100px; left: 100px';
      outerScroller.style.cssText = 'height: 500px; width: 400px; overflow: auto';
      innerHost.style.cssText = 'display: block; margin-top: 200px; padding-bottom: 600px';
      innerScroller.style.cssText = 'height: 350px; overflow: auto';
      content.style.height = '900px';
      anchor.style.cssText = 'display: block; margin-top: 150px';

      outerRoot.append(outerScroller);
      outerScroller.append(innerHost);
      innerRoot.append(innerScroller);
      innerScroller.append(content);

      if (scrollTarget === 'slotted') {
        content.append(document.createElement('slot'));
        innerHost.append(anchor);
      } else {
        content.append(anchor);
      }

      document.body.append(host);
      innerRoot.append(el);

      el.position = 'bottom-start';
      el.style.blockSize = '1000px';
      el.style.inlineSize = '180px';

      try {
        await el.updateComplete;

        el.showPopover();
        await waitForLayout();

        const previousLimit = el.getBoundingClientRect().height,
          previousTop = anchor.getBoundingClientRect().top,
          scroller = scrollTarget === 'outer' ? outerScroller : innerScroller;

        scroller.scrollTop = 60;
        await waitForLayout();

        const anchorRect = anchor.getBoundingClientRect(),
          menuRect = el.getBoundingClientRect(),
          expectedLimit =
            Math.max(anchorRect.top, document.documentElement.clientHeight - anchorRect.bottom) -
            6 -
            8;

        expect(anchorRect.top).to.be.closeTo(previousTop - 60, 1);
        expect(el.getBoundingClientRect().height).not.to.equal(previousLimit);
        expect(menuRect.height).to.be.closeTo(expectedLimit, 1);
        expect(menuRect.top).to.be.at.least(0);
        expect(menuRect.bottom).to.be.at.most(document.documentElement.clientHeight);
      } finally {
        el.remove();
        host.remove();
      }
    }

    it('should update available space after scrolling an inner shadow container', () =>
      checkScrollPosition('inner'));

    it('should update available space after scrolling an outer shadow container', () =>
      checkScrollPosition('outer'));

    it('should update available space after scrolling a slotted shadow container', () =>
      checkScrollPosition('slotted'));

    it('should combine block and inline fallbacks near a viewport corner', async () => {
      anchor.style.cssText = 'position: fixed; inset: auto 8px 8px auto';
      el.position = 'right-start';
      el.style.inlineSize = '160px';
      el.anchorElement = anchor;

      el.showPopover();

      await waitForLayout();

      const anchorRect = anchor.getBoundingClientRect(),
        menuRect = el.getBoundingClientRect();

      expect(menuRect.right).to.be.at.most(anchorRect.left);
      expect(menuRect.bottom).to.be.at.most(anchorRect.bottom);
      expect(anchorRect.left - menuRect.right).to.be.closeTo(6, 1);
      expect(el.getPositionSide()).to.equal('left');
    });

    it('should flip a tall right-start menu without overlapping the anchor', async () => {
      anchor.style.cssText = 'position: fixed; right: 8px; top: 50%; width: 40px';
      el.position = 'right-start';
      el.style.inlineSize = '200px';

      const item = el.querySelector('sl-menu-item')!;

      item.style.minBlockSize = '120vh';
      await el.updateComplete;

      el.showPopover();
      await waitForLayout();

      const rect = el.getBoundingClientRect(),
        trigger = anchor.getBoundingClientRect();

      expect(trigger.left - rect.right).to.be.closeTo(6, 1);
      expect(rect.top).to.be.closeTo(8, 1);
      expect(rect.bottom).to.be.closeTo(document.documentElement.clientHeight - 8, 1);
      expect(el.scrollHeight).to.be.greaterThan(el.clientHeight);

      item.style.minBlockSize = '';

      await expect.poll(() => el.getBoundingClientRect().top).to.be.closeTo(trigger.top, 1);
    });

    it('should flip a wide bottom-end menu in RTL without overlapping the anchor', async () => {
      el.dir = 'rtl';
      anchor.style.cssText = 'position: fixed; bottom: 8px; left: 50%; height: 40px';
      el.position = 'bottom-end';
      el.offset = 12;
      el.style.inlineSize = '120vw';
      await el.updateComplete;

      el.showPopover();
      await waitForLayout();

      const rect = el.getBoundingClientRect();

      expect(anchor.getBoundingClientRect().top - rect.bottom).to.be.closeTo(12, 1);
      expect(rect.left).to.be.closeTo(8, 1);
      expect(rect.right).to.be.closeTo(document.documentElement.clientWidth - 8, 1);
    });

    it('should apply the offset on the flipped placement axis', async () => {
      anchor.style.cssText = 'position: fixed; inset: auto auto 0 50%';
      el.position = 'bottom';
      el.offset = 12;
      el.anchorElement = anchor;
      await el.updateComplete;

      el.showPopover();

      await waitForLayout();

      const anchorRect = anchor.getBoundingClientRect(),
        menuRect = el.getBoundingClientRect();

      expect(menuRect.bottom).to.be.at.most(anchorRect.top);
      expect(anchorRect.top - menuRect.bottom).to.be.closeTo(12, 1);
    });

    it('should constrain and scroll on the cross axis', async () => {
      anchor.style.cssText = 'position: fixed; inset: 50% auto auto 50%';

      el.position = 'right-start';
      el.style.inlineSize = '200px';
      el.querySelector('sl-menu-item')!.style.minBlockSize = '120vh';
      await el.updateComplete;

      el.showPopover();

      await waitForLayout();

      const rect = el.getBoundingClientRect();

      expect(rect.top).to.be.at.least(0);
      expect(rect.bottom).to.be.at.most(document.documentElement.clientHeight);
      expect(el.scrollHeight).to.be.greaterThan(el.clientHeight);
    });

    it('should align start positions to the inline start edge in RTL', async () => {
      const previousDirection = document.documentElement.dir;

      try {
        document.documentElement.dir = 'rtl';
        anchor.style.cssText = 'position: fixed; inset: 50% auto auto 50%';
        el.position = 'bottom-start';
        el.style.inlineSize = '160px';
        el.anchorElement = anchor;

        el.showPopover();

        await waitForLayout();

        const anchorRect = anchor.getBoundingClientRect(),
          menuRect = el.getBoundingClientRect();

        expect(Math.abs(anchorRect.right - menuRect.right)).to.be.lessThan(10);
      } finally {
        document.documentElement.dir = previousDirection;
      }
    });

    it('should align bottom-start to the right when CSS sets the menu direction to RTL', async () => {
      anchor.style.cssText = 'position: fixed; top: 200px; left: 300px';
      el.style.cssText = 'direction: rtl; inline-size: 160px';
      el.position = 'bottom-start';
      await el.updateComplete;

      el.showPopover();
      await waitForLayout();

      expect(el.getBoundingClientRect().right).to.be.closeTo(
        anchor.getBoundingClientRect().right,
        1
      );
    });

    it('should align top-end to the left when CSS sets the menu direction to RTL', async () => {
      anchor.style.cssText = 'position: fixed; top: 200px; left: 300px';
      el.style.cssText = 'direction: rtl; inline-size: 160px';
      el.position = 'top-end';
      await el.updateComplete;

      el.showPopover();
      await waitForLayout();

      expect(el.getBoundingClientRect().left).to.be.closeTo(anchor.getBoundingClientRect().left, 1);
    });

    async function checkHorizontalOffset(
      direction: 'ltr' | 'rtl',
      position: 'left-start' | 'right-start'
    ) {
      anchor.style.cssText = 'position: fixed; inset: 50% auto auto 50%';
      el.offset = 12;
      el.dir = direction;
      el.position = position;
      await el.updateComplete;

      el.showPopover();
      await waitForLayout();

      const anchorRect = anchor.getBoundingClientRect(),
        menuRect = el.getBoundingClientRect(),
        gap =
          position === 'left-start'
            ? anchorRect.left - menuRect.right
            : menuRect.left - anchorRect.right;

      expect(gap).to.be.closeTo(12, 1);
    }

    it('should keep the offset on the left in LTR', () =>
      checkHorizontalOffset('ltr', 'left-start'));

    it('should keep the offset on the right in LTR', () =>
      checkHorizontalOffset('ltr', 'right-start'));

    it('should keep the offset on the left in RTL', () =>
      checkHorizontalOffset('rtl', 'left-start'));

    it('should keep the offset on the right in RTL', () =>
      checkHorizontalOffset('rtl', 'right-start'));

    describe('sizing customization', () => {
      beforeEach(async () => {
        anchor.style.cssText = 'position: fixed; inset: 50% auto auto 50%';
        el.position = 'bottom-start';
        await el.updateComplete;
      });

      async function checkMaximumSizes() {
        el.style.cssText = `
          block-size: 1000px;
          inline-size: 1000px;
          --sl-popover-max-block-size: 120px;
          --sl-popover-max-inline-size: 160px;
        `;

        el.showPopover();
        await waitForLayout();

        const rect = el.getBoundingClientRect();

        expect(rect.height).to.be.closeTo(120, 1);
        expect(rect.width).to.be.closeTo(160, 1);
      }

      async function checkViewportLimits() {
        el.style.cssText = `
          block-size: 2000px;
          inline-size: 2000px;
          --sl-popover-max-block-size: 2000px;
          --sl-popover-max-inline-size: 2000px;
        `;

        el.showPopover();
        await waitForLayout();

        const rect = el.getBoundingClientRect();

        expect(rect.top).to.be.at.least(0);
        expect(rect.left).to.be.at.least(0);
        expect(rect.bottom).to.be.at.most(document.documentElement.clientHeight);
        expect(rect.right).to.be.at.most(document.documentElement.clientWidth);
      }

      async function checkUnboundedSizes() {
        el.style.cssText = `
          block-size: 2000px;
          inline-size: 2000px;
          --sl-popover-max-block-size: none;
          --sl-popover-max-inline-size: none;
        `;

        el.showPopover();
        await waitForLayout();

        const rect = el.getBoundingClientRect();

        expect(getComputedStyle(el).maxBlockSize).not.to.equal('none');
        expect(getComputedStyle(el).maxInlineSize).not.to.equal('none');
        expect(rect.top).to.be.at.least(0);
        expect(rect.left).to.be.at.least(0);
        expect(rect.bottom).to.be.at.most(document.documentElement.clientHeight);
        expect(rect.right).to.be.at.most(document.documentElement.clientWidth);
      }

      async function checkMinimumSize() {
        el.style.setProperty('--sl-popover-min-block-size', '180px');

        el.showPopover();
        await waitForLayout();

        expect(el.getBoundingClientRect().height).to.be.closeTo(180, 1);
      }

      describe('same root', () => {
        it('should honor configured maximum sizes when content is larger', checkMaximumSizes);

        it(
          'should constrain configured maxima to the available viewport space',
          checkViewportLimits
        );

        it('should retain viewport limits when configured maxima are none', checkUnboundedSizes);

        it('should honor the configured minimum block size for short content', checkMinimumSize);
      });

      describe('shadow root', () => {
        let host: HTMLDivElement;

        beforeEach(() => {
          host = document.createElement('div');
          host.attachShadow({ mode: 'open' }).append(anchor);
          document.body.append(host);
        });

        afterEach(() => host.remove());

        it('should honor configured maximum sizes when content is larger', checkMaximumSizes);

        it(
          'should constrain configured maxima to the available viewport space',
          checkViewportLimits
        );

        it('should retain viewport limits when configured maxima are none', checkUnboundedSizes);

        it('should honor the configured minimum block size for short content', checkMinimumSize);
      });
    });

    it('should preserve existing and subsequently added anchor details on disconnect', () => {
      anchor.setAttribute('aria-details', 'help description');

      el.showPopover();

      expect(anchor).to.have.attribute('aria-details', `help description ${el.id}`);

      anchor.setAttribute('aria-details', `${anchor.getAttribute('aria-details')} extra`);
      el.remove();

      expect(anchor).to.have.attribute('aria-details', 'help description extra');
    });

    it('should preserve a pre-existing reference to this menu', () => {
      anchor.setAttribute('aria-details', `help ${el.id}`);

      el.showPopover();

      expect(anchor).to.have.attribute('aria-details', `help ${el.id}`);

      el.remove();

      expect(anchor).to.have.attribute('aria-details', `help ${el.id}`);
    });

    it('should remove only its own details reference when changing anchors', () => {
      const nextAnchor = document.createElement('button');

      document.body.append(nextAnchor);
      anchor.setAttribute('aria-details', 'help');
      nextAnchor.setAttribute('aria-details', 'next-help');

      try {
        el.showPopover();
        el.hidePopover();

        el.anchorElement = nextAnchor;
        el.showPopover();

        expect(anchor).to.have.attribute('aria-details', 'help');
        expect(nextAnchor).to.have.attribute('aria-details', `next-help ${el.id}`);

        el.remove();

        expect(nextAnchor).to.have.attribute('aria-details', 'next-help');
      } finally {
        nextAnchor.remove();
      }
    });

    it('should remove aria-details when its own reference was the only one', () => {
      el.showPopover();
      el.remove();

      expect(anchor).not.to.have.attribute('aria-details');
    });

    it('should keep the anchor ARIA state in sync with the popover', () => {
      el.showPopover();

      expect(anchor).to.have.attribute('aria-details', el.id);
      expect(anchor).to.have.attribute('aria-expanded', 'true');

      el.hidePopover();

      expect(anchor).to.have.attribute('aria-expanded', 'false');
    });
  });

  describe('separators', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-menu>
          <sl-menu-item>Item 1</sl-menu-item>
          <hr />
          <sl-menu-item>Item 2</sl-menu-item>
        </sl-menu>
      `);
    });

    it('should hide separators from assistive technologies', () => {
      expect(el.querySelector('hr')).to.have.attribute('aria-hidden', 'true');
      expect(el.querySelector('sl-menu-item')).not.to.have.attribute('aria-hidden');
    });

    it('should hide dynamically added separators from assistive technologies', async () => {
      const separator = document.createElement('hr');

      el.append(separator);

      await expect.poll(() => separator.getAttribute('aria-hidden')).toBe('true');
    });
  });

  describe('submenu ownership', () => {
    let items: MenuItem[];

    beforeEach(async () => {
      el = await fixture(html`
        <sl-menu>
          <sl-menu-item>Item 1</sl-menu-item>
          <sl-menu-item>
            Item 2
            <sl-menu slot="submenu">
              <sl-menu-item>Subitem 1</sl-menu-item>
              <sl-menu-item>
                Subitem 2
                <sl-menu slot="submenu">
                  <sl-menu-item>Subsubitem 1</sl-menu-item>
                </sl-menu>
              </sl-menu-item>
            </sl-menu>
          </sl-menu-item>
          <hr />
          <sl-menu-item>Item 3</sl-menu-item>
        </sl-menu>
      `);

      items = Array.from(el.querySelectorAll(':scope > sl-menu-item'));
    });

    it('should own each submenu right after its menu item', () => {
      expect(el.ariaOwnsElements).to.deep.equal([
        items[0],
        items[1],
        items[1].submenu,
        el.querySelector('hr'),
        items[2]
      ]);
    });

    it('should own nested submenus from their parent submenu', () => {
      const submenu = items[1].submenu!,
        subitems = Array.from(submenu.querySelectorAll<MenuItem>(':scope > sl-menu-item'));

      expect(submenu.ariaOwnsElements).to.deep.equal([
        subitems[0],
        subitems[1],
        subitems[1].submenu
      ]);
    });

    it('should not own anything in a menu without submenus', () => {
      expect(el.querySelector<Menu>(':scope sl-menu sl-menu')!.ariaOwnsElements).not.to.exist;
    });

    it('should own a submenu that is added later', async () => {
      const submenu = document.createElement('sl-menu');
      submenu.slot = 'submenu';
      submenu.innerHTML = '<sl-menu-item>Subitem</sl-menu-item>';
      items[2].append(submenu);

      await expect.poll(() => el.ariaOwnsElements?.at(-1)).toBe(submenu);
      expect(el.ariaOwnsElements?.at(-2)).to.equal(items[2]);
    });

    it('should stop owning when the last submenu is removed', async () => {
      items[1].submenu!.remove();

      await expect.poll(() => el.ariaOwnsElements).toBeFalsy();
    });
  });

  describe('single select', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-menu selects="single">
          <sl-menu-item selectable>Item 1</sl-menu-item>
          <sl-menu-item selectable selected>Item 2</sl-menu-item>
        </sl-menu>
      `);
    });

    it('should toggle between selected items, but not deselect the current item when it is clicked again', () => {
      const item1 = el.querySelector<MenuItem>('sl-menu-item:nth-of-type(1)'),
        item2 = el.querySelector<MenuItem>('sl-menu-item:nth-of-type(2)');

      item1?.click();
      expect(item1?.selected).to.be.true;
      expect(item2?.selected).to.be.false;

      item2?.click();
      expect(item1?.selected).to.be.false;
      expect(item2?.selected).to.be.true;

      item2?.click();
      expect(item1?.selected).to.be.false;
      expect(item2?.selected).to.be.true;
    });

    it('should emit an sl-select event when a menu item is selected', async () => {
      const onSelect = spy();

      el.addEventListener('sl-select', onSelect);

      el.querySelector('sl-menu-item')?.click();
      await el.updateComplete;

      expect(onSelect).to.have.been.calledOnce;
    });

    it('should indent the menu items', () => {
      const slot = el.renderRoot.querySelector('slot')!;

      expect(slot).to.have.attribute('style', '--sl-menu-item-indent: 1');
    });
  });

  describe('multiple select', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-menu selects="multiple">
          <sl-menu-item selectable>Item 1</sl-menu-item>
          <sl-menu-item selectable selected>Item 2</sl-menu-item>
        </sl-menu>
      `);
    });

    it('should support multiple selected items', () => {
      const item1 = el.querySelector<MenuItem>('sl-menu-item:nth-of-type(1)'),
        item2 = el.querySelector<MenuItem>('sl-menu-item:nth-of-type(2)');

      item1?.click();
      expect(item1?.selected).to.be.true;
      expect(item2?.selected).to.be.true;

      item2?.click();
      expect(item1?.selected).to.be.true;
      expect(item2?.selected).to.be.false;

      item2?.click();
      expect(item1?.selected).to.be.true;
      expect(item2?.selected).to.be.true;
    });

    it('should emit an sl-select event when a menu item is selected', async () => {
      const onSelect = spy();

      el.addEventListener('sl-select', onSelect);

      el.querySelector('sl-menu-item')?.click();
      await el.updateComplete;

      expect(onSelect).to.have.been.calledOnce;
    });

    it('should indent the menu items', () => {
      const slot = el.renderRoot.querySelector('slot')!;

      expect(slot).to.have.attribute('style', '--sl-menu-item-indent: 1');
    });
  });

  describe('initial focus', () => {
    it('should focus the first menu item when the menu is opened', async () => {
      el = await fixture(html`
        <sl-menu>
          <sl-menu-item>Item 1</sl-menu-item>
          <sl-menu-item>Item 2</sl-menu-item>
          <sl-menu-item>Item 3</sl-menu-item>
        </sl-menu>
      `);

      el.showPopover();
      await el.updateComplete;

      el.focus();

      const firstItem = el.querySelector('sl-menu-item');

      expect(document.activeElement).to.equal(firstItem);
    });

    it('should not skip aria-disabled menu items when focusing initially', async () => {
      el = await fixture(html`
        <sl-menu>
          <sl-menu-item aria-disabled="true">Item 1</sl-menu-item>
          <sl-menu-item>Item 2</sl-menu-item>
          <sl-menu-item>Item 3</sl-menu-item>
        </sl-menu>
      `);

      el.showPopover();
      await el.updateComplete;

      el.focus();

      const firstItem = el.querySelector('sl-menu-item');

      expect(document.activeElement).to.equal(firstItem);
    });

    it('should keep focus on the first item when leading items are aria-disabled', async () => {
      el = await fixture(html`
        <sl-menu>
          <sl-menu-item aria-disabled="true">Item 1</sl-menu-item>
          <sl-menu-item aria-disabled="true">Item 2</sl-menu-item>
          <sl-menu-item>Item 3</sl-menu-item>
          <sl-menu-item>Item 4</sl-menu-item>
        </sl-menu>
      `);

      el.showPopover();
      await el.updateComplete;

      el.focus();

      const firstItem = el.querySelector('sl-menu-item');

      expect(document.activeElement).to.equal(firstItem);
    });
  });

  describe('focusout handling', () => {
    describe('menu without submenu', () => {
      beforeEach(async () => {
        el = await fixture(html`
          <sl-menu>
            <sl-menu-item>Item 1</sl-menu-item>
            <sl-menu-item>Item 2</sl-menu-item>
            <sl-menu-item>Item 3</sl-menu-item>
          </sl-menu>
        `);

        el.showPopover();
        await el.updateComplete;
      });

      it('should close the menu when focus moves outside', async () => {
        const outsideButton = document.createElement('button');

        document.body.appendChild(outsideButton);

        el.focus();

        expect(el).to.match(':popover-open');

        outsideButton.focus();
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(el).not.to.match(':popover-open');

        document.body.removeChild(outsideButton);
      });

      it('should close the menu when focus moves outside to an sl-switch component', async () => {
        const outsideSwitch = document.createElement('sl-switch');
        const firstItem = el.querySelector('sl-menu-item')!;

        firstItem.focus();

        document.body.appendChild(outsideSwitch);
        await outsideSwitch.updateComplete; // Wait for the switch to be ready

        expect(el).to.match(':popover-open');

        outsideSwitch.focus();
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(el).not.to.match(':popover-open');

        document.body.removeChild(outsideSwitch);
      });

      it('should not close the menu when focus moves between menu items', async () => {
        const firstItem = el.querySelector('sl-menu-item')!,
          secondItem = el.querySelectorAll('sl-menu-item')[1];

        firstItem.focus();

        expect(el).to.match(':popover-open');

        secondItem.focus();
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(el).to.match(':popover-open');
      });

      it('should not close the menu when focus stays within the menu element', async () => {
        const firstItem = el.querySelector('sl-menu-item')!;

        firstItem.focus();

        expect(el).to.match(':popover-open');

        firstItem.focus();
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(el).to.match(':popover-open');
      });

      it('should close the menu when relatedTarget is null', async () => {
        const firstItem = el.querySelector('sl-menu-item')!;

        firstItem.focus();

        expect(el).to.match(':popover-open');

        // Simulate focusout with null relatedTarget
        const focusoutEvent = new FocusEvent('focusout', {
          bubbles: true,
          relatedTarget: null
        });

        el.dispatchEvent(focusoutEvent);

        await new Promise(resolve => setTimeout(resolve, 50));

        expect(el).not.to.match(':popover-open');
      });

      it('should close the menu when relatedTarget is undefined', async () => {
        const firstItem = el.querySelector('sl-menu-item')!;

        firstItem.focus();

        expect(el).to.match(':popover-open');

        // Simulate focusout with undefined relatedTarget
        const focusoutEvent = new FocusEvent('focusout', {
          bubbles: true,
          relatedTarget: undefined
        });

        el.dispatchEvent(focusoutEvent);

        await new Promise(resolve => setTimeout(resolve, 50));

        expect(el).not.to.match(':popover-open');
      });

      it('should close the menu when relatedTarget is an external element', async () => {
        const firstItem = el.querySelector('sl-menu-item')!;

        firstItem.focus();

        expect(el).to.match(':popover-open');

        // focusout with external element as relatedTarget
        const focusoutEvent = new FocusEvent('focusout', {
          bubbles: true,
          relatedTarget: document.body
        });

        el.dispatchEvent(focusoutEvent);

        await new Promise(resolve => setTimeout(resolve, 50));

        expect(el).not.to.match(':popover-open');
      });
    });

    describe('menu with submenu', () => {
      let parentMenuItem: MenuItem, submenu: Menu;

      beforeEach(async () => {
        el = await fixture(html`
          <sl-menu>
            <sl-menu-item>Item 1</sl-menu-item>
            <sl-menu-item>
              Item 2 with submenu
              <sl-menu slot="submenu">
                <sl-menu-item>Subitem 1</sl-menu-item>
                <sl-menu-item>Subitem 2</sl-menu-item>
                <sl-menu-item>Subitem 3</sl-menu-item>
              </sl-menu>
            </sl-menu-item>
            <sl-menu-item>Item 3</sl-menu-item>
          </sl-menu>
        `);

        el.showPopover();
        await el.updateComplete;

        parentMenuItem = el.querySelectorAll('sl-menu-item')[1];
        submenu = parentMenuItem.querySelector('sl-menu')!;
      });

      it('should not close parent menu when focus moves to submenu', async () => {
        parentMenuItem.focus();
        expect(el).to.match(':popover-open');

        submenu.showPopover();
        await submenu.updateComplete;

        const submenuItem = submenu.querySelector('sl-menu-item')!;

        submenuItem.focus();
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(el).to.match(':popover-open');
        expect(submenu).to.match(':popover-open');
      });

      it('should not close parent menu when focus returns from submenu to parent menu item', async () => {
        // A stationary pointer over the trigger can reopen the submenu during layout.
        parentMenuItem.style.pointerEvents = 'none';

        submenu.showPopover();
        await submenu.updateComplete;

        const submenuItem = submenu.querySelector('sl-menu-item')!;

        submenuItem.focus();

        expect(document.activeElement).to.equal(submenuItem);
        expect(el).to.match(':popover-open');
        expect(submenu).to.match(':popover-open');

        const toggled = oneEvent(submenu, 'toggle');

        submenu.hidePopover();
        parentMenuItem.focus();
        await toggled;

        expect(document.activeElement).to.equal(parentMenuItem);
        expect(el).to.match(':popover-open');
        expect(submenu).not.to.match(':popover-open');
      });

      it('should close all menus when focus moves outside from submenu', async () => {
        const outsideButton = document.createElement('button');

        document.body.appendChild(outsideButton);

        submenu.showPopover();
        await submenu.updateComplete;

        const submenuItem = submenu.querySelector('sl-menu-item')!;
        submenuItem.focus();

        expect(el).to.match(':popover-open');
        expect(submenu).to.match(':popover-open');

        outsideButton.focus();
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(el).not.to.match(':popover-open');
        expect(submenu).not.to.match(':popover-open');

        document.body.removeChild(outsideButton);
      });

      it('should not close parent menu when navigating within submenu', async () => {
        submenu.showPopover();
        await submenu.updateComplete;

        const submenuItems = submenu.querySelectorAll('sl-menu-item');
        submenuItems[0].focus();

        expect(el).to.match(':popover-open');
        expect(submenu).to.match(':popover-open');

        submenuItems[1].focus();
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(el).to.match(':popover-open');
        expect(submenu).to.match(':popover-open');
      });

      it('should not close parent menu when submenu is the event target', async () => {
        submenu.showPopover();
        await submenu.updateComplete;

        const submenuItem = submenu.querySelector('sl-menu-item')!;

        submenuItem.focus();

        expect(el).to.match(':popover-open');
        expect(submenu).to.match(':popover-open');

        // Simulate focusout event from the submenu itself (not parent menu)
        const focusoutEvent = new FocusEvent('focusout', {
          bubbles: true,
          relatedTarget: parentMenuItem
        });

        // Dispatch on submenu - parent menu should ignore this since event.target !== parent menu
        submenu.dispatchEvent(focusoutEvent);

        await new Promise(resolve => setTimeout(resolve, 50));

        // Parent menu should ignore the focusout from submenu
        expect(el).to.match(':popover-open');
      });

      it('should not close submenu on its own focusout event (submenus ignore focusout)', async () => {
        submenu.showPopover();
        await submenu.updateComplete;

        const submenuItem = submenu.querySelector('sl-menu-item')!;

        submenuItem.focus();

        expect(submenu).to.match(':popover-open');

        // Simulate focusout on submenu itself - should be ignored because submenu has anchorElement
        const focusoutEvent = new FocusEvent('focusout', {
          bubbles: true,
          relatedTarget: document.body
        });

        submenu.dispatchEvent(focusoutEvent);

        await new Promise(resolve => setTimeout(resolve, 50));

        // Submenu should still be open (it ignores its own focusout)
        expect(submenu).to.match(':popover-open');
      });

      it('should not close parent menu when relatedTarget is a submenu item', async () => {
        submenu.showPopover();
        await submenu.updateComplete;

        const parentItem = el.querySelectorAll('sl-menu-item')[0];
        const submenuItem = submenu.querySelector('sl-menu-item')!;

        parentItem.focus();

        expect(el).to.match(':popover-open');

        // Focus moves from parent menu item to submenu item
        submenuItem.focus();
        await new Promise(resolve => setTimeout(resolve, 50));

        // Parent menu should detect that relatedTarget is in its hierarchy
        expect(el).to.match(':popover-open');
        expect(submenu).to.match(':popover-open');
      });
    });

    describe('submenu hierarchy detection', () => {
      let parentMenuItem: MenuItem, submenu: Menu;

      beforeEach(async () => {
        el = await fixture(html`
          <sl-menu>
            <sl-menu-item>Item 1</sl-menu-item>
            <sl-menu-item>
              Item 2 with submenu
              <sl-menu slot="submenu">
                <sl-menu-item>Subitem 1</sl-menu-item>
                <sl-menu-item>Subitem 2</sl-menu-item>
              </sl-menu>
            </sl-menu-item>
          </sl-menu>
        `);

        el.showPopover();
        await el.updateComplete;

        parentMenuItem = el.querySelectorAll('sl-menu-item')[1];
        submenu = parentMenuItem.querySelector('sl-menu')!;
      });

      it('should recognize submenu as part of menu hierarchy when checking relatedTarget', async () => {
        const firstItem = el.querySelector('sl-menu-item')!;

        firstItem.focus();

        submenu.showPopover();
        await submenu.updateComplete;

        const submenuItem = submenu.querySelector('sl-menu-item')!;

        // Simulate focusout from parent menu with relatedTarget being submenu item
        const focusoutEvent = new FocusEvent('focusout', {
          bubbles: true,
          relatedTarget: submenuItem
        });

        el.dispatchEvent(focusoutEvent);

        await new Promise(resolve => setTimeout(resolve, 50));

        // Menu should stay open because relatedTarget is in submenu hierarchy
        expect(el).to.match(':popover-open');
      });

      it('should close menu when relatedTarget is not in hierarchy', async () => {
        const externalButton = document.createElement('button');

        document.body.appendChild(externalButton);

        const firstItem = el.querySelector('sl-menu-item')!;

        firstItem.focus();

        // Simulate focusout with external element as relatedTarget
        const focusoutEvent = new FocusEvent('focusout', {
          bubbles: true,
          relatedTarget: externalButton
        });

        el.dispatchEvent(focusoutEvent);

        await new Promise(resolve => setTimeout(resolve, 50));

        // Menu should close because relatedTarget is not in hierarchy
        expect(el).not.to.match(':popover-open');

        document.body.removeChild(externalButton);
      });
    });

    describe('nested submenus', () => {
      let submenu: Menu, nestedSubmenu: Menu;

      beforeEach(async () => {
        el = await fixture(html`
          <sl-menu>
            <sl-menu-item>Item 1</sl-menu-item>
            <sl-menu-item>
              Item 2 with submenu
              <sl-menu slot="submenu">
                <sl-menu-item>Subitem 1</sl-menu-item>
                <sl-menu-item>
                  Subitem 2 with nested submenu
                  <sl-menu slot="submenu">
                    <sl-menu-item>Nested item 1</sl-menu-item>
                    <sl-menu-item>Nested item 2</sl-menu-item>
                  </sl-menu>
                </sl-menu-item>
              </sl-menu>
            </sl-menu-item>
          </sl-menu>
        `);

        el.showPopover();
        await el.updateComplete;

        const parentMenuItem = el.querySelectorAll('sl-menu-item')[1];
        submenu = parentMenuItem.querySelector('sl-menu')!;

        submenu.showPopover();
        await submenu.updateComplete;

        const submenuMenuItem = submenu.querySelectorAll('sl-menu-item')[1];
        nestedSubmenu = submenuMenuItem.querySelector('sl-menu')!;
      });

      it('should not close parent menus when focus moves to nested submenu', async () => {
        const submenuItem = submenu.querySelectorAll('sl-menu-item')[1];

        submenuItem.focus();

        nestedSubmenu.showPopover();
        await nestedSubmenu.updateComplete;

        const nestedItem = nestedSubmenu.querySelector('sl-menu-item')!;

        nestedItem.focus();

        await new Promise(resolve => setTimeout(resolve, 50));

        expect(el).to.match(':popover-open');
        expect(submenu).to.match(':popover-open');
        expect(nestedSubmenu).to.match(':popover-open');
      });

      it('should close all menus when focus moves outside from nested submenu', async () => {
        const outsideButton = document.createElement('button');

        document.body.appendChild(outsideButton);

        nestedSubmenu.showPopover();
        await nestedSubmenu.updateComplete;

        const nestedItem = nestedSubmenu.querySelector('sl-menu-item')!;
        nestedItem.focus();

        expect(el).to.match(':popover-open');
        expect(submenu).to.match(':popover-open');
        expect(nestedSubmenu).to.match(':popover-open');

        outsideButton.focus();
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(el).not.to.match(':popover-open');
        expect(submenu).not.to.match(':popover-open');
        expect(nestedSubmenu).not.to.match(':popover-open');

        document.body.removeChild(outsideButton);
      });

      it('should allow clicks from nested submenu items to bubble', async () => {
        const onClickItem = spy(),
          onClickMenu = spy(),
          nestedItem = nestedSubmenu.querySelector('sl-menu-item')!;

        nestedSubmenu.showPopover();
        await nestedSubmenu.updateComplete;

        nestedItem.addEventListener('click', onClickItem);
        el.addEventListener('click', onClickMenu);

        await userEvent.click(nestedItem);

        expect(onClickItem).to.have.been.calledOnce;
        expect(onClickMenu).to.have.been.calledOnce;
      });
    });
  });

  describe('keyboard navigation', () => {
    describe('arrow key propagation', () => {
      let onKeydown: SinonSpy;

      beforeEach(async () => {
        onKeydown = spy();

        document.body.addEventListener('keydown', onKeydown);

        el = await fixture(html`
          <sl-menu>
            <sl-menu-item>Item 1</sl-menu-item>
            <sl-menu-item>Item 2</sl-menu-item>
          </sl-menu>
        `);
        el.showPopover();

        await el.updateComplete;

        el.focus();
      });

      afterEach(() => document.body.removeEventListener('keydown', onKeydown));

      it('should stop propagation of ArrowLeft key events', async () => {
        await userEvent.keyboard('{ArrowLeft}');

        expect(onKeydown).not.to.have.been.called;
      });

      it('should stop propagation of ArrowRight key events', async () => {
        await userEvent.keyboard('{ArrowRight}');

        expect(onKeydown).not.to.have.been.called;
      });

      it('should stop propagation of ArrowUp key events', async () => {
        await userEvent.keyboard('{ArrowUp}');

        expect(onKeydown).not.to.have.been.called;
      });

      it('should stop propagation of ArrowDown key events', async () => {
        await userEvent.keyboard('{ArrowDown}');

        expect(onKeydown).not.to.have.been.called;
      });
    });

    describe('arrow left/right in submenu', () => {
      let parentMenuItem: MenuItem, submenu: Menu;

      beforeEach(async () => {
        el = await fixture(html`
          <sl-menu>
            <sl-menu-item>
              Item with submenu
              <sl-menu slot="submenu">
                <sl-menu-item>Subitem 1</sl-menu-item>
                <sl-menu-item>Subitem 2</sl-menu-item>
              </sl-menu>
            </sl-menu-item>
          </sl-menu>
        `);

        el.style.cssText = 'inset: 100px auto auto 100px; margin: 0';
        el.showPopover();
        await el.updateComplete;

        parentMenuItem = el.querySelector('sl-menu-item')!;
        submenu = parentMenuItem.querySelector('sl-menu')!;
      });

      it('should close submenu and focus parent when ArrowLeft is pressed', async () => {
        submenu.showPopover();
        await submenu.updateComplete;

        const submenuItem = submenu.querySelector('sl-menu-item')!;
        submenuItem.focus();

        await userEvent.keyboard('{ArrowLeft}');
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(submenu).not.to.match(':popover-open');
        expect(document.activeElement).to.equal(parentMenuItem);
      });

      it('should not close submenu when ArrowRight is pressed', async () => {
        submenu.showPopover();
        await submenu.updateComplete;

        const submenuItem = submenu.querySelector('sl-menu-item')!;
        submenuItem.focus();

        await userEvent.keyboard('{ArrowRight}');
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(submenu).to.match(':popover-open');
      });
    });

    describe('arrow right through multiple submenu levels', () => {
      let level1Item: MenuItem, level2Menu: Menu, level2Item: MenuItem, level3Menu: Menu;

      beforeEach(async () => {
        el = await fixture(html`
          <sl-menu>
            <sl-menu-item>
              Level 1
              <sl-menu slot="submenu">
                <sl-menu-item>
                  Level 2
                  <sl-menu slot="submenu">
                    <sl-menu-item>Level 3 item 1</sl-menu-item>
                    <sl-menu-item>Level 3 item 2</sl-menu-item>
                  </sl-menu>
                </sl-menu-item>
              </sl-menu>
            </sl-menu-item>
          </sl-menu>
        `);

        el.showPopover();
        await el.updateComplete;

        level1Item = el.querySelector('sl-menu-item')!;
        level2Menu = level1Item.querySelector('sl-menu')!;
        level2Item = level2Menu.querySelector('sl-menu-item')!;
        level3Menu = level2Item.querySelector('sl-menu')!;

        level1Item.focus();
      });

      it('should focus the deepest submenu item and keep every level open', async () => {
        await userEvent.keyboard('{ArrowRight}');
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(level2Menu).to.match(':popover-open');
        expect(document.activeElement).to.equal(level2Item);

        await userEvent.keyboard('{ArrowRight}');
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(el).to.match(':popover-open');
        expect(level2Menu).to.match(':popover-open');
        expect(level3Menu).to.match(':popover-open');
        expect(document.activeElement).to.equal(level3Menu.querySelector('sl-menu-item'));
      });
    });

    describe('escape key in submenu', () => {
      let parentMenuItem: MenuItem, submenu: Menu, submenuItem: MenuItem, onKeydown: SinonSpy;

      beforeEach(async () => {
        onKeydown = spy();
        document.addEventListener('keydown', onKeydown);

        el = await fixture(html`
          <sl-menu>
            <sl-menu-item>Item 1</sl-menu-item>
            <sl-menu-item>
              Item 2
              <sl-menu slot="submenu">
                <sl-menu-item>Subitem 1</sl-menu-item>
                <sl-menu-item>Subitem 2</sl-menu-item>
              </sl-menu>
            </sl-menu-item>
          </sl-menu>
        `);

        el.showPopover();
        await el.updateComplete;

        parentMenuItem = el.querySelectorAll('sl-menu-item')[1];
        submenu = parentMenuItem.querySelector('sl-menu')!;
        submenuItem = submenu.querySelector('sl-menu-item')!;
      });

      afterEach(() => document.removeEventListener('keydown', onKeydown));

      it('should close only the submenu when Escape key is pressed', async () => {
        submenu.showPopover();
        await submenu.updateComplete;

        expect(submenu).to.match(':popover-open');
        expect(el).to.match(':popover-open');

        submenuItem.focus();
        await userEvent.keyboard('{Escape}');

        // Give time for the popover to close
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(submenu).not.to.match(':popover-open');
        expect(el).to.match(':popover-open');
      });

      it('should focus the parent menu item when Escape closes submenu', async () => {
        submenu.showPopover();
        await submenu.updateComplete;

        submenuItem.focus();
        await userEvent.keyboard('{Escape}');

        // Wait for focus to change
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(document.activeElement).to.equal(parentMenuItem);
      });

      it('should stop propagation of Escape key', async () => {
        submenu.showPopover();
        await submenu.updateComplete;

        submenuItem.focus();
        await userEvent.keyboard('{Escape}');

        expect(onKeydown).not.to.have.been.called;
      });
    });
  });

  describe('aria-disabled interactions', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-menu selects="multiple">
          <sl-menu-item aria-disabled="true" selectable selected>Item 1</sl-menu-item>
          <sl-menu-item selectable>Item 2</sl-menu-item>
        </sl-menu>
      `);
    });

    it('should not toggle selected state when an aria-disabled item is clicked', () => {
      const disabledItem = el.querySelector<MenuItem>('sl-menu-item:nth-of-type(1)')!;

      disabledItem.click();

      expect(disabledItem.selected).to.be.true;
    });

    it('should not open submenu for aria-disabled items', async () => {
      el = await fixture(html`
        <sl-menu>
          <sl-menu-item aria-disabled="true">
            Item 1
            <sl-menu slot="submenu">
              <sl-menu-item>Subitem 1</sl-menu-item>
            </sl-menu>
          </sl-menu-item>
        </sl-menu>
      `);

      const parentItem = el.querySelector<MenuItem>('sl-menu-item')!,
        submenu = parentItem.querySelector<Menu>('sl-menu')!;

      parentItem.click();
      await new Promise(resolve => setTimeout(resolve, 120));

      expect(submenu).not.to.match(':popover-open');
    });
  });

  describe('closing transition', () => {
    const color = 'rgb(255, 0, 255)';

    /** Whether the menu is painted; `position-visibility` hides it without affecting the CSSOM. */
    async function isPainted(): Promise<boolean> {
      const base64 = await page.screenshot({ save: false }),
        response = await fetch(`data:image/png;base64,${base64}`),
        bitmap = await createImageBitmap(await response.blob()),
        context = new OffscreenCanvas(bitmap.width, bitmap.height).getContext('2d')!;

      context.drawImage(bitmap, 0, 0);

      const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height);

      return data.some((red, i) => i % 4 === 0 && red - data[i + 1] > 100 && data[i + 2] > 200);
    }

    // The tests run with reduced motion, so add the closing transition. The delay keeps the menu
    // fully opaque while taking the screenshot.
    function slowDown(...menus: Menu[]): void {
      menus.forEach(menu => {
        menu.style.transition = 'display 1s 5s, opacity 1s 5s, overlay 1s 5s';
        menu.style.transitionBehavior = 'allow-discrete';
      });
    }

    it('should hide a closing submenu when its parent menu reopens', async () => {
      el = await fixture(html`
        <sl-menu style="inset: 100px auto auto 100px">
          <sl-menu-item>
            Tree
            <sl-menu slot="submenu">
              <sl-menu-item>
                Deciduous
                <sl-menu slot="submenu">
                  <sl-menu-item>Oak</sl-menu-item>
                </sl-menu>
              </sl-menu-item>
            </sl-menu>
          </sl-menu-item>
        </sl-menu>
      `);

      const [parent, submenu] = Array.from(el.querySelectorAll('sl-menu'));

      el.showPopover();
      parent.showPopover();
      submenu.showPopover();
      submenu.style.background = color;
      slowDown(parent, submenu);
      await new Promise(resolve => setTimeout(resolve, 50));

      submenu.hidePopover();
      await new Promise(resolve => setTimeout(resolve, 50));

      // A regular close fades out in place
      expect(await isPainted()).to.be.true;

      parent.hidePopover();
      parent.showPopover();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(getComputedStyle(submenu).display).to.equal('flex');
      expect(await isPainted()).to.be.false;
    });

    it('should fade out a menu without an anchor', async () => {
      el = await fixture(html`
        <sl-menu style="inset: 100px auto auto 100px">
          <sl-menu-item>Item</sl-menu-item>
        </sl-menu>
      `);
      el.showPopover();
      el.style.background = color;
      slowDown(el);
      await new Promise(resolve => setTimeout(resolve, 50));

      el.hidePopover();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(await isPainted()).to.be.true;
    });
  });
});
