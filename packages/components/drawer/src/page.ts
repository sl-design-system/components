/**
 * What open drawers do to the rest of the page. This is shared, so that closing one drawer does not
 * release the page while another one still needs it.
 */

/** The drawers that block the page, in the order they opened. Only the last one is interactive. */
const blockers: HTMLElement[] = [];

/** The elements made inert here, so not the ones that already were. */
const inertElements = new Set<HTMLElement>();

/** The drawers that lock scrolling. */
const scrollLocks = new Set<HTMLElement>();

let observer: MutationObserver | undefined,
  previousOverflow = '';

/** The elements and shadow roots around the drawer as it is rendered, so including slots. */
const getAncestors = (drawer: HTMLElement): Array<Element | ShadowRoot> => {
  const ancestors: Array<Element | ShadowRoot> = [];

  let node: Node | null = drawer;
  while (node) {
    if (node instanceof ShadowRoot) {
      node = node.host;
    } else {
      node = (node instanceof Element && node.assignedSlot) || node.parentNode;
    }

    if (node instanceof Element || node instanceof ShadowRoot) {
      ancestors.push(node);
    }
  }

  return ancestors;
};

const updateInert = (): void => {
  const drawer = blockers.at(-1),
    ancestors = drawer ? getAncestors(drawer) : [],
    outside = new Set(
      ancestors
        .flatMap(ancestor => Array.from(ancestor.children))
        .filter(child => child instanceof HTMLElement)
        .filter(child => child !== drawer && !ancestors.includes(child))
    );

  inertElements.forEach(element => {
    if (!outside.has(element)) {
      element.inert = false;
      inertElements.delete(element);
    }
  });

  outside.forEach(element => {
    if (!element.inert) {
      element.inert = true;
      inertElements.add(element);
    }
  });

  // Elements can be added to the page while the drawer is open
  observer?.disconnect();

  if (ancestors.length) {
    observer ??= new MutationObserver(updateInert);
    ancestors.forEach(ancestor => observer?.observe(ancestor, { childList: true }));
  }
};

/** Make everything outside the drawer inert, also outside the shadow roots it is in. */
export const blockPage = (drawer: HTMLElement, block: boolean): void => {
  const index = blockers.indexOf(drawer);

  if (block === index >= 0) {
    return;
  } else if (block) {
    blockers.push(drawer);
  } else {
    blockers.splice(index, 1);
  }

  updateInert();
};

/** Prevent the page from scrolling, until the last drawer that asked for it lets go. */
export const lockScroll = (drawer: HTMLElement, lock: boolean): void => {
  const { style } = document.documentElement,
    { size } = scrollLocks;

  if (lock) {
    scrollLocks.add(drawer);
  } else {
    scrollLocks.delete(drawer);
  }

  if (!size && scrollLocks.size) {
    previousOverflow = style.overflow;
    style.overflow = 'hidden';
  } else if (size && !scrollLocks.size) {
    style.overflow = previousOverflow;
  }
};
