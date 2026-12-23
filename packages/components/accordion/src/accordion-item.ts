import { localized } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Icon } from '@sl-design-system/icon';
import { type EventEmitter, event } from '@sl-design-system/shared';
import { type SlToggleEvent } from '@sl-design-system/shared/events.js';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html
} from 'lit';
import { property } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import styles from './accordion-item.css' with { type: 'css' };
import { type AccordionIconType } from './accordion.js';

declare global {
  interface HTMLElementTagNameMap {
    'sl-accordion-item': AccordionItem;
  }
}

/**
 * An accordion item component.
 *
 * @csspart details - Details element of the accordion-item
 * @csspart summary - Header element of the accordion-item
 * @csspart icon - The icon in the header of the accordion-item
 * @csspart panel - The body of the accordion-item
 *
 * @slot default - Body content for the accordion
 * @slot summary - Header content for the accordion; use this if the `summary` property is not enough
 * @slot summary-extras - Extra content in the header of the accordion item
 */
@localized()
export class AccordionItem extends ScopedElementsMixin(LitElement) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-icon': Icon
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** Whether the element is disabled. */
  @property({ type: Boolean, reflect: true }) disabled?: boolean;

  /** @internal */
  @property({ attribute: 'icon-type', reflect: true }) iconType?: AccordionIconType;

  /** Whether the details element is opened. */
  @property({ type: Boolean, reflect: true }) open?: boolean;

  /** A text shown in the header - as a title of the accordion item. */
  @property() summary?: string;

  /** @internal Emits when the accordion item has been toggled. */
  @event({ name: 'sl-toggle' }) toggleEvent!: EventEmitter<SlToggleEvent<boolean>>;

  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    if (this.open) {
      this.renderRoot.querySelector('details')?.setAttribute('open', '');
    }
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (changes.has('open')) {
      this.#animateState(this.open ? 'opening' : 'closing');
    }
  }

  override render(): TemplateResult {
    return html`
      <details @toggle=${this.#onToggle} part="details">
        <summary
          @click=${this.#onClick}
          aria-controls="content"
          aria-disabled=${ifDefined(this.disabled ? 'true' : undefined)}
          aria-expanded=${this.open ? 'true' : 'false'}
          id="summary"
          part="summary"
          tabindex=${this.disabled ? -1 : 0}>
          ${
            this.iconType === 'chevron'
              ? html`<sl-icon name="chevron-down" part="icon"></sl-icon>`
              : html`
                  <svg part="icon" viewBox="-8 -8 16 16" xmlns="http://www.w3.org/2000/svg">
                    <g class="horizontal-line">
                      <rect x="-1" y="-7" width="2" height="14" rx="0.82" fill="currentColor" />
                    </g>
                    <g class="vertical-line">
                      <rect x="-1" y="-7" width="2" height="14" rx="0.82" fill="currentColor" />
                    </g>
                  </svg>
                `
          }
          <slot name="summary">${this.summary}</slot>
          <slot name="summary-extras"></slot>
        </summary>
        <div class="wrapper">
          <div class="body">
            <div aria-labelledby="summary" id="content" part="panel" role="region">
              <slot></slot>
            </div>
          </div>
        </div>
      </details>
    `;
  }

  /**
   * This is a workaround for `delegatesFocus` not allowing you to select any text in the content of
   * the accordion item. See https://issues.chromium.org/issues/40622041
   */
  override focus(options?: FocusOptions): void {
    this.renderRoot.querySelector('summary')?.focus(options);
  }

  /**
   * Toggles the component state between open or closed. If the `force` parameter is provided, the
   * state will be set to the value of the parameter.
   *
   * @param force - The state to forcibly set the component to
   */
  toggle(force?: boolean): void {
    if (typeof force === 'boolean' && force === this.open) {
      return;
    }

    this.open = force ?? !this.open;
  }

  #onClick(event: Event): void {
    // Prevent the click event from toggling the details element
    event.preventDefault();

    if (this.disabled) {
      event.stopPropagation();

      return;
    }

    this.open = !this.open;
  }

  #onToggle(event: ToggleEvent): void {
    this.open = event.newState === 'open';
    this.toggleEvent.emit(this.open);
  }

  /**
   * Animate the details opening or closing. This process is done in steps.
   *
   * Opening:
   *
   * 1. Add the `open` attribute to the details element, so the wrapper is visible
   * 2. Add an `animationend` listener that will remove the `opening` class
   * 3. Add the `opening` class to the details in the next frame (for browser compatibility)
   *
   * Closing:
   *
   * 1. Add an `animationend` listener that will remove the `closing` class and `open` attribute
   * 2. Add the `closing` class to the details in the next frame (for browser compatibility)
   *
   * The specific order of adding/removing the `open` attribute is necessary for the animation to
   * work. This will also trigger the `toggle` event, which in turn will trigger our own `sl-toggle`
   * event.
   *
   * @param state - The state which we should animate to
   */
  #animateState(state: 'opening' | 'closing'): void {
    const details = this.renderRoot.querySelector('details') as HTMLElement,
      wrapper = this.renderRoot.querySelector('.wrapper') as HTMLElement;

    if (
      (details.hasAttribute('open') && state === 'opening') ||
      (!details.hasAttribute('open') && state === 'closing')
    ) {
      return;
    }

    Object.assign(wrapper.style, {
      animationDuration: 'var(--_transition-duration)',
      transitionDuration: 'var(--_transition-duration)'
    });

    if (state === 'opening') {
      details?.setAttribute('open', '');
    }

    const onAnimationEnd = (event: AnimationEvent): void => {
      // Ignore bubbled animation events from nested content
      if (event.target !== wrapper || event.animationName !== 'content-expand') {
        return;
      }

      details.removeEventListener('animationend', onAnimationEnd);
      details.classList.remove(state);

      if (state === 'closing') {
        details.removeAttribute('open');
      }
    };

    details.addEventListener('animationend', onAnimationEnd);

    requestAnimationFrame(() => details.classList.add(state));
  }
}
