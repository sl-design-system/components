import { localized, msg, str } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Button } from '@sl-design-system/button';
import { ButtonBar } from '@sl-design-system/button-bar';
import { Calendar, getRangeSelectionMessage } from '@sl-design-system/calendar';
import {
  type DateFieldShape,
  type DateFieldSize,
  DateInput,
  type SlDateInputEvent
} from '@sl-design-system/date-field';
import { FormControlMixin } from '@sl-design-system/form';
import { Icon } from '@sl-design-system/icon';
import { type EventEmitter, EventsController, event } from '@sl-design-system/shared';
import { dateConverter, dateListConverter } from '@sl-design-system/shared/converters.js';
import { isDateInList, isSameDate, normalizeDateTime } from '@sl-design-system/shared/date.js';
import {
  type SlBlurEvent,
  type SlChangeEvent,
  type SlFocusEvent
} from '@sl-design-system/shared/events.js';
import { ariaNotify } from '@sl-design-system/shared/helpers/aria-notify.js';
import { ElementInternalsMixin } from '@sl-design-system/shared/mixins/element-internals.js';
import { LocaleMixin } from '@sl-design-system/shared/mixins/locale.js';
import { FieldButton } from '@sl-design-system/text-field';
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
import inputStyles from './date-range-field-input.css' with { type: 'css' };
import styles from './date-range-field.css' with { type: 'css' };

declare global {
  interface HTMLElementTagNameMap {
    'sl-date-range-field': DateRangeField;
  }
}

export type DateRange = readonly [start: Date, end: Date];

const serializeDate = (date: Date): string =>
  [
    String(date.getFullYear()).padStart(4, '0'),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0')
  ].join('-');

function parseRange(value: string | null): DateRange | undefined {
  if (!value || !/^\d{4}-\d{2}-\d{2}\/\d{4}-\d{2}-\d{2}$/.test(value)) {
    return undefined;
  }

  const [startText, endText] = value.split('/'),
    start = new Date(`${startText}T00:00:00`),
    end = new Date(`${endText}T00:00:00`);

  return serializeDate(start) === startText && serializeDate(end) === endText
    ? [start, end]
    : undefined;
}

/** The date segments of the start and end date, styled to sit inside the range field. */
class DateRangeFieldInput extends DateInput {
  static override styles: CSSResultGroup = [DateInput.styles, inputStyles];

  protected override getAdjacentInput(direction: 1 | -1): DateInput | null {
    const target = direction === 1 ? '#end' : '#start';
    return this.matches(target)
      ? null
      : (this.parentElement?.querySelector<DateInput>(target) ?? null);
  }
}

/**
 * A form control for editing two dates and choosing a range in a shared calendar.
 *
 * @slot - Optional action controls rendered below the calendar. Add `hide-picker` to a control to
 *   close the picker automatically after it is clicked.
 * @slot calendar - Optional custom calendar content. A slotted `<sl-calendar>` needs
 *   `mode="range"`.
 */
@localized()
export class DateRangeField extends LocaleMixin(
  FormControlMixin(ScopedElementsMixin(ElementInternalsMixin(LitElement)))
) {
  /** @internal */
  static formAssociated = true;

  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-button': Button,
      'sl-button-bar': ButtonBar,
      'sl-calendar': Calendar,
      'sl-date-input': DateRangeFieldInput,
      'sl-field-button': FieldButton,
      'sl-icon': Icon
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  // eslint-disable-next-line no-unused-private-class-members
  #events = new EventsController(this, {
    click: this.#onClick,
    focusin: this.#onFocusIn,
    focusout: this.#onFocusOut
  });

  #announcementTimeout?: ReturnType<typeof setTimeout>;
  #initialValue?: DateRange;
  #pendingClearWriteBack = false;

  /** Watches light DOM changes so action controls can be rendered only when needed. */
  #slotObserver = new MutationObserver(() => this.#updateHasActionSlotContent());

  #syncInputs = false;
  #value?: DateRange;

  @query('#start') private startInput?: DateInput;
  @query('#end') private endInput?: DateInput;
  @query('#picker') private picker?: HTMLDialogElement;
  @state() private formDisabled = false;
  @state() private hasActionSlotContent = false;
  @state() private pickerOpen = false;

  /** @internal Emits when the focus leaves the field. */
  @event({ name: 'sl-blur' }) blurEvent!: EventEmitter<SlBlurEvent>;

  /**
   * The calendar element. This returns the calendar while the picker is open, or always when a
   * calendar is slotted. Otherwise it returns null.
   */
  get calendar(): Calendar | null {
    return this.#slottedCalendar ?? this.renderRoot.querySelector('sl-calendar');
  }

  /** @internal Emits when the completed range changes. */
  @event({ name: 'sl-change' }) changeEvent!: EventEmitter<SlChangeEvent<DateRange | undefined>>;

  /** Whether the field is disabled. */
  @property({ type: Boolean, reflect: true }) override disabled?: boolean;

  /** Dates that cannot be selected as a start or end date. */
  @property({ attribute: 'disabled-dates', converter: dateListConverter }) disabledDates?: Date[];

  /** Placeholder for the end date. */
  @property({ attribute: 'end-placeholder' }) endPlaceholder?: string;

  /** The first day of the week, where 0 is Sunday and 1 is Monday. */
  @property({ type: Number, attribute: 'first-day-of-week' }) firstDayOfWeek?: number;

  /** @internal Emits when the field receives focus from outside. */
  @event({ name: 'sl-focus' }) focusEvent!: EventEmitter<SlFocusEvent>;

  override get formValue(): string | null {
    return this.value?.map(serializeDate).join('/') ?? null;
  }

  override set formValue(value: DateRange | string | null | undefined) {
    this.value = typeof value === 'string' ? parseRange(value) : (value ?? undefined);
  }

  /** Dates with an indicator in the calendar. */
  @property({ attribute: false }) indicatorDates?: Calendar['indicatorDates'];

  /** The latest selectable date. */
  @property({ converter: dateConverter }) max?: Date;

  /** The earliest selectable date. */
  @property({ converter: dateConverter }) min?: Date;

  /**
   * The month to show when opening the calendar. A completed range takes precedence and opens the
   * calendar on its start date.
   */
  @property({ converter: dateConverter }) month?: Date;

  /** The preferred number of months in the picker. */
  @property({ type: Number, attribute: 'number-of-months' }) numberOfMonths: 1 | 2 = 2;

  /** Whether users can browse the calendar without editing the range. */
  @property({ type: Boolean, reflect: true }) readonly?: boolean;

  /**
   * When set, a "Confirm" button is shown in the picker and the range chosen in the calendar is
   * only applied after it is clicked. Custom action controls can still close the picker with
   * `hide-picker`. If such an action should also commit a value without using "Confirm", its click
   * handler needs to set the value itself.
   */
  @property({ type: Boolean, attribute: 'require-confirmation' }) requireConfirmation?: boolean;

  /** Whether a completed range is required. */
  @property({ type: Boolean, reflect: true }) override required?: boolean;

  /** Whether dates can only be chosen in the calendar. */
  @property({ type: Boolean, reflect: true, attribute: 'select-only' }) selectOnly?: boolean;

  /** The shape of the field. */
  @property({ reflect: true }) shape?: DateFieldShape;

  /** Whether to show week numbers in the calendar. */
  @property({ type: Boolean, attribute: 'show-week-numbers' }) showWeekNumbers?: boolean;

  /** The size of the field. */
  @property({ reflect: true }) size?: DateFieldSize;

  /** Placeholder for the start date. */
  @property({ attribute: 'start-placeholder' }) startPlaceholder?: string;

  override get value(): DateRange | undefined {
    return this.#value;
  }

  /** The completed range. The value attribute accepts YYYY-MM-DD/YYYY-MM-DD. */
  @property({ converter: parseRange })
  override set value(value: DateRange | undefined) {
    // CustomEvent.detail is null when the emitted range is undefined.
    const writeBack = !value && this.#pendingClearWriteBack;
    this.#pendingClearWriteBack = false;
    if (writeBack) {
      return;
    }

    this.#setValue(value, 'external');
    this.requestUpdate();
  }

  get #isDisabled(): boolean {
    return !!(this.disabled || this.formDisabled);
  }

  get #slottedCalendar(): Calendar | null {
    return this.querySelector<Calendar>('sl-calendar[slot="calendar"]');
  }

  override connectedCallback(): void {
    super.connectedCallback();

    this.elementInternals.role = 'group';
    this.setFormControlElement(this);

    this.#slotObserver.observe(this, {
      attributeFilter: ['slot'],
      attributes: true,
      childList: true,
      subtree: true
    });
    this.#updateHasActionSlotContent();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();

    this.#slotObserver.disconnect();
    clearTimeout(this.#announcementTimeout);
    this.hidePicker();
  }

  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    this.#initialValue = this.value;
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (
      changes.has('locale') ||
      changes.has('value') ||
      changes.has('disabledDates') ||
      changes.has('max') ||
      changes.has('min') ||
      changes.has('required') ||
      this.#syncInputs
    ) {
      this.elementInternals.setFormValue(this.formValue);
      this.updateValidity();
    }

    if (changes.has('value')) {
      this.#syncSlottedCalendar();
    }
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (this.#syncInputs && this.startInput && this.endInput) {
      // Clearing a partial date fires an input event before the other editor is updated.
      this.startInput.value = this.value?.[0];
      this.endInput.value = this.value?.[1];
      this.#syncInputs = false;
    }

    if (this.#isDisabled) {
      this.hidePicker();
    }
  }

  override focus(): void {
    this.startInput?.focus();
  }

  /** @internal */
  formDisabledCallback(disabled: boolean): void {
    this.formDisabled = disabled;
  }

  /** @internal */
  formResetCallback(): void {
    this.#pendingClearWriteBack = false;
    this.#syncInputs = true;
    this.reset(this.#initialValue);
  }

  /** Closes the range picker. */
  hidePicker(): void {
    this.pickerOpen = false;
    this.picker?.close();
  }

  /** Opens the range picker and moves focus to its calendar. */
  showPicker(): void {
    if (!this.picker || this.pickerOpen || this.#isDisabled) {
      return;
    }

    clearTimeout(this.#announcementTimeout);
    this.pickerOpen = true;

    // Render the calendar before showing the dialog so it can receive focus.
    void this.updateComplete.then(() => {
      if (!this.isConnected || !this.pickerOpen || this.#isDisabled || this.picker?.open) {
        return;
      }

      this.picker?.showModal();
      requestAnimationFrame(() => {
        const calendar = this.calendar;

        if (this.picker?.open && calendar && !calendar.matches(':focus-within')) {
          calendar.focus();
        }
      });
    });
  }

  override render(): TemplateResult {
    const pickerLabel = msg('Select date range', { id: 'sl.dateRangeField.selectRange' }),
      hasExtraControls = this.requireConfirmation || this.hasActionSlotContent;

    return html`
      <div class="field" ?data-disabled=${this.#isDisabled}>
        <div class="wrapper">
          ${this.#renderInput(
            'start',
            msg('Start date', { id: 'sl.dateRangeField.startDate' }),
            this.startPlaceholder
          )}
          <sl-icon aria-hidden="true" class="range-arrow" name="arrow-right"></sl-icon>
          ${this.#renderInput(
            'end',
            msg('End date', { id: 'sl.dateRangeField.endDate' }),
            this.endPlaceholder
          )}
        </div>
        <sl-field-button
          @click=${this.showPicker}
          ?disabled=${this.#isDisabled}
          aria-controls="picker"
          aria-disabled=${ifDefined(this.#isDisabled ? 'true' : undefined)}
          aria-expanded=${this.pickerOpen ? 'true' : 'false'}
          aria-haspopup="dialog"
          aria-label=${pickerLabel}
          shape=${ifDefined(this.shape)}
          size=${ifDefined(this.size)}
          tabindex=${this.#isDisabled ? '-1' : '0'}>
          <sl-icon aria-hidden="true" name="calendar" size="sm"></sl-icon>
        </sl-field-button>
      </div>
      <dialog
        @click=${this.#onPickerClick}
        @close=${this.#onPickerClose}
        @keydown=${this.#onPickerKeydown}
        aria-label=${pickerLabel}
        id="picker">
        ${
          this.pickerOpen
            ? html`
                <slot
                  @slotchange=${this.#syncSlottedCalendar}
                  @sl-change=${this.#onCalendarChange}
                  name="calendar">
                  <sl-calendar
                    ?readonly=${this.readonly}
                    ?show-week-numbers=${this.showWeekNumbers}
                    .disabledDates=${this.disabledDates}
                    .indicatorDates=${this.indicatorDates}
                    .max=${this.max}
                    .min=${this.min}
                    .month=${this.month ?? this.startInput?.value ?? this.endInput?.value}
                    .numberOfMonths=${this.numberOfMonths}
                    .range=${this.value}
                    first-day-of-week=${ifDefined(this.firstDayOfWeek)}
                    locale=${ifDefined(this.locale)}
                    mode="range"
                    show-today></sl-calendar>
                </slot>
                ${
                  hasExtraControls
                    ? html`
                        <sl-button-bar @click=${this.#onActionClick}>
                          <slot></slot>
                          ${
                            this.requireConfirmation
                              ? html`
                                  <sl-button @click=${this.#onConfirm} variant="primary">
                                    ${msg('Confirm', { id: 'sl.dateField.confirm' })}
                                    <sl-icon name="check"></sl-icon>
                                  </sl-button>
                                `
                              : nothing
                          }
                        </sl-button-bar>
                      `
                    : nothing
                }
              `
            : nothing
        }
      </dialog>
    `;
  }

  /** @internal */
  override updateInternalValidity(): void {
    const range = this.value,
      min = this.min && normalizeDateTime(this.min),
      max = this.max && normalizeDateTime(this.max),
      inputs = this.#syncInputs ? [] : [this.startInput, this.endInput],
      inputMessage = inputs.map(input => input?.getDateValidationMessage()).find(Boolean),
      // A pasted date sets `value` before the parts catch up in the next render, so check both.
      hasDraft = inputs.some(
        input =>
          input && (input.value || Object.values(input.dateParts).some(part => part !== undefined))
      );
    let message = '';

    if (range && min && range[0] < min) {
      const date = min.toLocaleDateString(this.locale);
      message = msg(str`Please select a date that is no earlier than ${date}.`, {
        id: 'sl.dateField.rangeUnderflow'
      });
    } else if (range && max && range[1] > max) {
      const date = max.toLocaleDateString(this.locale);
      message = msg(str`Please select a date that is no later than ${date}.`, {
        id: 'sl.dateField.rangeOverflow'
      });
    } else if (range?.some(date => isDateInList(date, this.disabledDates))) {
      message = msg('Please choose dates that are available.', {
        id: 'sl.dateRangeField.unavailable'
      });
    } else if (inputMessage && !range) {
      message = inputMessage;
    } else if (!range && (this.required || hasDraft)) {
      message = msg('Please enter a start and end date.', { id: 'sl.dateRangeField.incomplete' });
    }

    this.setInternalValidity(message);
  }

  #renderInput(id: string, label: string, placeholder?: string): TemplateResult {
    return html`
      <sl-date-input
        @sl-change=${this.#onInputChange}
        @sl-date-input=${this.#onInputUpdate}
        ?disabled=${this.#isDisabled}
        ?readonly=${this.readonly}
        ?select-only=${this.selectOnly}
        aria-label=${label}
        id=${id}
        locale=${ifDefined(this.locale)}
        placeholder=${ifDefined(placeholder)}
        role="group"
        size=${ifDefined(this.size)}></sl-date-input>
    `;
  }

  #setValue(value: DateRange | undefined, source: 'external' | 'input' | 'picker'): boolean {
    const [start, end] = value ?? [],
      previous = this.#value,
      range: DateRange | undefined =
        start instanceof Date && end instanceof Date && !isNaN(+start) && !isNaN(+end)
          ? start <= end
            ? [normalizeDateTime(start), normalizeDateTime(end)]
            : [normalizeDateTime(end), normalizeDateTime(start)]
          : undefined;

    if (
      (!previous && !range) ||
      (previous && range && isSameDate(previous[0], range[0]) && isSameDate(previous[1], range[1]))
    ) {
      // The public range is sorted, but the editors keep their order until focus leaves.
      this.#syncInputs ||= source === 'picker' || (source === 'external' && !range);
      return false;
    }

    this.#syncInputs = source !== 'input';
    this.#value = range;
    this.requestUpdate('value', previous);
    return true;
  }

  #commit(value: DateRange | undefined, source: 'input' | 'picker'): void {
    const changed = this.#setValue(value, source);

    this.updateState({ dirty: true });
    this.updateValidity();

    if (changed) {
      this.#pendingClearWriteBack = source === 'input' && !this.value;
      this.changeEvent.emit(this.value);
      if (this.#pendingClearWriteBack) {
        // A Lit parent queues its render during sl-change. Allow that render one write-back.
        queueMicrotask(() => {
          this.#pendingClearWriteBack = false;
        });
      }
    }
  }

  /** Applies a range chosen in the picker, then continues in the start date like sl-date-field. */
  #selectRange(range: DateRange | undefined): void {
    // A slotted calendar does not know the state of the field, so it must not change a readonly
    // one. Putting the range of the field back keeps it from showing a selection that was ignored.
    if (this.readonly) {
      this.#syncSlottedCalendar();

      return;
    }

    this.#commit(range, 'picker');
    this.hidePicker();
    this.focus();

    if (this.isConnected && this.value) {
      this.#announcementTimeout = ariaNotify(getRangeSelectionMessage(this.value, this.locale));
    }
  }

  #syncSlottedCalendar(): void {
    const calendar = this.#slottedCalendar;

    if (calendar) {
      calendar.rangeStart = undefined;
      calendar.range = this.value && [...this.value];
    }
  }

  #updateHasActionSlotContent(): void {
    this.hasActionSlotContent = Array.from(this.children).some(
      child => child.slot !== 'calendar' && child.tagName !== 'STYLE'
    );
  }

  #isInside(target: EventTarget | null): boolean {
    return target instanceof Node && (this.contains(target) || this.renderRoot.contains(target));
  }

  #onActionClick(event: Event): void {
    const action = event
      .composedPath()
      .find(
        (target): target is HTMLElement =>
          target instanceof HTMLElement &&
          this.contains(target) &&
          target.slot !== 'calendar' &&
          target.hasAttribute('hide-picker')
      );

    if (action) {
      this.hidePicker();
    }
  }

  #onCalendarChange(event: SlChangeEvent<Date | Date[]>): void {
    event.stopPropagation();

    if (Array.isArray(event.detail) && event.detail.length === 2) {
      event.preventDefault();
      const range: DateRange = [event.detail[0], event.detail[1]];

      if (!this.requireConfirmation) {
        this.#selectRange(range);
      } else if (!this.readonly) {
        const message = getRangeSelectionMessage(range, this.locale),
          instruction = msg('Confirm to apply.', { id: 'sl.dateRangeField.confirmToApply' });

        clearTimeout(this.#announcementTimeout);
        this.#announcementTimeout = ariaNotify(() =>
          this.picker?.open && this.calendar?.range === event.detail
            ? `${message} ${instruction}`
            : undefined
        );
      }
    }
  }

  #onClick(event: MouseEvent): void {
    if (event.composedPath()[0] === this && !this.#isDisabled) {
      this.focus();
    }
  }

  #onConfirm(): void {
    const calendar = this.calendar,
      [start, end] = calendar?.range ?? [];

    // An untouched picker has no range when the user has only typed one date. An empty array
    // represents an explicit clear, even when the field contains only a draft.
    if (!calendar || calendar.rangeStart || this.readonly || (!calendar.range && !this.value)) {
      this.#syncSlottedCalendar();
      this.hidePicker();
    } else {
      this.#selectRange(start && end ? [start, end] : undefined);
    }
  }

  #onFocusIn(event: FocusEvent): void {
    // Slotted controls live in the light DOM, so focus moving to or from them stays in the field.
    if (!this.#isInside(event.relatedTarget)) {
      this.focusEvent.emit();
    }
  }

  #onFocusOut(event: FocusEvent): void {
    if (!this.#isInside(event.relatedTarget)) {
      const start = this.startInput?.value,
        end = this.endInput?.value;

      // Only reorder typed dates once the user is done with the field; doing it while moving
      // between the two editors would swap the dates under the user's hands.
      if (start && end && start > end) {
        this.#syncInputs = true;
        this.requestUpdate();
      }

      this.updateState({ touched: true });
      this.blurEvent.emit();
    }
  }

  #onInputChange(event: SlChangeEvent<Date | undefined>): void {
    event.stopPropagation();

    const start = this.startInput?.value,
      end = this.endInput?.value;

    this.#commit(start && end ? [start, end] : undefined, 'input');
  }

  #onInputUpdate(event: SlDateInputEvent): void {
    event.stopPropagation();

    if (event.detail.dirty) {
      this.updateState({ dirty: true });
    }

    // This emits `sl-validate` as well, so a custom message set by a listener is kept.
    this.updateValidity();
  }

  #onPickerClick(event: MouseEvent): void {
    if (event.target !== this.picker || !this.picker) {
      return;
    }

    const { left, right, top, bottom } = this.picker.getBoundingClientRect();

    if (
      event.clientX < left ||
      event.clientX > right ||
      event.clientY < top ||
      event.clientY > bottom
    ) {
      this.hidePicker();
    }
  }

  #onPickerClose(): void {
    if (!this.picker?.open) {
      this.pickerOpen = false;
    }
  }

  #onPickerKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      // Keep native dialog dismissal and focus restoration scoped to this picker.
      event.stopPropagation();
    }
  }
}
