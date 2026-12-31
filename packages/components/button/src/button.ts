import { ScopedElementsMixin } from '@open-wc/scoped-elements/lit-element.js';
import { closestElementComposed } from '@sl-design-system/shared';
import { cssState } from '@sl-design-system/shared/decorators/css-state.js';
import { DisabledMixin } from '@sl-design-system/shared/mixins/disabled.js';
import { ElementInternalsMixin } from '@sl-design-system/shared/mixins/element-internals.js';
import { ForwardAriaMixin } from '@sl-design-system/shared/mixins/forward-aria.js';
import { Tooltip } from '@sl-design-system/tooltip';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html,
  nothing
} from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import styles from './button.css' with { type: 'css' };

declare global {
  interface HTMLElementTagNameMap {
    'sl-button': Button;
  }
}

export type ButtonFill = 'solid' | 'outline' | 'link' | 'ghost';

export type ButtonShape = 'rect' | 'pill';

export type ButtonSize = 'sm' | 'md' | 'lg';

export type ButtonType = 'button' | 'reset' | 'submit';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'info'
  | 'warning'
  | 'danger'
  | 'inverted';

/**
 * A single, simple button, with optionally an icon.
 *
 * @element sl-button
 *
 * @slot - Text label of the button. Optionally an <code>sl-icon</code> can be added
 *
 * @csspart button - The internal <code>&lt;button&gt;</code> element.
 * @csspart tooltip - The tooltip element that is shown when the <code>tooltip</code> attribute is set.
 *
 * @cssstate disabled - Set when the control is disabled, either by itself or by a fieldset.
 * @cssstate icon-only - Set when the button contains nothing but an icon. Content hidden with
 *   `display: none` is ignored.
 */
export class Button extends ForwardAriaMixin(
  DisabledMixin(ScopedElementsMixin(ElementInternalsMixin(LitElement)))
) {
  /** @internal */
  static formAssociated = true;

  /** @internal */
  static override get scopedElements() {
    return {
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

  /** Observe changes to the slotted content that aren't caught by the `slotchange` event. */
  #observer = new MutationObserver(() => this.#onUpdate());

  /** The slotted elements whose size is observed. */
  #observedElements = new Set<Element>();

  /**
   * Observe size changes of the slotted elements, to catch content that is shown or hidden with
   * CSS, for example by a media query. Only used when there is more than one element in the
   * button.
   */
  #resizeObserver = new ResizeObserver(() => this.#onUpdate());

  /** Stores tabIndex set before the button is rendered. */
  #tabIndex = 0;

  /** @internal The button element. */
  @query('button') button!: HTMLButtonElement;

  /**
   * Sets the command to be invoked when the button is activated.
   *
   * @see https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API
   */
  @property() command?: string;

  /**
   * The DOM id of the element that will be invoked when the button is activated. The referenced
   * element must be in the same DOM scope as the `<sl-button>`.
   *
   * @see https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API
   */
  @property({ attribute: 'commandfor' }) commandFor?: string;

  /**
   * The element that will be invoked when the button is activated. Use this instead of `commandFor`
   * when you already have a reference to the element.
   *
   * @see https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API
   */
  @property({ attribute: false }) commandForElement?: Element;

  /** Whether the button is disabled; when set no interaction is possible. */
  @property({ type: Boolean, reflect: true }) disabled?: boolean;

  /**
   * The fill of the button.
   *
   * @default 'solid'
   */
  @property({ reflect: true }) fill?: ButtonFill;

  /** @internal Whether the button contains nothing but an icon. */
  @state() @cssState() iconOnly?: boolean;

  /**
   * The shape of the button.
   *
   * @default 'rect'
   */
  @property({ reflect: true }) shape?: ButtonShape;

  /**
   * The size of the button.
   *
   * @default 'md'
   */
  @property({ reflect: true }) size?: ButtonSize;

  override get tabIndex(): number {
    return this.#tabIndex;
  }

  override set tabIndex(value: number) {
    if (this.button) {
      this.#tabIndex = this.button.tabIndex = value;
    } else {
      this.#tabIndex = value;
    }
  }

  /** The text that will be shown in a tooltip. */
  @property() tooltip?: string;

  /**
   * The type of the button. Can be used to mimic the functionality of submit and reset buttons in
   * native HTML buttons.
   *
   * @default 'button'
   */
  @property() type?: ButtonType;

  /**
   * The variant of the button.
   *
   * @default 'secondary'
   */
  @property({ reflect: true }) variant?: ButtonVariant;

  override connectedCallback(): void {
    super.connectedCallback();

    this.#observer.observe(this, { characterData: true, childList: true, subtree: true });

    // When an already rendered button is moved or reinserted, observe its slotted elements again
    if (this.hasUpdated) {
      requestAnimationFrame(() => this.#onUpdate());
    }
  }

  override disconnectedCallback(): void {
    this.#observer.disconnect();
    this.#resizeObserver.disconnect();
    this.#observedElements.clear();

    super.disconnectedCallback();
  }

  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    this.setProxyTarget(this.button);

    if (this.hasAttribute('tabindex')) {
      this.tabIndex = parseInt(this.getAttribute('tabindex') ?? '0');
    }

    // Wrap in rAF so we don't trigger a lifecycle loop
    requestAnimationFrame(() => this.#onUpdate());
  }

  override render(): TemplateResult {
    let target = this.commandForElement ?? null;

    if (!target && this.commandFor) {
      target =
        (this.getRootNode() as Document | ShadowRoot).getElementById?.(this.commandFor) ?? null;
    }

    // If the button is icon only, the tooltip functions as the label, otherwise it functions as the description.
    let ariaType: 'description' | 'label' | undefined;
    if (this.tooltip) {
      ariaType = this.iconOnly ? 'label' : 'description';
    }

    return html`
      <button
        @click=${this.#onClick}
        command=${ifDefined(this.command)}
        .commandForElement=${target}
        ?disabled=${this.isDisabled}
        id="button"
        part="button"
        type="button">
        <slot></slot>
      </button>
      ${
        this.tooltip
          ? html`
              <sl-tooltip for="button" part="tooltip" type=${ifDefined(ariaType)}>
                ${this.tooltip}
              </sl-tooltip>
            `
          : nothing
      }
    `;
  }

  #onClick(event: Event): void {
    if (this.isDisabled || this.button.ariaDisabled === 'true') {
      event.preventDefault();
      event.stopImmediatePropagation();
    } else if (this.type === 'reset') {
      if (this.elementInternals.form) {
        this.elementInternals.form.reset();
      } else {
        // Workaround for not wanting a dependency on the `@sl-design-system/form` package
        (closestElementComposed(this, 'sl-form') as unknown as { reset(): void })?.reset();
      }
    } else if (this.type === 'submit') {
      if (this.elementInternals.form) {
        this.elementInternals.form.requestSubmit();
      } else {
        // Workaround for not wanting a dependency on the `@sl-design-system/form` package
        (
          closestElementComposed(this, 'sl-form') as unknown as { requestSubmit(): void }
        )?.requestSubmit();
      }
    }
  }

  #onUpdate(): void {
    const assignedNodes = this.renderRoot.querySelector('slot')?.assignedNodes({ flatten: true }),
      elements = assignedNodes?.filter(node => node.nodeType === Node.ELEMENT_NODE) ?? [];

    this.#observeElements(elements as Element[]);

    // Ignore elements that are not displayed, such as a label that is hidden on mobile
    const filteredNodes = assignedNodes?.filter(node => {
      if (node.nodeType === Node.ELEMENT_NODE) {
        return getComputedStyle(node as Element).display !== 'none';
      }

      return node.textContent?.trim().length;
    });

    let iconOnly = false;

    // This button is icon-only if it only contains an icon.
    if (filteredNodes?.length === 1 && filteredNodes[0].nodeType === Node.ELEMENT_NODE) {
      const el = filteredNodes[0] as Element;

      iconOnly =
        el.nodeName === 'SL-ICON' ||
        ((el.textContent || '').trim().length === 0 &&
          el.children.length === 1 &&
          el.children[0].nodeName === 'SL-ICON');
    }

    this.iconOnly = iconOnly;
  }

  /**
   * Only observe elements that weren't observed yet: observing an element triggers the callback,
   * which would otherwise call this method again in a loop.
   */
  #observeElements(elements: Element[]): void {
    this.#observedElements.forEach(el => {
      if (!elements.includes(el)) {
        this.#resizeObserver.unobserve(el);
        this.#observedElements.delete(el);
      }
    });

    elements.forEach(el => {
      if (!this.#observedElements.has(el)) {
        this.#resizeObserver.observe(el);
        this.#observedElements.add(el);
      }
    });
  }
}
