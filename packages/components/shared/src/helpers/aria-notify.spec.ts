import { type SinonSpy, spy } from 'sinon';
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
});
