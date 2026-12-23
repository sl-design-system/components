import {
  AnchorController,
  type EventEmitter,
  EventsController,
  type PopoverPosition,
  RovingTabindexController,
  event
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

/**
 * A menu that can be used as a context menu or as a dropdown menu.
 *
 * @csspart menu - The sl-menu element, use this to set for example a min and/or max inline size of the menu
 *
 * @slot default - The menu's content: menu items or menu item groups.
 */
export class Menu extends LitElement {
  /** @internal The default offset of the menu to its anchor. */
  static offset = 6;

  /** @internal */
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** @internal The default margin between the menu and the viewport. */
  static viewportMargin = 8;

  /** Controller for managing anchoring. */
  #anchor = new AnchorController(this, {
    offset: Menu.offset,
    viewportMargin: Menu.viewportMargin
  });

  // oxlint-disable-next-line no-unused-private-class-members
  #events = new EventsController(this, {
    keydown: this.#onKeydown,
    focusout: this.#onFocusout
  });

  /** The menu items. */
  #menuItems: MenuItem[] = [];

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
  @property() position?: PopoverPosition = 'right-start';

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
      this.#anchor.offset = this.offset;
    }

    if (changes.has('position')) {
      this.#anchor.position = this.position;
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

    const placement = this.getAttribute('actual-placement');

    if (
      (placement?.startsWith('right') && event.key === 'ArrowLeft') ||
      (placement?.startsWith('left') && event.key === 'ArrowRight')
    ) {
      this.hidePopover();
      this.anchorElement.focus();
    }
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
