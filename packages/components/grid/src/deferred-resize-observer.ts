/**
 * A `ResizeObserver` that delivers its entries in a separate task.
 *
 * The virtualizer resizes its host and repositions its children from within its resize observer
 * callbacks. The browser cannot deliver the resulting notifications in the same frame, so it
 * reports a "ResizeObserver loop completed with undelivered notifications." error. Running the
 * callback outside of the observer delivery prevents that.
 *
 * A task runs right after the current frame, where an animation frame callback would postpone
 * everything that waits for the virtualizer by a frame.
 */
export class DeferredResizeObserver implements ResizeObserver {
  /** The latest entry per target, waiting to be delivered. */
  #entries = new Map<Element, ResizeObserverEntry>();

  /** The pending task, if any. */
  #task?: ReturnType<typeof setTimeout>;

  #observer: ResizeObserver;

  constructor(callback: ResizeObserverCallback) {
    this.#observer = new ResizeObserver(entries => {
      for (const entry of entries) {
        this.#entries.set(entry.target, entry);
      }

      this.#task ??= setTimeout(() => {
        const pending = Array.from(this.#entries.values());

        this.#task = undefined;
        this.#entries.clear();

        if (pending.length > 0) {
          callback(pending, this);
        }
      });
    });
  }

  observe(target: Element, options?: ResizeObserverOptions): void {
    this.#observer.observe(target, options);
  }

  unobserve(target: Element): void {
    this.#observer.unobserve(target);
    this.#entries.delete(target);
  }

  disconnect(): void {
    this.#observer.disconnect();
    this.#entries.clear();

    if (this.#task !== undefined) {
      clearTimeout(this.#task);
      this.#task = undefined;
    }
  }
}
