import { type Announcer, announce } from '@sl-design-system/announcer';
import { type Button } from '@sl-design-system/button';
import '@sl-design-system/button/register.js';
import '@sl-design-system/icon/register.js';
import { getForwardedAccessibleName } from '@sl-design-system/shared/helpers/forward-aria.js';
import { fixture, oneEvent } from '@sl-design-system/vitest-browser-lit';
import { type LitElement, type TemplateResult, css, html } from 'lit';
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

    it('should contain overscroll on the backdrop', () => {
      const backdrop = getComputedStyle(dialog, '::backdrop');

      expect(backdrop.overflow).to.equal('hidden');
      expect(backdrop.overscrollBehavior).to.equal('contain');
    });

    it('should contain overscroll on the body', () => {
      const body = el.renderRoot.querySelector<HTMLElement>('[part="body"]')!;

      expect(getComputedStyle(body).overscrollBehavior).to.equal('contain');
    });

    it('should emit a composed sl-dialog-toggle event when shown', async () => {
      el.close();
      await oneEvent(el, 'sl-close');

      const onToggle = spy();
      el.addEventListener('sl-dialog-toggle', onToggle);
      el.showModal();

      expect(onToggle).to.have.been.calledOnce;

      const event = onToggle.lastCall.firstArg as CustomEvent;
      expect(event.composed).to.be.true;
      expect(event.detail).to.deep.equal({ dialog, open: true });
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
          <sl-button slot="primary-actions" sl-dialog-close>Close</sl-button>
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

    it('should close the dialog when pressing the escape key', async () => {
      const closed = oneEvent(el, 'sl-close');
      await userEvent.keyboard('{Escape}');
      await closed;

      expect(dialog.open).to.be.false;
    });

    it('should emit an sl-cancel event when clicking outside the dialog', async () => {
      const onCancel = spy();
      el.addEventListener('sl-cancel', onCancel);

      const closed = oneEvent(el, 'sl-close');

      await userEvent.click(dialog, { position: { x: -20, y: -20 } });

      await closed;

      expect(onCancel).to.have.been.calledOnce;
      expect(dialog.open).to.be.false;
    });

    it('should not cancel the dialog when clicking inside it', async () => {
      const onCancel = spy();
      el.addEventListener('sl-cancel', onCancel);

      await userEvent.click(el.querySelector('p')!);

      expect(onCancel).not.to.have.been.called;
      expect(dialog.open).to.be.true;
    });

    it('should emit an sl-cancel event and close the dialog when the dialog fires a cancel event', async () => {
      const onCancel = spy(),
        cancel = new Event('cancel', { cancelable: true });

      el.addEventListener('sl-cancel', onCancel);
      dialog.dispatchEvent(cancel);
      await oneEvent(el, 'sl-close');

      expect(cancel.defaultPrevented).to.be.true;
      expect(onCancel).to.have.been.calledOnce;
    });

    it('should not emit another sl-cancel event while the dialog is closing', () => {
      const onCancel = spy();
      el.addEventListener('sl-cancel', onCancel);

      // Without overlay support (Safari, Firefox), the dialog stays open with this class while its
      // exit transition runs
      dialog.classList.add('closing');

      const cancel = new Event('cancel', { cancelable: true });
      dialog.dispatchEvent(cancel);

      expect(cancel.defaultPrevented).to.be.true;
      expect(onCancel).not.to.have.been.called;
      expect(dialog.open).to.be.true;

      dialog.classList.remove('closing');
    });

    it('should keep the dialog open when sl-cancel is prevented', async () => {
      el.addEventListener('sl-cancel', event => event.preventDefault());

      await userEvent.keyboard('{Escape}');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(dialog.open).to.be.true;
    });

    it('should emit an sl-dialog-toggle event when calling close()', async () => {
      const onToggle = spy();

      el.addEventListener('sl-dialog-toggle', onToggle);
      el.close();
      await oneEvent(el, 'sl-close');

      expect(onToggle).to.have.been.calledOnce;
      expect((onToggle.lastCall.firstArg as CustomEvent).detail).to.deep.equal({
        dialog,
        open: false
      });
    });

    it('should ignore a queued close event after the dialog has reopened', async () => {
      const onToggle = spy();

      el.addEventListener('sl-dialog-toggle', onToggle);

      // Close the native dialog directly; its close event is queued
      dialog.close();
      el.showModal();
      await new Promise(resolve => setTimeout(resolve));

      expect(onToggle).to.have.been.calledOnce;
      expect((onToggle.lastCall.firstArg as CustomEvent).detail).to.deep.equal({
        dialog,
        open: true
      });
      expect(dialog).to.have.attribute('open');
      expect(el.inert).to.be.false;
    });

    it('should handle the close once when reopened and closed before the close event', async () => {
      const other: Dialog = await fixture(html`<sl-dialog></sl-dialog>`);
      const onClose = spy(),
        onToggle = spy((event: Event) => {
          if (!(event as CustomEvent<{ open: boolean }>).detail.open) {
            other.showModal();
          }
        });

      el.addEventListener('sl-close', onClose);
      el.addEventListener('sl-dialog-toggle', onToggle);

      // Both native close events are queued, and fire when the dialog is closed
      dialog.close();
      el.showModal();
      dialog.close();

      await oneEvent(el, 'sl-close');
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(onToggle.args.map(([event]) => (event as CustomEvent<unknown>).detail)).to.deep.equal([
        { dialog, open: true },
        { dialog, open: false }
      ]);
      expect(onClose).to.have.been.calledOnce;

      // The state of the dialog opened by the listener should be left alone
      expect(document.documentElement.style.overflow).to.equal('hidden');
    });

    it('should stay open when an sl-dialog-toggle listener reopens it', async () => {
      const toggles: boolean[] = [],
        onToggle = (event: Event): void => {
          toggles.push((event as CustomEvent<{ open: boolean }>).detail.open);
        };

      document.addEventListener('sl-dialog-toggle', onToggle);

      el.addEventListener(
        'sl-dialog-toggle',
        (event: Event) => {
          if (!(event as CustomEvent<{ open: boolean }>).detail.open) {
            el.showModal();
          }
        },
        { once: true }
      );

      el.close();
      await oneEvent(el, 'sl-close');
      document.removeEventListener('sl-dialog-toggle', onToggle);

      // Listeners higher up need to see the events in the order they happened
      expect(toggles).to.deep.equal([false, true]);
      expect(dialog).to.have.attribute('open');
      expect(el.inert).to.be.false;
      expect(document.documentElement.style.overflow).to.equal('hidden');
    });

    it('should close again when an sl-dialog-toggle listener reopens and closes it without overlay support', async () => {
      // Cast to the two-argument overload of `CSS.supports`
      const supports = stub(CSS, 'supports').callThrough() as SinonStub<[string, string?], boolean>;
      supports.withArgs('overlay', 'auto').returns(false);

      try {
        let closingAfterStaleCleanup: boolean | undefined;

        el.addEventListener(
          'sl-dialog-toggle',
          () => {
            el.showModal();
            el.close();
          },
          { once: true }
        );
        el.addEventListener(
          'sl-close',
          () => (closingAfterStaleCleanup = dialog.open && dialog.classList.contains('closing')),
          { once: true }
        );

        el.close();
        await oneEvent(el, 'sl-close');

        // The cleanup of the first close must not undo the second one, which is still in progress
        expect(closingAfterStaleCleanup).to.be.true;

        await oneEvent(el, 'sl-close');

        expect(dialog).not.to.have.attribute('open');
        expect(dialog).not.to.have.class('closing');
        expect(el.inert).to.be.true;
        expect(document.documentElement.style.overflow).to.equal('');
      } finally {
        supports.restore();
      }
    });

    it('should not wait for animations of the reopened dialog before emitting sl-close', async () => {
      let animation: Animation | undefined;

      el.addEventListener(
        'sl-dialog-toggle',
        () => {
          el.showModal();
          animation = dialog.animate(
            { opacity: [1, 0.9] },
            { duration: 100, iterations: Infinity }
          );
        },
        { once: true }
      );

      const onClose = spy();
      el.addEventListener('sl-close', onClose);

      el.close();
      await new Promise(resolve => setTimeout(resolve, 1000));
      animation?.cancel();

      expect(animation).to.exist;
      expect(onClose).to.have.been.calledOnce;
    });

    it('should emit an sl-close event when calling close()', async () => {
      const onClose = spy();

      el.addEventListener('sl-close', onClose);
      el.close();

      // Actually wait for the `sl-close` event to be emitted
      await oneEvent(el, 'sl-close');

      expect(onClose).to.have.been.calledOnce;
    });

    it('should cancel the dialog when the close button is clicked', async () => {
      const onCancel = spy(),
        onClose = spy();

      el.addEventListener('sl-cancel', onCancel);
      el.addEventListener('sl-close', onClose);
      el.renderRoot.querySelector<Button>('sl-button.sl-close')?.click();

      // Actually wait for the `sl-close` event to be emitted
      await oneEvent(el, 'sl-close');

      expect(onCancel).to.have.been.calledOnce;
      expect(onClose).to.have.been.calledOnce;
    });

    it('should close the dialog without cancelling it when the button with sl-dialog-close is clicked', async () => {
      const onCancel = spy(),
        onClose = spy();

      el.addEventListener('sl-cancel', onCancel);
      el.addEventListener('sl-close', onClose);
      el.querySelector('sl-button')?.click();

      // Actually wait for the `sl-close` event to be emitted
      await oneEvent(el, 'sl-close');

      expect(onCancel).not.to.have.been.called;
      expect(onClose).to.have.been.calledOnce;
    });

    it('should use the value of sl-dialog-close as the return value', () => {
      el.querySelector('sl-button')!.setAttribute('sl-dialog-close', 'saved');
      el.querySelector('sl-button')!.click();

      expect(dialog.returnValue).to.equal('saved');
    });

    it('should use an empty sl-dialog-close as an empty return value', async () => {
      const button = el.querySelector('sl-button')!;

      button.setAttribute('sl-dialog-close', 'saved');
      button.click();
      await oneEvent(el, 'sl-close');

      el.showModal();
      button.setAttribute('sl-dialog-close', '');
      button.click();

      expect(dialog.returnValue).to.equal('');
    });

    it('should not keep the return value of an earlier close when cancelled', async () => {
      const button = el.querySelector('sl-button')!;

      button.setAttribute('sl-dialog-close', 'saved');
      button.click();
      await oneEvent(el, 'sl-close');

      el.showModal();
      await new Promise(resolve => setTimeout(resolve));

      const closed = oneEvent(el, 'sl-close');
      await userEvent.keyboard('{Escape}');
      await closed;

      expect(dialog.returnValue).to.equal('');
    });

    describe('with a button with sl-dialog-cancel', () => {
      let cancelButton: Button;

      beforeEach(async () => {
        cancelButton = document.createElement('sl-button');
        cancelButton.setAttribute('slot', 'actions');
        cancelButton.setAttribute('sl-dialog-cancel', '');
        cancelButton.textContent = 'Cancel';
        el.prepend(cancelButton);

        await el.updateComplete;
      });

      it('should emit an sl-cancel event and close the dialog when clicked', async () => {
        const onCancel = spy();
        el.addEventListener('sl-cancel', onCancel);

        cancelButton.click();
        await oneEvent(el, 'sl-close');

        expect(onCancel).to.have.been.calledOnce;
        expect(dialog.open).to.be.false;
      });

      it('should keep the dialog open when sl-cancel is prevented', () => {
        el.addEventListener('sl-cancel', event => event.preventDefault());

        cancelButton.click();

        expect(dialog.open).to.be.true;
      });

      it('should use the value of sl-dialog-cancel as the return value', () => {
        cancelButton.setAttribute('sl-dialog-cancel', 'dismissed');
        cancelButton.click();

        expect(dialog.returnValue).to.equal('dismissed');
      });

      it('should not cancel the dialog when the button is disabled', () => {
        const onCancel = spy();
        el.addEventListener('sl-cancel', onCancel);

        cancelButton.disabled = true;
        cancelButton.click();

        expect(onCancel).not.to.have.been.called;
        expect(dialog.open).to.be.true;
      });

      it('should still cancel the dialog when closedby is none', async () => {
        el.closedBy = 'none';
        await el.updateComplete;

        cancelButton.click();
        await oneEvent(el, 'sl-close');

        expect(dialog.open).to.be.false;
      });
    });

    describe('closedby', () => {
      it('should set closedby to any on the dialog by default', () => {
        expect(dialog).to.have.attribute('closedby', 'any');
      });

      it('should set closedby on the dialog', async () => {
        el.closedBy = 'closerequest';
        await el.updateComplete;

        expect(dialog).to.have.attribute('closedby', 'closerequest');
      });

      it('should not cancel the dialog when clicking outside it with closedby="closerequest"', async () => {
        el.closedBy = 'closerequest';
        await el.updateComplete;

        const onCancel = spy();
        el.addEventListener('sl-cancel', onCancel);

        await userEvent.click(dialog, { position: { x: -20, y: -20 } });
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(onCancel).not.to.have.been.called;
        expect(dialog.open).to.be.true;
      });

      it('should cancel the dialog when pressing Escape with closedby="closerequest"', async () => {
        el.closedBy = 'closerequest';
        await el.updateComplete;

        const closed = oneEvent(el, 'sl-close');

        await userEvent.keyboard('{Escape}');

        await closed;

        expect(dialog.open).to.be.false;
      });

      it('should not cancel the dialog when pressing Escape with closedby="none"', async () => {
        el.closedBy = 'none';
        await el.updateComplete;

        const onCancel = spy();
        el.addEventListener('sl-cancel', onCancel);

        await userEvent.keyboard('{Escape}');
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(onCancel).not.to.have.been.called;
        expect(dialog.open).to.be.true;
      });

      it('should not cancel the dialog when clicking outside it with closedby="none"', async () => {
        el.closedBy = 'none';
        await el.updateComplete;

        const onCancel = spy();
        el.addEventListener('sl-cancel', onCancel);

        await userEvent.click(dialog, { position: { x: -20, y: -20 } });
        await new Promise(resolve => setTimeout(resolve, 50));

        expect(onCancel).not.to.have.been.called;
        expect(dialog.open).to.be.true;
      });

      it('should set closedby to none when the deprecated disableCancel is set', async () => {
        el.disableCancel = true;
        await el.updateComplete;

        expect(dialog).to.have.attribute('closedby', 'none');
      });

      it('should prefer closedby over the deprecated disableCancel', async () => {
        el.disableCancel = true;
        el.closedBy = 'closerequest';
        await el.updateComplete;

        expect(dialog).to.have.attribute('closedby', 'closerequest');
      });
    });
  });

  describe('scrolling', () => {
    let body: HTMLElement, footer: HTMLElement;

    beforeEach(async () => {
      el = await fixture(html`
        <sl-dialog>
          <h1 slot="title">Dialog title</h1>
          <p style="block-size: 500px">The dialog content</p>
          <sl-button slot="primary-actions" sl-dialog-close>Close</sl-button>
        </sl-dialog>
      `);

      el.showModal();
      await el.updateComplete;

      body = el.renderRoot.querySelector('[part="body"]')!;
      footer = el.renderRoot.querySelector('[part="footer"]')!;
    });

    // Measured in Chrome on Android, with a device pixel ratio of 2.625: the body is 141.24px
    // high, so `clientHeight` and `scrollHeight` are rounded and `scrollTop` is not
    const scroll = (scrollTop: number, clientHeight = 141, scrollHeight = 526) => {
      Object.defineProperties(body, {
        clientHeight: { configurable: true, value: clientHeight },
        scrollHeight: { configurable: true, value: scrollHeight },
        scrollTop: { configurable: true, value: scrollTop }
      });

      body.dispatchEvent(new Event('scroll'));
    };

    it('should have a sticky footer when not scrolled to the bottom', () => {
      scroll(300);

      expect(footer).to.have.attribute('sticky');
    });

    it('should not have a sticky footer when scrolled to the bottom', () => {
      scroll(385);

      expect(footer).not.to.have.attribute('sticky');
    });

    it('should not have a sticky footer when scrolled to the bottom with a fractional scroll position', () => {
      scroll(384.76);

      expect(footer).not.to.have.attribute('sticky');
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

    it('should emit an sl-cancel event and close the dialog when calling requestClose()', async () => {
      const onCancel = spy();
      el.addEventListener('sl-cancel', onCancel);

      el.showModal();
      el.requestClose();
      await oneEvent(el, 'sl-close');

      expect(onCancel).to.have.been.calledOnce;
      expect(dialog.open).to.be.false;
    });

    it('should not emit an sl-cancel event when calling requestClose() on a closed dialog', () => {
      const onCancel = spy();
      el.addEventListener('sl-cancel', onCancel);

      el.requestClose();

      expect(onCancel).not.to.have.been.called;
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

    describe('with custom styles', () => {
      beforeEach(() => {
        try {
          customElements.define(
            'inherited-dialog-with-custom-styles',
            class extends Dialog {
              static override styles = [
                Dialog.styles,
                css`
                  dialog {
                    max-inline-size: 480px;
                  }
                `
              ];
            }
          );
        } catch {
          // empty
        }
      });

      afterEach(async () => {
        await page.viewport(1024, 768);
      });

      it('should let a subclass override the desktop styles', async () => {
        await page.viewport(1024, 768);

        const el: LitElement = await fixture(
          html`<inherited-dialog-with-custom-styles></inherited-dialog-with-custom-styles>`
        );

        const dialog = el.renderRoot.querySelector('dialog')!;
        expect(getComputedStyle(dialog).maxInlineSize).to.equal('480px');
      });

      it('should let a subclass override the mobile styles', async () => {
        await page.viewport(393, 852);

        const el: LitElement = await fixture(
          html`<inherited-dialog-with-custom-styles></inherited-dialog-with-custom-styles>`
        );

        const dialog = el.renderRoot.querySelector('dialog')!;
        expect(el).to.match(':state(mobile)');
        expect(getComputedStyle(dialog).maxInlineSize).to.equal('480px');
      });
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

      it('should not hide a cancel button from renderPrimaryActions(), which gets no ✕', async () => {
        if (!customElements.get('dialog-with-rendered-cancel-button')) {
          customElements.define(
            'dialog-with-rendered-cancel-button',
            class extends Dialog {
              override renderPrimaryActions(): TemplateResult {
                return html`
                  <sl-button sl-dialog-cancel>Cancel</sl-button>
                  <sl-button variant="primary">Save</sl-button>
                `;
              }
            }
          );
        }

        el = await fixture(html`
          <dialog-with-rendered-cancel-button>
            <h1 slot="title">Dialog title</h1>
          </dialog-with-rendered-cancel-button>
        `);
        await el.updateComplete;

        const cancel = el.renderRoot.querySelector<HTMLElement>(
          'slot[name="primary-actions"] > sl-button[sl-dialog-cancel]'
        )!;

        expect(el.renderRoot.querySelector('sl-button.sl-cancel')).not.to.exist;
        expect(getComputedStyle(cancel).display).not.to.equal('none');

        // Moving the dialog looks at the primary actions again
        el.parentElement!.append(el);
        await new Promise(resolve => setTimeout(resolve));
        await el.updateComplete;

        expect(el.renderRoot.querySelector('sl-button.sl-cancel')).not.to.exist;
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

    describe('with a long word in the title', () => {
      beforeEach(async () => {
        el = await fixture(html`
          <sl-dialog>
            <h1 slot="title">Rijksoverheidsdienstverleningsorganisatiesamenwerkingsverband</h1>
            <p>The dialog content</p>
            <sl-button slot="primary-actions" sl-dialog-cancel>Cancel</sl-button>
            <sl-button slot="primary-actions" variant="primary">Save</sl-button>
          </sl-dialog>
        `);

        dialog = el.renderRoot.querySelector('dialog')!;
      });

      it('should keep the primary actions inside the dialog', async () => {
        el.showModal();
        await new Promise(resolve => setTimeout(resolve, 250));

        const save = el.querySelector('sl-button[variant="primary"]')!.getBoundingClientRect(),
          title = el.querySelector('h1')!.getBoundingClientRect();

        expect(save.right).to.be.at.most(dialog.getBoundingClientRect().right);
        expect(title.right).to.be.at.most(save.left);
      });
    });

    describe('with a cancel button', () => {
      let cancelButton: Button;

      beforeEach(async () => {
        el = await fixture(html`
          <sl-dialog close-button>
            <h1 slot="title">Dialog title</h1>
            <p>The dialog content</p>
            <sl-button slot="primary-actions" sl-dialog-cancel>Cancel</sl-button>
            <sl-button slot="primary-actions" variant="primary">Save</sl-button>
          </sl-dialog>
        `);

        dialog = el.renderRoot.querySelector('dialog')!;
        cancelButton = el.querySelector<Button>('[sl-dialog-cancel]')!;
        await el.updateComplete;
      });

      it('should show an icon-only button in place of the cancel button', () => {
        const button = el.renderRoot.querySelector('sl-button.sl-cancel');

        expect(button).to.exist;
        expect(button?.querySelector('sl-icon')).to.have.attribute('name', 'xmark');
        expect(getComputedStyle(cancelButton).display).to.equal('none');
      });

      it('should name the icon-only button after the cancel button', () => {
        const button = el.renderRoot.querySelector<Button>('sl-button.sl-cancel')!;

        expect(getForwardedAccessibleName(button)).to.equal('Cancel');
      });

      it('should rename the icon-only button when the text of the cancel button changes', async () => {
        cancelButton.textContent = 'Discard';
        await new Promise(resolve => setTimeout(resolve));
        await el.updateComplete;

        const button = el.renderRoot.querySelector<Button>('sl-button.sl-cancel')!;

        expect(getForwardedAccessibleName(button)).to.equal('Discard');
      });

      it('should rename the icon-only button when the aria-label of the cancel button is removed', async () => {
        cancelButton.setAttribute('aria-label', 'Discard changes');
        await new Promise(resolve => setTimeout(resolve));
        await el.updateComplete;

        const button = el.renderRoot.querySelector<Button>('sl-button.sl-cancel')!;
        expect(getForwardedAccessibleName(button)).to.equal('Discard changes');

        cancelButton.removeAttribute('aria-label');
        await new Promise(resolve => setTimeout(resolve));
        await el.updateComplete;

        expect(getForwardedAccessibleName(button)).to.equal('Cancel');
      });

      it('should rename the icon-only button when the text of the label of the cancel button changes', async () => {
        el = await fixture(html`
          <div>
            <span id="cancel-label">Discard</span>
            <sl-dialog>
              <h1 slot="title">Dialog title</h1>
              <p>The dialog content</p>
              <sl-button slot="primary-actions" sl-dialog-cancel aria-labelledby="cancel-label"
                >Cancel</sl-button
              >
              <sl-button slot="primary-actions" variant="primary">Save</sl-button>
            </sl-dialog>
          </div>
        `).then(div => div.querySelector('sl-dialog')!);
        await new Promise(resolve => setTimeout(resolve));
        await el.updateComplete;

        const button = el.renderRoot.querySelector<Button>('sl-button.sl-cancel')!;
        expect(getForwardedAccessibleName(button)).to.equal('Discard');

        document.getElementById('cancel-label')!.textContent = 'Discard changes';
        await new Promise(resolve => setTimeout(resolve));
        await el.updateComplete;

        expect(getForwardedAccessibleName(button)).to.equal('Discard changes');
      });

      describe('with a label outside the dialog', () => {
        let label: HTMLElement;

        beforeEach(async () => {
          label = await fixture(html`
            <div>
              <span id="cancel-label">Discard</span>
              <sl-dialog>
                <h1 slot="title">Dialog title</h1>
                <p>The dialog content</p>
                <sl-button slot="primary-actions" sl-dialog-cancel aria-labelledby="cancel-label"
                  >Cancel</sl-button
                >
              </sl-dialog>
            </div>
          `).then(div => {
            el = div.querySelector('sl-dialog')!;
            return div.querySelector<HTMLElement>('#cancel-label')!;
          });
          await new Promise(resolve => setTimeout(resolve));
          await el.updateComplete;
        });

        it('should stop observing the label when the dialog is removed', async () => {
          el.remove();

          const requestUpdate = spy(el, 'requestUpdate');

          label.textContent = 'Discard changes';
          await new Promise(resolve => setTimeout(resolve));

          expect(requestUpdate).not.to.have.been.called;
        });

        it('should observe the label again when the dialog is moved', async () => {
          label.after(el);
          await new Promise(resolve => setTimeout(resolve));
          await el.updateComplete;

          label.textContent = 'Discard changes';
          await new Promise(resolve => setTimeout(resolve));
          await el.updateComplete;

          const button = el.renderRoot.querySelector<Button>('sl-button.sl-cancel')!;

          expect(getForwardedAccessibleName(button)).to.equal('Discard changes');
        });
      });

      it('should name the icon-only button after the aria-label of the cancel button', async () => {
        el = await fixture(html`
          <sl-dialog>
            <h1 slot="title">Dialog title</h1>
            <sl-button aria-label="Discard" slot="primary-actions" sl-dialog-cancel>
              <sl-icon name="xmark"></sl-icon>
            </sl-button>
          </sl-dialog>
        `);
        await el.updateComplete;

        const button = el.renderRoot.querySelector<Button>('sl-button.sl-cancel')!;

        expect(getForwardedAccessibleName(button)).to.equal('Discard');
      });

      it('should not show the close button as well', () => {
        expect(el.renderRoot.querySelector('sl-button.sl-close')).not.to.exist;
      });

      it('should click the cancel button and cancel the dialog when the icon-only button is clicked', async () => {
        const onCancel = spy(),
          onClick = spy();

        el.addEventListener('sl-cancel', onCancel);
        cancelButton.addEventListener('click', onClick);

        el.showModal();

        const closed = oneEvent(el, 'sl-close');
        el.renderRoot.querySelector<Button>('sl-button.sl-cancel')!.click();
        await closed;

        expect(onClick).to.have.been.calledOnce;
        expect(onCancel).to.have.been.calledOnce;
      });

      it('should disable the icon-only button when the cancel button is disabled', async () => {
        cancelButton.disabled = true;
        await new Promise(resolve => setTimeout(resolve));
        await el.updateComplete;

        expect(el.renderRoot.querySelector('sl-button.sl-cancel')).to.have.attribute('disabled');

        cancelButton.disabled = false;
        await new Promise(resolve => setTimeout(resolve));
        await el.updateComplete;

        expect(el.renderRoot.querySelector('sl-button.sl-cancel')).not.to.have.attribute(
          'disabled'
        );
      });

      it('should mark the icon-only button as aria-disabled when the cancel button is', async () => {
        cancelButton.setAttribute('aria-disabled', 'true');
        await new Promise(resolve => setTimeout(resolve));
        await el.updateComplete;

        // The icon-only button forwards aria-disabled to its native button
        const button = () => el.renderRoot.querySelector<Button>('sl-button.sl-cancel')!.button;

        expect(button()).to.have.attribute('aria-disabled', 'true');

        cancelButton.ariaDisabled = null;
        await new Promise(resolve => setTimeout(resolve));
        await el.updateComplete;

        expect(button()).not.to.have.attribute('aria-disabled');
      });

      it('should not cancel the dialog when the cancel button has aria-disabled', async () => {
        const onCancel = spy();

        el.addEventListener('sl-cancel', onCancel);
        cancelButton.button.ariaDisabled = 'true';

        el.showModal();
        el.renderRoot.querySelector<Button>('sl-button.sl-cancel')!.click();
        await new Promise(resolve => setTimeout(resolve));

        expect(onCancel).not.to.have.been.called;
        expect(dialog.open).to.be.true;
      });

      it('should reset the form when the cancel button has type="reset"', async () => {
        el = await fixture(html`
          <form>
            <input name="name" value="Default" />
            <sl-dialog>
              <h1 slot="title">Dialog title</h1>
              <sl-button slot="primary-actions" sl-dialog-cancel type="reset">Cancel</sl-button>
            </sl-dialog>
          </form>
        `).then(form => form.querySelector('sl-dialog')!);
        await new Promise(resolve => setTimeout(resolve));
        await el.updateComplete;

        const input = el.parentElement!.querySelector('input')!;
        input.value = 'Changed';

        el.showModal();
        el.renderRoot.querySelector<Button>('sl-button.sl-cancel')!.click();

        expect(input.value).to.equal('Default');
      });

      it('should show an icon-only button when sl-dialog-cancel is added to the first primary action', async () => {
        el = await fixture(html`
          <sl-dialog>
            <h1 slot="title">Dialog title</h1>
            <sl-button slot="primary-actions">Cancel</sl-button>
          </sl-dialog>
        `);
        await el.updateComplete;

        el.querySelector('sl-button')!.setAttribute('sl-dialog-cancel', '');
        await new Promise(resolve => setTimeout(resolve));
        await el.updateComplete;

        expect(el.renderRoot.querySelector('sl-button.sl-cancel')).to.exist;
      });

      it('should remove the icon-only button when sl-dialog-cancel is removed from the cancel button', async () => {
        cancelButton.removeAttribute('sl-dialog-cancel');
        await new Promise(resolve => setTimeout(resolve));
        await el.updateComplete;

        expect(el.renderRoot.querySelector('sl-button.sl-cancel')).not.to.exist;
        expect(getComputedStyle(cancelButton).display).not.to.equal('none');
      });

      it('should align the icon with the body and place the title after it', async () => {
        el.showModal();
        await new Promise(resolve => setTimeout(resolve, 250));

        const button = el.renderRoot.querySelector('sl-button.sl-cancel')!,
          icon = button.querySelector('sl-icon')!,
          body = el.renderRoot.querySelector<HTMLElement>('[part="body"]')!,
          bodyStart =
            body.getBoundingClientRect().left + parseFloat(getComputedStyle(body).paddingLeft),
          title = el.querySelector('h1')!.getBoundingClientRect();

        expect(icon.getBoundingClientRect().left).to.be.closeTo(bodyStart, 0.5);
        expect(title.left).to.be.closeTo(button.getBoundingClientRect().right + 4, 0.5);
      });

      it('should not show an icon-only button when the cancel button is not the first primary action', async () => {
        el = await fixture(html`
          <sl-dialog>
            <h1 slot="title">Dialog title</h1>
            <sl-button slot="primary-actions">Back</sl-button>
            <sl-button slot="primary-actions" sl-dialog-cancel>Cancel</sl-button>
          </sl-dialog>
        `);
        await el.updateComplete;

        expect(el.renderRoot.querySelector('sl-button.sl-cancel')).not.to.exist;
        expect(getComputedStyle(el.querySelector('[sl-dialog-cancel]')!).display).not.to.equal(
          'none'
        );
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

      it('should show a cancel button as is, without an icon-only button', async () => {
        el.querySelector('sl-button')!.setAttribute('sl-dialog-cancel', '');
        await new Promise(resolve => setTimeout(resolve));
        await el.updateComplete;

        expect(el.renderRoot.querySelector('sl-button.sl-cancel')).not.to.exist;
        expect(getComputedStyle(el.querySelector('sl-button')!).display).not.to.equal('none');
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
