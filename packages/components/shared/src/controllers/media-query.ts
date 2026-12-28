import { type ReactiveController, type ReactiveControllerHost } from 'lit';

declare global {
  interface GlobalEventHandlersEventMap {
    'sl-media-query-change': SlMediaQueryChangeEvent;
  }
}

export type SlMediaQueryChangeEvent = CustomEvent<{
  desktop: boolean;
  digiboard: boolean;
  mobile: boolean;
  tablet: boolean;
}>;

export type MediaDevice = 'mobile' | 'tablet' | 'desktop' | 'digiboard';

/**
 * A controller that listens for media query changes and updates the host element when the media
 * query matches or no longer matches. When element internals are passed, the matching device is
 * also reflected as a custom state on the host, so its styles can use `:host(:state(mobile))`
 * instead of a media query.
 *
 * The breakpoints are:
 *
 * - `mobile`: `(width <= 600px)`
 * - `tablet`: `(width > 600px) and (width <= 900px)`
 * - `desktop`: `(width > 900px) and (width <= 1200px)`
 * - `digiboard`: `(width > 1200px)`
 *
 * When the viewport crosses a breakpoint, the controller requests an update of the host and
 * dispatches an `sl-media-query-change` event on it. It does not dispatch the event for the initial
 * state.
 *
 * @fires {SlMediaQueryChangeEvent} sl-media-query-change - Fires on the host when the viewport
 *   crosses a breakpoint.
 */
export class MediaQueryController implements ReactiveController {
  /** The host element that this controller is attached to. */
  #host: ReactiveControllerHost & HTMLElement;

  /** Optional element internals that are used to set the custom states. */
  #internals?: ElementInternals;

  /** A map of devices to their corresponding MediaQueryList objects. */
  #mediaQueries: Map<MediaDevice, MediaQueryList> = new Map();

  /** A timeout ID for debouncing media query changes. */
  #timeoutId?: number;

  /** Whether the current device is a desktop device. */
  get desktop(): boolean {
    return this.#mediaQueries.get('desktop')?.matches ?? false;
  }

  /** Whether the current device is a digiboard device. */
  get digiboard(): boolean {
    return this.#mediaQueries.get('digiboard')?.matches ?? false;
  }

  /** Whether the current device is a mobile device. */
  get mobile(): boolean {
    return this.#mediaQueries.get('mobile')?.matches ?? false;
  }

  /** Whether the current device is a tablet device. */
  get tablet(): boolean {
    return this.#mediaQueries.get('tablet')?.matches ?? false;
  }

  constructor(host: ReactiveControllerHost & HTMLElement, internals?: ElementInternals) {
    this.#host = host;
    this.#internals = internals;

    // Set the internals first: on a connected host, addController() calls hostConnected() right away
    this.#host.addController(this);
  }

  hostConnected(): void {
    this.#setup();
    this.#mediaQueries.forEach(mql => mql.addEventListener('change', this.#onChange));

    // Set the initial state; this does not dispatch the sl-media-query-change event
    this.#onChange();
  }

  hostDisconnected(): void {
    this.#mediaQueries.forEach(mql => mql.removeEventListener('change', this.#onChange));

    clearTimeout(this.#timeoutId);
    this.#timeoutId = undefined;
  }

  #onChange = (event?: MediaQueryListEvent): void => {
    clearTimeout(this.#timeoutId);
    this.#timeoutId = undefined;

    if (this.#internals) {
      this.#internals.states[this.mobile ? 'add' : 'delete']('mobile');
      this.#internals.states[this.tablet ? 'add' : 'delete']('tablet');
      this.#internals.states[this.desktop ? 'add' : 'delete']('desktop');
      this.#internals.states[this.digiboard ? 'add' : 'delete']('digiboard');
    }

    // Render right away, so the content matches the custom states the styles use
    this.#host.requestUpdate();

    // Only dispatch the event when this was triggered by an actual change
    if (!event) {
      return;
    }

    // Crossing a breakpoint fires a change event on two media queries; debounce them into one event
    this.#timeoutId = window.setTimeout(() => {
      this.#timeoutId = undefined;
      this.#host.dispatchEvent(
        new CustomEvent<SlMediaQueryChangeEvent['detail']>('sl-media-query-change', {
          detail: {
            desktop: this.desktop,
            digiboard: this.digiboard,
            mobile: this.mobile,
            tablet: this.tablet
          }
        })
      );
    });
  };

  #setup(): void {
    if (this.#mediaQueries.size > 0) {
      return;
    }

    this.#mediaQueries.set('mobile', window.matchMedia('(width <= 600px)'));
    this.#mediaQueries.set('tablet', window.matchMedia('(width > 600px) and (width <= 900px)'));
    this.#mediaQueries.set('desktop', window.matchMedia('(width > 900px) and (width <= 1200px)'));
    this.#mediaQueries.set('digiboard', window.matchMedia('(width > 1200px)'));
  }
}
