import { localized, msg, str } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { format } from '@sl-design-system/format-date';
import { Icon } from '@sl-design-system/icon';
import { type EventEmitter, NewFocusGroupController, event } from '@sl-design-system/shared';
import { dateConverter, dateListConverter } from '@sl-design-system/shared/converters.js';
import { isDateInList, isSameDate, normalizeDateTime } from '@sl-design-system/shared/date.js';
import { type SlChangeEvent, type SlSelectEvent } from '@sl-design-system/shared/events.js';
import { LocaleMixin } from '@sl-design-system/shared/mixins/locale.js';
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
import { repeat } from 'lit/directives/repeat.js';
import styles from './month-view.css' with { type: 'css' };
import {
  type Calendar,
  type Day,
  Indicator,
  createCalendar,
  getWeekdayNames,
  indicatorConverter
} from './utils.js';

export type RangePreviewSource = 'keyboard' | 'pointer' | 'focus' | 'hover';

declare global {
  interface HTMLElementTagNameMap {
    'sl-month-view': MonthView;
  }
}

export type MonthViewRenderer = (day: Day, monthView: MonthView) => TemplateResult | undefined;

const DAYS_IN_WEEK = 7;

/**
 * Component that renders a single month of a calendar.
 *
 * @csspart day - The day button.
 * @csspart disabled - The day button when shown as disabled.
 * @csspart header - The thead element with weekday names.
 * @csspart indicator - The day button for a date with an indicator.
 * @csspart indicator-blue - The day button for a date with a blue indicator.
 * @csspart indicator-red - The day button for a date with a red indicator.
 * @csspart indicator-yellow - The day button for a date with a yellow indicator.
 * @csspart indicator-green - The day button for a date with a green indicator.
 * @csspart indicator-grey - The day button for a date with a grey indicator.
 * @csspart next-month - The day button for a day in the next month.
 * @csspart out-of-range - The day button for a date outside the min/max range.
 * @csspart previous-month - The day button for a day in the previous month.
 * @csspart range-end - The last day in a selected range.
 * @csspart range-month-end - A range bridge fading out at the end of a month.
 * @csspart range-month-start - A range bridge fading in at the start of a month.
 * @csspart range-preview - A day shown while previewing an unfinished range.
 * @csspart range-row-end - A range bridge ending at the edge of a week row.
 * @csspart range-row-start - A range bridge starting at the edge of a week row.
 * @csspart range-start - The first day in a selected range.
 * @csspart in-range - A day between the start and end of a selected range.
 * @csspart selected - The day button for the selected date.
 * @csspart today - The day button for today's date.
 * @csspart week-day - The week day header cell.
 * @csspart week-number - The week number cell.
 */
@localized()
export class MonthView extends LocaleMixin(ScopedElementsMixin(LitElement)) {
  /** @internal */
  static override get observedAttributes(): string[] {
    // Observe attributes that affect keyboard focus behavior and a11y attributes in render output.
    return [...(super.observedAttributes ?? []), 'aria-hidden', 'inert'];
  }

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

  /** The current month. */
  #month = new Date();

  /** The focused date currently previewed while composing a range. */
  @state() focusedDate?: Date;

  /** The hovered date currently previewed while composing a range. */
  @state() hoveredDate?: Date;

  /** Manage focus group for day buttons. */
  #focusGroupController = new NewFocusGroupController<HTMLButtonElement>(this, {
    direction: 'grid',
    directionLength: DAYS_IN_WEEK,
    focusInIndex: (elements: HTMLButtonElement[]) => {
      if (!elements || elements.length === 0) {
        return -1;
      }

      // If there is a selected day, focus that one
      const selectedIndex = elements.findIndex(
        el => !el.disabled && el.getAttribute('aria-pressed') === 'true'
      );
      if (selectedIndex > -1) {
        return selectedIndex;
      }

      // Otherwise, focus today if visible
      const todayIndex = elements.findIndex(el => !el.disabled && el.part.contains('today'));
      if (todayIndex > -1) {
        return todayIndex;
      }

      // Otherwise, focus the first available day of the month
      return elements.findIndex(
        el => !el.disabled && !el.part.contains('previous-month') && !el.part.contains('next-month')
      );
    },
    elements: (): HTMLButtonElement[] => {
      return this.inert ? [] : Array.from(this.renderRoot.querySelectorAll('button'));
    },
    isFocusableElement: el =>
      !!el && !el.disabled && !el.part.contains('previous-month') && !el.part.contains('next-month')
  });

  /** @internal The calendar object. */
  @state() calendar?: Calendar;

  /** @internal Emits when the user uses the keyboard to navigate to the next/previous month. */
  @event({ name: 'sl-change' }) changeEvent!: EventEmitter<SlChangeEvent<Date>>;

  /** @internal Days element. */
  @query('.days') days?: HTMLElement;

  /** The list of dates that should be disabled. */
  @property({ attribute: 'disabled-dates', converter: dateListConverter }) disabledDates?: Date[];

  /**
   * The first day of the week; 0 for Sunday, 1 for Monday.
   *
   * NOTE: Remove this property once `Intl.Locale.prototype.getWeekInfo` is widely available. See
   * https://caniuse.com/mdn-javascript_builtins_intl_locale_getweekinfo
   *
   * @default 1
   */
  @property({ type: Number, attribute: 'first-day-of-week' }) firstDayOfWeek = 1;

  /**
   * Will only show the days of the current month, not the next or previous, when true.
   *
   * @default false
   */
  @property({ type: Boolean, attribute: 'hide-days-other-months' }) hideDaysOtherMonths?: boolean;

  /**
   * The list of dates that should display an indicator. Each item is an Indicator with a `date`, an
   * optional `color` and `label` that is used to improve accessibility (added as a tooltip). Use
   * `indicator-dates` to highlight specific dates with a visual indicator (for example, exam dates
   * or assignment deadlines) without disabling them.
   */
  @property({ attribute: 'indicator-dates', converter: indicatorConverter })
  indicatorDates?: Indicator[];

  /** @internal The localized "week of year" label. */
  @state() localizedWeekOfYear?: string;

  /**
   * The maximum date selectable in the month. Dates outside the range are visually disabled and
   * cannot be selected.
   *
   * @default undefined
   */
  @property({ converter: dateConverter }) max?: Date;

  /**
   * The minimum date selectable in the month. Dates outside the range are visually disabled and
   * cannot be selected.
   *
   * @default undefined
   */
  @property({ converter: dateConverter }) min?: Date;

  get month(): Date {
    return this.#month;
  }

  /**
   * The current month to display.
   *
   * @default new Date()
   */
  @property({ converter: dateConverter })
  set month(value: Date) {
    this.#month = value;
  }

  /**
   * If set, will not render buttons for each day.
   *
   * @default false
   */
  @property({ type: Boolean, reflect: true }) readonly?: boolean;

  /** The selected date range. */
  @property({ attribute: false }) range?: Date[];

  /** The temporary end date while composing a range across calendar views. */
  @property({ attribute: false }) rangePreview?: Date;

  /** @internal Whether keyboard input controls the current range preview. */
  @property({ attribute: false }) keyboardRangeSelection = false;

  /** @internal Reports a local range preview so sibling month views can stay in sync. */
  protected rangePreviewChange?: (date: Date | undefined, source: RangePreviewSource) => void;

  /** Whether selecting a range is enabled. */
  @property({ attribute: false }) rangeSelection?: boolean;

  /** The first date selected while composing a range. */
  @property({ attribute: false }) rangeStart?: Date;

  /** You can customize how a day is rendered by providing a custom renderer callback. */
  @property({ attribute: false }) renderer?: MonthViewRenderer;

  /** @internal Emits when the user selects a day. */
  @event({ name: 'sl-select' }) selectEvent!: EventEmitter<SlSelectEvent<Date>>;

  /**
   * The selected date.
   *
   * @default undefined
   */
  @property({ converter: dateConverter }) selected?: Date;

  /**
   * Highlights today's date when set.
   *
   * @default false
   */
  @property({ type: Boolean, attribute: 'show-today' }) showToday?: boolean;

  /**
   * Will render a column with the week numbers when true.
   *
   * @default false
   */
  @property({ type: Boolean, attribute: 'show-week-numbers' }) showWeekNumbers?: boolean;

  /** @internal The translated days of the week. */
  @state() weekDays: Array<{ long: string; short: string }> = [];

  override attributeChangedCallback(
    name: string,
    oldValue: string | null,
    newValue: string | null
  ): void {
    super.attributeChangedCallback(name, oldValue, newValue);

    if (name === 'inert') {
      this.#focusGroupController.clearElementCache();
    }

    if (name === 'aria-hidden' && oldValue !== newValue) {
      this.requestUpdate();
    }
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (changes.has('rangeStart') && !this.rangeStart) {
      this.keyboardRangeSelection = false;
      this.focusedDate = undefined;
      this.hoveredDate = undefined;
    }

    if (changes.has('firstDayOfWeek') || changes.has('locale')) {
      const { locale, firstDayOfWeek } = this,
        longDays = getWeekdayNames({ firstDayOfWeek, locale, style: 'long' }),
        shortDays = getWeekdayNames({ firstDayOfWeek, locale, style: 'short' });

      this.weekDays = longDays.map((day, i) => ({ long: day, short: shortDays[i] }));
    }

    if (changes.has('locale') || changes.has('showWeekNumbers')) {
      this.localizedWeekOfYear = new Intl.DisplayNames(this.locale, {
        style: 'short',
        type: 'dateTimeField'
      }).of('weekOfYear');
    }

    if (
      changes.has('disabledDates') ||
      changes.has('indicatorDates') ||
      changes.has('max') ||
      changes.has('min') ||
      changes.has('month') ||
      changes.has('showToday')
    ) {
      const { disabledDates, firstDayOfWeek, indicatorDates, max, min, showToday } = this;

      this.calendar = createCalendar(this.month, {
        disabledDates,
        firstDayOfWeek,
        indicatorDates,
        max,
        min,
        showToday
      });

      this.#focusGroupController.clearElementCache();
    }
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    this.#updateRangeDescriptions();
  }

  override render(): TemplateResult {
    const ariaHidden = this.getAttribute('aria-hidden') === 'true' ? 'true' : undefined;

    return html`
      <span aria-hidden="true" class="visually-hidden" id="range-start-description">
        ${msg('Start of range', { id: 'sl.calendar.rangeStart' })}
      </span>
      <span aria-hidden="true" class="visually-hidden" id="range-end-description">
        ${msg('End of range', { id: 'sl.calendar.rangeEnd' })}
      </span>
      <table
        class=${this.rangeSelection ? 'range-selection' : ''}
        aria-hidden=${ifDefined(ariaHidden)}
        aria-label=${msg(
          str`Days of ${format(this.month ?? new Date(), this.locale, { month: 'long', year: 'numeric' })}`,
          { id: 'sl.calendar.daysLabel' }
        )}
        role="grid">
        <colgroup>
          ${this.showWeekNumbers ? html`<col class="week-number-column" />` : nothing}
          <col span="7" />
        </colgroup>
        ${this.renderHeader()}
        <tbody>
          ${repeat(
            this.calendar?.weeks ?? [],
            week => week.days[0].date.toISOString(),
            week => {
              const hasVisibleDay = week.days.some(day => !day.previousMonth && !day.nextMonth);

              return html`
                <tr
                  aria-hidden=${ifDefined(this.hideDaysOtherMonths && !hasVisibleDay ? 'true' : undefined)}
                  class="days"
                  role="row">
                  ${
                    this.showWeekNumbers
                      ? this.hideDaysOtherMonths && !hasVisibleDay
                        ? html`<td aria-hidden="true" part="week-number" role="rowheader"></td>`
                        : html`
                            <td
                              aria-label=${msg(str`Week ${week.number}`, {
                                id: 'sl.monthView.week'
                              })}
                              part="week-number"
                              role="rowheader">
                              ${week.number}
                            </td>
                          `
                      : nothing
                  }
                  ${repeat(
                    week.days,
                    day => day.date.toISOString(),
                    day => this.renderDay(day)
                  )}
                </tr>
              `;
            }
          )}
        </tbody>
      </table>
    `;
  }

  /** Renders the header row with week day names. Override this to customize the header. */
  renderHeader(): TemplateResult {
    return html`
      <thead part="header">
        <tr role="row">
          ${
            this.showWeekNumbers
              ? html`
                  <th aria-label=${msg('Week', { id: 'sl.calendar.week' })} part="week-number">
                    ${this.localizedWeekOfYear}
                  </th>
                `
              : nothing
          }
          ${this.weekDays.map(
            day => html`<th aria-label=${day.long} part="week-day"><span>${day.short}</span></th>`
          )}
        </tr>
      </thead>
    `;
  }

  /** Renders a single day cell. You can also use the `renderer` property to customize how days look. */
  renderDay(day: Day): TemplateResult {
    let template: TemplateResult | undefined;

    if (this.renderer) {
      template = this.renderer(day, this);
    } else if (this.hideDaysOtherMonths && (day.nextMonth || day.previousMonth)) {
      return html`<td aria-hidden="true" role="gridcell"></td>`;
    }

    const parts = this.getDayParts(day),
      selected =
        parts.includes('selected') ||
        (this.rangeStart
          ? isSameDate(day.date, this.rangeStart)
          : parts.includes('range-start') || parts.includes('range-end'));

    // If the custom renderer returned `undefined`, we fall back to the default rendering
    if (!template) {
      const autofocus = this.#hasAutofocus(day, selected);

      template =
        this.readonly || day.disabled || day.outOfRange
          ? html`
              <button
                aria-current=${ifDefined(parts.includes('today') ? 'date' : undefined)}
                aria-label=${this.getDayLabel(day)}
                aria-pressed=${selected.toString()}
                disabled
                part=${parts.join(' ')}>
                <span>${day.date.getDate()}</span>
              </button>
            `
          : html`
              <button
                @blur=${this.#clearFocusedRangePreview}
                @click=${(event: Event & { target: HTMLElement }) => this.#onClick(event, day)}
                @focus=${() => this.#setFocusedRangePreview(day)}
                @keydown=${(event: KeyboardEvent) => this.#onKeydown(event, day)}
                @pointerenter=${() => this.#setHoveredRangePreview(day)}
                @pointerleave=${this.#clearHoveredRangePreview}
                @pointermove=${() => this.#onRangePointerMove(day)}
                ?autofocus=${autofocus}
                aria-current=${ifDefined(parts.includes('today') ? 'date' : undefined)}
                aria-label=${this.getDayLabel(day)}
                aria-pressed=${selected.toString()}
                id=${day.date.toISOString()}
                part=${parts.join(' ')}>
                <span>${day.date.getDate()}</span>
              </button>
              ${
                day.indicator?.label
                  ? html`
                      <sl-tooltip for=${day.date.toISOString()} type="description">
                        ${day.indicator.label}
                      </sl-tooltip>
                    `
                  : nothing
              }
            `;
    }

    return html`<td data-date=${day.date.toISOString()} role="gridcell">${template}</td>`;
  }

  /** Returns the default aria-label for a given day. */
  getDayLabel = (day: Day): string => {
    return `${day.date.getDate()}, ${format(day.date, this.locale, { weekday: 'long' })} ${format(day.date, this.locale, { month: 'long', year: 'numeric' })}`;
  };

  /** Returns an array of part names for a given day. */
  getDayParts = (day: Day): string[] => {
    return [
      'day',
      day.disabled ? 'disabled' : '',
      day.indicator ? 'indicator' : '',
      day.indicator?.color ? `indicator-${day.indicator.color}` : '',
      day.nextMonth ? 'next-month' : '',
      day.outOfRange ? 'out-of-range' : '',
      day.previousMonth ? 'previous-month' : '',
      day.today ? 'today' : '',
      this.selected && isSameDate(day.date, this.selected) ? 'selected' : '',
      ...this.#getRangeParts(day.date)
    ].filter(part => part !== '');
  };

  #getRangeParts(date: Date): string[] {
    if (!this.rangeSelection) {
      return [];
    }

    const previewDate =
        this.rangePreview ??
        (this.keyboardRangeSelection ? this.focusedDate : (this.hoveredDate ?? this.focusedDate)),
      activeRange =
        this.rangeStart && previewDate
          ? [this.rangeStart, previewDate]
          : this.rangeStart
            ? [this.rangeStart, this.rangeStart]
            : this.range && this.range.length >= 2
              ? this.range
              : undefined;

    if (!activeRange?.[0]) {
      return [];
    }

    const first = activeRange[0],
      second = activeRange[1] ?? first,
      [start, end] = first.getTime() <= second.getTime() ? [first, second] : [second, first],
      parts: string[] = [];

    if (isSameDate(date, start)) {
      parts.push('range-start');
    }
    if (isSameDate(date, end)) {
      parts.push('range-end');
    }
    if (!isSameDate(date, start) && !isSameDate(date, end) && date > start && date < end) {
      parts.push('in-range');
    }

    const dayColumn = (date.getDay() - this.firstDayOfWeek + DAYS_IN_WEEK) % DAYS_IN_WEEK,
      hasLeadingBridge = date > start && date <= end,
      hasTrailingBridge = date >= start && date < end,
      isFirstDayOfMonth = date.getDate() === 1,
      isLastDayOfMonth =
        new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate() === date.getDate();

    if (dayColumn === 0 && hasLeadingBridge) {
      parts.push('range-row-start');
    }
    if (dayColumn === DAYS_IN_WEEK - 1 && hasTrailingBridge) {
      parts.push('range-row-end');
    }
    if (this.hideDaysOtherMonths && isFirstDayOfMonth && hasLeadingBridge) {
      parts.push('range-month-start');
    }
    if (this.hideDaysOtherMonths && isLastDayOfMonth && hasTrailingBridge) {
      parts.push('range-month-end');
    }
    if (this.rangeStart && parts.length) {
      parts.push('range-preview');
    }

    return parts;
  }

  #updateRangeDescriptions(): void {
    const startDescription = this.renderRoot.querySelector('#range-start-description'),
      endDescription = this.renderRoot.querySelector('#range-end-description');

    if (!startDescription || !endDescription) {
      return;
    }

    this.renderRoot.querySelectorAll<HTMLButtonElement>('td[data-date] button').forEach(button => {
      const current = button.ariaDescribedByElements ?? [],
        descriptions = current.filter(
          description => description !== startDescription && description !== endDescription
        );

      if (!this.rangeStart && button.part.contains('range-start')) {
        descriptions.push(startDescription);
      }
      if (!this.rangeStart && button.part.contains('range-end')) {
        descriptions.push(endDescription);
      }

      if (
        descriptions.length !== current.length ||
        descriptions.some((description, index) => description !== current[index])
      ) {
        button.ariaDescribedByElements = descriptions;
      }
    });
  }

  #setFocusedRangePreview(day: Day): void {
    if (this.rangeStart && !this.readonly) {
      this.focusedDate = day.date;
      this.#emitRangePreview('focus');
    }
  }

  #setHoveredRangePreview(day: Day): void {
    if (this.rangeStart && !this.readonly && !this.keyboardRangeSelection) {
      this.hoveredDate = day.date;
      this.#emitRangePreview('hover');
    }
  }

  #onRangePointerMove(day: Day): void {
    if (this.rangeStart && !this.readonly && (this.keyboardRangeSelection || !this.hoveredDate)) {
      this.keyboardRangeSelection = false;
      this.hoveredDate = day.date;
      this.rangePreviewChange?.(day.date, 'pointer');
    }
  }

  #clearFocusedRangePreview(): void {
    this.focusedDate = undefined;
    this.#emitRangePreview('focus');
  }

  #clearHoveredRangePreview(): void {
    this.hoveredDate = undefined;
    this.#emitRangePreview('hover');
  }

  #emitRangePreview(source: RangePreviewSource): void {
    this.rangePreviewChange?.(
      this.keyboardRangeSelection ? this.focusedDate : (this.hoveredDate ?? this.focusedDate),
      source
    );
  }

  /** @internal */
  override focus(options?: FocusOptions): void;
  /** @internal */
  override focus(date: Date): void;
  /** @internal */
  override focus(dateOrOptions?: Date | FocusOptions): void {
    if (dateOrOptions instanceof Date) {
      const button = this.renderRoot.querySelector<HTMLButtonElement>(
        `td[data-date="${dateOrOptions.toISOString()}"] button`
      )!;

      this.#focusGroupController.clearElementCache();
      this.#focusGroupController.focusToElement(button);
    } else {
      super.focus(dateOrOptions);
    }
  }

  #onClick(event: Event & { target: HTMLElement }, day: Day): void {
    const button = event.target.closest('button');

    if (!button?.disabled) {
      if (this.rangeSelection) {
        this.keyboardRangeSelection = false;
        this.hoveredDate = day.date;
        this.rangePreviewChange?.(day.date, 'pointer');
      }

      const isAlreadySelected = this.selected && isSameDate(day.date, this.selected);

      if (!isAlreadySelected || this.rangeSelection) {
        this.selectEvent.emit(day.date);
        if (!this.rangeSelection) {
          this.selected = day.date;
        }
      }
    }

    // Emit the `sl-select` event before the `sl-change` event, so the date-field
    // can choose to close the popover containing the month-view before it changes month.
    if (button?.part.contains('previous-month') || button?.part.contains('next-month')) {
      this.changeEvent.emit(day.date);
    }
  }

  #onKeydown(event: KeyboardEvent, day: Day): void {
    if (
      this.rangeSelection &&
      (event.key.startsWith('Arrow') || ['Home', 'End', 'Enter', ' '].includes(event.key))
    ) {
      this.keyboardRangeSelection = true;
      this.hoveredDate = undefined;
      this.focusedDate = day.date;
      this.rangePreviewChange?.(day.date, 'keyboard');
    }

    if (event.key === 'ArrowLeft' && day.firstActiveDayOfMonth) {
      event.preventDefault();
      event.stopPropagation();

      this.changeEvent.emit(new Date(day.date.getFullYear(), day.date.getMonth(), 0));
    } else if (event.key === 'ArrowRight' && day.lastActiveDayOfMonth) {
      event.preventDefault();
      event.stopPropagation();

      this.changeEvent.emit(new Date(day.date.getFullYear(), day.date.getMonth() + 1, 1));
    } else if (event.key === 'ArrowUp' && day.currentMonth) {
      // Whether it's possible to move to the same weekday in previous weeks (skipping disabled)
      const possibleDay = this.#getEnabledSameWeekday(day.date, -1);
      if (!possibleDay) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      const crossesMonth =
        possibleDay.getMonth() !== day.date.getMonth() ||
        possibleDay.getFullYear() !== day.date.getFullYear();

      if (crossesMonth) {
        event.preventDefault();
        event.stopPropagation();

        this.changeEvent.emit(possibleDay);
      }
    } else if (event.key === 'ArrowDown' && day.currentMonth) {
      // Whether it's possible to move to the same weekday in following weeks (skipping disabled)
      const possibleDay = this.#getEnabledSameWeekday(day.date, 1);
      if (!possibleDay) {
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      const crossesMonth =
        possibleDay.getMonth() !== day.date.getMonth() ||
        possibleDay.getFullYear() !== day.date.getFullYear();

      if (crossesMonth) {
        event.preventDefault();
        event.stopPropagation();

        this.changeEvent.emit(possibleDay);
      }
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      event.stopPropagation();

      this.selectEvent.emit(day.date);
      if (!this.rangeSelection) {
        this.selected = day.date;
      }
    }
  }

  /** Nearest enabled same-weekday date (weekly steps: -1 or 1) */
  #getEnabledSameWeekday(start: Date, direction: 1 | -1): Date | undefined {
    const normalizedMin = this.min ? normalizeDateTime(this.min) : undefined,
      normalizedMax = this.max ? normalizeDateTime(this.max) : undefined;

    const findEnabledSameWeekday = (current: Date): Date | undefined => {
      const possibleDay = new Date(
        current.getFullYear(),
        current.getMonth(),
        current.getDate() + DAYS_IN_WEEK * direction
      );

      if (
        (normalizedMin && possibleDay < normalizedMin) ||
        (normalizedMax && possibleDay > normalizedMax)
      ) {
        return undefined;
      }

      if (!(this.disabledDates && isDateInList(possibleDay, this.disabledDates))) {
        return possibleDay;
      }

      return findEnabledSameWeekday(possibleDay);
    };

    return findEnabledSameWeekday(start);
  }

  /**
   * Determines if a button should autofocus. A button should autofocus when: - it is the selected
   * date - or it is today - or it is the first enabled day of the month and the month shows neither
   * a selected date nor today
   */
  #hasAutofocus(day: Day, selected: boolean): boolean {
    if (selected || (day.today && !this.selected)) {
      return true;
    }

    const isEnabled = (d: Day): boolean => !d.disabled && !d.outOfRange,
      isRendered = (d: Day): boolean => !!d.currentMonth || !this.hideDaysOtherMonths;

    // Without this fallback, focus is delegated to the first button in the grid, which can be a
    // day of the previous month.
    return (
      !!day.currentMonth &&
      isEnabled(day) &&
      !this.calendar?.weeks.some(week =>
        week.days.some(
          d =>
            isEnabled(d) &&
            ((d.currentMonth && d.date < day.date) || (isRendered(d) && this.#takesFocusFirst(d)))
        )
      )
    );
  }

  /** Whether the day is a selected date or today, which take focus before any other day. */
  #takesFocusFirst(day: Day): boolean {
    const { range, rangeStart, selected } = this,
      isDay = (date?: Date): boolean => isSameDate(day.date, date);

    return (
      (!!day.today && !selected) ||
      isDay(selected) ||
      (rangeStart
        ? isDay(rangeStart)
        : !!this.rangeSelection && !!range && range.length >= 2 && range.slice(0, 2).some(isDay))
    );
  }
}
