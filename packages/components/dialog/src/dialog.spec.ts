import { type Announcer, announce } from '@sl-design-system/announcer';
import { type Button } from '@sl-design-system/button';
import '@sl-design-system/button/register.js';
import '@sl-design-system/icon/register.js';
import { getForwardedAccessibleName } from '@sl-design-system/shared/helpers/forward-aria.js';
import { fixture, oneEvent } from '@sl-design-system/vitest-browser-lit';
import { type LitElement, type TemplateResult, html } from 'lit';
import { type SinonStub, spy, stub } from 'sinon';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { Dialog } from './dialog.js';
import './register.js';

describe('sl-dialog', () => {
  let el: Dialog, dialog: HTMLDialogElement;

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-dialog>
          <h1 slot="title">Dialog title</h1>
          <p>The dialog content</p>
        </sl-dialog>
      `);

      dialog = el.renderRoot.querySelector('dialog')!;
    });

    it('should be inert', () => {
      expect(el.inert).to.be.true;
    });

    it('should have a closed dialog', () => {
      expect(dialog).to.exist;
      expect(dialog).not.to.have.attribute('open');
    });

    it('should not have a close button', () => {
      expect(dialog.querySelector('sl-button.sl-close')).not.to.exist;
    });

    it('should have a close button when set', async () => {
      el.closeButton = true;
      await el.updateComplete;

      expect(dialog.querySelector('sl-button.sl-close')).to.exist;
    });

    it('should have an accessible name for the close button', async () => {
      el.closeButton = true;
      await el.updateComplete;

      const closeButton = dialog.querySelector<Button>('sl-button.sl-close')!;

      expect(getForwardedAccessibleName(closeButton)).to.equal('Close');
    });

    it('should not have a role of dialog', () => {
      expect(dialog).not.to.have.attribute('role');
    });

    it('should have a dialog part', () => {
      expect(dialog).to.have.attribute('part', 'dialog');
    });

    it('should label the dialog with the title slot', () => {
      const title = el.renderRoot.querySelector('[id="title"]');

      expect(dialog).to.have.attribute('aria-labelledby', 'title');
      expect(title).to.exist;
      expect(title).to.have.tagName('slot');
    });
  });

  describe('showing', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-dialog>
          <h1 slot="title">Dialog title</h1>
          <p>The dialog content</p>
        </sl-dialog>
      `);

      dialog = el.renderRoot.querySelector('dialog')!;

      el.showModal();
    });

    it('should not be inert', () => {
      expect(el.inert).to.be.false;
    });

    for (const urgency of ['polite', 'assertive'] as const) {
      it(`should receive ${urgency} announcements inside the modal`, async () => {
        const announcer = dialog.querySelector<Announcer>('sl-announcer')!;
        await announcer.updateComplete;

        announce('A validation error', urgency);

        expect(dialog.matches(':modal')).to.be.true;
        expect(announcer.renderRoot.querySelector(`[aria-live="${urgency}"]`)).to.have.text(
          'A validation error'
        );
      });
    }

    it('should have an open dialog', () => {
      expect(dialog).to.have.attribute('open');
    });

    it('should have hidden the overflow on the document element', () => {
      expect(document.documentElement.style.overflow).to.equal('hidden');
    });

    it('should not call showModal on the dialog if already open', () => {
      spy(dialog, 'showModal');

      el.showModal();

      expect(dialog.showModal).not.to.have.been.called;
    });
  });

  describe('closing', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-dialog close-button>
          <h1 slot="title">Dialog title</h1>
          <p>The dialog content</p>
          <sl-button slot="actions" sl-dialog-close>Close</sl-button>
        </sl-dialog>
      `);

      dialog = el.renderRoot.querySelector('dialog')!;

      el.showModal();

      // Wait for the dialog to open
      await new Promise(resolve => setTimeout(resolve));
    });

    it('should emit an sl-cancel event when pressing the escape key', async () => {
      const onCancel = spy();
      el.addEventListener('sl-cancel', onCancel);

      expect(dialog).to.have.attribute('open');

      await userEvent.keyboard('{Escape}');

      // Wait for the event to be emitted
      await new Promise(resolve => setTimeout(resolve, 10));

      expect(onCancel).to.have.been.calledOnce;
    });

    it('should emit an sl-cancel event when clicking the backdrop', () => {
      stub(dialog, 'getBoundingClientRect').returns({
        top: 400,
        right: 1400,
        bottom: 900,
        left: 700
      } as DOMRect);

      const onCancel = spy();
      el.addEventListener('sl-cancel', onCancel);

      const clickEvent = new PointerEvent('click');
      stub(clickEvent, 'clientX').value(100);
      stub(clickEvent, 'clientY').value(100);
      dialog.dispatchEvent(clickEvent);

      expect(onCancel).to.have.been.calledOnce;
    });

    it('should only handle backdrop clicks when event.target is a dialog', async () => {
      stub(dialog, 'getBoundingClientRect').returns({
        top: 400,
        right: 1400,
        bottom: 900,
        left: 700
      } as DOMRect);

      const onCancel = spy();
      el.addEventListener('sl-cancel', onCancel);

      const clickEvent = new PointerEvent('click');
      stub(clickEvent, 'clientX').value(100);
      stub(clickEvent, 'clientY').value(100);
      dialog.dispatchEvent(clickEvent);

      // Wait for the event to be emitted
      await new Promise(resolve => setTimeout(resolve));

      expect(onCancel).to.have.been.calledOnce;

      onCancel.resetHistory();

      // Simulate a click inside the dialog (not a backdrop click)
      const button = document.createElement('sl-button');
      button.innerHTML = 'Click me';
      dialog.appendChild(button);

      await el.updateComplete;

      button.click();
      await el.updateComplete;

      // Wait for the event to be emitted
      await new Promise(resolve => setTimeout(resolve));

      expect(onCancel).not.to.have.been.called;
    });

    it('should emit an sl-close event when calling close()', async () => {
      const onClose = spy();

      el.addEventListener('sl-close', onClose);
      el.close();

      // Actually wait for the `sl-close` event to be emitted
      await oneEvent(el, 'sl-close');

      expect(onClose).to.have.been.calledOnce;
    });

    it('should emit an sl-close event when clicking the backdrop', async () => {
      stub(dialog, 'getBoundingClientRect').returns({
        top: 400,
        right: 1400,
        bottom: 900,
        left: 700
      } as DOMRect);

      const onClose = spy();
      el.addEventListener('sl-close', onClose);

      // Mock the click event
      const clickEvent = new PointerEvent('click');
      stub(clickEvent, 'clientX').value(100);
      stub(clickEvent, 'clientY').value(100);
      dialog.dispatchEvent(clickEvent);

      // Actually wait for the `sl-close` event to be emitted
      await oneEvent(el, 'sl-close');

      expect(onClose).to.have.been.calledOnce;
    });

    it('should close the dialog when the close button is clicked', async () => {
      const onClose = spy();

      el.addEventListener('sl-close', onClose);
      el.renderRoot.querySelector<Button>('sl-button.sl-close')?.click();

      // Actually wait for the `sl-close` event to be emitted
      await oneEvent(el, 'sl-close');

      expect(onClose).to.have.been.calledOnce;
    });

    it('should close the dialog when the button with sl-dialog-close is clicked', async () => {
      const onClose = spy();

      el.addEventListener('sl-close', onClose);
      el.querySelector('sl-button')?.click();

      // Actually wait for the `sl-close` event to be emitted
      await oneEvent(el, 'sl-close');

      expect(onClose).to.have.been.calledOnce;
    });

    describe('disableCancel', () => {
      beforeEach(async () => {
        el.disableCancel = true;
        await el.updateComplete;
      });

      it('should not cancel the dialog pressing Escape', async () => {
        const onCancel = spy();
        el.addEventListener('sl-cancel', onCancel);

        await userEvent.keyboard('{Escape}');

        expect(onCancel).not.to.have.been.called;
      });

      it('should not cancel the dialog when clicking the backdrop', () => {
        stub(dialog, 'getBoundingClientRect').returns({
          top: 400,
          right: 1400,
          bottom: 900,
          left: 700
        } as DOMRect);

        const onCancel = spy();
        el.addEventListener('sl-cancel', onCancel);

        // Mock the click event
        const clickEvent = new PointerEvent('click');
        stub(clickEvent, 'clientX').value(100);
        stub(clickEvent, 'clientY').value(100);
        dialog.dispatchEvent(clickEvent);

        expect(onCancel).not.to.have.been.called;
      });
    });
  });

  describe('closed', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-dialog>
          <h1 slot="title">Dialog title</h1>
          <p>The dialog content</p>
        </sl-dialog>
      `);

      dialog = el.renderRoot.querySelector('dialog')!;

      el.showModal();
      el.close();

      // Wait for the event to be emitted
      await new Promise(resolve => setTimeout(resolve, 50));
    });

    it('should be inert', () => {
      expect(el.inert).to.be.true;
    });

    it('should not have an open dialog', () => {
      expect(dialog).not.to.have.attribute('open');
    });

    it('should not have reset the overflow on the document element', () => {
      expect(document.documentElement.style.overflow).to.equal('');
    });

    it('should not call close() if the dialog is already closed', () => {
      spy(dialog, 'close');

      el.close();

      expect(dialog.close).not.to.have.been.called;
    });

    it('should call requestClose() on the inner dialog', () => {
      el.showModal();

      spy(dialog, 'requestClose');

      el.requestClose();

      expect(dialog.requestClose).to.have.been.calledOnce;
    });

    it('should set returnValue on the dialog when calling close() with a value', () => {
      el.showModal();
      el.close('result');

      expect(dialog.returnValue).to.equal('result');
    });

    it('should set returnValue on the dialog when calling requestClose() with a value', () => {
      el.showModal();
      el.requestClose('result');

      expect(dialog.returnValue).to.equal('result');
    });
  });

  describe('inheritance', () => {
    beforeEach(() => {
      try {
        customElements.define('inherited-dialog', class extends Dialog {});
      } catch {
        // empty
      }
    });

    it('should call renderHeader during render', async () => {
      const renderHeader = spy(Dialog.prototype, 'renderHeader');

      await fixture(html`<inherited-dialog></inherited-dialog>`);

      expect(renderHeader).to.have.been.calledOnce;
    });

    it('should render the given title passed to renderHeader()', async () => {
      customElements.define(
        'inherited-dialog-with-custom-title',
        class extends Dialog {
          override renderHeader(): TemplateResult {
            return super.renderHeader('Title');
          }
        }
      );

      const el: LitElement = await fixture(
        html`<inherited-dialog-with-custom-title></inherited-dialog-with-custom-title>`
      );

      const title = el.renderRoot.querySelector('slot[name="title"]');
      expect(title).to.exist;
      expect(title).to.have.trimmed.text('Title');
    });

    it('should call renderBody during render', async () => {
      const renderBody = spy(Dialog.prototype, 'renderBody');

      await fixture(html`<inherited-dialog></inherited-dialog>`);

      expect(renderBody).to.have.been.calledOnce;
    });

    it('should call renderFooter during render', async () => {
      const renderFooter = spy(Dialog.prototype, 'renderFooter');

      await fixture(html`<inherited-dialog></inherited-dialog>`);

      expect(renderFooter).to.have.been.calledOnce;
    });

    it('should call renderActions during render', async () => {
      const renderActions = spy(Dialog.prototype, 'renderActions');

      await fixture(html`<inherited-dialog></inherited-dialog>`);

      expect(renderActions).to.have.been.calledOnce;
    });

    it('should render the actions into the actions slot', async () => {
      customElements.define(
        'inherited-dialog-with-custom-actions',
        class extends Dialog {
          override renderPrimaryActions(): TemplateResult {
            return html`<sl-button>Custom action</sl-button>`;
          }
        }
      );

      const el: LitElement = await fixture(
        html`<inherited-dialog-with-custom-actions></inherited-dialog-with-custom-actions>`
      );

      const button = el.renderRoot.querySelector('sl-button');
      expect(button).to.exist;
      expect(button).to.have.text('Custom action');
      expect(button?.parentElement).to.match('slot[name="primary-actions"]');
    });
  });

  describe('commands', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-dialog>
          <h1 slot="title">Dialog title</h1>
          <p>The dialog content</p>
        </sl-dialog>
      `);

      dialog = el.renderRoot.querySelector('dialog')!;
    });

    it('should call showModal() when receiving a command event with "--show-modal"', () => {
      const showModalSpy = spy(el, 'showModal');
      const event = new CommandEvent('command', {
        command: '--show-modal',
        bubbles: true,
        cancelable: true
      });

      el.dispatchEvent(event);

      expect(showModalSpy).to.have.been.calledOnce;
      expect(event.defaultPrevented).to.be.true;
    });

    it('should call close() when receiving a command event with "--close"', () => {
      // First open the dialog
      el.showModal();
      expect(dialog.open).to.be.true;

      const closeSpy = spy(el, 'close');
      const event = new CommandEvent('command', {
        command: '--close',
        bubbles: true,
        cancelable: true
      });

      el.dispatchEvent(event);

      expect(closeSpy).to.have.been.calledOnce;
      expect(event.defaultPrevented).to.be.true;
    });

    it('should not react to unknown command values', () => {
      const showModalSpy = spy(el, 'showModal'),
        closeSpy = spy(el, 'close');
      const event = new CommandEvent('command', {
        command: 'toggle',
        bubbles: true,
        cancelable: true
      });

      el.dispatchEvent(event);

      expect(showModalSpy).not.to.have.been.called;
      expect(closeSpy).not.to.have.been.called;
      expect(event.defaultPrevented).to.be.false;
    });

    it('should call requestClose() when receiving a command event with "--request-close"', () => {
      el.showModal();
      expect(dialog.open).to.be.true;

      const requestCloseSpy = spy(el, 'requestClose');
      const event = new CommandEvent('command', {
        command: '--request-close',
        bubbles: true,
        cancelable: true
      });

      el.dispatchEvent(event);

      expect(requestCloseSpy).to.have.been.calledOnce;
      expect(event.defaultPrevented).to.be.true;
    });
  });

  describe('on mobile', () => {
    beforeEach(async () => {
      // iPhone 15 portrait
      await page.viewport(393, 852);

      el = await fixture(html`
        <sl-dialog>
          <h1 slot="title">Dialog title</h1>
          <p>The dialog content</p>
        </sl-dialog>
      `);

      dialog = el.renderRoot.querySelector('dialog')!;
    });

    afterEach(async () => {
      if (dialog?.open) {
        el.close();

        await new Promise(resolve => setTimeout(resolve, 200));
      }
    });

    it('should lock scrolling without animating the body when opening the dialog', async () => {
      el.showModal();
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(dialog.matches(':modal')).to.be.true;
      expect(el.inert).to.be.false;
      expect(document.documentElement.style.overflow).to.equal('hidden');
      expect(document.documentElement).not.to.have.class('sl-dialog-enter');
    });

    it('should restore scrolling when closing the dialog', async () => {
      el.showModal();

      const closed = oneEvent(el, 'sl-close');
      el.close();
      await closed;

      expect(dialog.open).to.be.false;
      expect(el.inert).to.be.true;
      expect(document.documentElement.style.overflow).to.equal('');
    });

    it('should restore scrolling after the fallback close transition', async () => {
      // Cast to the two-argument overload of `CSS.supports`
      const supports = stub(CSS, 'supports').callThrough() as SinonStub<[string, string?], boolean>;
      supports.withArgs('overlay', 'auto').returns(false);

      try {
        el.showModal();

        const closed = oneEvent(el, 'sl-close');
        el.close();

        expect(dialog.open).to.be.true;
        expect(dialog).to.have.class('closing');

        await closed;

        expect(dialog.open).to.be.false;
        expect(document.documentElement.style.overflow).to.equal('');
      } finally {
        supports.restore();
      }
    });

    it('should keep scrolling locked across viewport changes while open', async () => {
      el.showModal();

      await page.viewport(1024, 768);
      await el.updateComplete;

      expect(document.documentElement.style.overflow).to.equal('hidden');

      await page.viewport(393, 852);
      await el.updateComplete;

      expect(document.documentElement.style.overflow).to.equal('hidden');
    });

    it('should fit above a bottom inset set from outside, such as for the keyboard in a native app', async () => {
      const style = document.createElement('style');
      style.textContent = 'sl-dialog::part(dialog) { inset-block-end: 300px; }';
      document.head.append(style);

      try {
        el.innerHTML = '<h1 slot="title">Dialog title</h1><div style="block-size: 2000px"></div>';
        await el.updateComplete;

        el.showModal();

        const { clientHeight } = document.documentElement,
          { bottom, top } = dialog.getBoundingClientRect();

        expect(bottom).to.equal(clientHeight - 300);
        expect(top).to.equal(32);
      } finally {
        style.remove();
      }
    });

    describe('with the on-screen keyboard open', () => {
      let original: PropertyDescriptor | undefined,
        viewport: EventTarget & { height: number; offsetTop: number; scale: number };

      beforeEach(() => {
        // visualViewport is an own property of window, so keep it to put it back afterwards
        original = Object.getOwnPropertyDescriptor(window, 'visualViewport');

        // The keyboard is 300px high, and iOS scrolled the view up by 200px to show the focused field,
        // so the keyboard covers the bottom 100px of the page
        viewport = Object.assign(new EventTarget(), {
          height: document.documentElement.clientHeight - 300,
          offsetTop: 200,
          scale: 1
        });

        Object.defineProperty(window, 'visualViewport', { configurable: true, value: viewport });
      });

      afterEach(() => {
        if (original) {
          Object.defineProperty(window, 'visualViewport', original);
        } else {
          delete (window as { visualViewport?: unknown }).visualViewport;
        }
      });

      it('should keep the dialog within the visible part of the page', () => {
        el.showModal();

        const { bottom, top } = dialog.getBoundingClientRect();

        expect(bottom).to.equal(viewport.offsetTop + viewport.height);
        expect(top).to.be.at.least(viewport.offsetTop);
      });

      it('should limit the height of the dialog to the visible part of the page', async () => {
        el.innerHTML = '<h1 slot="title">Dialog title</h1><div style="block-size: 2000px"></div>';
        await el.updateComplete;

        el.showModal();

        const { height, top } = dialog.getBoundingClientRect();

        expect(height).to.equal(viewport.height - 32);
        expect(top).to.equal(viewport.offsetTop + 32);
      });

      it('should follow the visual viewport when the keyboard closes', () => {
        el.showModal();

        viewport.height = document.documentElement.clientHeight;
        viewport.offsetTop = 0;
        viewport.dispatchEvent(new Event('resize'));

        expect(dialog.getBoundingClientRect().bottom).to.equal(
          document.documentElement.clientHeight
        );
      });

      it('should ignore pinch zoom', () => {
        viewport.scale = 2;

        el.showModal();

        expect(dialog.getBoundingClientRect().bottom).to.equal(
          document.documentElement.clientHeight
        );
      });

      it('should stop following the visual viewport when closed', async () => {
        el.showModal();

        const closed = oneEvent(el, 'sl-close');
        el.close();
        await closed;

        expect(dialog.style.getPropertyValue('--_visual-viewport-block-end')).to.equal('100px');

        viewport.offsetTop = 0;
        viewport.dispatchEvent(new Event('resize'));

        expect(dialog.style.getPropertyValue('--_visual-viewport-block-end')).to.equal('100px');
      });
    });

    it('should restore scrolling when an open dialog is disconnected', () => {
      el.showModal();
      el.remove();

      expect(document.documentElement.style.overflow).to.equal('');
    });

    describe('with primary actions', () => {
      beforeEach(async () => {
        el = await fixture(html`
          <sl-dialog>
            <h1 slot="title">Dialog title</h1>
            <p>The dialog content</p>
            <sl-button slot="primary-actions">Cancel</sl-button>
            <sl-button slot="primary-actions" variant="primary">Save</sl-button>
          </sl-dialog>
        `);

        dialog = el.renderRoot.querySelector('dialog')!;
      });

      it('should show the first primary action as a ghost button', () => {
        const button = el.querySelector('sl-button');

        expect(button).to.have.attribute('fill', 'ghost');
      });

      it('should show the last primary action as a solid button', () => {
        const button = el.querySelector('sl-button:last-of-type');

        expect(button).to.have.attribute('fill', 'solid');
      });

      it('should show the primary actions in the header', () => {
        const slot = el.renderRoot.querySelector('[part="header"] slot[name="primary-actions"]');

        expect(slot).to.exist;
      });

      it('should align the content of the first primary action with the body', async () => {
        el.showModal();
        await new Promise(resolve => setTimeout(resolve, 250));

        const range = document.createRange();
        range.selectNodeContents(el.querySelector('sl-button')!);

        const body = el.renderRoot.querySelector<HTMLElement>('[part="body"]')!,
          bodyStart =
            body.getBoundingClientRect().left + parseFloat(getComputedStyle(body).paddingLeft);

        expect(range.getBoundingClientRect().left).to.be.closeTo(bodyStart, 0.5);
      });

      it('should align an icon-only first primary action with the body', async () => {
        el.querySelector('sl-button')!.innerHTML = '<sl-icon name="xmark"></sl-icon>';

        el.showModal();
        await new Promise(resolve => setTimeout(resolve, 250));

        const icon = el.querySelector('sl-icon')!,
          body = el.renderRoot.querySelector<HTMLElement>('[part="body"]')!,
          bodyStart =
            body.getBoundingClientRect().left + parseFloat(getComputedStyle(body).paddingLeft);

        expect(el.querySelector('sl-button')!.matches(':state(icon-only)')).to.be.true;
        expect(icon.getBoundingClientRect().left).to.be.closeTo(bodyStart, 0.5);
      });

      it('should keep the last primary action within the header padding', async () => {
        el.showModal();
        await new Promise(resolve => setTimeout(resolve, 250));

        const body = el.renderRoot.querySelector<HTMLElement>('[part="body"]')!,
          bodyEnd =
            body.getBoundingClientRect().right - parseFloat(getComputedStyle(body).paddingRight);

        expect(
          el.querySelector('sl-button:last-of-type')!.getBoundingClientRect().right
        ).to.be.closeTo(bodyEnd, 0.5);
      });

      it('should place the title directly after the first primary action', async () => {
        el.showModal();
        await new Promise(resolve => setTimeout(resolve, 250));

        const [cancel, save] = Array.from(el.querySelectorAll('sl-button')),
          title = el.querySelector('h1')!.getBoundingClientRect();

        expect(getComputedStyle(el.querySelector('h1')!).textAlign).to.equal('start');
        expect(title.left).to.be.closeTo(cancel.getBoundingClientRect().right + 4, 0.5);
        expect(title.right).to.be.closeTo(save.getBoundingClientRect().left - 12, 0.5);
      });

      it('should show a border below the header', () => {
        const header = el.renderRoot.querySelector('[part="header"]')!;

        expect(getComputedStyle(header).borderBlockEndWidth).not.to.equal('0px');
      });
    });

    describe('with primary actions from renderPrimaryActions()', () => {
      beforeEach(async () => {
        if (!customElements.get('dialog-with-rendered-primary-actions')) {
          customElements.define(
            'dialog-with-rendered-primary-actions',
            class extends Dialog {
              override renderPrimaryActions(): TemplateResult {
                return html`
                  <sl-button>Cancel</sl-button>
                  <sl-button variant="primary">Save</sl-button>
                `;
              }
            }
          );
        }

        el = await fixture(html`
          <dialog-with-rendered-primary-actions>
            <h1 slot="title">Dialog title</h1>
            <p>The dialog content</p>
          </dialog-with-rendered-primary-actions>
        `);

        dialog = el.renderRoot.querySelector('dialog')!;
      });

      it('should lay out the primary actions like slotted ones', async () => {
        el.showModal();
        await new Promise(resolve => setTimeout(resolve, 250));

        const [cancel, save] = Array.from(
            el.renderRoot.querySelectorAll<HTMLElement>('slot[name="primary-actions"] > sl-button')
          ),
          body = el.renderRoot.querySelector<HTMLElement>('[part="body"]')!,
          bodyStart =
            body.getBoundingClientRect().left + parseFloat(getComputedStyle(body).paddingLeft),
          title = el.querySelector('h1')!.getBoundingClientRect(),
          range = document.createRange();

        range.selectNodeContents(cancel);

        expect(cancel).to.have.attribute('fill', 'ghost');
        expect(range.getBoundingClientRect().left).to.be.closeTo(bodyStart, 0.5);
        expect(title.left).to.be.closeTo(cancel.getBoundingClientRect().right + 4, 0.5);
        expect(title.right).to.be.closeTo(save.getBoundingClientRect().left - 12, 0.5);
      });
    });

    describe('with a single primary action', () => {
      beforeEach(async () => {
        el = await fixture(html`
          <sl-dialog>
            <h1 slot="title">Dialog title</h1>
            <p>The dialog content</p>
            <sl-button slot="primary-actions">Close</sl-button>
          </sl-dialog>
        `);

        dialog = el.renderRoot.querySelector('dialog')!;
      });

      it('should align the content of the link button with the body', async () => {
        el.showModal();
        await new Promise(resolve => setTimeout(resolve, 250));

        const button = el.querySelector('sl-button')!,
          body = el.renderRoot.querySelector<HTMLElement>('[part="body"]')!,
          bodyStart =
            body.getBoundingClientRect().left + parseFloat(getComputedStyle(body).paddingLeft),
          range = document.createRange();

        range.selectNodeContents(button);

        expect(button).to.have.attribute('fill', 'link');
        expect(range.getBoundingClientRect().left).to.be.closeTo(bodyStart, 0.5);
      });
    });

    describe('with a close button', () => {
      beforeEach(async () => {
        el = await fixture(html`
          <sl-dialog close-button>
            <h1 slot="title">A dialog title that is long enough to wrap onto a second line</h1>
            <p>The dialog content</p>
          </sl-dialog>
        `);

        dialog = el.renderRoot.querySelector('dialog')!;
      });

      it('should wrap the title before the close button', async () => {
        el.showModal();
        await new Promise(resolve => setTimeout(resolve, 250));

        const close = el.renderRoot.querySelector('sl-button.sl-close')!.getBoundingClientRect(),
          title = el.querySelector('h1')!.getBoundingClientRect();

        expect(title.right).to.be.at.most(close.left);
      });

      it('should align the close icon with the body', async () => {
        el.showModal();
        await new Promise(resolve => setTimeout(resolve, 250));

        const icon = el.renderRoot.querySelector('sl-button.sl-close sl-icon')!,
          body = el.renderRoot.querySelector<HTMLElement>('[part="body"]')!,
          bodyEnd =
            body.getBoundingClientRect().right - parseFloat(getComputedStyle(body).paddingRight);

        expect(icon.getBoundingClientRect().right).to.be.closeTo(bodyEnd, 0.5);
      });
    });
  });

  describe('on desktop', () => {
    beforeEach(async () => {
      await page.viewport(1024, 768);

      el = await fixture(html`
        <sl-dialog>
          <h1 slot="title">Dialog title</h1>
          <p>The dialog content</p>
        </sl-dialog>
      `);

      dialog = el.renderRoot.querySelector('dialog')!;
    });

    afterEach(async () => {
      if (dialog?.open) {
        el.close();

        await new Promise(resolve => setTimeout(resolve, 200));
      }
    });

    it('should maintain overflow hidden during viewport transitions while open', async () => {
      el.showModal();

      expect(document.documentElement.style.overflow).to.equal('hidden');

      await page.viewport(393, 852);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(document.documentElement.style.overflow).to.equal('hidden');
    });

    describe('with primary actions', () => {
      beforeEach(async () => {
        el = await fixture(html`
          <sl-dialog>
            <h1 slot="title">Dialog title</h1>
            <p>The dialog content</p>
            <sl-button slot="primary-actions">Cancel</sl-button>
            <sl-button slot="primary-actions" variant="primary">Save</sl-button>
          </sl-dialog>
        `);

        dialog = el.renderRoot.querySelector('dialog')!;
      });

      it('should show the first primary action as an outline button', () => {
        const button = el.querySelector('sl-button');

        expect(button).to.have.attribute('fill', 'outline');
      });

      it('should show the last primary action as a solid button', () => {
        const button = el.querySelector('sl-button:last-of-type');

        expect(button).to.have.attribute('fill', 'solid');
      });

      it('should show the primary actions in the footer', () => {
        const slot = el.renderRoot.querySelector('[part="footer"] slot[name="primary-actions"]');

        expect(slot).to.exist;
      });
    });
  });
});
