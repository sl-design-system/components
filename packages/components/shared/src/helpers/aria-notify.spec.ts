import { type SinonSpy, type SinonStub, spy, stub } from 'sinon';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ariaNotify } from './aria-notify.js';

describe('ariaNotify', () => {
  let nativeAriaNotify: SinonSpy<Parameters<Document['ariaNotify']>>;

  beforeEach(() => {
    vi.useFakeTimers();
    nativeAriaNotify = spy(document, 'ariaNotify');
  });

  afterEach(() => {
    nativeAriaNotify.restore();
    vi.useRealTimers();
  });

  it('should wait before notifying, so that the message comes after the focused control', () => {
    ariaNotify('Message');

    vi.advanceTimersByTime(149);
    expect(nativeAriaNotify).not.to.have.been.called;

    vi.advanceTimersByTime(1);
    expect(nativeAriaNotify).to.have.been.calledOnce;
  });

  it('should pass on the message without options', () => {
    ariaNotify('Message');
    vi.runAllTimers();

    expect(nativeAriaNotify.firstCall.args).to.deep.equal(['Message']);
  });

  it('should pass on the message with options', () => {
    ariaNotify('Message', { priority: 'high' });
    vi.runAllTimers();

    expect(nativeAriaNotify.firstCall.args).to.deep.equal(['Message', { priority: 'high' }]);
  });

  it('should keep the order of multiple messages', () => {
    ariaNotify('First');
    ariaNotify('Second');
    vi.runAllTimers();

    expect(nativeAriaNotify.getCalls().map(call => call.args[0])).to.deep.equal([
      'First',
      'Second'
    ]);
  });

  it('should decide on the message right before notifying when given a function', () => {
    let message = 'Old';

    ariaNotify(() => message, { priority: 'high' });
    vi.advanceTimersByTime(149);
    message = 'New';
    vi.advanceTimersByTime(1);

    expect(nativeAriaNotify).to.have.been.calledOnce;
    expect(nativeAriaNotify.firstCall.args).to.deep.equal(['New', { priority: 'high' }]);
  });

  it('should not notify when the function returns undefined', () => {
    ariaNotify(() => undefined);
    vi.runAllTimers();

    expect(nativeAriaNotify).not.to.have.been.called;
  });

  it('should not notify when the returned timer is cleared', () => {
    const timer = ariaNotify('Message');

    vi.advanceTimersByTime(149);
    clearTimeout(timer);
    vi.runAllTimers();

    expect(nativeAriaNotify).not.to.have.been.called;
  });

  it('should do nothing when the browser does not support ariaNotify', () => {
    nativeAriaNotify.restore();
    Object.defineProperty(document, 'ariaNotify', { configurable: true, value: undefined });

    try {
      ariaNotify('Message');

      expect(() => vi.runAllTimers()).not.to.throw();
    } finally {
      Reflect.deleteProperty(document, 'ariaNotify');
    }
  });

  describe('modal dialogs', () => {
    let host: HTMLElement, dialog: HTMLDialogElement;

    beforeEach(() => {
      host = document.createElement('div');
      host.attachShadow({ mode: 'open' }).innerHTML = '<dialog><slot></slot></dialog>';
      host.innerHTML = '<button>Button</button>';
      document.body.append(host);

      dialog = host.shadowRoot!.querySelector('dialog')!;
    });

    afterEach(() => host.remove());

    it('should notify from the document when ariaNotify is native', () => {
      const elementAriaNotify = spy(dialog, 'ariaNotify');

      dialog.showModal();
      ariaNotify('Message');
      vi.runAllTimers();

      expect(nativeAriaNotify).to.have.been.calledOnce;
      expect(elementAriaNotify).not.to.have.been.called;
    });

    describe('with a polyfill', () => {
      let polyfill: SinonStub<Parameters<Element['ariaNotify']>>;

      beforeEach(() => {
        polyfill = stub(Element.prototype, 'ariaNotify');
      });

      afterEach(() => polyfill.restore());

      it('should notify from the open modal dialog', () => {
        dialog.showModal();
        host.querySelector('button')!.focus();
        ariaNotify('Message', { priority: 'high' });
        vi.runAllTimers();

        expect(nativeAriaNotify).not.to.have.been.called;
        expect(polyfill).to.have.been.calledOnceWithExactly('Message', { priority: 'high' });
        expect(polyfill.firstCall.thisValue).to.equal(dialog);
      });

      it('should notify from the open modal dialog when it does not have the focus', () => {
        dialog.showModal();
        host.querySelector('button')!.blur();
        dialog.blur();
        ariaNotify('Message');
        vi.runAllTimers();

        expect(polyfill).to.have.been.calledOnce;
        expect(polyfill.firstCall.thisValue).to.equal(dialog);
      });

      it('should notify from the topmost dialog when dialogs are nested', () => {
        const nested = document.createElement('dialog');
        nested.innerHTML = '<button>Nested</button>';
        // Before the other dialog in the document, so that the order does not matter
        document.body.prepend(nested);

        dialog.showModal();
        nested.showModal();
        ariaNotify('Message');
        vi.runAllTimers();
        nested.remove();

        expect(polyfill).to.have.been.calledOnce;
        expect(polyfill.firstCall.thisValue).to.equal(nested);
      });

      it('should notify from the document when there is no open modal dialog', () => {
        dialog.showModal();
        dialog.close();
        ariaNotify('Message');
        vi.runAllTimers();

        expect(nativeAriaNotify).to.have.been.calledOnce;
        expect(polyfill).not.to.have.been.called;
      });
    });
  });
});
