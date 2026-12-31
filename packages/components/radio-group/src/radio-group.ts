import { LOCALE_STATUS_EVENT, localized, msg } from '@lit/localize';
import { FormControlMixin } from '@sl-design-system/form';
import { type Infotip } from '@sl-design-system/infotip';
import {
  type EventEmitter,
  EventsController,
  RovingTabindexController,
  event
} from '@sl-design-system/shared';
import {
  type SlBlurEvent,
  type SlChangeEvent,
  type SlFocusEvent
} from '@sl-design-system/shared/events.js';
import { ElementInternalsMixin } from '@sl-design-system/shared/mixins/element-internals.js';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html
} from 'lit';
import { property, queryAssignedElements } from 'lit/decorators.js';
import styles from './radio-group.css' with { type: 'css' };
import { type Radio, type RadioButtonSize } from './radio.js';

declare global {
  interface HTMLElementTagNameMap {
    'sl-radio-group': RadioGroup;
  }
}

const OBSERVER_OPTIONS: MutationObserverInit = {
  attributeFilter: ['checked'],
  attributeOldValue: true,
  subtree: true
};

/**
 * A group of radio buttons.
 *
 * ```html
 * <sl-radio-group>
 *   <sl-radio value="1">Option 1</sl-radio>
 *   <sl-radio value="2">Option 2</sl-radio>
 *   <sl-radio value="3">Option 3</sl-radio>
 * </sl-radio-group>
 * ```
 *
 * @slot default - A list of `sl-radio` elements.
 *
 * @cssstate disabled - Set when the control is disabled, either by itself or by a fieldset.
 */
@localized()
// oxlint-disable-next-line typescript/no-explicit-any
export class RadioGroup<T = any> extends FormControlMixin(ElementInternalsMixin(LitElement)) {
  /** @internal */
  static formAssociated = true;

  /** @internal */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true
  };

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** The disabled state of each radio before it was disabled by the group. */
  #disabledState = new WeakMap<Radio<T>, boolean | undefined>();

  /** Events controller. */
  #events = new EventsController(this, {
    click: this.#onClick,
    focusin: this.#onFocusin,
    focusout: this.#onFocusout
  });

  /** The initial state when the form was associated with the radio group. Used to reset the group. */
  #initialState?: T;

  /** When an option is checked, update the state. */
  #observer = new MutationObserver(mutations => {
    const { target } =
      mutations.find(m => m.attributeName === 'checked' && m.oldValue === null) || {};

    this.#observer.disconnect();
    this.#setSelectedOption(target as Radio<T>);
    this.#observer.observe(this, OBSERVER_OPTIONS);
  });

  /** Manage the keyboard navigation. */
  #rovingTabindexController = new RovingTabindexController<Radio<T> | Infotip>(this, {
    direction: () => (this.horizontal ? 'horizontal' : 'vertical'),
    focusInIndex: (elements: Array<Radio<T> | Infotip>) => {
      return elements.findIndex(el => {
        return this.#isRadioElement(el)
          ? this.value
            ? !el.isDisabled && el.value === this.value
            : !el.isDisabled
          : this.#isRadioElement(el.parentElement) &&
              (this.value
                ? !el.parentElement.isDisabled && el.parentElement.value === this.value
                : !el.parentElement.isDisabled);
      });
    },
    elementEnterAction: (el: Radio<T> | Infotip) => {
      if (this.#isRadioElement(el)) {
        this.value = el.value;
      } else if (this.#isRadioElement(el.parentElement)) {
        this.value = el.parentElement.value;
      }
    },
    elements: () => this.#focusableOptions(),
    isFocusableElement: (el: Radio<T> | Infotip) =>
      this.#isRadioElement(el)
        ? !el.isDisabled
        : this.#isRadioElement(el.parentElement) && !el.parentElement.isDisabled
  });

  /** @internal The slotted radios. */
  @queryAssignedElements() radios?: Array<Radio<T>>;

  /** @internal Emits when the component loses focus. */
  @event({ name: 'sl-blur' }) blurEvent!: EventEmitter<SlBlurEvent>;

  /** @internal Emits when the value changes. */
  @event({ name: 'sl-change' }) changeEvent!: EventEmitter<SlChangeEvent<T | undefined>>;

  /** @internal Emits when the component receives focus. */
  @event({ name: 'sl-focus' }) focusEvent!: EventEmitter<SlFocusEvent>;

  /** Whether the group is disabled; when set no interaction is possible. */
  @property({ type: Boolean, reflect: true }) override disabled?: boolean;

  /**
   * The orientation of the radio options; when true, the radio buttons are displayed next to each
   * other instead of below each other.
   */
  @property({ type: Boolean, reflect: true }) horizontal?: boolean;

  /** Whether the user is required to select an option in the group. */
  @property({ type: Boolean, reflect: true }) override required?: boolean;

  /** When set will cause the control to show it is valid after reportValidity is called. */
  @property({ type: Boolean, attribute: 'show-valid' }) override showValid?: boolean;

  /**
   * The size of the radio buttons in the group.
   *
   * @default md
   */
  @property() size?: RadioButtonSize;

  /** The value for the radio group, to be used in forms. */
  @property() override value?: T;

  constructor() {
    super();

    // Reactive forms can read validity before the element is connected.
    this.setFormControlElement(this);
  }

  override connectedCallback(): void {
    super.connectedCallback();

    this.elementInternals.role = 'radiogroup';
    // Restore the invalid listener after reconnection as well.
    this.setFormControlElement(this);

    // Listen for i18n updates and update the validation message
    this.#events.listen(window, LOCALE_STATUS_EVENT, this.#updateValueAndValidity);
  }

  override disconnectedCallback(): void {
    this.#observer.disconnect();

    super.disconnectedCallback();
  }

  formAssociatedCallback(): void {
    this.#initialState = this.value;
  }

  formResetCallback(): void {
    this.value = this.#initialState;

    this.#observer.disconnect();
    this.#setSelectedOption(this.radios?.find(radio => radio.value === this.value));
    this.#observer.observe(this, OBSERVER_OPTIONS);
  }

  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    this.#observer.observe(this, OBSERVER_OPTIONS);

    this.#updateValueAndValidity();
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (changes.has('disabled')) {
      this.radios?.forEach(radio => this.#syncDisabled(radio));
    }

    if (changes.has('required')) {
      this.elementInternals.ariaRequired = Boolean(this.required).toString();

      this.#updateValueAndValidity();
    }

    if (changes.has('showValidity')) {
      const radio = this.radios?.find(radio => radio.value === this.value);
      if (radio) {
        radio.showValidity = this.showValidity;
      }
    }

    if (changes.has('size')) {
      this.radios?.forEach(radio => (radio.size = this.size));
    }

    if (changes.has('value')) {
      this.#observer.disconnect();
      this.radios?.forEach(radio => (radio.checked = radio.value === this.value));
      this.#observer.observe(this, OBSERVER_OPTIONS);
    }
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (changes.has('isDisabled')) {
      // Each radio updates its own tabindex, so make sure there is only a single tab stop again
      this.#rovingTabindexController.clearElementCache();
    }
  }

  override render(): TemplateResult {
    return html`<slot @slotchange=${this.#onSlotchange}></slot>`;
  }

  override focus(): void {
    this.#rovingTabindexController.focus();
  }

  #onClick(event: Event): void {
    if (event.target === this && !this.isDisabled) {
      this.#rovingTabindexController.focus();
    }
  }

  #onFocusin(): void {
    this.focusEvent.emit();
  }

  #onFocusout(event: FocusEvent): void {
    const relatedTarget = event.relatedTarget as Node | null;

    if (relatedTarget && this.contains(relatedTarget)) {
      return;
    }

    this.blurEvent.emit();
    this.updateState({ touched: true });
  }

  async #onSlotchange(): Promise<void> {
    this.#rovingTabindexController.clearElementCache();

    this.#observer.disconnect();

    for (const radio of this.radios ?? []) {
      radio.checked = radio.value === this.value;

      this.#syncDisabled(radio);

      if (this.size) {
        radio.size = this.size;
      }

      // Wait for the `<sl-radio>` to stabilize, otherwise we'll trigger the observer
      await radio.updateComplete;
    }

    this.#observer.observe(this, OBSERVER_OPTIONS);
    this.#updateValueAndValidity();
  }

  #setSelectedOption(option?: Radio<T>, emitEvent = true): void {
    this.radios?.forEach(radio => (radio.checked = radio.value === option?.value));
    this.value = option?.value;

    if (emitEvent) {
      this.changeEvent.emit(this.value);
      this.updateState({ dirty: true });
    }

    this.#updateValueAndValidity();
  }

  /**
   * Disables the radio together with the group, and restores its own disabled state afterwards. A
   * disabled fieldset is not handled here, because the radio detects that by itself.
   */
  #syncDisabled(radio: Radio<T>): void {
    if (this.disabled) {
      if (!this.#disabledState.has(radio)) {
        this.#disabledState.set(radio, radio.disabled);
      }

      radio.disabled = true;
    } else if (this.#disabledState.has(radio)) {
      radio.disabled = this.#disabledState.get(radio);
      this.#disabledState.delete(radio);
    }
  }

  #updateValueAndValidity(): void {
    this.elementInternals.setFormValue(this.nativeFormValue);
    this.elementInternals.setValidity(
      { valueMissing: this.required && !this.radios?.some(radio => radio.checked) },
      msg('Please select an option.', { id: 'sl.radioGroup.validation.valueMissing' })
    );

    this.updateValidity();
  }

  #focusableOptions(): Array<Radio<T> | Infotip> {
    const options: Array<Radio<T> | Infotip> = [];

    this.radios?.forEach(radio => {
      options.push(radio);

      if (radio.infotip) {
        options.push(radio.infotip);
      }
    });

    return options;
  }

  #isRadioElement(element: unknown): element is Radio<T> {
    return element instanceof HTMLElement && element.tagName === 'SL-RADIO';
  }
}
