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
import { beforeEach, describe, expect, it, vi } from 'vitest';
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

  it('should toggle a switch before closing the menu when its track is clicked', async () => {
    el = await fixture(html`
      <sl-menu-button>
        <span slot="button">Button</span>
        <sl-menu-item switch>Settings</sl-menu-item>
      </sl-menu-button>
    `);

    const item = el.querySelector('sl-menu-item')!,
      track = item.switchElement!.renderRoot.querySelector<HTMLElement>('[part="track"]')!;

    await userEvent.click(el.button);
    await userEvent.click(track);

    expect(el.menu).not.to.match(':popover-open');

    await userEvent.click(el.button);
    expect(el.menu).to.match(':popover-open');
    expect(item.selected).to.be.true;
    expect(item.switchElement!.checked).to.be.true;
  });

  it('should turn off a selected switch in a submenu', async () => {
    el = await fixture(html`
      <sl-menu-button>
        <span slot="button">Button</span>
        <sl-menu-item>
          Profile
          <sl-menu slot="submenu">
            <sl-menu-item switch selected>Avatar</sl-menu-item>
          </sl-menu>
        </sl-menu-item>
      </sl-menu-button>
    `);

    await userEvent.click(el.button);
    await userEvent.hover(el.querySelector('sl-menu-item')!);

    const item = el.querySelector('sl-menu')!.querySelector('sl-menu-item')!,
      track = item.switchElement!.renderRoot.querySelector<HTMLElement>('[part="track"]')!;

    await userEvent.click(track);

    expect(item.selected).to.be.false;
    expect(el.menu).not.to.match(':popover-open');
  });

  it('should handle clicks on items added to an existing group after render', async () => {
    el = await fixture(html`
      <sl-menu-button>
        <span slot="button">Button</span>
        <sl-menu-item-group>
          <sl-menu-item>Item 1</sl-menu-item>
        </sl-menu-item-group>
      </sl-menu-button>
    `);

    const item = document.createElement('sl-menu-item'),
      onClick = vi.fn<() => void>();

    item.textContent = 'Item 2';
    item.addEventListener('click', onClick);
    el.querySelector('sl-menu-item-group')!.append(item);

    await userEvent.click(el.renderRoot.querySelector('sl-button')!);
    await userEvent.click(item);

    expect(onClick).toHaveBeenCalledOnce();
    expect(item.menu).to.equal(el.renderRoot.querySelector('sl-menu'));
  });

  it('should keep submenu items out of root navigation when a group changes', async () => {
    el = await fixture(html`
      <sl-menu-button>
        <span slot="button">Button</span>
        <sl-menu-item-group>
          <sl-menu-item>
            Parent
            <sl-menu slot="submenu">
              <sl-menu-item>Child</sl-menu-item>
            </sl-menu>
          </sl-menu-item>
        </sl-menu-item-group>
      </sl-menu-button>
    `);

    const group = el.querySelector('sl-menu-item-group')!,
      submenu = group.querySelector('sl-menu')!,
      child = submenu.querySelector('sl-menu-item')!,
      sibling = document.createElement('sl-menu-item');

    sibling.textContent = 'Sibling';
    group.append(sibling);
    await sibling.updateComplete;

    el.button.click();
    await userEvent.keyboard('{ArrowDown}');

    expect(document.activeElement).to.equal(sibling);
    expect(child.menu).to.equal(submenu);
  });

  it('should navigate from the focused item after prepending an item to its group', async () => {
    el = await fixture(html`
      <sl-menu-button>
        <span slot="button">Button</span>
        <sl-menu-item-group>
          <sl-menu-item>A</sl-menu-item>
          <sl-menu-item>B</sl-menu-item>
          <sl-menu-item>C</sl-menu-item>
        </sl-menu-item-group>
      </sl-menu-button>
    `);

    const group = el.querySelector('sl-menu-item-group')!,
      items = group.querySelectorAll('sl-menu-item'),
      item = document.createElement('sl-menu-item');

    el.button.click();
    await userEvent.keyboard('{ArrowDown}');

    expect(document.activeElement).to.equal(items[1]);

    item.textContent = 'X';
    group.prepend(item);
    await item.updateComplete;

    await userEvent.keyboard('{ArrowDown}');

    expect(document.activeElement).to.equal(items[2]);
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

    it('should open below the button in a vertically translated row on the first frame', async () => {
      el.style.cssText = 'position: absolute; top: 50px; left: 200px; transform: translateY(148px)';

      button.click();
      await new Promise(resolve => requestAnimationFrame(resolve));

      expect(menu.getBoundingClientRect().top).to.be.closeTo(
        button.getBoundingClientRect().bottom + 6,
        1
      );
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

      it('should restore focus to the button when Escape closes the menu', async () => {
        button.click();

        await expect.poll(() => document.activeElement).to.equal(el.querySelector('sl-menu-item'));

        await userEvent.keyboard('{Escape}');

        expect(menu).not.to.match(':popover-open');
        expect(el.shadowRoot?.activeElement).to.equal(button);
      });

      it('should keep focus on an outside input when clicked', async () => {
        const outside = document.createElement('input');
        el.before(outside);

        button.click();
        await expect
          .poll(() => getForwardedAriaAttribute(button, 'aria-expanded'))
          .to.equal('true');
        await userEvent.click(outside);

        await expect
          .poll(() => getForwardedAriaAttribute(button, 'aria-expanded'))
          .to.equal('false');
        expect(document.activeElement).to.equal(outside);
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

        it('should focus the first item on ArrowDown after ArrowUp on a closed top menu', async () => {
          el.position = 'top';
          await el.updateComplete;
          button.focus();

          await userEvent.keyboard('{ArrowUp}');

          expect(menu).not.to.match(':popover-open');

          await userEvent.keyboard('{ArrowDown}');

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

  it('should close the menu without reopening it on the switch', async () => {
    el = await fixture(html`
      <sl-menu-button>
        <span slot="button">Display options</span>
        <sl-menu-item switch>Show only PTA</sl-menu-item>
      </sl-menu-button>
    `);

    button = el.renderRoot.querySelector('sl-button')!;
    menu = el.renderRoot.querySelector('sl-menu')!;

    const item = el.querySelector('sl-menu-item')!,
      toggle = item.renderRoot
        .querySelector('sl-switch')!
        .renderRoot.querySelector<HTMLElement>('#toggle')!,
      states: string[] = [];

    menu.addEventListener('beforetoggle', event => states.push(event.newState));

    await userEvent.click(button);
    await userEvent.click(toggle);

    expect(item.selected).to.be.true;
    expect(states).to.deep.equal(['open', 'closed']);
    expect(menu).not.to.match(':popover-open');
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

    it('should close one submenu at a time and restore focus on Escape', async () => {
      const tree = el.querySelector('sl-menu-item')!,
        first = tree.querySelector('sl-menu')!,
        coniferous = first.querySelector('sl-menu-item')!,
        second = coniferous.querySelector('sl-menu')!;

      button.focus();
      await userEvent.keyboard('{ArrowDown}{ArrowRight}{ArrowRight}');

      expect(second).to.match(':popover-open');
      expect(document.activeElement).to.equal(second.querySelector('sl-menu-item'));

      await userEvent.keyboard('{Escape}');

      expect(second).not.to.match(':popover-open');
      expect(first).to.match(':popover-open');
      expect(document.activeElement).to.equal(coniferous);

      await userEvent.keyboard('{Escape}');

      expect(first).not.to.match(':popover-open');
      expect(menu).to.match(':popover-open');
      expect(document.activeElement).to.equal(tree);
    });

    it('should close only the hovered submenu on Escape and focus its trigger', async () => {
      const trigger = el.querySelector('sl-menu-item')!,
        submenu = trigger.querySelector('sl-menu')!;

      button.click();
      await userEvent.hover(trigger);
      expect(submenu).to.match(':popover-open');

      const nestedTrigger = submenu.querySelector('sl-menu-item')!,
        nestedMenu = nestedTrigger.querySelector('sl-menu')!;

      await userEvent.hover(nestedTrigger);
      expect(nestedMenu).to.match(':popover-open');
      expect(document.activeElement).to.equal(trigger);

      await userEvent.keyboard('{Escape}');
      expect(nestedMenu).not.to.match(':popover-open');
      expect(submenu).to.match(':popover-open');
      expect(document.activeElement).to.equal(nestedTrigger);

      await userEvent.keyboard('{Escape}');
      expect(submenu).not.to.match(':popover-open');
      expect(menu).to.match(':popover-open');
      expect(document.activeElement).to.equal(trigger);

      await userEvent.keyboard('{Escape}');
      expect(menu).not.to.match(':popover-open');
      expect(el.shadowRoot?.activeElement).to.equal(button);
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

  describe('grouped nested submenus', () => {
    let treeItem: MenuItem, level2Menu: Menu, coniferousItem: MenuItem, level3Menu: Menu;

    beforeEach(async () => {
      el = await fixture(html`
        <sl-menu-button>
          <span slot="button">Button</span>

          <sl-menu-item-group heading="Group">
            <sl-menu-item>
              Tree
              <sl-menu slot="submenu">
                <sl-menu-item>
                  Coniferous
                  <sl-menu slot="submenu">
                    <sl-menu-item>Scots pine</sl-menu-item>
                  </sl-menu>
                </sl-menu-item>
              </sl-menu>
            </sl-menu-item>
          </sl-menu-item-group>
        </sl-menu-button>
      `);

      button = el.renderRoot.querySelector('sl-button') as Button;
      menu = el.renderRoot.querySelector('sl-menu') as Menu;
      treeItem = el.querySelector('sl-menu-item')!;
      level2Menu = treeItem.querySelector('sl-menu')!;
      coniferousItem = level2Menu.querySelector('sl-menu-item')!;
      level3Menu = coniferousItem.querySelector('sl-menu')!;

      await new Promise(resolve => setTimeout(resolve, 50));
    });

    it('should only treat the menu items of the group as items of the menu', () => {
      expect(treeItem.menu).to.equal(menu);
      expect(coniferousItem.menu).to.equal(level2Menu);
    });

    it('should keep the nested submenus open when the pointer returns to the same menu item', async () => {
      button.click();
      await new Promise(resolve => setTimeout(resolve, 50));

      level2Menu.showPopover();
      level3Menu.showPopover();

      treeItem.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, composed: true }));

      expect(level2Menu).to.match(':popover-open');
      expect(level3Menu).to.match(':popover-open');
    });

    it('should keep a closing submenu in place when its parent menu reopens', async () => {
      // The tests run with reduced motion, so add the closing transition. The parent menu needs it
      // too, otherwise it hides the submenu inside it right away.
      level2Menu.style.transition = level3Menu.style.transition =
        'display 1s allow-discrete, overlay 1s allow-discrete';

      button.click();
      await new Promise(resolve => setTimeout(resolve, 50));

      level2Menu.showPopover();
      level3Menu.showPopover();
      await new Promise(resolve => setTimeout(resolve, 50));

      const { x, y } = level3Menu.getBoundingClientRect();

      level2Menu.hidePopover();
      await new Promise(resolve => setTimeout(resolve, 50));
      level2Menu.showPopover();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(level3Menu).not.to.match(':popover-open');
      expect(getComputedStyle(level3Menu).display).to.equal('flex');

      const rect = level3Menu.getBoundingClientRect();
      expect(rect.x).to.be.closeTo(x, 1);
      expect(rect.y).to.be.closeTo(y, 1);

      // Opening it again should anchor it to the menu item again
      level3Menu.showPopover();
      expect(level3Menu).not.to.have.attribute('data-position-fallback');
    });
  });
});
