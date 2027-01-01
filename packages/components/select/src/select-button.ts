import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { type FormControlShowValidity } from '@sl-design-system/form';
import { Icon } from '@sl-design-system/icon';
import { type Option } from '@sl-design-system/listbox';
import { type EventEmitter, EventsController, event } from '@sl-design-system/shared';
import { cssState } from '@sl-design-system/shared/decorators/css-state.js';
import { type SlClearEvent } from '@sl-design-system/shared/events.js';
import { ElementInternalsMixin } from '@sl-design-system/shared/mixins/element-internals.js';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html
} from 'lit';
import { property } from 'lit/decorators.js';
import styles from './select-button.css' with { type: 'css' };
import { type SelectFill, type SelectShape, type SelectSize } from './select.js';

declare global {
  interface HTMLElementTagNameMap {
    'sl-select-button': SelectButton;
  }
}

/**
 * SelectButton is used internally by the Select component to display the selected option and handle
 * user interactions.
 *
 * @csspart placeholder - The placeholder text when no option is selected.
 * @csspart selected-option - The container for the selected option.
 */
export class SelectButton extends ScopedElementsMixin(ElementInternalsMixin(LitElement)) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-icon': Icon
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  // oxlint-disable-next-line no-unused-private-class-members
  #events = new EventsController(this, { keydown: this.#onKeydown });

  /** Will display a clear button when an option is selected. */
  @property({ type: Boolean, reflect: true }) @cssState() clearable?: boolean;

  /** @internal Whether the clear button is focused. */
  @property({ type: Boolean, attribute: false }) @cssState() clearFocused?: boolean;

  /** @internal Emits when the user clears the selection via Backspace or Delete. */
  @event({ name: 'sl-clear' }) clearEvent!: EventEmitter<SlClearEvent>;

  /** Whether the button is disabled. */
  @property({ type: Boolean, reflect: true }) disabled?: boolean;

  /**
   * The fill of the select.
   *
   * @default 'outline'
   */
  @property({ reflect: true }) fill?: SelectFill;

  /** The width of the longest option. */
  @property({ type: Number, attribute: 'option-size' }) optionSize?: number;

  /** The placeholder for when there is no selected option. */
  @property() placeholder?: string;

  /** Mirrors the same property on the sl-select parent. */
  @property({ type: Boolean }) required?: boolean;

  /** Mirrors the same property on the sl-select parent. */
  @property({ reflect: true }) shape?: SelectShape;

  /** The selected option. */
  @property({ attribute: false }) @cssState('has-selection') selected?: Option | null;

  /** The size of the parent select. */
  @property({ reflect: true }) size?: SelectSize;

  /** Indicates whether the control should indicate it is valid. */
  @property({ type: Boolean, attribute: 'show-valid', reflect: true }) showValid?: boolean;

  /** Mirrors the same property on the sl-select parent. */
  @property({ reflect: true, attribute: 'show-validity' }) showValidity: FormControlShowValidity;

  override connectedCallback(): void {
    super.connectedCallback();

    this.setAttribute('role', 'combobox');
    this.setAttribute('slot', 'button');
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (changes.has('disabled')) {
      // Not using the attribute, because `<sl-select>` forwards the one from the user to this element
      this.elementInternals.ariaDisabled = this.disabled ? 'true' : null;
    }

    if (changes.has('required')) {
      if (this.required) {
        this.setAttribute('aria-required', 'true');
      } else {
        this.removeAttribute('aria-required');
      }
    }
  }

  override render(): TemplateResult {
    const hasSelected = !!this.selected;

    const inlineSize = this.optionSize
      ? `max(0px, ${this.optionSize}px + var(--_clearable-width-adjustment, 0px))`
      : '100%';

    return html`
      <div
        class="wrapper"
        part=${this.placeholder && !hasSelected ? 'placeholder' : 'selected-option'}
        style="inline-size: ${inlineSize}; --_intrinsic-width-adjustment: ${this.optionSize ? '0px' : 'var(--_clearable-width-adjustment, 0px)'}">
        ${
          hasSelected
            ? html`<span part="selected"><slot name="selected-content"></slot></span>`
            : this.placeholder || '\u00a0'
        }
      </div>
      <span class="status" aria-hidden="true">
        <sl-icon name="chevron-down"></sl-icon>
      </span>
    `;
  }

  #onKeydown(event: KeyboardEvent): void {
    if (
      !this.disabled &&
      this.getAttribute('aria-disabled') !== 'true' &&
      this.clearable &&
      this.selected &&
      ['Backspace', 'Delete'].includes(event.key)
    ) {
      event.preventDefault();
      event.stopPropagation();

      this.clearEvent.emit();
    }
  }
}
