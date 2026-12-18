import { localized, msg, str } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Avatar } from '@sl-design-system/avatar';
import { MenuButton, MenuItem } from '@sl-design-system/menu';
import { ForwardAriaMixin } from '@sl-design-system/shared/mixins/forward-aria.js';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type ReactiveController,
  type TemplateResult,
  html,
  nothing
} from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import styles from './avatar-menu.css' with { type: 'css' };

declare global {
  interface HTMLElementTagNameMap {
    'sl-avatar-menu': AvatarMenu;
  }
}

/**
 * An account menu whose identity and actions are supplied by the consumer.
 *
 * The avatar must have a display-name. Its href, when present, makes the identity a menu link. The
 * avatar's subheading and named slots are copied into the displayed identity. Use text or static
 * markup for this content; event listeners and non-reflected child properties are not copied.
 *
 * @slot avatar - One sl-avatar containing the account identity.
 * @slot default - Menu items, groups and separators.
 * @csspart button - The native trigger button.
 * @csspart menu - The menu panel.
 */
@localized()
export class AvatarMenu extends ForwardAriaMixin(ScopedElementsMixin(LitElement)) {
  static override get scopedElements(): ScopedElementsMap {
    return { 'sl-avatar': Avatar, 'sl-menu-button': MenuButton, 'sl-menu-item': MenuItem };
  }

  static override styles: CSSResultGroup = styles;

  #avatar?: Avatar;
  #avatarController: ReactiveController = { hostUpdated: () => this.requestUpdate() };
  #observer = new MutationObserver(() => this.requestUpdate());

  /** Whether the menu trigger is disabled. */
  @property({ type: Boolean, reflect: true }) disabled = false;

  /** @internal */
  @query('sl-menu-button') menuButton!: MenuButton;

  /** @internal */
  @state() private avatarVersion = 0;

  override disconnectedCallback(): void {
    this.#detachAvatar();
    super.disconnectedCallback();
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) {
      this.#connectAvatar();
      this.requestUpdate();
    }
  }

  override async firstUpdated(): Promise<void> {
    await this.menuButton.updateComplete;
    await this.menuButton.button.updateComplete;
    this.menuButton.menu.offset = 8;
    const button = this.menuButton.button.getProxyTarget();
    if (button) {
      this.setProxyTarget(button);
      this.requestUpdate();
    }
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (
      !this.#avatar?.href &&
      this.renderRoot.querySelector('sl-menu-item.identity:focus-within')
    ) {
      const nextItem = this.querySelector<MenuItem>('sl-menu-item');
      (nextItem ?? this.menuButton.button).focus();
    }
  }

  override render(): TemplateResult {
    const avatar = this.#avatar,
      name = avatar?.displayName ?? '',
      label = msg(str`Account menu, ${name}`, { id: 'sl.avatarMenu.accountMenu' });

    const identity = html`
      <sl-avatar
        .color=${avatar?.color}
        .displayInitials=${avatar?.displayInitials}
        .displayName=${avatar?.displayName}
        .emphasis=${avatar?.emphasis}
        .pictureUrl=${avatar?.pictureUrl}
        .shape=${avatar?.shape}
        size="lg">
        ${Array.from(avatar?.childNodes ?? [], node => node.cloneNode(true))}
      </sl-avatar>
    `;

    return html`
      <slot name="avatar" hidden @slotchange=${this.#connectAvatar}></slot>
      <sl-menu-button
        ?disabled=${this.disabled}
        exportparts="internal-button:button, menu"
        position="bottom-end"
        shape="pill">
        <span class="visually-hidden" slot="button">${label}</span>
        <sl-avatar
          slot="button"
          aria-hidden="true"
          .color=${avatar?.color}
          .displayInitials=${avatar?.displayInitials}
          .displayName=${avatar?.displayName}
          .emphasis=${avatar?.emphasis}
          .pictureUrl=${avatar?.pictureUrl}
          .shape=${avatar?.shape}
          image-only>
          ${Array.from(avatar?.querySelectorAll('[slot="fallback"]') ?? [], node => node.cloneNode(true))}
        </sl-avatar>
        ${
          avatar?.href
            ? html`
                <sl-menu-item class="identity" href=${ifDefined(avatar.href)}>
                  ${identity}
                </sl-menu-item>
              `
            : html`<div class="identity static">${identity}</div>`
        }
        ${avatar ? html`<hr />` : nothing}
        <slot></slot>
      </sl-menu-button>
    `;
  }

  #connectAvatar(): void {
    const avatar = this.querySelector<Avatar>('sl-avatar[slot="avatar"]') ?? undefined;
    if (avatar === this.#avatar) return;
    this.#detachAvatar();
    this.#avatar = avatar;
    avatar?.addController(this.#avatarController);
    if (avatar) {
      this.#observer.observe(avatar, {
        attributes: true,
        childList: true,
        characterData: true,
        subtree: true
      });
    }
    this.avatarVersion++;
  }

  #detachAvatar(): void {
    this.#observer.disconnect();
    this.#avatar?.removeController(this.#avatarController);
    this.#avatar = undefined;
  }
}
