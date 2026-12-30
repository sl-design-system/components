import { type EventEmitter, event } from '@sl-design-system/shared';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html,
  nothing
} from 'lit';
import { property } from 'lit/decorators.js';
import styles from './menu-item-group.css' with { type: 'css' };
import { MenuItem, type SlSubmenuChangeEvent } from './menu-item.js';
import { ownSubmenus } from './own-submenus.js';

declare global {
  interface GlobalEventHandlersEventMap {
    'sl-menu-items-change': SlMenuItemsChangeEvent;
  }

  interface HTMLElementTagNameMap {
    'sl-menu-item-group': MenuItemGroup;
  }
}

export type SlMenuItemsChangeEvent = CustomEvent<void>;

/**
 * A group of menu items, use this if you want to group menu items in a menu with other menu items.
 *
 * @slot default - The menu items within a group.
 * @slot header - The header of the group.
 * @csspart heading - The heading of the group.
 */
export class MenuItemGroup extends LitElement {
  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** The slotted menu items. */
  #menuItems: MenuItem[] = [];

  /** The optional heading for the group. */
  @property() heading?: string;

  /** @internal Notifies the parent menu when the group's items change. */
  @event({ name: 'sl-menu-items-change', composed: false })
  menuItemsChangeEvent!: EventEmitter<SlMenuItemsChangeEvent>;

  /** Determines whether if and how many menu items can be selected within this group. */
  @property() selects?: 'single' | 'multiple';

  override connectedCallback(): void {
    super.connectedCallback();

    this.role = 'group';
    this.#updateAriaLabel();
  }

  protected override update(changes: PropertyValues<this>): void {
    super.update(changes);

    if (changes.has('heading')) {
      this.#updateAriaLabel();
    }
  }

  override render(): TemplateResult {
    return html`
      <div part="wrapper">
        <slot name="header" @slotchange=${this.#onHeaderSlotchange}
          >${
            this.heading
              ? html`<div aria-hidden="true" class="heading" part="heading">${this.heading}</div>`
              : nothing
          }</slot
        >
        <slot
          @slotchange=${this.#onSlotchange}
          @sl-select=${this.#onSelect}
          @sl-submenu-change=${this.#onSubmenuChange}></slot>
      </div>
    `;
  }

  #updateAriaLabel(): void {
    const slottedHeader = this.querySelector('[slot="header"]');
    const headerText = slottedHeader?.textContent?.trim();

    if (headerText) {
      this.setAttribute('aria-label', headerText);
    } else if (this.heading) {
      this.setAttribute('aria-label', this.heading);
    } else {
      this.removeAttribute('aria-label');
    }
  }

  #onHeaderSlotchange(): void {
    this.#updateAriaLabel();
  }

  #onSelect(event: Event): void {
    if (!this.selects) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (this.selects === 'single') {
      this.#menuItems.forEach(item => {
        if (item !== event.target) {
          item.selected = false;
        }
      });
    }
  }

  #onSlotchange(event: Event & { target: HTMLSlotElement }): void {
    const elements = event.target.assignedElements({ flatten: true });

    this.#menuItems = elements.filter(
      (element): element is MenuItem => element instanceof MenuItem
    );

    ownSubmenus(this, elements);

    this.menuItemsChangeEvent.emit();
  }

  #onSubmenuChange(event: SlSubmenuChangeEvent & { currentTarget: HTMLSlotElement }): void {
    event.stopPropagation();

    ownSubmenus(this, event.currentTarget.assignedElements({ flatten: true }));
  }
}
