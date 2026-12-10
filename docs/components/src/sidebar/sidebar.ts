import { faBars, faXmark } from '@fortawesome/pro-regular-svg-icons';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Icon } from '@sl-design-system/icon';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html
} from 'lit';
import { query, state } from 'lit/decorators.js';
import { Search } from '../search/search.js';
import styles from './sidebar.css' with { type: 'css' };

Icon.register(faBars, faXmark);

/** Below this width the sidebar collapses into a top bar with a full-screen menu. */
export const MOBILE_MEDIA_QUERY = '(width < 640px)';

export class Sidebar extends ScopedElementsMixin(LitElement) {
  /** @internal */
  static get scopedElements(): ScopedElementsMap {
    return {
      'doc-search': Search,
      'sl-icon': Icon
    };
  }

  /** @internal */
  static styles: CSSResultGroup = styles;

  /**
   * Whether this sidebar is itself shown in a menu dialog, such as the one on the homepage. It then
   * always shows the full navigation, instead of a top bar with another menu.
   */
  #inMenu = false;

  #mediaQuery = window.matchMedia(MOBILE_MEDIA_QUERY);

  #onMediaChange = (event: MediaQueryListEvent): void => {
    this.mobile = event.matches && !this.#inMenu;

    if (!this.mobile) {
      this.menu?.close();
    }
  };

  /** In-app navigation only swaps the page content, so close the menu over it. */
  #onNavigateSuccess = (): void => {
    this.menu?.close();
  };

  /** @internal */
  readonly internals = this.attachInternals();

  /** @internal The full-screen menu on small screens. */
  @query('dialog') menu?: HTMLDialogElement;

  /** @internal Whether the sidebar is shown as a top bar with a full-screen menu. */
  @state() mobile = this.#mediaQuery.matches;

  override connectedCallback(): void {
    super.connectedCallback();

    this.#inMenu = !!this.closest('dialog');
    this.mobile = this.#mediaQuery.matches && !this.#inMenu;

    this.#mediaQuery.addEventListener('change', this.#onMediaChange);
    navigation.addEventListener('navigatesuccess', this.#onNavigateSuccess);
  }

  override disconnectedCallback(): void {
    this.#mediaQuery.removeEventListener('change', this.#onMediaChange);
    navigation.removeEventListener('navigatesuccess', this.#onNavigateSuccess);

    super.disconnectedCallback();
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    // The styles follow this state instead of a media query, so a sidebar in a menu keeps its layout
    if (changes.has('mobile')) {
      if (this.mobile) {
        this.internals.states.add('mobile');
      } else {
        this.internals.states.delete('mobile');
      }
    }
  }

  render(): TemplateResult {
    return this.mobile ? this.#renderMobile() : this.#renderDesktop();
  }

  #renderDesktop(): TemplateResult {
    return html`
      <header>${this.#renderLogo()}</header>

      <doc-search></doc-search>

      ${this.#renderNav()}
    `;
  }

  #renderMobile(): TemplateResult {
    return html`
      <header>
        ${this.#renderLogo()}
        <doc-search compact></doc-search>
        <button
          @click=${this.#openMenu}
          aria-label="Open menu"
          aria-haspopup="dialog"
          class="icon-button"
          type="button">
          <sl-icon name="far-bars"></sl-icon>
        </button>
      </header>

      <dialog @close=${this.#onMenuClose} @keydown=${this.#onMenuKeydown} aria-label="Menu">
        <header>
          ${this.#renderLogo()}
          <button
            @click=${this.#closeMenu}
            aria-label="Close menu"
            class="icon-button"
            type="button">
            <sl-icon name="far-xmark"></sl-icon>
          </button>
        </header>

        ${this.#renderNav()}
      </dialog>
    `;
  }

  #renderLogo(): TemplateResult {
    return html`
      <a href="/" aria-label="SL Design System">
        <img
          class="logo-light"
          src="/assets/logo-black.svg"
          alt="SL Design System"
          width="179"
          height="32" />
        <img
          class="logo-dark"
          src="/assets/logo.svg"
          alt="SL Design System"
          width="179"
          height="32" />
      </a>
    `;
  }

  /** The slotted `<doc-site-nav>` holds the navigation; this only lets it scroll. */
  #renderNav(): TemplateResult {
    return html`
      <div class="nav">
        <slot></slot>
      </div>
    `;
  }

  #openMenu(): void {
    this.menu?.showModal();
    document.documentElement.style.overflow = 'hidden';

    // Bring the current page into view, since the menu can be long.
    requestAnimationFrame(() => {
      this.querySelector('doc-nav-item[active]')?.scrollIntoView({ block: 'center' });
    });
  }

  #closeMenu(): void {
    this.menu?.close();
  }

  #onMenuClose(): void {
    document.documentElement.style.overflow = '';
  }

  #onMenuKeydown(event: KeyboardEvent): void {
    // Only handle Escape aimed at the menu itself, not at something inside it.
    if (event.key === 'Escape' && event.composedPath()[0] === this.menu) {
      event.preventDefault();
      this.#closeMenu();
    }
  }
}
