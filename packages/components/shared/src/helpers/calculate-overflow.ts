export interface CalculateOverflowOptions {
  /** The size available for the items, including the overflow element when there is one. */
  availableSize: number;

  /**
   * The side from which items are hidden when they don't all fit.
   *
   * @default 'end'
   */
  collapseFrom?: 'start' | 'end';

  /**
   * The gap between the items.
   *
   * @default 0
   */
  gap?: number;

  /**
   * The minimum number of items that stay visible, even when they don't fit.
   *
   * @default 0
   */
  minVisible?: number;

  /**
   * The size of the element that is shown when items are hidden, such as a menu button or a
   * counter. This includes the space between that element and the items.
   *
   * @default 0
   */
  overflowSize?: number;

  /**
   * How much larger than the available size the items may be, to account for sub-pixel rounding.
   *
   * @default 0
   */
  tolerance?: number;
}

export interface OverflowResult {
  /**
   * Whether the items don't all fit in the available size. This can be `true` without any hidden
   * items, when `minVisible` keeps them visible.
   */
  overflowing: boolean;

  /** Whether each item is visible, in the same order as the sizes. */
  visible: boolean[];
}

/**
 * Calculates which items fit in the available size, reserving space for an overflow element when
 * they don't all fit.
 *
 * This only does the math; the caller measures the items and applies the result.
 */
export function calculateOverflow(
  sizes: number[],
  {
    availableSize,
    collapseFrom = 'end',
    gap = 0,
    minVisible = 0,
    overflowSize = 0,
    tolerance = 0
  }: CalculateOverflowOptions
): OverflowResult {
  // Start with the item that should be hidden last
  const ordered = collapseFrom === 'end' ? sizes : sizes.toReversed(),
    overflowing = countFitting(ordered, availableSize + tolerance, gap) < sizes.length;

  if (!overflowing) {
    return { overflowing, visible: sizes.map(() => true) };
  }

  const count = Math.max(
    countFitting(ordered, availableSize - overflowSize + tolerance, gap),
    minVisible
  );

  return {
    overflowing,
    visible: sizes.map((_, index) =>
      collapseFrom === 'end' ? index < count : index >= sizes.length - count
    )
  };
}

/** Returns how many items fit, counting from the first one. */
function countFitting(sizes: number[], availableSize: number, gap: number): number {
  let usedSize = 0;

  for (let i = 0; i < sizes.length; i++) {
    usedSize += sizes[i] + (i > 0 ? gap : 0);

    if (usedSize > availableSize) {
      return i;
    }
  }

  return sizes.length;
}
