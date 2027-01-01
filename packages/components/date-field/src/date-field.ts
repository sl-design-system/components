import { localized, msg } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Button } from '@sl-design-system/button';
import { ButtonBar } from '@sl-design-system/button-bar';
import { Calendar } from '@sl-design-system/calendar';
import { FormControlMixin } from '@sl-design-system/form';
import { Icon } from '@sl-design-system/icon';
import { type EventEmitter, EventsController, event } from '@sl-design-system/shared';
import { dateConverter } from '@sl-design-system/shared/converters.js';
import { isSameDate } from '@sl-design-system/shared/date.js';
import {
  type SlBlurEvent,
  type SlChangeEvent,
  type SlFocusEvent
} from '@sl-design-system/shared/events.js';
import { FieldButton } from '@sl-design-system/text-field';
import { type CSSResultGroup, type PropertyValues, type TemplateResult, html, nothing } from 'lit';
import { property, query, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import styles from './date-field.css' with { type: 'css' };
import { DateInput } from './date-input.js';
import { parseDateString } from './utils.js';

declare global {
  interface HTMLElementTagNameMap {
    'sl-date-field': DateField;
  }
}

export type DateFieldShape = 'rect' | 'pill';

export type DateFieldSize = 'md' | 'lg';

/**
 * A form component that allows the user to pick a date from a calendar. Uses individual spinbutton
 * inputs per date part for improved accessibility.
 *
 * @slot - Optional action controls rendered below the calendar. Add `hide-picker` to a control to
 *   close the picker automatically after it is clicked.
 * @slot calendar - Optional custom calendar content.
 * @cssState disabled - Set when the control is disabled, by itself or by a fieldset, or has
 *   `aria-disabled="true"`.
 * @cssState has-focus - Set when the date field has focus.
 * @cssState has-value - Set when the date field has a value.
 * @cssState placeholder-shown - Set when the date field is empty and has a placeholder.
 */
@localized()
export class DateField extends FormControlMixin(ScopedElementsMixin(DateInput)) {
  /** @internal */
  static formAssociated = true;

  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-button': Button,
      'sl-button-bar': ButtonBar,
      'sl-calendar': Calendar,
      'sl-field-button': FieldButton,
      'sl-icon': Icon
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = [DateInput.styles, styles];

  /** Events controller. */
  // oxlint-disable-next-line no-unused-private-class-members
  #events = new EventsController(this, {
    click: this.#onClick
  });

  /** Tracks calendar view transitions while the dialog is open. */
  #calendarView: 'day' | 'month' | 'year' = 'day';

  /** Watches light DOM changes so action controls can be rendered only when needed. */
  #slotObserver = new MutationObserver(() => this.#updateHasActionSlotContent());

  /** Guard to prevent concurrent #openDialog() calls. */
  #opening = false;

  /** Used to cancel a pending #openDialog() before showModal() runs. */
  #openDialogCancelled = false;

  /** @internal Emits when the focus leaves the component. */
  @event({ name: 'sl-blur' }) blurEvent!: EventEmitter<SlBlurEvent>;

  /**
   * The calendar element. This will return an instance of the calendar when the dialog is shown or
   * always when the calendar is slotted. Otherwise it will return undefined.
   */
  get calendar(): Calendar | null {
    return (
      this.querySelector('sl-calendar[slot="calendar"]') ??
      this.renderRoot.querySelector('sl-calendar')
    );
  }

  /** @internal Whether the calendar dialog is currently visible. */
  @state() calendarVisible?: boolean;

  /** @internal Whether the default slot contains action controls. */
  @state() hasActionSlotContent?: boolean;

  /** @internal The dialog element. */
  @query('dialog') dialog?: HTMLDialogElement;

  /**
   * The first day of the week; 0 for Sunday, 1 for Monday.
   *
   * @default 1
   */
  @property({ type: Number, attribute: 'first-day-of-week' }) firstDayOfWeek?: number;

  /** @internal Emits when the component gains focus. */
  @event({ name: 'sl-focus' }) focusEvent!: EventEmitter<SlFocusEvent>;

  override get formValue(): string | null {
    if (!this.value) {
      return null;
    }

    const y = this.value.getFullYear(),
      m = String(this.value.getMonth() + 1).padStart(2, '0'),
      d = String(this.value.getDate()).padStart(2, '0');

    return `${y}-${m}-${d}`;
  }

  override set formValue(value: Date | string | null | undefined) {
    if (value instanceof Date) {
      this.value = value;
    } else if (typeof value === 'string') {
      this.value = parseDateString(value, this.locale ?? 'default');
    } else {
      this.value = undefined;
    }
  }

  /** The current month to display. */
  @property({ converter: dateConverter }) month?: Date;

  /**
   * When set, a "Confirm" button will be shown in the dialog, and the user will need to click it to
   * confirm their date selection before it is applied. Custom action controls can still close the
   * picker with `hide-picker`. If such an action should also commit a value without using
   * "Confirm", its click handler needs to set the value itself.
   */
  @property({ type: Boolean, attribute: 'require-confirmation' }) requireConfirmation?: boolean;

  /**
   * Whether the date field is a required field.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true }) override required?: boolean;

  /**
   * The shape of the date field.
   *
   * @default 'rect'
   */
  @property({ reflect: true }) shape?: DateFieldShape;

  /**
   * Shows the week numbers.
   *
   * @default false
   */
  @property({ type: Boolean, attribute: 'show-week-numbers' }) showWeekNumbers?: boolean;

  override connectedCallback(): void {
    super.connectedCallback();

    this.setFormControlElement(this);

    this.addEventListener('focusin', this.#onFocusIn);
    this.addEventListener('focusout', this.#onFocusOut);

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

    this.removeEventListener('focusin', this.#onFocusIn);
    this.removeEventListener('focusout', this.#onFocusOut);
    this.#slotObserver.disconnect();
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (changes.has('value')) {
      if (this.calendar && !isSameDate(this.value, this.calendar?.selected)) {
        this.calendar.selected = this.value;
      }

      this.elementInternals.setFormValue(this.formValue);
    }

    if (
      changes.has('min') ||
      changes.has('max') ||
      changes.has('required') ||
      changes.has('value')
    ) {
      this.updateValidity();
    }
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (
      (changes.has('actuallyDisabled') || changes.has('readonly')) &&
      (this.actuallyDisabled || this.readonly)
    ) {
      this.hidePicker();
    }
  }

  override render(): TemplateResult {
    const hasExtraControls = this.requireConfirmation || this.hasActionSlotContent;

    return html`
      <div class="field">
        ${this.renderDateInput()}

        <sl-field-button
          @click=${this.#onButtonClick}
          ?disabled=${this.actuallyDisabled || this.readonly}
          aria-controls="dialog"
          aria-expanded=${this.dialog?.open ? 'true' : 'false'}
          aria-haspopup="dialog"
          aria-label=${msg('Select date', { id: 'sl.dateField.selectDate' })}
          size=${ifDefined(this.size)}
          tabindex=${this.actuallyDisabled || this.readonly ? '-1' : '0'}>
          <sl-icon name="calendar"></sl-icon>
        </sl-field-button>
      </div>

      <dialog
        @cancel=${(e: Event) => e.preventDefault()}
        @click=${this.#onDialogClick}
        @close=${this.#onClose}
        @keydown=${this.#onKeydown}
        aria-label=${msg('Select date', { id: 'sl.dateField.selectDate' })}
        id="dialog">
        ${
          this.calendarVisible
            ? html`
                <slot
                  @slotchange=${this.#onSlotChange}
                  @sl-change=${this.#onChange}
                  name="calendar">
                  <sl-calendar
                    .selected=${this.value}
                    ?show-week-numbers=${this.showWeekNumbers}
                    first-day-of-week=${ifDefined(this.firstDayOfWeek)}
                    locale=${ifDefined(this.locale)}
                    max=${ifDefined(this.max?.toISOString())}
                    min=${ifDefined(this.min?.toISOString())}
                    month=${ifDefined(this.month?.toISOString())}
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
    const message = this.getDateValidationMessage();

    this.setInternalValidity(
      message ||
        (this.required && !this.value
          ? msg('Please enter a date.', { id: 'sl.dateField.valueMissing' })
          : '')
    );
  }

  protected override dateInputUpdated(dirty: boolean): void {
    if (dirty) {
      this.updateState({ dirty: true });
    }

    this.updateValidity();
  }

  protected override get selectAllTabTarget(): HTMLElement | null {
    return this.renderRoot.querySelector<FieldButton>('sl-field-button');
  }

  /** Show the date picker. Does nothing when the date field is disabled or readonly. */
  showPicker(): void {
    if (this.dialog?.open || this.actuallyDisabled || this.readonly) {
      return;
    }

    void this.#openDialog();
  }

  /** Hide the date picker. */
  hidePicker(): void {
    this.#openDialogCancelled = true;

    if (this.#opening && !this.dialog?.open) {
      this.calendarVisible = false;
      this.requestUpdate();

      return;
    }

    if (this.dialog?.open) {
      this.dialog.close();
      this.requestUpdate();
    }
  }

  async #openDialog(): Promise<void> {
    if (this.#opening) {
      return;
    }

    this.#opening = true;
    this.#openDialogCancelled = false;

    try {
      this.calendarVisible = true;
      await this.updateComplete;

      if (this.#openDialogCancelled) {
        return;
      }

      if (!this.dialog?.open) {
        this.dialog?.showModal();
        this.requestUpdate();
      }

      this.#calendarView = this.#getCalendarView();

      requestAnimationFrame(() => {
        if (this.dialog?.open) {
          this.calendar?.focus();
        }
      });
    } finally {
      this.#opening = false;
    }
  }

  #onButtonClick(): void {
    if (this.dialog?.open || this.#opening) {
      this.hidePicker();
    } else {
      this.showPicker();
    }
  }

  #onChange(event: SlChangeEvent<Date | Date[]>): void {
    event.preventDefault();
    event.stopPropagation();

    if (this.requireConfirmation || Array.isArray(event.detail)) {
      return;
    }

    this.#setValueAndCloseDialog(event.detail);
  }

  #onClick(event: Event): void {
    // this is needed to get the link between the label and the input working,
    // because that doesn't work when the input is actually a contenteditable span
    if (!this.actuallyDisabled && event.composedPath()[0] === this) {
      this.focus();
    }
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

  #onConfirm(): void {
    if (this.calendar?.mode === 'range') {
      return;
    }

    const selected = this.calendar?.selected;

    if (this.value !== selected && !isSameDate(this.value, selected)) {
      this.#setValueAndCloseDialog(selected);
    } else {
      this.hidePicker();
    }
  }

  #onFocusIn = (event: FocusEvent): void => {
    // Only emit when focus enters from outside the component
    const relatedTarget = event.relatedTarget as Node | null;

    if (
      !relatedTarget ||
      (!this.contains(relatedTarget) && !this.renderRoot.contains(relatedTarget))
    ) {
      this.focusEvent.emit();
    }
  };

  #onFocusOut = (event: FocusEvent): void => {
    // Only emit when focus leaves the component entirely
    const relatedTarget = event.relatedTarget as Node | null;

    if (
      !relatedTarget ||
      (!this.contains(relatedTarget) && !this.renderRoot.contains(relatedTarget))
    ) {
      this.blurEvent.emit();
      this.updateState({ touched: true });
      this.updateValidity();
    }
  };

  #onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();

      this.hidePicker();

      requestAnimationFrame(() => {
        this.renderRoot.querySelector<FieldButton>('sl-field-button')?.focus();
      });
    }
  }

  #onSlotChange(): void {
    if (!this.calendar) {
      return;
    }

    this.calendar.selected = this.value;
  }

  #updateHasActionSlotContent(): void {
    this.hasActionSlotContent = Array.from(this.children).some(
      child => child.slot !== 'calendar' && child.tagName !== 'STYLE'
    );
  }

  #onClose(): void {
    this.#calendarView = 'day';

    // Wait until all dialog animations have resolved before hiding the calendar
    // to prevent it being removed from the DOM too early.
    void Promise.allSettled(this.dialog?.getAnimations().map(a => a.finished) ?? []).then(() => {
      if (!this.dialog?.open) {
        this.calendarVisible = false;
      }
    });
  }

  /** Handles clicks on the dialog backdrop to implement light dismiss. */
  #onDialogClick(event: MouseEvent): void {
    if (!this.dialog) {
      return;
    }

    void this.#syncCalendarFocusAfterModeSwitch();

    if (event.target !== this.dialog) {
      return;
    }

    const rect = this.dialog.getBoundingClientRect();

    // Check if the user clicked on the backdrop
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    ) {
      this.hidePicker();
    }
  }

  #focusFirstSelectableDayOfDisplayedMonth(): void {
    type RenderRootElement = HTMLElement & { renderRoot: ShadowRoot };

    const calendar = this.calendar,
      selectDay = calendar?.renderRoot.querySelector<RenderRootElement>('sl-select-day'),
      monthView = selectDay?.renderRoot.querySelector<RenderRootElement>(
        'sl-month-view:not([inert])'
      );

    if (!calendar?.month || !monthView?.shadowRoot) {
      return;
    }

    const displayMonth = calendar.month,
      buttons = Array.from(
        monthView.shadowRoot.querySelectorAll<HTMLButtonElement>('td[data-date] button')
      ),
      selectableDays = buttons
        .filter(button => !button.disabled)
        .map(button => {
          const cell = button.closest<HTMLElement>('td[data-date]'),
            date = cell?.dataset.date ? new Date(cell.dataset.date) : undefined;

          return { button, date };
        })
        .filter(
          (candidate): candidate is { button: HTMLButtonElement; date: Date } =>
            !!candidate.date &&
            candidate.date.getMonth() === displayMonth.getMonth() &&
            candidate.date.getFullYear() === displayMonth.getFullYear()
        );

    if (selectableDays.length === 0) {
      return;
    }

    const selected = calendar.selected,
      selectedDay = selected
        ? selectableDays.find(candidate => isSameDate(candidate.date, selected))
        : undefined,
      firstDay =
        selectableDays.find(candidate => candidate.date.getDate() === 1) ?? selectableDays[0],
      focusTarget = selectedDay ?? firstDay;

    focusTarget.button.focus();
  }

  #getCalendarView(): 'day' | 'month' | 'year' {
    const view = (this.calendar as Calendar | undefined)?.view;

    return view === 'month' || view === 'year' ? view : 'day';
  }

  #setValueAndCloseDialog(date: Date | undefined): void {
    this.value = date;
    this.value?.setHours(0, 0, 0, 0);
    this.changeEvent.emit(this.value);

    this.updateState({ dirty: true });
    this.updateValidity();

    this.hidePicker();

    // Focus the first spinbutton after closing the dialog
    requestAnimationFrame(() => {
      const firstSpan = this.renderRoot.querySelector<HTMLElement>('span[role="spinbutton"]');
      firstSpan?.focus();
    });
  }

  async #syncCalendarFocusAfterModeSwitch(): Promise<void> {
    if (!this.dialog?.open || !this.calendar) {
      return;
    }

    await this.calendar.updateComplete;

    if (!this.dialog?.open) {
      return;
    }

    const view = this.#getCalendarView(),
      shouldRestoreDayFocus = this.#calendarView !== 'day' && view === 'day';

    this.#calendarView = view;

    if (!shouldRestoreDayFocus) {
      return;
    }

    requestAnimationFrame(() => {
      this.#focusFirstSelectableDayOfDisplayedMonth();
    });
  }
}
