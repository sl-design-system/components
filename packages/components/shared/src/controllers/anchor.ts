import { type ReactiveController, type ReactiveControllerHost } from 'lit';
import {
  type PopoverPosition,
  type PositionPopoverOptions,
  isPopoverOpen,
  positionPopover
} from '../popover.js';

export type AnchorControllerConfig = PositionPopoverOptions;

let nextUniqueId = 0;

// Multiple manual popovers can share a trigger.
const popovers = new WeakMap<Element, Set<HTMLElement>>();

export class AnchorController implements ReactiveController {
  #activeAnchor?: Element;
  #addedDetailsId?: string;
  #cleanup?: () => void;
  #config: AnchorControllerConfig;
  #host: ReactiveControllerHost & HTMLElement;

  /** Keep the original source when ToggleEvent retargets it across shadow roots. */
  #openingSource?: HTMLElement;
  #triggerPressed = false;

  /** The arrow pointing from the popover to the anchor element. */
  arrowElement?: string | HTMLElement;

  /** The padding of the arrow. */
  arrowPadding?: number;

  /** The offset of the popover to its anchor. */
  offset?: number;

  /** The max width of the popover. */
  maxWidth?: number;

  /** The main position of the popover relative to the anchor. */
  position?: PopoverPosition;

  /** The anchor for the current opening, including an explicit popover source. */
  get activeAnchor(): Element | undefined {
    return this.#activeAnchor;
  }

  constructor(host: ReactiveControllerHost & HTMLElement, config: AnchorControllerConfig = {}) {
    this.#config = config;
    this.#host = host;
    host.addController(this);

    this.arrowElement = config.arrowElement;
    this.arrowPadding = config.arrowPadding;
    this.offset = config.offset;
    this.maxWidth = config.maxWidth;
    this.position = config.position;
  }

  hostConnected(): void {
    this.#host.id ||= `${this.#host.localName}-${nextUniqueId++}`;
    this.#link(this.#getAnchorElement());
    this.#syncState(false);
    this.#host.addEventListener('beforetoggle', this.#onBeforeToggle);
    this.#host.addEventListener('toggle', this.#onToggle);
  }

  hostDisconnected(): void {
    this.#host.removeEventListener('toggle', this.#onToggle);
    this.#host.removeEventListener('beforetoggle', this.#onBeforeToggle);
    this.#cleanup?.();
    this.#cleanup = undefined;
    this.#unlink();
  }

  updatePosition(): void {
    if (isPopoverOpen(this.#host)) {
      if (!this.#config.nativePosition) {
        this.#link(this.#getAnchorElement());
        this.#syncState(true);
      }
      this.#position();
    }
  }

  /** Pass the trigger as the implicit CSS anchor for one showPopover or togglePopover call. */
  withSource<T>(source: HTMLElement | undefined, open: (source?: HTMLElement) => T): T {
    const anchor = source ?? this.#getAnchorElement();
    this.#openingSource = anchor instanceof HTMLElement ? anchor : undefined;
    try {
      const result = open(this.#openingSource);
      // Start before the first paint, even if the toggle event is queued for a later frame.
      if (this.#config.nativePosition && !this.#cleanup && isPopoverOpen(this.#host)) {
        this.#position();
      }

      return result;
    } finally {
      this.#openingSource = undefined;
    }
  }

  #onBeforeToggle = (event: ToggleEvent): void => {
    const opening = event.newState === 'open';
    this.#cleanup?.();
    this.#cleanup = undefined;

    if (opening) {
      this.#link(
        this.#config.nativePosition
          ? (this.#openingSource ?? event.source ?? this.#getAnchorElement())
          : this.#getAnchorElement()
      );
      if (this.#config.nativePosition) {
        this.#host.removeAttribute('data-position-fallback');
        // A later listener may cancel the opening, in which case toggle won't fire.
        queueMicrotask(() => this.#syncState(isPopoverOpen(this.#host)));
      } else {
        this.#position();
      }
    }

    this.#syncState(opening);
  };

  #onKeydown = (event: Event): void => {
    // Let a parent menu handle Escape for hovered submenus and restore focus.
    if (
      (event as KeyboardEvent).key === 'Escape' &&
      this.#activeAnchor?.tagName !== 'SL-MENU-ITEM' &&
      isPopoverOpen(this.#host)
    ) {
      event.stopPropagation();
    }
  };

  #onPointerDown = (): void => {
    this.#triggerPressed = isPopoverOpen(this.#host);
  };

  #onToggle = (event: ToggleEvent): void => {
    if (this.#host.tagName === 'SL-TOOLTIP') {
      return;
    }

    // Light dismiss can close a popover immediately before its trigger toggles it back open.
    const open = isPopoverOpen(this.#host),
      toggled = !this.#config.nativePosition || this.#triggerPressed;
    this.#triggerPressed = false;
    if (open && toggled && (event.newState === 'closed' || event.newState === event.oldState)) {
      event.stopPropagation();
      this.#host.hidePopover();
      return;
    }

    // Native activation can finish after the beforetoggle microtask.
    this.#syncState(open);
    // Declarative popovertarget activation bypasses withSource.
    if (open && this.#config.nativePosition && !this.#cleanup) {
      this.#position();
    }
  };

  #position(): void {
    this.#cleanup?.();
    if (this.#activeAnchor) {
      this.#cleanup = positionPopover(this.#host, this.#activeAnchor, {
        ...this.#config,
        arrowElement: this.arrowElement,
        arrowPadding: this.arrowPadding,
        maxWidth: this.maxWidth,
        offset: this.offset,
        position: this.position
      });
    }
  }

  #getAnchorElement(): Element | null {
    const id = this.#host.getAttribute('anchor');
    return (
      this.#host.anchorElement ??
      (id ? (this.#host.getRootNode() as Document | ShadowRoot).getElementById(id) : null)
    );
  }

  #link(anchor: Element | null): void {
    if (this.#activeAnchor === anchor) {
      return;
    }

    this.#unlink();
    if (!anchor) {
      return;
    }

    this.#activeAnchor = anchor;
    anchor.addEventListener('keydown', this.#onKeydown);
    anchor.addEventListener('pointerdown', this.#onPointerDown);
    if (this.#host.tagName === 'SL-TOOLTIP') {
      return;
    }

    const hosts = popovers.get(anchor) ?? new Set<HTMLElement>();
    hosts.add(this.#host);
    popovers.set(anchor, hosts);

    const details: string[] = anchor.getAttribute('aria-details')?.match(/\S+/g) ?? [];
    if (!this.#host.hasAttribute('aria-details') && !details.includes(this.#host.id)) {
      if (!this.#config.nativePosition) {
        anchor.id ||= `sl-anchor-${nextUniqueId++}`;
      }
      this.#addedDetailsId = this.#host.id;
      anchor.setAttribute('aria-details', [...details, this.#host.id].join(' '));
    }
  }

  #syncState(open: boolean): void {
    const anchor = this.#activeAnchor;
    if (!anchor || this.#host.tagName === 'SL-TOOLTIP') {
      return;
    }

    const expanded =
      open ||
      [...(popovers.get(anchor) ?? [])].some(host => host !== this.#host && isPopoverOpen(host));
    anchor.setAttribute('aria-expanded', expanded.toString());

    if (anchor.tagName === 'SL-BUTTON') {
      anchor.toggleAttribute('popover-opened', expanded);
      if (
        open &&
        !this.#config.nativePosition &&
        !this.#host.childElementCount &&
        !this.#host.hasAttribute('no-describedby') &&
        !anchor.ariaDescribedByElements?.length
      ) {
        anchor.setAttribute('aria-describedby', this.#host.id);
      } else if (!open && anchor.getAttribute('aria-describedby') === this.#host.id) {
        anchor.removeAttribute('aria-describedby');
      }
    }
  }

  #unlink(): void {
    const anchor = this.#activeAnchor;
    if (!anchor) {
      return;
    }

    anchor.removeEventListener('keydown', this.#onKeydown);
    anchor.removeEventListener('pointerdown', this.#onPointerDown);
    this.#triggerPressed = false;
    const hosts = popovers.get(anchor);
    if (hosts?.delete(this.#host)) {
      this.#syncState(false);
      if (!hosts.size) {
        popovers.delete(anchor);
        anchor.removeAttribute('aria-expanded');
        anchor.removeAttribute('popover-opened');
      }
    }

    if (this.#addedDetailsId) {
      const details = (anchor.getAttribute('aria-details')?.match(/\S+/g) ?? []).filter(
        id => id !== this.#addedDetailsId
      );
      if (details.length) {
        anchor.setAttribute('aria-details', details.join(' '));
      } else {
        anchor.removeAttribute('aria-details');
      }
      this.#addedDetailsId = undefined;
    }
    this.#activeAnchor = undefined;
  }
}
