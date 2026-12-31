import {
  type EventEmitter,
  EventsController,
  type Path,
  type PathKeys,
  event,
  getValueByPath,
  setValueByPath
} from '@sl-design-system/shared';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html
} from 'lit';
import { property } from 'lit/decorators.js';
import { type FormControl, type SlFormControlEvent } from './form-control-mixin.js';
import { FormField, type SlFormFieldEvent } from './form-field.js';
import styles from './form.css' with { type: 'css' };
import { type LabelMark } from './label.js';

declare global {
  interface HTMLElementTagNameMap {
    'sl-form': Form;
  }
}

export type SlResetEvent = CustomEvent<void> & { target: Form };
export type SlSubmitEvent = CustomEvent<void> & { target: Form };

const announceErrorsConverter = {
  fromAttribute: (value: string | null): boolean => value !== null && value !== 'false'
};

/**
 * This component is a wrapper for the form controls.
 *
 * It is used to provide the ability to report the validity of all the form controls, not just the
 * invalid ones. By calling the `reportValidity()` method, it in turn will call the
 * `reportValidity()` methods of all the form controls.
 *
 * This wrapper is necessary because the native form lacks this behavior. See
 * https://github.com/whatwg/html/issues/9878
 */
// oxlint-disable-next-line typescript/no-explicit-any
export class Form<T extends Record<string, any> = Record<string, any>> extends LitElement {
  /** @internal */
  static override styles: CSSResultGroup = styles;

  // oxlint-disable-next-line no-unused-private-class-members
  #events = new EventsController(this, {
    'sl-form-control': this.#onFormControl,
    'sl-form-field': this.#onFormField
  });

  /** Stores blur listeners for cleanup when controls unregister. */
  #controlBlurListeners = new Map<HTMLElement & FormControl, EventListener>();

  /** Indicates whether to show validity state. */
  #showValidity = false;

  /**
   * The form value explicitly set; this may be set before the form controls have registered
   * themselves with the form. So we cache this value so that we can set it on the form controls
   * when they are ready.
   */
  #value: T | undefined;

  /** Value when the form is initialized, used when the form is reset. */
  #initialValue: T | undefined;

  /** The controls in the form; not necessarily the same amount as the fields. */
  controls: Array<HTMLElement & FormControl> = [];

  /** The fields in the form. */
  fields: FormField[] = [];

  /** A form is marked dirty when the user has modified a form control. */
  get dirty(): boolean {
    return this.controls.some(c => c.dirty);
  }

  /** Will disable the entire form when true. */
  @property({ type: Boolean }) disabled?: boolean;

  /**
   * Whether field-level validation messages are announced via the live-region announcer.
   *
   * Enabled by default. When you use aggregated validation messaging (with `<sl-inline-message>`),
   * set `announce-errors="false"` to avoid duplicate screen reader announcements.
   */
  @property({ attribute: 'announce-errors', converter: announceErrorsConverter })
  announceErrors = true;

  /**
   * Validates controls on blur. Format and value errors are shown when the user leaves a field. For
   * required fields, errors are only shown when the user has actually interacted with the field
   * (typed something, cleared it, or used the mouse to change the value). Simply tabbing through a
   * required field without changing it shows no error, so keyboard and screen reader users can
   * explore the form without being interrupted by error announcements. Fields never interacted with
   * are still validated when `reportValidity()` is called.
   */
  @property({ attribute: 'validate-on-blur', type: Boolean }) validateOnBlur = false;

  /** Whether the form is invalid. */
  get invalid(): boolean {
    return !this.valid;
  }

  /**
   * Which fields to mark in their label: only the `required` or only the `optional` ones. When not
   * set, the form marks whichever group is smaller. This does not affect validation.
   */
  @property() mark?: LabelMark;

  /** A form is marked pristine as long as the user hasn't modified anything in the form. */
  get pristine(): boolean {
    return !this.dirty;
  }

  /** @internal Emits when the form has been reset. */
  @event({ name: 'sl-reset' }) resetEvent!: EventEmitter<SlResetEvent>;

  /** Indicates whether to show validity state. */
  get showValidity(): boolean {
    return this.#showValidity;
  }

  /** @internal Emits when the form is to be submitted. */
  @event({ name: 'sl-submit' }) submitEvent!: EventEmitter<SlSubmitEvent>;

  /** A form is marked touched once the user has triggered a blur event on a form control. */
  get touched(): boolean {
    return this.controls.some(c => c.touched);
  }

  /** A form is marked untouched as long as the user hasn't trigger a blur event on a form control. */
  get untouched(): boolean {
    return !this.touched;
  }

  /** Whether the form is valid. */
  get valid(): boolean {
    return this.controls.every(c => c.valid);
  }

  /** The aggregated value of all form controls. */
  get value(): T {
    const value = this.controls.reduce((value, control) => {
      if (control.name) {
        setValueByPath(
          value as T,
          control.name as PathKeys<T>,
          control.formValue as Path<T, PathKeys<T>>
        );
      }
      return value;
    }, {}) as T;

    if (!this.#initialValue && !!value) {
      this.#initialValue = value;
    }

    return value;
  }

  @property({ attribute: false })
  set value(value: T | undefined) {
    this.#value = value;

    if (value) {
      this.controls
        .filter(c => c.name)
        .forEach(c => (c.formValue = getValueByPath(value, c.name! as PathKeys<T>)));
    } else {
      this.controls.forEach(c => (c.formValue = undefined));
    }
  }

  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    this.#initialValue = this.#value;
  }

  override disconnectedCallback(): void {
    this.#controlBlurListeners.forEach((_, control) => this.#removeControlBlurListener(control));

    super.disconnectedCallback();
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (changes.has('disabled')) {
      this.controls.forEach(control => (control.disabled = this.disabled));
    }

    if (changes.has('announceErrors')) {
      this.fields.forEach(field => (field.announceErrors = this.announceErrors));
    }

    if (changes.has('mark')) {
      this.#updateMarkedFields();
    }
  }

  // Waits for the form and all controls that implement `updateComplete` to complete their update cycle
  protected override async getUpdateComplete(): Promise<boolean> {
    const superComplete = await super.getUpdateComplete();
    await Promise.all(
      this.controls.map(c => c.updateComplete).filter((p): p is Promise<boolean> => p !== undefined)
    );
    return superComplete;
  }

  override render(): TemplateResult {
    return html`<slot></slot>`;
  }

  /** Calls `reportValidity()` on all form controls and returns if they are all valid. */
  reportValidity(): boolean {
    this.#showValidity = true;

    // First .map(), then .every() to ensure all reportValidity() calls are made
    return this.controls.map(c => c.reportValidity()).every(Boolean);
  }

  /** If the form is valid, it will emit an `sl-submit` event. */
  requestSubmit(): void {
    if (this.reportValidity()) {
      this.submitEvent.emit();
    }
  }

  /** Puts all the initial values of the form controls back and updates the validity of all fields. */
  reset(): void {
    this.controls.map(c => {
      if (c.name) {
        c.reset(this.#initialValue?.[c.name]);
      }
    });

    this.resetEvent.emit();
  }

  #isFormControl(element: unknown): element is HTMLElement & FormControl {
    return element instanceof HTMLElement && 'formControlElement' in element;
  }

  #isEmptyValue(value: unknown): boolean {
    return value == null || value === '' || (Array.isArray(value) && value.length === 0);
  }

  #removeControlBlurListener(control: HTMLElement & FormControl): void {
    const onControlBlur = this.#controlBlurListeners.get(control);

    if (onControlBlur) {
      control.removeEventListener('sl-blur', onControlBlur);
      this.#controlBlurListeners.delete(control);
    }
  }

  #validateControlOnBlur(control: HTMLElement & FormControl): void {
    if (!this.validateOnBlur) {
      return;
    }

    // Skip only untouched *empty* required controls so keyboard/screen reader users can tab
    // through a form without premature required errors.
    if (control.required && !control.dirty && this.#isEmptyValue(control.formValue)) {
      return;
    }

    // In validate-on-blur mode, only show errors on blur.
    // If we call reportValidity() while the control is still valid,
    // later typing errors can appear immediately instead of on blur.
    if (control.valid) {
      return;
    }

    control.reportValidity();
  }

  #onFormControl(event: SlFormControlEvent): void {
    if (
      !(event.composedPath()[0] instanceof EventTarget) ||
      !(event.composedPath()[0] instanceof HTMLElement) ||
      !this.#isFormControl(event.composedPath()[0])
    ) {
      return;
    }
    const control = event.composedPath()[0] as HTMLElement & FormControl;

    event.preventDefault();
    event.stopPropagation();

    // Re-registration can happen for the same control. Keep exactly one blur listener.
    this.#removeControlBlurListener(control);

    const onControlBlur: EventListener = () => this.#validateControlOnBlur(control);

    control.addEventListener('sl-blur', onControlBlur);
    this.#controlBlurListeners.set(control, onControlBlur);

    // Allow the control to unregister itself; this is necessary because by the
    // time `disconnectedCallback` is called, the control has already
    // been removed from the DOM; so any events emitted will never reach the form.
    event.detail.unregister = () => {
      this.#removeControlBlurListener(control);

      this.controls = this.controls.filter(c => c !== control);
    };

    // Wait for the next frame change the control's properties
    requestAnimationFrame(() => {
      if (control.name && this.#value) {
        control.formValue = getValueByPath(this.#value, control.name as PathKeys<T>);
      }

      if (this.disabled) {
        control.disabled = this.disabled;
      }

      this.controls = [...this.controls.filter(c => c !== control), control];
      this.controls.find(c => c.autofocus)?.focus();
    });
  }

  async #onFormField(event: SlFormFieldEvent): Promise<void> {
    const field = event.target;

    event.preventDefault();
    event.stopPropagation();

    // Allow the field to unregister itself; this is necessary because by the
    // time `disconnectedCallback` is called, the field has already
    // been removed from the DOM; so any events emitted will never reach the form.
    event.detail.unregister = () => {
      this.fields = this.fields.filter(f => f !== field);
      this.#updateMarkedFields();
    };

    this.fields = [...this.fields, field];

    field.announceErrors = this.announceErrors;

    // Give the form field time to set the control
    await field.updateComplete;
    this.#updateMarkedFields();
  }

  #updateMarkedFields(): void {
    if (this.mark) {
      this.fields.forEach(field => (field.mark = this.mark));

      return;
    }

    // Count the required form controls
    const requiredCount = this.fields.reduce((count, field) => {
      return count + (field.control?.required ? 1 : 0);
    }, 0);

    /**
     * If the required form controls outnumber the optional form controls, then mark the optional
     * form controls. If the optional form controls outnumber the required form controls, mark the
     * required form controls. If there is only a single form element, do nothing.
     */
    const optionalCount = this.fields.length - requiredCount,
      mark = requiredCount <= optionalCount ? 'required' : 'optional';

    this.fields.forEach(field => (field.mark = mark));
  }
}
