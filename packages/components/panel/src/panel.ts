import { localized, msg } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Button, ButtonFill } from '@sl-design-system/button';
import { Icon } from '@sl-design-system/icon';
import { type EventEmitter, event } from '@sl-design-system/shared';
import { type SlToggleEvent } from '@sl-design-system/shared/events.js';
import { ToolBar } from '@sl-design-system/tool-bar';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import styles from './panel.css' with { type: 'css' };

declare global {
  interface HTMLElementTagNameMap {
    'sl-panel': Panel;
  }
}

export type PanelDensity = 'default' | 'relaxed' | 'plain' | 'comfortable'; // 'plain' and 'comfortable' are deprecated, should be removed in the future

export type PanelElevation = 'none' | 'raised' | 'sunken';

export type TogglePlacement = 'start' | 'end';

/**
 * A container that can be collapsed and expanded.
 *
 * @customElement sl-panel
 *
 * @csspart header - The header of the panel.
 * @csspart wrapper - The wrapper around the heading.
 * @csspart body - The body of the panel.
 * @csspart inner - The inner container of the panel.
 * @csspart content - The content container of the panel.
 * @csspart titles - The container for the heading.
 *
 * @cssprop --sl-panel-content-padding - The padding for the panel content, e.g. set to 0 to have content without any padding.
 *
 * @slot heading - The panel's heading. Use this if the `heading` property does not suffice.
 * @slot aside - Additional content to show in the header; replaces the button bar.
 * @slot actions - The panel's actions; will slot in a tool bar by default.
 * @slot - The panel's content.
 * @slot prefix - Content to show before the heading.
 * @slot suffix - Content to show after the heading.
 */
@localized()
export class Panel extends ScopedElementsMixin(LitElement) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-button': Button,
      'sl-icon': Icon,
      'sl-tool-bar': ToolBar
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** Indicates whether the panel is collapsed or expanded . */
  @property({ type: Boolean, reflect: true }) collapsed?: boolean;

  /** Indicates whether the panel can be collapsed. */
  @property({ type: Boolean, reflect: true }) collapsible?: boolean;

  /**
   * The density of the panel. Note: the `plain` and `comfortable` density values are deprecated and
   * will be removed in the future.
   *
   * @default 'default'
   * @param {'plain' | 'comfortable'} - These density values are deprecated and will be removed in
   *   the future.
   */
  @property({ reflect: true }) density?: PanelDensity;

  /** Will render a horizontal divider between the header and content when set. */
  @property({ type: Boolean, reflect: true }) divider?: boolean;

  /** The elevation style of the panel. */
  @property({ reflect: true }) elevation?: PanelElevation;

  /**
   * The fill of the buttons in the tool-bar.
   *
   * @default 'ghost'
   */
  @property() fill: Extract<ButtonFill, 'ghost' | 'outline'> = 'ghost';

  /**
   * The text shown in the header. Use this property if your heading is a string. If you need more
   * flexibility, such as an icon or other elements, use the `heading` slot.
   */
  @property() heading?: string;

  /** Hide the border around the panel when true. */
  @property({ type: Boolean, reflect: true, attribute: 'no-border' }) noBorder?: boolean;

  /**
   * The placement of the toggle button when it's collapsible.
   *
   * @default `start`
   */
  @property({ reflect: true, attribute: 'toggle-placement' }) togglePlacement?: TogglePlacement;

  /** @internal Emits when the panel expands/collapses. */
  @event({ name: 'sl-toggle' }) toggleEvent!: EventEmitter<SlToggleEvent<boolean>>;

  /**
   * Tracks the active requestAnimationFrame ID for state updates to allow debouncing/cancellations
   * on rapid toggles.
   */
  #toggleRafId?: number;

  /**
   * Tracks whether the `no-transition` attribute was added by the component's internal lifecycle
   * rather than a user.
   */
  #addedNoTransitionInternally = false;

  /** @internal Whether the actions slot has slotted elements. */
  @state() private hasActions = false;

  override connectedCallback(): void {
    super.connectedCallback();

    if (!this.hasUpdated && !this.hasAttribute('no-transition')) {
      this.setAttribute('no-transition', '');
      this.#addedNoTransitionInternally = true;
    }
  }

  override disconnectedCallback(): void {
    if (this.#toggleRafId !== undefined) {
      cancelAnimationFrame(this.#toggleRafId);
      this.#toggleRafId = undefined;
    }

    super.disconnectedCallback();
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (changes.has('heading') || changes.has('collapsible')) {
      this.#onHeaderSlotChange();
    }
  }

  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    requestAnimationFrame(() => {
      if (!this.isConnected) {
        return;
      }

      this.#onHeaderSlotChange();

      // We need to wait for the first render to complete before we can enable transitions
      requestAnimationFrame(() => {
        if (this.isConnected && this.#addedNoTransitionInternally) {
          this.removeAttribute('no-transition');
        }
      });
    });
  }

  override render(): TemplateResult {
    return html`
      <div part="header" @slotchange=${this.#onHeaderSlotChange}>
        ${
          this.collapsible
            ? html`
                <sl-button
                  @click=${() => this.toggle()}
                  aria-label=${
                    this.collapsed
                      ? msg('Expand panel', { id: 'sl.panel.expand' })
                      : msg('Collapse panel', { id: 'sl.panel.collapse' })
                  }
                  aria-controls="body"
                  aria-expanded=${this.collapsed ? 'false' : 'true'}
                  class="toggle"
                  fill="ghost">
                  <sl-icon
                    class=${!this.collapsed ? 'upside-down' : ''}
                    name="chevron-down"></sl-icon>
                </sl-button>
                <div part="wrapper">${this.#renderHeading()}</div>
              `
            : html`<div part="wrapper">${this.#renderHeading()}</div>`
        }
        <slot name="aside">
          ${
            this.hasActions
              ? html`
                  <sl-tool-bar align="end" fill=${ifDefined(this.fill)}>
                    <slot @slotchange=${this.#onActionsSlotChange} name="actions"></slot>
                  </sl-tool-bar>
                `
              : html`<slot @slotchange=${this.#onActionsSlotChange} hidden name="actions"></slot>`
          }
        </slot>
      </div>
      <div
        id="body"
        part="body"
        ?inert=${this.collapsible && !!this.collapsed}
        aria-hidden=${ifDefined(this.collapsible && this.collapsed ? 'true' : undefined)}
        aria-labelledby=${ifDefined(this.collapsible ? 'heading' : undefined)}
        role=${ifDefined(this.collapsible ? 'region' : undefined)}>
        <div part="inner">
          <div part="content">
            <slot></slot>
          </div>
        </div>
      </div>
    `;
  }

  #renderHeading(): TemplateResult {
    return html`
      <slot name="prefix"></slot>
      <div part="titles">
        <slot id="heading" name="heading">${this.heading}</slot>
      </div>
      <slot name="suffix"></slot>
    `;
  }

  /**
   * Toggles the collapsed state of the panel. This only does something if the panel is collapsible.
   *
   * @param force Whether to force the panel to be collapsed or expanded.
   */
  toggle(force: boolean = !this.collapsed): void {
    if (!this.collapsible) {
      return;
    }

    const nextState = force;

    if (this.#toggleRafId !== undefined) {
      cancelAnimationFrame(this.#toggleRafId);
      this.#toggleRafId = undefined;
    }

    // Schedule the state change on the next animation frame to keep CSS transitions smooth,
    // especially when toggling rapidly. This avoids visual glitches that can occur when the
    // DOM/state is updated synchronously.
    if (!!this.collapsed === nextState) {
      return;
    }

    this.#toggleRafId = requestAnimationFrame(() => {
      this.collapsed = nextState;
      this.toggleEvent.emit(this.collapsed);
      this.#toggleRafId = undefined;
    });
  }

  #onHeaderSlotChange(): void {
    const headerSlots = this.renderRoot.querySelectorAll('div[part="header"] slot');

    const hasSlottedContent = Array.from(headerSlots).some(slot => {
      const slotElement = slot as HTMLSlotElement;

      // Skip the 'actions' slot - we'll check it separately
      if (slotElement.name === 'actions') {
        return false;
      }

      const assignedNodes = slotElement.assignedNodes({ flatten: true });
      return assignedNodes.some(node => {
        // Check text nodes
        if (node.nodeType === Node.TEXT_NODE) {
          return node.textContent?.trim() !== '';
        }
        // Check element nodes - but ignore if it's just whitespace
        if (node.nodeType === Node.ELEMENT_NODE) {
          const element = node as Element;
          return element.textContent?.trim() !== '';
        }
        return false;
      });
    });

    // Check if there are any actions slotted
    const actionsSlot = this.renderRoot.querySelector('slot[name="actions"]') as HTMLSlotElement,
      hasActions = actionsSlot?.assignedElements({ flatten: true }).length > 0;

    this.toggleAttribute(
      'no-header',
      !hasSlottedContent && !hasActions && !this.heading && !this.collapsible
    );
  }

  #onActionsSlotChange(event: Event & { target: HTMLSlotElement }): void {
    const elements = event.target.assignedElements({ flatten: true });

    elements.forEach(el => {
      if (el instanceof Button) {
        el.fill = this.fill;
      }
    });

    this.hasActions = elements.length > 0;
    this.toggleAttribute('has-actions', this.hasActions);
  }
}
