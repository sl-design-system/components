import { autoUpdate, computePosition, flip, offset, shift } from '@floating-ui/dom';
import {
  type EventEmitter,
  EventsController,
  type PopoverPosition,
  RovingTabindexController,
  event,
  isPopoverOpen
} from '@sl-design-system/shared';
import { type SlSelectEvent } from '@sl-design-system/shared/events.js';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  css,
  html
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { MenuItemGroup } from './menu-item-group.js';
import { MenuItem } from './menu-item.js';
import styles from './menu.css' with { type: 'css' };

declare global {
  interface HTMLElementTagNameMap {
    'sl-menu': Menu;
  }
}

export type MenuEmphasis = 'subtle' | 'bold';

type MenuSide = 'top' | 'right' | 'bottom' | 'left';

const viewportMargin = 8;

// A trigger can control multiple manual popovers.
const menusByAnchor = new WeakMap<Element, Set<Menu>>();

let nextUniqueId = 0;

/**
 * A menu that can be used as a context menu or as a dropdown menu.
 *
 * @csspart menu - The sl-menu element, use this to set for example a min and/or max inline size of the menu
 *
 * @slot default - The menu's content: menu items or menu item groups.
 */
export class Menu extends LitElement {
  /** @internal */
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  /** @internal */
  static override styles: CSSResultGroup = [
    styles,
    css`
      :host {
        --menu-viewport-margin: ${viewportMargin}px;
      }
    `
  ];

  /** The anchor currently linked to this menu. */
  #activeAnchor?: Element;

  /** The aria-details token added by this menu, if it was not already present. */
  #addedDetailsId?: string;

  // oxlint-disable-next-line no-unused-private-class-members
  #events = new EventsController(this, {
    keydown: this.#onKeydown,
    focusout: this.#onFocusout,
    pointerover: this.#onPointerover
  });

  /** The menu items. */
  #menuItems: MenuItem[] = [];

  /** Keep the original source because ToggleEvent retargets it across shadow roots. */
  #openingSource?: HTMLElement;

  /** Ignore stale asynchronous fallback coordinates. */
  #positionUpdate = 0;

  /** Manage the keyboard navigation. */
  #rovingTabindexController = new RovingTabindexController<MenuItem>(this, {
    direction: 'vertical',
    elements: () => this.#menuItems || [],
    isFocusableElement: () => true
  });

  /** Stops tracking anchor movement and size changes while the menu is closed. */
  #sizingCleanup?: () => void;

  /** @internal Hover can open a submenu while focus stays in a parent menu. */
  get deepestOpenMenu(): Menu | undefined {
    if (!this.matches(':popover-open')) {
      return undefined;
    }

    const item = this.#menuItems.find(item => item.submenu?.matches(':popover-open'));

    return item?.submenu?.deepestOpenMenu ?? this;
  }

  /**
   * The emphasis of the menu.
   *
   * @default 'subtle'
   */
  @property({ reflect: true }) emphasis?: MenuEmphasis;

  /**
   * The offset of the menu to its anchor. This is a property on this instance so that it can be
   * overridden by the menu item in case of a nested menu. You should not need to set this property
   * yourself.
   */
  @property({ type: Number }) offset?: number;

  /** The position of the menu relative to its anchor. */
  @property({ reflect: true }) position?: PopoverPosition = 'right-start';

  /** @internal Whether this menu has any children that can be selected. */
  @state() selectableChildren?: boolean;

  /** @internal Emits when the menu item selection changes. */
  @event({ name: 'sl-select' }) selectEvent!: EventEmitter<SlSelectEvent<void>>;

  /** Determines whether if and how many menu items can be selected. */
  @property() selects?: 'single' | 'multiple';

  override connectedCallback(): void {
    super.connectedCallback();

    this.role = 'menu';
    this.id ||= `sl-menu-${nextUniqueId++}`;

    if (!this.hasAttribute('popover')) {
      this.setAttribute('popover', '');
    }

    this.addEventListener('beforetoggle', this.#onBeforeToggle);
    this.addEventListener('toggle', this.#onToggle);
    this.#linkAnchor();
    this.#updateAnchorState(false);
  }

  override disconnectedCallback(): void {
    this.removeEventListener('beforetoggle', this.#onBeforeToggle);
    this.removeEventListener('toggle', this.#onToggle);
    this.#sizingCleanup?.();
    this.#sizingCleanup = undefined;
    this.#unlinkAnchor();

    super.disconnectedCallback();
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (changes.has('offset')) {
      if (this.offset === undefined) {
        this.style.removeProperty('--_menu-offset');
      } else {
        this.style.setProperty('--_menu-offset', `${this.offset}px`);
      }
    }

    if (changes.has('offset') || changes.has('position')) {
      this.#updatePosition();
    }

    if (changes.has('emphasis')) {
      this.#propagateEmphasis();
    }
  }

  override render(): TemplateResult {
    return html`
      <slot
        @slotchange=${this.#onItemsChange}
        @sl-menu-items-change=${this.#onItemsChange}
        @sl-select=${this.#onSelect}
        style="--sl-menu-item-indent: ${
          this.selects || this.selectableChildren ? '1' : '0'
        }"></slot>
    `;
  }

  /**
   * @internal Workaround for `delegatesFocus` on the shadowroot not taking
   * any of the menu items in the light DOM into account.
   */
  override focus(): void {
    this.#rovingTabindexController.focus();
  }

  /** @internal */
  focusLastItem(): void {
    this.#rovingTabindexController.focusToElement(this.#menuItems.length - 1);
  }

  /** @internal The side on which the menu was placed after CSS position fallbacks. */
  getPositionSide(): MenuSide {
    // Honor the legacy attribute when explicitly supplied.
    const legacyPlacement = this.getAttribute('actual-placement')?.split('-')[0];
    if (this.#isMenuSide(legacyPlacement)) {
      return legacyPlacement;
    }

    const side = (this.position ?? 'right-start').split('-')[0] as MenuSide;
    if (!this.#activeAnchor || !this.matches(':popover-open')) {
      return side;
    }

    // Negative offsets overlap the trigger. Compare centers on the placement axis only.
    const anchor = this.#activeAnchor.getBoundingClientRect(),
      menu = this.getBoundingClientRect();
    if (side === 'top' || side === 'bottom') {
      return menu.top + menu.height / 2 < anchor.top + anchor.height / 2 ? 'top' : 'bottom';
    }

    return menu.left + menu.width / 2 < anchor.left + anchor.width / 2 ? 'left' : 'right';
  }

  override showPopover(options?: ShowPopoverOptions): void {
    this.#openingSource = options?.source ?? this.#getSource();
    try {
      super.showPopover({ source: this.#openingSource });
    } finally {
      this.#openingSource = undefined;
    }
  }

  override togglePopover(options?: TogglePopoverOptions | boolean): boolean {
    const settings = typeof options === 'boolean' ? { force: options } : options;
    if (this.matches(':popover-open')) {
      return super.togglePopover(options);
    }

    this.#openingSource = settings?.source ?? this.#getSource();
    try {
      return super.togglePopover({ ...settings, source: this.#openingSource });
    } finally {
      this.#openingSource = undefined;
    }
  }

  #onAnchorKeydown: EventListener = event => {
    // Let the parent menu handle Escape for hovered submenus and restore focus.
    if (
      (event as KeyboardEvent).key === 'Escape' &&
      !(event.currentTarget instanceof MenuItem) &&
      this.matches(':popover-open')
    ) {
      event.stopPropagation();
    }
  };

  #onBeforeToggle = (event: ToggleEvent): void => {
    const isOpening = event.newState === 'open';

    // A close and reopen on the same anchor can share a single queued toggle event.
    this.#positionUpdate++;

    if (isOpening) {
      this.#linkAnchor(this.#openingSource ?? event.source ?? this.#getAnchorElement());
      this.toggleAttribute(
        'data-position-fallback',
        !!this.#activeAnchor &&
          (!(this.#activeAnchor instanceof HTMLElement) ||
            !CSS.supports('position-area: bottom') ||
            !('source' in ToggleEvent.prototype) ||
            !CSS.supports('position-try-fallbacks: flip-block'))
      );
      // A later listener can still cancel the opening.
      queueMicrotask(() => this.#updateAnchorState(this.matches(':popover-open')));
    }

    this.#updateAnchorState(isOpening);
  };

  #onFocusout(event: FocusEvent): void {
    if (
      this.#shouldIgnoreFocusout(event) ||
      this.#shouldKeepMenuOpen(event.relatedTarget as Node)
    ) {
      return;
    }

    this.hidePopover();
  }

  #onItemsChange(event: Event & { currentTarget: HTMLSlotElement }): void {
    if (event.type === 'sl-menu-items-change') {
      event.stopPropagation();
    }

    const elements = event.currentTarget.assignedElements({ flatten: true });

    // Separators are decorative and should not be announced by screen readers.
    elements.forEach(element => {
      if (element instanceof HTMLHRElement) {
        element.setAttribute('aria-hidden', 'true');
      }
    });

    let menuItems: MenuItem[];

    if (this.querySelector('slot:not([name])')) {
      menuItems = elements.flatMap(element => {
        if (element instanceof MenuItem) {
          return [element];
        }

        // Items inside a nested menu belong to that menu, even when the group is forwarded.
        return Array.from(element.querySelectorAll('sl-menu-item')).filter(
          item => !element.contains(item.closest('sl-menu'))
        );
      });
    } else {
      // Find all nested menu items in the light DOM
      menuItems = Array.from(this.querySelectorAll('sl-menu-item')).filter(
        element => element.closest('sl-menu') === this
      );
    }

    this.#menuItems = menuItems;

    menuItems.forEach(item => {
      item.menu = this;
    });

    this.selectableChildren = menuItems.some(element => {
      return (
        (element instanceof MenuItem && element.selectable) ||
        (element instanceof MenuItemGroup && element.selects)
      );
    });

    this.#propagateEmphasis();

    this.#rovingTabindexController.clearElementCache();

    const focusedIndex = menuItems.findIndex(item => item.matches(':focus-within'));

    if (focusedIndex !== -1) {
      this.#rovingTabindexController.currentIndex = focusedIndex;
    }

    this.#updatePosition();
  }

  #onKeydown(event: KeyboardEvent): void {
    // Prevent arrow keys from bubbling up to parent elements (e.g. toolbar)
    // This applies to all menus, not just submenus
    if (event.key.startsWith('Arrow')) {
      event.stopPropagation();
    }

    if (event.key === 'Escape') {
      // Prevents the Escape key event from bubbling up, so that pressing 'Escape' inside the menu
      // does not close parent containers (such as dialogs).
      event.stopPropagation();

      if (event.defaultPrevented) {
        return;
      }

      const menu = this.deepestOpenMenu;

      if (menu?.anchorElement instanceof MenuItem) {
        // Prevents closing all popovers at once
        event.preventDefault();

        menu.hidePopover();
        menu.anchorElement.focus();
      }
    }

    // The following logic only applies to submenus (anchored to a menu item)
    if (!(this.anchorElement instanceof MenuItem)) {
      return;
    }

    const side = this.getPositionSide();

    if (
      (side === 'right' && event.key === 'ArrowLeft') ||
      (side === 'left' && event.key === 'ArrowRight')
    ) {
      this.hidePopover();
      this.anchorElement.focus();
    }
  }

  /**
   * Leaving a submenu does not close it; moving the pointer over this menu does, unless the pointer
   * is over the menu item of that submenu. Listening here instead of on the menu items also covers
   * disabled menu items, which have `pointer-events: none`.
   */
  #onPointerover(event: PointerEvent): void {
    let hoveredItem: MenuItem | undefined;

    for (const node of event.composedPath()) {
      if (node === this) {
        break;
      } else if (node instanceof Menu) {
        // The pointer is over a submenu, which handles its own submenus
        return;
      } else if (node instanceof MenuItem && this.#menuItems.includes(node)) {
        hoveredItem = node;
        break;
      }
    }

    this.#menuItems.forEach(item => {
      if (item !== hoveredItem && item.submenu && isPopoverOpen(item.submenu)) {
        item.submenu.hidePopover();
      }
    });
  }

  async #onSelect(event: Event): Promise<void> {
    if (this.selects && this.#menuItems.includes(event.target as MenuItem)) {
      event.preventDefault();
      event.stopPropagation();

      if (this.selects === 'single') {
        this.#menuItems.forEach(item => {
          if (item !== event.target) {
            item.selected = false;
          }
        });
      }

      // Wait for the select event from the menu item to finish
      // emitting before emitting our own select event.
      await this.updateComplete;

      this.selectEvent.emit();
    }
  }

  #onToggle = (): void => {
    this.#sizingCleanup?.();
    this.#sizingCleanup = undefined;

    if (this.#activeAnchor && this.matches(':popover-open')) {
      // autoUpdate runs once synchronously. Defer subsequent writes past ResizeObserver delivery.
      let initial = true,
        frame = 0;
      const cleanup = autoUpdate(this.#activeAnchor, this, () => {
        if (initial) {
          initial = false;
          this.#updatePosition();
        } else if (!frame) {
          frame = requestAnimationFrame(() => {
            frame = 0;
            this.#updatePosition();
          });
        }
      });

      this.#sizingCleanup = () => {
        cleanup();
        cancelAnimationFrame(frame);
      };
    }
  };

  #getSource(): HTMLElement | undefined {
    const anchor = this.#getAnchorElement();
    return anchor instanceof HTMLElement ? anchor : undefined;
  }

  #getAnchorElement(): Element | null {
    const id = this.getAttribute('anchor');
    return (
      this.anchorElement ??
      (id ? (this.getRootNode() as Document | ShadowRoot).getElementById(id) : null)
    );
  }

  #isMenuSide(value?: string): value is MenuSide {
    return value === 'top' || value === 'right' || value === 'bottom' || value === 'left';
  }

  #linkAnchor(anchor = this.#getAnchorElement()): void {
    if (this.#activeAnchor === anchor) {
      return;
    }

    this.#unlinkAnchor();

    if (!anchor) {
      return;
    }

    this.#activeAnchor = anchor;
    anchor.addEventListener('keydown', this.#onAnchorKeydown);

    const menus = menusByAnchor.get(anchor) ?? new Set<Menu>();
    menus.add(this);
    menusByAnchor.set(anchor, menus);

    const details: string[] = anchor.getAttribute('aria-details')?.match(/\S+/g) ?? [];
    if (!details.includes(this.id)) {
      this.#addedDetailsId = this.id;
      anchor.setAttribute('aria-details', [...details, this.id].join(' '));
    }
  }

  #updateAnchorState(expanded: boolean): void {
    const anchor = this.#activeAnchor;
    if (!anchor) {
      return;
    }

    const anyOpen =
      expanded ||
      [...(menusByAnchor.get(anchor) ?? [])].some(
        menu => menu !== this && menu.matches(':popover-open')
      );
    anchor.setAttribute('aria-expanded', anyOpen.toString());

    if (anchor.tagName === 'SL-BUTTON') {
      anchor.toggleAttribute('popover-opened', anyOpen);
    }
  }

  #unlinkAnchor(): void {
    this.removeAttribute('data-center-cross-axis');
    this.style.removeProperty('--_menu-max-block-size');
    this.style.removeProperty('--_menu-max-inline-size');
    this.style.removeProperty('--menu-shift');

    if (!this.#activeAnchor) {
      return;
    }

    this.#positionUpdate++;
    this.removeAttribute('data-position-fallback');
    this.style.removeProperty('--menu-x');
    this.style.removeProperty('--menu-y');
    const menus = menusByAnchor.get(this.#activeAnchor);
    menus?.delete(this);
    if (menus?.size) {
      this.#updateAnchorState(false);
    } else {
      this.#activeAnchor.removeAttribute('aria-expanded');
      this.#activeAnchor.removeAttribute('popover-opened');
    }

    this.#activeAnchor.removeEventListener('keydown', this.#onAnchorKeydown);

    if (this.#addedDetailsId) {
      const details = (this.#activeAnchor.getAttribute('aria-details')?.match(/\S+/g) ?? []).filter(
        id => id !== this.#addedDetailsId
      );
      if (details.length) {
        this.#activeAnchor.setAttribute('aria-details', details.join(' '));
      } else {
        this.#activeAnchor.removeAttribute('aria-details');
      }
      this.#addedDetailsId = undefined;
    }

    this.#activeAnchor = undefined;
  }

  #updatePosition(): void {
    const anchor = this.#activeAnchor;
    if (!anchor || !this.matches(':popover-open')) {
      return;
    }

    this.#updatePublicMaxSize();

    // Limit the main axis to the larger side, so CSS can flip before it has to scroll.
    const { clientWidth: viewportWidth, clientHeight: viewportHeight } =
        this.ownerDocument.documentElement,
      { top, bottom, left, right } = anchor.getBoundingClientRect(),
      vertical = /^(top|bottom)/.test(this.position ?? ''),
      gap = this.offset ?? 6,
      height = vertical
        ? Math.max(top, viewportHeight - bottom) - gap
        : viewportHeight - viewportMargin,
      width = vertical
        ? viewportWidth - viewportMargin
        : Math.max(left, viewportWidth - right) - gap;

    this.style.setProperty('--_menu-max-block-size', `${Math.max(25, height - viewportMargin)}px`);
    this.style.setProperty('--_menu-max-inline-size', `${Math.max(25, width - viewportMargin)}px`);

    if (this.hasAttribute('data-position-fallback')) {
      const update = ++this.#positionUpdate;
      void computePosition(anchor, this, {
        strategy: 'fixed',
        placement: this.position ?? 'right-start',
        middleware: [
          offset(gap),
          flip({ padding: viewportMargin }),
          shift({ padding: viewportMargin })
        ]
      }).then(({ x, y }) => {
        if (update === this.#positionUpdate && this.matches(':popover-open')) {
          this.style.setProperty('--menu-x', `${x}px`);
          this.style.setProperty('--menu-y', `${y}px`);
        }
      });
      return;
    }

    // Flipping alone cannot keep an aligned menu away from the viewport edge.
    this.style.removeProperty('--menu-shift');
    let rect = this.getBoundingClientRect();

    // When neither start nor end fits, give CSS the full cross axis so it can still flip.
    const center = vertical
      ? rect.width > Math.max(right, viewportWidth - left)
      : rect.height > Math.max(bottom, viewportHeight - top);

    if (center !== this.hasAttribute('data-center-cross-axis')) {
      this.toggleAttribute('data-center-cross-axis', center);
      rect = this.getBoundingClientRect();
    }

    const start = vertical ? rect.left : rect.top,
      end = vertical ? rect.right : rect.bottom,
      limit = vertical ? viewportWidth : viewportHeight,
      correction = Math.max(0, viewportMargin - start) - Math.max(0, end + viewportMargin - limit);
    if (correction) {
      this.style.setProperty('--menu-shift', vertical ? `${correction}px 0` : `0 ${correction}px`);
    }
  }

  #updatePublicMaxSize(): void {
    const style = getComputedStyle(this);

    for (const [publicName, normalizedName, sizeProperty, viewportLimit] of [
      ['--sl-popover-max-block-size', '--_menu-public-max-block-size', 'max-block-size', '100vh'],
      ['--sl-popover-max-inline-size', '--_menu-public-max-inline-size', 'max-inline-size', '100vw']
    ] as const) {
      const value = style.getPropertyValue(publicName).trim(),
        usable = value && CSS.supports(sizeProperty, `min(${value}, ${viewportLimit})`);

      this.style.setProperty(normalizedName, usable ? value : viewportLimit);
    }
  }

  /** Check if a menu is a direct submenu of any menu item in this menu. */
  #isDirectSubmenu(menu: Menu): boolean {
    return this.#menuItems.some(item => item.submenu === menu);
  }

  /** Check if a menu is a submenu (direct or nested) of a parent menu. */
  #isSubmenuOf(menu: Menu, parentMenu: Menu): boolean {
    let currentMenu: Menu | null = menu;

    while (currentMenu) {
      if (currentMenu === parentMenu) {
        return true;
      }

      if (!currentMenu.anchorElement || !(currentMenu.anchorElement instanceof MenuItem)) {
        return false;
      }

      // Use the back-reference instead of `closest('sl-menu')`, which cannot cross the shadow
      // boundary when the menu is hosted inside another component (e.g. `sl-menu-button`).
      currentMenu = currentMenu.anchorElement.menu ?? null;
    }

    return false;
  }

  #propagateEmphasis(): void {
    this.#menuItems?.forEach(item => {
      item.emphasis = this.emphasis;
    });
    const submenus = Array.from<Menu>(this.querySelectorAll('sl-menu'));
    submenus?.forEach(submenu => {
      submenu.emphasis = this.emphasis;
    });
  }

  /** Determines if the focusout event should be ignored. */
  #shouldIgnoreFocusout(event: FocusEvent): boolean {
    // Ignore focusout if this is a submenu or the event came from a submenu (not this menu)
    if (
      this.anchorElement instanceof MenuItem ||
      (event.target instanceof Menu && event.target !== this)
    ) {
      return true;
    }

    return !this.matches(':popover-open');
  }

  /** Determines if the menu should stay open based on the focus target. */
  #shouldKeepMenuOpen(relatedTarget: Node | null): boolean {
    // Don't close if focus stays within this menu or when focus moves to a menu item that belongs to this menu
    if (
      (relatedTarget && this.contains(relatedTarget)) ||
      (relatedTarget instanceof MenuItem && this.#menuItems.includes(relatedTarget))
    ) {
      return true;
    }

    // Don't close if focus moves to a submenu
    if (relatedTarget instanceof HTMLElement) {
      const targetMenu =
        relatedTarget instanceof MenuItem ? relatedTarget.menu : relatedTarget.closest('sl-menu');

      if (
        targetMenu &&
        (this.#isDirectSubmenu(targetMenu) || this.#isSubmenuOf(targetMenu, this))
      ) {
        return true;
      }
    }

    return false;
  }
}
