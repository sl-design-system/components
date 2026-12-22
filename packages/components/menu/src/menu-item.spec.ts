import '@sl-design-system/switch/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { spy } from 'sinon';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type MenuItem } from './menu-item.js';
import { Menu } from './menu.js';
import './register.js';

describe('sl-menu-item', () => {
  let el: MenuItem;

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-menu-item>Item 1</sl-menu-item>`);
    });

    it('should have a menuitem role', () => {
      expect(el).to.have.attribute('role', 'menuitem');
    });

    it('should have a tabindex of 0', () => {
      expect(el).to.have.attribute('tabindex', '0');
    });

    it('should keep a tabindex of 0 when aria-disabled', async () => {
      el.setAttribute('aria-disabled', 'true');
      await el.updateComplete;

      expect(el).to.have.attribute('tabindex', '0');
    });

    it('should not be disabled', () => {
      expect(el).not.to.have.attribute('disabled');
      expect(el).not.to.have.attribute('aria-disabled');
      expect(el.getAttribute('aria-disabled')).not.to.equal('true');
    });

    it('should be aria-disabled when set explicitly', async () => {
      el.setAttribute('aria-disabled', 'true');
      await el.updateComplete;

      expect(el).to.have.attribute('aria-disabled', 'true');
      expect(el).not.to.have.attribute('disabled');
    });

    it('should set aria-disabled to false when set back to false', async () => {
      el.setAttribute('aria-disabled', 'true');
      await el.updateComplete;

      el.setAttribute('aria-disabled', 'false');
      await el.updateComplete;

      expect(el).to.have.attribute('aria-disabled', 'false');
      expect(el).to.have.attribute('tabindex', '0');
    });

    it('should not be selectable', () => {
      expect(el.selectable).not.to.be.true;
    });

    it('should not be selected', () => {
      expect(el.selected).not.to.be.true;
    });

    it('should not have a shortcut', () => {
      expect(el.shortcut).to.be.undefined;
    });
  });

  describe('selected', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-menu-item selectable selected>Item 1</sl-menu-item>`);
    });

    it('should be be selected', () => {
      expect(el.selected).to.be.true;
    });

    it('should have a check icon when selected', async () => {
      expect(el.renderRoot.querySelector('sl-icon[name="check"]')).to.exist;

      el.click();
      await el.updateComplete;

      expect(el.renderRoot.querySelector('sl-icon[name="check"]')).not.to.exist;

      el.click();
      await el.updateComplete;

      expect(el.renderRoot.querySelector('sl-icon[name="check"]')).to.exist;
    });

    it('should toggle selected when clicked', () => {
      el.click();
      expect(el.selected).to.be.false;

      el.click();
      expect(el.selected).to.be.true;
    });

    it('should toggle selected when focused and pressing enter', async () => {
      el.focus();
      await userEvent.keyboard('{Enter}');

      expect(el.selected).to.be.false;

      await userEvent.keyboard('{Enter}');

      expect(el.selected).to.be.true;
    });

    it('should toggle selected when focused and pressing space', async () => {
      el.focus();
      await userEvent.keyboard('{Space}');

      expect(el.selected).to.be.false;

      await userEvent.keyboard('{Space}');

      expect(el.selected).to.be.true;
    });

    it('should emit an sl-select event when clicked', () => {
      const onSelect = spy();

      el.addEventListener('sl-select', onSelect);
      el.click();

      expect(onSelect).to.have.been.calledOnce;
    });

    it('should emit an sl-select event when focused and pressing enter', async () => {
      const onSelect = spy();

      el.addEventListener('sl-select', onSelect);
      el.focus();
      await userEvent.keyboard('{Enter}');

      expect(onSelect).to.have.been.calledOnce;
    });

    it('should emit an sl-select event when focused and pressing space', async () => {
      const onSelect = spy();

      el.addEventListener('sl-select', onSelect);
      el.focus();
      await userEvent.keyboard('{Space}');

      expect(onSelect).to.have.been.calledOnce;
    });
  });

  describe('selectable aria state', () => {
    it('should set aria-checked to false for not selected selectable item', async () => {
      el = await fixture(html`<sl-menu-item selectable>Item 1</sl-menu-item>`);

      expect(el).to.have.attribute('aria-checked', 'false');
    });

    it('should set aria-checked to true for selected selectable item', async () => {
      el = await fixture(html`<sl-menu-item selectable selected>Item 1</sl-menu-item>`);

      expect(el).to.have.attribute('aria-checked', 'true');
    });

    it('should remove aria-checked when item is no longer selectable', async () => {
      el = await fixture(html`<sl-menu-item selectable>Item 1</sl-menu-item>`);

      el.selectable = false;
      await el.updateComplete;

      expect(el).not.to.have.attribute('aria-checked');
    });

    it('should not render a check icon when selected but not selectable', async () => {
      el = await fixture(html`<sl-menu-item selected>Item 1</sl-menu-item>`);

      expect(el.renderRoot.querySelector('sl-icon[name="check"]')).not.to.exist;
    });
  });

  describe('aria-disabled', () => {
    it('should remain focusable when aria-disabled', async () => {
      el = await fixture(html`<sl-menu-item aria-disabled="true">Item 1</sl-menu-item>`);

      expect(el).to.have.attribute('tabindex', '0');
      expect(el).not.to.have.attribute('disabled');
    });

    it('should not toggle selected when clicked', async () => {
      el = await fixture(html`
        <sl-menu-item aria-disabled="true" selectable selected>Item 1</sl-menu-item>
      `);

      el.click();
      await el.updateComplete;

      expect(el.selected).to.be.true;
    });

    it('should not toggle selected when pressing enter', async () => {
      el = await fixture(html`
        <sl-menu-item aria-disabled="true" selectable selected>Item 1</sl-menu-item>
      `);

      el.focus();
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      expect(el.selected).to.be.true;
    });

    it('should not call click handlers on an aria-disabled item', async () => {
      const onClick = spy();

      el = await fixture(html`<sl-menu-item aria-disabled="true">Item 1</sl-menu-item>`);
      el.addEventListener('click', onClick);

      el.click();

      expect(onClick).not.to.have.been.called;
    });

    it('should not call keydown handlers on an aria-disabled item for enter and space', async () => {
      const onKeydown = spy(),
        enterEvent = new KeyboardEvent('keydown', {
          bubbles: true,
          cancelable: true,
          key: 'Enter'
        }),
        spaceEvent = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, key: ' ' });

      el = await fixture(html`<sl-menu-item aria-disabled="true">Item 1</sl-menu-item>`);
      el.addEventListener('keydown', onKeydown);

      el.dispatchEvent(enterEvent);
      el.dispatchEvent(spaceEvent);

      expect(onKeydown).not.to.have.been.called;
      expect(enterEvent.defaultPrevented).to.be.true;
      expect(spaceEvent.defaultPrevented).to.be.true;
    });

    it('should still let arrow keydown events continue on an aria-disabled item', async () => {
      const onKeydown = spy(),
        arrowEvent = new KeyboardEvent('keydown', {
          bubbles: true,
          cancelable: true,
          key: 'ArrowDown'
        });

      el = await fixture(html`<sl-menu-item aria-disabled="true">Item 1</sl-menu-item>`);
      el.addEventListener('keydown', onKeydown);

      el.dispatchEvent(arrowEvent);

      expect(onKeydown).to.have.been.calledOnce;
      expect(arrowEvent.defaultPrevented).to.be.false;
    });
  });

  describe('switch', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-menu-item switch>Settings</sl-menu-item>`);
    });

    it('should render a switch component', () => {
      const switchEl = el.renderRoot.querySelector('sl-switch');

      expect(switchEl).to.exist;
    });

    it('should have menuitemcheckbox role', () => {
      expect(el).to.have.attribute('role', 'menuitemcheckbox');
    });

    it('should have aria-checked false when not selected', () => {
      expect(el).to.have.attribute('aria-checked', 'false');
    });

    it('should have aria-checked true when selected', async () => {
      el.selected = true;
      await el.updateComplete;

      expect(el).to.have.attribute('aria-checked', 'true');
    });

    it('should pass checked state to the switch', async () => {
      const switchEl = el.renderRoot.querySelector('sl-switch');

      expect(switchEl).not.to.have.attribute('checked');

      el.selected = true;
      await el.updateComplete;

      expect(switchEl).to.have.attribute('checked');
    });

    it('should toggle selected when the switch is clicked', async () => {
      const switchEl = el.renderRoot.querySelector('sl-switch')!;

      expect(el.selected).not.to.be.true;

      await userEvent.click(switchEl);
      await el.updateComplete;

      expect(el.selected).to.be.true;
    });

    it('should toggle selected when the menu item wrapper is clicked', async () => {
      expect(el.selected).not.to.be.true;

      el.click();
      await el.updateComplete;

      expect(el.selected).to.be.true;

      el.click();
      await el.updateComplete;

      expect(el.selected).not.to.be.true;
    });

    it('should toggle selected when focused and pressing enter', async () => {
      el.focus();
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      expect(el.selected).to.be.true;

      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      expect(el.selected).not.to.be.true;
    });

    it('should toggle selected when focused and pressing space', async () => {
      el.focus();
      await userEvent.keyboard('{Space}');
      await el.updateComplete;

      expect(el.selected).to.be.true;

      await userEvent.keyboard('{Space}');
      await el.updateComplete;

      expect(el.selected).not.to.be.true;
    });

    it('should emit an sl-select event when the switch changes', async () => {
      const onSelect = spy();

      el.addEventListener('sl-select', onSelect);

      const switchEl = el.renderRoot.querySelector('sl-switch')!;
      await userEvent.click(switchEl);
      await el.updateComplete;

      expect(onSelect).to.have.been.calledOnce;
      expect(onSelect.firstCall.args[0]).to.be.instanceOf(CustomEvent);
      expect((onSelect.firstCall.args[0] as CustomEvent).detail).to.be.true;
    });

    it('should emit an sl-select event when clicked', () => {
      const onSelect = spy();

      el.addEventListener('sl-select', onSelect);
      el.click();

      expect(onSelect).to.have.been.calledOnce;
    });

    it('should not toggle when disabled and clicked', async () => {
      el.ariaDisabled = 'true';
      await el.updateComplete;

      el.click();
      await el.updateComplete;

      expect(el.selected).not.to.be.true;
    });

    it('should not toggle when disabled and pressing enter', async () => {
      el.ariaDisabled = 'true';
      await el.updateComplete;

      el.focus();
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      expect(el.selected).not.to.be.true;
    });

    it('should not toggle when aria-disabled and clicked', async () => {
      el.setAttribute('aria-disabled', 'true');
      await el.updateComplete;

      el.click();
      await el.updateComplete;

      expect(el.selected).not.to.be.true;
    });

    it('should remove aria-checked when switch property is removed', async () => {
      el.switch = false;
      await el.updateComplete;

      expect(el).not.to.have.attribute('aria-checked');
    });

    it('should change role back to menuitem when switch property is removed', async () => {
      el.switch = false;
      await el.updateComplete;

      expect(el).to.have.attribute('role', 'menuitem');
    });

    it('should have a tabindex of -1 on the switch to avoid double focus', () => {
      const switchEl = el.renderRoot.querySelector('sl-switch');

      expect(switchEl).to.have.attribute('tabindex', '-1');
    });
  });

  describe('shortcut', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-menu-item shortcut="$mod+Digit1">Item 1</sl-menu-item>`);
    });

    it('should have a shortcut', () => {
      expect(el.shortcut).to.equal('$mod+Digit1');
    });

    it('should have an aria-keyshortcuts attribute', () => {
      expect(el).to.have.attribute(
        'aria-keyshortcuts',
        navigator.platform.indexOf('Mac') > -1 ? 'Meta+1' : 'Ctrl+1'
      );
    });

    it('should hide the kbd element from assistive technologies', () => {
      const kbd = el.renderRoot.querySelector('kbd');

      expect(kbd).to.exist;
      expect(kbd).to.have.attribute('aria-hidden', 'true');
    });

    it('should render the shortcut', () => {
      // Take into account that these tests are also running on Linux
      const text = navigator.platform.indexOf('Mac') > -1 ? '⌘1' : 'Ctrl1';

      expect(el.renderRoot.querySelector('kbd')).to.have.text(text);
    });

    it('should trigger the menu item when the shortcut is pressed', async () => {
      const onClick = spy();

      el.addEventListener('click', onClick);

      await userEvent.keyboard(
        navigator.platform.indexOf('Mac') > -1 ? '{Meta>}1{/Meta}' : '{Control>}1{/Control}'
      );

      expect(onClick).to.have.been.calledOnce;
    });

    it('should not trigger the menu item when the shortcut is pressed and the menu item is aria-disabled', async () => {
      const onClick = spy();

      el.addEventListener('click', onClick);
      el.setAttribute('aria-disabled', 'true');
      await el.updateComplete;

      await userEvent.keyboard('{Meta>}1{/Meta}');

      expect(onClick).not.to.have.been.called;
    });
  });

  describe('submenu', () => {
    let menu: Menu;

    beforeEach(async () => {
      el = await fixture(html`
        <sl-menu-item>
          Item 1
          <sl-menu slot="submenu">
            <sl-menu-item>Subitem 1</sl-menu-item>
            <sl-menu-item>Subitem 2</sl-menu-item>
          </sl-menu>
        </sl-menu-item>
      `);

      menu = el.querySelector('sl-menu') as Menu;
    });

    it('should have an aria-expanded attribute', () => {
      expect(el).to.have.attribute('aria-expanded', 'false');
    });

    it('should set aria-expanded to true when the submenu is open', async () => {
      el.dispatchEvent(new PointerEvent('pointerenter'));
      await menu.updateComplete;

      expect(el).to.have.attribute('aria-expanded', 'true');
    });

    it('should have an aria-haspopup attribute', () => {
      expect(el).to.have.attribute('aria-haspopup', 'menu');
    });

    it('should have an aria-controls attribute referring to the submenu', () => {
      expect(menu.id).not.to.be.empty;
      expect(el).to.have.attribute('aria-controls', menu.id);
      expect(document.getElementById(menu.id)).to.equal(menu);
    });

    it('should remove the submenu attributes when the submenu is removed', async () => {
      menu.remove();
      await expect.poll(() => el.submenu).toBeUndefined();
      await el.updateComplete;

      expect(el).not.to.have.attribute('aria-expanded');
      expect(el).not.to.have.attribute('aria-haspopup');
      expect(el).not.to.have.attribute('aria-controls');
    });

    it('should render an icon indicating the submenu', () => {
      const icon = el.renderRoot.querySelector('sl-icon');

      expect(icon).to.exist;
      expect(icon).to.have.attribute('name', 'chevron-right');
    });

    it('should anchor the submenu to the menu item', () => {
      expect(menu.anchorElement).to.equal(el);
    });

    it('should have a position of right-start', () => {
      expect(menu.position).to.equal('right-start');
    });

    it('should show the submenu when the pointer enters the menu item', async () => {
      el.dispatchEvent(new PointerEvent('pointerenter'));
      await menu.updateComplete;

      expect(menu).to.match(':popover-open');
    });

    it('should keep the submenu open when the pointer leaves the menu item', async () => {
      el.dispatchEvent(new PointerEvent('pointerenter'));
      await menu.updateComplete;

      el.dispatchEvent(new PointerEvent('pointerleave'));
      await menu.updateComplete;

      expect(menu).to.match(':popover-open');
    });

    it('should show the submenu when the menu item is focused and pressing enter', async () => {
      el.focus();
      await userEvent.keyboard('{Enter}');

      expect(menu).to.match(':popover-open');
    });

    it('should show the submenu when the menu item is focused and pressing space', async () => {
      el.focus();
      await userEvent.keyboard('{Space}');

      expect(menu).to.match(':popover-open');
    });

    it('should not show the submenu when aria-disabled and pressing enter', async () => {
      el.setAttribute('aria-disabled', 'true');
      el.focus();

      await userEvent.keyboard('{Enter}');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(menu).not.to.match(':popover-open');
    });

    it('should not show the submenu when aria-disabled and pressing space', async () => {
      el.setAttribute('aria-disabled', 'true');
      el.focus();

      await userEvent.keyboard('{Space}');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(menu).not.to.match(':popover-open');
    });

    it('should toggle the submenu when pressing arrow right/left', async () => {
      el.getBoundingClientRect = () => DOMRect.fromRect({ x: 100, y: 100, width: 100, height: 40 });
      menu.getBoundingClientRect = () =>
        DOMRect.fromRect({ x: 220, y: 100, width: 100, height: 100 });

      el.focus();

      await userEvent.keyboard('{ArrowRight}');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(menu).to.match(':popover-open');
      expect(menu.querySelector('sl-menu-item')).to.equal(document.activeElement);

      await userEvent.keyboard('{ArrowLeft}');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(menu).not.to.match(':popover-open');
      expect(el).to.equal(document.activeElement);
    });

    it('should calculate the safe triangle using the resolved side', async () => {
      el.dispatchEvent(new PointerEvent('pointerenter'));
      await menu.updateComplete;

      el.getBoundingClientRect = () => DOMRect.fromRect({ x: 100, y: 100, width: 100, height: 40 });
      menu.getBoundingClientRect = () =>
        DOMRect.fromRect({ x: 220, y: 100, width: 100, height: 100 });

      const container = el.renderRoot.querySelector<HTMLElement>('.container')!,
        safeTriangle = el.renderRoot.querySelector<HTMLElement>('.safe-triangle')!;

      container.dispatchEvent(
        new PointerEvent('pointermove', { bubbles: true, clientX: 150, clientY: 120 })
      );

      expect(safeTriangle.style.inlineSize).to.equal('120px');
      expect(safeTriangle.style.clipPath).to.contain('100% 0');
    });
  });

  describe('submenu in a menu', () => {
    let root: Menu, items: MenuItem[], submenus: Menu[];

    beforeEach(async () => {
      root = await fixture(html`
        <sl-menu>
          <sl-menu-item>
            Item 1
            <sl-menu slot="submenu">
              <sl-menu-item>Subitem 1</sl-menu-item>
              <sl-menu-item>Subitem 2</sl-menu-item>
              <sl-menu-item>Subitem 3</sl-menu-item>
              <sl-menu-item>Subitem 4</sl-menu-item>
              <sl-menu-item>Subitem 5</sl-menu-item>
              <sl-menu-item>Subitem 6</sl-menu-item>
            </sl-menu>
          </sl-menu-item>
          <sl-menu-item>Item 2</sl-menu-item>
          <sl-menu-item aria-disabled="true">Item 3</sl-menu-item>
          <sl-menu-item>
            Item 4
            <sl-menu slot="submenu">
              <sl-menu-item>Subitem 1</sl-menu-item>
            </sl-menu>
          </sl-menu-item>
        </sl-menu>
      `);

      root.style.position = 'fixed';
      root.style.inset = '0 auto auto 0';
      root.showPopover();
      await new Promise(resolve => setTimeout(resolve, 50));

      items = Array.from(root.querySelectorAll<MenuItem>(':scope > sl-menu-item'));
      submenus = items.map(item => item.submenu).filter((submenu): submenu is Menu => !!submenu);
    });

    it('should keep the submenu open when the pointer moves outside the submenu', async () => {
      await userEvent.hover(items[0]);
      await userEvent.hover(submenus[0].querySelector('sl-menu-item')!);
      await userEvent.unhover(submenus[0]);

      expect(submenus[0]).to.match(':popover-open');
    });

    it('should hide the submenu when the pointer enters another menu item', async () => {
      await userEvent.hover(items[0]);
      expect(submenus[0]).to.match(':popover-open');

      await userEvent.hover(items[1]);

      expect(submenus[0]).not.to.match(':popover-open');
    });

    it('should hide the submenu when the pointer moves over a disabled menu item', async () => {
      await userEvent.hover(items[0]);
      expect(submenus[0]).to.match(':popover-open');

      // Disabled menu items have `pointer-events: none`, so this hovers the menu beneath it
      await userEvent.hover(items[2], { force: true });

      expect(submenus[0]).not.to.match(':popover-open');
    });

    it('should hide the safe triangle when the submenu is closed while hovering', async () => {
      await userEvent.hover(items[0]);

      const safeTriangle = items[0].renderRoot.querySelector<HTMLElement>('.safe-triangle')!;
      expect(getComputedStyle(safeTriangle).display).to.equal('block');

      submenus[0].hidePopover();
      await items[0].updateComplete;

      expect(getComputedStyle(safeTriangle).display).to.equal('none');
    });

    it('should switch submenus when the pointer enters another menu item with a submenu', async () => {
      await userEvent.hover(items[0]);
      await userEvent.hover(items[3]);

      expect(submenus[0]).not.to.match(':popover-open');
      expect(submenus[1]).to.match(':popover-open');
    });

    it('should cover the sibling menu items with the safe triangle when moving diagonally', async () => {
      await userEvent.hover(items[0]);
      await new Promise(resolve => setTimeout(resolve, 50));

      const itemRect = items[0].getBoundingClientRect(),
        submenuRect = submenus[0].getBoundingClientRect(),
        sibling = items[1].getBoundingClientRect(),
        start = { x: itemRect.left + itemRect.width / 2, y: itemRect.top + itemRect.height / 2 };

      // Ensure the submenu reaches below the hovered item, so the diagonal crosses the siblings
      expect(submenuRect.left).to.be.greaterThanOrEqual(itemRect.right - 1);
      expect(submenuRect.bottom).to.be.greaterThan(sibling.bottom);

      items[0].renderRoot
        .querySelector('.container')!
        .dispatchEvent(
          new PointerEvent('pointermove', { bubbles: true, clientX: start.x, clientY: start.y })
        );

      // A point on the way from the pointer to the bottom-left corner of the submenu, above Item 2
      const y = sibling.top + sibling.height / 2,
        progress = (y - start.y) / (submenuRect.bottom - start.y),
        x = start.x + (submenuRect.left - start.x) * progress + 4,
        hit = document.elementFromPoint(x, y);

      expect(hit).to.equal(items[0]);
      expect((items[0].renderRoot as ShadowRoot).elementFromPoint(x, y)).to.have.class(
        'safe-triangle'
      );

      // Moving the pointer there, over Item 2, keeps the submenu open
      // (`force` skips the actionability checks, the hit test is asserted above.)
      await userEvent.hover(items[0], {
        force: true,
        position: { x: x - itemRect.left, y: y - itemRect.top }
      });

      expect(submenus[0]).to.match(':popover-open');
    });
  });
});
