import { faGear } from '@fortawesome/pro-regular-svg-icons';
import { type Button } from '@sl-design-system/button';
import { Icon } from '@sl-design-system/icon';
import {
  getForwardedAccessibleName,
  getForwardedAriaAttribute,
  getForwardedAriaProperty,
  isForwardedDisabled
} from '@sl-design-system/shared/helpers/forward-aria.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type MenuButton } from './menu-button.js';
import { type MenuItem } from './menu-item.js';
import { type Menu } from './menu.js';
import './register.js';

Icon.register(faGear);

describe('sl-menu-button', () => {
  let el: MenuButton, button: Button, menu: Menu;

  it('should hide forwarded separators from assistive technologies', async () => {
    el = await fixture(html`
      <sl-menu-button>
        <span slot="button">Button</span>
        <sl-menu-item>Item 1</sl-menu-item>
        <hr />
        <sl-menu-item>Item 2</sl-menu-item>
      </sl-menu-button>
    `);

    await expect.poll(() => el.querySelector('hr')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('should navigate between link and action items with arrow keys', async () => {
    el = await fixture(html`
      <sl-menu-button>
        <span slot="button">Profile</span>
        <sl-menu-item href="#profile">Profile</sl-menu-item>
        <sl-menu-item>Sign out</sl-menu-item>
      </sl-menu-button>
    `);

    const items = el.querySelectorAll('sl-menu-item'),
      link = items[0].renderRoot.querySelector('a')!;
    button = el.renderRoot.querySelector('sl-button') as Button;
    button.click();

    await expect.poll(() => items[0].shadowRoot?.activeElement).toBe(link);
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).to.equal(items[1]);
    await userEvent.keyboard('{ArrowUp}');
    expect(items[0].shadowRoot?.activeElement).to.equal(link);
  });

  it('keeps grouped submenu descendants in their own menus and out of parent navigation', async () => {
    el = await fixture(html`
      <sl-menu-button>
        <span slot="button">Account</span>
        <sl-menu-item-group>
          <sl-menu-item id="first">First</sl-menu-item>
          <sl-menu-item id="parent">
            Language
            <sl-menu slot="submenu">
              <sl-menu-item id="child">English</sl-menu-item>
              <sl-menu-item id="nested-parent">
                More
                <sl-menu slot="submenu"><sl-menu-item id="grandchild">Other</sl-menu-item></sl-menu>
              </sl-menu-item>
            </sl-menu>
          </sl-menu-item>
          <sl-menu-item id="last">Last</sl-menu-item>
        </sl-menu-item-group>
      </sl-menu-button>
    `);
    button = el.button;
    menu = el.menu;
    const first = el.querySelector<MenuItem>('#first')!,
      parent = el.querySelector<MenuItem>('#parent')!,
      last = el.querySelector<MenuItem>('#last')!,
      child = el.querySelector<MenuItem>('#child')!,
      nestedParent = el.querySelector<MenuItem>('#nested-parent')!,
      grandchild = el.querySelector<MenuItem>('#grandchild')!,
      submenu = parent.querySelector<Menu>('sl-menu')!,
      nestedSubmenu = nestedParent.querySelector<Menu>('sl-menu')!;

    await expect.poll(() => first.menu).toBe(menu);
    await expect.poll(() => child.menu).toBe(submenu);
    await expect.poll(() => grandchild.menu).toBe(nestedSubmenu);
    expect(parent.menu).to.equal(menu);
    expect(last.menu).to.equal(menu);
    expect(nestedParent.menu).to.equal(submenu);

    button.click();
    expect(document.activeElement).to.equal(first);
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).to.equal(parent);
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).to.equal(last);
    await userEvent.keyboard('{ArrowUp}');
    expect(document.activeElement).to.equal(parent);
    await userEvent.keyboard('{ArrowRight}');
    expect(submenu).to.match(':popover-open');
    expect(menu).to.match(':popover-open');
    expect(document.activeElement).to.equal(child);
    await userEvent.keyboard('{ArrowDown}');
    expect(document.activeElement).to.equal(nestedParent);
    await userEvent.keyboard('{ArrowRight}');
    expect(nestedSubmenu).to.match(':popover-open');
    expect(document.activeElement).to.equal(grandchild);
    nestedSubmenu.setAttribute('actual-placement', 'right-start');
    await userEvent.keyboard('{ArrowLeft}');
    expect(document.activeElement).to.equal(nestedParent);
    expect(submenu).to.match(':popover-open');
    expect(menu).to.match(':popover-open');

    const extra = document.createElement('sl-menu-item');
    extra.textContent = 'Extra';
    el.append(extra);
    await expect.poll(() => extra.menu).toBe(menu);
    expect(child.menu).to.equal(submenu);
    expect(grandchild.menu).to.equal(nestedSubmenu);
  });

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-menu-button>
          <span slot="button">Button</span>

          <sl-menu-item>Item 1</sl-menu-item>
          <sl-menu-item>Item 2</sl-menu-item>
        </sl-menu-button>
      `);

      button = el.renderRoot.querySelector('sl-button') as Button;
      menu = el.renderRoot.querySelector('sl-menu') as Menu;
    });

    it('should not be disabled', () => {
      expect(el.disabled).not.to.be.true;
    });

    describe('button', () => {
      it('should have a disabled button when set', async () => {
        el.disabled = true;
        await el.updateComplete;

        expect(isForwardedDisabled(button)).to.be.true;
      });

      it('should not have an explicit size', () => {
        expect(button).not.to.have.attribute('size');
        expect(button.size).to.be.undefined;
      });

      it('should have a different size when set', async () => {
        el.size = 'sm';
        await el.updateComplete;

        expect(button).to.have.attribute('size', 'sm');
      });

      it('should have an outline fill', () => {
        expect(button).to.have.attribute('fill', 'outline');
      });

      it('should have a different fill when set', async () => {
        el.fill = 'solid';
        await el.updateComplete;

        expect(button).to.have.attribute('fill', 'solid');
      });

      it('should not have an explicit variant', () => {
        expect(button).not.to.have.attribute('variant');
      });

      it('should have a different variant when set', async () => {
        el.variant = 'primary';
        await el.updateComplete;

        expect(button).to.have.attribute('variant', 'primary');
      });

      it('should slot the button content', () => {
        const slot = button.querySelector('slot'),
          assignedElements = slot?.assignedElements();

        expect(slot).to.have.attribute('name', 'button');
        expect(assignedElements).to.have.length(1);
        expect(assignedElements?.at(0)).to.have.text('Button');
      });

      it('should have an arrow', () => {
        const icon = button.querySelector('sl-icon');

        expect(icon).to.exist;
        expect(icon).to.have.attribute('name', 'angle-down');
      });

      it('should focus the button after the menu is hidden', async () => {
        button.click();

        el.querySelector('sl-menu-item')?.focus();

        // The 50msec timeout fixes the flakiness of this test on headless browsers
        await new Promise(resolve => setTimeout(resolve, 50));

        await userEvent.keyboard('{Escape}');

        expect(el.shadowRoot?.activeElement).to.equal(button);
      });
    });

    describe('menu', () => {
      it('should have a bottom-start position', () => {
        expect(menu.position).to.equal('bottom-start');
      });

      it('should slot the menu items', () => {
        const slot = menu.querySelector('slot'),
          assignedElements = slot?.assignedElements();

        expect(slot).not.to.have.attribute('name');
        expect(assignedElements).to.have.length(2);
        expect(assignedElements).to.eql(Array.from(el.querySelectorAll(':scope > sl-menu-item')));
      });

      it('should be anchored to the button', () => {
        expect(menu.anchorElement).to.equal(button);
      });

      describe('show', () => {
        it('should toggle the menu when the button is clicked', async () => {
          await userEvent.click(button);
          expect(menu).to.match(':popover-open');

          await userEvent.click(button);
          expect(menu).not.to.match(':popover-open');
        });

        it('should emit an sl-toggle event when the menu opens', async () => {
          const event = new Promise<CustomEvent<boolean>>(resolve =>
            el.addEventListener('sl-toggle', event => resolve(event as CustomEvent<boolean>), {
              once: true
            })
          );

          button.click();

          expect((await event).detail).to.be.true;
        });

        it('should not show the menu when the button is clicked while disabled', async () => {
          el.disabled = true;
          await el.updateComplete;

          button.click();

          expect(menu).not.to.match(':popover-open');
        });

        it('should focus the first menu item when the button is clicked', async () => {
          // Ensure button is not focused
          document.body.focus();

          button.click();
          await new Promise(resolve => setTimeout(resolve, 50));

          expect(menu).to.match(':popover-open');
          expect(document.activeElement).to.equal(el.querySelector('sl-menu-item'));
        });

        it('should focus the first menu item when opened with Enter while button is focused', async () => {
          button.focus();

          await userEvent.keyboard('{Enter}');
          await new Promise(resolve => setTimeout(resolve, 50));

          expect(document.activeElement).to.equal(el.querySelector('sl-menu-item'));
        });

        it('should show the menu when the button is focused and the down arrow key is pressed', async () => {
          button.focus();
          await userEvent.keyboard('{ArrowDown}');

          expect(menu).to.match(':popover-open');
        });

        it('should focus the menu when the button is focused and the down arrow key is pressed', async () => {
          button.focus();
          await userEvent.keyboard('{ArrowDown}');

          expect(el.querySelector('sl-menu-item')).to.equal(document.activeElement);
        });

        it('should not scroll the page when the menu is opened with the down arrow key', async () => {
          const wrapper = await fixture<HTMLDivElement>(html`
            <div>
              <sl-menu-button>
                <span slot="button">Button</span>
                <sl-menu-item>Item 1</sl-menu-item>
              </sl-menu-button>
              <div style="block-size: 5000px"></div>
            </div>
          `);

          el = wrapper.querySelector('sl-menu-button')!;
          await el.updateComplete;

          el.button.focus();
          await userEvent.keyboard('{ArrowDown}');
          await new Promise(resolve => setTimeout(resolve, 100));

          expect(el.menu).to.match(':popover-open');
          expect(window.scrollY).to.equal(0);
        });

        it('should show the menu when the button is focused and the enter key is pressed', async () => {
          button.focus();
          await userEvent.keyboard('{Enter}');

          expect(menu).to.match(':popover-open');
        });

        it('should show the menu when the button is focused and the space key is pressed', async () => {
          button.focus();
          await userEvent.keyboard('{Space}');

          expect(menu).to.match(':popover-open');
        });
      });

      describe('hide', () => {
        beforeEach(async () => {
          button.click();

          // Give the browser time to open the popover
          await new Promise(resolve => setTimeout(resolve, 50));
        });

        it('should hide the menu when the button is clicked', () => {
          expect(menu).to.match(':popover-open');

          button.click();

          expect(menu).not.to.match(':popover-open');
        });

        it('should emit an sl-toggle event when the menu closes', async () => {
          const event = new Promise<CustomEvent<boolean>>(resolve =>
            el.addEventListener('sl-toggle', event => resolve(event as CustomEvent<boolean>), {
              once: true
            })
          );

          button.click();

          expect((await event).detail).to.be.false;
        });

        it('should hide the menu when the escape key is pressed', async () => {
          expect(menu).to.match(':popover-open');

          await userEvent.keyboard('{Escape}');

          expect(menu).not.to.match(':popover-open');
        });

        it('should hide the menu when a menu item is clicked', () => {
          expect(menu).to.match(':popover-open');

          el.querySelector('sl-menu-item')?.click();

          expect(menu).not.to.match(':popover-open');
        });

        it('should hide the menu when a menu item is focused and the enter key is pressed', async () => {
          expect(menu).to.match(':popover-open');

          el.querySelector('sl-menu-item')?.focus();
          await userEvent.keyboard('{Enter}');

          expect(menu).not.to.match(':popover-open');
        });

        it('should hide the menu when a menu item is focused and the space key is pressed', async () => {
          expect(menu).to.match(':popover-open');

          el.querySelector('sl-menu-item')?.focus();
          await userEvent.keyboard('{ }');

          expect(menu).not.to.match(':popover-open');
        });
      });
    });
  });

  describe('icon only button', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-menu-button>
          <sl-icon name="far-gear" slot="button"></sl-icon>

          <sl-menu-item>Item 1</sl-menu-item>
          <sl-menu-item>Item 2</sl-menu-item>
        </sl-menu-button>
      `);

      button = el.renderRoot.querySelector('sl-button') as Button;
    });

    it('should not have an arrow in the button', () => {
      expect(button.querySelector('sl-icon[name="angle-down"]')).not.to.exist;
    });

    it('should not have a selected span', () => {
      expect(button.querySelector('.selected')).not.to.exist;
    });

    it('should mark the button as icon only', async () => {
      // Wait for the MutationObserver to detect the sl-icon and update the icon-only state.
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(button).to.match(':state(icon-only)');
    });
  });

  describe('accessibility', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-menu-button>
          <span slot="button">Button</span>

          <sl-menu-item>Item 1</sl-menu-item>
          <sl-menu-item>Item 2</sl-menu-item>
        </sl-menu-button>
      `);

      button = el.renderRoot.querySelector('sl-button') as Button;
      menu = el.renderRoot.querySelector('sl-menu') as Menu;
    });

    it('should indicate it opens a menu', () => {
      expect(getForwardedAriaAttribute(button, 'aria-haspopup')).to.equal('menu');
    });

    it('should not be expanded', () => {
      expect(getForwardedAriaAttribute(button, 'aria-expanded')).to.equal('false');
    });

    it('should be expanded when the menu is open', async () => {
      button.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(getForwardedAriaAttribute(button, 'aria-expanded')).to.equal('true');
    });

    it('should be linked to the menu', () => {
      expect(getForwardedAriaProperty(button, 'ariaControlsElements')).to.contain(menu);
    });

    it('should proxy the aria-disabled attribute to the button element', async () => {
      el.setAttribute('aria-disabled', 'true');
      await new Promise(resolve => setTimeout(resolve));

      expect(el).to.not.have.attribute('aria-disabled');
      expect(isForwardedDisabled(button)).to.equal('aria');
    });

    it('should proxy the aria-label attribute to the button element', async () => {
      el.setAttribute('aria-label', 'Label');
      await new Promise(resolve => setTimeout(resolve));

      expect(el).to.not.have.attribute('aria-label');
      expect(getForwardedAccessibleName(button)).to.equal('Label');
    });

    it('should proxy the aria-labelledby attribute to ariaLabelledByElements on the button', async () => {
      const label = document.createElement('span');
      label.id = 'my-label';
      label.textContent = 'My label';
      el.insertAdjacentElement('afterend', label);
      el.setAttribute('aria-labelledby', 'my-label');

      await new Promise(resolve => setTimeout(resolve));

      expect(el).to.not.have.attribute('aria-labelledby');
      expect(button.ariaLabelledByElements).to.deep.equal([label]);

      label.remove();
    });
  });

  describe('tooltip', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-menu-button tooltip="Tooltip">
          <span slot="button">Button</span>

          <sl-menu-item>Item 1</sl-menu-item>
          <sl-menu-item>Item 2</sl-menu-item>
        </sl-menu-button>
      `);

      button = el.renderRoot.querySelector('sl-button') as Button;
      menu = el.renderRoot.querySelector('sl-menu') as Menu;
    });

    it('should not toggle the menu when the tooltip is clicked', async () => {
      button.renderRoot.querySelector('sl-tooltip')!.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(menu).not.to.match(':popover-open');
    });
  });

  describe('deeply nested submenus', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-menu-button>
          <span slot="button">Button</span>

          <sl-menu-item>
            Tree
            <sl-menu slot="submenu">
              <sl-menu-item>
                Coniferous
                <sl-menu slot="submenu">
                  <sl-menu-item>Scots pine</sl-menu-item>
                  <sl-menu-item>Norway spruce</sl-menu-item>
                </sl-menu>
              </sl-menu-item>
              <sl-menu-item>
                Deciduous
                <sl-menu slot="submenu">
                  <sl-menu-item>Oak</sl-menu-item>
                  <sl-menu-item>Maple</sl-menu-item>
                </sl-menu>
              </sl-menu-item>
            </sl-menu>
          </sl-menu-item>
        </sl-menu-button>
      `);

      button = el.renderRoot.querySelector('sl-button') as Button;
      menu = el.renderRoot.querySelector('sl-menu') as Menu;
    });

    it('should focus the deepest submenu item and keep every level open when navigating in with ArrowRight', async () => {
      const treeItem = el.querySelector('sl-menu-item')!,
        level2Menu = treeItem.querySelector('sl-menu')!,
        coniferousItem = level2Menu.querySelector('sl-menu-item')!,
        level3Menu = coniferousItem.querySelector('sl-menu')!;

      button.click();
      await new Promise(resolve => setTimeout(resolve, 50));

      await userEvent.keyboard('{ArrowRight}');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(level2Menu).to.match(':popover-open');
      expect(document.activeElement).to.equal(coniferousItem);

      await userEvent.keyboard('{ArrowRight}');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(menu).to.match(':popover-open');
      expect(level2Menu).to.match(':popover-open');
      expect(level3Menu).to.match(':popover-open');
      expect(document.activeElement).to.equal(level3Menu.querySelector('sl-menu-item'));
    });
  });
});
