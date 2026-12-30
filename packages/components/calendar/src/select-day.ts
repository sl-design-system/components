import { localized, msg, str } from '@lit/localize';
import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { Button } from '@sl-design-system/button';
import { FormatDate, format } from '@sl-design-system/format-date';
import { Icon } from '@sl-design-system/icon';
import { type EventEmitter, event } from '@sl-design-system/shared';
import { dateConverter } from '@sl-design-system/shared/converters.js';
import { isSameDate, normalizeDateTime } from '@sl-design-system/shared/date.js';
import {
  type SlChangeEvent,
  type SlSelectEvent,
  SlToggleEvent
} from '@sl-design-system/shared/events.js';
import { ariaNotify } from '@sl-design-system/shared/helpers/aria-notify.js';
import { LocaleMixin } from '@sl-design-system/shared/mixins/locale.js';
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
import { MonthView, type RangePreviewSource } from './month-view.js';
import styles from './select-day.css' with { type: 'css' };
import { Indicator, createCalendar, getWeekdayNames, indicatorConverter } from './utils.js';

declare global {
  interface HTMLElementTagNameMap {
    'sl-select-day': SelectDay;
  }
}

const getRequiredColumnSize = (renderedWidth: number, scrollWidth: number): number | undefined => {
  const minimumColumnSize = Math.ceil(renderedWidth),
    requiredColumnSize = Math.max(minimumColumnSize, Math.ceil(scrollWidth));

  return requiredColumnSize > minimumColumnSize ? requiredColumnSize : undefined;
};

/** Resolve a spacing custom property in its element's context, including rem, em and calc(). */
const getCustomPropertyPixelSize = (element: HTMLElement, property: string): number => {
  const measure = document.createElement('span');
  measure.style.cssText = `position: absolute; visibility: hidden; inline-size: var(${property})`;
  measure.setAttribute('aria-hidden', 'true');
  element.append(measure);
  const size = Number.parseFloat(getComputedStyle(measure).inlineSize);
  measure.remove();

  return size;
};

@localized()
export class SelectDay extends LocaleMixin(ScopedElementsMixin(LitElement)) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-button': Button,
      'sl-format-date': FormatDate,
      'sl-icon': Icon,
      'sl-month-view': MonthView
    };
  }

  /** @internal */
  static override shadowRootOptions: ShadowRootInit = {
    ...LitElement.shadowRootOptions,
    delegatesFocus: true
  };

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** Timeout id, to be used with `clearTimeout`. */
  #announceTimeoutId?: ReturnType<typeof setTimeout>;

  /** Whether the current scroll was initiated by a month navigation button. */
  #announceAfterScroll = false;

  /**
   * Use an intersection observer as a workaround until `scrollsnapchange` events are widely
   * supported.
   */
  #intersectionObserver?: IntersectionObserver;

  /** The direction of the button navigation in progress, until the month has changed. */
  #navigationDirection?: -1 | 1;

  /** The currently observed month views. */
  #observedMonths?: NodeListOf<MonthView>;

  /** Animation frame used to update the responsive month count outside ResizeObserver delivery. */
  #resizeFrame?: number;

  /**
   * Use a resize observer as a cross browser solution to know when to initialize the intersection
   * observer and also to know when to center the current month in the scroller during
   * initialization.
   */
  #resizeObserver = new ResizeObserver(() => {
    if (!this.#intersectionObserver) {
      this.#intersectionObserver = new IntersectionObserver(
        entries => {
          // Commit both month labels together after scrolling has settled.
          if (this.visibleMonthCount === 2) {
            return;
          }

          // Find the first month view that is at least 50% visible
          const visibleEntry = entries
            .filter(entry => entry.isIntersecting)
            .find(entry => entry.intersectionRatio >= 0.5);

          if (visibleEntry) {
            const monthView = visibleEntry.target as MonthView,
              displayMonth = normalizeDateTime(monthView.month);

            // Do not trigger unnecessary renders
            if (!isSameDate(this.displayMonth, displayMonth)) {
              this.displayMonth = displayMonth;
            }
          }
        },
        { root: this.scroller, threshold: [0, 0.5, 1] }
      );

      void this.#updateMonthViews();
    }

    if (this.#resizeFrame) {
      cancelAnimationFrame(this.#resizeFrame);
    }
    this.#resizeFrame = requestAnimationFrame(() => {
      this.#resizeFrame = undefined;
      void this.#updateHeaderAfterRender();
      this.#updateVisibleMonthCount();
    });
  });

  /** The list of dates that should be set as disabled. */
  @property({ attribute: 'disabled-dates', converter: dateConverter }) disabledDates?: Date[];

  /** @internal The month/year that will be displayed in the header. */
  @state() displayMonth?: Date;

  /** @internal The month containing the most recently focused day. */
  @state() focusedMonth?: Date;

  /** The first day of the week; 0 for Sunday, 1 for Monday. */
  @property({ type: Number, attribute: 'first-day-of-week' }) firstDayOfWeek = 1;

  /**
   * The list of dates that should display an indicator. Each item is an Indicator with a `date`, an
   * optional `color` and 'label' that is used to improve accessibility (added as a tooltip).
   */
  @property({
    attribute: 'indicator-dates',
    converter: indicatorConverter
  })
  indicatorDates?: Indicator[];

  /** @internal The localized "week of year" label. */
  @state() localizedWeekOfYear?: string;

  /**
   * The maximum date selectable in the month.
   *
   * @default undefined
   */
  @property({ converter: dateConverter }) max?: Date;

  /**
   * The minimum date selectable in the month.
   *
   * @default undefined
   */
  @property({ converter: dateConverter }) min?: Date;

  /** The month that is shown. */
  @property({ converter: dateConverter }) month = new Date();

  /** The preferred number of consecutive months to show. Collapses to one when space is limited. */
  @property({ type: Number, reflect: true, attribute: 'number-of-months' }) numberOfMonths: 1 | 2 =
    1;

  /** @internal The next month in the calendar. */
  @state() nextMonth?: Date;

  /** @internal The previous month in the calendar. */
  @state() previousMonth?: Date;

  /** @internal The number of months that currently fit in the available space. */
  @state() visibleMonthCount: 1 | 2 = 1;

  /** @internal Reports responsive month count changes to the calendar's other views. */
  @property({ attribute: false }) visibleMonthCountChange?: (count: 1 | 2) => void;

  /** Will disable selecting a date when set. */
  @property({ type: Boolean }) readonly?: boolean;

  /** The selected date range. */
  @property({ attribute: false }) range?: Date[];

  /** @internal The shared preview endpoint for all visible month views. */
  @state() rangePreview?: Date;

  /** @internal Whether keyboard input controls the preview across both months. */
  @state() keyboardRangeSelection = false;

  /** Whether selecting a range is enabled. */
  @property({ attribute: false }) rangeSelection?: boolean;

  /** The first date selected while composing a range. */
  @property({ attribute: false }) rangeStart?: Date;

  /** @internal The scroller element. */
  @query('.scroller') scroller?: HTMLElement;

  /** The selected date. */
  @property({ converter: dateConverter }) selected?: Date;

  /** @internal Emits when the user selects a day. */
  @event({ name: 'sl-select' }) selectEvent!: EventEmitter<SlSelectEvent<Date>>;

  /** Highlights today's date when set. */
  @property({ type: Boolean, attribute: 'show-today' }) showToday?: boolean;

  /** Shows the week numbers. */
  @property({ type: Boolean, reflect: true, attribute: 'show-week-numbers' })
  showWeekNumbers?: boolean;

  /** @internal Emits when the user clicks the month/year button. */
  @event({ name: 'sl-toggle' }) toggleEvent!: EventEmitter<SlToggleEvent<'month' | 'year'>>;

  /** @internal The translated days of the week. */
  @state() weekDays: Array<{ long: string; short: string }> = [];

  override connectedCallback(): void {
    super.connectedCallback();

    this.#resizeObserver.observe(this);
  }

  override disconnectedCallback(): void {
    this.#resizeObserver.disconnect();

    if (this.#resizeFrame) {
      cancelAnimationFrame(this.#resizeFrame);
      this.#resizeFrame = undefined;
    }

    this.#intersectionObserver?.disconnect();
    this.#intersectionObserver = undefined;

    if (this.#announceTimeoutId) {
      clearTimeout(this.#announceTimeoutId);
      this.#announceTimeoutId = undefined;
    }

    this.#announceAfterScroll = false;
    this.#navigationDirection = undefined;

    super.disconnectedCallback();
  }

  override firstUpdated(changes: PropertyValues<this>): void {
    super.firstUpdated(changes);

    void document.fonts.ready.then(() => {
      if (this.isConnected) {
        void this.#updateHeaderAfterRender();
      }
    });
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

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

    if (changes.has('month')) {
      this.#navigationDirection = undefined;
    }

    if (changes.has('month') && this.month) {
      this.displayMonth = new Date(this.month.getFullYear(), this.month.getMonth());
      this.nextMonth = new Date(this.month.getFullYear(), this.month.getMonth() + 1);
      this.previousMonth = new Date(this.month.getFullYear(), this.month.getMonth() - 1);
    }

    if (changes.has('rangeStart') && !this.rangeStart) {
      this.rangePreview = undefined;
      this.keyboardRangeSelection = false;
    }

    if (
      changes.has('max') ||
      changes.has('min') ||
      changes.has('month') ||
      changes.has('numberOfMonths') ||
      changes.has('visibleMonthCount')
    ) {
      this.#observedMonths?.forEach(mv => this.#intersectionObserver?.unobserve(mv));
      this.#observedMonths = undefined;
    }
  }

  override updated(changes: PropertyValues<this>): void {
    super.updated(changes);

    if (
      changes.has('locale') ||
      changes.has('showWeekNumbers') ||
      changes.has('min') ||
      changes.has('max') ||
      changes.has('month')
    ) {
      void this.#updateHeaderAfterRender();
    }

    if (changes.has('localizedWeekOfYear') || changes.has('showWeekNumbers')) {
      this.#updateWeekNumberColumnSize();
    }

    const weekNumberHeader = this.renderRoot.querySelector('.days-of-week .week-number'),
      shouldRecenterForShowWeekNumbers =
        changes.has('showWeekNumbers') &&
        (weekNumberHeader != null || changes.get('showWeekNumbers') === true),
      shouldRecenterForLocalizedWeekOfYear =
        changes.has('localizedWeekOfYear') && weekNumberHeader != null;

    if (shouldRecenterForShowWeekNumbers || shouldRecenterForLocalizedWeekOfYear) {
      requestAnimationFrame(() => this.#scrollToMonth(0));
    }

    if (
      changes.has('max') ||
      changes.has('min') ||
      changes.has('month') ||
      changes.has('numberOfMonths') ||
      changes.has('visibleMonthCount')
    ) {
      void this.#updateMonthViews();
    }
  }

  /** @internal Clears the unfinished range preview when focus leaves the calendar. */
  clearRangePreview(): void {
    this.rangePreview = undefined;
    this.renderRoot.querySelectorAll<MonthView>('sl-month-view:not([inert])').forEach(month => {
      month.focusedDate = undefined;
      month.hoveredDate = undefined;
    });
  }

  override render(): TemplateResult {
    const canShowNextMonth = this.#isMonthAtOrBeforeMax(this.nextMonth),
      canSelectPreviousMonth = this.#canSelectPreviousMonth(),
      showTwoMonths = this.visibleMonthCount === 2 && canShowNextMonth,
      isSecondMonthTabbable =
        showTwoMonths &&
        this.#hasEnabledDates(this.nextMonth) &&
        (isSameDate(this.focusedMonth, this.nextMonth) || !this.#hasEnabledDates(this.month)),
      followingMonth = this.nextMonth
        ? new Date(this.nextMonth.getFullYear(), this.nextMonth.getMonth() + 1)
        : undefined,
      canRenderFollowingMonth = showTwoMonths && this.#isMonthAtOrBeforeMax(followingMonth),
      canSelectNextMonth = canShowNextMonth && (!showTwoMonths || canRenderFollowingMonth),
      canSelectNextYear = this.displayMonth
        ? !this.max || (this.max && this.displayMonth.getFullYear() + 1 <= this.max.getFullYear())
        : false,
      canSelectPreviousYear = this.displayMonth
        ? !this.min || (this.min && this.displayMonth.getFullYear() - 1 >= this.min.getFullYear())
        : false;

    return html`
      <header class=${showTwoMonths ? '' : 'single-month'}>
        <div class="month-year-controls">
          <div class="month-control">
            ${
              canSelectPreviousMonth || canShowNextMonth
                ? html`
                    <sl-button
                      @click=${this.#onToggleMonthSelect}
                      aria-label=${msg(
                        str`${format(this.displayMonth!, this.locale, { month: 'long' })}, change month`,
                        {
                          id: 'sl.calendar.changeMonth'
                        }
                      )}
                      class="current-month"
                      fill="link"
                      variant="secondary">
                      ${this.#renderMonthLabel()}
                      <sl-icon name="caret-down-solid"></sl-icon>
                    </sl-button>
                  `
                : html`<span class="current-month"> ${this.#renderMonthLabel()} </span>`
            }
          </div>
          <div class="year-control">
            ${
              canSelectPreviousYear || canSelectNextYear
                ? html`
                    <sl-button
                      @click=${this.#onToggleYearSelect}
                      aria-label=${msg(
                        str`${format(this.displayMonth!, this.locale, { year: 'numeric' })}, change year`,
                        {
                          id: 'sl.calendar.changeYear'
                        }
                      )}
                      class="current-year"
                      fill="link"
                      variant="secondary">
                      ${this.#renderYearLabel()}
                      <sl-icon name="caret-down-solid"></sl-icon>
                    </sl-button>
                  `
                : html`<span class="current-year"> ${this.#renderYearLabel()} </span>`
            }
          </div>
        </div>
        ${
          showTwoMonths
            ? html`
                <span aria-hidden="true" class="following-month-label">
                  <sl-format-date
                    .date=${this.nextMonth}
                    locale=${ifDefined(this.locale)}
                    month="long"></sl-format-date>
                </span>
              `
            : nothing
        }

        <div class="arrows">
          <sl-button
            @click=${this.#onPrevious}
            ?disabled=${!canSelectPreviousMonth}
            aria-label=${msg(
              str`Previous month, ${format(this.previousMonth!, this.locale, { month: 'long', year: 'numeric' })}`,
              { id: 'sl.calendar.previousMonth' }
            )}
            class="previous-month"
            fill="ghost"
            variant="secondary">
            <sl-icon name="chevron-left"></sl-icon>
          </sl-button>
          <sl-button
            @click=${this.#onNext}
            ?disabled=${!canSelectNextMonth}
            aria-label=${msg(
              str`Next month, ${format(this.nextMonth!, this.locale, { month: 'long', year: 'numeric' })}`,
              { id: 'sl.calendar.nextMonth' }
            )}
            class="next-month"
            fill="ghost"
            variant="secondary">
            <sl-icon name="chevron-right"></sl-icon>
          </sl-button>
        </div>
      </header>

      <div aria-hidden="true" class="weekdays ${showTwoMonths ? '' : 'single-month'}">
        ${Array.from({ length: showTwoMonths ? 2 : 1 }, () => this.#renderDaysOfWeek())}
      </div>

      <div
        @focusin=${this.#onMonthFocusIn}
        @scrollend=${this.#onScrollEnd}
        class="scroller ${showTwoMonths ? '' : 'single-month'}"
        tabindex="-1">
        ${
          canSelectPreviousMonth
            ? html`
                <sl-month-view
                  ?readonly=${this.readonly}
                  ?show-today=${this.showToday}
                  ?show-week-numbers=${this.showWeekNumbers}
                  ?hide-days-other-months=${showTwoMonths}
                  .disabledDates=${this.disabledDates}
                  .indicatorDates=${this.indicatorDates}
                  .range=${this.range}
                  .rangePreview=${this.rangePreview}
                  .keyboardRangeSelection=${this.keyboardRangeSelection}
                  .rangeSelection=${this.rangeSelection}
                  .rangeStart=${this.rangeStart}
                  aria-hidden="true"
                  exportparts="in-range, range-end, range-month-end, range-month-start, range-preview, range-row-end, range-row-start, range-start"
                  first-day-of-week=${ifDefined(this.firstDayOfWeek)}
                  inert
                  locale=${ifDefined(this.locale)}
                  max=${ifDefined(this.max?.toISOString())}
                  min=${ifDefined(this.min?.toISOString())}
                  month=${ifDefined(this.previousMonth?.toISOString())}
                  selected=${ifDefined(this.selected?.toISOString())}></sl-month-view>
              `
            : nothing
        }
        <sl-month-view
          @sl-change=${this.#onChange}
          @sl-select=${this.#onSelect}
          ?readonly=${this.readonly}
          ?show-today=${this.showToday}
          ?show-week-numbers=${this.showWeekNumbers}
          .disabledDates=${this.disabledDates}
          .indicatorDates=${this.indicatorDates}
          .range=${this.range}
          .rangePreview=${this.rangePreview}
          .keyboardRangeSelection=${this.keyboardRangeSelection}
          .rangePreviewChange=${this.#onRangePreview}
          .rangeSelection=${this.rangeSelection}
          .rangeStart=${this.rangeStart}
          autofocus
          ?hide-days-other-months=${showTwoMonths}
          exportparts="in-range, range-end, range-month-end, range-month-start, range-preview, range-row-end, range-row-start, range-start"
          first-day-of-week=${ifDefined(this.firstDayOfWeek)}
          locale=${ifDefined(this.locale)}
          max=${ifDefined(this.max?.toISOString())}
          min=${ifDefined(this.min?.toISOString())}
          month=${ifDefined(this.month?.toISOString())}
          selected=${ifDefined(this.selected?.toISOString())}
          tabindex=${ifDefined(isSecondMonthTabbable ? '-1' : undefined)}></sl-month-view>
        ${
          canShowNextMonth
            ? html`
                <sl-month-view
                  @sl-change=${this.#onChange}
                  @sl-select=${this.#onSelect}
                  ?readonly=${this.readonly}
                  ?show-today=${this.showToday}
                  ?show-week-numbers=${this.showWeekNumbers}
                  ?hide-days-other-months=${showTwoMonths}
                  .disabledDates=${this.disabledDates}
                  .indicatorDates=${this.indicatorDates}
                  .range=${this.range}
                  .rangePreview=${this.rangePreview}
                  .keyboardRangeSelection=${this.keyboardRangeSelection}
                  .rangePreviewChange=${this.#onRangePreview}
                  .rangeSelection=${this.rangeSelection}
                  .rangeStart=${this.rangeStart}
                  aria-hidden=${ifDefined(showTwoMonths ? undefined : 'true')}
                  exportparts="in-range, range-end, range-month-end, range-month-start, range-preview, range-row-end, range-row-start, range-start"
                  first-day-of-week=${ifDefined(this.firstDayOfWeek)}
                  ?inert=${!showTwoMonths}
                  locale=${ifDefined(this.locale)}
                  max=${ifDefined(this.max?.toISOString())}
                  min=${ifDefined(this.min?.toISOString())}
                  month=${ifDefined(this.nextMonth?.toISOString())}
                  selected=${ifDefined(this.selected?.toISOString())}
                  tabindex=${ifDefined(isSecondMonthTabbable ? undefined : '-1')}></sl-month-view>
              `
            : nothing
        }
        ${
          canRenderFollowingMonth
            ? html`
                <sl-month-view
                  ?readonly=${this.readonly}
                  ?show-today=${this.showToday}
                  ?show-week-numbers=${this.showWeekNumbers}
                  ?hide-days-other-months=${showTwoMonths}
                  .disabledDates=${this.disabledDates}
                  .indicatorDates=${this.indicatorDates}
                  .range=${this.range}
                  .rangePreview=${this.rangePreview}
                  .keyboardRangeSelection=${this.keyboardRangeSelection}
                  .rangeSelection=${this.rangeSelection}
                  .rangeStart=${this.rangeStart}
                  aria-hidden="true"
                  exportparts="in-range, range-end, range-month-end, range-month-start, range-preview, range-row-end, range-row-start, range-start"
                  first-day-of-week=${ifDefined(this.firstDayOfWeek)}
                  inert
                  locale=${ifDefined(this.locale)}
                  max=${ifDefined(this.max?.toISOString())}
                  min=${ifDefined(this.min?.toISOString())}
                  month=${ifDefined(followingMonth?.toISOString())}
                  selected=${ifDefined(this.selected?.toISOString())}></sl-month-view>
              `
            : nothing
        }
      </div>
    `;
  }

  #onMonthFocusIn(event: FocusEvent): void {
    const monthView = event.composedPath().find(target => target instanceof MonthView);

    if (monthView instanceof MonthView) {
      const focusedMonth = new Date(monthView.month.getFullYear(), monthView.month.getMonth());

      if (!isSameDate(this.focusedMonth, focusedMonth)) {
        this.focusedMonth = focusedMonth;
      }
    }
  }

  #onChange(event: SlChangeEvent<Date>): void {
    // Do not let the event bubble up to `<sl-calendar>`
    event.preventDefault();
    event.stopPropagation();

    const newMonth = new Date(event.detail.getFullYear(), event.detail.getMonth());

    // Check if the new month is within min/max boundaries
    if (this.min) {
      const minMonth = new Date(this.min.getFullYear(), this.min.getMonth());
      if (newMonth < minMonth) {
        return; // Don't change month if it would go below min
      }
    }

    if (this.max) {
      const maxMonth = new Date(this.max.getFullYear(), this.max.getMonth());
      if (newMonth > maxMonth) {
        return; // Don't change month if it would go above max
      }
    }

    const visibleMonthView = Array.from(
      this.renderRoot.querySelectorAll<MonthView>('sl-month-view:not([inert])')
    ).find(monthView =>
      isSameDate(new Date(monthView.month.getFullYear(), monthView.month.getMonth()), newMonth)
    );

    if (visibleMonthView) {
      visibleMonthView.keyboardRangeSelection = this.keyboardRangeSelection;
      visibleMonthView.focus(event.detail);
      return;
    }

    this.month = newMonth;

    // Wait until the new month has rendered before focusing the month view
    requestAnimationFrame(() => {
      this.renderRoot.querySelector<MonthView>('sl-month-view:not([inert])')?.focus(event.detail);
    });
  }

  #onPrevious(): void {
    this.#prepareMonthAnnouncement();
    this.#navigationDirection = -1;
    this.#scrollToMonth(-1, true);
  }

  #onNext(): void {
    this.#prepareMonthAnnouncement();
    this.#navigationDirection = 1;
    this.#scrollToMonth(1, true);
  }

  async #onScrollEnd(): Promise<void> {
    const monthViews = Array.from(this.renderRoot.querySelectorAll<MonthView>('sl-month-view')),
      monthIndex = Math.round((this.scroller?.scrollLeft ?? 0) / this.#getMonthStep()),
      firstVisibleMonth = monthViews.at(monthIndex)?.month,
      displayMonth = firstVisibleMonth ? normalizeDateTime(firstVisibleMonth) : this.displayMonth;

    if (!displayMonth || isSameDate(this.month, displayMonth)) {
      // Layout changes and recentering cancel a smooth scroll that is still in progress. Start it
      // again, otherwise the navigation (and its announcement) is lost.
      if (this.#navigationDirection) {
        this.#scrollToMonth(this.#navigationDirection, true);
      }

      return;
    }

    this.displayMonth = displayMonth;

    // Stop observing month views while we adjust the scroll position
    this.#observedMonths?.forEach(mv => this.#intersectionObserver?.unobserve(mv));
    this.#observedMonths = undefined;

    // Update the month, so it rerenders the month-views
    this.month = displayMonth;

    // Render and recenter in the same paint, including when scrollend is polyfilled.
    await this.updateComplete;
    await Promise.all(
      Array.from(this.renderRoot.querySelectorAll<MonthView>('sl-month-view')).map(
        monthView => monthView.updateComplete
      )
    );

    // Now instantly scroll back to the center month (so the user doesn't notice)
    this.#scrollToMonth(0);

    // Start observing month views again
    this.#observedMonths = this.renderRoot.querySelectorAll('sl-month-view');
    this.#observedMonths.forEach(mv => this.#intersectionObserver?.observe(mv));

    if (this.#announceAfterScroll) {
      this.#announceAfterScroll = false;
      this.#announce(this.month);
    }
  }

  #onSelect(event: SlSelectEvent<Date>): void {
    event.preventDefault();
    event.stopPropagation();

    this.selectEvent.emit(event.detail);
  }

  #onRangePreview = (date: Date | undefined, source: RangePreviewSource): void => {
    if (source === 'keyboard') {
      this.keyboardRangeSelection = true;
    } else if (source === 'pointer') {
      this.keyboardRangeSelection = false;
    } else if (source === 'hover' && this.keyboardRangeSelection) {
      return;
    }

    const months = Array.from(
        this.renderRoot.querySelectorAll<MonthView>('sl-month-view:not([inert])')
      ),
      hoveredDate =
        this.keyboardRangeSelection || source === 'pointer'
          ? undefined
          : months.find(month => month.hoveredDate)?.hoveredDate;

    this.rangePreview = hoveredDate ?? date ?? months.find(month => month.focusedDate)?.focusedDate;
  };

  #hasEnabledDates(month?: Date): boolean {
    if (!month || this.readonly) {
      return false;
    }

    return createCalendar(month, {
      disabledDates: this.disabledDates,
      firstDayOfWeek: this.firstDayOfWeek,
      max: this.max,
      min: this.min
    }).weeks.some(week =>
      week.days.some(day => day.currentMonth && !day.disabled && !day.outOfRange)
    );
  }

  #onToggleMonthSelect(): void {
    this.toggleEvent.emit('month');
  }

  #onToggleYearSelect(): void {
    this.toggleEvent.emit('year');
  }

  #prepareMonthAnnouncement(): void {
    this.#announceAfterScroll = true;

    if (this.#announceTimeoutId) {
      clearTimeout(this.#announceTimeoutId);
      this.#announceTimeoutId = undefined;
    }
  }

  #announce(month?: Date): void {
    if (!month) {
      return;
    }

    // Clear any pending announcement
    if (this.#announceTimeoutId) {
      clearTimeout(this.#announceTimeoutId);
    }

    // The focused navigation button's accessible name changes after scrolling settles.
    // Give screen readers time to process it before sending the live announcement.
    this.#announceTimeoutId = setTimeout(() => {
      // Keep tracking the timer, so the announcement can still be cancelled while it is delayed
      this.#announceTimeoutId = ariaNotify(() => {
        this.#announceTimeoutId = undefined;

        // The day view stays connected when month/year selection is open. Its delayed
        // announcement must also be skipped if navigation has since changed the month.
        if (
          this.inert ||
          this.month.getFullYear() !== month.getFullYear() ||
          this.month.getMonth() !== month.getMonth()
        ) {
          return undefined;
        }

        return format(month, this.locale, { month: 'long', year: 'numeric' });
      });
    }, 250);
  }

  #canSelectNextMonth(): boolean {
    if (!this.#isMonthAtOrBeforeMax(this.nextMonth)) {
      return false;
    }

    if (this.visibleMonthCount === 1) {
      return true;
    }

    const followingMonth = new Date(this.nextMonth!.getFullYear(), this.nextMonth!.getMonth() + 1);

    return this.#isMonthAtOrBeforeMax(followingMonth);
  }

  #canSelectPreviousMonth(): boolean {
    if (!this.previousMonth) {
      return false;
    }

    if (!this.min) {
      return true;
    }

    const previousMonthNormalized = new Date(
        this.previousMonth.getFullYear(),
        this.previousMonth.getMonth()
      ),
      minMonthNormalized = new Date(this.min.getFullYear(), this.min.getMonth());

    return previousMonthNormalized >= minMonthNormalized;
  }

  #scrollToMonth(month: -1 | 0 | 1, smooth = false): void {
    if (!this.scroller) {
      return;
    }

    const step = this.#getMonthStep(),
      canSelectPrevious = this.#canSelectPreviousMonth(),
      canSelectNext = this.#canSelectNextMonth();

    // Calculate scroll position based on which month views are rendered
    // If previous month is not rendered, current month is at position 0
    // If previous month is rendered, current month is at position 1
    const currentMonthPosition = canSelectPrevious ? 1 : 0;
    let left: number;

    if (month === -1) {
      // Scroll to previous month (position 0 if it exists)
      left = 0;
    } else if (month === 1) {
      // Scroll to next month
      if (canSelectPrevious && canSelectNext) {
        left = step * 2; // position 2
      } else if (canSelectNext) {
        left = step; // position 1
      } else {
        left = step * currentMonthPosition; // stay at current
      }
    } else {
      // month === 0, scroll to current month
      left = step * currentMonthPosition;
    }

    if (smooth) {
      this.scroller.scrollTo({ left, behavior: 'smooth' });
    } else if (this.scroller.scrollLeft !== left) {
      this.scroller.scrollLeft = left;
    }
  }

  #getMonthStep(): number {
    const monthView = this.renderRoot.querySelector<MonthView>('sl-month-view'),
      width =
        (monthView ? Number.parseFloat(getComputedStyle(monthView).width) : undefined) ??
        (this.scroller ? Number.parseFloat(getComputedStyle(this.scroller).width) : 0),
      gap = Number.parseFloat(getComputedStyle(this.scroller!).columnGap) || 0;

    return width + gap;
  }

  #isMonthAtOrBeforeMax(month?: Date): boolean {
    if (!month) {
      return false;
    }

    const normalized = new Date(month.getFullYear(), month.getMonth());

    return !this.max || normalized <= new Date(this.max.getFullYear(), this.max.getMonth());
  }

  #renderDaysOfWeek(): TemplateResult {
    return html`
      <div class="days-of-week" role="list">
        ${
          this.showWeekNumbers
            ? html`
                <span
                  aria-label=${msg('Week', { id: 'sl.calendar.week' })}
                  class="week-number"
                  role="listitem">
                  ${this.localizedWeekOfYear}
                </span>
              `
            : nothing
        }
        ${this.weekDays.map(
          day => html`
            <span aria-label=${day.long} class="day-of-week" role="listitem">${day.short}</span>
          `
        )}
      </div>
    `;
  }

  #updateVisibleMonthCount(): void {
    const monthView = this.renderRoot.querySelector<MonthView>('sl-month-view'),
      // Compare CSS sizes in the same coordinate space as the gap and scroll offsets.
      // Bounding rectangles include Storybook's CSS zoom, while computed gaps do not.
      availableWidth = Number.parseFloat(getComputedStyle(this).width),
      monthWidth = monthView ? Number.parseFloat(getComputedStyle(monthView).width) : 0,
      gap = this.scroller ? Number.parseFloat(getComputedStyle(this.scroller).columnGap) || 0 : 0,
      nextCount =
        this.numberOfMonths === 2 &&
        this.#isMonthAtOrBeforeMax(this.nextMonth) &&
        monthWidth > 0 &&
        // Allow subpixel rounding at the exact two-month boundary.
        availableWidth + 0.5 >= monthWidth * 2 + gap
          ? 2
          : 1;

    if (this.visibleMonthCount !== nextCount) {
      this.visibleMonthCount = nextCount;
      this.visibleMonthCountChange?.(nextCount);
    }
  }

  /** Let CSS reserve the intrinsic width of every localized month in the label's own font. */
  #renderMonthLabel(): TemplateResult {
    return html`
      <span class="control-label">
        <span aria-hidden="true" class="label-sizer">
          ${Array.from(
            { length: 12 },
            (_, month) => html`
              <span class="label-sample"
                >${format(new Date(2026, month, 1), this.locale, { month: 'long' })}</span
              >
            `
          )}
        </span>
        <sl-format-date
          .date=${this.displayMonth}
          locale=${ifDefined(this.locale)}
          month="long"></sl-format-date>
      </span>
    `;
  }

  /** Reserve the widest year digits without relying on tabular figures or measuring each string. */
  #renderYearLabel(): TemplateResult {
    const label = format(this.displayMonth!, this.locale, { year: 'numeric' }),
      digits = new Intl.NumberFormat(this.locale, { useGrouping: false });

    return html`
      <span class="control-label">
        <span aria-hidden="true" class="label-sizer">
          ${Array.from(
            { length: 10 },
            (_, digit) => html`
              <span class="label-sample"
                >${label.replace(/\p{Decimal_Number}/gu, digits.format(digit))}</span
              >
            `
          )}
        </span>
        <sl-format-date
          .date=${this.displayMonth}
          locale=${ifDefined(this.locale)}
          year="numeric"></sl-format-date>
      </span>
    `;
  }

  /** Wait for newly rendered controls and date labels before measuring them. */
  async #updateHeaderAfterRender(): Promise<void> {
    const controls = Array.from(
      this.renderRoot.querySelectorAll<LitElement>('header sl-button, header sl-format-date')
    );
    await Promise.all(controls.map(control => control.updateComplete));
    // Buttons determine their icon-only size in their first animation frame.
    await new Promise(requestAnimationFrame);
    await Promise.all(controls.map(control => control.updateComplete));
    const monthButton = this.renderRoot.querySelector('.current-month'),
      monthStyle = monthButton ? getComputedStyle(monthButton) : undefined,
      font = monthStyle
        ? `${monthStyle.fontStyle} ${monthStyle.fontWeight} ${monthStyle.fontSize} ${monthStyle.fontFamily}`
        : '';
    if (font) {
      // Measure the fallback font as well when the web font cannot be loaded.
      await document.fonts.load(font).catch(() => undefined);
    }
    if (this.isConnected) {
      this.#updateHeaderSize();
    }
  }

  /** Reserve room for the longest localized month before the user starts navigating. */
  #updateHeaderSize(): void {
    const header = this.renderRoot.querySelector<HTMLElement>('header'),
      monthButton = this.renderRoot.querySelector<HTMLElement>('sl-button.current-month'),
      year = this.renderRoot.querySelector<HTMLElement>('.current-year'),
      arrows = this.renderRoot.querySelector<HTMLElement>('.arrows');

    if (!header || !monthButton || !year || !arrows) {
      this.style.removeProperty('--_header-inline-size');
      this.style.removeProperty('--_month-control-inline-size');
      this.style.removeProperty('--_year-control-inline-size');
      this.style.removeProperty('--_header-controls-inline-size');
      return;
    }

    // Date fields keep their calendar in a closed dialog until the picker opens.
    if (year.getBoundingClientRect().width === 0) {
      return;
    }

    // CSS lays out the samples together, so these are two reads regardless of sample count.
    const monthWidth = Number.parseFloat(
        getComputedStyle(monthButton.querySelector('.label-sizer')!).inlineSize
      ),
      yearWidth = Number.parseFloat(
        getComputedStyle(year.querySelector('.label-sizer')!).inlineSize
      );

    const button = monthButton.shadowRoot?.querySelector('button'),
      buttonStyle = button ? getComputedStyle(button) : undefined,
      headerStyle = getComputedStyle(header),
      iconWidth = Number.parseFloat(getComputedStyle(monthButton.querySelector('sl-icon')!).width),
      monthControlWidth =
        monthWidth +
        iconWidth +
        (Number.parseFloat(buttonStyle?.columnGap ?? '') || 0) +
        (Number.parseFloat(buttonStyle?.borderInlineStartWidth ?? '') || 0) +
        (Number.parseFloat(buttonStyle?.borderInlineEndWidth ?? '') || 0),
      yearButton = year.shadowRoot?.querySelector('button'),
      yearButtonStyle = yearButton ? getComputedStyle(yearButton) : undefined,
      yearIcon = year.querySelector('sl-icon'),
      yearControlWidth = Math.ceil(
        yearWidth +
          (yearIcon ? Number.parseFloat(getComputedStyle(yearIcon).width) : 0) +
          (Number.parseFloat(yearButtonStyle?.columnGap ?? '') || 0) +
          (Number.parseFloat(yearButtonStyle?.borderInlineStartWidth ?? '') || 0) +
          (Number.parseFloat(yearButtonStyle?.borderInlineEndWidth ?? '') || 0)
      ),
      controlsWidth =
        Math.ceil(monthControlWidth) +
        yearControlWidth +
        getCustomPropertyPixelSize(monthButton.parentElement!, '--_controls-gap') +
        Number.parseFloat(getComputedStyle(arrows).width),
      headerPadding =
        (Number.parseFloat(headerStyle.paddingInlineStart) || 0) +
        (Number.parseFloat(headerStyle.paddingInlineEnd) || 0);

    this.style.setProperty('--_month-control-inline-size', `${Math.ceil(monthControlWidth)}px`);
    this.style.setProperty('--_year-control-inline-size', `${yearControlWidth}px`);
    this.style.setProperty('--_header-controls-inline-size', `${Math.ceil(controlsWidth) + 1}px`);
    const inlineSize = `${Math.ceil(controlsWidth + headerPadding) + getCustomPropertyPixelSize(header, '--_header-gap') + 1}px`;
    if (this.style.getPropertyValue('--_header-inline-size') !== inlineSize) {
      this.style.setProperty('--_header-inline-size', inlineSize);
      this.#scrollToMonth(0);
    }
  }

  /** Measures the week number header and increases the column width when text does not fit. */
  #updateWeekNumberColumnSize(): void {
    // Reset before measurement so the column can both grow and shrink when locale changes.
    this.style.removeProperty('--_week-number-column-size');

    if (!this.showWeekNumbers) {
      return;
    }

    const weekNumber = this.renderRoot.querySelector<HTMLElement>('.days-of-week .week-number');
    if (!weekNumber) {
      return;
    }

    const requiredColumnSize = getRequiredColumnSize(
      weekNumber.offsetWidth,
      weekNumber.scrollWidth
    );

    if (requiredColumnSize) {
      this.style.setProperty('--_week-number-column-size', `${requiredColumnSize}px`);
    }
  }

  async #updateMonthViews(): Promise<void> {
    // Make sure the scroller and month views elements have been updated
    await new Promise(requestAnimationFrame);

    this.#updateVisibleMonthCount();
    await new Promise(requestAnimationFrame);

    // Center the current month initially
    this.#scrollToMonth(0);

    // Start observing month views
    this.#observedMonths = this.renderRoot.querySelectorAll('sl-month-view');
    this.#observedMonths.forEach(mv => this.#intersectionObserver?.observe(mv));
  }
}
