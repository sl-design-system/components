import { type CSSResultGroup, LitElement, type TemplateResult, html } from 'lit';
import { type PageToc } from '../page-toc/page-toc.js';
import { NavGroup } from './nav-group.js';
import { NavItem } from './nav-item.js';
import styles from './site-nav.css' with { type: 'css' };

const insideStorybook = location.pathname.startsWith('/iframe.html');

export class SiteNav extends LitElement {
  /** @internal */
  static styles: CSSResultGroup = styles;

  override connectedCallback(): void {
    super.connectedCallback();

    // The Navigation API isn't in every browser; without it, links do full page loads
    if ('navigation' in window) {
      navigation.addEventListener('navigate', this.#onNavigate);
    }
  }

  override disconnectedCallback(): void {
    if ('navigation' in window) {
      navigation.removeEventListener('navigate', this.#onNavigate);
    }

    super.disconnectedCallback();
  }

  override render(): TemplateResult {
    return html`
      <nav aria-label="Site navigation">
        <a
          @click=${this.#onSkipLinkClick}
          @keydown=${this.#onSkipLinkKeydown}
          class="skip-link"
          href="#main-content">
          Skip to main content
        </a>
        <slot></slot>
      </nav>
    `;
  }

  /**
   * Moves focus to the main content. This is done in code instead of following the link, so the URL
   * keeps no hash and the full-screen menu on small screens closes.
   */
  #onSkipLinkClick(event: Event): void {
    const main = document.querySelector<HTMLElement>('#main-content, main');
    if (!main) {
      return;
    }

    event.preventDefault();

    // Close the full-screen menu first, since that moves focus back to the menu button
    this.#closestDialog()?.close();

    if (!main.hasAttribute('tabindex')) {
      main.tabIndex = -1;
    }

    main.focus();
  }

  /** Links only follow Enter, but people expect Space to work too instead of scrolling the page. */
  #onSkipLinkKeydown(event: KeyboardEvent & { target: HTMLAnchorElement }): void {
    if (event.key === ' ') {
      event.preventDefault();
      event.target.click();
    }
  }

  /**
   * Finds the dialog this is shown in, such as the full-screen menu of the sidebar. The sidebar
   * slots this into its dialog, so `closest()` won't do: it doesn't follow slots.
   */
  #closestDialog(): HTMLDialogElement | null {
    const parentOf = (el: Element): Element | null => {
      const root = el.getRootNode();

      return el.assignedSlot ?? el.parentElement ?? (root instanceof ShadowRoot ? root.host : null);
    };

    let el = parentOf(this);
    while (el && !(el instanceof HTMLDialogElement)) {
      el = parentOf(el);
    }

    return el;
  }

  #onNavigate = (event: NavigateEvent): void => {
    // Return early if the event can't be intercepted or is a download request
    if (!event.canIntercept || event.downloadRequest !== null) {
      return;
    }

    // Return early if the navigation is just a hash change on the same page
    if (!insideStorybook && event.hashChange) {
      return;
    }

    // Only content pages can swap in new content; let other pages (such as the homepage) and
    // reloads (see below) do a normal page load
    if (
      !insideStorybook &&
      (event.navigationType === 'reload' || !document.querySelector('main.content'))
    ) {
      return;
    }

    // Capture old active item before removing; a group whose heading links to a page (such as
    // Design tokens) can be the active item too
    const oldActiveItem = this.querySelector<NavItem | NavGroup>(
      'doc-nav-item[active], doc-nav-group[href][active]'
    );

    // Remove the active state from the currently active item, if any
    oldActiveItem?.removeAttribute('active');

    // Determine the active nav-item: either the clicked one or the one matching the destination URL
    const rootNode = event.sourceElement?.getRootNode(),
      clickedItem = rootNode instanceof ShadowRoot ? rootNode.host : null,
      destinationPath = new URL(event.destination.url).pathname.replace(/\/$/, ''),
      activeItem =
        clickedItem ??
        Array.from(
          this.querySelectorAll<NavItem | NavGroup>('doc-nav-item, doc-nav-group[href]')
        ).find(
          item =>
            item.href &&
            new URL(item.href, location.href).pathname.replace(/\/$/, '') === destinationPath
        ) ??
        null;

    activeItem?.setAttribute('active', '');

    // In Storybook, just update the URL and let Storybook handle the rest
    if (insideStorybook) {
      return;
    }

    event.intercept({
      handler: async () => {
        await this.#updateNavTree(oldActiveItem, activeItem);

        const response = await fetch(new URL(event.destination.url)),
          text = await response.text(),
          doc = new DOMParser().parseFromString(text, 'text/html'),
          newContent = doc.querySelector('main.content'),
          currentContent = document.querySelector('main.content');

        if (newContent && currentContent) {
          document.title = doc.title;
          currentContent.innerHTML = newContent.innerHTML;

          // The page TOC next to the content is outside `main`, so add or remove it to match.
          const newToc = newContent.parentElement?.querySelector(':scope > doc-page-toc'),
            currentToc = currentContent.parentElement?.querySelector(':scope > doc-page-toc');

          if (newToc && !currentToc) {
            currentContent.after(document.importNode(newToc, true));
          } else if (!newToc && currentToc) {
            currentToc.remove();
          }

          document.querySelectorAll<PageToc>('doc-page-toc').forEach(toc => toc.refresh());

          // Scripts added with `innerHTML` don't run, so replace each one with a copy that does,
          // such as the scripts of the code examples.
          currentContent.querySelectorAll('script').forEach(oldScript => {
            const script = document.createElement('script');
            Array.from(oldScript.attributes).forEach(({ name, value }) =>
              script.setAttribute(name, value)
            );
            script.textContent = oldScript.textContent;
            oldScript.replaceWith(script);
          });

          // Scripts that set up the page content (such as the `data-items` of a tree) only ran
          // for the first page, so tell them there is new content to set up.
          currentContent.dispatchEvent(new Event('doc-content-change', { bubbles: true }));
        } else {
          // The destination has a different layout (such as the homepage), so load it in full.
          // The URL is already the destination's, so a reload does that.
          location.reload();
        }
      }
    });
  };

  async #updateNavTree(
    oldActiveItem: NavItem | NavGroup | null,
    activeItem: Element | null
  ): Promise<void> {
    const newAncestors = new Set<Element>();
    let p: Element | null = activeItem?.parentElement ?? null;
    while (p) {
      newAncestors.add(p);
      p = p.parentElement;
    }

    // Start at the old active item itself, so a category or group that was open because it was the
    // active page closes again when the new page is outside it
    let oldParent: Element | null = oldActiveItem === activeItem ? null : (oldActiveItem ?? null);
    while (oldParent) {
      if (!newAncestors.has(oldParent)) {
        if (oldParent instanceof NavItem && oldParent.expandable) {
          oldParent.open = false;
        } else if (oldParent instanceof NavGroup && oldParent.collapsible) {
          oldParent.collapsed = true;
        }
      }
      oldParent = oldParent.parentElement;
    }

    // If the active item is itself an expandable category, expand it as well so
    // navigating to a category page also reveals its children.
    if (activeItem instanceof NavItem && activeItem.expandable) {
      activeItem.open = true;
    } else if (activeItem instanceof NavGroup) {
      activeItem.collapsed = false;
    }

    let parent: Element | null = activeItem?.parentElement ?? null;
    while (parent) {
      if (parent instanceof NavItem && parent.expandable) {
        parent.open = true;
      } else if (parent instanceof NavGroup) {
        parent.collapsed = false;
      }
      parent = parent.parentElement;
    }

    await Promise.resolve();
    activeItem?.scrollIntoView({ block: 'nearest' });
  }
}
