import {
  AnchorController,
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

  #anchor = new AnchorController(this, {
    nativePosition: (anchor, fallback) => this.#positionMenu(anchor, fallback),
    viewportMargin,
    offset: 6,
    position: 'right-start'
  });

  // oxlint-disable-next-line no-unused-private-class-members
  #events = new EventsController(this, {
    beforetoggle: this.#onBeforeToggle,
    keydown: this.#onKeydown,
    focusout: this.#onFocusout,
    pointerover: this.#onPointerover
  });

  /** The menu items. */
  #menuItems: MenuItem[] = [];

  #validatePlacement = false;

  /** Manage the keyboard navigation. */
  #rovingTabindexController = new RovingTabindexController<MenuItem>(this, {
    direction: 'vertical',
    elements: () => this.#menuItems || [],
    isFocusableElement: () => true
  });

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

    if (!this.hasAttribute('popover')) {
      this.setAttribute('popover', '');
    }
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
      this.#anchor.offset = this.offset ?? 6;
      this.#anchor.position = this.position ?? 'right-start';
      this.#anchor.updatePosition();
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
    const side = (this.position ?? 'right-start').split('-')[0] as MenuSide;
    if (!this.#anchor.activeAnchor || !this.matches(':popover-open')) {
      return side;
    }

    const vertical = side === 'top' || side === 'bottom',
      [before, after] = this.#placementErrors(
        this.#anchor.activeAnchor.getBoundingClientRect(),
        this.getBoundingClientRect(),
        vertical
      );

    if (before === after) {
      return side;
    }

    if (vertical) {
      return before < after ? 'top' : 'bottom';
    }

    return before < after ? 'left' : 'right';
  }

  override showPopover(options?: ShowPopoverOptions): void {
    this.#anchor.withSource(options?.source, source => super.showPopover({ source }));
  }

  override togglePopover(options?: TogglePopoverOptions | boolean): boolean {
    const settings = typeof options === 'boolean' ? { force: options } : options;

    // Boolean-only implementations coerce an options object to true, even for force: false.
    if (this.matches(':popover-open') || settings?.force === false) {
      return settings?.force === undefined
        ? super.togglePopover()
        : super.togglePopover(settings.force);
    }

    return this.#anchor.withSource(settings?.source, source =>
      super.togglePopover({ ...settings, source })
    );
  }

  #onBeforeToggle(event: ToggleEvent): void {
    if (event.newState === 'open') {
      this.#validatePlacement = true;
      this.removeAttribute('data-center-cross-axis');
      this.style.removeProperty('--_menu-max-block-size');
      this.style.removeProperty('--_menu-max-inline-size');
      this.style.removeProperty('--menu-shift');
    } else {
      this.#pinPosition();
    }
  }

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

    this.#anchor.updatePosition();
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

  // Compare edge gaps with the configured offset. A negative offset can move the menu
  // past the anchor's center without changing the side on which it was placed.
  #placementErrors(anchor: DOMRect, menu: DOMRect, vertical: boolean): [number, number] {
    const gap = this.offset ?? 6,
      before = vertical ? anchor.top - menu.bottom : anchor.left - menu.right,
      after = vertical ? menu.top - anchor.bottom : menu.left - anchor.right;

    return [Math.abs(before - gap), Math.abs(after - gap)];
  }

  /**
   * Keep the last coordinates for the closing transition. The CSS anchor can become unusable while
   * the menu fades out: when a parent menu reopens in the meantime, it moves above this menu in the
   * top layer, and an element cannot be anchored to something above it. The menu would then jump to
   * the top left corner of the viewport. The anchor controller undoes this on the next opening.
   */
  #pinPosition(): void {
    const { x, y } = this.getBoundingClientRect();

    this.setAttribute('data-position-fallback', '');

    // The coordinates already include the shift and the margin a menu item sets on its submenu
    const { marginLeft, marginTop } = getComputedStyle(this);
    this.style.removeProperty('--menu-shift');
    this.style.setProperty('--popover-x', `${x - parseFloat(marginLeft)}px`);
    this.style.setProperty('--popover-y', `${y - parseFloat(marginTop)}px`);
  }

  #positionMenu(anchor: Element, fallback: boolean): boolean {
    this.#updatePublicMaxSize();

    // Limit the main axis to the larger side, so CSS can flip before it has to scroll.
    const { clientWidth: viewportWidth, clientHeight: viewportHeight } =
        this.ownerDocument.documentElement,
      anchorRect = anchor.getBoundingClientRect(),
      { top, bottom, left, right } = anchorRect,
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

    if (fallback) {
      return false;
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

    // Check for ignored ancestor transforms only on opening. During scroll, the native
    // position can lag behind the trigger by a frame.
    if (this.#validatePlacement) {
      this.#validatePlacement = false;
      const detached = vertical
        ? rect.left > right || rect.right < left
        : rect.top > bottom || rect.bottom < top;
      if (detached || Math.min(...this.#placementErrors(anchorRect, rect, vertical)) > 1) {
        return false;
      }
    }

    const start = vertical ? rect.left : rect.top,
      end = vertical ? rect.right : rect.bottom,
      limit = vertical ? viewportWidth : viewportHeight,
      correction = Math.max(0, viewportMargin - start) - Math.max(0, end + viewportMargin - limit);
    if (correction) {
      this.style.setProperty('--menu-shift', vertical ? `${correction}px 0` : `0 ${correction}px`);
    }

    return true;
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
