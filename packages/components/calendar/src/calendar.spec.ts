import { type SlChangeEvent } from '@sl-design-system/shared/events.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { type LitElement, html } from 'lit';
import { type SinonSpy, spy } from 'sinon';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { Calendar } from './calendar.js';
import { type MonthView } from './month-view.js';
import './register.js';
import { type SelectDay } from './select-day.js';
import { type SelectMonth } from './select-month.js';
import { type SelectYear } from './select-year.js';

// `ariaNotify()` in the shared package passes messages on after a delay
const waitForAnnouncement = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 200));

describe('sl-calendar', () => {
  let el: Calendar;

  beforeEach(() => {
    // March 2023
    // --------------------
    // Mo Tu We Th Fr Sa Su
    // 27 28  1  2  3  4  5
    //  6  7  8  9 10 11 12
    // 13 14 15 16 17 18 19
    // 20 21 22 23 24 25 26
    // 27 28 29 30 31  1  2
    vi.setSystemTime(new Date(2023, 2, 14));
  });

  afterEach(() => vi.useRealTimers());

  describe('standalone announcements', () => {
    let ariaNotify: SinonSpy<Parameters<Document['ariaNotify']>>;

    beforeEach(async () => {
      ariaNotify = spy(Document.prototype, 'ariaNotify');
      el = await fixture(html`<sl-calendar locale="en-US"></sl-calendar>`);
      await el.updateComplete;
    });

    afterEach(() => ariaNotify.restore());

    it('should announce the previous month and year', async () => {
      const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day')!;
      await selectDay.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 50));

      selectDay.renderRoot.querySelector<HTMLElement>('sl-button.previous-month')!.click();

      await vi.waitFor(() => expect(ariaNotify).to.have.been.calledWith('February 2023'), {
        timeout: 2000
      });
    });

    it('should announce the next month and year', async () => {
      const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day')!;
      await selectDay.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 50));

      selectDay.renderRoot.querySelector<HTMLElement>('sl-button.next-month')!.click();

      await vi.waitFor(() => expect(ariaNotify).to.have.been.calledWith('April 2023'), {
        timeout: 2000
      });
    });
  });

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-calendar></sl-calendar>`);
    });

    it('should use single selection mode and the day view', () => {
      expect(el.mode).to.equal('single');
      expect(el.view).to.equal('day');
    });

    it('should render sl-select-day component', () => {
      const selectDay = el.renderRoot.querySelector('sl-select-day');

      expect(selectDay).to.exist;
      expect(selectDay).not.to.have.attribute('aria-hidden');
      expect(selectDay).not.to.have.attribute('inert');
    });

    it('should forward range CSS parts from select-day', () => {
      const selectDay = el.renderRoot.querySelector('sl-select-day');

      expect(selectDay)
        .to.have.attribute('exportparts')
        .that.contains('range-start')
        .and.contains('range-end')
        .and.contains('in-range')
        .and.contains('range-preview');
    });

    it('should not render month or year selectors', () => {
      const selectMonth = el.renderRoot.querySelector('sl-select-month'),
        selectYear = el.renderRoot.querySelector('sl-select-year');

      expect(selectMonth).not.to.exist;
      expect(selectYear).not.to.exist;
    });

    it('should not be readonly', () => {
      const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day');

      expect(el.readonly).not.to.be.true;
      expect(selectDay?.readonly).not.to.be.true;
    });

    it('should be readonly when set', async () => {
      el.readonly = true;
      await el.updateComplete;

      const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day');

      expect(selectDay?.readonly).to.be.true;
    });

    it('should not have a selected date', () => {
      const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day');

      expect(el.selected).to.be.undefined;
      expect(selectDay?.selected).to.be.undefined;
    });

    it('should show the selected date when set', async () => {
      const selectedDate = new Date(2023, 5, 15);

      el.selected = selectedDate;
      await el.updateComplete;

      const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day');

      expect(selectDay?.selected).to.equalDate(selectedDate);
    });

    it('should set month to selected date when only selected is provided', async () => {
      const selectedDate = new Date(2023, 5, 15);

      el.selected = selectedDate;
      await el.updateComplete;

      expect(el.month).to.equalDate(selectedDate);
    });

    it('should default month to current date when no selected date', () => {
      expect(el.month).to.exist;
      expect(el.month?.getMonth()).to.equal(new Date().getMonth());
      expect(el.month?.getFullYear()).to.equal(new Date().getFullYear());
    });

    it('should not have disabled dates', () => {
      expect(el.disabledDates).to.be.undefined;
    });

    it('should pass disabled dates to select-day', async () => {
      const disabledDates = [new Date(2023, 5, 10), new Date(2023, 5, 20)];

      el.disabledDates = disabledDates;
      await el.updateComplete;

      const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day');

      expect(selectDay?.disabledDates).to.have.lengthOf(2);
      expect(selectDay?.disabledDates).to.deep.equal(disabledDates);
    });

    it('should not have indicator dates', () => {
      expect(el.indicatorDates).to.be.undefined;
    });

    it('should pass indicator dates to select-day', async () => {
      const indicatorDates = [
        { date: new Date(2023, 5, 10) },
        { date: new Date(2023, 5, 20), color: 'red' as const, label: 'Holiday' }
      ];

      el.indicatorDates = indicatorDates;
      await el.updateComplete;

      const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day');

      expect(selectDay?.indicatorDates).to.have.lengthOf(2);
      expect(selectDay?.indicatorDates).to.deep.equal(indicatorDates);
    });

    it('should not show today', () => {
      expect(el.showToday).not.to.be.true;
    });

    it('should pass show-today to select-day', async () => {
      el.showToday = true;
      await el.updateComplete;

      const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day');

      expect(selectDay?.showToday).to.be.true;
    });

    it('should not show week numbers', () => {
      expect(el.showWeekNumbers).not.to.be.true;
    });

    it('should pass show-week-numbers to select-day', async () => {
      el.showWeekNumbers = true;
      await el.updateComplete;

      const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day');

      expect(selectDay?.showWeekNumbers).to.be.true;
    });

    it('should show one month by default and pass numberOfMonths to select-day', async () => {
      const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day');

      expect(el.numberOfMonths).to.equal(1);
      expect(selectDay?.numberOfMonths).to.equal(1);

      el.numberOfMonths = 2;
      await el.updateComplete;

      expect(selectDay?.numberOfMonths).to.equal(2);
    });

    it('should pass firstDayOfWeek to select-day', async () => {
      el.firstDayOfWeek = 0;
      await el.updateComplete;

      const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day');

      expect(selectDay).to.have.attribute('first-day-of-week', '0');
    });

    it('should pass locale to select-day', async () => {
      el.locale = 'nl';
      await el.updateComplete;

      const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day');

      expect(selectDay).to.have.attribute('locale', 'nl');
    });

    it('should pass min date to select-day', async () => {
      const minDate = new Date(2023, 0, 1);

      el.min = minDate;
      await el.updateComplete;

      const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day');

      expect(selectDay).to.have.attribute('min', minDate.toISOString());
    });

    it('should pass max date to select-day', async () => {
      const maxDate = new Date(2023, 11, 31);

      el.max = maxDate;
      await el.updateComplete;

      const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day');

      expect(selectDay).to.have.attribute('max', maxDate.toISOString());
    });
  });

  describe('date selection', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-calendar></sl-calendar>`);
    });

    it('should select a date when a day is clicked', () => {
      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')
        ?.renderRoot.querySelector<MonthView>('sl-month-view:not([inert])')
        ?.renderRoot.querySelector<HTMLElement>('button[part="day"]')
        ?.click();

      expect(el.selected).to.equalDate(new Date(2023, 2, 1));
    });

    it('should emit sl-change event when a date is selected', () => {
      let callCount = 0,
        selectedDate: Date | undefined;

      el.addEventListener('sl-change', (event: SlChangeEvent<Date>) => {
        callCount++;
        selectedDate = event.detail;
      });

      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')
        ?.renderRoot.querySelector<MonthView>('sl-month-view:not([inert])')
        ?.renderRoot.querySelector<HTMLElement>('button[part="day"]')
        ?.click();

      expect(callCount).to.equal(1);
      expect(selectedDate).to.equalDate(new Date(2023, 2, 1));
    });
  });

  describe('range highlighting in selectors', () => {
    it('should highlight the completed range in both month and year views', async () => {
      el = await fixture(
        html`<sl-calendar
          mode="range"
          number-of-months="2"
          .range=${[new Date(2027, 5, 8), new Date(2027, 6, 22)]}></sl-calendar>`
      );
      await vi.waitFor(() => expect(el.visibleMonthCount).to.equal(2));
      el.view = 'month';
      await el.updateComplete;

      const months = el.renderRoot.querySelector<SelectMonth>('sl-select-month')!;
      await months.updateComplete;

      expect(
        Array.from(months.renderRoot.querySelectorAll('button.selected'), button =>
          button.getAttribute('aria-label')
        )
      ).to.deep.equal(['June 2027', 'July 2027']);

      el.view = 'year';
      await el.updateComplete;

      const years = el.renderRoot.querySelector<SelectYear>('sl-select-year')!;
      await years.updateComplete;

      expect(
        Array.from(years.renderRoot.querySelectorAll('button.selected'), button =>
          button.textContent?.trim()
        )
      ).to.deep.equal(['2027']);
    });

    it('should ignore a stale range in single selection mode', async () => {
      el = await fixture(
        html`<sl-calendar
          .selected=${new Date(2027, 8, 10)}
          .range=${[new Date(2027, 5, 8), new Date(2027, 6, 22)]}></sl-calendar>`
      );
      el.view = 'month';
      await el.updateComplete;

      const months = el.renderRoot.querySelector<SelectMonth>('sl-select-month')!;
      await months.updateComplete;

      expect(
        Array.from(months.renderRoot.querySelectorAll('button.selected'), button =>
          button.textContent?.trim()
        )
      ).to.deep.equal(['September']);
    });

    it('should ignore a stale single selection when the range mode has no completed range', async () => {
      el = await fixture(
        html`<sl-calendar mode="range" .selected=${new Date(2027, 8, 10)}></sl-calendar>`
      );
      el.view = 'month';
      await el.updateComplete;

      const months = el.renderRoot.querySelector<SelectMonth>('sl-select-month')!;
      await months.updateComplete;

      expect(months.renderRoot.querySelectorAll('button.selected')).to.have.lengthOf(0);

      el.view = 'year';
      await el.updateComplete;

      const years = el.renderRoot.querySelector<SelectYear>('sl-select-year')!;
      await years.updateComplete;

      expect(years.renderRoot.querySelectorAll('button.selected')).to.have.lengthOf(0);
    });
  });

  describe('header alignment', () => {
    it('should keep the range calendar height when changing between day, month and year views', async () => {
      el = await fixture(html` <sl-calendar mode="range" number-of-months="2"></sl-calendar> `);

      for (const view of ['day', 'month', 'year'] as const) {
        el.view = view;
        await el.updateComplete;

        const selector = el.renderRoot.querySelector<SelectDay | SelectMonth | SelectYear>(
          `sl-select-${view}`
        )!;
        await selector.updateComplete;
        const header = selector.renderRoot.querySelector('header')!;

        await vi.waitFor(() => {
          expect(header.getBoundingClientRect().height).to.equal(44);
          expect(el.getBoundingClientRect().height).to.equal(282);
        });
      }
    });

    it('should keep header controls aligned across views with 1 months', async () => {
      el = await fixture(html` <sl-calendar locale="en-GB" number-of-months="1"></sl-calendar> `);
      await document.fonts.ready;
      const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day')!;
      await vi.waitFor(() =>
        expect(selectDay.style.getPropertyValue('--_header-inline-size')).not.to.equal('')
      );
      let initialWidth: number | undefined,
        initialArrows:
          | Array<{
              left: number;
              top: number;
            }>
          | undefined;
      const checkViewAlignment = async (view: 'day' | 'month' | 'year'): Promise<void> => {
        el.view = view;
        await el.updateComplete;
        const selector = el.renderRoot.querySelector<SelectDay | SelectMonth | SelectYear>(
          `sl-select-${view}`
        )!;
        await selector.updateComplete;
        await Promise.all(
          Array.from(selector.renderRoot.querySelectorAll<LitElement>('header sl-button')).map(
            button => button.updateComplete
          )
        );
        // Icon-only buttons finish sizing in their first animation frame.
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
        const calendarBounds = el.getBoundingClientRect(),
          header = selector.renderRoot.querySelector('header')!,
          controls = header.querySelector('.month-year-controls') ?? header.firstElementChild!,
          arrows = header.querySelector('.arrows')!.getBoundingClientRect(),
          buttons = Array.from(header.querySelectorAll('.arrows sl-button')).map(button => {
            const { left, top } = button.getBoundingClientRect();
            return { left, top };
          });

        initialWidth ??= calendarBounds.width;

        expect(calendarBounds.width).to.equal(initialWidth);
        expect(controls.getBoundingClientRect().left - calendarBounds.left).to.equal(4);
        expect(calendarBounds.right - arrows.right).to.equal(2);
        expect(arrows.top - calendarBounds.top).to.equal(2);

        initialArrows ??= buttons;

        expect(buttons).to.deep.equal(initialArrows);
      };
      await checkViewAlignment('day');
      await checkViewAlignment('month');
      await checkViewAlignment('year');
      await checkViewAlignment('day');
    });

    it('should keep header controls aligned across views with 2 months', async () => {
      el = await fixture(html` <sl-calendar locale="en-GB" number-of-months="2"></sl-calendar> `);
      await document.fonts.ready;
      const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day')!;
      await vi.waitFor(() =>
        expect(selectDay.style.getPropertyValue('--_header-inline-size')).not.to.equal('')
      );
      let initialWidth: number | undefined,
        initialArrows:
          | Array<{
              left: number;
              top: number;
            }>
          | undefined;
      const checkViewAlignment = async (view: 'day' | 'month' | 'year'): Promise<void> => {
        el.view = view;
        await el.updateComplete;
        const selector = el.renderRoot.querySelector<SelectDay | SelectMonth | SelectYear>(
          `sl-select-${view}`
        )!;
        await selector.updateComplete;
        await Promise.all(
          Array.from(selector.renderRoot.querySelectorAll<LitElement>('header sl-button')).map(
            button => button.updateComplete
          )
        );
        // Icon-only buttons finish sizing in their first animation frame.
        await new Promise(requestAnimationFrame);
        await new Promise(requestAnimationFrame);
        const calendarBounds = el.getBoundingClientRect(),
          header = selector.renderRoot.querySelector('header')!,
          controls = header.querySelector('.month-year-controls') ?? header.firstElementChild!,
          arrows = header.querySelector('.arrows')!.getBoundingClientRect(),
          buttons = Array.from(header.querySelectorAll('.arrows sl-button')).map(button => {
            const { left, top } = button.getBoundingClientRect();
            return { left, top };
          });
        initialWidth ??= calendarBounds.width;

        expect(calendarBounds.width).to.equal(initialWidth);
        expect(controls.getBoundingClientRect().left - calendarBounds.left).to.equal(4);
        expect(calendarBounds.right - arrows.right).to.equal(2);
        expect(arrows.top - calendarBounds.top).to.equal(2);

        initialArrows ??= buttons;

        expect(buttons).to.deep.equal(initialArrows);
      };
      await checkViewAlignment('day');
      await checkViewAlignment('month');
      await checkViewAlignment('year');
      await checkViewAlignment('day');
    });
  });

  describe('responsive year selection', () => {
    it('should show 20 years when both months are visible', async () => {
      el = await fixture(html`<sl-calendar mode="range" number-of-months="2"></sl-calendar>`);
      await vi.waitFor(() => expect(el.visibleMonthCount).to.equal(2));
      el.view = 'year';
      await el.updateComplete;

      const years = el.renderRoot.querySelector<SelectYear>('sl-select-year')!;
      await years.updateComplete;

      expect(years.years).to.have.lengthOf(20);
      expect(years.renderRoot.querySelectorAll('tbody tr')).to.have.lengthOf(4);
      expect(years.renderRoot.querySelector('tbody tr')!.children).to.have.lengthOf(5);
    });

    it('should use 12 years when the two-month layout collapses and expand again on resize', async () => {
      const container = await fixture<HTMLDivElement>(html`
        <div style="inline-size: 300px">
          <sl-calendar mode="range" number-of-months="2"></sl-calendar>
        </div>
      `);
      el = container.querySelector<Calendar>('sl-calendar')!;
      await el.updateComplete;
      el.view = 'year';
      await el.updateComplete;

      const years = el.renderRoot.querySelector<SelectYear>('sl-select-year')!;
      await years.updateComplete;

      expect(years.years).to.have.lengthOf(12);
      expect(years.renderRoot.querySelector('tbody tr')!.children).to.have.lengthOf(3);

      container.style.inlineSize = '700px';
      await vi.waitFor(() => {
        expect(years.years).to.have.lengthOf(20);
        expect(years.renderRoot.querySelector('tbody tr')!.children).to.have.lengthOf(5);
      });

      container.style.inlineSize = '300px';
      await vi.waitFor(() => {
        expect(years.years).to.have.lengthOf(12);
        expect(years.renderRoot.querySelector('tbody tr')!.children).to.have.lengthOf(3);
      });
    });

    it('should show 12 years when max prevents a second visible month', async () => {
      el = await fixture(html`
        <sl-calendar
          mode="range"
          number-of-months="2"
          .month=${new Date(2023, 2, 1)}
          .max=${new Date(2023, 2, 31)}></sl-calendar>
      `);
      await el.updateComplete;
      el.view = 'year';
      await el.updateComplete;

      const years = el.renderRoot.querySelector<SelectYear>('sl-select-year')!;
      await years.updateComplete;

      expect(years.years).to.have.lengthOf(12);
    });
  });

  describe('responsive month selection', () => {
    it('should show two complete month grids when both day calendars are visible', async () => {
      el = await fixture(html`<sl-calendar mode="range" number-of-months="2"></sl-calendar>`);
      await vi.waitFor(() => expect(el.visibleMonthCount).to.equal(2));
      el.view = 'month';
      await el.updateComplete;

      const months = el.renderRoot.querySelector<SelectMonth>('sl-select-month')!;
      await months.updateComplete;

      expect(months.months).to.have.lengthOf(24);
      expect(months.renderRoot.querySelectorAll('table')).to.have.lengthOf(2);
    });

    it('should switch between 12 and 24 months when resizing the calendar', async () => {
      const container = await fixture<HTMLDivElement>(html`
        <div style="inline-size: 300px">
          <sl-calendar mode="range" number-of-months="2"></sl-calendar>
        </div>
      `);
      el = container.querySelector<Calendar>('sl-calendar')!;
      await el.updateComplete;
      el.view = 'month';
      await el.updateComplete;

      const months = el.renderRoot.querySelector<SelectMonth>('sl-select-month')!;
      await months.updateComplete;

      expect(months.months).to.have.lengthOf(12);

      container.style.inlineSize = '700px';
      await vi.waitFor(() => expect(months.months).to.have.lengthOf(24));
      container.style.inlineSize = '300px';
      await vi.waitFor(() => expect(months.months).to.have.lengthOf(12));
    });

    it('should navigate to the selected month in the second panel without choosing a range date', async () => {
      el = await fixture(
        html`<sl-calendar
          mode="range"
          number-of-months="2"
          .month=${new Date(2025, 8, 1)}></sl-calendar>`
      );
      await vi.waitFor(() => expect(el.visibleMonthCount).to.equal(2));
      el.view = 'month';
      await el.updateComplete;

      const months = el.renderRoot.querySelector<SelectMonth>('sl-select-month')!;
      await months.updateComplete;
      months.buttons[17].click();
      await el.updateComplete;

      expect(el.month).to.equalDate(new Date(2026, 5, 1));
      expect(el.view).to.equal('day');
      expect(el.range).to.be.undefined;
    });
  });

  describe('small screens', () => {
    afterEach(async () => {
      await page.viewport(1024, 768);
    });

    it('should show a complete single month at 320px without week numbers', async () => {
      await page.viewport(320, 768);

      const container = await fixture<HTMLDivElement>(html`
          <div style="box-sizing: border-box; padding: 16px;">
            <sl-calendar
              .month=${new Date(2023, 8, 15)}
              mode="range"
              number-of-months="2"></sl-calendar>
          </div>
        `),
        calendar = container.querySelector('sl-calendar')!,
        selectDay = calendar.renderRoot.querySelector<SelectDay>('sl-select-day')!;

      await new Promise(resolve => setTimeout(resolve, 100));
      await selectDay.updateComplete;

      const months = Array.from(
          selectDay.renderRoot.querySelectorAll<MonthView>('sl-month-view:not([inert])')
        ),
        containerBounds = container.getBoundingClientRect(),
        scrollerBounds = selectDay.scroller!.getBoundingClientRect();

      expect(selectDay.visibleMonthCount).to.equal(1);
      expect(months).to.have.lengthOf(1);
      expect(selectDay.renderRoot.querySelector('.following-month-label')).not.to.exist;
      expect(calendar.getBoundingClientRect().right).to.be.at.most(containerBounds.right - 16);
      expect(document.documentElement.scrollWidth).to.be.at.most(320);

      const dateBounds = Array.from(months[0].renderRoot.querySelectorAll('button'), button =>
        button.getBoundingClientRect()
      );

      expect(dateBounds.every(bounds => bounds.left >= scrollerBounds.left - 1)).to.be.true;
      expect(dateBounds.every(bounds => bounds.right <= scrollerBounds.right + 1)).to.be.true;

      const controlBounds = Array.from(
        selectDay.renderRoot.querySelectorAll('header sl-button'),
        control => control.getBoundingClientRect()
      );

      expect(controlBounds.every(bounds => bounds.left >= containerBounds.left + 16)).to.be.true;
      expect(controlBounds.every(bounds => bounds.right <= containerBounds.right - 16)).to.be.true;

      await page.viewport(1024, 768);
      await vi.waitFor(() => expect(selectDay.visibleMonthCount).to.equal(2));
    });

    it('should show a complete single month at 320px with week numbers', async () => {
      await page.viewport(320, 768);
      const container = await fixture<HTMLDivElement>(html`
          <div style="box-sizing: border-box; padding: 16px;">
            <sl-calendar
              .month=${new Date(2023, 8, 15)}
              mode="range"
              number-of-months="2"
              show-week-numbers></sl-calendar>
          </div>
        `),
        calendar = container.querySelector('sl-calendar')!,
        selectDay = calendar.renderRoot.querySelector<SelectDay>('sl-select-day')!;
      await new Promise(resolve => setTimeout(resolve, 100));
      await selectDay.updateComplete;
      const months = Array.from(
          selectDay.renderRoot.querySelectorAll<MonthView>('sl-month-view:not([inert])')
        ),
        containerBounds = container.getBoundingClientRect(),
        scrollerBounds = selectDay.scroller!.getBoundingClientRect();

      expect(selectDay.visibleMonthCount).to.equal(1);
      expect(months).to.have.lengthOf(1);
      expect(selectDay.renderRoot.querySelector('.following-month-label')).not.to.exist;
      expect(calendar.getBoundingClientRect().right).to.be.at.most(containerBounds.right - 16);
      expect(document.documentElement.scrollWidth).to.be.at.most(320);

      const dateBounds = Array.from(months[0].renderRoot.querySelectorAll('button'), button =>
        button.getBoundingClientRect()
      );

      expect(dateBounds.every(bounds => bounds.left >= scrollerBounds.left - 1)).to.be.true;
      expect(dateBounds.every(bounds => bounds.right <= scrollerBounds.right + 1)).to.be.true;

      const controlBounds = Array.from(
        selectDay.renderRoot.querySelectorAll('header sl-button'),
        control => control.getBoundingClientRect()
      );

      expect(controlBounds.every(bounds => bounds.left >= containerBounds.left + 16)).to.be.true;
      expect(controlBounds.every(bounds => bounds.right <= containerBounds.right - 16)).to.be.true;

      await page.viewport(1024, 768);
      await vi.waitFor(() => expect(selectDay.visibleMonthCount).to.equal(2));
    });
  });

  describe('range selection', () => {
    let selectDay: SelectDay, monthView: MonthView;

    const getDayButton = (date: Date): HTMLButtonElement | null =>
      monthView.renderRoot.querySelector(`td[data-date="${date.toISOString()}"] button`);

    beforeEach(async () => {
      el = await fixture(html`<sl-calendar mode="range"></sl-calendar>`);
      selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day')!;
      monthView = selectDay.renderRoot.querySelector<MonthView>('sl-month-view:not([inert])')!;
    });

    it('should clear a declarative range when its attribute is removed', async () => {
      el.setAttribute('range', '2023-03-17,2023-03-22');
      await el.updateComplete;

      expect(el.range).to.have.lengthOf(2);

      el.removeAttribute('range');
      await el.updateComplete;
      await selectDay.updateComplete;
      await monthView.updateComplete;

      expect(el.range).to.be.undefined;
      expect(el.rangeStart).to.be.undefined;
      expect(monthView.renderRoot.querySelector('button[aria-pressed="true"]')).to.be.null;
    });

    it('should ignore incidental hover during keyboard range selection across months forwards', async () => {
      el.numberOfMonths = 2;
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 50));

      const months = Array.from(
          selectDay.renderRoot.querySelectorAll<MonthView>('sl-month-view:not([inert])')
        ),
        start = new Date(2023, 2, 31),
        end = new Date(2023, 3, 1),
        startMonth = months[0],
        endMonth = months[1],
        hoveredButton = endMonth.renderRoot.querySelector<HTMLButtonElement>(
          `td[data-date="${new Date(2023, 3, 15).toISOString()}"] button`
        )!;

      expect(months).to.have.lengthOf(2);

      startMonth.focus(start);
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;
      await selectDay.updateComplete;

      expect(el.rangeStart).to.equalDate(start);

      hoveredButton.dispatchEvent(new PointerEvent('pointerenter'));

      expect(selectDay.rangePreview).to.equalDate(start);

      await userEvent.keyboard('{ArrowRight}');
      await selectDay.updateComplete;
      await endMonth.updateComplete;

      expect(selectDay.rangePreview).to.equalDate(end);
      expect(endMonth.shadowRoot?.activeElement)
        .to.have.attribute('part')
        .that.contains('range-end');

      hoveredButton.dispatchEvent(new PointerEvent('pointerenter'));

      expect(selectDay.rangePreview).to.equalDate(end);

      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      expect(el.range?.[0]).to.equalDate(start);
      expect(el.range?.[1]).to.equalDate(end);
    });

    it('should ignore incidental hover during keyboard range selection across months backwards', async () => {
      el.numberOfMonths = 2;
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 50));
      const months = Array.from(
          selectDay.renderRoot.querySelectorAll<MonthView>('sl-month-view:not([inert])')
        ),
        start = new Date(2023, 3, 1),
        end = new Date(2023, 2, 31),
        startMonth = months[1],
        endMonth = months[0],
        hoveredButton = endMonth.renderRoot.querySelector<HTMLButtonElement>(
          `td[data-date="${new Date(2023, 2, 15).toISOString()}"] button`
        )!;

      expect(months).to.have.lengthOf(2);

      startMonth.focus(start);
      await userEvent.keyboard(' ');
      await el.updateComplete;
      await selectDay.updateComplete;

      expect(el.rangeStart).to.equalDate(start);

      hoveredButton.dispatchEvent(new PointerEvent('pointerenter'));

      expect(selectDay.rangePreview).to.equalDate(start);

      await userEvent.keyboard('{ArrowLeft}');
      await selectDay.updateComplete;
      await endMonth.updateComplete;

      expect(selectDay.rangePreview).to.equalDate(end);
      expect(endMonth.shadowRoot?.activeElement)
        .to.have.attribute('part')
        .that.contains('range-start');

      hoveredButton.dispatchEvent(new PointerEvent('pointerenter'));

      expect(selectDay.rangePreview).to.equalDate(end);

      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      expect(el.range?.[0]).to.equalDate(end);
      expect(el.range?.[1]).to.equalDate(start);
    });

    it('should give a moving pointer priority over keyboard focus when previewing', async () => {
      const start = new Date(2023, 2, 17),
        hovered = new Date(2023, 2, 22);

      monthView.focus(start);
      await userEvent.keyboard('{Enter}{ArrowRight}');

      expect(selectDay.rangePreview).to.equalDate(new Date(2023, 2, 18));

      await userEvent.hover(getDayButton(hovered)!);

      expect(selectDay.rangePreview).to.equalDate(hovered);
    });

    it('should clear a keyboard preview when focus leaves the calendar and keep the start date', async () => {
      const start = new Date(2023, 2, 17),
        previewed = new Date(2023, 2, 18);

      monthView.focus(start);
      await userEvent.keyboard('{Enter}{ArrowRight}');

      expect(selectDay.rangePreview).to.equalDate(previewed);

      getDayButton(previewed)!.blur();

      expect(selectDay.rangePreview).to.be.undefined;
      expect(el.rangeStart).to.equalDate(start);
    });

    it('should clear a pointer preview when focus leaves the calendar and keep the start date', async () => {
      const start = new Date(2023, 2, 17),
        hovered = new Date(2023, 2, 22);

      await userEvent.click(getDayButton(start)!);
      await userEvent.hover(getDayButton(hovered)!);

      expect(selectDay.rangePreview).to.equalDate(hovered);

      getDayButton(start)!.blur();

      expect(selectDay.rangePreview).to.be.undefined;
      expect(el.rangeStart).to.equalDate(start);
    });

    it('should allow pointer previews for a new range after completing a keyboard range', async () => {
      const start = getDayButton(new Date(2023, 2, 17))!,
        hovered = getDayButton(new Date(2023, 2, 22))!;

      start.focus();
      await userEvent.keyboard('{Enter}{ArrowRight}{Enter}');
      await el.updateComplete;
      await selectDay.updateComplete;

      expect(el.range).to.have.lengthOf(2);

      await userEvent.click(start);
      await el.updateComplete;
      await selectDay.updateComplete;
      await monthView.updateComplete;
      await userEvent.hover(hovered);
      await selectDay.updateComplete;

      expect(selectDay.keyboardRangeSelection).to.be.false;
      expect(selectDay.rangePreview).to.equalDate(new Date(2023, 2, 22));
    });

    it('should use range mode when set through the attribute', () => {
      expect(el.mode).to.equal('range');
      expect(el.range).to.be.undefined;
    });

    it('should show the start month when the range is updated', async () => {
      el.range = [new Date(2024, 5, 22), new Date(2024, 5, 17)];
      await el.updateComplete;

      expect(el.month).to.equalDate(new Date(2024, 5, 17));
    });

    it('should show the start month when switching to range mode', async () => {
      el.mode = 'single';
      await el.updateComplete;

      el.range = [new Date(2024, 5, 22), new Date(2024, 5, 17)];
      await el.updateComplete;

      expect(el.month).to.equalDate(new Date(2023, 2, 14));

      el.mode = 'range';
      await el.updateComplete;

      expect(el.month).to.equalDate(new Date(2024, 5, 17));
    });

    it('should show the selected month when switching back to single mode', async () => {
      const selected = new Date(2023, 2, 17);

      el.mode = 'single';
      el.selected = selected;
      await el.updateComplete;

      el.range = [new Date(2024, 5, 17), new Date(2024, 5, 22)];
      el.mode = 'range';
      await el.updateComplete;

      expect(el.month).to.equalDate(new Date(2024, 5, 17));

      el.mode = 'single';
      await el.updateComplete;

      expect(el.month).to.equalDate(selected);
    });

    it('should preserve endpoint focus after completing a range with Enter', async () => {
      const start = new Date(2023, 2, 17),
        end = new Date(2023, 2, 18);

      monthView.focus(start);
      await userEvent.keyboard('{Enter}{ArrowRight}');

      const endpoint = monthView.shadowRoot?.activeElement as HTMLButtonElement | null;

      expect(endpoint).to.equal(getDayButton(end));

      await userEvent.keyboard('{Enter}');
      await el.updateComplete;
      await selectDay.updateComplete;
      await monthView.updateComplete;

      expect(el.range?.[0]).to.equalDate(start);
      expect(el.range?.[1]).to.equalDate(end);
      expect(monthView.shadowRoot?.activeElement).to.equal(endpoint);
    });

    it('should preserve endpoint focus after completing a range with Space', async () => {
      const start = new Date(2023, 2, 17),
        end = new Date(2023, 2, 18);
      monthView.focus(start);
      await userEvent.keyboard('{Enter}{ArrowRight}');
      const endpoint = monthView.shadowRoot?.activeElement as HTMLButtonElement | null;

      expect(endpoint).to.equal(getDayButton(end));

      await userEvent.keyboard(' ');
      await el.updateComplete;
      await selectDay.updateComplete;
      await monthView.updateComplete;

      expect(el.range?.[0]).to.equalDate(start);
      expect(el.range?.[1]).to.equalDate(end);
      expect(monthView.shadowRoot?.activeElement).to.equal(endpoint);
    });

    it('should wait for a second date before changing the range', async () => {
      let callCount = 0;
      el.addEventListener('sl-change', () => callCount++);

      getDayButton(new Date(2023, 2, 17))?.click();
      await el.updateComplete;

      expect(el.rangeStart).to.equalDate(new Date(2023, 2, 17));
      expect(el.range).to.be.undefined;
      expect(callCount).to.equal(0);
    });

    it('should clear a completed range when starting a new one', async () => {
      el.range = [new Date(2023, 2, 10), new Date(2023, 2, 12)];
      await el.updateComplete;

      getDayButton(new Date(2023, 2, 17))?.click();
      await el.updateComplete;

      expect(el.range).to.be.undefined;
      expect(el.rangeStart).to.equalDate(new Date(2023, 2, 17));
    });

    it('should cancel an unfinished selection when the range is set externally', async () => {
      getDayButton(new Date(2023, 2, 17))?.click();
      await el.updateComplete;

      el.range = [new Date(2023, 2, 20), new Date(2023, 2, 22)];
      await el.updateComplete;

      expect(el.rangeStart).to.be.undefined;
      expect(selectDay.rangeStart).to.be.undefined;
      expect(el.range?.[0]).to.equalDate(new Date(2023, 2, 20));
      expect(el.range?.[1]).to.equalDate(new Date(2023, 2, 22));
    });

    it('should cancel an unfinished selection when the range is cleared externally', async () => {
      getDayButton(new Date(2023, 2, 17))?.click();
      await el.updateComplete;

      el.range = [];
      await el.updateComplete;

      expect(el.rangeStart).to.be.undefined;
      expect(selectDay.rangeStart).to.be.undefined;
      expect(el.range).to.be.empty;
    });

    it('should keep the first visible month when selecting a range across two months', async () => {
      el.numberOfMonths = 2;
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 50));

      const visibleMonths = Array.from(
          selectDay.renderRoot.querySelectorAll<MonthView>('sl-month-view:not([inert])')
        ),
        april = visibleMonths[1],
        aprilDate = new Date(2023, 3, 3),
        aprilButton = april.renderRoot.querySelector<HTMLButtonElement>(
          `td[data-date="${aprilDate.toISOString()}"] button`
        );

      aprilButton?.click();
      await el.updateComplete;

      expect(el.rangeStart).to.equalDate(aprilDate);
      expect(el.month).to.equalDate(new Date(2023, 2, 14));
      expect(selectDay.month).to.equalDate(new Date(2023, 2, 14));
    });

    it('should complete a range in the second visible month', async () => {
      el.numberOfMonths = 2;
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 50));

      const start = new Date(2023, 2, 26),
        end = new Date(2023, 3, 5),
        visibleMonths = Array.from(
          selectDay.renderRoot.querySelectorAll<MonthView>('sl-month-view:not([inert])')
        ),
        endButton = visibleMonths[1].renderRoot.querySelector<HTMLButtonElement>(
          `td[data-date="${end.toISOString()}"] button`
        );

      monthView = visibleMonths[0];
      getDayButton(start)?.click();
      await el.updateComplete;
      endButton?.click();
      await el.updateComplete;

      expect(el.range?.[0]).to.equalDate(start);
      expect(el.range?.[1]).to.equalDate(end);
      expect(el.rangeStart).to.be.undefined;
    });

    it('should remain on the navigated month after selecting a new range start', async () => {
      el.range = [new Date(2025, 8, 10), new Date(2025, 8, 15)];
      await el.updateComplete;

      const novemberDate = new Date(2025, 10, 12);
      selectDay.month = novemberDate;
      await selectDay.updateComplete;

      monthView = selectDay.renderRoot.querySelector<MonthView>('sl-month-view:not([inert])')!;
      getDayButton(novemberDate)?.click();
      await el.updateComplete;
      await selectDay.updateComplete;

      expect(el.rangeStart).to.equalDate(novemberDate);
      expect(el.month).to.equalDate(novemberDate);
      expect(selectDay.month).to.equalDate(novemberDate);
    });

    it('should remain on the navigated month after the range is cleared externally', async () => {
      el.range = [new Date(2025, 8, 10), new Date(2025, 8, 15)];
      await el.updateComplete;

      el.range = [];
      await el.updateComplete;

      const novemberDate = new Date(2025, 10, 12);
      selectDay.month = novemberDate;
      await selectDay.updateComplete;

      monthView = selectDay.renderRoot.querySelector<MonthView>('sl-month-view:not([inert])')!;
      getDayButton(novemberDate)?.click();
      await el.updateComplete;
      await selectDay.updateComplete;

      expect(el.rangeStart).to.equalDate(novemberDate);
      expect(el.month).to.equalDate(novemberDate);
      expect(selectDay.month).to.equalDate(novemberDate);
    });

    it('should select and emit a chronological range regardless of click order', async () => {
      let selectedRange: Date[] | undefined;
      el.addEventListener('sl-change', (event: SlChangeEvent<Date | Date[]>) => {
        selectedRange = Array.isArray(event.detail) ? event.detail : undefined;
      });

      getDayButton(new Date(2023, 2, 22))?.click();
      await el.updateComplete;
      getDayButton(new Date(2023, 2, 17))?.click();
      await el.updateComplete;

      expect(el.range).to.have.lengthOf(2);
      expect(el.range?.[0]).to.equalDate(new Date(2023, 2, 17));
      expect(el.range?.[1]).to.equalDate(new Date(2023, 2, 22));
      expect(selectedRange?.[0]).to.equalDate(new Date(2023, 2, 17));
      expect(selectedRange?.[1]).to.equalDate(new Date(2023, 2, 22));
      expect(el.rangeStart).to.be.undefined;
    });

    it('should remain on the month containing the second selected date', async () => {
      const start = new Date(2023, 2, 31),
        end = new Date(2023, 3, 2);

      getDayButton(start)?.click();
      await el.updateComplete;
      getDayButton(end)?.click();
      await el.updateComplete;
      await selectDay.updateComplete;
      await new Promise(resolve => requestAnimationFrame(resolve));

      expect(el.month).to.equalDate(end);
      expect(selectDay.month.getFullYear()).to.equal(end.getFullYear());
      expect(selectDay.month.getMonth()).to.equal(end.getMonth());

      const activeButton = selectDay.renderRoot.querySelector<MonthView>(
          'sl-month-view:not([inert])'
        )?.shadowRoot?.activeElement as HTMLButtonElement | null,
        activeCell = activeButton?.closest<HTMLElement>('td[data-date]');

      expect(activeCell?.dataset.date).to.equal(end.toISOString());
    });

    it('should announce both steps of the range selection', async () => {
      await waitForAnnouncement();

      const ariaNotify = spy(Document.prototype, 'ariaNotify');

      getDayButton(new Date(2023, 2, 17))?.click();
      await el.updateComplete;
      getDayButton(new Date(2023, 2, 22))?.click();
      await el.updateComplete;
      await waitForAnnouncement();
      ariaNotify.restore();

      const messages = ariaNotify.getCalls().map(call => call.args[0]);

      expect(messages).to.have.lengthOf(2);
      expect(messages[0]).to.contain('selected. Select second date.');
      expect(messages[1]).to.contain('You selected range from');
      expect(messages[1]).to.contain('to');
    });

    it('should allow a one-day range', async () => {
      const date = new Date(2023, 2, 17);

      getDayButton(date)?.click();
      await el.updateComplete;
      getDayButton(date)?.click();
      await el.updateComplete;

      expect(el.range).to.have.lengthOf(2);
      expect(el.range?.[0]).to.equalDate(date);
      expect(el.range?.[1]).to.equalDate(date);
    });

    it('should set range to undefined when selection is aborted with Escape', async () => {
      const button = getDayButton(new Date(2023, 2, 17));

      button?.click();
      await el.updateComplete;
      button?.dispatchEvent(
        new KeyboardEvent('keydown', {
          bubbles: true,
          composed: true,
          key: 'Escape'
        })
      );
      await el.updateComplete;

      expect(el.rangeStart).to.be.undefined;
      expect(el.range).to.be.undefined;
    });

    it('should describe only the start and end buttons of a completed range', async () => {
      el.range = [new Date(2023, 2, 22), new Date(2023, 2, 17)];
      await el.updateComplete;
      await selectDay.updateComplete;
      await monthView.updateComplete;

      const start = getDayButton(new Date(2023, 2, 17)),
        middle = getDayButton(new Date(2023, 2, 18)),
        end = getDayButton(new Date(2023, 2, 22)),
        startDescription = monthView.renderRoot.querySelector('#range-start-description'),
        endDescription = monthView.renderRoot.querySelector('#range-end-description');

      expect(start?.ariaDescribedByElements).to.include(startDescription);
      expect(middle?.ariaDescribedByElements ?? []).to.be.empty;
      expect(end?.ariaDescribedByElements).to.include(endDescription);
    });
  });

  describe('mode switching', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-calendar></sl-calendar>`);
    });

    it('should switch to month mode when month toggle is clicked', async () => {
      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')
        ?.renderRoot.querySelector<HTMLElement>('.current-month')
        ?.click();
      await el.updateComplete;

      expect(el.view).to.equal('month');
      expect(el.renderRoot.querySelector('sl-select-month')).to.exist;
    });

    it('should switch to year mode when year toggle is clicked', async () => {
      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')
        ?.renderRoot.querySelector<HTMLElement>('.current-year')
        ?.click();
      await el.updateComplete;

      expect(el.view).to.equal('year');
      expect(el.renderRoot.querySelector('sl-select-year')).to.exist;
    });

    it('should hide select-day when in month mode', async () => {
      const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day');

      selectDay?.renderRoot.querySelector<HTMLElement>('.current-month')?.click();
      await el.updateComplete;

      expect(selectDay).to.have.attribute('aria-hidden', 'true');
      expect(selectDay).to.have.attribute('inert');
    });

    it('should hide select-day when in year mode', async () => {
      const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day');

      selectDay?.renderRoot.querySelector<HTMLElement>('.current-year')?.click();
      await el.updateComplete;

      expect(selectDay).to.have.attribute('aria-hidden', 'true');
      expect(selectDay).to.have.attribute('inert');
    });

    it('should return to day mode when a month is selected', async () => {
      // Switch to month mode
      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')
        ?.renderRoot.querySelector<HTMLElement>('.current-month')
        ?.click();
      await el.updateComplete;

      // Select a month
      el.renderRoot
        .querySelector<SelectMonth>('sl-select-month')
        ?.renderRoot.querySelector<HTMLElement>('button')
        ?.click();
      await el.updateComplete;

      expect(el.view).to.equal('day');
    });

    it('should update month when a month is selected', async () => {
      el.month = new Date(2023, 0, 15);
      await el.updateComplete;

      // Switch to month mode
      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')
        ?.renderRoot.querySelector<HTMLElement>('.current-month')
        ?.click();
      await el.updateComplete;

      // Select June (6th button = index 5)
      const monthButtons = Array.from(
        el.renderRoot
          .querySelector<SelectMonth>('sl-select-month')
          ?.renderRoot.querySelectorAll('button') ?? []
      );
      monthButtons.at(5)?.click();
      await el.updateComplete;

      expect(el.month?.getMonth()).to.equal(5);
      expect(el.month?.getDate()).to.equal(15); // Should preserve day
    });

    it('should keep February visible when changing from a leap year to a non-leap year', async () => {
      const selected = new Date(2024, 1, 29),
        onChange = vi.fn<(event: Event) => void>();

      el = await fixture(
        html`<sl-calendar .selected=${selected} @sl-change=${onChange}></sl-calendar>`
      );
      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')!
        .renderRoot.querySelector<HTMLElement>('.current-year')!
        .click();
      await el.updateComplete;

      const buttons = el.renderRoot
        .querySelector<SelectYear>('sl-select-year')!
        .renderRoot.querySelectorAll<HTMLButtonElement>('button');

      Array.from(buttons)
        .find(button => button.textContent?.trim() === '2025')!
        .click();
      await el.updateComplete;

      expect(el.month).to.equalDate(new Date(2025, 1, 28));
      expect(el.selected).to.equalDate(selected);
      expect(onChange).not.toHaveBeenCalled();
    });

    it('should return to day mode when a year is selected', async () => {
      // Switch to year mode
      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')
        ?.renderRoot.querySelector<HTMLElement>('.current-year')
        ?.click();
      await el.updateComplete;

      // Select a year
      el.renderRoot
        .querySelector<SelectYear>('sl-select-year')
        ?.renderRoot.querySelector<HTMLElement>('button')
        ?.click();
      await el.updateComplete;

      expect(el.view).to.equal('day');
    });

    it('should update month year when a year is selected', async () => {
      el.month = new Date(2023, 5, 15);
      await el.updateComplete;

      // Switch to year mode
      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')
        ?.renderRoot.querySelector<HTMLElement>('.current-year')
        ?.click();
      await el.updateComplete;

      // Select 2025 (year range is 2018-2029, so 2025 is at index 7)
      const selectYear = el.renderRoot.querySelector<SelectYear>('sl-select-year'),
        yearButtons = selectYear?.renderRoot.querySelectorAll<HTMLElement>('button');
      yearButtons?.[7]?.click();
      await el.updateComplete;

      expect(el.month?.getFullYear()).to.equal(2025);
      expect(el.month?.getMonth()).to.equal(5); // Should preserve month
      expect(el.month?.getDate()).to.equal(15); // Should preserve day
    });

    it('should restore previous mode when returning from year selector', async () => {
      // Start in day mode, go to month mode
      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')
        ?.renderRoot.querySelector<HTMLElement>('.current-month')
        ?.click();
      await el.updateComplete;

      // From month mode, go to year mode
      el.renderRoot
        .querySelector<SelectMonth>('sl-select-month')
        ?.renderRoot.querySelector<HTMLElement>('.current-year')
        ?.click();
      await el.updateComplete;

      expect(el.view).to.equal('year');

      // Select a year - should return to month mode
      el.renderRoot
        .querySelector<SelectYear>('sl-select-year')
        ?.renderRoot.querySelector<HTMLElement>('button')
        ?.click();
      await el.updateComplete;

      expect(el.view).to.equal('month');
    });

    it('should focus select-month after returning from year selector to month mode', async () => {
      // Start in day mode, go to month mode
      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')
        ?.renderRoot.querySelector<HTMLElement>('.current-month')
        ?.click();
      await el.updateComplete;

      // From month mode, go to year mode
      el.renderRoot
        .querySelector<SelectMonth>('sl-select-month')
        ?.renderRoot.querySelector<HTMLElement>('.current-year')
        ?.click();
      await el.updateComplete;

      // Select a year - should return to month mode
      el.renderRoot
        .querySelector<SelectYear>('sl-select-year')
        ?.renderRoot.querySelector<HTMLElement>('button')
        ?.click();
      await el.updateComplete;

      await new Promise(resolve => requestAnimationFrame(resolve));

      const selectMonth = el.renderRoot.querySelector<SelectMonth>('sl-select-month');

      expect(selectMonth).to.exist;

      const firstSelectableMonth = selectMonth!.renderRoot.querySelector<HTMLButtonElement>(
        'table button:not(:disabled)'
      );

      expect(firstSelectableMonth).to.exist;

      expect(el.view).to.equal('month');
      expect(el.shadowRoot?.activeElement).to.match('sl-select-month');
      expect(selectMonth!.shadowRoot?.activeElement).to.equal(firstSelectableMonth);
    });

    it('should focus select-day after returning from month selector', async () => {
      // Switch to month mode
      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')
        ?.renderRoot.querySelector<HTMLElement>('.current-month')
        ?.click();
      await el.updateComplete;

      // Select a month
      el.renderRoot
        .querySelector<SelectMonth>('sl-select-month')
        ?.renderRoot.querySelector<HTMLElement>('button')
        ?.click();
      await el.updateComplete;

      // Wait for requestAnimationFrame
      await new Promise(resolve => requestAnimationFrame(resolve));

      expect(el.shadowRoot?.activeElement).to.match('sl-select-day');
    });

    it('should focus select-day after returning from year selector', async () => {
      // Switch to year mode
      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')
        ?.renderRoot.querySelector<HTMLElement>('.current-year')
        ?.click();
      await el.updateComplete;

      // Select a year
      el.renderRoot
        .querySelector<SelectYear>('sl-select-year')
        ?.renderRoot.querySelector<HTMLElement>('button')
        ?.click();
      await el.updateComplete;

      // Wait for requestAnimationFrame
      await new Promise(resolve => requestAnimationFrame(resolve));

      expect(el.shadowRoot?.activeElement).to.match('sl-select-day');
    });

    it('should focus select-month when switching to month mode', async () => {
      // Switch to month mode
      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')
        ?.renderRoot.querySelector<HTMLElement>('.current-month')
        ?.click();
      await el.updateComplete;

      // Wait for requestAnimationFrame
      await new Promise(resolve => requestAnimationFrame(resolve));

      expect(el.shadowRoot?.activeElement).to.match('sl-select-month');
    });

    it('should focus select-year when switching to year mode', async () => {
      // Switch to year mode
      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')
        ?.renderRoot.querySelector<HTMLElement>('.current-year')
        ?.click();
      await el.updateComplete;

      // Wait for requestAnimationFrame
      await new Promise(resolve => requestAnimationFrame(resolve));

      expect(el.shadowRoot?.activeElement).to.match('sl-select-year');
    });
  });

  describe('month selector properties', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-calendar></sl-calendar>`);

      // Switch to month mode
      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')
        ?.renderRoot.querySelector<HTMLElement>('.current-month')
        ?.click();
      await el.updateComplete;
    });

    it('should pass show-today to select-month as show-current', async () => {
      el.showToday = true;
      await el.updateComplete;

      const selectMonth = el.renderRoot.querySelector<SelectMonth>('sl-select-month');

      expect(selectMonth).to.have.attribute('show-current');
    });

    it('should pass selected date to select-month', async () => {
      const testDate = new Date(2023, 5, 15);

      el.selected = testDate;
      await el.updateComplete;

      const selectMonth = el.renderRoot.querySelector<SelectMonth>('sl-select-month');

      expect(selectMonth?.selected).to.equalDate(testDate);
    });

    it('should pass month to select-month', async () => {
      const testMonth = new Date(2023, 5, 15);

      el.month = testMonth;
      await el.updateComplete;

      const selectMonth = el.renderRoot.querySelector<SelectMonth>('sl-select-month');

      expect(selectMonth?.month).to.equalDate(testMonth);
    });

    it('should pass locale to select-month', async () => {
      el.locale = 'nl';
      await el.updateComplete;

      const selectMonth = el.renderRoot.querySelector<SelectMonth>('sl-select-month');

      expect(selectMonth).to.have.attribute('locale', 'nl');
    });

    it('should pass min to select-month', async () => {
      const minDate = new Date(2023, 0, 1);

      el.min = minDate;
      await el.updateComplete;

      const selectMonth = el.renderRoot.querySelector<SelectMonth>('sl-select-month');

      expect(selectMonth).to.have.attribute('min', minDate.toISOString());
    });

    it('should pass max to select-month', async () => {
      const maxDate = new Date(2023, 11, 31);

      el.max = maxDate;
      await el.updateComplete;

      const selectMonth = el.renderRoot.querySelector<SelectMonth>('sl-select-month');

      expect(selectMonth).to.have.attribute('max', maxDate.toISOString());
    });
  });

  describe('year selector properties', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-calendar></sl-calendar>`);

      // Switch to year mode
      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')
        ?.renderRoot.querySelector<HTMLElement>('.current-year')
        ?.click();
      await el.updateComplete;
    });

    it('should pass show-today to select-year as show-current', async () => {
      el.showToday = true;
      await el.updateComplete;

      const selectYear = el.renderRoot.querySelector<SelectYear>('sl-select-year');

      expect(selectYear).to.have.attribute('show-current');
    });

    it('should pass selected date to select-year', async () => {
      const testDate = new Date(2023, 5, 15);

      el.selected = testDate;
      await el.updateComplete;

      const selectYear = el.renderRoot.querySelector<SelectYear>('sl-select-year');

      expect(selectYear?.selected).to.equalDate(testDate);
    });

    it('should pass month as year to select-year', async () => {
      const testMonth = new Date(2023, 5, 15);

      el.month = testMonth;
      await el.updateComplete;

      const selectYear = el.renderRoot.querySelector<SelectYear>('sl-select-year');

      expect(selectYear?.year).to.equalDate(testMonth);
    });

    it('should pass min to select-year', async () => {
      const minDate = new Date(2023, 0, 1);

      el.min = minDate;
      await el.updateComplete;

      const selectYear = el.renderRoot.querySelector<SelectYear>('sl-select-year');

      expect(selectYear).to.have.attribute('min', minDate.toISOString());
    });

    it('should pass max to select-year', async () => {
      const maxDate = new Date(2025, 11, 31);

      el.max = maxDate;
      await el.updateComplete;

      const selectYear = el.renderRoot.querySelector<SelectYear>('sl-select-year');

      expect(selectYear).to.have.attribute('max', maxDate.toISOString());
    });
  });

  describe('helper text', () => {
    it('should keep the month table above the helper text', async () => {
      el = await fixture(html`
        <sl-calendar .month=${new Date(2023, 2, 14)} max="2023-12-31"></sl-calendar>
      `);
      el.view = 'month';
      await el.updateComplete;

      const selector = el.renderRoot.querySelector<SelectMonth>('sl-select-month')!;
      await selector.updateComplete;

      const table = selector.renderRoot.querySelector('table')!,
        helper = el.renderRoot.querySelector('.helper-text')!,
        tableBounds = table.getBoundingClientRect();

      expect(tableBounds.height).to.be.greaterThan(0);
      expect(tableBounds.bottom).to.be.at.most(selector.getBoundingClientRect().bottom);
      expect(tableBounds.bottom).to.be.at.most(helper.getBoundingClientRect().top);
    });

    it('should keep the year table above the helper text', async () => {
      el = await fixture(html`
        <sl-calendar .month=${new Date(2023, 2, 14)} max="2023-12-31"></sl-calendar>
      `);
      el.view = 'year';
      await el.updateComplete;

      const selector = el.renderRoot.querySelector<SelectYear>('sl-select-year')!;
      await selector.updateComplete;

      const table = selector.renderRoot.querySelector('table')!,
        helper = el.renderRoot.querySelector('.helper-text')!,
        tableBounds = table.getBoundingClientRect();

      expect(tableBounds.height).to.be.greaterThan(0);
      expect(tableBounds.bottom).to.be.at.most(selector.getBoundingClientRect().bottom);
      expect(tableBounds.bottom).to.be.at.most(helper.getBoundingClientRect().top);
    });

    it('should not render helper text when neither min nor max is set', async () => {
      el = await fixture(html`<sl-calendar locale="en-GB"></sl-calendar>`);

      expect(el.renderRoot.querySelector('.helper-text')).not.to.exist;
    });

    it('should render proper helper text when both min and max are set', async () => {
      el = await fixture(html`
        <sl-calendar
          locale="en-GB"
          min=${new Date(Date.UTC(2023, 0, 1)).toISOString()}
          max=${new Date(Date.UTC(2023, 11, 31)).toISOString()}></sl-calendar>
      `);

      const helperText = el.renderRoot.querySelector('.helper-text');

      expect(helperText).to.exist;
      expect(helperText).to.have.trimmed.text('Between 1 January and 31 December');
    });

    it('should render proper helper text when only min is set', async () => {
      el = await fixture(html`
        <sl-calendar
          locale="en-GB"
          min=${new Date(Date.UTC(2023, 0, 1)).toISOString()}></sl-calendar>
      `);

      const helperText = el.renderRoot.querySelector('.helper-text');

      expect(helperText).to.exist;
      expect(helperText).to.have.trimmed.text('No earlier than 01/01/2023');
    });

    it('should render proper helper text when only max is set', async () => {
      el = await fixture(html`
        <sl-calendar
          locale="en-GB"
          max=${new Date(Date.UTC(2023, 11, 31)).toISOString()}></sl-calendar>
      `);

      const helperText = el.renderRoot.querySelector('.helper-text');

      expect(helperText).to.exist;
      expect(helperText).to.have.trimmed.text('No later than 31/12/2023');
    });

    it('should use long month format without year in the helper text when min and max are within the same year', async () => {
      el = await fixture(html`
        <sl-calendar
          locale="en-GB"
          min=${new Date(Date.UTC(2023, 0, 15)).toISOString()}
          max=${new Date(Date.UTC(2023, 5, 20)).toISOString()}></sl-calendar>
      `);

      const helperText = el.renderRoot.querySelector('.helper-text');

      expect(helperText).to.exist;
      expect(helperText).to.have.trimmed.text('Between 15 January and 20 June');
    });

    it('should include the year in the helper text when min and max are in different years', async () => {
      el = await fixture(html`
        <sl-calendar
          locale="en-GB"
          min=${new Date(Date.UTC(2023, 0, 1)).toISOString()}
          max=${new Date(Date.UTC(2024, 11, 31)).toISOString()}></sl-calendar>
      `);

      const helperText = el.renderRoot.querySelector('.helper-text');

      expect(helperText).to.exist;
      expect(helperText).to.have.trimmed.text('Between 01/01/2023 and 31/12/2024');
    });

    it('should set ariaDescribedByElements on a focused day button', async () => {
      el = await fixture(html`
        <sl-calendar
          locale="en-GB"
          min=${new Date(Date.UTC(2023, 0, 1)).toISOString()}
          max=${new Date(Date.UTC(2023, 11, 31)).toISOString()}></sl-calendar>
      `);

      const monthView = el.renderRoot
          .querySelector<SelectDay>('sl-select-day')
          ?.renderRoot.querySelector<MonthView>('sl-month-view:not([inert])'),
        dayButton = monthView?.renderRoot.querySelector<HTMLButtonElement>('button[tabindex="0"]');

      dayButton?.focus();

      const helperText = el.renderRoot.querySelector('.helper-text');

      expect(dayButton).to.exist;
      expect(dayButton?.ariaDescribedByElements).to.include(helperText);
    });

    it('should set ariaDescribedByElements on a focused month button', async () => {
      el = await fixture(html`
        <sl-calendar
          locale="en-GB"
          min=${new Date(Date.UTC(2023, 0, 1)).toISOString()}
          max=${new Date(Date.UTC(2023, 11, 31)).toISOString()}></sl-calendar>
      `);

      // Switch to month mode
      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')
        ?.renderRoot.querySelector<HTMLElement>('.current-month')
        ?.click();
      await el.updateComplete;
      await new Promise(resolve => requestAnimationFrame(resolve));

      const selectMonth = el.renderRoot.querySelector<SelectMonth>('sl-select-month'),
        monthButton = selectMonth?.renderRoot.querySelector<HTMLButtonElement>(
          'table button:not(:disabled)'
        );

      monthButton?.focus();

      const helperText = el.renderRoot.querySelector('.helper-text');

      expect(monthButton).to.exist;
      expect(monthButton?.ariaDescribedByElements).to.include(helperText);
    });

    it('should set ariaDescribedByElements after returning from year selector to month mode', async () => {
      el = await fixture(html`
        <sl-calendar
          locale="en-GB"
          min=${new Date(Date.UTC(2023, 0, 1)).toISOString()}
          max=${new Date(Date.UTC(2023, 11, 31)).toISOString()}></sl-calendar>
      `);

      // Switch to month mode
      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')
        ?.renderRoot.querySelector<HTMLElement>('.current-month')
        ?.click();
      await el.updateComplete;

      // From month mode, go to year mode
      el.renderRoot
        .querySelector<SelectMonth>('sl-select-month')
        ?.renderRoot.querySelector<HTMLElement>('.current-year')
        ?.click();
      await el.updateComplete;

      // Select a year - should return to month mode
      el.renderRoot
        .querySelector<SelectYear>('sl-select-year')
        ?.renderRoot.querySelector<HTMLElement>('button:not(:disabled)')
        ?.click();
      await el.updateComplete;
      await new Promise(resolve => requestAnimationFrame(resolve));

      const selectMonth = el.renderRoot.querySelector<SelectMonth>('sl-select-month');

      expect(selectMonth).to.exist;

      const firstSelectableMonth = selectMonth!.renderRoot.querySelector<HTMLButtonElement>(
        'table button:not(:disabled)'
      );

      expect(firstSelectableMonth).to.exist;

      const helperText = el.renderRoot.querySelector('.helper-text');

      expect(helperText).to.exist;
      expect(selectMonth!.shadowRoot?.activeElement).to.equal(firstSelectableMonth);
      expect(firstSelectableMonth!.ariaDescribedByElements).to.include(helperText);
    });

    it('should set ariaDescribedByElements on a focused year button', async () => {
      el = await fixture(html`
        <sl-calendar
          locale="en-GB"
          min=${new Date(Date.UTC(2023, 0, 1)).toISOString()}
          max=${new Date(Date.UTC(2024, 11, 31)).toISOString()}></sl-calendar>
      `);

      // Switch to year mode
      el.renderRoot
        .querySelector<SelectDay>('sl-select-day')
        ?.renderRoot.querySelector<HTMLElement>('.current-year')
        ?.click();
      await el.updateComplete;
      await new Promise(resolve => requestAnimationFrame(resolve));

      const selectYear = el.renderRoot.querySelector<SelectYear>('sl-select-year'),
        yearButton = selectYear?.renderRoot.querySelector<HTMLButtonElement>(
          'table button:not(:disabled)'
        );

      yearButton?.focus();

      const helperText = el.renderRoot.querySelector('.helper-text');

      expect(yearButton).to.exist;
      expect(yearButton?.ariaDescribedByElements).to.include(helperText);
    });

    it('should preserve existing ariaDescribedByElements when adding helper text', async () => {
      const indicatorDate = new Date(2023, 2, 14);

      el = await fixture(html`
        <sl-calendar
          locale="en-GB"
          show-today
          min=${new Date(Date.UTC(2023, 2, 1)).toISOString()}
          max=${new Date(Date.UTC(2023, 2, 31)).toISOString()}
          .indicatorDates=${[{ date: indicatorDate, color: 'blue', label: 'Event' }]}></sl-calendar>
      `);

      const monthView = el.renderRoot
          .querySelector<SelectDay>('sl-select-day')
          ?.renderRoot.querySelector<MonthView>('sl-month-view:not([inert])'),
        dayButton = monthView?.renderRoot.querySelector<HTMLButtonElement>('button[tabindex="0"]'),
        indicatorTooltip = dayButton?.nextElementSibling,
        helperText = el.renderRoot.querySelector('.helper-text');

      expect(dayButton).to.exist;
      expect(indicatorTooltip).to.exist;
      expect(indicatorTooltip).to.have.trimmed.text('Event');

      dayButton?.focus();

      expect(dayButton?.ariaDescribedByElements).to.include(indicatorTooltip);
      expect(dayButton?.ariaDescribedByElements).to.include(helperText);
    });
  });

  describe('header width alignment and navigation stability', () => {
    it('should maintain consistent header width aligned with the calendar body across all months', async () => {
      const allMonths = Array.from({ length: 12 }, (_, i) => new Date(2023, i, 1));
      let expectedWidth: number | undefined;

      for (const month of allMonths) {
        el = await fixture(html`<sl-calendar .month=${month}></sl-calendar>`);
        await new Promise(resolve => requestAnimationFrame(resolve));
        await el.updateComplete;

        const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day')!;
        await selectDay.updateComplete;

        const header = selectDay.renderRoot.querySelector('header')!;
        const scroller = selectDay.renderRoot.querySelector('.scroller')!;
        const calendarWidth = el.getBoundingClientRect().width;
        const headerWidth = header.getBoundingClientRect().width;
        const scrollerWidth = scroller.getBoundingClientRect().width;

        if (expectedWidth === undefined) {
          expectedWidth = calendarWidth;
        }

        expect(calendarWidth).to.equal(expectedWidth);
        expect(headerWidth).to.equal(scrollerWidth);
        expect(headerWidth).to.equal(calendarWidth);
      }
    });

    it('should maintain stable navigation arrow positions across all months', async () => {
      const shortMonthEl = await fixture<Calendar>(
        html`<sl-calendar .month=${new Date(2023, 4, 1)}></sl-calendar>`
      );
      await new Promise(resolve => requestAnimationFrame(resolve));
      await shortMonthEl.updateComplete;

      const shortSelectDay = shortMonthEl.renderRoot.querySelector<SelectDay>('sl-select-day')!;
      await shortSelectDay.updateComplete;

      const shortHeader = shortSelectDay.renderRoot.querySelector('header')!;
      const shortPrevBtn = shortSelectDay.renderRoot.querySelector('.previous-month')!;
      const shortNextBtn = shortSelectDay.renderRoot.querySelector('.next-month')!;

      const expectedPrevLeft =
        shortPrevBtn.getBoundingClientRect().left - shortHeader.getBoundingClientRect().left;
      const expectedNextLeft =
        shortNextBtn.getBoundingClientRect().left - shortHeader.getBoundingClientRect().left;

      const allMonths = Array.from({ length: 12 }, (_, i) => new Date(2023, i, 1));
      for (const month of allMonths) {
        el = await fixture(html`<sl-calendar .month=${month}></sl-calendar>`);
        await new Promise(resolve => requestAnimationFrame(resolve));
        await el.updateComplete;

        const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day')!;
        await selectDay.updateComplete;

        const header = selectDay.renderRoot.querySelector('header')!;
        const prevBtn = selectDay.renderRoot.querySelector('.previous-month')!;
        const nextBtn = selectDay.renderRoot.querySelector('.next-month')!;

        const prevLeft = prevBtn.getBoundingClientRect().left - header.getBoundingClientRect().left;
        const nextLeft = nextBtn.getBoundingClientRect().left - header.getBoundingClientRect().left;

        expect(prevLeft).to.equal(expectedPrevLeft);
        expect(nextLeft).to.equal(expectedNextLeft);
      }
    });

    it('should maintain header alignment and arrow stability in locales with long month names', async () => {
      const locales = ['es', 'pl', 'de', 'fr', 'nl'];

      for (const locale of locales) {
        el = await fixture(
          html`<sl-calendar locale=${locale} .month=${new Date(2023, 8, 1)}></sl-calendar>`
        );
        await new Promise(resolve => requestAnimationFrame(resolve));
        await el.updateComplete;

        const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day')!;
        await selectDay.updateComplete;

        const header = selectDay.renderRoot.querySelector('header')!;
        const scroller = selectDay.renderRoot.querySelector('.scroller')!;
        const prevBtn = selectDay.renderRoot.querySelector('.previous-month')!;
        const nextBtn = selectDay.renderRoot.querySelector('.next-month')!;

        const calendarWidth = el.getBoundingClientRect().width;
        const headerWidth = header.getBoundingClientRect().width;
        const scrollerWidth = scroller.getBoundingClientRect().width;
        const prevLeft = prevBtn.getBoundingClientRect().left - header.getBoundingClientRect().left;
        const nextLeft = nextBtn.getBoundingClientRect().left - header.getBoundingClientRect().left;

        expect(headerWidth).to.equal(scrollerWidth);
        expect(calendarWidth).to.equal(headerWidth);
        expect(prevLeft).to.be.greaterThan(0);
        expect(nextLeft).to.be.greaterThan(prevLeft);
        expect(nextBtn.getBoundingClientRect().right).to.be.at.most(header.getBoundingClientRect().right + 1);
      }
    });

    it('should maintain header alignment and arrow stability when show-week-numbers is enabled', async () => {
      const allMonths = [new Date(2023, 4, 1), new Date(2023, 8, 1), new Date(2023, 10, 1)];
      let expectedPrevLeft: number | undefined;
      let expectedNextLeft: number | undefined;

      for (const month of allMonths) {
        el = await fixture(html`<sl-calendar show-week-numbers .month=${month}></sl-calendar>`);
        await new Promise(resolve => requestAnimationFrame(resolve));
        await el.updateComplete;

        const selectDay = el.renderRoot.querySelector<SelectDay>('sl-select-day')!;
        await selectDay.updateComplete;

        const header = selectDay.renderRoot.querySelector('header')!;
        const scroller = selectDay.renderRoot.querySelector('.scroller')!;
        const prevBtn = selectDay.renderRoot.querySelector('.previous-month')!;
        const nextBtn = selectDay.renderRoot.querySelector('.next-month')!;

        const calendarWidth = el.getBoundingClientRect().width;
        const headerWidth = header.getBoundingClientRect().width;
        const scrollerWidth = scroller.getBoundingClientRect().width;
        const prevLeft = prevBtn.getBoundingClientRect().left - header.getBoundingClientRect().left;
        const nextLeft = nextBtn.getBoundingClientRect().left - header.getBoundingClientRect().left;

        if (expectedPrevLeft === undefined) {
          expectedPrevLeft = prevLeft;
          expectedNextLeft = nextLeft;
        }

        expect(headerWidth).to.equal(scrollerWidth);
        expect(calendarWidth).to.equal(headerWidth);
        expect(prevLeft).to.equal(expectedPrevLeft);
        expect(nextLeft).to.equal(expectedNextLeft);
      }
    });
  });
});
