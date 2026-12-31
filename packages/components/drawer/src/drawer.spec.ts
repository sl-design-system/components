import '@sl-design-system/dialog/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { type SinonStub, restore, spy, stub } from 'sinon';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { type Drawer, type DrawerPlacement } from './drawer.js';
import './register.js';

describe('sl-drawer', () => {
  let el: Drawer;

  const dialog = (): HTMLDialogElement => el.renderRoot.querySelector('dialog')!;
  const footer = (): HTMLElement => el.renderRoot.querySelector('[part="footer"]')!;
  /** Whether the page is kept from scrolling with the workaround for WebKit. */
  const isLocked = (): boolean => getComputedStyle(document.documentElement).overflow === 'hidden';
  const isOpen = (): boolean => dialog().matches(':modal, :popover-open');

  /** Whether the element can get the focus, which it cannot when a modal drawer blocks the page. */
  const isBlocked = (element: HTMLElement | SVGElement): boolean => {
    let active = document.activeElement as HTMLElement | null;
    while (active?.shadowRoot?.activeElement) {
      active = active.shadowRoot.activeElement as HTMLElement;
    }

    element.focus();
    const blocked = !element.matches(':focus');
    active?.focus();

    return blocked;
  };

  const command = (name: string): void => {
    const event = new Event('command', { bubbles: true });
    (event as Event & { command: string }).command = name;
    el.dispatchEvent(event);
  };

  /** Scroll state queries are evaluated while the frame is rendered, not on the next microtask. */
  const nextFrame = (): Promise<void> =>
    new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));

  /** Resizes the page and waits for the new size to reach the layout and the media queries. */
  const viewport = async (width: number, height: number): Promise<void> => {
    await page.viewport(width, height);
    await until(() => window.innerWidth === width && window.innerHeight === height);
    await nextFrame();
  };

  /** Waits for state the drawer reaches on its own, such as a scroll settling on a snap point. */
  const until = async (predicate: () => boolean): Promise<void> => {
    const deadline = performance.now() + 2000;

    while (!predicate()) {
      if (performance.now() > deadline) {
        throw new Error('Timed out waiting for the drawer');
      }

      await new Promise(resolve => setTimeout(resolve, 16));
    }
  };

  beforeEach(async () => {
    el = await fixture(html`
      <sl-drawer>
        <h1 slot="heading">Drawer</h1>
        Body content
      </sl-drawer>
    `);
  });

  describe('defaults', () => {
    it('should exist', () => {
      expect(el).to.exist;
    });

    it('should render a dialog', () => {
      expect(dialog()).to.exist;
    });

    it('should render a header, body and footer', () => {
      expect(el.renderRoot.querySelector('header[part="header"]')).to.exist;
      expect(el.renderRoot.querySelector('div[part="body"]')).to.exist;
      expect(el.renderRoot.querySelector('footer[part="footer"]')).to.exist;
    });

    it('should be closed', () => {
      expect(el.open).to.not.equal(true);
      expect(isOpen()).to.equal(false);
    });

    it('should slide in from the inline end', () => {
      expect(el.placement).to.equal('inline-end');
    });
  });

  describe('opening and closing', () => {
    it('should open and close via the open property', async () => {
      el.open = true;
      await el.updateComplete;
      expect(isOpen()).to.equal(true);

      el.open = false;
      await el.updateComplete;
      expect(isOpen()).to.equal(false);
    });

    it('should open and close via toggle', async () => {
      el.toggle();
      await el.updateComplete;
      expect(el.open).to.equal(true);

      el.toggle();
      await el.updateComplete;
      expect(el.open).to.equal(false);
    });

    it('should force the state via toggle', async () => {
      el.toggle(true);
      await el.updateComplete;
      expect(el.open).to.equal(true);

      el.toggle(true);
      await el.updateComplete;
      expect(el.open).to.equal(true);

      el.toggle(false);
      await el.updateComplete;
      expect(el.open).to.equal(false);

      el.toggle(false);
      await el.updateComplete;
      expect(el.open).to.equal(false);
    });

    it('should reflect the open attribute', async () => {
      el.toggle(true);
      await el.updateComplete;

      expect(el.hasAttribute('open')).to.equal(true);
    });

    it('should emit sl-toggle when the open state changes', async () => {
      const states: boolean[] = [];
      el.addEventListener('sl-toggle', event =>
        states.push((event as CustomEvent<boolean>).detail)
      );

      el.toggle(true);
      await el.updateComplete;
      el.toggle(false);
      await el.updateComplete;

      expect(states).to.deep.equal([true, false]);
    });

    it('should keep open in sync when the browser closes the dialog', async () => {
      for (const lockScroll of [false, true]) {
        el.lockScroll = lockScroll;
        el.toggle(true);
        await el.updateComplete;

        dialog().close();
        await until(() => !el.open);
        await el.updateComplete;

        expect(isOpen()).to.equal(false);
        expect(isLocked()).to.equal(false);
      }
    });
  });

  describe('initial state', () => {
    it('should be open without emitting an event when created open', async () => {
      const onToggle = spy();

      el = await fixture(html`<sl-drawer @sl-toggle=${onToggle} open>Body content</sl-drawer>`);

      expect(isOpen()).to.equal(true);
      expect(onToggle).not.to.have.been.called;
    });

    it('should not emit an event when closing a drawer that is not open', async () => {
      const onToggle = spy();
      el.addEventListener('sl-toggle', onToggle);

      el.toggle(false);
      await el.updateComplete;

      expect(onToggle).not.to.have.been.called;
    });

    it('should still be shown after moving it in the DOM while open', async () => {
      el.toggle(true);
      await el.updateComplete;

      const wrapper = document.createElement('div');
      el.before(wrapper);
      wrapper.append(el);
      await el.updateComplete;

      expect(el.open).to.equal(true);
      expect(isOpen()).to.equal(true);
    });
  });

  describe('closing animation without overlay support', () => {
    const closing = (): boolean => dialog().hasAttribute('data-closing');

    beforeEach(async () => {
      stub(CSS, 'supports').returns(false);

      // The tests run with reduced motion, which turns off the animation
      el.style.setProperty('--_duration', '200ms');
      el.toggle(true);
      await el.updateComplete;
      await until(() => dialog().getAnimations({ subtree: true }).length === 0);
    });

    afterEach(() => restore());

    it('should slide out before hiding the popover', async () => {
      const onToggle = spy();
      el.addEventListener('sl-toggle', onToggle);

      el.toggle(false);
      await el.updateComplete;

      expect(isOpen()).to.equal(true);
      expect(closing()).to.equal(true);
      expect(dialog().inert).to.equal(true);

      await until(() => !isOpen());

      expect(closing()).to.equal(false);
      expect(dialog().inert).to.equal(false);
      expect(el.open).to.equal(false);
      expect(onToggle).to.have.been.calledOnce;
    });

    it('should not wait for other animations', async () => {
      const body = el.renderRoot.querySelector('[part="body"]')!,
        animation = body.animate({ opacity: [1, 0.5] }, { duration: 100, iterations: Infinity });

      el.toggle(false);
      await el.updateComplete;
      expect(isOpen()).to.equal(true);

      await until(() => !isOpen());

      animation.cancel();
    });

    it('should stay open when opened again while closing', async () => {
      el.toggle(false);
      await el.updateComplete;
      expect(closing()).to.equal(true);

      el.toggle(true);
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 400));

      expect(el.open).to.equal(true);
      expect(isOpen()).to.equal(true);
      expect(closing()).to.equal(false);
      expect(dialog().inert).to.equal(false);
      expect((el.renderRoot as ShadowRoot).activeElement).to.equal(dialog());
    });

    it('should hide right away when removed while closing', async () => {
      el.toggle(false);
      await el.updateComplete;

      const parent = el.parentElement!;
      el.remove();
      parent.append(el);
      await el.updateComplete;

      expect(isOpen()).to.equal(false);
      expect(closing()).to.equal(false);
    });

    it('should restore focus when it starts closing', async () => {
      const trigger = document.createElement('button');
      el.before(trigger);

      el.toggle(false);
      await el.updateComplete;
      await until(() => !isOpen());

      trigger.focus();
      el.toggle(true);
      await el.updateComplete;
      await until(() => dialog().getAnimations({ subtree: true }).length === 0);

      el.toggle(false);
      await el.updateComplete;

      expect(isOpen()).to.equal(true);
      expect(document.activeElement).to.equal(trigger);

      trigger.remove();
    });

    it('should block the page and restore focus after closing a modal drawer', async () => {
      const trigger = document.createElement('button');
      el.before(trigger);

      el.toggle(false);
      await el.updateComplete;
      await until(() => !isOpen());

      trigger.focus();
      el.lockScroll = true;
      el.toggle(true);
      await el.updateComplete;
      await until(() => dialog().getAnimations({ subtree: true }).length === 0);

      el.toggle(false);
      await el.updateComplete;
      expect(isOpen()).to.equal(true);
      expect(isBlocked(trigger)).to.equal(true);

      await until(() => !isOpen());
      expect(document.activeElement).to.equal(trigger);

      trigger.remove();
    });

    it('should slide out on Escape and when clicking outside', async () => {
      await userEvent.keyboard('{Escape}');
      await until(() => !el.open);
      await el.updateComplete;
      expect(closing()).to.equal(true);
      await until(() => !isOpen());

      el.toggle(true);
      await el.updateComplete;
      await userEvent.click(document.body);
      await until(() => !el.open);
      await el.updateComplete;
      expect(closing()).to.equal(true);
      await until(() => !isOpen());
    });

    it('should open as a modal drawer while closing as a non-modal one', async () => {
      el.toggle(false);
      await el.updateComplete;
      expect(closing()).to.equal(true);

      el.lockScroll = true;
      el.toggle(true);
      await el.updateComplete;
      expect(dialog().matches(':modal')).to.equal(true);

      el.toggle(false);
      await el.updateComplete;
      expect(closing()).to.equal(true);

      el.lockScroll = false;
      el.toggle(true);
      await el.updateComplete;
      expect(dialog().matches(':modal')).to.equal(false);
      expect(isOpen()).to.equal(true);
    });
  });

  describe('commands', () => {
    it('should open via --show-drawer', async () => {
      command('--show-drawer');
      await el.updateComplete;

      expect(el.open).to.equal(true);
      expect(isOpen()).to.equal(true);
    });

    it('should close via --hide-drawer', async () => {
      el.toggle(true);
      await el.updateComplete;

      command('--hide-drawer');
      await el.updateComplete;

      expect(el.open).to.equal(false);
    });

    it('should toggle via --toggle-drawer', async () => {
      command('--toggle-drawer');
      await el.updateComplete;
      expect(el.open).to.equal(true);

      command('--toggle-drawer');
      await el.updateComplete;
      expect(el.open).to.equal(false);
    });

    it('should ignore unknown commands', async () => {
      command('--open-sesame');
      await el.updateComplete;

      expect(el.open).to.not.equal(true);
      expect(isOpen()).to.equal(false);
    });
  });

  describe('dismissing', () => {
    it('should pass closedby on to the dialog', async () => {
      expect(el.closedBy).to.equal(undefined);
      expect(dialog().getAttribute('closedby')).to.equal('any');

      el.closedBy = 'none';
      await el.updateComplete;

      expect(dialog().getAttribute('closedby')).to.equal('none');
    });

    it('should close on Escape', async () => {
      el.toggle(true);
      await el.updateComplete;

      await userEvent.keyboard('{Escape}');
      await until(() => !el.open);
    });

    it('should close on Escape without a backdrop', async () => {
      el.hideBackdrop = true;
      el.toggle(true);
      await el.updateComplete;

      await userEvent.keyboard('{Escape}');
      await until(() => !el.open);
    });

    it('should not close on Escape when closedby is none', async () => {
      el.closedBy = 'none';
      el.toggle(true);
      await el.updateComplete;

      await userEvent.keyboard('{Escape}');
      await el.updateComplete;

      expect(el.open).to.equal(true);

      el.toggle(false);
      await el.updateComplete;
    });

    it('should close when the backdrop is clicked', async () => {
      el.toggle(true);
      await el.updateComplete;

      // The drawer is on the inline-end edge, so the center of the page is backdrop.
      await userEvent.click(document.body);
      await until(() => !el.open);
    });

    it('should close once when clicking the button that toggles it', async () => {
      const onToggle = spy(),
        trigger = document.createElement('button');

      trigger.textContent = 'Toggle';
      trigger.addEventListener('click', () => el.toggle());
      el.before(trigger);
      el.addEventListener('sl-toggle', onToggle);

      await userEvent.click(trigger);
      await until(() => isOpen());

      await userEvent.click(trigger);
      await until(() => !isOpen());
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el.open).to.equal(false);
      expect(onToggle).to.have.been.calledTwice;

      trigger.remove();
    });

    it('should stay closed when the click comes later, as on a touch screen', async () => {
      el.toggle(true);
      await el.updateComplete;

      await userEvent.click(document.body);
      await until(() => !el.open);
      command('--toggle-drawer');
      await el.updateComplete;
      expect(el.open).to.equal(false);

      await new Promise(resolve => setTimeout(resolve, 300));
      command('--toggle-drawer');
      await el.updateComplete;
      expect(el.open).to.equal(true);
    });

    [false, true].forEach(lockScroll => {
      it(`should stay open when a dialog opens on top, with lock-scroll ${lockScroll}`, async () => {
        const other = document.createElement('dialog');
        other.innerHTML = '<button>OK</button>';
        document.body.append(other);

        el.lockScroll = lockScroll;
        el.toggle(true);
        await el.updateComplete;

        other.showModal();
        await userEvent.click(other.querySelector('button')!);
        await userEvent.keyboard('{Escape}');
        await until(() => !other.open);

        expect(el.open).to.equal(true);
        expect(isOpen()).to.equal(true);

        other.remove();
      });
    });

    it('should not close when a file input in the drawer is cancelled', async () => {
      const input = document.createElement('input');
      el.append(input);
      el.toggle(true);
      await el.updateComplete;

      input.dispatchEvent(new Event('cancel', { bubbles: true, composed: true }));
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el.open).to.equal(true);
    });

    it('should close when the close button is clicked', async () => {
      el.toggle(true);
      await el.updateComplete;

      await userEvent.click(el.renderRoot.querySelector('[part="header"] sl-button')!);
      await until(() => !el.open);

      expect(isOpen()).to.equal(false);
    });
  });

  describe('backdrop', () => {
    it('should be in the top layer with a backdrop', async () => {
      el.lockScroll = true;
      el.toggle(true);
      await el.updateComplete;

      expect(isOpen()).to.equal(true);
      expect(dialog().ariaModal).to.equal('true');
    });

    it('should be in the top layer without a backdrop too', async () => {
      el.hideBackdrop = true;
      el.toggle(true);
      await el.updateComplete;

      expect(isOpen()).to.equal(true);
      expect(dialog().ariaModal).to.equal('false');
    });

    it('should block the page only when it has a backdrop', async () => {
      const button = document.createElement('button');
      document.body.append(button);

      el.lockScroll = true;
      el.toggle(true);
      await el.updateComplete;
      expect(isBlocked(button)).to.equal(true);

      el.toggle(false);
      await el.updateComplete;
      expect(isBlocked(button)).to.equal(false);

      el.hideBackdrop = true;
      el.toggle(true);
      await el.updateComplete;
      expect(isBlocked(button)).to.equal(false);

      button.remove();
    });

    it('should not change the mode until it opens again', async () => {
      el.toggle(true);
      await el.updateComplete;

      el.lockScroll = true;
      await el.updateComplete;
      expect(isOpen()).to.equal(true);
      expect(dialog().ariaModal).to.equal('false');
      expect(dialog().matches(':modal')).to.equal(false);

      el.toggle(false);
      await el.updateComplete;
      el.toggle(true);
      await el.updateComplete;
      expect(dialog().ariaModal).to.equal('true');
      expect(dialog().matches(':modal')).to.equal(true);
    });
  });

  describe('lock scroll', () => {
    let vendor: SinonStub;

    // Test the workaround in every browser
    beforeEach(() => {
      vendor = stub(Navigator.prototype, 'vendor').get(() => 'Apple Computer, Inc.');
    });

    afterEach(() => vendor.restore());

    it('should not lock scrolling by default', async () => {
      el.toggle(true);
      await el.updateComplete;

      expect(isLocked()).to.equal(false);
    });

    it('should not lock scrolling without a backdrop', async () => {
      el.hideBackdrop = true;
      el.lockScroll = true;
      el.toggle(true);
      await el.updateComplete;

      expect(isLocked()).to.equal(false);
    });

    it('should leave scrolling to the styles outside WebKit', async () => {
      vendor.get(() => 'Google Inc.');
      el.lockScroll = true;
      el.toggle(true);
      await el.updateComplete;

      expect(isLocked()).to.equal(false);

      // Scrolling over the backdrop only stays there when the dialog is a scroll container as well
      [getComputedStyle(dialog()), getComputedStyle(dialog(), '::backdrop')].forEach(style => {
        expect(style.overflow).to.equal('hidden');
        expect(style.overscrollBehavior).to.equal('contain');
      });
    });

    it('should lock scrolling while open in WebKit', async () => {
      el.lockScroll = true;
      el.toggle(true);
      await el.updateComplete;
      expect(isLocked()).to.equal(true);

      el.toggle(false);
      await el.updateComplete;
      expect(isLocked()).to.equal(false);
    });

    it('should unlock the page when removed while open', async () => {
      const button = document.createElement('button');
      document.body.append(button);

      el.lockScroll = true;
      el.toggle(true);
      await el.updateComplete;
      expect(isBlocked(button)).to.equal(true);

      el.remove();
      expect(isLocked()).to.equal(false);
      expect(isBlocked(button)).to.equal(false);

      button.remove();
    });

    it('should not lock the page when removed before it has opened', async () => {
      const parent = el.parentElement!;

      el.lockScroll = true;
      el.toggle(true);
      el.remove();
      await el.updateComplete;
      expect(isLocked()).to.equal(false);

      parent.append(el);
      await el.updateComplete;
      expect(isOpen()).to.equal(true);
      expect(isLocked()).to.equal(true);
    });

    it('should not block content that is forwarded into the drawer', async () => {
      const host = document.createElement('div');

      host.innerHTML = '<button></button>';
      host.attachShadow({ mode: 'open' }).innerHTML =
        '<sl-drawer lock-scroll open><slot></slot></sl-drawer>';
      document.body.append(host);
      await host.shadowRoot!.querySelector('sl-drawer')!.updateComplete;

      expect(isBlocked(host.querySelector('button')!)).to.equal(false);

      host.remove();
    });

    it('should block everything around the drawer', async () => {
      const host = document.createElement('div'),
        root = host.attachShadow({ mode: 'open' }),
        outside = document.createElement('div');

      root.innerHTML = '<button></button><main tabindex="0"><slot></slot></main>';
      outside.innerHTML = '<svg><a href="#"><text>Link</text></a></svg>';
      document.body.append(host, outside);
      host.append(el);

      el.lockScroll = true;
      el.toggle(true);
      await el.updateComplete;

      expect(isBlocked(root.querySelector('button')!)).to.equal(true);
      expect(isBlocked(root.querySelector('main')!)).to.equal(true);
      expect(isBlocked(outside.querySelector('a')!)).to.equal(true);

      host.remove();
      outside.remove();
    });

    it('should keep the page locked until the last drawer closes', async () => {
      const button = document.createElement('button'),
        other = document.createElement('sl-drawer');

      document.body.append(button, other);

      for (const drawer of [el, other]) {
        drawer.closedBy = 'none';
        drawer.lockScroll = true;
        drawer.toggle(true);
        await drawer.updateComplete;
      }

      // The last drawer is on top
      expect(document.activeElement).to.equal(other);
      expect(isBlocked(dialog())).to.equal(true);

      other.toggle(false);
      await other.updateComplete;
      expect(isBlocked(button)).to.equal(true);
      expect(isLocked()).to.equal(true);
      expect((el.renderRoot as ShadowRoot).activeElement).to.equal(dialog());

      other.toggle(true);
      await other.updateComplete;
      el.toggle(false);
      await el.updateComplete;
      expect(isBlocked(button)).to.equal(true);
      expect(isLocked()).to.equal(true);

      other.toggle(false);
      await other.updateComplete;
      expect(isBlocked(button)).to.equal(false);
      expect(isLocked()).to.equal(false);

      other.remove();
      button.remove();
    });

    it('should keep the page locked when a dialog closes', async () => {
      const other = document.createElement('sl-dialog');
      document.body.append(other);
      await other.updateComplete;

      el.lockScroll = true;
      el.toggle(true);
      await el.updateComplete;

      other.showModal();
      other.close();
      await until(() => other.inert);
      expect(isLocked()).to.equal(true);

      el.toggle(false);
      await el.updateComplete;
      expect(isLocked()).to.equal(false);

      other.remove();
    });
  });

  describe('size', () => {
    const rect = (): DOMRect => dialog().getBoundingClientRect();

    it('should set the width with an inline placement', async () => {
      el.style.setProperty('--sl-drawer-size', '300px');
      el.toggle(true);
      await el.updateComplete;

      expect(rect().width).to.equal(300);
      expect(rect().height).to.equal(window.innerHeight);
    });

    ['block-start', 'block-end'].forEach(placement => {
      it(`should span the width of the viewport with placement ${placement}`, async () => {
        el.style.setProperty('--sl-drawer-size', '200px');
        el.placement = placement as DrawerPlacement;
        el.toggle(true);
        await el.updateComplete;

        expect(rect().width).to.equal(document.documentElement.clientWidth);
        expect(rect().height).to.equal(200);
      });
    });

    it('should scroll the body when the content is taller than the drawer', async () => {
      el.innerHTML = '<div style="block-size: 5000px"></div>';
      el.placement = 'block-end';
      el.toggle(true);
      await el.updateComplete;

      const body = el.renderRoot.querySelector('[part="body"]')!;

      expect(rect().height).to.be.closeTo(window.innerHeight * 0.6, 1);
      expect(body.scrollHeight).to.be.greaterThan(body.clientHeight);
      expect(body.getBoundingClientRect().bottom).to.be.at.most(window.innerHeight);
    });
  });

  describe('footer', () => {
    it('should be hidden when nothing is slotted into it', () => {
      expect(el.hasFooter).to.equal(false);
      expect(footer().hasAttribute('hidden')).to.equal(true);
    });

    it('should render a button bar by default', () => {
      const bar = footer().querySelector('sl-button-bar');

      expect(bar).to.exist;
      expect(bar?.querySelector('slot[name="buttonbar"]')).to.exist;
    });

    it('should be shown when content is slotted into it', async () => {
      el = await fixture(html`
        <sl-drawer>
          <h1 slot="heading">Drawer</h1>
          Body content
          <div slot="footer">Custom footer</div>
        </sl-drawer>
      `);

      expect(el.hasFooter).to.equal(true);
      expect(footer().hasAttribute('hidden')).to.equal(false);
    });

    it('should be shown when buttons are slotted into the button bar', async () => {
      el = await fixture(html`
        <sl-drawer>
          <h1 slot="heading">Drawer</h1>
          Body content
          <button slot="buttonbar">Save</button>
        </sl-drawer>
      `);

      expect(el.hasFooter).to.equal(true);
      expect(footer().hasAttribute('hidden')).to.equal(false);

      const slot = footer().querySelector<HTMLSlotElement>('slot[name="buttonbar"]');
      expect(slot?.assignedElements()).to.have.lengthOf(1);
    });
  });

  describe('accessibility', () => {
    it('should label the dialog with the slotted heading', () => {
      // The reference crosses the shadow boundary, so it can only be an element reference.
      expect(dialog().ariaLabelledByElements).to.deep.equal([el.querySelector('h1')]);
    });

    it('should have its label when it gets the focus', async () => {
      let labels: number | undefined;

      const onFocus = (event: FocusEvent): void => {
        const target = event.composedPath()[0] as HTMLElement;

        if (target.matches('dialog')) {
          labels = target.ariaLabelledByElements?.length;
        }
      };

      document.addEventListener('focusin', onFocus);
      el = await fixture(html`<sl-drawer open><h1 slot="heading">Drawer</h1></sl-drawer>`);
      document.removeEventListener('focusin', onFocus);

      expect(labels).to.equal(1);
    });

    it('should not label the dialog when no heading is slotted', async () => {
      el = await fixture(html`<sl-drawer>Body content</sl-drawer>`);

      expect(dialog().ariaLabelledByElements).to.equal(null);
    });

    it('should move focus into the drawer on open', async () => {
      el.toggle(true);
      await el.updateComplete;

      expect((el.renderRoot as ShadowRoot).activeElement).to.equal(dialog());
    });

    it('should leave room above a field at the top of the body for its focus ring', async () => {
      el = await fixture(html`
        <sl-drawer open>
          <input style="display: block" />
        </sl-drawer>
      `);

      const body = el.renderRoot.querySelector('[part="body"]')!.getBoundingClientRect(),
        field = el.querySelector('input')!.getBoundingClientRect();

      // The focus ring is 2px wide and starts 3px outside the field
      expect(field.top - body.top).to.be.at.least(5);
    });

    it('should restore focus to the trigger on close', async () => {
      const trigger = document.createElement('button');
      document.body.append(trigger);
      trigger.focus();

      el.toggle(true);
      await el.updateComplete;
      el.toggle(false);
      await el.updateComplete;

      expect(document.activeElement).to.equal(trigger);

      trigger.remove();
    });
  });

  describe('focus', () => {
    it('should restore focus to a trigger in a shadow root', async () => {
      const host = document.createElement('div');

      host.attachShadow({ mode: 'open' }).innerHTML = '<button></button>';
      el.before(host);

      const trigger = host.shadowRoot!.querySelector('button')!;

      for (const lockScroll of [false, true]) {
        trigger.focus();
        el.lockScroll = lockScroll;
        el.toggle(true);
        await el.updateComplete;
        el.toggle(false);
        await el.updateComplete;

        expect(host.shadowRoot!.activeElement).to.equal(trigger);
        trigger.blur();
      }

      host.remove();
    });

    it('should restore focus when it is in the shadow root of a slotted component', async () => {
      const trigger = document.createElement('button'),
        host = document.createElement('div');

      host.attachShadow({ mode: 'open' }).innerHTML = '<button></button>';
      el.append(host);
      el.before(trigger);
      trigger.focus();

      el.closedBy = 'none';
      el.toggle(true);
      await el.updateComplete;

      host.shadowRoot!.querySelector('button')!.focus();
      el.toggle(false);
      await el.updateComplete;

      expect(document.activeElement).to.equal(trigger);

      trigger.remove();
    });

    it('should not take the focus back from a field that was clicked to close it', async () => {
      const trigger = document.createElement('button'),
        input = document.createElement('input');

      el.before(trigger, input);
      trigger.focus();

      el.toggle(true);
      await el.updateComplete;

      await userEvent.click(input);
      await until(() => !el.open);
      await nextFrame();

      expect(document.activeElement).to.equal(input);

      trigger.remove();
      input.remove();
    });
  });

  describe('mobile', () => {
    const curtain = (): HTMLElement => el.renderRoot.querySelector('[part="curtain"]')!;
    const handle = (): HTMLElement => el.renderRoot.querySelector('[part="handle"]')!;
    const scroller = (): HTMLElement => el.scroller!;
    const sheet = (): HTMLElement => el.renderRoot.querySelector('[part="sheet"]')!;

    beforeEach(async () => {
      await viewport(400, 768);
    });

    afterEach(async () => {
      await viewport(1024, 768);
    });

    it('should show the drag handle and the curtain', () => {
      expect(getComputedStyle(handle()).display).to.not.equal('none');
      expect(getComputedStyle(curtain()).display).to.not.equal('none');
    });

    it('should hide the curtain from assistive technology', () => {
      expect(curtain().ariaHidden).to.equal('true');
      expect(curtain().matches('button')).to.equal(false);
    });

    it('should only cover the page above the sheet while modal', async () => {
      el.closedBy = 'none';
      el.toggle(true);
      await el.updateComplete;
      await until(() => scroller().scrollTop > 0);

      await until(() => document.elementFromPoint(200, 10) !== el);
      expect(
        document.elementFromPoint(200, window.innerHeight - 10)?.closest('sl-drawer')
      ).to.equal(el);

      el.toggle(false);
      await el.updateComplete;
      el.lockScroll = true;
      el.toggle(true);
      await el.updateComplete;
      await until(() => document.elementFromPoint(200, 10) === el);
    });

    it('should stay above the on-screen keyboard', async () => {
      el.innerHTML = '<div style="block-size: 5000px"></div>';
      el.toggle(true);
      await el.updateComplete;
      await until(() => scroller().scrollTop > 0);

      dialog().style.setProperty('--_visual-viewport-block-end', '300px');

      // The browser scrolls back to the snap point
      await until(
        () => Math.abs(sheet().getBoundingClientRect().bottom - (window.innerHeight - 300)) < 1
      );

      expect(sheet().getBoundingClientRect().top).to.be.at.least(0);
    });

    it('should fill the viewport as a bottom sheet', async () => {
      el.toggle(true);
      await el.updateComplete;
      await until(() => scroller().scrollTop > 0);

      const rect = dialog().getBoundingClientRect();

      expect(rect.width).to.equal(window.innerWidth);
      expect(rect.height).to.equal(window.innerHeight);

      // The sheet rests against the bottom edge, with the curtain filling the space above it.
      expect(sheet().getBoundingClientRect().bottom).to.equal(rect.bottom);
    });

    it('should stay open when the content grew while it was closed', async () => {
      el.toggle(true);
      await el.updateComplete;
      await until(() => scroller().scrollTop > 0);

      el.toggle(false);
      await until(() => !isOpen());

      el.innerHTML = '<div style="block-size: 5000px"></div>';
      el.toggle(true);
      await el.updateComplete;
      await until(() => scroller().scrollTop > 0);
      await nextFrame();

      expect(el.open).to.equal(true);
    });

    it('should scroll to the open snap on open', async () => {
      el.toggle(true);
      await el.updateComplete;
      await until(() => scroller().scrollTop > 0);

      expect(scroller().scrollTop).to.equal(scroller().scrollHeight - scroller().clientHeight);
    });

    it('should show the sheet when the viewport becomes mobile while open', async () => {
      await viewport(1024, 768);
      el.toggle(true);
      await el.updateComplete;

      await viewport(400, 768);
      await until(() => scroller().scrollTop > 0);

      expect(el.open).to.equal(true);
    });

    it('should close when the curtain is clicked', async () => {
      el.toggle(true);
      await el.updateComplete;

      curtain().click();
      await el.updateComplete;

      expect(el.open).to.equal(false);
    });

    it('should not close when the curtain is clicked and closedby is none', async () => {
      el.closedBy = 'none';
      el.toggle(true);
      await el.updateComplete;

      curtain().click();
      await el.updateComplete;

      expect(el.open).to.equal(true);
    });

    it('should close with the keyboard on the handle after an earlier drag', async () => {
      el.toggle(true);
      await el.updateComplete;
      await until(() => scroller().scrollTop > 0);

      handle().dispatchEvent(new MouseEvent('mousedown', { bubbles: true, clientY: 500 }));
      document.dispatchEvent(new MouseEvent('mousemove', { clientY: 520 }));
      document.dispatchEvent(new MouseEvent('mouseup', { clientY: 520 }));

      handle().focus();
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      expect(el.open).to.equal(false);
    });

    it('should close when the sheet is dragged onto the closed snap', async () => {
      el.toggle(true);
      await el.updateComplete;
      await until(() => scroller().scrollTop > 0);
      await nextFrame();

      const options = { bubbles: true, composed: true },
        top = sheet().getBoundingClientRect().top;

      // Touch devices drag the scroll container themselves; a mouse drag is followed by hand.
      handle().dispatchEvent(new MouseEvent('mousedown', { ...options, clientY: top }));
      document.dispatchEvent(new MouseEvent('mousemove', { ...options, clientY: top + 200 }));
      document.dispatchEvent(
        new MouseEvent('mousemove', { ...options, clientY: window.innerHeight })
      );
      document.dispatchEvent(
        new MouseEvent('mouseup', { ...options, clientY: window.innerHeight })
      );

      await until(() => !el.open);

      expect(isOpen()).to.equal(false);
    });
  });
});
