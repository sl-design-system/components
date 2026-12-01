import { faGithub } from '@fortawesome/free-brands-svg-icons';
import { faBars, faMagnifyingGlass, faXmark } from '@fortawesome/pro-regular-svg-icons';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Icon } from '@sl-design-system/icon';
import { type CSSResultGroup, LitElement, type TemplateResult, html, nothing } from 'lit';
import { query, state } from 'lit/decorators.js';
import { Search } from '../search/search.js';
import { SiteNav } from '../site-nav/site-nav.js';
import { ThemeSwitch } from '../theme-switch/theme-switch.js';
import styles from './sidebar.css' with { type: 'css' };

Icon.register(faBars, faGithub, faMagnifyingGlass, faXmark);

/** Below this width the sidebar collapses into a top bar with a full-screen menu. */
export const MOBILE_MEDIA_QUERY = '(width < 640px)';

export class Sidebar extends ScopedElementsMixin(LitElement) {
  /** @internal */
  static get scopedElements(): ScopedElementsMap {
    return {
      'doc-search': Search,
      'doc-site-nav': SiteNav,
      'doc-theme-switch': ThemeSwitch,
      'sl-icon': Icon
    };
  }

  /** @internal */
  static styles: CSSResultGroup = styles;

  #mediaQuery = window.matchMedia(MOBILE_MEDIA_QUERY);

  #onMediaChange = (event: MediaQueryListEvent): void => {
    this.mobile = event.matches;

    if (!this.mobile) {
      this.menu?.close();
    }
  };

  /** @internal The full-screen menu on small screens. */
  @query('dialog') menu?: HTMLDialogElement;

  /** @internal Whether the sidebar is shown as a top bar with a full-screen menu. */
  @state() mobile = this.#mediaQuery.matches;

  /** @internal The search; on small screens it lives in the top bar. */
  @query('doc-search') search?: Search;

  override connectedCallback(): void {
    super.connectedCallback();

    this.#mediaQuery.addEventListener('change', this.#onMediaChange);
  }

  override disconnectedCallback(): void {
    this.#mediaQuery.removeEventListener('change', this.#onMediaChange);

    super.disconnectedCallback();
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

        <button @click=${this.#onSearchClick} class="search-button" type="button">
          <sl-icon name="far-magnifying-glass"></sl-icon>
          Search docs
        </button>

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

  #renderNav(): TemplateResult {
    return html`
      <doc-site-nav>
        <slot></slot>
      </doc-site-nav>

      <footer>
        <a
          href="https://github.com/sl-design-system/components"
          target="_blank"
          rel="noopener noreferrer"
          aria-label=${this.mobile ? nothing : 'GitHub'}>
          <sl-icon name="fab-github"></sl-icon>
          ${this.mobile ? html`<span>GitHub</span>` : nothing}
        </a>
        <doc-theme-switch></doc-theme-switch>
      </footer>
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
    // Only close the menu itself; the search dialog handles its own Escape.
    if (event.key === 'Escape' && event.composedPath()[0] === this.menu) {
      event.preventDefault();
      this.#closeMenu();
    }
  }

  #onSearchClick(): void {
    this.#closeMenu();
    this.search?.show();
  }
}
