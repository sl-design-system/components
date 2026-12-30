import { type Grid } from './grid.js';

/**
 * Keeps the header and body of the grid at the same horizontal scroll position, and exposes whether
 * there is anything to scroll to: for the custom scrollbar and for styling the edges of the grid.
 */
export class GridScrollSync {
  #grid: Grid;

  /** Called every time the scroll position may have changed. */
  #onUpdate: () => void;

  /** Prevents recursive syncing between the header and body. */
  #syncing = false;

  constructor(grid: Grid, onUpdate: () => void) {
    this.#grid = grid;
    this.#onUpdate = onUpdate;
  }

  /** Updates the scroll state of the grid, and moves the header along with the body. */
  update(): void {
    const { tbody, thead } = this.#grid,
      { offsetWidth, scrollLeft, scrollWidth } = tbody,
      scrollable = scrollWidth > offsetWidth;

    this.#grid.scrollbar = scrollable;
    this.#sync(tbody, thead);
    this.#onUpdate();

    this.#grid.toggleAttribute('scrollable', scrollable);
    this.#grid.toggleAttribute('scrollable-start', scrollable && scrollLeft > 0);
    this.#grid.toggleAttribute(
      'scrollable-end',
      scrollable && Math.round(scrollLeft) < scrollWidth - offsetWidth
    );
  }

  onBodyScroll = (): void => this.update();

  onHeaderScroll = (): void => {
    const { tbody, thead } = this.#grid;

    if (thead.scrollLeft !== tbody.scrollLeft) {
      this.#sync(thead, tbody);
      this.update();
    }
  };

  #sync(source: HTMLElement, target: HTMLElement): void {
    if (this.#syncing || target.scrollLeft === source.scrollLeft) {
      return;
    }

    this.#syncing = true;
    target.scrollLeft = source.scrollLeft;
    this.#syncing = false;
  }
}
