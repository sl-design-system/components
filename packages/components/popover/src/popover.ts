import { ElementInternalsMixin } from '@sl-design-system/shared/mixins/element-internals.js';
import { type CSSResultGroup, LitElement, type TemplateResult, html } from 'lit';
import { property } from 'lit/decorators.js';
import styles from './popover.css' with { type: 'css' };

declare global {
  interface HTMLElementTagNameMap {
    'sl-popover': Popover;
  }
}

let nextUniqueId = 0;

/** The individual names in an `anchor-name` value. */
const anchorNames = (value?: string): string[] =>
  value && value !== 'none'
    ? value
        .split(',')
        .map(name => name.trim())
        .filter(Boolean)
    : [];

/**
 * What leaves the keys that scroll to the browser when it has the focus. Text fields, radio buttons
 * and the like use those keys themselves, so the user cannot scroll the content from there.
 */
const SCROLLABLE_FROM = 'a[href], button, summary';

/**
 * The open popovers of each anchor. Popovers can share one, and then the last to close is the one
 * that collapses it.
 */
const openPopovers = new WeakMap<HTMLElement, Set<Popover>>();

/**
 * The names from the stylesheet that were copied to the inline `anchor-name` of an anchor, because
 * that overrides them. An anchor that already had inline names is not in here.
 */
const copiedNames = new WeakMap<HTMLElement, string[]>();

/** The keys that scroll the content and that also move the focus in a group of controls. */
const SCROLL_KEYS = ['ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'End', 'Home'];

/**
 * Whether the user can tab to the element, or to anything in it including its shadow DOM, and
 * scroll the content from there.
 */
const canScrollFrom = (element: Element): boolean =>
  // Inert also applies to the shadow DOM, where a selector cannot see it.
  !element.matches('[inert]') &&
  ((element.matches(SCROLLABLE_FROM) &&
    (element as HTMLElement).tabIndex >= 0 &&
    !element.matches(':disabled') &&
    element.checkVisibility({ visibilityProperty: true })) ||
    [...element.children, ...(element.shadowRoot?.children ?? [])].some(canScrollFrom));

/** An element that forwards the ARIA attributes set on it, such as `sl-button`. */
type AriaForwarder = HTMLElement & { getProxyTarget?(): HTMLElement | undefined };

/** The element in the shadow DOM that the given element forwards its ARIA to, if it does. */
const ariaTarget = (element: AriaForwarder): HTMLElement | undefined => {
  const target = element.getProxyTarget?.();

  return target ? (ariaTarget(target) ?? target) : undefined;
};

/**
 * The element itself when it is visible from the given node, and otherwise the component it is
 * inside the shadow DOM of. The same as what the browser does with the `source` of an event.
 */
const retarget = (element: HTMLElement, node: Node): HTMLElement => {
  const root = element.getRootNode();

  if (!(root instanceof ShadowRoot)) {
    return element;
  }

  for (let scope = node.getRootNode(); ; scope = scope.host.getRootNode()) {
    if (scope === root) {
      return element;
    } else if (!(scope instanceof ShadowRoot)) {
      return retarget(root.host as HTMLElement, node);
    }
  }
};

/**
 * A floating overlay that appears on top of other elements.
 *
 * @element sl-popover
 *
 * @slot - Body content for the popover
 *
 * @csspart arrow - The arrow linking the popover to its anchor
 * @csspart container - The container for the slotted content
 * @csspart wrapper - The wrapper around the container and its arrow
 *
 * @cssstate anchored-top - Set when the popover ended up above its anchor.
 * @cssstate anchored-right - Set when the popover ended up to the right of its anchor.
 * @cssstate anchored-bottom - Set when the popover ended up below its anchor.
 * @cssstate anchored-left - Set when the popover ended up to the left of its anchor.
 */
export class Popover extends ElementInternalsMixin(LitElement) {
  /** @internal */
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** Unique to this instance; both the default id and the anchor name are built from it. */
  #uniqueId = nextUniqueId++;

  /** The element the popover is anchored to, when it is open. */
  #anchorElement?: HTMLElement;

  /**
   * The `anchor-name` this popover points at; unique to this popover. It is deliberately not
   * derived from the id, because plenty of valid ids — React's `:r0:`, for one — are not valid
   * custom identifiers.
   */
  #anchorName = `--sl-popover-anchor-${this.#uniqueId}`;

  /** Stylesheet in the light DOM that anchors the arrow to the anchor element. */
  #anchorStyle = document.createElement('style');

  /** Watches the content while the popover is open, since it decides if the user can tab to it. */
  #contentObserver = new MutationObserver(() => this.#onContentChange());

  /** Controller for managing event listeners. */
  #eventController = new AbortController();

  /** Controller for the listeners that only run while the popover is open. */
  #openController?: AbortController;

  /** Whether this popover described its anchor, so only its own reference is removed. */
  #describedAnchor = false;

  /**
   * Whether the anchor is inside the shadow DOM of another component. Its `anchor-name` and id
   * references cannot be used from here then.
   */
  #anchorHidden = false;

  /** The source passed to `showPopover()` or `togglePopover()`, during that call. */
  #openingSource?: HTMLElement;

  /** The element that last opened the popover. */
  #source?: Element;

  /** The inline `position-anchor` the author set, which is overridden while the popover is open. */
  #authorPositionAnchor = '';

  /**
   * When the contents of your popover is too long to be read inline this should be set to true so
   * the user can navigate to the popover content themselves. An invoker command relates the two
   * with `aria-details` either way, regardless of this property. Read more about this in the
   * [accessibility
   * documentation](https://sanomalearning.design/categories/components/popover/accessibility/).
   */
  @property({ type: Boolean, attribute: 'no-describedby' }) noDescribedby?: boolean;

  /**
   * @internal The side of the anchor the popover ended up on. Exposed as an `anchored-<side>`
   * custom state, so the offset and the arrow can be styled from CSS.
   */
  placement?: string;

  override connectedCallback(): void {
    super.connectedCallback();

    this.id ||= `sl-popover-${this.#uniqueId}`;

    if (!this.hasAttribute('popover')) {
      this.setAttribute('popover', '');
    }

    /**
     * The arrow is anchored to the anchor element, but it lives in the shadow DOM, where the
     * `anchor-name` of an element in the light DOM cannot be seen. A stylesheet in the light DOM is
     * in the same tree as the anchor, so there the name does resolve. When the popover opens it is
     * filled with a rule pointing the arrow at that name:
     *
     * #sl-popover-0::part(arrow) { position-anchor: --sl-popover-anchor-0; }
     *
     * Both names are unique to this popover, so several popovers on a page do not interfere with
     * each other.
     *
     * This is a workaround until support for `position-anchor: match-parent` is added to browsers.
     */
    this.#attachAnchorStyle();

    if (this.#eventController.signal.aborted) {
      this.#eventController = new AbortController();
    }

    const { signal } = this.#eventController;

    this.addEventListener('beforetoggle', this.#onBeforeToggle, { signal });
    this.addEventListener('keydown', this.#onKeydown, { signal });
    this.addEventListener('toggle', this.#onToggle, { signal });
  }

  override disconnectedCallback(): void {
    this.#eventController.abort();
    this.#cleanup();

    super.disconnectedCallback();
  }

  override render(): TemplateResult {
    return html`
      <div part="wrapper">
        <div part="container">
          <slot @slotchange=${this.#onSlotchange}></slot>
        </div>
        <div aria-hidden="true" part="arrow">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20">
            <path d="M0 20 20 20 10 10Z" paint-order="stroke" />
          </svg>
        </div>
      </div>
    `;
  }

  override showPopover(options?: ShowPopoverOptions): void {
    this.#openingSource = options?.source;

    try {
      super.showPopover(options);
    } finally {
      this.#openingSource = undefined;
    }
  }

  override togglePopover(options?: TogglePopoverOptions | boolean): boolean {
    const { force, source } = typeof options === 'object' ? options : { force: options };

    // Browsers that only support a boolean here take any object for `true`, so those only get one
    // when the popover has to open.
    if (force === false || this.matches(':popover-open')) {
      return super.togglePopover(force);
    }

    this.#openingSource = source;

    try {
      return super.togglePopover(options);
    } finally {
      this.#openingSource = undefined;
    }
  }

  /**
   * The event has the component as its source when the actual one is in the shadow DOM of that
   * component, so the one that was passed is preferred.
   */
  #onBeforeToggle = (event: ToggleEvent): void => {
    if (event.newState === 'open') {
      this.#source = this.#openingSource ?? event.source ?? undefined;
    }
  };

  /** The focus can stay on the anchor, and then Escape must only close the popover as well. */
  #onAnchorKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      event.stopPropagation();
    }
  };

  #onKeydown = (event: KeyboardEvent): void => {
    /**
     * Keys that do something in the popover must not also do something in what it is in. Escape
     * would close a parent container, such as a dialog, and the keys that scroll the content would
     * move the focus in a group, such as the radio group an infotip is in.
     */
    if (event.key === 'Escape' || SCROLL_KEYS.includes(event.key)) {
      event.stopPropagation();
    }
  };

  #onToggle = (event: ToggleEvent): void => {
    /**
     * Whatever was set up the last time the popover opened is undone first, so reopening it from a
     * different anchor cannot leave the previous one behind.
     */
    this.#cleanup();

    if (event.newState !== 'open') {
      return;
    }

    /**
     * The popover anchors itself to the element that invoked it; opened without one it stays
     * unanchored.
     */
    if (this.#source instanceof HTMLElement) {
      this.#anchorElement = this.#source;
      this.#linkAnchor(this.#source);
    }

    this.#openController = new AbortController();

    const { signal } = this.#openController;

    /**
     * CSS decides which side the popover ends up on, so the only thing left to do in JS is read
     * that back for the arrow. The result changes when the anchor moves or when one of the two
     * changes size, so this is refreshed when that happens rather than on every frame.
     */
    this.#updatePlacement();
    document.addEventListener('scroll', this.#updatePlacement, {
      capture: true,
      passive: true,
      signal
    });
    window.addEventListener('resize', this.#updatePlacement, { passive: true, signal });

    this.#observeContent();
    this.#updateScrollable();

    const observer = new ResizeObserver(() => {
      this.#updatePlacement();
      this.#updateScrollable();
    });

    observer.observe(this);

    if (this.#anchorElement) {
      this.#anchorElement.addEventListener('keydown', this.#onAnchorKeydown, { signal });
      observer.observe(this.#anchorElement);
      this.#observeAnchorPosition(this.#anchorElement, signal);
    }

    signal.addEventListener('abort', () => observer.disconnect(), { once: true });
  };

  /**
   * Refreshes the placement when the anchor moves without a scroll or resize event that says so:
   * when the layout around it changes, or when something scrolls in a shadow root.
   *
   * No observer reports the position of an element. But when the area an `IntersectionObserver`
   * looks at is shrunk to exactly the anchor, any move makes the anchor stick out of it. After each
   * move the area is laid around the new position.
   */
  #observeAnchorPosition(anchor: HTMLElement, signal: AbortSignal): void {
    let observer: IntersectionObserver | undefined;

    const observe = () => {
      observer?.disconnect();

      const { clientHeight, clientWidth } = document.documentElement,
        { bottom, left, right, top } = anchor.getBoundingClientRect(),
        margins = [top, clientWidth - right, clientHeight - bottom, left];

      observer = new IntersectionObserver(
        () => {
          const rect = anchor.getBoundingClientRect();

          // The observer also reports once when it starts, and then the anchor usually did not move.
          if (rect.top !== top || rect.left !== left) {
            this.#updatePlacement();
            observe();
          }
        },
        {
          root: document,
          rootMargin: margins.map(margin => `${-Math.floor(margin)}px`).join(' '),
          // An anchor that is partly clipped is never fully in the area, so every step counts.
          threshold: Array.from({ length: 101 }, (_, i) => i / 100)
        }
      );
      observer.observe(anchor);
    };

    observe();

    // The area is relative to the edges of the viewport.
    window.addEventListener('resize', observe, { passive: true, signal });
    signal.addEventListener('abort', () => observer?.disconnect(), { once: true });
  }

  /** Content set with `textContent` or `replaceChildren()` takes the stylesheet away with it. */
  #attachAnchorStyle(): void {
    if (this.#anchorStyle.parentElement !== this) {
      this.append(this.#anchorStyle);
    }
  }

  /**
   * Points the popover, its arrow and the accessibility tree at the element that invoked it.
   * `anchor-name` is a list, so a name that is already there — from a stylesheet, or from another
   * popover on the same anchor — is kept and this popover's name is appended to it.
   */
  #linkAnchor(anchor: HTMLElement): void {
    this.#anchorHidden = retarget(anchor, this) !== anchor;
    this.#authorPositionAnchor = this.style.positionAnchor;

    if (this.#anchorHidden) {
      // The source is also the implicit anchor, which does work across shadow DOM.
      this.style.positionAnchor = 'auto';
    } else {
      const names = anchorNames(getComputedStyle(anchor).anchorName);

      if (!anchor.style.anchorName) {
        copiedNames.set(anchor, names);
      }

      anchor.style.anchorName = [...names, this.#anchorName].join(', ');
      this.style.positionAnchor = this.#anchorName;
      this.#anchorStyle.textContent = `#${CSS.escape(this.id)}::part(arrow) { position-anchor: ${this.#anchorName}; }`;
    }

    /**
     * Content that is more than a bit of text is not read out as a description; the user navigates
     * to the popover to read it instead. The stylesheet that anchors the arrow does not count.
     */
    const isPlainText = !Array.from(this.childNodes).some(
      node => node.nodeType === Node.ELEMENT_NODE && node !== this.#anchorStyle
    );

    /**
     * `aria-details` is not set here: an invoker command gives the button that implicitly.
     *
     * An element that forwards ARIA into its shadow DOM — `sl-button` does — moves the attribute
     * off itself, replacing what the author set before. There the popover is added to the
     * references of the element inside instead, so it can also be taken out again on its own.
     */
    this.#describedAnchor =
      isPlainText &&
      !this.noDescribedby &&
      !anchor.hasAttribute('aria-describedby') &&
      !anchor.ariaDescribedByElements?.length;

    if (this.#describedAnchor) {
      const target = ariaTarget(anchor) ?? (this.#anchorHidden ? anchor : undefined);

      if (target) {
        target.ariaDescribedByElements = [...(target.ariaDescribedByElements ?? []), this];
      } else {
        anchor.setAttribute('aria-describedby', this.id);
      }
    }

    // Firefox only derives the expanded state from `popovertarget`, not from an invoker command.
    anchor.setAttribute('aria-expanded', 'true');

    openPopovers.set(anchor, (openPopovers.get(anchor) ?? new Set()).add(this));
  }

  #cleanup(): void {
    this.#openController?.abort();
    this.#openController = undefined;
    this.#contentObserver.disconnect();

    if (this.#anchorElement) {
      if (!this.#anchorHidden) {
        this.#removeAnchorName(this.#anchorElement);
      }

      if (this.#describedAnchor) {
        this.#undescribe(this.#anchorElement);
      }

      const others = openPopovers.get(this.#anchorElement);
      others?.delete(this);

      if (!others?.size) {
        this.#anchorElement.setAttribute('aria-expanded', 'false');
      }
    }

    // Only what this popover set is undone; a `position-anchor` the author wrote inline comes back.
    if (this.style.positionAnchor === (this.#anchorHidden ? 'auto' : this.#anchorName)) {
      this.style.positionAnchor = this.#authorPositionAnchor;
    }

    this.#authorPositionAnchor = '';

    this.#anchorElement = undefined;
    this.#anchorHidden = false;
    this.#describedAnchor = false;
    this.renderRoot?.querySelector('[part="arrow"]')?.removeAttribute('style');

    this.#setPlacement(undefined);
  }

  /**
   * Takes this popover's name back off its anchor, or reopening it from an earlier element would
   * leave it anchored to the previous one. Names the consumer or another popover set inline stay.
   * The ones that were copied from the stylesheet are read from it again, as they may have changed,
   * and are only needed inline as long as there are other names.
   */
  #removeAnchorName(anchor: HTMLElement): void {
    const copied = copiedNames.get(anchor),
      names = anchorNames(anchor.style.anchorName).filter(
        name => name !== this.#anchorName && !copied?.includes(name)
      );

    anchor.style.removeProperty('anchor-name');

    if (!names.length) {
      copiedNames.delete(anchor);
      return;
    }

    if (copied) {
      const current = anchorNames(getComputedStyle(anchor).anchorName);

      copiedNames.set(anchor, current);
      names.unshift(...current.filter(name => !names.includes(name)));
    }

    anchor.style.anchorName = names.join(', ');
  }

  /** Removes this popover from the description of its anchor, and leaves any other in place. */
  #undescribe(anchor: HTMLElement): void {
    const target = ariaTarget(anchor) ?? (this.#anchorHidden ? anchor : undefined);

    if (target) {
      const others = (target.ariaDescribedByElements ?? []).filter(element => element !== this);

      target.ariaDescribedByElements = others.length ? others : null;
      return;
    }

    const ids = anchor.getAttribute('aria-describedby')?.split(/\s+/) ?? [];

    if (ids.includes(this.id)) {
      const others = ids.filter(id => id !== this.id);

      if (others.length) {
        anchor.setAttribute('aria-describedby', others.join(' '));
      } else {
        anchor.removeAttribute('aria-describedby');
      }
    }
  }

  #updatePlacement = (): void => {
    if (!this.#anchorElement || !this.matches(':popover-open')) {
      return;
    }

    /**
     * Reflecting the placement changes the margin on the side facing the anchor, which near a
     * viewport edge can be enough for the browser to pick a different fallback. So the side is
     * measured, applied, and measured once more to confirm it stuck.
     */
    for (let i = 0; i < 2; i++) {
      const anchor = this.#anchorElement.getBoundingClientRect(),
        popover = this.getBoundingClientRect();

      /**
       * The distance between the two boxes on each side, negative when they overlap. When there is
       * not enough room the popover is pushed onto its anchor, so it cannot be assumed to clear it
       * completely; the side it is the furthest onto wins instead. On a tie the order below
       * decides, which keeps the default side for a popover that covers its anchor entirely.
       */
      const distances: Record<string, number> = {
        bottom: popover.top - anchor.bottom,
        top: anchor.top - popover.bottom,
        left: anchor.left - popover.right,
        right: popover.left - anchor.right
      };

      const placement = Object.keys(distances).reduce((furthest, side) =>
        distances[side] > distances[furthest] ? side : furthest
      );

      if (placement === this.placement) {
        break;
      }

      this.#setPlacement(placement);
    }

    if (this.#anchorHidden) {
      this.#positionArrow(this.#anchorElement);
    }
  };

  /**
   * CSS positions the arrow, except when the name of the anchor cannot be seen from here. Then it
   * is placed on the edge of the popover, so it stays attached when the browser moves that.
   */
  #positionArrow(anchorElement: HTMLElement): void {
    const anchor = anchorElement.getBoundingClientRect(),
      popover = this.getBoundingClientRect(),
      edge = 'calc(100% - var(--sl-size-borderWidth-default))',
      center = (px: number) => `calc(${px}px - var(--_arrow-size) / 2)`,
      x = center(anchor.left + anchor.width / 2 - popover.left),
      y = center(anchor.top + anchor.height / 2 - popover.top);

    const insets: Record<string, string> = {
      top: `${edge} auto auto ${x}`,
      right: `${y} ${edge} auto auto`,
      bottom: `auto auto ${edge} ${x}`,
      left: `${y} auto auto ${edge}`
    };

    const arrow = this.renderRoot.querySelector<HTMLElement>('[part="arrow"]');

    if (arrow && this.placement) {
      arrow.style.position = 'absolute';
      arrow.style.inset = insets[this.placement];
    }
  }

  #onSlotchange = (): void => {
    this.#attachAnchorStyle();
    this.#observeContent();
    this.#onContentChange();
  };

  /** Components that just changed still have to render before it is known if they can be focused. */
  #onContentChange(): void {
    requestAnimationFrame(this.#updateScrollable);
  }

  /**
   * Observes the slotted elements rather than the popover itself, because they are not always its
   * descendants: an infotip slots its own content into the popover in its shadow DOM.
   */
  #observeContent(): void {
    this.#contentObserver.disconnect();

    if (!this.matches(':popover-open')) {
      return;
    }

    for (const element of this.#slottedElements()) {
      this.#contentObserver.observe(element, {
        attributes: true,
        characterData: true,
        childList: true,
        subtree: true
      });
    }
  }

  #slottedElements(): Element[] {
    return this.renderRoot.querySelector('slot')?.assignedElements({ flatten: true }) ?? [];
  }

  /**
   * Content that scrolls has to be reachable with the keyboard. Safari, unlike the other browsers,
   * does not let the user tab to a scroll container, so it is made focusable here. That is not
   * needed when there is a button or link in the popover to tab to, because the arrow keys scroll
   * the content from there.
   */
  #updateScrollable = (): void => {
    const container = this.renderRoot.querySelector<HTMLElement>('[part="container"]');

    if (!container || !this.matches(':popover-open')) {
      return;
    }

    const scrollable =
      (container.scrollHeight > container.clientHeight ||
        container.scrollWidth > container.clientWidth) &&
      !this.#slottedElements().some(canScrollFrom);

    if (scrollable) {
      container.tabIndex = 0;
      container.role = 'group';
      container.ariaLabelledByElements = this.#anchorElement
        ? [retarget(this.#anchorElement, this)]
        : null;
    } else if (!container.matches(':focus')) {
      // Taking the tab stop away from under the user would make them lose their place.
      container.removeAttribute('tabindex');
      container.removeAttribute('role');
      container.ariaLabelledByElements = null;
    }
  };

  /** Records the placement and reflects it as the only `anchored-<side>` custom state. */
  #setPlacement(placement?: string): void {
    if (this.placement === placement) {
      return;
    }

    this.placement = placement;

    for (const side of ['top', 'right', 'bottom', 'left']) {
      this.elementInternals.states.delete(`anchored-${side}`);
    }

    if (placement) {
      this.elementInternals.states.add(`anchored-${placement}`);
    }
  }
}
