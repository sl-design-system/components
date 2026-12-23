import { localized, msg } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Icon } from '@sl-design-system/icon';
import { Menu, MenuButton, MenuItem } from '@sl-design-system/menu';
import {
  type EventEmitter,
  RovingTabindexController,
  event,
  getScrollParent
} from '@sl-design-system/shared';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html,
  nothing
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import styles from './tab-group.css' with { type: 'css' };
import { TabPanel } from './tab-panel.js';
import { Tab } from './tab.js';

declare global {
  interface GlobalEventHandlersEventMap {
    'sl-tab-change': SlTabChangeEvent;
  }

  interface HTMLElementTagNameMap {
    'sl-tab-group': TabGroup;
  }
}

export type SlTabChangeEvent = CustomEvent<number>;

export type TabsActivation = 'auto' | 'manual';

export type TabsAlignment = 'start' | 'center' | 'end' | 'stretch';

export type TabMenuItem = {
  tab: Tab;
  disabled?: boolean;
  title: string;
  subtitle?: string;
};

const OBSERVER_OPTIONS: MutationObserverInit = {
  attributes: true,
  subtree: true,
  attributeFilter: ['selected'],
  attributeOldValue: true
};

let nextUniqueId = 0;

/**
 * A tab group component that can contain tabs and tab panels.
 *
 * ```html
 * <sl-tab-group>
 *   <sl-tab>First tab</sl-tab>
 *   <sl-tab selected>Second tab</sl-tab>
 *
 *   <sl-tab-panel>Content of tab 1</sl-tab-panel>
 *   <sl-tab-panel>Content of tab 2</sl-tab-panel>
 * </sl-tab-group>
 * ```
 *
 * @csspart container - The container for the tabs.
 * @csspart wrapper - Wraps the scroll container and menu button.
 * @csspart scroller - The scroll container of the tabs.
 * @csspart tablist - The tablist element which also contains the active tab indicator
 * @csspart panels - The container for the tab panels. Use this part to set the background color of all panels at once.
 *
 * @cssprop --sl-tab-group-menu-min-inline-size - The minimum inline size of the menu.
 * @cssprop --sl-tab-group-menu-max-inline-size - The maximum inline size of the menu.
 *
 * @slot default - Tab panels or other tab content here.
 * @slot tabs - The tabs to display.
 */
@localized()
export class TabGroup extends ScopedElementsMixin(LitElement) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-icon': Icon,
      'sl-menu-button': MenuButton,
      'sl-menu-item': MenuItem,
      'sl-tab': Tab,
      'sl-tab-panel': TabPanel
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** Unique prefix ID for each component in the light DOM. */
  #idPrefix = `sl-tab-group-${nextUniqueId++}`;

  /** Menu element, is shown when the tabs are overflowing. */
  #menu?: Menu;

  /**
   * Observe changes to the selected tab and update accordingly. This observer is necessary for
   * changes to the selected tab that are made programmatically. Selected changes made by the user
   * are handled by the click event listener.
   */
  #mutationObserver = new MutationObserver(entries => {
    const selected = entries.find(
      entry =>
        entry.attributeName === 'selected' &&
        entry.oldValue === null &&
        entry.target instanceof Tab &&
        entry.target.parentElement === this
    );

    const deselected = entries.find(
      entry =>
        entry.attributeName === 'selected' &&
        entry.target instanceof Tab &&
        entry.target.parentElement === this &&
        !entry.target.hasAttribute('selected')
    );

    // Update the selected tab with the observer turned off to avoid loops
    this.#mutationObserver?.disconnect();

    if (selected) {
      this.#updateSelectedTab(selected.target as Tab);
    } else if (deselected) {
      this.#updateSelectedTab();
    }

    this.#mutationObserver?.observe(this, OBSERVER_OPTIONS);

    this.#scrollToTabPanelStart();
  });

  /**
   * Observe changes to the size of the tablist so: - we can determine when to display an overflow
   * menu with tab items - we know when we need to reposition the active tab indicator
   */
  #resizeObserver = new ResizeObserver(entries => {
    const hostResized = entries.some(entry => entry.target === this);

    const scrollerResized = entries.some(
      entry => entry.target instanceof HTMLElement && entry.target.matches('[part="scroller"]')
    );

    // This is needed to prevent the 'ResizeObserver loop completed with undelivered notifications' error
    requestAnimationFrame(() => {
      this.#shouldAnimate = false;
      this.#updateSize(hostResized, scrollerResized);
      this.#shouldAnimate = true;

      if (this.selectedTab) {
        this.#updateSelectedTab(this.selectedTab, false);
      }
    });
  });

  /** Manage keyboard navigation between tabs. */
  #rovingTabindexController = new RovingTabindexController<Tab>(this, {
    elements: () => this.tabs ?? [],
    elementEnterAction: (el: Tab) => this.#scrollIntoViewIfNeeded(el),
    focusInIndex: (elements: Tab[]) => {
      const index = elements.findIndex(el => el.selected);

      return index === -1 ? 0 : index;
    },
    // Disabled tabs stay focusable, so assistive technology users can discover them
    isFocusableElement: () => true,
    listenerScope: (): HTMLElement =>
      this.renderRoot.querySelector('[part="tablist"]') as HTMLElement
  });

  /** Determines whether the active tab indicator should animate. */
  #shouldAnimate = false;

  /** Timeout id, to be used with `clearTimeout`. */
  #timeoutId?: ReturnType<typeof setTimeout>;

  /**
   * Determines when the contents of a tab is shown. Auto means the contents will be shown when the
   * tab is focused. Manual means the user has to activate the tab first by clicking or using the
   * keyboard.
   *
   * For backwards compatibility, the default is 'manual'.
   *
   * @default 'manual'
   */
  @property() activation?: TabsActivation;

  /**
   * The alignment of tabs within the wrapper.
   *
   * @default 'start'
   */
  @property({ attribute: 'align-tabs', reflect: true }) alignTabs?: TabsAlignment;

  /** @internal The menu items to render when the tabs are overflowing. */
  @state() menuItems?: TabMenuItem[];

  /** @internal The currently selected tab. */
  @state() selectedTab?: Tab;

  /** @internal Whether the menu button needs to be shown. */
  @state() showMenu = false;

  /** @internal Emits when the tab has been selected/changed. */
  @event({ name: 'sl-tab-change' }) tabChangeEvent!: EventEmitter<SlTabChangeEvent>;

  /** @internal The slotted tabs. */
  @state() tabPanels?: TabPanel[];

  /** @internal The slotted tabs. */
  @state() tabs?: Tab[];

  /**
   * Renders the tabs vertically instead of the default horizontal.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true }) vertical?: boolean;

  override disconnectedCallback(): void {
    if (this.#timeoutId) {
      clearTimeout(this.#timeoutId);
      this.#timeoutId = undefined;
    }

    this.#resizeObserver.disconnect();
    this.#mutationObserver.disconnect();

    super.disconnectedCallback();
  }

  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    this.#mutationObserver.observe(this, OBSERVER_OPTIONS);

    // We want to observe the size of the component so we can scroll the selected
    // tab into view if needed.
    this.#resizeObserver.observe(this);

    // Delay ensures the DOM is fully rendered and layout is stable before running scroll and indicator logic,
    // improving compatibility with Firefox and preventing visual glitches.
    this.#timeoutId = setTimeout(() => {
      const scroller = this.renderRoot.querySelector('[part="scroller"]') as HTMLElement;

      // Manually trigger the scroll event handler the first time,
      // so that the fade elements are shown if necessary.
      this.#onScroll(scroller);

      // We want to observe the size of the scroller, not the
      // container or wrapper. The scroller is the element that
      // changes size for example when fonts are loaded. The
      // other elements do not change size while the scroller does.
      this.#resizeObserver.observe(scroller);

      // Manually trigger the scroll event handler the first time,
      // so that the fade elements are shown if necessary.
      this.#onScroll(scroller);

      if (this.selectedTab) {
        this.#updateSelectedTab(this.selectedTab, false);
        this.#scrollToTabPanelStart();
      }
    }, 50);
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (changes.has('alignTabs')) {
      this.#shouldAnimate = false;
      this.#updateSelectionIndicator();
      this.#shouldAnimate = true;
    }
  }

  override render(): TemplateResult {
    return html`
      <div part="container">
        <div part="wrapper">
          <div class="fade-container">
            <div class="fade fade-start"></div>
            <div class="fade fade-end"></div>
            <div
              @scroll=${(event: Event) => this.#onScroll(event.target as HTMLElement)}
              part="scroller"
              tabindex="-1">
              <div
                @click=${this.#onClick}
                @focusin=${this.#onFocusin}
                @keydown=${this.#onKeydown}
                part="tablist"
                role="tablist">
                <span class="indicator" role="presentation"></span>
                <slot @slotchange=${this.#onTabSlotChange} name="tabs"></slot>
              </div>
            </div>
          </div>
          ${
            this.showMenu
              ? html`
                  <sl-menu-button
                    @keydown=${this.#onKeydown}
                    aria-label=${msg('Show all', { id: 'sl.tabs.showAll' })}
                    fill="ghost">
                    <sl-icon name="ellipsis" slot="button"></sl-icon>
                    ${this.menuItems?.map(
                      menuItem => html`
                        <sl-menu-item
                          @click=${() => this.#onMenuItemClick(menuItem.tab)}
                          aria-disabled=${ifDefined(menuItem.disabled ? 'true' : undefined)}>
                          ${menuItem.title}
                        </sl-menu-item>
                      `
                    )}
                  </sl-menu-button>
                `
              : nothing
          }
        </div>
      </div>
      <div part="panels">
        <slot @slotchange=${this.#onTabPanelSlotChange}></slot>
      </div>
    `;
  }

  #onClick(event: Event & { target: HTMLElement }): void {
    const tab = event.target.closest('sl-tab');

    if (!tab || tab.disabled) {
      return;
    }

    this.#updateSelectedTab(tab);
    this.#scrollToTabPanelStart();
  }

  #onFocusin(event: FocusEvent): void {
    if (
      event.target instanceof Tab &&
      !event.target.disabled &&
      this.selectedTab !== event.target &&
      this.activation === 'auto'
    ) {
      this.#updateSelectedTab(event.target);
    }
  }

  #onKeydown(event: KeyboardEvent & { target: HTMLElement }): void {
    if (!['Enter', ' '].includes(event.key)) {
      return;
    }

    const tab = event.target.closest('sl-tab');

    if (!(tab instanceof Tab) || tab.disabled) {
      return;
    }

    this.#updateSelectedTab(tab);
    this.#scrollToTabPanelStart();
  }

  #onMenuItemClick(tab: Tab): void {
    if (tab.disabled) {
      return;
    }

    if (tab.href) {
      tab.renderRoot.querySelector('a')?.click();
    }

    tab.click();
  }

  #onScroll(scroller: HTMLElement): void {
    let scrollStart = false,
      scrollEnd = false;

    if (this.vertical) {
      const { clientHeight, scrollTop, scrollHeight } = scroller,
        scrollable = scrollHeight > clientHeight;

      scrollStart = scrollable && scrollTop > 0;
      scrollEnd = scrollable && Math.round(scrollTop + clientHeight) < scrollHeight;
    } else {
      const { clientWidth, scrollLeft, scrollWidth } = scroller,
        scrollable = scrollWidth > clientWidth;

      scrollStart = scrollable && scrollLeft > 0;
      scrollEnd = scrollable && Math.round(scrollLeft + clientWidth) < scrollWidth;
    }

    this.toggleAttribute('scroll-start', scrollStart);
    this.toggleAttribute('scroll-end', scrollEnd);

    // Keep the indicator aligned while the scroller moves
    if (this.selectedTab) {
      this.#updateSelectionIndicator();
    }
  }

  #onTabSlotChange(event: Event & { target: HTMLSlotElement }): void {
    this.tabs = event.target
      .assignedElements({ flatten: true })
      .filter((el): el is Tab => el instanceof Tab);
    this.tabs.forEach((tab, index) => {
      tab.id ||= `${this.#idPrefix}-tab-${index + 1}`;
    });

    const selectedTab = this.tabs.find(tab => tab.selected);
    if (selectedTab) {
      this.#updateSelectedTab(selectedTab, false);
      this.#scrollToTabPanelStart();
    }

    this.#rovingTabindexController.clearElementCache();
    this.#linkTabsWithPanels();
  }

  #onTabPanelSlotChange(event: Event & { target: HTMLSlotElement }): void {
    this.tabPanels = event.target
      .assignedElements({ flatten: true })
      .filter((el): el is TabPanel => el instanceof TabPanel);

    this.tabPanels.forEach((panel, index) => {
      panel.id ||= `${this.#idPrefix}-panel-${index + 1}`;
    });

    // Set the no-panels attribute if there are no panels; used for styling
    this.toggleAttribute('no-panels', this.tabPanels.length === 0);

    this.#linkTabsWithPanels();
  }

  #linkTabsWithPanels(): void {
    this.tabs?.forEach((tab, index) => {
      tab.toggleAttribute('selected', tab === this.selectedTab);

      const panel = this.tabPanels?.at(index);
      if (panel) {
        tab.setAttribute('aria-controls', `${this.#idPrefix}-panel-${index + 1}`);
        panel.setAttribute('aria-hidden', tab === this.selectedTab ? 'false' : 'true');
        panel.setAttribute('aria-labelledby', `${this.#idPrefix}-tab-${index + 1}`);
      } else {
        tab.removeAttribute('aria-controls');
      }
    });
  }

  #scrollIntoViewIfNeeded(tab: Tab, behavior?: ScrollBehavior): void {
    const scroller = this.renderRoot.querySelector('[part="scroller"]') as HTMLElement,
      scrollerRect = scroller.getBoundingClientRect(),
      tabRect = tab.getBoundingClientRect();

    if (this.vertical) {
      if (tabRect.top < scrollerRect.top) {
        // The tab is above the top edge of the scroller
        scroller.scrollTo({
          top: scroller.scrollTop + (tabRect.top - scrollerRect.top),
          behavior
        });
      } else if (tabRect.bottom > scrollerRect.bottom) {
        // The tab is below the bottom edge of the scroller
        scroller.scrollTo({
          top: scroller.scrollTop + (tabRect.bottom - scrollerRect.bottom),
          behavior
        });
      }
    } else {
      if (tabRect.left < scrollerRect.left) {
        // The tab is to the left of the left edge of the scroller
        scroller.scrollTo({
          left: scroller.scrollLeft + (tabRect.left - scrollerRect.left),
          behavior
        });
      } else if (tabRect.right > scrollerRect.right) {
        // The tab is to the right of the right edge of the scroller
        scroller.scrollTo({
          left: scroller.scrollLeft + (tabRect.right - scrollerRect.right),
          behavior
        });
      }
    }
  }

  #scrollToTabPanelStart(): void {
    const { bottom: containerBottom = 0 } =
        this.renderRoot.querySelector('[part="container"]')?.getBoundingClientRect() || {},
      { top: wrapperTop = 0 } =
        this.renderRoot.querySelector('[part="wrapper"]')?.getBoundingClientRect() || {},
      { top = 0 } = this.renderRoot.querySelector('[part="panels"]')?.getBoundingClientRect() || {};

    // Scroll to make sure the top of the panel is visible, but don't scroll too far
    // so the tab container/wrapper may become unstuck.
    const scrollParent = getScrollParent(this);
    if (scrollParent) {
      scrollParent.scrollTo({
        top: scrollParent.scrollTop + top - (this.vertical ? wrapperTop : containerBottom)
      });
    }
  }

  #updateSelectedTab(selectedTab?: Tab, emitEvent = true): void {
    if (selectedTab !== this.selectedTab) {
      this.tabs?.forEach(tab => tab.toggleAttribute('selected', tab === selectedTab));

      this.querySelectorAll('sl-tab-panel').forEach(panel => {
        panel.setAttribute(
          'aria-hidden',
          selectedTab?.getAttribute('aria-controls') === panel.id ? 'false' : 'true'
        );
      });

      this.selectedTab = selectedTab;

      if (emitEvent) {
        this.tabChangeEvent.emit(selectedTab ? (this.tabs?.indexOf(selectedTab) ?? 0) : -1);
      }

      this.#updateSelectionIndicator();
    }

    if (selectedTab) {
      this.#scrollIntoViewIfNeeded(selectedTab, emitEvent ? 'smooth' : 'instant');

      requestAnimationFrame(() => {
        this.#updateSelectionIndicator();
      });
    }
  }

  #updateSelectionIndicator(): void {
    const indicator = this.renderRoot.querySelector('.indicator') as HTMLElement;

    if (!this.selectedTab) {
      indicator.style.opacity = '';
      indicator.style.transitionDuration = '0s';
      indicator.style.translate = '';
      indicator.style.inlineSize = '';
      indicator.style.blockSize = '';

      return;
    }

    let start = 0;

    const tab = this.selectedTab,
      scroller = this.renderRoot.querySelector('[part="scroller"]') as HTMLElement;

    if (!tab || !scroller) {
      return;
    }

    // Baseline (first tab) so start = 0 for the first tab even when tabs are centered/end aligned
    const firstTab = this.tabs?.[0],
      baseInline = firstTab ? firstTab.offsetLeft : 0,
      baseBlock = firstTab ? firstTab.offsetTop : 0;

    if (this.vertical) {
      start = tab.offsetTop - baseBlock;
    } else {
      start = tab.offsetLeft - baseInline;
    }

    indicator.style.opacity = '1';
    indicator.style.transitionDuration = this.#shouldAnimate ? '' : '0s';
    indicator.style.transitionProperty = indicator.style.translate === '' ? 'opacity' : '';

    const sizeInline = tab.offsetWidth,
      sizeBlock = tab.offsetHeight;

    if (this.vertical) {
      indicator.style.blockSize = `${sizeBlock}px`;
      indicator.style.inlineSize = '';
      indicator.style.translate = `0 ${start}px`;
    } else {
      indicator.style.inlineSize = `${sizeInline}px`;
      indicator.style.blockSize = '';
      indicator.style.translate = `${start}px`;
    }
  }

  #updateSize(hostResized: boolean, tablistResized: boolean): void {
    if (tablistResized) {
      const scroller = this.renderRoot.querySelector('[part="scroller"]') as HTMLElement,
        tablist = this.renderRoot.querySelector('[part="tablist"]') as HTMLElement,
        showingMenu = !!this.showMenu;

      this.showMenu = this.vertical
        ? tablist.scrollHeight > scroller.offsetHeight
        : tablist.scrollWidth > scroller.offsetWidth;

      if (this.showMenu) {
        const menuBtn = this.renderRoot.querySelector('sl-menu-button');

        this.#menu = menuBtn?.renderRoot?.querySelector('sl-menu') as Menu;
        this.#menu?.addEventListener('toggle', () => {
          this.#rovingTabindexController.clearElementCache();
        });

        this.menuItems = this.tabs?.map(tab => {
          const title = Array.from(tab.childNodes)
            .filter(node => node instanceof Text || (node instanceof Element && !node.slot))
            .reduce((acc, node) => acc + node.textContent?.trim() || '', '');

          const subtitle = Array.from(tab.childNodes)
            .filter(node => node instanceof Element && node.slot === 'subtitle')
            .reduce((acc, node) => acc + node.textContent?.trim() || '', '');

          return { tab, disabled: tab.disabled, title, subtitle };
        });
      } else {
        this.menuItems = undefined;
      }

      // If the visibility of the menu has changed, we need to wait for the next callback
      // of the ResizeObserver to scroll the selected tab into view. Showing/hiding the
      // menu button *will* trigger that callback. If we don't, then the selected tab
      // may not be fully visible.
      if (showingMenu === this.showMenu && this.selectedTab) {
        this.#scrollIntoViewIfNeeded(this.selectedTab, 'auto');
      }
    } else if (hostResized && this.selectedTab) {
      this.#scrollIntoViewIfNeeded(this.selectedTab, 'auto');
    }

    this.#updateSelectionIndicator();
  }
}
