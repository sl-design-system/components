import { LOCALE_STATUS_EVENT, localized, msg } from '@lit/localize';
import { FormControlMixin, type SlFormControlEvent } from '@sl-design-system/form';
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
import styles from './checkbox-group.css' with { type: 'css' };
import { Checkbox, type CheckboxSize } from './checkbox.js';

declare global {
  interface HTMLElementTagNameMap {
    'sl-checkbox-group': CheckboxGroup;
  }
}

const OBSERVER_OPTIONS: MutationObserverInit = {
  attributeFilter: ['checked'],
  attributeOldValue: true,
  subtree: true
};

/**
 * Checkbox group; treat a group of checkboxes as one form input with validation, hints and errors
 *
 * @slot default - A list of `sl-checkbox` elements.
 *
 * @cssstate disabled - Set when the control is disabled, either by itself or by a fieldset.
 */
@localized()
// oxlint-disable-next-line typescript/no-explicit-any
export class CheckboxGroup<T = any> extends FormControlMixin(ElementInternalsMixin(LitElement)) {
  /** @internal */
  static formAssociated = true;

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** The disabled state of each checkbox before it was disabled by the group. */
  #disabledState = new WeakMap<Checkbox<T>, boolean | undefined>();

  /** Events controller. */
  #events = new EventsController(this, {
    click: this.#onClick,
    focusin: this.#onFocusin,
    focusout: this.#onFocusout
  });

  /** Observe changes to the checkboxes. */
  #observer = new MutationObserver(() => {
    this.value = this.boxes?.map(box => box.formValue) ?? [];
    this.changeEvent.emit(this.value);
    this.updateState({ dirty: true });
    this.#updateValidity();
  });

  /** Manage the keyboard navigation. */
  #rovingTabindexController = new RovingTabindexController<Checkbox | Infotip>(this, {
    direction: 'vertical',
    focusInIndex: (elements: Array<Checkbox | Infotip>) =>
      elements.findIndex(el => el instanceof Checkbox && !el.isDisabled),
    elements: () => this.#focusableBoxes(),
    isFocusableElement: (el: Checkbox | Infotip) =>
      el instanceof Checkbox
        ? !el.isDisabled
        : el.parentElement instanceof Checkbox && !el.parentElement.isDisabled
  });

  /** @internal The slotted checkboxes. */
  @queryAssignedElements({ selector: 'sl-checkbox' }) boxes?: Array<Checkbox<T>>;

  /** @internal Emits when the component loses focus. */
  @event({ name: 'sl-blur' }) blurEvent!: EventEmitter<SlBlurEvent>;

  /** @internal Emits when the value of the group changes. */
  @event({ name: 'sl-change' }) changeEvent!: EventEmitter<SlChangeEvent<Array<T | null>>>;

  /** @internal Emits when the component receives focus. */
  @event({ name: 'sl-focus' }) focusEvent!: EventEmitter<SlFocusEvent>;

  /** Whether the group is disabled; when set no interaction is possible. */
  @property({ type: Boolean, reflect: true }) override disabled?: boolean;

  /** At least one checkbox in the group must be checked if true. */
  @property({ type: Boolean, reflect: true }) override required?: boolean;

  /** The size of the checkboxes in the group. */
  @property() size?: CheckboxSize;

  /** The value of the group. */
  @property({ type: Array }) override value?: Array<T | null>;

  override get formValue(): T[] {
    return this.value?.filter((v): v is T => v !== null) ?? [];
  }

  /**
   * We need to override the setter as well, otherwise it won't work. See
   * https://github.com/sl-design-system/components/issues/1441
   */
  override set formValue(value: T[]) {
    super.formValue = value;
  }

  constructor() {
    super();

    // Reactive forms can read validity before the element is connected.
    this.setFormControlElement(this);
  }

  override connectedCallback(): void {
    super.connectedCallback();

    this.#observer.observe(this, OBSERVER_OPTIONS);

    this.elementInternals.role = 'group';
    // Restore the invalid listener after reconnection as well.
    this.setFormControlElement(this);

    // Listen for i18n updates and update the validation message
    this.#events.listen(window, LOCALE_STATUS_EVENT, this.#updateValidity);
  }

  override disconnectedCallback(): void {
    this.#observer.disconnect();

    super.disconnectedCallback();
  }

  override willUpdate(changes: PropertyValues): void {
    super.willUpdate(changes);

    if (changes.has('disabled')) {
      this.boxes?.forEach(box => this.#syncDisabled(box));
    }

    if (changes.has('name')) {
      if (this.name) {
        this.boxes?.forEach(box => box.setAttribute('name', this.name!));
      } else {
        this.boxes?.forEach(box => box.removeAttribute('name'));
      }
    }

    if (changes.has('required')) {
      this.elementInternals.ariaRequired = Boolean(this.required).toString();

      this.#updateValidity();
    }

    if (changes.has('size')) {
      this.boxes?.forEach(box => (box.size = this.size || 'md'));
    }

    if (changes.has('value')) {
      this.#observer.disconnect();
      this.boxes?.forEach((box, index) => {
        if (box.value != null) {
          box.checked = this.value?.includes(box.value) ?? false;
        } else {
          const newValue = this.value?.at(index) ?? null;
          // to prevent unnecessary updates
          if (box.formValue !== newValue) {
            box.formValue = newValue;
          }
        }
      });
      this.#observer.observe(this, OBSERVER_OPTIONS);
    }
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (changes.has('isDisabled')) {
      // The checkbox that is the tab stop may have been disabled or enabled
      this.#rovingTabindexController.clearElementCache();
    }
  }

  override render(): TemplateResult {
    return html`
      <slot
        @slotchange=${this.#onSlotChange}
        @sl-blur=${this.#stopEvent}
        @sl-change=${this.#stopEvent}
        @sl-focus=${this.#stopEvent}
        @sl-form-control=${this.#onFormControl}
        @sl-validate=${this.#stopEvent}></slot>
    `;
  }

  override focus(): void {
    this.#rovingTabindexController.focus();
  }

  override reportValidity(): boolean {
    this.boxes?.forEach(box => box.reportValidity());

    return super.reportValidity();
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

  #onFormControl(event: SlFormControlEvent): void {
    // Prevent the event from propagating any further because from the perspective of
    // sl-form, only this control should be considered, not the slotted sl-checkbox.
    event.preventDefault();
    event.stopPropagation();
  }

  #focusableBoxes(): Array<Checkbox | Infotip> {
    const focusableBoxes: Array<Checkbox | Infotip> = [];

    this.boxes?.forEach(box => {
      focusableBoxes.push(box);

      if (box.infotip) {
        focusableBoxes.push(box.infotip);
      }
    });

    return focusableBoxes;
  }

  async #onSlotChange(): Promise<void> {
    this.#rovingTabindexController.clearElementCache();

    this.#observer.disconnect();

    for (const box of this.boxes ?? []) {
      box.name = this.name;

      if (this.value !== undefined && box.value !== undefined) {
        box.checked = this.value?.some(v => v == box.value) ?? false;
      }

      this.#syncDisabled(box);

      if (this.size) {
        box.size = this.size;
      }

      // Wait for the `<sl-checkbox>` to stabilize, otherwise we'll trigger the observer
      await box.updateComplete;
    }

    // The value can also be determined by which boxes are checked
    this.value = this.boxes?.map(box => box.formValue) ?? [];

    this.#observer.observe(this, OBSERVER_OPTIONS);
    this.#updateValidity();
  }

  /**
   * Disables the checkbox together with the group, and restores its own disabled state afterwards.
   * A disabled fieldset is not handled here, because the checkbox detects that by itself.
   */
  #syncDisabled(box: Checkbox<T>): void {
    if (this.disabled) {
      if (!this.#disabledState.has(box)) {
        this.#disabledState.set(box, box.disabled);
      }

      box.disabled = true;
    } else if (this.#disabledState.has(box)) {
      box.disabled = this.#disabledState.get(box);
      this.#disabledState.delete(box);
    }
  }

  #stopEvent(event: Event): void {
    // Stop the sl-blur, sl-change, sl-focus and sl-validate events from propagating
    // any further because we want to emit those events from the group itself.
    event.preventDefault();
    event.stopPropagation();
  }

  #updateValidity(): void {
    const isEmptyRequired = this.required && !this.boxes?.some(box => box.checked);

    this.elementInternals.setValidity(
      { valueMissing: isEmptyRequired },
      msg('Please check at least one option.', {
        id: 'sl.checkbox.validation.valueMissingMultiple'
      })
    );

    this.updateValidity();
  }
}
