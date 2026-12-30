import { describe, expect, it } from 'vitest';
import { calculateOverflow } from './calculate-overflow.js';

describe('calculateOverflow', () => {
  it('should show all items when they fit exactly', () => {
    const result = calculateOverflow([50, 50, 50], { availableSize: 170, gap: 10 });

    expect(result).to.deep.equal({ overflowing: false, visible: [true, true, true] });
  });

  it('should not reserve space for the overflow element when all items fit', () => {
    const { visible } = calculateOverflow([50, 50], { availableSize: 100, overflowSize: 40 });

    expect(visible).to.deep.equal([true, true]);
  });

  it('should reserve space for the overflow element when not all items fit', () => {
    // Without the overflow element, 2 items would fit
    const result = calculateOverflow([50, 50, 50], { availableSize: 120, overflowSize: 40 });

    expect(result).to.deep.equal({ overflowing: true, visible: [true, false, false] });
  });

  it('should take the gap between items into account', () => {
    const sizes = [50, 50, 50];

    expect(calculateOverflow(sizes, { availableSize: 110, gap: 10 }).visible).to.deep.equal([
      true,
      true,
      false
    ]);
    expect(calculateOverflow(sizes, { availableSize: 109, gap: 10 }).visible).to.deep.equal([
      true,
      false,
      false
    ]);
  });

  it('should hide items from the start', () => {
    const { visible } = calculateOverflow([10, 50, 50], {
      availableSize: 105,
      collapseFrom: 'start',
      gap: 5
    });

    expect(visible).to.deep.equal([false, true, true]);
  });

  it('should not show a smaller item after an item that does not fit', () => {
    const { visible } = calculateOverflow([50, 100, 10], { availableSize: 80 });

    expect(visible).to.deep.equal([true, false, false]);
  });

  it('should hide all items when none fit', () => {
    const { visible } = calculateOverflow([50, 50], { availableSize: 30, overflowSize: 40 });

    expect(visible).to.deep.equal([false, false]);
  });

  it('should keep the minimum number of items visible when they do not fit', () => {
    const options = { availableSize: 30, minVisible: 1 };

    expect(calculateOverflow([50, 50], options).visible).to.deep.equal([true, false]);
    expect(
      calculateOverflow([50, 50], { ...options, collapseFrom: 'start' }).visible
    ).to.deep.equal([false, true]);
  });

  it('should be overflowing without hidden items when the minimum keeps them all visible', () => {
    const result = calculateOverflow([50], { availableSize: 30, minVisible: 1 });

    expect(result).to.deep.equal({ overflowing: true, visible: [true] });
  });

  it('should allow items to exceed the available size by the tolerance', () => {
    const options = { availableSize: 100, tolerance: 0.5 };

    expect(calculateOverflow([50, 50.5], options).overflowing).to.be.false;
    expect(calculateOverflow([50, 50.6], options).overflowing).to.be.true;
  });

  it('should support an empty list', () => {
    const result = calculateOverflow([], { availableSize: 0, minVisible: 1 });

    expect(result).to.deep.equal({ overflowing: false, visible: [] });
  });
});
