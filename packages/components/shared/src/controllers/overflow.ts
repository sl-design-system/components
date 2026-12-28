import { type ReactiveController, type ReactiveElement } from 'lit';
import {
  type CalculateOverflowOptions,
  type OverflowResult,
  calculateOverflow
} from '../helpers/calculate-overflow.js';

export interface OverflowState extends OverflowResult {
  /** The size that is available for the items and the overflow element. */
  availableSize: number;

  /** The gap between the items. */
  gap: number;

  /** The size reserved for the overflow element, including the space next to it. */
  overflowSize: number;

  /** The natural size of each item. */
  sizes: number[];
}

export interface OverflowControllerConfig extends Pick<
  CalculateOverflowOptions,
  'collapseFrom' | 'minVisible' | 'tolerance'
> {
  /**
   * Wait for the next frame when the host or its parent resizes, instead of updating right away.
   *
   * Updating right away avoids showing items that don't fit for a single frame. But when hiding
   * items changes the size of the host itself, it also causes "ResizeObserver loop completed with
   * undelivered notifications" errors. Set this for a host that is usually sized by its items.
   */
  defer?: boolean;

  /** Shows or hides the items, and the overflow element, based on what fits. */
  apply(state: OverflowState): void;

  /** Returns the size available for the items. Called while all items are shown. */
  availableSize(): number;

  /** Whether the controller is active. Defaults to always. */
  enabled?(): boolean;

  /** The element that determines the gap between the items. Defaults to the host. */
  gapElement?(): Element | null | undefined;

  /** The items that may be hidden. */
  items(): HTMLElement[];

  /** The element that is shown when items are hidden; provide it if its size can change. */
  overflowElement?(): Element | null | undefined;

  /**
   * Returns the size to reserve when items are hidden, including the space next to the overflow
   * element. Called while all items are shown.
   */
  overflowSize(gap: number): number;

  /** Shows all items at their natural size, so they can be measured. */
  reveal(): void;
}

/**
 * A controller that determines which items fit in the available space, and updates that when the
 * size of the host, its parent, the items or the overflow element changes.
 *
 * With every update, it shows all items, measures them, calculates what fits and then lets the host
 * apply the result. This all happens before the browser paints. Because it always measures the
 * natural size of the items, the result never depends on which items were hidden before.
 *
 * The host decides how to hide the items and what to show instead, such as a menu or a counter.
 * Call `update()` when the items change.
 */
export class OverflowController implements ReactiveController {
  #config: OverflowControllerConfig;
  #frame?: number;
  #host: ReactiveElement;

  /** The elements being observed. */
  #observed = new Set<Element>();

  #observer = new ResizeObserver(entries => this.#onResize(entries));

  /** The last known inline size of each observed element, used to ignore irrelevant changes. */
  #sizes = new WeakMap<Element, number>();

  constructor(host: ReactiveElement, config: OverflowControllerConfig) {
    this.#config = config;
    this.#host = host;
    this.#host.addController(this);
  }

  hostConnected(): void {
    if (this.#host.hasUpdated) {
      this.#syncObservations();
    }
  }

  hostDisconnected(): void {
    this.#observer.disconnect();
    this.#observed.clear();
    this.#sizes = new WeakMap();

    if (this.#frame !== undefined) {
      cancelAnimationFrame(this.#frame);
      this.#frame = undefined;
    }
  }

  hostUpdated(): void {
    // Observing an element also triggers the first update
    this.#syncObservations();
  }

  /** Updates which items are visible in the next frame. Multiple calls result in a single update. */
  schedule(): void {
    this.#frame ??= requestAnimationFrame(() => {
      this.#frame = undefined;
      this.update();
    });
  }

  /** Measures the items and updates which of them are visible. */
  update(): void {
    // The host may need its rendered elements to measure; observing them triggers the first update.
    if (!this.#host.hasUpdated) {
      return;
    }

    this.#syncObservations();

    // Without a layout there is nothing to measure; the observer triggers an update when there is.
    if (!this.#observed.size || this.#host.getClientRects().length === 0) {
      return;
    }

    const { collapseFrom, minVisible, tolerance } = this.#config,
      items = this.#config.items();

    this.#config.reveal();

    const gapElement = this.#config.gapElement?.() ?? this.#host,
      gap = parseFloat(getComputedStyle(gapElement).columnGap) || 0,
      availableSize = this.#config.availableSize(),
      sizes = items.map(item => item.getBoundingClientRect().width),
      overflowSize = this.#config.overflowSize(gap);

    items.forEach((item, index) => this.#sizes.set(item, sizes[index]));

    const result = calculateOverflow(sizes, {
      availableSize,
      collapseFrom,
      gap,
      minVisible,
      overflowSize,
      tolerance
    });

    this.#config.apply({ ...result, availableSize, gap, overflowSize, sizes });
  }

  #onResize(entries: ResizeObserverEntry[]): void {
    let containerResized = false,
      itemResized = false;

    for (const { borderBoxSize, contentBoxSize, target } of entries) {
      const isContainer = this.#isContainer(target),
        size = (isContainer ? contentBoxSize : borderBoxSize)[0].inlineSize;

      // Hiding an element may resize it to 0, and showing it again restores its original size.
      if (size === this.#sizes.get(target) || (!isContainer && size === 0)) {
        continue;
      }

      this.#sizes.set(target, size);

      if (isContainer) {
        containerResized = true;
      } else {
        itemResized = true;
      }
    }

    if (containerResized && !this.#config.defer) {
      this.update();
    } else if (containerResized || itemResized) {
      this.schedule();
    }
  }

  #isContainer(element: Element): boolean {
    return element === this.#host || element === this.#host.parentElement;
  }

  /** Observe only the elements that currently affect the result. */
  #syncObservations(): void {
    const elements = new Set<Element>();

    if (this.#host.isConnected && (this.#config.enabled?.() ?? true)) {
      [
        this.#host,
        this.#host.parentElement,
        this.#config.overflowElement?.(),
        ...this.#config.items()
      ].forEach(element => element && elements.add(element));
    }

    for (const element of this.#observed) {
      if (!elements.has(element)) {
        this.#observer.unobserve(element);
        this.#sizes.delete(element);
      }
    }

    for (const element of elements) {
      if (!this.#observed.has(element)) {
        this.#observer.observe(element, {
          box: this.#isContainer(element) ? 'content-box' : 'border-box'
        });
      }
    }

    this.#observed = elements;
  }
}
