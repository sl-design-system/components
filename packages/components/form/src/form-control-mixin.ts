import { msg } from '@lit/localize';
import { type Constructor } from '@open-wc/dedupe-mixin';
import { type EventEmitter, event } from '@sl-design-system/shared';
import { isDevMode } from '@sl-design-system/shared/dev-mode.js';
import {
  DisabledMixin,
  type DisabledMixinInterface
} from '@sl-design-system/shared/mixins/disabled.js';
import { type ElementInternalsMixinInterface } from '@sl-design-system/shared/mixins/element-internals.js';
import { type PropertyValues, type ReactiveElement } from 'lit';
import { property } from 'lit/decorators.js';

declare global {
  interface GlobalEventHandlersEventMap {
    'sl-form-control': SlFormControlEvent;
    'sl-update-state': SlUpdateStateEvent;
    'sl-update-validity': SlUpdateValidityEvent;
    'sl-validate': SlValidateEvent;
  }
}

// Handle differences in the first argument of setFormValue between typescript versions
export type FormValue = Parameters<ElementInternals['setFormValue']>[0];

export interface NativeFormControlElement extends HTMLElement {
  form: HTMLFormElement | null;
  labels: NodeListOf<HTMLLabelElement> | null;
  name: string;
  validationMessage: string;
  validity: ValidityState;

  reportValidity(): boolean;
  setCustomValidity(message: string): void;
}

/**
 * A Form Associated Custom Element. Both names are optional: an element applying
 * `ElementInternalsMixin` has them both, while an element that has not been updated to the new name
 * yet only has the deprecated `internals`.
 */
export interface CustomFormControlElement
  extends HTMLElement, Partial<ElementInternalsMixinInterface> {}

export type FormControlElement = NativeFormControlElement | CustomFormControlElement;

export type FormControlShowValidity = 'valid' | 'invalid' | undefined;

export type FormControlValidityState = 'valid' | 'invalid' | 'pending';

export type SlFormControlEvent = CustomEvent<{ unregister?(): void }> & {
  target: HTMLElement & FormControl;
};

export type SlUpdateStateEvent = CustomEvent<void> & { target: HTMLElement & FormControl };

export type SlUpdateValidityEvent = CustomEvent<{
  valid: boolean;
  validationMessage: string;
  showValidity: FormControlShowValidity;
}> & { target: HTMLElement & FormControl };

export type SlValidateEvent = CustomEvent<void> & { target: HTMLElement & FormControl };

export interface FormControl {
  readonly form: HTMLFormElement | null;
  readonly formControlElement: FormControlElement;
  readonly labels: NodeListOf<HTMLLabelElement> | null;
  readonly nativeFormValue: FormValue;
  readonly required?: boolean;
  readonly showValidity: FormControlShowValidity;
  readonly valid: boolean;
  readonly validationMessage: string;
  readonly validity: ValidityState;
  readonly validityState: FormControlValidityState;
  readonly updateComplete?: Promise<boolean>;

  customValidity?: string;
  dirty?: boolean;
  disabled?: boolean;
  formValue: unknown;
  name?: string;
  showValid?: boolean;
  touched?: boolean;
  value?: unknown;

  reportValidity(): boolean;
  reset(value: unknown): void;
  updateState(options: { dirty?: boolean; touched?: boolean }): void;
  updateValidity(emitValidateEvent?: boolean): void;

  updateInternalValidity(): void;
  setInternalValidity(message: string): void;

  getLocalizedValidationMessage(): string;
  setCustomValidity(message: string | Promise<string>): void;
  setFormControlElement(element: FormControlElement): void;
}

const isNative = (element: FormControlElement): element is NativeFormControlElement =>
  element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement;

/** Elements for which the deprecation warning below has already been logged. */
const warnedAboutInternals = new WeakSet<CustomFormControlElement>();

/**
 * Returns the `ElementInternals` of a Form Associated Custom Element. Prefers `elementInternals`,
 * but falls back to the deprecated `internals` property for elements that have not been updated to
 * the new name yet.
 */
const elementInternalsOf = (element: CustomFormControlElement): ElementInternals => {
  if (element.elementInternals) {
    return element.elementInternals;
  }

  if (element.internals) {
    if (isDevMode() && !warnedAboutInternals.has(element)) {
      warnedAboutInternals.add(element);

      console.warn(
        `${element.localName}: Exposing the ElementInternals as 'internals' is deprecated and ` +
          "support for it will be removed in a future version. Expose them as 'elementInternals' " +
          "instead, for example by applying the 'ElementInternalsMixin' from " +
          "'@sl-design-system/shared/mixins/element-internals.js'."
      );
    }

    return element.internals;
  }

  throw new Error(
    'A Form Associated Custom Element must expose its ElementInternals as elementInternals for the FormControlMixin to work'
  );
};

/**
 * Mixin that adds form control functionality to a component.
 *
 * @slot error-text - The error text to display
 * @slot hint-text - The hint text to display
 */
export function FormControlMixin<T extends Constructor<ReactiveElement>>(
  constructor: T
): T & Constructor<FormControl & DisabledMixinInterface> {
  class FormControlImpl extends DisabledMixin(constructor) {
    /**
     * This is necessary so we can check if an element implements this Mixin, since the
     * `FormControl` class isn't a generic class we can use in an `instanceof` comparison.
     *
     * @internal
     */
    static readonly extendsFormControlMixin = true;

    /** The application error takes precedence over the component's own error. */
    #customValidityMessage = '';

    /** The promise that resolves into a custom validity message. */
    #customValidityPromise?: Promise<string>;

    /**
     * The actual element that integrates with the form; either a Form Associated Custom Element, an
     * `<input>` or a `<textarea>`.
     */
    #formControlElement?: FormControlElement;

    #internalValidityMessage = '';

    #onInvalid = (event: Event): void => {
      // Prevent the browser from showing the built-in validation UI
      event.preventDefault();

      // Due to not knowing when to show the validation message, we'll just show it now
      // See https://github.com/whatwg/html/issues/9878
      if (!this.report) {
        this.report = true;
        this.updateValidity();
      }
    };

    /** Flag indicating whether the validity is being updated. */
    #updatingValidity = false;

    // A callback returned by the parent form component to unregister the control
    #unregister?: () => void;

    /** A control is dirty if the user has changed the value in the UI. */
    dirty = false;

    /** @internal Whether the form control should report the validity of the control. */
    report?: boolean;

    /** Optional property to indicate the valid state should be shown. */
    showValid = false;

    /** A control is marked touched once the user has triggered a blur event on it. */
    touched = false;

    /** The value for this form control. */
    value?: unknown;

    /** The error message to display when the control is invalid. */
    @property({ attribute: 'custom-validity' }) customValidity?: string;

    /** @internal Emits when the form control is added to the DOM. */
    @event({ name: 'sl-form-control' }) formControlEvent!: EventEmitter<SlFormControlEvent>;

    /** The name of the form control. */
    @property({ reflect: true }) name?: string;

    /**
     * Whether to show the validity state.
     *
     * @type {'valid' | 'invalid' | undefined}
     */
    @property({ attribute: 'show-validity', reflect: true }) showValidity: FormControlShowValidity;

    /** @internal Emits when the UI state (dirty, pristine, touched or untouched) of the form control changes. */
    @event({ name: 'sl-update-state' }) updateStateEvent!: EventEmitter<SlUpdateStateEvent>;

    /** @internal Emits when the validity of the form control changes. */
    @event({ name: 'sl-update-validity' })
    updateValidityEvent!: EventEmitter<SlUpdateValidityEvent>;

    /** @internal Emits when the form control can be validated. */
    @event({ name: 'sl-validate' }) validateEvent!: EventEmitter<SlValidateEvent>;

    /** The value used when submitting the form. */
    get formValue(): unknown {
      return this.value;
    }

    @property({ attribute: false })
    set formValue(value: unknown) {
      this.value = value;
    }

    /** @internal */
    get formControlElement(): FormControlElement {
      if (this.#formControlElement) {
        return this.#formControlElement;
      } else {
        throw new Error('A formControlElement must be set for the FormControlMixin to work');
      }
    }

    /** The form associated with the control. */
    get form(): HTMLFormElement | null {
      if (isNative(this.formControlElement)) {
        return this.formControlElement.form;
      } else {
        return elementInternalsOf(this.formControlElement).form;
      }
    }

    /**
     * The labels associated with the control.
     *
     * @type {`NodeListOf<HTMLLabelElement>` | null}
     */
    get labels(): NodeListOf<HTMLLabelElement> | null {
      if (isNative(this.formControlElement)) {
        return this.formControlElement.labels;
      } else {
        return elementInternalsOf(this.formControlElement).labels as NodeListOf<HTMLLabelElement>;
      }
    }

    /**
     * Returns the form value as used in a native `<form>`. This is always a string, File, FormData
     * or null.
     */
    get nativeFormValue(): FormValue {
      if (
        this.formValue === null ||
        this.formValue === undefined ||
        this.formValue instanceof File ||
        this.formValue instanceof FormData ||
        typeof this.formValue === 'string'
      ) {
        return this.formValue ?? null;
      } else if (typeof this.formValue === 'boolean') {
        return Boolean(this.formValue).toString();
      } else if (typeof this.formValue === 'number') {
        return Number(this.formValue).toString();
      } else if (typeof this.formValue === 'object' && 'toString' in this.formValue) {
        return (this.formValue as { toString(): string }).toString();
      } else {
        console.warn('Unknown form value type', this.formValue);

        return null;
      }
    }

    /**
     * Returns whether the form control is valid or not. Just like in a native form, a control that
     * is disabled or readonly is not validated, so it is always valid. This includes controls with
     * `aria-disabled="true"`, because the user can't fix those either.
     */
    get valid(): boolean {
      const { readonly } = this as { readonly?: boolean };

      // Not using `willValidate`, because that is only correct after the attributes are reflected
      return !this.interactive || !!readonly || this.validity.valid;
    }

    /**
     * String representing a localized (by the browser) message that describes the validation
     * constraints that the control does not satisfy (if any). The string is empty if the control is
     * not a candidate for constraint validation, or it satisfies its constraints.
     *
     * For true localization, see `getLocalizedValidationMessage()` instead.
     */
    get validationMessage(): string {
      if (isNative(this.formControlElement)) {
        return this.formControlElement.validationMessage;
      } else {
        return elementInternalsOf(this.formControlElement).validationMessage;
      }
    }

    /** Returns the validity state the control is in. */
    get validity(): ValidityState {
      if (isNative(this.formControlElement)) {
        return this.formControlElement.validity;
      } else {
        return elementInternalsOf(this.formControlElement).validity;
      }
    }

    /**
     * Returns the current validity state.
     *
     * @type {'valid' | 'invalid' | 'pending'}
     */
    get validityState(): FormControlValidityState {
      return this.#customValidityPromise ? 'pending' : this.valid ? 'valid' : 'invalid';
    }

    /** @internal */
    override firstUpdated(changes: PropertyValues<this>): void {
      super.firstUpdated(changes);

      // Emit the form control event after first render, so any parent components can listen to it
      const event = new CustomEvent('sl-form-control', {
        bubbles: true,
        composed: true,
        detail: {}
      }) as SlFormControlEvent;
      this.formControlEvent.emit(event);

      // Save the unregister function so the parent form can unregister the control
      this.#unregister = event.detail.unregister;
    }

    /** @internal */
    override disconnectedCallback(): void {
      this.#unregister?.();
      this.#unregister = undefined;

      this.#formControlElement?.removeEventListener('invalid', this.#onInvalid);

      super.disconnectedCallback();
    }

    /** @internal */
    override willUpdate(changes: PropertyValues<this>): void {
      super.willUpdate(changes);

      if (changes.has('customValidity')) {
        this.setCustomValidity(this.customValidity ?? '');
      }
    }

    /** @internal */
    override updated(changes: PropertyValues<this>): void {
      super.updated(changes);

      // Hide the error when the control is no longer validated, and show it again afterwards. Wait
      // until the component has updated its native element.
      if (
        this.report &&
        (changes.has('interactive') || (changes as PropertyValues).has('readonly'))
      ) {
        queueMicrotask(() => this.updateValidity());
      }

      if (changes.has('name') && isNative(this.formControlElement)) {
        this.formControlElement.name = this.name ?? '';
      }

      if (changes.has('showValidity')) {
        if (isNative(this.formControlElement)) {
          if (this.showValidity === 'invalid') {
            this.formControlElement.setAttribute('aria-invalid', 'true');
          } else {
            this.formControlElement.removeAttribute('aria-invalid');
          }
        } else {
          elementInternalsOf(this.formControlElement).ariaInvalid =
            this.showValidity === 'invalid' ? 'true' : null;
        }
      }
    }

    /**
     * Returns whether the control is valid. If the control is invalid, calling this will also cause
     * an `invalid` event to be dispatched. After calling this, the control will also report the
     * validity to the user.
     */
    reportValidity(): boolean {
      // Workaround for https://github.com/whatwg/html/issues/9878
      this.report = true;

      const valid = isNative(this.formControlElement)
        ? this.formControlElement.reportValidity()
        : elementInternalsOf(this.formControlElement).reportValidity();

      this.updateValidity();

      return valid;
    }

    /** @internal Reset the form control state */
    reset(value: unknown): void {
      this.dirty = false;
      this.formValue = value;
      this.report = false;
      this.showValidity = undefined;
      this.touched = false;

      this.updateValidity();
    }

    /**
     * Updates the state of the form control. It also emits an `sl-update-state` event to signal
     * that the state has changed.
     *
     * @internal
     */
    updateState({ dirty, touched }: { dirty?: boolean; touched?: boolean }): void {
      let emitEvent = false;

      if (dirty !== undefined) {
        emitEvent = this.dirty !== dirty;
        this.dirty = dirty;
      }

      if (touched !== undefined) {
        emitEvent = this.touched !== touched;
        this.touched = touched;
      }

      if (emitEvent) {
        this.updateStateEvent.emit();
      }
    }

    /**
     * Override this in a component to update internal validity using `setInternalValidity`. This is
     * called during the validity check. Use this for custom validation within a component. This
     * way, only a single `sl-update-validity` will be emitted.
     *
     * @internal
     */
    updateInternalValidity(): void {}

    /** @internal Sets the component's own error without replacing an application error. */
    setInternalValidity(message: string): void {
      // Consumers can also set a custom error directly on a slotted native input.
      if (
        isNative(this.formControlElement) &&
        this.validity.customError &&
        !this.#customValidityMessage &&
        !this.#internalValidityMessage
      ) {
        return;
      }

      this.#internalValidityMessage = message;
      this.#setNativeCustomValidity();
    }

    /**
     * Updates the validity of the form control. This does not _change_ the `validity` of the form
     * control, it just updates the display of any validation message. Changing the validity is up
     * to the form control itself.
     *
     * NOTE: This method updates the `showValidity` property and therefore should be called from
     * `willUpdate`, never from `updated` or you will trigger a new lifecycle update.
     *
     * @internal
     */
    updateValidity(emitValidateEvent = true): void {
      // Set flag so we do not re-enter this method
      this.#updatingValidity = true;

      // Give components a chance to update their internal validity
      this.updateInternalValidity();

      if (emitValidateEvent) {
        // Emit the validate event so custom validation can be run at the right time
        this.validateEvent.emit();
      }

      if (this.report) {
        if (this.valid) {
          this.showValidity = this.showValid ? 'valid' : undefined;
        } else {
          this.showValidity = 'invalid';
        }
      }

      this.updateValidityEvent.emit({
        valid: this.valid,
        validationMessage: this.valid ? '' : this.getLocalizedValidationMessage(),
        showValidity: this.showValidity
      });

      this.#updatingValidity = false;
    }

    /**
     * This returns a localized validation message. It does not support all `ValidityState`
     * properties, since some require more context than we have here. If you need to support more,
     * you can override this method in your own form control.
     */
    getLocalizedValidationMessage(): string {
      if (!isNative(this.formControlElement) || this.validity.valid || this.validity.customError) {
        return this.validationMessage;
      } else if (this.validity.badInput || this.validity.typeMismatch) {
        return msg('Please enter a valid value.', { id: 'sl.form.validation.invalidValue' });
      } else if (this.validity.patternMismatch) {
        return msg('Please match the format requested.', {
          id: 'sl.form.validation.patternMismatch'
        });
      } else if (this.validity.valueMissing) {
        return msg('Please fill in this field.', { id: 'sl.form.validation.valueMissing' });
      } else {
        let missingKey = '';
        for (const key in this.validity) {
          if (this.validity[key as keyof ValidityState] === true) {
            missingKey = key;
            break;
          }
        }

        console.warn(
          `Missing localized validation message for validity state "${missingKey}". Provide your own getLocalizedValidationMessage() method in your form control.`
        );

        return this.validationMessage;
      }
    }

    /**
     * Sets an application error for the form control. An empty string clears that error and
     * restores any validation message from the control itself.
     *
     * @param message The validation message.
     */
    setCustomValidity(message: string | Promise<string>): void {
      if (typeof message !== 'string') {
        this.#customValidityPromise = message;

        void message
          .then(result => {
            // A newer validation may have replaced this promise while it was pending.
            if (this.#customValidityPromise !== message) {
              return;
            }

            this.#customValidityPromise = undefined;
            this.#customValidityMessage = result;
            this.#setNativeCustomValidity();
            // Re-emitting sl-validate here could start another validation loop.
            this.updateValidity(false);
          })
          .finally(() => {
            if (this.#customValidityPromise === message) {
              this.#customValidityPromise = undefined;
            }
          });

        return;
      }

      this.#customValidityPromise = undefined;
      this.#customValidityMessage = message;
      this.#setNativeCustomValidity();

      // If `setCustomValidity` is called during an `updateValidity` call, do not re-enter the method
      if (!this.#updatingValidity) {
        this.updateValidity();
      }
    }

    /**
     * This tells the mixin what the form control element is. This can either be a native input or
     * textarea element, or a Form Associated Custom Element (FACE) with an elementInternals
     * property (or the deprecated internals property).
     *
     * The form control element must be either the same as the FormControlMixin host (in the case of
     * a FACE), or a child of it. Otherwise we can't link the validation message to the form control
     * element, which is necessary for accessibility.
     *
     * @param element The form control element.
     * @internal
     */
    setFormControlElement(element: FormControlElement): void {
      this.#formControlElement = element;
      this.#formControlElement.addEventListener('invalid', this.#onInvalid);
    }

    #setNativeCustomValidity(): void {
      const message = this.#customValidityMessage || this.#internalValidityMessage;

      if (isNative(this.formControlElement)) {
        this.formControlElement.setCustomValidity(message);
      } else {
        if (message === '') {
          elementInternalsOf(this.formControlElement).setValidity({});
        } else {
          elementInternalsOf(this.formControlElement).setValidity({ customError: true }, message);
        }
      }
    }
  }

  return FormControlImpl;
}
