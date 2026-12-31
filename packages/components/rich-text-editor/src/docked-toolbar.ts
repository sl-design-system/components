import { type ReactiveController, type ReactiveControllerHost } from 'lit';
import { type EditorView } from 'prosemirror-view';

/** Space kept between the caret and the docked toolbar, in px. */
const CARET_MARGIN = 24;

export interface DockedToolbarConfig {
  /** Returns the toolbar element, once rendered. */
  toolbar(): HTMLElement | null;
  /** Returns the ProseMirror view. */
  view(): EditorView | undefined;
  /** Returns an element that is shown right above the toolbar, such as a list of suggestions. */
  overlay?(): HTMLElement | null;
  /** Returns the element that scrolls the text, if not the page (such as a full-screen dialog). */
  scroller?(): HTMLElement | null | undefined;
}

/**
 * Docks the formatting toolbar above the on-screen keyboard on touch devices.
 *
 * On a coarse pointer the toolbar is only shown while the editor has focus. It is then positioned
 * at the bottom of the visual viewport, which shrinks when the keyboard opens, and follows it on
 * `resize` and `scroll`. The page scrolls so the caret stays {@link CARET_MARGIN} px above the
 * toolbar, until the user scrolls to read something else; the next edit goes back to the caret. On
 * iOS Safari the layout viewport does not shrink with the keyboard, so `position: fixed; bottom: 0`
 * alone would put the toolbar behind it.
 */
export class DockedToolbarController implements ReactiveController {
  #coarse = matchMedia('(pointer: coarse)');

  #config: DockedToolbarConfig;

  #eventController = new AbortController();

  #focused = false;

  /** Whether the page scrolls along with the caret; not after the user has scrolled. */
  #followCaret = true;

  #host: ReactiveControllerHost;

  /** Only there while the toolbar follows the visual viewport. */
  #viewportController?: AbortController;

  /** Whether the toolbar is docked above the keyboard right now. */
  get docked(): boolean {
    return this.touch && this.#focused;
  }

  /** Whether iOS shows its own bar with a Done button above the keyboard. */
  get hasSystemKeyboardBar(): boolean {
    // There is no API for this. iPadOS Safari reports itself as a Mac, so tell it
    // apart by its touch points.
    const ua = navigator.userAgent;

    return /iP(hone|ad|od)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  }

  /** Whether the device has a coarse pointer, such as a phone or tablet. */
  get touch(): boolean {
    return this.#coarse.matches;
  }

  constructor(host: ReactiveControllerHost, config: DockedToolbarConfig) {
    this.#host = host;
    this.#config = config;
    host.addController(this);
  }

  hostConnected(): void {
    if (this.#eventController.signal.aborted) {
      this.#eventController = new AbortController();
    }

    const { signal } = this.#eventController;

    this.#coarse.addEventListener('change', this.#onMediaChange, { signal });
  }

  hostDisconnected(): void {
    this.#eventController.abort();
    this.#stopListening();

    // Not every browser sends a `focusout` event when the focused element is removed.
    this.#focused = false;
  }

  hostUpdated(): void {
    if (this.docked) {
      this.#followCaret = true;
      this.#position();
      this.#keepCaretVisible();
    }
  }

  /** Tells the controller whether the editor has focus. */
  setFocused(focused: boolean): void {
    if (focused === this.#focused) {
      return;
    }

    this.#focused = focused;

    if (this.docked) {
      this.#startListening();
    } else {
      this.#stopListening();
    }

    this.#host.requestUpdate();
  }

  #onMediaChange = (): void => this.#host.requestUpdate();

  #onUserScroll = (): void => {
    this.#followCaret = false;
  };

  #onViewportChange = (): void => {
    this.#position();

    // The browser scrolls as well when the keyboard opens, and may leave the caret behind the toolbar.
    if (this.#followCaret) {
      this.#keepCaretVisible();
    }
  };

  #startListening(): void {
    if (this.#viewportController || !window.visualViewport) {
      return;
    }

    this.#viewportController = new AbortController();

    const { signal } = this.#viewportController;

    window.addEventListener('touchmove', this.#onUserScroll, { passive: true, signal });
    window.addEventListener('wheel', this.#onUserScroll, { passive: true, signal });
    window.visualViewport.addEventListener('resize', this.#onViewportChange, { signal });
    window.visualViewport.addEventListener('scroll', this.#onViewportChange, { signal });
  }

  #stopListening(): void {
    this.#viewportController?.abort();
    this.#viewportController = undefined;
  }

  /** Puts the toolbar at the bottom of the visible area, right above the keyboard. */
  #position(): void {
    const toolbar = this.#config.toolbar(),
      vv = window.visualViewport;

    if (!toolbar || !vv) {
      return;
    }

    toolbar.style.insetBlockStart = `${vv.offsetTop + vv.height}px`;
    toolbar.style.insetInlineStart = `${vv.offsetLeft}px`;
    toolbar.style.inlineSize = `${vv.width}px`;
  }

  /** Scrolls the page so the caret is visible above the toolbar. */
  #keepCaretVisible(): void {
    const toolbar = this.#config.toolbar(),
      view = this.#config.view(),
      vv = window.visualViewport;

    if (!toolbar || !view?.hasFocus() || !vv) {
      return;
    }

    const caret = view.coordsAtPos(view.state.selection.head),
      top = vv.offsetTop + CARET_MARGIN,
      overlay = this.#config.overlay?.()?.offsetHeight ?? 0,
      bottom = vv.offsetTop + vv.height - toolbar.offsetHeight - overlay - CARET_MARGIN;

    const scroller = this.#config.scroller?.() ?? window;

    if (caret.bottom > bottom) {
      scroller.scrollBy(0, caret.bottom - bottom);
    } else if (caret.top < top) {
      scroller.scrollBy(0, caret.top - top);
    }
  }
}
