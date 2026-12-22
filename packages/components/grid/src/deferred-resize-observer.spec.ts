import { spy, stub } from 'sinon';
import { describe, expect, it } from 'vitest';
import { DeferredResizeObserver } from './deferred-resize-observer.js';

describe('DeferredResizeObserver', () => {
  it('should skip delivery when the last queued target is unobserved', async () => {
    let deliver!: ResizeObserverCallback;

    const nativeObserver = new ResizeObserver(() => {}),
      nativeConstructor = stub(window, 'ResizeObserver').callsFake(
        (notify: ResizeObserverCallback) => {
          deliver = notify;

          return nativeObserver;
        }
      ),
      callback = spy(),
      target = document.createElement('div'),
      entry: ResizeObserverEntry = {
        borderBoxSize: [],
        contentBoxSize: [],
        contentRect: new DOMRectReadOnly(),
        devicePixelContentBoxSize: [],
        target
      };

    try {
      const observer = new DeferredResizeObserver(callback);

      observer.observe(target);
      deliver([entry], nativeObserver);
      observer.unobserve(target);

      await new Promise(resolve => setTimeout(resolve));

      expect(callback).not.to.have.been.called;
    } finally {
      nativeConstructor.restore();
      nativeObserver.disconnect();
    }
  });
});
