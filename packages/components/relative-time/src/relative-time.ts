import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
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
import { property } from 'lit/decorators.js';
import styles from './relative-time.css' with { type: 'css' };

declare global {
  interface HTMLElementTagNameMap {
    'sl-relative-time': RelativeTime;
  }
}

export type RelativeTimeFormat = Intl.RelativeTimeFormatStyle;

export type RelativeTimeNumeric = Intl.RelativeTimeFormatNumeric;

interface UnitConfig {
  /** Below this difference (in ms), this unit is used. */
  max: number;

  /** The length of one unit in ms. */
  value: number;

  unit: Intl.RelativeTimeFormatUnit;
}

const MINUTE = 60_000,
  HOUR = 60 * MINUTE,
  DAY = 24 * HOUR;

/** The units to express a time difference in, from small to large. */
const UNITS: UnitConfig[] = [
  { max: 46 * MINUTE, value: MINUTE, unit: 'minute' },
  { max: 20 * HOUR, value: HOUR, unit: 'hour' },
  { max: 6 * DAY, value: DAY, unit: 'day' },
  { max: 28 * DAY, value: 7 * DAY, unit: 'week' },
  { max: 330 * DAY, value: 30 * DAY, unit: 'month' },
  { max: Infinity, value: 365 * DAY, unit: 'year' }
];

/** How often to update while syncing, depending on the unit that is shown. */
const SYNC_INTERVALS: Partial<Record<Intl.RelativeTimeFormatUnit, number>> = {
  minute: 1000,
  hour: MINUTE,
  day: HOUR
};

/**
 * Returns the "glue" between a date and a time, for example " at " in English ("tomorrow at
 * 10:00"). It is the text between the date and the time when they are formatted together, so
 * suffixes that belong to the date (like 日 in Japanese) are not part of it.
 */
export const getDateTimeSeparator = (locale?: string): string => {
  const date = new Date(2000, 0, 2, 10, 0),
    dateTime = new Intl.DateTimeFormat(locale, { dateStyle: 'long', timeStyle: 'short' }).format(
      date
    ),
    dateOnly = new Intl.DateTimeFormat(locale, { dateStyle: 'long' }).format(date),
    timeOnly = new Intl.DateTimeFormat(locale, { timeStyle: 'short' }).format(date);

  if (
    dateTime.startsWith(dateOnly) &&
    dateTime.endsWith(timeOnly) &&
    dateTime.length >= dateOnly.length + timeOnly.length
  ) {
    return dateTime.slice(dateOnly.length, dateTime.length - timeOnly.length);
  }

  return ' ';
};

/** Returns the number of calendar days from today to the given date, in local time. */
const getCalendarDays = (date: Date, now: Date): number => {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()),
    end = new Date(date.getFullYear(), date.getMonth(), date.getDate());

  // Round, because a day with a daylight saving time change is not 24 hours
  return Math.round((end.getTime() - start.getTime()) / DAY);
};

/**
 * Shows how long ago, or how far in the future, a date is: "3 minutes ago", "yesterday at 10:00",
 * "in 2 weeks". It uses `Intl.RelativeTimeFormat`, so the text follows the locale of the document
 * (or the `locale` property).
 *
 * ```html
 * <sl-relative-time date="2026-11-25T10:00:00" sync></sl-relative-time>
 * ```
 *
 * The text is rendered in a `<time>` element with the date as its `datetime` attribute. With
 * `tooltip`, the precise date is shown in a tooltip.
 */
export class RelativeTime extends ScopedElementsMixin(LocaleMixin(LitElement)) {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return {
      'sl-tooltip': Tooltip
    };
  }

  /** @internal */
  static override styles: CSSResultGroup = styles;

  /** The date to show the relative time of. */
  #date?: Date = new Date();

  /** The formatter, recreated when the locale or options change. */
  #formatter?: Intl.RelativeTimeFormat;

  /** The formatter for the precise date in the tooltip, recreated when the locale changes. */
  #tooltipFormatter?: Intl.DateTimeFormat;

  /** Timer for the next update, when syncing. */
  #syncTimeout?: ReturnType<typeof setTimeout>;

  /**
   * The date to show the relative time of: a `Date`, a timestamp or an ISO string.
   *
   * @default now
   */
  @property()
  set date(value: number | string | Date | undefined | null) {
    const oldValue = this.#date;

    if (value instanceof Date) {
      this.#date = isNaN(value.getTime()) ? undefined : value;
    } else if (typeof value === 'number' || typeof value === 'string') {
      const date = new Date(value);

      this.#date = isNaN(date.getTime()) ? undefined : date;
    } else {
      this.#date = undefined;
    }

    this.requestUpdate('date', oldValue);
  }

  get date(): Date | undefined {
    return this.#date;
  }

  /**
   * The length of the text: `long` ("in 3 months"), `short` ("in 3 mo.") or `narrow` ("in 3mo").
   *
   * @default 'long'
   */
  @property() format?: RelativeTimeFormat;

  /**
   * With `auto`, words like "yesterday" and "tomorrow" are used when possible; with `always` it is
   * "1 day ago" and "in 1 day".
   *
   * @default 'auto'
   */
  @property() numeric?: RelativeTimeNumeric;

  /** Keeps the text up to date as time passes. */
  @property({ type: Boolean }) sync?: boolean;

  /**
   * Shows the precise date and time in a tooltip, for example "25 November 2026 at 10:00". The text
   * can then be focused, so keyboard users can see the tooltip too, and screen readers announce the
   * precise date as its description.
   */
  @property({ type: Boolean }) tooltip?: boolean;

  override connectedCallback(): void {
    super.connectedCallback();

    // Pick up where we left off, when moved around in the DOM
    if (this.hasUpdated && this.sync) {
      this.requestUpdate();
    }
  }

  override disconnectedCallback(): void {
    clearTimeout(this.#syncTimeout);

    super.disconnectedCallback();
  }

  override willUpdate(changes: PropertyValues<this>): void {
    super.willUpdate(changes);

    if (
      !this.#formatter ||
      changes.has('locale') ||
      changes.has('format') ||
      changes.has('numeric')
    ) {
      this.#formatter = new Intl.RelativeTimeFormat(this.locale, {
        numeric: this.numeric ?? 'auto',
        style: this.format ?? 'long'
      });
    }

    if (this.tooltip && (!this.#tooltipFormatter || changes.has('locale'))) {
      this.#tooltipFormatter = new Intl.DateTimeFormat(this.locale, {
        dateStyle: 'long',
        timeStyle: 'short'
      });
    }
  }

  override render(): TemplateResult | typeof nothing {
    clearTimeout(this.#syncTimeout);

    const date = this.date;
    if (!date || !this.#formatter) {
      return nothing;
    }

    const now = new Date(),
      diff = date.getTime() - now.getTime();

    const match = UNITS.find(u => Math.abs(diff) < u.max)!;

    let unit = match.unit,
      amount = Math.round(diff / match.value);

    // Name days after the calendar, not after elapsed time: at 23:00, 01:00 the same day is
    // "22 hours ago" and not "yesterday"; and 23:00 the day before is "yesterday", not "1 hour ago".
    if (unit === 'hour' || unit === 'day') {
      const days = getCalendarDays(date, now);

      if (days === 0) {
        unit = 'hour';
        amount = Math.round(diff / HOUR);
      } else if (Math.abs(days) < 7) {
        unit = 'day';
        amount = days;
      }
    }

    if (this.sync && this.isConnected) {
      this.#scheduleSync(SYNC_INTERVALS[unit] ?? DAY);
    }

    const text = this.#format(amount, unit, date);

    if (!this.tooltip || !this.#tooltipFormatter) {
      return html`<time datetime=${date.toISOString()}>${text}</time>`;
    }

    // Safari and Firefox don't name a focused <time> after its content, so VoiceOver would only
    // read the description; the label makes it read the text and then the precise date
    return html`
      <time aria-label=${text} datetime=${date.toISOString()} id="time" tabindex="0">${text}</time>
      <sl-tooltip for="time" type="description">${this.#tooltipFormatter.format(date)}</sl-tooltip>
    `;
  }

  #format(value: number, unit: Intl.RelativeTimeFormatUnit, date: Date): string {
    const text = this.#formatter!.format(value, unit);

    // For "yesterday" and "tomorrow", add the time, unless it is midnight
    if (Math.abs(value) === 1 && unit === 'day' && (date.getHours() || date.getMinutes())) {
      const time = new Intl.DateTimeFormat(this.locale, { timeStyle: 'short' }).format(date);

      return `${text}${getDateTimeSeparator(this.locale)}${time}`;
    }

    return text;
  }

  /**
   * Updates again when the next unit (second, minute, hour or day) starts. Aligning to the clock
   * makes all synced elements on the page change at the same time, which is less distracting.
   */
  #scheduleSync(interval: number): void {
    this.#syncTimeout = setTimeout(() => this.requestUpdate(), interval - (Date.now() % interval));
  }
}
