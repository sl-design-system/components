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

  describe('danger indicator', () => {
    it.each([
      ['action', false],
      ['link', true]
    ] as const)(
      'should use the negative color when a danger %s is keyboard-focused',
      async (_, link) => {
        el = await fixture(
          link
            ? html`<sl-menu-item href="#profile" variant="danger">Profile</sl-menu-item>`
            : html`<sl-menu-item variant="danger">Action</sl-menu-item>`
        );
        el.style.setProperty('--sl-color-background-selected-bold', 'rgb(1, 2, 3)');
        el.style.setProperty('--sl-color-background-negative-bold', 'rgb(4, 5, 6)');

        await userEvent.keyboard('{Tab}');
        el.focus();

        const focused = link ? el.renderRoot.querySelector('a')! : el,
          indicator = link ? el.renderRoot.querySelector('.container')! : el,
          style = getComputedStyle(indicator, '::before');

        expect(focused).to.match(':focus-visible');
        expect(style.content).to.equal('""');
        expect(style.backgroundColor).to.equal('rgb(4, 5, 6)');
      }
    );

    it.each([
      ['action', false],
      ['link', true]
    ] as const)('should use the negative color when a danger %s is hovered', async (_, link) => {
      el = await fixture(
        link
          ? html`<sl-menu-item href="#profile" variant="danger">Profile</sl-menu-item>`
          : html`<sl-menu-item variant="danger">Action</sl-menu-item>`
      );
      el.style.setProperty('--sl-color-background-selected-bold', 'rgb(1, 2, 3)');
      el.style.setProperty('--sl-color-background-negative-bold', 'rgb(4, 5, 6)');

      await userEvent.hover(el);

      const style = getComputedStyle(el, '::before');

      expect(el).to.match(':hover');
      expect(style.content).to.equal('""');
      expect(style.backgroundColor).to.equal('rgb(4, 5, 6)');
    });
  });

  describe('links', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-menu-item href="#profile">Profile</sl-menu-item>`);
    });

    it('should focus a native link with menu item semantics', () => {
      const link = el.renderRoot.querySelector('a');

      expect(link).to.have.attribute('href', '#profile');
      expect(link).to.have.attribute('role', 'menuitem');
      el.focus();
      expect(el.shadowRoot?.activeElement).to.equal(link);
    });

    it('should activate the link with Enter and Space', async () => {
      const link = el.renderRoot.querySelector('a')!,
        onClick = spy((event: Event) => event.preventDefault());

      link.addEventListener('click', onClick);
      el.focus();
      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard('{Space}');

      expect(onClick).to.have.been.calledTwice;
    });

    it('should preserve keyboard modifiers when activating a link', async () => {
      const link = el.renderRoot.querySelector('a')!,
        onClick = spy((event: MouseEvent) => event.preventDefault());

      link.addEventListener('click', onClick);
      el.focus();
      await userEvent.keyboard('{Meta>}{Enter}{/Meta}');

      expect(onClick).to.have.been.calledOnce;
      expect(onClick.firstCall.args[0].metaKey).to.be.true;
    });

    it('should prevent activation and expose the disabled state on the link', async () => {
      const link = el.renderRoot.querySelector('a')!,
        onClick = spy();

      el.setAttribute('aria-disabled', 'true');
      await expect.poll(() => link.getAttribute('aria-disabled')).toBe('true');
      link.addEventListener('click', onClick);
      el.focus();
      await userEvent.keyboard('{Enter}');
      await userEvent.keyboard('{Space}');

      expect(el.shadowRoot?.activeElement).to.equal(link);
      expect(onClick).not.to.have.been.called;
    });

    it('should forward an accessible label to the native link', async () => {
      const link = el.renderRoot.querySelector('a')!;

      el.setAttribute('aria-label', 'Open profile');
      await expect.poll(() => link.getAttribute('aria-label')).toBe('Open profile');
    });

    it('should preserve link target and relationship attributes', async () => {
      el.target = '_blank';
      el.rel = 'noopener noreferrer';
      await el.updateComplete;

      const link = el.renderRoot.querySelector('a')!;

      expect(link).to.have.attribute('target', '_blank');
      expect(link).to.have.attribute('rel', 'noopener noreferrer');
    });

    it('should become an action again when href is removed', async () => {
      el.focus();
      el.removeAttribute('href');
      await el.updateComplete;

      expect(el.renderRoot.querySelector('a')).not.to.exist;
      expect(el).to.have.attribute('role', 'menuitem');
      expect(document.activeElement).to.equal(el);
    });

    it('should retain focus when a focused action becomes a link', async () => {
      el.removeAttribute('href');
      await el.updateComplete;
      el.focus();
      el.href = '#settings';
      await el.updateComplete;

      expect(el.shadowRoot?.activeElement).to.equal(el.renderRoot.querySelector('a'));
    });

    it('should retain link semantics and accessible attributes after reconnecting', () => {
      const parent = el.parentElement!,
        link = el.renderRoot.querySelector('a')!;

      el.remove();
      el.setAttribute('aria-label', 'Open profile');
      parent.append(el);

      expect(el).to.have.attribute('role', 'none');
      expect(link).to.have.attribute('aria-label', 'Open profile');
    });

    it('should forward an accessible label reference to the native link', async () => {
      const label = document.createElement('span'),
        link = el.renderRoot.querySelector('a')!;

      label.id = 'profile-label';
      label.textContent = 'Open profile';
      el.before(label);
      el.setAttribute('aria-labelledby', label.id);

      await expect.poll(() => link.ariaLabelledByElements?.[0]).toBe(label);
      label.remove();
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

    it('should have an aria-haspopup attribute on the wrapper', () => {
      const wrapper = el.renderRoot.querySelector<HTMLElement>('[part="wrapper"]');

      expect(wrapper).to.exist;
      expect(wrapper).to.have.attribute('aria-haspopup', 'true');
    });

    it('should have an aria-controls attribute on the wrapper', () => {
      const wrapper = el.renderRoot.querySelector<HTMLElement>('[part="wrapper"]');

      expect(wrapper).to.exist;
      expect(wrapper).to.have.attribute('aria-controls', menu.id);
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

    it('should toggle the submenu when the pointer enters and leaves the menu item', async () => {
      el.dispatchEvent(new PointerEvent('pointerenter'));
      await menu.updateComplete;

      expect(menu).to.match(':popover-open');

      el.dispatchEvent(new PointerEvent('pointerleave'));
      await menu.updateComplete;

      expect(menu).not.to.match(':popover-open');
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
      el.focus();
      await userEvent.keyboard('{ArrowRight}');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(menu).to.match(':popover-open');
      expect(menu.querySelector('sl-menu-item')).to.equal(document.activeElement);

      // Overwrite the actual-placement attribute to test the left arrow; the value
      // is unexpected because we're running in a headless browser.
      menu.setAttribute('actual-placement', 'right-start');

      await userEvent.keyboard('{ArrowLeft}');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(menu).not.to.match(':popover-open');
      expect(el).to.equal(document.activeElement);
    });
  });
});
