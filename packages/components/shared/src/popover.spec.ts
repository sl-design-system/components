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

  it('should convert the physical x coordinate to a logical inset in RTL', async () => {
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
});
