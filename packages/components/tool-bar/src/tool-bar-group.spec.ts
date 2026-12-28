import { faBold, faItalic, faUnderline } from '@fortawesome/pro-regular-svg-icons';
import { faBold as fasBold, faItalic as fasItalic } from '@fortawesome/pro-solid-svg-icons';
import { type Button } from '@sl-design-system/button';
import '@sl-design-system/button/register.js';
import { Icon } from '@sl-design-system/icon';
import '@sl-design-system/icon/register.js';
import { type MenuButton, type MenuItem } from '@sl-design-system/menu';
import '@sl-design-system/menu/register.js';
import { type ToggleButton } from '@sl-design-system/toggle-button';
import '@sl-design-system/toggle-button/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { type TemplateResult, html } from 'lit';
import { spy } from 'sinon';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import './register.js';
import { type ToolBarGroup } from './tool-bar-group.js';
import { type ToolBar } from './tool-bar.js';

Icon.register(faBold, faItalic, faUnderline, fasBold, fasItalic);

const settle = () => new Promise(resolve => setTimeout(resolve, 100));

/** Returns the id of the slotted control that has focus. */
const focused = () => document.activeElement?.id;

const template = (width = '900px'): TemplateResult => html`
  <button id="before">Before</button>
  <sl-tool-bar aria-label="Editor" style="inline-size: ${width}">
    <sl-tool-bar-group label="Formatting" selects="multiple">
      <sl-toggle-button id="bold">Bold</sl-toggle-button>
      <sl-toggle-button id="italic">Italic</sl-toggle-button>
      <sl-toggle-button id="underline">Underline</sl-toggle-button>
    </sl-tool-bar-group>
    <sl-tool-bar-divider></sl-tool-bar-divider>
    <sl-tool-bar-group label="Alignment" selects="single">
      <sl-toggle-button id="left">Left</sl-toggle-button>
      <sl-toggle-button id="center" pressed>Center</sl-toggle-button>
      <sl-toggle-button id="right">Right</sl-toggle-button>
    </sl-tool-bar-group>
    <sl-tool-bar-divider></sl-tool-bar-divider>
    <sl-tool-bar-group label="Insert">
      <sl-menu-button id="insert">
        <span slot="button">Insert</span>
        <sl-menu-item>Image</sl-menu-item>
        <sl-menu-item>Table</sl-menu-item>
      </sl-menu-button>
      <sl-button id="link">Link</sl-button>
    </sl-tool-bar-group>
  </sl-tool-bar>
  <button id="after" tabindex="0">After</button>
`;

const setup = async (width?: string): Promise<ToolBar> => {
  const wrapper = await fixture<HTMLElement>(html`<div>${template(width)}</div>`),
    toolBar = wrapper.querySelector('sl-tool-bar')!;

  await settle();
  await toolBar.updateComplete;

  return toolBar;
};

const toggle = (el: ToolBar, id: string): ToggleButton => el.querySelector<ToggleButton>(`#${id}`)!;

describe('sl-tool-bar-group', () => {
  describe('defaults', () => {
    let el: ToolBarGroup;

    beforeEach(async () => {
      el = await fixture(html`
        <sl-tool-bar-group label="Formatting">
          <sl-toggle-button>Bold</sl-toggle-button>
          <sl-toggle-button>Italic</sl-toggle-button>
        </sl-tool-bar-group>
      `);
    });

    it('should be a labelled group', () => {
      const group = el.renderRoot.querySelector('[part="group"]');

      expect(group).to.have.attribute('role', 'group');
      expect(group).to.have.attribute('aria-label', 'Formatting');
    });

    it('should update the label', async () => {
      el.label = 'Text';
      await el.updateComplete;

      expect(el.renderRoot.querySelector('[part="group"]')).to.have.attribute('aria-label', 'Text');
    });

    it('should be highlighted while it contains the focus', () => {
      const group = el.renderRoot.querySelector('[part="group"]')!,
        idle = getComputedStyle(group).backgroundColor;

      el.querySelector('sl-toggle-button')?.focus();
      const highlighted = getComputedStyle(group).backgroundColor;

      (document.activeElement as HTMLElement).blur();

      expect(highlighted).not.to.equal(idle);
      expect(getComputedStyle(group).backgroundColor).to.equal(idle);
    });

    it('should allow multiple pressed buttons', async () => {
      const [bold, italic] = el.querySelectorAll('sl-toggle-button');

      bold.button.click();
      italic.button.click();
      await el.updateComplete;

      expect(bold.pressed).to.be.true;
      expect(italic.pressed).to.be.true;
    });

    it('should release the other buttons when selects is single', async () => {
      el.selects = 'single';
      await el.updateComplete;

      const [bold, italic] = el.querySelectorAll('sl-toggle-button');

      bold.button.click();
      italic.button.click();
      await el.updateComplete;

      expect(bold.pressed).to.be.false;
      expect(italic.pressed).to.be.true;
    });
  });

  // The browser handles this when it supports `focusgroup`; vitest.setup.ts loads the polyfill in the
  // browsers that do not.
  describe('keyboard navigation', () => {
    let el: ToolBar;

    beforeEach(async () => {
      el = await setup();
      document.querySelector<HTMLElement>('#before')?.focus();
    });

    it('should have a tab stop per group', async () => {
      const stops: Array<string | undefined> = [];

      for (let i = 0; i < 4; i++) {
        await userEvent.keyboard('{Tab}');
        stops.push(focused());
      }

      expect(stops).to.deep.equal(['bold', 'center', 'insert', 'after']);
    });

    it('should navigate and wrap within the group using the arrow keys', async () => {
      const stops: Array<string | undefined> = [];

      await userEvent.keyboard('{Tab}');

      for (const key of ['ArrowRight', 'ArrowRight', 'ArrowRight', 'ArrowLeft']) {
        await userEvent.keyboard(`{${key}}`);
        stops.push(focused());
      }

      expect(stops).to.deep.equal(['italic', 'underline', 'bold', 'underline']);
    });

    it('should navigate past a menu button', async () => {
      toggle(el, 'link').focus();
      await userEvent.keyboard('{ArrowLeft}');
      expect(focused()).to.equal('insert');

      await userEvent.keyboard('{ArrowRight}');
      expect(focused()).to.equal('link');
    });

    it('should only fade the dividers next to the group with focus', async () => {
      const el = await setup(),
        faded = () =>
          Array.from(el.querySelectorAll('sl-tool-bar-divider')).map(divider =>
            divider.matches(':state(faded)')
          );

      expect(faded()).to.deep.equal([false, false]);

      toggle(el, 'bold').button.focus();
      await settle();
      expect(faded()).to.deep.equal([true, false]);

      toggle(el, 'center').button.focus();
      await settle();
      expect(faded()).to.deep.equal([true, true]);

      document.querySelector<HTMLElement>('#after')!.focus();
      await settle();
      expect(faded()).to.deep.equal([false, false]);
    });

    it('should navigate backwards when the controls have a tooltip', async () => {
      const stops: Array<string | undefined> = [];

      el.querySelectorAll<Button | MenuButton | ToggleButton>(
        'sl-button, sl-menu-button, sl-toggle-button'
      ).forEach(control => (control.tooltip = 'Tooltip'));
      await settle();

      toggle(el, 'underline').focus();

      for (const key of ['ArrowLeft', 'ArrowLeft', 'ArrowLeft']) {
        await userEvent.keyboard(`{${key}}`);
        stops.push(focused());
      }

      expect(stops).to.deep.equal(['italic', 'bold', 'underline']);

      toggle(el, 'link').focus();
      await userEvent.keyboard('{ArrowLeft}');

      expect(focused()).to.equal('insert');
    });

    it('should return to the last focused control', async () => {
      await userEvent.keyboard('{Tab}{ArrowRight}{Tab}');
      expect(focused()).to.equal('center');

      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
      expect(focused()).to.equal('italic');
    });

    it('should return to the pressed button when selects is single', async () => {
      await userEvent.keyboard('{Tab}{Tab}{ArrowRight}{Tab}');
      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

      expect(focused()).to.equal('center');
    });

    it('should start at the pressed button after it changes', async () => {
      toggle(el, 'center').pressed = false;
      toggle(el, 'right').pressed = true;
      await settle();

      await userEvent.keyboard('{Tab}{Tab}');

      expect(focused()).to.equal('right');
    });

    it('should skip disabled buttons', async () => {
      toggle(el, 'italic').disabled = true;
      await settle();

      await userEvent.keyboard('{Tab}{ArrowRight}');

      expect(focused()).to.equal('underline');
    });

    it('should include a button after it is enabled again', async () => {
      toggle(el, 'italic').disabled = true;
      await settle();
      toggle(el, 'italic').disabled = false;
      await settle();

      await userEvent.keyboard('{Tab}{ArrowRight}');

      expect(focused()).to.equal('italic');
    });

    it('should include a button that is added later', async () => {
      const button = document.createElement('sl-toggle-button');
      button.id = 'strikethrough';
      button.textContent = 'Strikethrough';

      toggle(el, 'underline').after(button);
      await settle();

      await userEvent.keyboard('{Tab}{ArrowLeft}');

      expect(focused()).to.equal('strikethrough');
    });

    it('should not leave an open menu when using the arrow keys', async () => {
      const menuButton = el.querySelector<MenuButton>('sl-menu-button')!,
        [image] = menuButton.querySelectorAll('sl-menu-item');

      menuButton.button.focus();
      await userEvent.keyboard('{Enter}');
      await settle();
      expect(document.activeElement).to.equal(image);

      await userEvent.keyboard('{ArrowRight}');
      expect(document.activeElement).to.equal(image);
    });

    it('should keep working after reconnecting the tool bar', async () => {
      const { nextSibling, parentElement } = el;

      el.remove();
      parentElement?.insertBefore(el, nextSibling);
      await settle();

      await userEvent.keyboard('{Tab}{ArrowRight}{Tab}');

      expect(focused()).to.equal('center');
    });

    it('should keep a tab stop per group after opening and closing a menu', async () => {
      el.querySelector<MenuButton>('sl-menu-button')!.button.focus();
      await userEvent.keyboard('{Enter}');
      await settle();
      await userEvent.keyboard('{Escape}');
      await settle();
      expect(focused()).to.equal('insert');

      await userEvent.keyboard('{ArrowRight}');
      expect(focused()).to.equal('link');

      await userEvent.keyboard('{Tab}');
      expect(focused()).to.equal('after');
    });

    it('should navigate within a group that was in the overflow menu', async () => {
      el.style.inlineSize = '400px';
      await settle();
      el.style.inlineSize = '900px';
      await settle();

      await userEvent.keyboard('{Tab}{Tab}{ArrowRight}');
      expect(focused()).to.equal('right');

      await userEvent.keyboard('{Tab}');
      expect(focused()).to.equal('insert');
    });
  });

  describe('tool bar', () => {
    it('should have the grouped state', async () => {
      const el = await setup();

      expect(el.matches(':state(grouped)')).to.be.true;
    });

    it('should not make the group itself focusable', async () => {
      const el = await setup();

      el.querySelectorAll('sl-tool-bar-group').forEach(group => {
        expect(group).not.to.have.attribute('tabindex');
      });
    });

    it('should not make the dividers focusable', async () => {
      const el = await setup();

      el.querySelectorAll('sl-tool-bar-divider').forEach(divider => {
        expect(divider).not.to.have.attribute('tabindex');
      });
    });

    it('should focus the first group', async () => {
      const el = await setup();

      el.focus();

      expect(focused()).to.equal('bold');
    });

    it('should switch back to a single tab stop when the groups are removed', async () => {
      const el = await setup();

      el.innerHTML = `
        <sl-button id="one">One</sl-button>
        <sl-button id="two">Two</sl-button>
      `;
      await settle();
      await el.updateComplete;

      expect(el.matches(':state(grouped)')).to.be.false;

      document.querySelector<HTMLElement>('#before')?.focus();
      await userEvent.keyboard('{Tab}');
      expect(focused()).to.equal('one');

      await userEvent.keyboard('{ArrowRight}');
      expect(focused()).to.equal('two');

      await userEvent.keyboard('{Tab}');
      expect(focused()).to.equal('after');
    });

    it('should disable the toggle buttons', async () => {
      const el = await setup(),
        bold = toggle(el, 'bold');

      el.disabled = true;
      await el.updateComplete;

      expect(bold.button).to.have.attribute('aria-disabled', 'true');

      bold.button.click();
      expect(bold.pressed).not.to.be.true;

      el.disabled = false;
      await el.updateComplete;

      expect(bold.button).not.to.have.attribute('aria-disabled');
    });
  });

  describe('overflow', () => {
    let el: ToolBar, menuItems: MenuItem[];

    const menuItem = (label: string): MenuItem =>
      menuItems.find(item => item.textContent?.trim() === label)!;

    beforeEach(async () => {
      el = await setup('400px');
      menuItems = Array.from(el.renderRoot.querySelectorAll('sl-menu-item'));
    });

    it('should move groups to the menu as a whole', () => {
      const visibility = Array.from(el.querySelectorAll('sl-tool-bar-group')).map(
        group => getComputedStyle(group).visibility
      );

      expect(visibility).to.deep.equal(['visible', 'hidden', 'hidden']);
    });

    it('should show the groups in the menu with their label', () => {
      const groups = Array.from(el.renderRoot.querySelectorAll('sl-menu-item-group'));

      expect(groups.map(group => group.heading)).to.deep.equal(['Alignment', 'Insert']);
    });

    it('should show the items of the group in the menu', () => {
      const [alignment, insert] = el.renderRoot.querySelectorAll('sl-menu-item-group'),
        submenu = insert.querySelector('sl-menu[slot="submenu"]');

      expect(alignment.children).to.have.length(3);
      expect(insert.children).to.have.length(2);
      expect(submenu?.querySelectorAll('sl-menu-item')).to.have.length(2);
      expect(menuItem('Link')).to.exist;
    });

    it('should only have a single line between the groups in the menu', () => {
      const [first, second] = el.renderRoot.querySelectorAll('sl-menu-item-group'),
        dividers = Array.from(el.renderRoot.querySelectorAll('sl-menu-button > hr'));

      el.renderRoot.querySelector('sl-menu-button')?.click();

      expect(dividers).to.not.be.empty;
      expect(dividers.every(hr => getComputedStyle(hr).display === 'none')).to.be.true;
      expect(getComputedStyle(first).borderBlockStartWidth).to.equal('0px');
      expect(getComputedStyle(second).borderBlockStartWidth).to.equal('1px');
    });

    it('should use radio items when selects is single', () => {
      expect(menuItem('Center')).to.have.attribute('role', 'menuitemradio');
      expect(menuItem('Center')).to.have.attribute('aria-checked', 'true');
      expect(menuItem('Left')).to.have.attribute('aria-checked', 'false');
    });

    it('should press the toggle button when its menu item is clicked', async () => {
      const onToggle = spy();

      el.addEventListener('sl-toggle', onToggle);
      menuItem('Right').click();
      await settle();

      expect(onToggle).to.have.been.calledOnce;
      expect(toggle(el, 'right').pressed).to.be.true;
      expect(toggle(el, 'center').pressed).to.be.false;
      expect(menuItem('Right')).to.have.attribute('aria-checked', 'true');
      expect(menuItem('Center')).to.have.attribute('aria-checked', 'false');
    });

    it('should not release the current choice when its menu item is clicked', async () => {
      menuItem('Center').click();
      await settle();

      expect(toggle(el, 'center').pressed).to.be.true;
      expect(menuItem('Center')).to.have.attribute('aria-checked', 'true');
    });

    it('should update the menu when a toggle button is pressed programmatically', async () => {
      toggle(el, 'center').pressed = false;
      toggle(el, 'left').pressed = true;
      await settle();

      expect(menuItem('Left')).to.have.attribute('aria-checked', 'true');
      expect(menuItem('Center')).to.have.attribute('aria-checked', 'false');
    });

    it('should have a tab stop for the overflow menu button', async () => {
      document.querySelector<HTMLElement>('#before')?.focus();

      await userEvent.keyboard('{Tab}{Tab}');
      expect(el.shadowRoot?.activeElement).to.equal(el.menuButton);

      await userEvent.keyboard('{Tab}');
      expect(focused()).to.equal('after');
    });
  });
});
