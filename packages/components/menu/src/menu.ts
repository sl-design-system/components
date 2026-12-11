import { autoUpdate } from '@floating-ui/dom';
import {
  type EventEmitter,
  EventsController,
  type PopoverPosition,
  RovingTabindexController,
  event,
  isPopoverOpen,
  positionPopover
} from '@sl-design-system/shared';
import { type SlSelectEvent } from '@sl-design-system/shared/events.js';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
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
type CSSAnchorElement = Element & ElementCSSInlineStyle;

const minMenuSize = 25,
  viewportMargin = 8,
  javascriptPositionProperties = [
    'inset-block-start',
    'inset-block-end',
    'inset-inline-start',
    'inset-inline-end',
    'max-block-size',
    'max-inline-size',
    'min-block-size'
  ] as const;

// Keep the original declaration until the last menu releases a shared anchor.
const anchorDeclarations = new WeakMap<
  CSSAnchorElement,
  {
    value: string;
    priority: string;
    names: string[];
    menus: Set<string>;
    openMenus: Set<Menu>;
  }
>();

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
  static override styles: CSSResultGroup = styles;

  /** The anchor currently linked to this menu. */
  #activeAnchor?: CSSAnchorElement;

  /** The aria-details token added by this menu, if it was not already present. */
  #addedDetailsId?: string;

  /** The CSS anchor name owned exclusively by this menu. */
  #generatedAnchorName?: string;

  /** Stops tracking anchor movement and size changes while the menu is closed. */
  #sizingCleanup?: () => void;

  /** Cleanup for the JavaScript fallback used by anchors in a different tree scope. */
  #positionCleanup?: () => void;

  // eslint-disable-next-line no-unused-private-class-members
  #events = new EventsController(this, {
    keydown: this.#onKeydown,
    focusout: this.#onFocusout,
    pointerover: this.#onPointerover
  });

  /** The menu items. */
  #menuItems: MenuItem[] = [];

  /** Manage the keyboard navigation. */
  #rovingTabindexController = new RovingTabindexController<MenuItem>(this, {
    direction: 'vertical',
    elements: () => this.#menuItems || [],
    isFocusableElement: () => true
  });

  /**
   * The offset of the menu to its anchor. This is a property on this instance so that it can be
   * overridden by the menu item in case of a nested menu. You should not need to set this property
   * yourself.
   */
  @property({ type: Number }) offset?: number;

  /** The position of the menu relative to its anchor. */
  @property({ reflect: true }) position?: PopoverPosition = 'right-start';

  /** @internal Emits when the menu item selection changes. */
  @event({ name: 'sl-select' }) selectEvent!: EventEmitter<SlSelectEvent<void>>;

  /** @internal Whether this menu has any children that can be selected. */
  @state() selectableChildren?: boolean;

  /** Determines whether if and how many menu items can be selected. */
  @property() selects?: 'single' | 'multiple';

  /**
   * The emphasis of the menu.
   *
   * @default 'subtle'
   */
  @property({ reflect: true }) emphasis?: MenuEmphasis;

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
    this.#stopJavaScriptPositioning();
    this.#stopSizing();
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
      const anchor = this.#getAnchorElement();

      if (anchor && this.matches(':popover-open') && this.#requiresJavaScriptPositioning(anchor)) {
        this.#startJavaScriptPositioning(anchor);
      } else {
        this.#updateMaxSize();
      }
    }

    if (changes.has('emphasis')) {
      this.#propagateEmphasis();
    }
  }

  override render(): TemplateResult {
    return html`
      <slot
        @slotchange=${this.#onSlotchange}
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
    // Keep honoring the legacy attribute when explicitly supplied. This also makes it possible to
    // force a side in tests without relying on viewport geometry.
    const legacyPlacement = this.getAttribute('actual-placement')?.split('-')[0];
    if (this.#isMenuSide(legacyPlacement)) {
      return legacyPlacement;
    }

    const anchor = this.#getAnchorElement();
    if (anchor) {
      const anchorRect = anchor.getBoundingClientRect(),
        menuRect = this.getBoundingClientRect();

      if (menuRect.bottom <= anchorRect.top) {
        return 'top';
      } else if (menuRect.left >= anchorRect.right) {
        return 'right';
      } else if (menuRect.top >= anchorRect.bottom) {
        return 'bottom';
      } else if (menuRect.right <= anchorRect.left) {
        return 'left';
      }
    }

    return (this.position ?? 'right-start').split('-')[0] as MenuSide;
  }

  #getAnchorElement(): CSSAnchorElement | null {
    const anchorId = this.getAttribute('anchor'),
      anchor =
        this.anchorElement ??
        (anchorId ? (this.getRootNode() as Document | ShadowRoot).getElementById(anchorId) : null);

    return anchor && 'style' in anchor ? (anchor as CSSAnchorElement) : null;
  }

  #isMenuSide(value?: string): value is MenuSide {
    return value === 'top' || value === 'right' || value === 'bottom' || value === 'left';
  }

  #linkAnchor(): void {
    const anchor = this.#getAnchorElement();

    if (this.#activeAnchor === anchor) {
      return;
    }

    this.#unlinkAnchor();

    if (!anchor) {
      return;
    }

    this.#activeAnchor = anchor;
    anchor.addEventListener('keydown', this.#onAnchorKeydown);

    const names = (getComputedStyle(anchor).anchorName || 'none')
      .split(',')
      .map(name => name.trim())
      .filter(name => name !== 'none');
    let declaration = anchorDeclarations.get(anchor);
    if (!declaration) {
      declaration = {
        value: anchor.style.getPropertyValue('anchor-name'),
        priority: anchor.style.getPropertyPriority('anchor-name'),
        names,
        menus: new Set(),
        openMenus: new Set()
      };
      anchorDeclarations.set(anchor, declaration);
    }

    this.#generatedAnchorName ||= `--sl-menu-anchor-${nextUniqueId++}`;
    declaration.menus.add(this.#generatedAnchorName);
    // The owned name must also take effect over an existing !important stylesheet rule.
    anchor.style.setProperty(
      'anchor-name',
      [...names, this.#generatedAnchorName].join(', '),
      'important'
    );
    this.style.positionAnchor = this.#generatedAnchorName;

    const details: string[] = anchor.getAttribute('aria-details')?.match(/\S+/g) ?? [];
    if (!details.includes(this.id)) {
      this.#addedDetailsId = this.id;
      anchor.setAttribute('aria-details', [...details, this.id].join(' '));
    }
  }

  #updateAnchorState(expanded: boolean): void {
    const anchor = this.#activeAnchor;
    const declaration = anchor && anchorDeclarations.get(anchor);
    if (!anchor || !declaration) {
      return;
    }

    if (expanded) {
      declaration.openMenus.add(this);
    } else {
      declaration.openMenus.delete(this);
    }

    const anyOpen = declaration.openMenus.size > 0;
    anchor.setAttribute('aria-expanded', anyOpen.toString());

    if (anchor.tagName === 'SL-BUTTON') {
      anchor.toggleAttribute('popover-opened', anyOpen);
    }
  }

  #onBeforeToggle = (event: ToggleEvent): void => {
    const isOpening = event.newState === 'open';

    if (isOpening) {
      this.#linkAnchor();
    }
    this.#updateAnchorState(isOpening);

    if (!isOpening) {
      this.#stopJavaScriptPositioning();
      return;
    }

    const anchor = this.#activeAnchor;
    // Later listeners can cancel opening. Wait until dispatch finishes before starting JS work.
    queueMicrotask(() => {
      if (!this.isConnected || this.#activeAnchor !== anchor) {
        return;
      }

      const isOpen = this.matches(':popover-open');
      this.#updateAnchorState(isOpen);
      if (
        !event.defaultPrevented &&
        isOpen &&
        anchor &&
        this.#requiresJavaScriptPositioning(anchor)
      ) {
        this.#startJavaScriptPositioning(anchor);
      }
    });
  };

  #onToggle = (event: ToggleEvent): void => {
    this.#stopSizing();

    if (event.newState !== 'open' || this.hasAttribute('data-js-positioning')) {
      return;
    }

    const anchor = this.#getAnchorElement();
    if (anchor) {
      // Only observe the anchor: changing menu limits must not trigger another resize update.
      this.#sizingCleanup = autoUpdate(anchor, null, this.#updateMaxSize);
    }
  };

  #onAnchorKeydown: EventListener = event => {
    if ((event as KeyboardEvent).key === 'Escape') {
      event.stopPropagation();
    }
  };

  #requiresJavaScriptPositioning(anchor: Element): boolean {
    if (this.#hasTransform(anchor) || this.#requiresViewportShift(anchor)) {
      return true;
    }

    const anchorRoot = anchor.getRootNode();
    let menuRoot = this.getRootNode();

    while (menuRoot !== anchorRoot) {
      if (!(menuRoot instanceof ShadowRoot)) {
        return true;
      }

      menuRoot = menuRoot.host.getRootNode();
    }

    return false;
  }

  #requiresViewportShift(anchor: Element): boolean {
    const [side, alignment] = (this.position ?? 'right-start').split('-') as [
        MenuSide,
        'start' | 'end' | undefined
      ],
      rect = anchor.getBoundingClientRect();

    if (side === 'left' || side === 'right') {
      if (!alignment) {
        const center = (rect.top + rect.bottom) / 2;

        return (
          center - minMenuSize / 2 < viewportMargin ||
          center + minMenuSize / 2 > window.innerHeight - viewportMargin
        );
      }

      return alignment === 'start'
        ? rect.top < viewportMargin
        : rect.bottom > window.innerHeight - viewportMargin;
    }

    if (!alignment) {
      const center = (rect.left + rect.right) / 2;

      return (
        center - minMenuSize / 2 < viewportMargin ||
        center + minMenuSize / 2 > window.innerWidth - viewportMargin
      );
    }

    const isRtl = getComputedStyle(this).direction === 'rtl',
      alignsLeft = alignment === 'start' ? !isRtl : isRtl;
    return alignsLeft
      ? rect.left < viewportMargin
      : rect.right > window.innerWidth - viewportMargin;
  }

  #hasTransform(element: Element): boolean {
    let current: Element | null = element;

    while (current) {
      const style = getComputedStyle(current);
      if (
        style.transform !== 'none' ||
        style.translate !== 'none' ||
        style.rotate !== 'none' ||
        style.scale !== 'none'
      ) {
        return true;
      }

      const root = current.getRootNode();
      current = current.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
    }

    return false;
  }

  #startJavaScriptPositioning(anchor: Element): void {
    this.#stopJavaScriptPositioning();
    this.#stopSizing();
    this.#updatePublicMaxSize();
    this.toggleAttribute('data-js-positioning', true);
    const previousActualPlacement = this.getAttribute('actual-placement'),
      previousStyles = javascriptPositionProperties.map(property => ({
        property,
        value: this.style.getPropertyValue(property),
        priority: this.style.getPropertyPriority(property)
      })),
      cleanup = positionPopover(this, anchor, {
        offset: this.offset ?? 6,
        position: this.position,
        viewportMargin
      });

    this.#positionCleanup = () => {
      cleanup();
      this.toggleAttribute('data-js-positioning', false);

      if (previousActualPlacement === null) {
        this.removeAttribute('actual-placement');
      } else {
        this.setAttribute('actual-placement', previousActualPlacement);
      }

      for (const { property, value, priority } of previousStyles) {
        if (value) {
          this.style.setProperty(property, value, priority);
        } else {
          this.style.removeProperty(property);
        }
      }
    };
  }

  #stopJavaScriptPositioning(): void {
    this.#positionCleanup?.();
    this.#positionCleanup = undefined;
  }

  #stopSizing(): void {
    this.#sizingCleanup?.();
    this.#sizingCleanup = undefined;
  }

  #updateMaxSize = (): void => {
    const anchor = this.#getAnchorElement();
    if (!anchor || !this.matches(':popover-open')) {
      return;
    }

    if (this.#requiresViewportShift(anchor)) {
      this.#startJavaScriptPositioning(anchor);
      return;
    }

    this.#updatePublicMaxSize();

    const anchorRect = anchor.getBoundingClientRect(),
      offset = this.offset ?? 6,
      [requestedSide, alignment] = (this.position ?? 'right-start').split('-') as [
        MenuSide,
        'start' | 'end' | undefined
      ],
      anchorCenterX = (anchorRect.left + anchorRect.right) / 2,
      anchorCenterY = (anchorRect.top + anchorRect.bottom) / 2,
      alignedBlockSize = Math.max(
        anchorRect.bottom - viewportMargin,
        window.innerHeight - anchorRect.top - viewportMargin
      ),
      alignedInlineSize = Math.max(
        anchorRect.right - viewportMargin,
        window.innerWidth - anchorRect.left - viewportMargin
      ),
      centeredBlockSize =
        2 *
        Math.min(
          anchorCenterY - viewportMargin,
          window.innerHeight - viewportMargin - anchorCenterY
        ),
      centeredInlineSize =
        2 *
        Math.min(
          anchorCenterX - viewportMargin,
          window.innerWidth - viewportMargin - anchorCenterX
        );

    let maxBlockSize = alignment ? alignedBlockSize : centeredBlockSize,
      maxInlineSize = alignment ? alignedInlineSize : centeredInlineSize;

    if (requestedSide === 'top' || requestedSide === 'bottom') {
      maxBlockSize =
        Math.max(anchorRect.top, window.innerHeight - anchorRect.bottom) - offset - viewportMargin;
    } else {
      maxInlineSize =
        Math.max(anchorRect.left, window.innerWidth - anchorRect.right) - offset - viewportMargin;
    }

    this.style.setProperty('--_menu-max-block-size', `${Math.max(minMenuSize, maxBlockSize)}px`);
    this.style.setProperty('--_menu-max-inline-size', `${Math.max(minMenuSize, maxInlineSize)}px`);
  };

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

  #unlinkAnchor(): void {
    this.style.removeProperty('--_menu-max-block-size');
    this.style.removeProperty('--_menu-max-inline-size');

    if (!this.#activeAnchor) {
      return;
    }

    const declaration = anchorDeclarations.get(this.#activeAnchor);
    if (declaration && this.#generatedAnchorName) {
      this.#updateAnchorState(false);
      declaration.menus.delete(this.#generatedAnchorName);
      const names = this.#activeAnchor.style.anchorName.split(',').map(name => name.trim());
      if (names.includes(this.#generatedAnchorName)) {
        const remaining = names.filter(name => name !== this.#generatedAnchorName);
        if (!declaration.menus.size && remaining.join(', ') === declaration.names.join(', ')) {
          if (declaration.value) {
            this.#activeAnchor.style.setProperty(
              'anchor-name',
              declaration.value,
              declaration.priority
            );
          } else {
            this.#activeAnchor.style.removeProperty('anchor-name');
          }
        } else {
          this.#activeAnchor.style.setProperty(
            'anchor-name',
            remaining.join(', '),
            this.#activeAnchor.style.getPropertyPriority('anchor-name')
          );
        }
      }
      if (!declaration.menus.size) {
        anchorDeclarations.delete(this.#activeAnchor);
        this.#activeAnchor.removeAttribute('aria-expanded');
        this.#activeAnchor.removeAttribute('popover-opened');
      }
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

    this.style.positionAnchor = '';
    this.#activeAnchor = undefined;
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

      // If this is a submenu, close it and focus the parent menu item
      if (this.anchorElement instanceof MenuItem) {
        // Prevents closing all popovers at once
        event.preventDefault();

        this.hidePopover();
        this.anchorElement.focus();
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

  #onSlotchange(event: Event & { target: HTMLSlotElement }): void {
    // Separators are decorative and should not be announced by screen readers.
    event.target.assignedElements({ flatten: true }).forEach(element => {
      if (element instanceof HTMLHRElement) {
        element.setAttribute('aria-hidden', 'true');
      }
    });

    let menuItems: MenuItem[];

    if (this.querySelector('slot:not([name])')) {
      // Find all slotted nested menu items
      menuItems = event.target
        .assignedElements({ flatten: true })
        .map(element => {
          if (element instanceof MenuItem) {
            return [element];
          } else {
            // Skip the menu items of submenus nested in the element (e.g. a group)
            return Array.from(element.querySelectorAll('sl-menu-item')).filter(
              item => !element.contains(item.closest('sl-menu'))
            );
          }
        })
        .flat(2);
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
