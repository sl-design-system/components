import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { positionPopover } from './popover.js';

describe('positionPopover', () => {
  let anchor: HTMLButtonElement, popover: HTMLDivElement;

  beforeEach(() => {
    anchor = document.createElement('button');
    popover = document.createElement('div');
    popover.style.cssText = 'position: fixed; width: 100px; height: 100px';

    document.body.append(anchor, popover);
  });

  afterEach(() => {
    anchor.remove();
    popover.remove();
  });

  it('should not apply a pending positioning result after cleanup', async () => {
    anchor.style.cssText = 'position: fixed; top: 100px; left: 100px';

    const cleanup = positionPopover(popover, anchor, { position: 'right', viewportMargin: 8 });

    cleanup();

    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    expect(popover).not.to.have.attribute('actual-placement');
    expect(popover.style.maxBlockSize).to.equal('');
    expect(popover.style.maxInlineSize).to.equal('');
    expect(popover.style.minBlockSize).to.equal('');
  });

  it('should align the right edges of the popover and anchor in RTL', async () => {
    anchor.style.cssText = 'position: fixed; top: 100px; right: 8px';
    popover.dir = 'rtl';

    const cleanup = positionPopover(popover, anchor, {
      position: 'bottom-start',
      viewportMargin: 8
    });

    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

    expect(
      document.documentElement.clientWidth - popover.getBoundingClientRect().right
    ).to.be.closeTo(8, 1);

    cleanup();
  });

  async function checkTransformedContainer(topLayer: boolean) {
    const container = document.createElement('div');

    container.dir = 'rtl';
    container.style.cssText =
      'position: absolute; inset: 0 auto auto 0; width: 400px; height: 400px; transform: translate(100px, 50px)';
    anchor.style.cssText = 'position: absolute; left: 200px; top: 80px; width: 50px; height: 30px';
    popover.style.insetInlineStart = '20px';
    popover.style.insetBlockEnd = '10px';
    popover.style.margin = '0';
    container.append(anchor, popover);
    document.body.append(container);

    if (topLayer) {
      popover.popover = 'manual';
      popover.showPopover();
    }

    const cleanup = positionPopover(popover, anchor, { position: 'bottom-start' });

    try {
      await expect.poll(() => popover.getAttribute('actual-placement')).to.equal('bottom-start');

      const anchorRect = anchor.getBoundingClientRect(),
        popoverRect = popover.getBoundingClientRect();

      expect(popoverRect.right).to.be.closeTo(anchorRect.right, 1);
      expect(popoverRect.top).to.be.closeTo(anchorRect.bottom, 1);
    } finally {
      cleanup();
      container.remove();
    }
  }

  it('should position an RTL overlay relative to its transformed containing block', () =>
    checkTransformedContainer(false));

  it('should position an RTL top-layer popover above a transformed container', () =>
    checkTransformedContainer(true));
});
