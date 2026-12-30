import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Icon } from '@sl-design-system/icon';
import {
  type EventEmitter,
  EventsController,
  ShortcutController,
  event,
  isPopoverOpen
} from '@sl-design-system/shared';
import { SlSelectEvent } from '@sl-design-system/shared/events.js';
import { Switch } from '@sl-design-system/switch';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html,
  nothing
} from 'lit';
import { property, query, state } from 'lit/decorators.js';
import styles from './menu-item.css' with { type: 'css' };
import { Menu } from './menu.js';

declare global {
  interface GlobalEventHandlersEventMap {
    'sl-submenu-change': SlSubmenuChangeEvent;
  }

  interface HTMLElementTagNameMap {
    'sl-menu-item': MenuItem;
  }
}

export type MenuItemVariant = 'default' | 'danger';
export type MenuItemEmphasis = 'subtle' | 'bold';
export type SlSubmenuChangeEvent = CustomEvent<void>;

/**
 * Menu item component for use inside a menu.
 *
 * @csspart wrapper - The wrapper around the menu item content.
 *
 * @slot default - Content to display inside the menu item.
 * @slot submenu - The menu items that will be displayed when the menu item is shown.
 */
export class MenuItem extends ScopedElementsMixin(LitElement) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-icon': Icon,
      'sl-switch': Switch
    };
  }

  /** @internal The default offset of the submenu to the menu item. */
  static submenuOffset = 0;

  /** @internal */
  static override styles: CSSResultGroup = styles;

  // oxlint-disable-next-line no-unused-private-class-members
  #events = new EventsController(this, {
    click: {
      handler: this.#onClick,
      options: { capture: true }
    },
    keydown: {
      handler: this.#onKeydown,
      options: { capture: true }
    },
    pointerenter: this.#onPointerenter
  });

  /** Shortcut controller. */
  #shortcut = new ShortcutController(this);

  /** @internal Emits the current selected state as a boolean when the user toggles the menu item. */
  @event({ name: 'sl-select' }) selectEvent!: EventEmitter<SlSelectEvent>;

  /** Whether this menu item has been selected. */
  @property({ type: Boolean, reflect: true }) selected?: boolean;

  /** Whether this menu item can be selected. */
  @property({ type: Boolean }) selectable?: boolean;

  /** Keyboard shortcut for activating this menu item. */
  @property() shortcut?: string;

  /**
   * @internal The menu that directly contains this menu item, set by the parent menu. Used to
   * find the containing menu even when it's hosted in another component's shadow root (e.g.
   * `sl-menu-button`), where `closest('sl-menu')` cannot cross the shadow boundary.
   */
  menu?: Menu;

  /** @internal The sub menu, if present. */
  @state() submenu?: Menu;

  /**
   * @internal Notifies the containing menu or group when the submenu changes, so it can own the
   * submenu (see `ownSubmenus`).
   */
  @event({ name: 'sl-submenu-change', composed: false })
  submenuChangeEvent!: EventEmitter<SlSubmenuChangeEvent>;

  /** Whether this menu-item should be rendered as a switch. */
  @property({ type: Boolean, reflect: true }) switch?: boolean;

  /** @internal The emphasis, inherited from the menu. */
  @property({ reflect: true }) emphasis?: MenuItemEmphasis;

  /** @internal The switch, if this menu-item is rendered as one. */
  @query('sl-switch') switchElement?: Switch;

  /** The variant of the menu item. */
  @property({ reflect: true }) variant?: MenuItemVariant;

  get #disabled(): boolean {
    return this.ariaDisabled === 'true';
  }

  override connectedCallback(): void {
    super.connectedCallback();

    this.role = 'menuitem';
    this.setAttribute('tabindex', '0');
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (changes.has('shortcut')) {
      if (this.shortcut) {
        this.setAttribute('aria-keyshortcuts', this.#shortcut.renderAsText(this.shortcut));
        this.#shortcut.bind({ [this.shortcut]: this.#onShortcut.bind(this) });
      } else {
        this.removeAttribute('aria-keyshortcuts');
        this.#shortcut.unbind();
      }
    }

    if (changes.has('selectable') || changes.has('switch')) {
      const selectMode = this.parentElement?.matches('[selects="single"]')
        ? 'menuitemradio'
        : 'menuitemcheckbox';
      this.role = this.switch ? 'menuitemcheckbox' : this.selectable ? selectMode : 'menuitem';
    }

    if (changes.has('selectable') || changes.has('switch') || changes.has('selected')) {
      if (this.selectable || this.switch) {
        this.setAttribute('aria-checked', (this.selected || false).toString());
      } else {
        this.removeAttribute('aria-checked');
      }
    }

    if (changes.has('submenu')) {
      if (this.submenu) {
        this.setAttribute('aria-expanded', this.submenu?.matches(':popover-open').toString());
        this.setAttribute('aria-haspopup', 'menu');
        this.setAttribute('aria-controls', this.submenu.id);
      } else {
        this.removeAttribute('aria-expanded');
        this.removeAttribute('aria-haspopup');
        this.removeAttribute('aria-controls');
      }
    }
  }

  override render(): TemplateResult {
    return html`
      <div @pointermove=${this.#onPointermove} class="container">
        <div aria-hidden="true" class="safe-triangle"></div>
        <div part="wrapper">
          ${
            this.switch
              ? html`
                  <sl-switch
                    aria-hidden="true"
                    ?checked=${this.selected}
                    @pointerdown=${this.#onSwitchPointerDown}
                    @sl-change=${this.#onSwitchChange}
                    ?disabled=${this.#disabled}
                    reverse
                    size="sm"
                    tabindex="-1"
                    ><slot></slot
                  ></sl-switch>
                `
              : html`
                  ${this.selectable && this.selected ? html`<sl-icon name="check"></sl-icon>` : nothing}
                  <slot></slot>
                  ${
                    this.shortcut
                      ? html`
                          <kbd aria-hidden="true"
                            >${this.#shortcut.renderAsLabel(this.shortcut)}</kbd
                          >
                        `
                      : nothing
                  }
                  ${this.submenu ? html`<sl-icon name="chevron-right"></sl-icon>` : nothing}
                `
          }
        </div>
      </div>
      <slot @slotchange=${this.#onSubmenuChange} name="submenu"></slot>
    `;
  }

  #onClick(event: Event): void {
    if (this.submenu && event.composedPath().includes(this.submenu)) {
      return;
    }

    if (this.#disabled) {
      event.preventDefault();
      event.stopImmediatePropagation();

      return;
    }

    if (this.submenu) {
      event.preventDefault();
      event.stopPropagation();

      /**
       * At the moment, we cannot prevent the submenu from closing when clicking on this menu item.
       * In the future when `beforetoggle` has a `relatedTarget` attribute, we can detect if the
       * user clicks on this menuitem and prevent the submenu from closing.
       *
       * We need to delay the submenu opening because it may also be closing at this time.
       */
      setTimeout(() => this.#showSubMenu(), 100);
    } else if (this.switch) {
      // The switch already toggles itself when clicked directly, so only toggle it here
      // when the click landed elsewhere on the menu item.
      if (!event.composedPath().some(el => (el as Element).matches?.('label#toggle,div#label'))) {
        event.stopPropagation();
        this.switchElement?.toggle();
      }
    } else if (this.selectable) {
      const selectModeSingle = this.parentElement?.matches('[selects="single"]');
      if (!selectModeSingle || (selectModeSingle && !this.selected)) {
        this.selected = !this.selected;
        this.selectEvent.emit(this.selected);
      }
    }
  }

  #onKeydown(event: KeyboardEvent): void {
    if (this.submenu && event.composedPath().includes(this.submenu)) {
      return;
    }

    if (this.#disabled) {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        event.stopImmediatePropagation();
      }

      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();

      if (this.submenu) {
        this.#showSubMenu(true);
      } else {
        this.click();
      }
    } else if (event.key === 'ArrowRight' && this.submenu) {
      event.preventDefault();
      event.stopPropagation();

      this.#showSubMenu(true);
    }
  }

  #onPointerenter(): void {
    if (this.#disabled) {
      return;
    }

    this.#showSubMenu();
  }

  #onPointermove(event: PointerEvent): void {
    if (this.submenu && isPopoverOpen(this.submenu)) {
      this.#calculateSafeTriangle(event);
    }
  }

  #onShortcut(event: KeyboardEvent): void {
    if (this.#disabled) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    this.click();
  }

  #onSwitchChange(event: Event & { target: Switch }): void {
    event.stopPropagation();

    this.selected = event.target.checked;
    this.selectEvent.emit(this.selected);
  }

  #onSwitchPointerDown(event: PointerEvent): void {
    // Keep focus on the menu item. In Safari, losing focus closes the menu before the click.
    event.preventDefault();
  }

  #onSubmenuChange(event: Event & { target: HTMLSlotElement }): void {
    this.submenu = event.target
      .assignedElements({ flatten: true })
      .find((node): node is Menu => node instanceof Menu);

    if (this.submenu) {
      this.submenu.anchorElement = this;
      this.submenu.offset = MenuItem.submenuOffset;

      this.submenu.addEventListener('beforetoggle', () => {
        this.setAttribute('aria-expanded', (!this.submenu?.matches(':popover-open')).toString());
      });
    }

    this.submenuChangeEvent.emit();
  }

  #showSubMenu(focus?: boolean): void {
    if (!this.submenu) {
      return;
    }

    this.submenu?.showPopover();

    if (focus) {
      this.submenu?.focus();
    }
  }

  /**
   * Calculate a "safe triangle" for the submenu to a user can safely move his cursor from the
   * trigger to the submenu without the submenu closing. See
   * https://www.smashingmagazine.com/2023/08/better-context-menus-safe-triangles
   */
  #calculateSafeTriangle(event: PointerEvent): void {
    const side = this.submenu?.getPositionSide();

    if (!side || !this.submenu) {
      return;
    }

    const rect = this.getBoundingClientRect(),
      submenuRect = this.submenu.getBoundingClientRect(),
      insetBlockStart = Math.floor(Math.min(rect.top, submenuRect.top)),
      blockSize = Math.ceil(Math.max(rect.bottom, submenuRect.bottom) - insetBlockStart);

    let inlineSize = 0,
      inset = '',
      polygon = '';
    if (side === 'right') {
      const insetInlineStart = Math.floor(rect.left);

      inlineSize = Math.floor(submenuRect.left - rect.left);
      inset = `${insetBlockStart}px auto auto ${insetInlineStart}px`;
      polygon = `${event.clientX - insetInlineStart}px ${event.clientY - insetBlockStart}px, 100% 0, 100% 100%`;
    } else if (side === 'left') {
      const insetInlineStart = Math.floor(submenuRect.right);

      inlineSize = Math.floor(rect.right - submenuRect.right);
      inset = `${insetBlockStart}px auto auto ${insetInlineStart}px`;
      polygon = `${event.clientX - insetInlineStart}px ${event.clientY - insetBlockStart}px, 0 100%, 0 0`;
    } else {
      console.warn('Unsupported submenu placement: ', side);
      return;
    }

    const safeTriangle = this.renderRoot.querySelector<HTMLElement>('.safe-triangle')!;
    safeTriangle.style.blockSize = `${blockSize}px`;
    safeTriangle.style.clipPath = `polygon(${polygon})`;
    safeTriangle.style.inlineSize = `${inlineSize}px`;
    safeTriangle.style.inset = inset;
  }
}
