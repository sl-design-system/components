/** The elements that keep the page from scrolling. */
const owners = new Set<HTMLElement>();

/** The inline styles of the page from before it was locked. */
let previous: Array<{ name: string; priority: string; value: string }> = [];

/**
 * Prevent the page from scrolling. It stays locked until every element that locked it has called
 * `unlockScroll()`, so closing one overlay does not release the page while another is still open.
 */
export const lockScroll = (owner: HTMLElement): void => {
  const { style } = document.documentElement;

  if (!owners.size) {
    // Not the shorthand: that is empty when the page only sets one of these
    previous = ['overflow-x', 'overflow-y'].map(name => ({
      name,
      priority: style.getPropertyPriority(name),
      value: style.getPropertyValue(name)
    }));

    style.overflow = 'hidden';
  }

  owners.add(owner);
};

/** Let the page scroll again, unless another element still locks it. */
export const unlockScroll = (owner: HTMLElement): void => {
  if (owners.delete(owner) && !owners.size) {
    const { style } = document.documentElement;

    style.removeProperty('overflow');
    previous.forEach(({ name, priority, value }) => style.setProperty(name, value, priority));
  }
};
