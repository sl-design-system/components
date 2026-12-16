import { type ReactiveController, type ReactiveControllerHost } from 'lit';

export type VisualViewportControllerConfig = {
  /**
   * The element that gets the custom properties. Defaults to the host. Pass an element in the
   * shadow root when the host's `style` attribute may be replaced, for example by a framework
   * binding.
   */
  target?(): HTMLElement | null | undefined;
};

/**
 * A controller that follows the part of the page that is visible while it observes.
 *
 * On iOS the on-screen keyboard does not make the page smaller: it covers the bottom of the page,
 * and iOS scrolls the view up to show the focused field. An element that is positioned against the
 * layout viewport, such as a modal dialog, then partly ends up off screen or under the keyboard.
 * Following the visual viewport keeps it within the part of the page you can see.
 *
 * The controller sets two custom properties on the target:
 *
 * - `--_visual-viewport-block-start`: the height of the page above the visible part
 * - `--_visual-viewport-block-end`: the height of the page below the visible part, such as the part
 *   that the on-screen keyboard covers
 *
 * Use them to keep an element in the visible part, for example `inset-block:
 * var(--_visual-viewport-block-start, 0) var(--_visual-viewport-block-end, 0)`.
 *
 * The controller ignores pinch zoom: while zoomed in, it removes the properties. When it stops
 * observing, it keeps the last values, so an element that animates out does not move. The next
 * `observe()` updates them.
 *
 * The controller does not start observing by itself: call `observe()` when the element is shown and
 * `disconnect()` when it is hidden, like a `ResizeObserver`. An element such as a closed dialog
 * usually stays in the DOM, so stopping when the host disconnects is not enough: the listeners
 * would keep running for as long as the hidden element stays on the page. Stopping when the host
 * disconnects only covers an element that is removed while it is shown.
 */
export class VisualViewportController implements ReactiveController {
  #abortController?: AbortController;
  #config?: VisualViewportControllerConfig;
  #host: ReactiveControllerHost & HTMLElement;

  /** Whether the controller is following the visual viewport. */
  get observing(): boolean {
    return !!this.#abortController;
  }

  constructor(host: ReactiveControllerHost & HTMLElement, config?: VisualViewportControllerConfig) {
    this.#config = config;
    this.#host = host;
    this.#host.addController(this);
  }

  hostDisconnected(): void {
    // Only covers removal while observing; the owner calls `disconnect()` when the element is hidden
    this.disconnect();
  }

  /**
   * Start following the visual viewport, and set the custom properties right away.
   *
   * Call this when the element is shown, and `disconnect()` when it is hidden. The controller does
   * not start by itself when the host connects: an element such as a closed dialog is in the DOM
   * without being shown, and should not follow the visual viewport then. Calling it while already
   * observing restarts it without adding the listeners twice. Does nothing in browsers without
   * `window.visualViewport`.
   */
  observe(): void {
    const viewport = window.visualViewport;

    if (!viewport) {
      return;
    }

    // Observing twice should not add the listeners twice
    this.disconnect();
    this.#abortController = new AbortController();

    const { signal } = this.#abortController;

    viewport.addEventListener('resize', this.#onChange, { signal });
    viewport.addEventListener('scroll', this.#onChange, { signal });

    this.#onChange();
  }

  /**
   * Stop following the visual viewport. The custom properties keep their last values.
   *
   * Call this when the element is hidden. Unlike `hostDisconnected()`, it is not tied to the host's
   * lifecycle: a hidden element usually stays in the DOM, and the listeners should not keep
   * running.
   */
  disconnect(): void {
    this.#abortController?.abort();
    this.#abortController = undefined;
  }

  #onChange = (): void => {
    const viewport = window.visualViewport,
      style = (this.#config?.target ? this.#config.target() : this.#host)?.style;

    if (!viewport || !style) {
      return;
    }

    // Follow the keyboard, not pinch zoom
    if (viewport.scale !== 1) {
      style.removeProperty('--_visual-viewport-block-end');
      style.removeProperty('--_visual-viewport-block-start');

      return;
    }

    const { clientHeight } = document.documentElement,
      blockEnd = Math.max(0, clientHeight - viewport.offsetTop - viewport.height);

    style.setProperty('--_visual-viewport-block-end', `${blockEnd}px`);
    style.setProperty('--_visual-viewport-block-start', `${viewport.offsetTop}px`);
  };
}
