import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Icon } from '@sl-design-system/icon';
import { type EventEmitter, event } from '@sl-design-system/shared';
import { cssState } from '@sl-design-system/shared/decorators/css-state.js';
import { isDevMode } from '@sl-design-system/shared/dev-mode.js';
import { type SlToggleEvent } from '@sl-design-system/shared/events.js';
import { ElementInternalsMixin } from '@sl-design-system/shared/mixins/element-internals.js';
import { ForwardAriaMixin } from '@sl-design-system/shared/mixins/forward-aria.js';
import { Tooltip } from '@sl-design-system/tooltip';
import {
  type CSSResultGroup,
  LitElement,
  PropertyValues,
  type TemplateResult,
  html,
  nothing
} from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import styles from './toggle-button.css' with { type: 'css' };

declare global {
  interface HTMLElementTagNameMap {
    'sl-toggle-button': ToggleButton;
  }
}

export type ToggleButtonFill = 'ghost' | 'outline' | 'solid';
export type ToggleButtonShape = 'rect' | 'pill';
export type ToggleButtonSize = 'sm' | 'md' | 'lg';

/**
 * A button that lets the user toggle between two states.
 *
 * @element sl-toggle-button
 *
 * @slot - The icon shown in the default state of the button
 * @slot pressed - The icon shown in the pressed state of the button
 *
 * @csspart button - The internal <code>&lt;button&gt;</code> element.
 * @csspart tooltip - The tooltip element that is shown when the <code>tooltip</code> attribute is set.
 *
 * @cssstate error - Set when there is an error with the toggle button, for example when there are no icons in an icon-only toggle button.
 * @cssstate icon-only - Set when the toggle button has icons and no text.
 * @cssstate text-only - Set when the toggle button has text and no icons.
 */
export class ToggleButton extends ForwardAriaMixin(
  ScopedElementsMixin(ElementInternalsMixin(LitElement))
) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-icon': Icon,
      'sl-tooltip': Tooltip
    };
  }

  /** @internal */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true
  };

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** Stores the tabIndex that was set explicitly, also before the button is rendered. */
  #tabIndex?: number;

  /** @internal The button element. */
  @query('button') button!: HTMLButtonElement;

  /** @internal The default (non-pressed) icon. */
  @state() defaultIcon?: Icon;

  /**
   * Whether the button is disabled; when set no interaction is possible.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true }) disabled?: boolean;

  /**
   * The variant of the toggle-button.
   *
   * @default 'solid'
   */
  @property({ reflect: true }) fill?: ToggleButtonFill;

  /** @internal Whether the button is in an invalid state; only set in dev mode. */
  @state() @cssState('error') hasError?: boolean;

  /** @internal True when the user has slotted text in the button. */
  @state() hasText?: boolean;

  /** @internal Whether the button shows only an icon. */
  @cssState()
  get iconOnly(): boolean {
    return !this.hasText && (!!this.defaultIcon || !!this.pressedIcon);
  }

  /** @internal Whether the button shows only text. */
  @cssState()
  get textOnly(): boolean {
    return !!this.hasText && !this.defaultIcon && !this.pressedIcon;
  }

  /**
   * Whether the button is displayed on a dark or colored background.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true }) inverted?: boolean;

  /**
   * The pressed state of the button.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true }) pressed?: boolean;

  /** @internal The pressed icon. */
  @state() pressedIcon?: Icon;

  /**
   * The shape of the button.
   *
   * @default 'rect'
   */
  @property({ reflect: true }) shape?: ToggleButtonShape;

  /**
   * The size of the button.
   *
   * @default 'md'
   */
  @property({ reflect: true }) size?: ToggleButtonSize;

  /**
   * Forwarded to the inner button. By default, Safari skips buttons without an explicit tabindex
   * when navigating with Tab.
   */
  override get tabIndex(): number {
    return this.#tabIndex ?? 0;
  }

  override set tabIndex(value: number) {
    this.#tabIndex = value;

    if (this.button) {
      this.button.tabIndex = value;
    }
  }

  /** @internal Emits when the button has been toggled. */
  @event({ name: 'sl-toggle' }) toggleEvent!: EventEmitter<SlToggleEvent<boolean>>;

  /** The tooltip text for the button. */
  @property() tooltip?: string;

  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    this.setProxyTarget(this.button);

    if (this.hasAttribute('tabindex')) {
      this.tabIndex = parseInt(this.getAttribute('tabindex') ?? '0');
    } else if (this.#tabIndex !== undefined) {
      this.button.tabIndex = this.#tabIndex;
    }

    if (isDevMode()) {
      // Wait for the slotchange events to fire before checking for errors
      requestAnimationFrame(() => {
        if (this.parentElement?.tagName !== 'SL-TOGGLE-GROUP' && !this.hasText) {
          if (!this.defaultIcon) {
            console.error(
              'There needs to be an sl-icon in the "default" slot for the component to work'
            );
            this.hasError = true;
          } else if (!this.pressedIcon) {
            console.error(
              'There needs to be an sl-icon in the "pressed" slot for the component to work'
            );
            this.hasError = true;
          } else if (this.defaultIcon.name === this.pressedIcon.name) {
            console.error('Do not use the same icon for both states of the toggle button.');
            this.hasError = true;
          }
        }
      });
    }
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (changes.has('defaultIcon') || changes.has('pressedIcon')) {
      [this.defaultIcon, this.pressedIcon].filter(Boolean).forEach(icon => {
        // Map the button size to the appropriate icon size: xs for sm, otherwise md
        icon!.size = this.size === 'sm' ? 'xs' : 'md';
      });
    }
  }

  override render(): TemplateResult {
    let ariaType: 'description' | 'label' | undefined;
    if (this.tooltip) {
      ariaType = this.iconOnly ? 'label' : 'description';
    }

    // Render the tooltip before the button. When it is the last element, the focusgroup polyfill
    // skips the button when navigating backwards.
    return html`
      ${
        this.tooltip
          ? html`
              <sl-tooltip for="button" part="tooltip" type=${ifDefined(ariaType)}>
                ${this.tooltip}
              </sl-tooltip>
            `
          : nothing
      }
      <button
        @click=${this.#onClick}
        ?disabled=${this.disabled}
        aria-pressed=${Boolean(this.pressed).toString()}
        id="button"
        part="button"
        type="button">
        <slot @slotchange=${this.#onIconSlotChange} name="default"></slot>
        <slot @slotchange=${this.#onIconSlotChange} name="pressed">
          <sl-icon name="check-solid" size=${this.size === 'sm' ? 'xs' : 'md'}></sl-icon>
        </slot>
        <slot @slotchange=${this.#onSlotChange}></slot>
      </button>
    `;
  }

  #onClick(event: Event): void {
    if (this.disabled || this.button.ariaDisabled === 'true') {
      event.preventDefault();
      event.stopImmediatePropagation();

      return;
    }

    this.pressed = !this.pressed;
    this.toggleEvent.emit(this.pressed);
  }

  #onIconSlotChange(event: Event & { target: HTMLSlotElement }): void {
    if (event.target.matches('[name="default"]')) {
      this.defaultIcon = event.target
        .assignedElements({ flatten: true })
        .find(element => element instanceof Icon);
    } else {
      this.pressedIcon = event.target
        .assignedElements({ flatten: true })
        .find(element => element instanceof Icon);
    }
  }

  #onSlotChange(event: Event & { target: HTMLSlotElement }): void {
    this.hasText = !!event.target
      .assignedNodes({ flatten: true })
      .filter(node => node.textContent && node.textContent.trim().length > 0).length;
  }
}
