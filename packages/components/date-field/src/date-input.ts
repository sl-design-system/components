import { localized, msg, str } from '@lit/localize';
import { type EventEmitter, event } from '@sl-design-system/shared';
import { dateConverter } from '@sl-design-system/shared/converters.js';
import { normalizeDateTime } from '@sl-design-system/shared/date.js';
import { cssState } from '@sl-design-system/shared/decorators/css-state.js';
import { type SlChangeEvent } from '@sl-design-system/shared/events.js';
import { DisabledMixin } from '@sl-design-system/shared/mixins/disabled.js';
import { ElementInternalsMixin } from '@sl-design-system/shared/mixins/element-internals.js';
import { LocaleMixin } from '@sl-design-system/shared/mixins/locale.js';
import {
  type CSSResultGroup,
  LitElement,
  type PropertyValues,
  type TemplateResult,
  html,
  nothing
} from 'lit';
import { property, state } from 'lit/decorators.js';
import { ifDefined } from 'lit/directives/if-defined.js';
import styles from './date-input.css' with { type: 'css' };
import {
  type DateFormatPart,
  getDateFormat,
  getDateUnitLetter,
  getDateUnitName,
  getMonthName,
  parseDateString
} from './utils.js';

declare global {
  interface GlobalEventHandlersEventMap {
    'sl-date-input': SlDateInputEvent;
  }
}

export type DateInputSize = 'md' | 'lg';

/** Emitted when the entered date changes; `dirty` tells whether the user caused the change. */
export type SlDateInputEvent = CustomEvent<{ dirty: boolean }>;

type DatePartType = 'day' | 'month' | 'year';

/**
 * The editable part of a date field: one spinbutton per date part, with typing, arrow keys, paste
 * and select-all support. It has no picker and is not a form control itself, which makes it the
 * building block for components such as the date field and the date range field.
 *
 * @cssState has-focus - Set when one of the segments has focus.
 * @cssState has-value - Set when the input has a value.
 * @cssState placeholder-shown - Set when the input is empty and has a placeholder.
 */
@localized()
export class DateInput extends LocaleMixin(DisabledMixin(ElementInternalsMixin(LitElement))) {
  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** Tracks how many digits have been entered for the current part. */
  #enteredDigits = 0;

  /** Formatter for displaying the value and validation messages. */
  #formatter?: Intl.DateTimeFormat;

  /**
   * Flag to prevent willUpdate from clearing dateParts when the value is set to undefined
   * internally (e.g. when the user enters an invalid date).
   */
  #preserveDateParts = false;

  /** The index of the active date part for roving tabindex. */
  #rovingIndex = 0;

  /** The selected date value. */
  #value?: Date;

  /** @internal Emits when the value changes. */
  @event({ name: 'sl-change' }) changeEvent!: EventEmitter<SlChangeEvent<Date | undefined>>;

  /** @internal Emits when the entered date changes, also when that does not change the value. */
  @event({ name: 'sl-date-input' }) dateInputEvent!: EventEmitter<SlDateInputEvent>;

  /**
   * Stores the individual date parts when the user is editing. These are stored separately from
   * `value` to support partial dates.
   *
   * @internal
   */
  @state() dateParts: { day?: number; month?: number; year?: number } = {};

  /** Whether the component is disabled; when set no interaction is possible. */
  @property({ type: Boolean, reflect: true }) disabled?: boolean;

  /** @internal Whether one of the segments currently has focus. */
  @state() @cssState() hasFocus?: boolean;

  /**
   * The maximum date selectable in the calendar.
   *
   * @default undefined
   */
  @property({ converter: dateConverter }) max?: Date;

  /**
   * The minimum date selectable in the calendar.
   *
   * @default undefined
   */
  @property({ converter: dateConverter }) min?: Date;

  /**
   * Placeholder text shown when there is no value and the field is not focused.
   *
   * @default undefined
   */
  @property() placeholder?: string;

  /** @internal Whether the placeholder is currently shown. */
  @state() @cssState() placeholderShown?: boolean;

  /**
   * Whether the date field is readonly.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true }) readonly?: boolean;

  /** @internal Whether the component is in "select all" mode, showing a single text input. */
  @state() selectAll?: boolean;

  /**
   * Whether the component is select only. This means you cannot type in the inputs, but you can
   * still pick a date via the dialog.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true, attribute: 'select-only' }) selectOnly?: boolean;

  /**
   * The size of the date field.
   *
   * @default 'md'
   */
  @property({ reflect: true }) size?: DateInputSize;

  get value(): Date | undefined {
    return this.#value;
  }

  /** The selected date. */
  @property({ converter: dateConverter })
  @cssState('has-value')
  set value(value: Date | undefined) {
    const oldValue = this.#value;

    this.#value = value;

    if (value === undefined && oldValue === undefined && this.#hasPartialDate()) {
      if (this.#preserveDateParts) {
        this.#preserveDateParts = false;
      } else {
        this.dateParts = {};
        this.#enteredDigits = 0;
        this.dateInputUpdated(false);
      }
    }
  }

  override connectedCallback(): void {
    super.connectedCallback();

    this.elementInternals.role = 'group';

    this.addEventListener('focusin', this.#onFocusIn);
    this.addEventListener('focusout', this.#onFocusOut);
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();

    this.removeEventListener('focusin', this.#onFocusIn);
    this.removeEventListener('focusout', this.#onFocusOut);
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (changes.has('locale')) {
      this.#formatter = new Intl.DateTimeFormat(this.locale, {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric'
      });
    }

    if (changes.has('locale') || changes.has('value')) {
      if (this.value) {
        this.dateParts = {
          day: this.value.getDate(),
          month: this.value.getMonth() + 1,
          year: this.value.getFullYear()
        };
      } else if (changes.get('value') !== undefined && !this.#preserveDateParts) {
        // Only clear parts if value was explicitly set to undefined (not on first render)
        this.dateParts = {};
        this.#enteredDigits = 0;
      }

      this.#preserveDateParts = false;
    }

    if (changes.has('dateParts') || changes.has('placeholder') || changes.has('value')) {
      if (this.value || this.#hasPartialDate()) {
        this.placeholderShown = false;
      } else if (this.placeholder) {
        this.placeholderShown = true;
      } else {
        this.placeholderShown = false;
      }
    }
  }

  /** @internal */
  override focus(): void {
    this.renderRoot.querySelector<HTMLElement>('span[role="spinbutton"]')?.focus();
    this.hasFocus = true;
  }

  override render(): TemplateResult {
    return this.renderDateInput();
  }

  /** Renders the editable date segments and the placeholder. */
  protected renderDateInput(): TemplateResult {
    const locale = this.locale ?? 'default',
      parts = getDateFormat(locale);

    return html`
      <div class="wrapper">
        ${
          this.selectAll
            ? html`
                <span
                  @blur=${this.#onSelectAllBlur}
                  @keydown=${this.#onSelectAllKeydown}
                  @mousedown=${this.#onSelectAllMouseDown}
                  class="select-all"
                  contenteditable="true">
                  ${this.#getFormattedValue()}
                </span>
              `
            : html`
                <div @click=${this.#onPartsClick} class="parts">
                  ${parts.map(part => this.renderPart(part, locale))}
                </div>
                ${
                  this.placeholder
                    ? html`
                        <div
                          aria-hidden=${ifDefined(this.placeholderShown ? undefined : 'true')}
                          class="placeholder">
                          ${this.placeholder}
                        </div>
                      `
                    : nothing
                }
              `
        }
      </div>
    `;
  }

  /** @internal */
  renderPart(part: DateFormatPart, locale: string): TemplateResult {
    if (part.type === 'literal') {
      return html`
        <span @pointerdown=${this.#onSeparatorPointerDown} class="separator">${part.value}</span>
      `;
    }

    const partType = part.type as DatePartType,
      formatParts = getDateFormat(locale),
      datePartTypes = formatParts.filter(p => p.type !== 'literal').map(p => p.type),
      datePartIndex = datePartTypes.indexOf(partType),
      placeholder = getDateUnitLetter(locale, partType).repeat(part.value.length),
      currentValue = this.dateParts[partType],
      hasValue = currentValue !== undefined,
      displayValue = hasValue ? String(currentValue).padStart(part.value.length, '0') : placeholder,
      isMonth = partType === 'month',
      isValidMonth =
        isMonth && typeof currentValue === 'number' && currentValue >= 1 && currentValue <= 12,
      valueText = hasValue
        ? isMonth
          ? isValidMonth
            ? getMonthName(locale, currentValue)
            : String(currentValue).padStart(part.value.length, '0')
          : String(currentValue)
        : msg('Empty', { id: 'sl.dateField.empty' });

    return html`
      <span
        @beforeinput=${(e: Event) => e.preventDefault()}
        @blur=${this.#onPartBlur}
        @focus=${this.#onPartFocus}
        @keydown=${(e: KeyboardEvent) => this.#onPartKeydown(e, partType)}
        @paste=${this.#onPaste}
        @drop=${(e: Event) => e.preventDefault()}
        aria-disabled=${this.isDisabled ? 'true' : 'false'}
        aria-label=${getDateUnitName(locale, partType)}
        aria-readonly=${this.readonly || this.selectOnly ? 'true' : 'false'}
        aria-valuemax=${this.#getMaxForType(partType)}
        aria-valuemin=${this.#getMinForType(partType)}
        aria-valuenow=${ifDefined(currentValue)}
        aria-valuetext=${valueText}
        contenteditable=${this.isDisabled || this.readonly || this.selectOnly ? 'false' : 'true'}
        inputmode="numeric"
        role="spinbutton"
        tabindex=${ifDefined(
          this.isDisabled ? undefined : datePartIndex === this.#rovingIndex ? '0' : '-1'
        )}
        >${displayValue}</span
      >
    `;
  }

  /**
   * Returns why the entered date cannot be used - it does not exist, or it is outside `min` and
   * `max` - or an empty string when there is nothing wrong with it.
   *
   * @internal
   */
  getDateValidationMessage(): string {
    const { day, month, year } = this.dateParts,
      hasCompleteDate = day !== undefined && month !== undefined && year !== undefined,
      min = this.min ? normalizeDateTime(this.min) : undefined,
      max = this.max ? normalizeDateTime(this.max) : undefined,
      value = this.value ? normalizeDateTime(this.value) : undefined,
      date = value ?? (hasCompleteDate ? new Date(year, month - 1, day) : undefined);

    if (date && min && date < min) {
      const formattedMin = this.#formatter?.format(min) ?? min.toLocaleDateString();

      return msg(str`Please select a date that is no earlier than ${formattedMin}.`, {
        id: 'sl.dateField.rangeUnderflow'
      });
    } else if (date && max && date > max) {
      const formattedMax = this.#formatter?.format(max) ?? max.toLocaleDateString();

      return msg(str`Please select a date that is no later than ${formattedMax}.`, {
        id: 'sl.dateField.rangeOverflow'
      });
    } else if (hasCompleteDate && !value) {
      return msg('Please enter a valid date.', { id: 'sl.dateField.typeMismatch' });
    }

    return '';
  }

  /**
   * Called when the entered date changed in a way the owner may need to react to; `dirty` is true
   * when the user caused the change. Emits `sl-date-input` unless a subclass handles it itself.
   */
  protected dateInputUpdated(dirty: boolean): void {
    this.dateInputEvent.emit({ dirty });
  }

  /** The next editor, if any, when navigating past the first or last segment with an arrow key. */
  protected getAdjacentInput(_direction: 1 | -1): DateInput | null {
    return null;
  }

  /**
   * The element that takes focus when tabbing out of select-all mode. Without one, the browser
   * moves focus to the next element itself.
   */
  protected get selectAllTabTarget(): HTMLElement | null {
    return null;
  }

  get #segments(): HTMLElement[] {
    return Array.from(this.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]'));
  }

  #onFocusIn = (): void => {
    this.placeholderShown = false;
  };

  #onFocusOut = (event: FocusEvent): void => {
    const relatedTarget = event.relatedTarget as Node | null;

    // Only show the placeholder again when focus leaves the component entirely
    if (
      !relatedTarget ||
      (!this.contains(relatedTarget) && !this.renderRoot.contains(relatedTarget))
    ) {
      this.placeholderShown = !this.value && !this.#hasPartialDate() && !!this.placeholder;
    }
  };

  #onPartsClick(event: MouseEvent): void {
    if (this.isDisabled || event.target !== event.currentTarget) {
      return;
    }

    // Firefox leaves the editor unfocused when clicking the space after the segments.
    if (this.#hasPartialDate()) {
      this.#segments.at(-1)?.focus();
    } else {
      this.focus();
    }
  }

  #onPartBlur(event: FocusEvent): void {
    const relatedTarget = event.relatedTarget as HTMLElement | null,
      isSpinbutton =
        relatedTarget?.getAttribute('role') === 'spinbutton' &&
        this.renderRoot.contains(relatedTarget);

    if (!isSpinbutton) {
      this.renderRoot.ownerDocument.getSelection()?.removeAllRanges();
    }

    if (!this.selectAll && !isSpinbutton) {
      this.hasFocus = false;
    }
  }

  #onPartFocus(event: FocusEvent): void {
    const span = event.composedPath().at(0) as HTMLElement,
      index = this.#segments.indexOf(span);

    if (index >= 0 && index !== this.#rovingIndex) {
      this.#rovingIndex = index;
      this.requestUpdate();
    }

    this.#enteredDigits = 0;
    this.hasFocus = true;

    // Workaround for WebKit changing the selection on focus.
    this.#selectContentOnNextFrame(span);
  }

  #onPartKeydown(event: KeyboardEvent, partType: DatePartType): void {
    const span = event.target as HTMLElement;

    // Check if the pressed key is a separator character
    const locale = this.locale ?? 'default',
      parts = getDateFormat(locale),
      separators = parts.filter(p => p.type === 'literal').map(p => p.value);

    if (separators.includes(event.key)) {
      event.preventDefault();
      this.#moveFocus(span, 1);
      return;
    }

    if ((event.ctrlKey || event.metaKey) && event.key === 'a') {
      event.preventDefault();

      this.selectAll = true;

      requestAnimationFrame(() => {
        const selectAll = this.renderRoot.querySelector<HTMLElement>('.select-all')!;
        selectAll.focus();
        this.#selectContent(selectAll);
      });

      return;
    }

    if (event.key >= '0' && event.key <= '9') {
      event.preventDefault();

      if (this.readonly || this.selectOnly) {
        return;
      }

      const digit = parseInt(event.key, 10);
      this.#applyDigitToDatePart(partType, digit);

      // Auto-advance when max digits reached
      const maxDigits = partType === 'year' ? 4 : 2;
      if (this.#enteredDigits >= maxDigits) {
        this.#enteredDigits = 0;
        this.#moveFocus(span, 1);
      } else {
        this.#selectContentOnNextFrame(span);
      }

      this.#trySetValue();
      return;
    }

    switch (event.key) {
      case 'ArrowUp':
        event.preventDefault();
        if (!this.readonly && !this.selectOnly) {
          this.#adjustDatePart(partType, 1);
          this.#selectContent(span);
          this.#trySetValue();
        }
        break;

      case 'ArrowDown':
        event.preventDefault();
        if (!this.readonly && !this.selectOnly) {
          this.#adjustDatePart(partType, -1);
          this.#selectContent(span);
          this.#trySetValue();
        }
        break;

      case 'ArrowLeft':
      case 'ArrowRight': {
        event.preventDefault();
        const forward = this.matches(':dir(rtl)') ? 'ArrowLeft' : 'ArrowRight';
        this.#moveFocus(span, event.key === forward ? 1 : -1, true);
        break;
      }

      case 'Backspace':
      case 'Delete':
        event.preventDefault();
        if (!this.readonly && !this.selectOnly) {
          this.dateParts = { ...this.dateParts, [partType]: undefined };
          this.#enteredDigits = 0;
          this.#selectContent(span);
          this.#trySetValue();
        }
        break;
    }

    // Prevent any other character input (letters, symbols, etc.)
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey) {
      event.preventDefault();
    }
  }

  #onPaste(event: ClipboardEvent): void {
    event.preventDefault();

    if (this.readonly || this.selectOnly) {
      return;
    }

    const text = event.clipboardData?.getData('text/plain')?.trim();
    if (!text) {
      return;
    }

    const date = parseDateString(text, this.locale ?? 'default');
    if (date) {
      this.value = date;
      this.changeEvent.emit(this.value);
      this.dateInputUpdated(true);
    }
  }

  #onSelectAllBlur(): void {
    this.#exitSelectAll();
  }

  #onSelectAllKeydown(event: KeyboardEvent): void {
    // Allow modifier keys on their own (Ctrl, Meta, Shift, Alt) so copy shortcut works
    if (['Control', 'Meta', 'Shift', 'Alt'].includes(event.key)) {
      return;
    }

    // Allow copy shortcut
    if ((event.ctrlKey || event.metaKey) && (event.key === 'c' || event.key === 'C')) {
      return;
    }

    if (event.key === 'Tab') {
      const target = this.selectAllTabTarget;

      // Without a target the browser moves focus itself; the blur then exits select-all mode.
      if (!target) {
        return;
      }

      // Tab focuses the target; Shift-Tab lets the browser move focus outside
      event.preventDefault();
      this.#exitSelectAll();

      if (!event.shiftKey) {
        requestAnimationFrame(() => target.focus());
      }

      return;
    }

    // Backspace/Delete clears the value and date parts
    if (event.key === 'Backspace' || event.key === 'Delete') {
      event.preventDefault();

      if (this.isDisabled || this.readonly || this.selectOnly) {
        return;
      }

      this.dateParts = {};
      this.#enteredDigits = 0;
      this.value = undefined;
      this.changeEvent.emit(this.value);
      this.dateInputUpdated(true);
      this.#exitSelectAll(true);

      return;
    }

    event.preventDefault();
    this.#exitSelectAll(true);
  }

  #onSelectAllMouseDown(event: MouseEvent): void {
    event.preventDefault();
    this.#exitSelectAll(true);
  }

  #onSeparatorPointerDown(event: Event & { target: HTMLElement }): void {
    event.preventDefault();
    event.stopImmediatePropagation();

    (event.target.previousElementSibling as HTMLElement)?.focus();
  }

  /**
   * Adjusts a date part by the given delta, with wrapping.
   *
   * @param partType The type of part to adjust
   * @param delta The amount to adjust by (1 or -1)
   */
  #adjustDatePart(partType: DatePartType, delta: number): void {
    const currentValue = this.dateParts[partType];
    let newValue: number;

    if (currentValue === undefined) {
      if (partType === 'day') {
        newValue = delta > 0 ? 1 : 31;
      } else if (partType === 'month') {
        newValue = delta > 0 ? 1 : 12;
      } else {
        newValue = new Date().getFullYear();
      }
    } else {
      if (partType === 'day') {
        newValue = currentValue + delta;
        if (newValue > 31) newValue = 1;
        if (newValue < 1) newValue = 31;
      } else if (partType === 'month') {
        newValue = currentValue + delta;
        if (newValue > 12) newValue = 1;
        if (newValue < 1) newValue = 12;
      } else {
        newValue = Math.max(1, Math.min(9999, currentValue + delta));
      }
    }

    this.dateParts = { ...this.dateParts, [partType]: newValue };
  }

  /**
   * Applies a new digit to the specified date part, combining with existing digits if continuing to
   * type.
   */
  #applyDigitToDatePart(partType: DatePartType, newDigit: number): void {
    const maxDigits = partType === 'year' ? 4 : 2,
      currentValue = this.dateParts[partType];

    let newValue: number;
    if (this.#enteredDigits > 0 && this.#enteredDigits < maxDigits && currentValue !== undefined) {
      newValue = currentValue * 10 + newDigit;
    } else {
      newValue = newDigit;
      this.#enteredDigits = 0;
    }

    this.#enteredDigits++;
    this.dateParts = { ...this.dateParts, [partType]: newValue };
  }

  #exitSelectAll(refocus = false): void {
    this.selectAll = false;
    this.hasFocus = false;

    if (refocus) {
      requestAnimationFrame(() => {
        this.renderRoot.querySelector<HTMLElement>('span[role="spinbutton"]')?.focus();
      });
    }
  }

  /** Returns the formatted date string for the select-all input. */
  #getFormattedValue(): string {
    const locale = this.locale ?? 'default',
      parts = getDateFormat(locale);

    return parts
      .map(part => {
        if (part.type === 'literal') {
          return part.value;
        }

        const partType = part.type as DatePartType,
          currentValue = this.dateParts[partType];

        if (currentValue !== undefined) {
          return String(currentValue).padStart(part.value.length, '0');
        }

        return getDateUnitLetter(locale, partType).repeat(part.value.length);
      })
      .join('');
  }

  #getMaxForType(partType: DatePartType): number {
    switch (partType) {
      case 'day':
        return 31;
      case 'month':
        return 12;
      case 'year':
        return 9999;
    }
  }

  #getMinForType(partType: DatePartType): number {
    switch (partType) {
      case 'day':
      case 'month':
        return 1;
      case 'year':
        return 1;
    }
  }

  #hasPartialDate(): boolean {
    return (
      this.dateParts.day !== undefined ||
      this.dateParts.month !== undefined ||
      this.dateParts.year !== undefined
    );
  }

  /** Updates the selection after rendering, only if the part still has focus. */
  #selectContentOnNextFrame(span: HTMLElement): void {
    requestAnimationFrame(() => {
      if (this.shadowRoot?.activeElement === span) {
        this.#selectContent(span);
      }
    });
  }

  /** Collapses the caret in individual parts, or selects the complete date for copying. */
  #selectContent(element: HTMLElement): void {
    const selection = element.ownerDocument.getSelection();

    if (selection) {
      // Text-selection announcements compete with the spinbutton's name and value in VoiceOver.
      // CSS highlights individual parts; select-all still needs a text range for copying.
      if (element.getAttribute('role') === 'spinbutton') {
        selection.collapse(element, 0);
        return;
      }

      selection.setBaseAndExtent(element, 0, element, element.childNodes.length);
    }
  }

  /** Moves focus to the next or previous spinbutton input. */
  #moveFocus(current: HTMLElement, direction: 1 | -1, crossBoundary = false): void {
    const segments = this.#segments,
      target = segments[segments.indexOf(current) + direction];

    if (target) {
      target.focus();
    } else if (crossBoundary) {
      const adjacent = this.getAdjacentInput(direction);
      if (adjacent && !adjacent.isDisabled) {
        adjacent.#segments.at(direction === 1 ? 0 : -1)?.focus();
      }
    }
  }

  /** Tries to set the value if all date parts are defined, or clears it. */
  #trySetValue(): void {
    const { day, month, year } = this.dateParts,
      hadValue = this.value !== undefined;

    if (day !== undefined && month !== undefined && year !== undefined) {
      const date = new Date(year, month - 1, day),
        min = this.min ? normalizeDateTime(this.min) : undefined,
        max = this.max ? normalizeDateTime(this.max) : undefined;

      if (date.getDate() === day && date.getMonth() === month - 1 && date.getFullYear() === year) {
        if ((min && date < min) || (max && date > max)) {
          this.#preserveDateParts = true;
          this.value = undefined;

          if (hadValue) {
            this.changeEvent.emit(this.value);
          }

          // The user entered a complete date value, so this is an interaction that should
          // mark the field dirty even when no previous valid value existed.
          this.dateInputUpdated(true);
        } else {
          this.value = date;
          this.changeEvent.emit(this.value);
          this.dateInputUpdated(true);
        }
      } else {
        this.#preserveDateParts = true;
        this.value = undefined;

        if (hadValue) {
          this.changeEvent.emit(this.value);
        }

        // The user completed all date parts, but the resulting date is impossible.
        // Treat this as user interaction and mark the field dirty.
        this.dateInputUpdated(true);
      }
    } else {
      this.#preserveDateParts = true;
      this.value = undefined;

      if (hadValue) {
        this.changeEvent.emit(this.value);
      }

      // Mark dirty when the user has entered any partial date data, not only when a complete
      // value existed before; this ensures validate-on-blur skips the error only when the user
      // has truly not interacted with the field at all.
      this.dateInputUpdated(
        hadValue || day !== undefined || month !== undefined || year !== undefined
      );
    }
  }
}
