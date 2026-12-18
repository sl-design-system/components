import { isPopoverOpen } from '@sl-design-system/shared';
import { type SlChangeEvent } from '@sl-design-system/shared/events.js';
import { Tooltip } from '@sl-design-system/tooltip';
import '@sl-design-system/tooltip/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import axe from 'axe-core';
import { type TemplateResult, html } from 'lit';
import { spy } from 'sinon';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { MonthView } from './month-view.js';
import './register.js';
import { type Day } from './utils.js';

describe('sl-month-view', () => {
  let el: MonthView;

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

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-month-view></sl-month-view>`);
    });

    it('should use the english locale', () => {
      expect(el.locale).to.equal('en');
    });

    it('should use the current month', () => {
      const now = new Date();

      expect(el.month.getFullYear()).to.equal(now.getFullYear());
      expect(el.month.getMonth()).to.equal(now.getMonth());
    });

    it('should not have a min date', () => {
      expect(el.min).to.be.undefined;
    });

    it('should not have a max date', () => {
      expect(el.max).to.be.undefined;
    });

    it('should not be readonly', () => {
      expect(el.readonly).not.to.be.true;
      expect(el).not.to.have.attribute('readonly');
    });

    it('should be readonly when set', async () => {
      el.readonly = true;
      await el.updateComplete;

      expect(el).to.have.attribute('readonly');
    });

    it('should not show today', () => {
      expect(el.showToday).not.to.be.true;
    });

    it('should set a header part on the thead element', () => {
      const thead = el.renderRoot.querySelector('thead');

      expect(thead).to.have.attribute('part', 'header');
    });

    it('should render the weekday short names', () => {
      const weekdays = Array.from(el.renderRoot.querySelectorAll('thead th[part~="week-day"]'));

      expect(weekdays).to.have.length(7);
      expect(weekdays.map(th => th.textContent?.trim())).to.deep.equal([
        'Mon',
        'Tue',
        'Wed',
        'Thu',
        'Fri',
        'Sat',
        'Sun'
      ]);
    });

    it('should render localized weekday short names', async () => {
      el.locale = 'it';
      await el.updateComplete;

      const weekdays = Array.from(el.renderRoot.querySelectorAll('thead th[part~="week-day"]'));

      expect(weekdays).to.have.length(7);
      expect(weekdays.map(th => th.textContent?.trim())).to.deep.equal([
        'lun',
        'mar',
        'mer',
        'gio',
        'ven',
        'sab',
        'dom'
      ]);
    });

    it('should not show the week numbers', () => {
      const weekNumbers = el.renderRoot.querySelectorAll('[part~="week-number"]');

      expect(el.showWeekNumbers).not.to.be.true;
      expect(weekNumbers).to.have.length(0);
    });

    it('should show the week numbers when set', async () => {
      el.showWeekNumbers = true;
      await el.updateComplete;

      expect(el.showWeekNumbers).to.be.true;

      const weekNumbers = el.renderRoot.querySelectorAll('[part~="week-number"]');

      expect(weekNumbers.length).to.be.greaterThan(0);
    });

    it('should render week number column header when showWeekNumbers is set', async () => {
      el.showWeekNumbers = true;
      await el.updateComplete;

      const weekNumberHeader = el.renderRoot.querySelector('th[part~="week-number"]');

      expect(weekNumberHeader).to.have.trimmed.text('wk.');
    });

    it('should render localized week number header', async () => {
      el.locale = 'it';
      el.showWeekNumbers = true;
      await el.updateComplete;

      const weekNumberHeader = el.renderRoot.querySelector('th[part~="week-number"]');

      expect(weekNumberHeader).to.have.trimmed.text('sett.');
    });

    it('should have Monday as the first day of the week', () => {
      expect(el.firstDayOfWeek).to.equal(1);
    });

    it('should reorder weekdays when firstDayOfWeek changes', async () => {
      el.firstDayOfWeek = 0; // Sunday
      await el.updateComplete;

      const weekdays = Array.from(el.renderRoot.querySelectorAll('th[part~="week-day"]'));

      expect(weekdays.map(th => th.textContent?.trim())).to.deep.equal([
        'Sun',
        'Mon',
        'Tue',
        'Wed',
        'Thu',
        'Fri',
        'Sat'
      ]);
    });

    it('should render the days of the month', () => {
      const dayButtons = Array.from(el.renderRoot.querySelectorAll('button[part~="day"]')),
        dayNumbers = dayButtons.map(button => Number(button.textContent?.trim()));

      expect(dayNumbers).to.deep.equal([
        27, 28, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23,
        24, 25, 26, 27, 28, 29, 30, 31, 1, 2, 3, 4, 5, 6, 7, 8, 9
      ]);
    });

    it('should not hide the days from the other months', () => {
      expect(el.hideDaysOtherMonths).not.to.be.true;

      const daysFromOtherMonths = Array.from(
        el.renderRoot.querySelectorAll(':where([part~="next-month"], [part~="previous-month"])')
      );

      expect(daysFromOtherMonths.length).to.be.greaterThan(0);
    });

    it('should hide days from other months when hideDaysOtherMonths is set', async () => {
      el.hideDaysOtherMonths = true;
      await el.updateComplete;

      const daysFromOtherMonths = Array.from(
        el.renderRoot.querySelectorAll(':where([part~="next-month"], [part~="previous-month"])')
      );

      expect(daysFromOtherMonths).to.have.length(0);

      const emptyCells = Array.from(el.renderRoot.querySelectorAll('td[role="gridcell"]')).filter(
        cell => !cell.querySelector('button')
      );

      expect(emptyCells.length).to.be.greaterThan(0);
      expect(emptyCells.every(cell => cell.getAttribute('aria-hidden') === 'true')).to.be.true;
      expect(el.renderRoot.querySelector('td[data-date]')).not.to.have.attribute('aria-hidden');
    });

    it('should hide the week number for a row without visible days', async () => {
      el.hideDaysOtherMonths = true;
      el.showWeekNumbers = true;
      await el.updateComplete;

      const lastWeekNumber = Array.from(
        el.renderRoot.querySelectorAll<HTMLElement>('td[part~="week-number"]')
      ).at(-1);

      expect(lastWeekNumber).to.have.trimmed.text('');
      expect(lastWeekNumber).not.to.have.attribute('aria-label');
      expect(lastWeekNumber).to.have.attribute('aria-hidden', 'true');
    });

    it('should stop the week separator before an empty row at 100% zoom', async () => {
      el.hideDaysOtherMonths = true;
      el.showWeekNumbers = true;
      await el.updateComplete;

      const weekNumbers = el.renderRoot.querySelectorAll<HTMLElement>(
          'tbody [part~="week-number"]'
        ),
        lastVisible = weekNumbers[4],
        empty = weekNumbers[5];

      expect(getComputedStyle(lastVisible, '::after').content).to.equal('""');
      expect(getComputedStyle(empty, '::after').content).to.equal('none');
      expect(empty.getBoundingClientRect().height).to.be.closeTo(
        lastVisible.getBoundingClientRect().height,
        0.5
      );
    });

    it('should stop the week separator before an empty row at 125% zoom', async () => {
      el.style.zoom = '1.25';
      el.hideDaysOtherMonths = true;
      el.showWeekNumbers = true;
      await el.updateComplete;

      const weekNumbers = el.renderRoot.querySelectorAll<HTMLElement>(
          'tbody [part~="week-number"]'
        ),
        lastVisible = weekNumbers[4],
        empty = weekNumbers[5];

      expect(getComputedStyle(lastVisible, '::after').content).to.equal('""');
      expect(getComputedStyle(empty, '::after').content).to.equal('none');
      expect(empty.getBoundingClientRect().height).to.be.closeTo(
        lastVisible.getBoundingClientRect().height,
        0.5
      );
    });

    it('should retain the separator in the sixth row when it contains dates', async () => {
      el.month = new Date(2025, 2, 1);
      el.hideDaysOtherMonths = true;
      el.showWeekNumbers = true;
      await el.updateComplete;

      const lastWeekNumber = el.renderRoot.querySelector(
        'tbody tr:last-child [part~="week-number"]'
      )!;

      expect(lastWeekNumber).not.to.have.attribute('aria-hidden');
      expect(getComputedStyle(lastWeekNumber, '::after').content).to.equal('""');
    });

    it('should preserve six full week rows when dates from other months are hidden', async () => {
      el.hideDaysOtherMonths = true;
      await el.updateComplete;

      const firstRow = el.renderRoot.querySelector('tr.days')!,
        lastRow = el.renderRoot.querySelector('tr.days:last-child')!;

      expect(el.renderRoot.querySelectorAll('tr.days')).to.have.lengthOf(6);
      expect(lastRow).to.have.attribute('aria-hidden', 'true');
      expect(lastRow.getBoundingClientRect().height).to.be.closeTo(
        firstRow.getBoundingClientRect().height,
        0.5
      );
    });

    it('should expose rows only when they contain visible days', async () => {
      el.hideDaysOtherMonths = true;
      await el.updateComplete;

      const rows = Array.from(el.renderRoot.querySelectorAll('tr.days')),
        emptyRows = rows.filter(row => !row.querySelector('button')),
        visibleRows = rows.filter(row => row.querySelector('button'));

      expect(emptyRows).not.to.be.empty;
      expect(emptyRows.every(row => row.getAttribute('aria-hidden') === 'true')).to.be.true;
      expect(visibleRows.every(row => !row.hasAttribute('aria-hidden'))).to.be.true;

      el.hideDaysOtherMonths = false;
      await el.updateComplete;

      expect(rows.every(row => !row.hasAttribute('aria-hidden'))).to.be.true;
    });

    it('should satisfy aria-required-children with hidden dates without week numbers', async () => {
      el.hideDaysOtherMonths = true;
      el.showWeekNumbers = false;
      await el.updateComplete;

      const results = await axe.run(el, {
        runOnly: { type: 'rule', values: ['aria-required-children'] }
      });

      expect(results.violations).to.be.empty;
      expect(results.passes.some(result => result.id === 'aria-required-children')).to.be.true;
    });

    it('should satisfy aria-required-children with hidden dates with week numbers', async () => {
      el.hideDaysOtherMonths = true;
      el.showWeekNumbers = true;
      await el.updateComplete;
      const results = await axe.run(el, {
        runOnly: { type: 'rule', values: ['aria-required-children'] }
      });

      expect(results.violations).to.be.empty;
      expect(results.passes.some(result => result.id === 'aria-required-children')).to.be.true;
    });
  });

  describe('custom renderer', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-month-view show-today></sl-month-view>`);
    });

    it('should not have a custom renderer by default', () => {
      expect(el.renderer).to.be.undefined;
    });

    it('should call the renderer callback for every day', async () => {
      const renderer = spy(() => undefined);

      el.renderer = renderer;
      await el.updateComplete;

      expect(renderer.callCount).to.equal(7 * 6);
    });

    it('should render custom content from the renderer', async () => {
      el.renderer = (day: Day, monthView: MonthView): TemplateResult | undefined => {
        if (day.today) {
          return html`
            <button .part=${monthView.getDayParts(day).join(' ')}>
              <span>TODAY</span>
            </button>
          `;
        }

        return undefined;
      };
      await el.updateComplete;

      const dayButtons = Array.from(el.renderRoot.querySelectorAll('button[part~="day"]')),
        dayLabels = dayButtons.map(button => button.textContent?.trim());

      expect(dayLabels).to.deep.equal([
        '27',
        '28',
        '1',
        '2',
        '3',
        '4',
        '5',
        '6',
        '7',
        '8',
        '9',
        '10',
        '11',
        '12',
        '13',
        'TODAY',
        '15',
        '16',
        '17',
        '18',
        '19',
        '20',
        '21',
        '22',
        '23',
        '24',
        '25',
        '26',
        '27',
        '28',
        '29',
        '30',
        '31',
        '1',
        '2',
        '3',
        '4',
        '5',
        '6',
        '7',
        '8',
        '9'
      ]);
    });

    it('should fallback to default rendering when undefined is returned', async () => {
      el.renderer = () => undefined;
      await el.updateComplete;

      const dayButtons = Array.from(el.renderRoot.querySelectorAll('button[part~="day"]')),
        dayNumbers = dayButtons.map(button => Number(button.textContent?.trim()));

      expect(dayNumbers).to.deep.equal([
        27, 28, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23,
        24, 25, 26, 27, 28, 29, 30, 31, 1, 2, 3, 4, 5, 6, 7, 8, 9
      ]);
    });
  });

  describe('parts', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-month-view show-today show-week-numbers></sl-month-view>`);
    });

    it('should apply "week-number" to the column header', () => {
      const weekNumber = el.renderRoot.querySelector('th[part~="week-number"]');

      expect(weekNumber).to.exist;
    });

    it('should apply "week-number" to week number cells', () => {
      const weekNumbers = Array.from(el.renderRoot.querySelectorAll('td[part~="week-number"]'));

      expect(weekNumbers).to.have.length(6);
    });

    it('should apply "week-day" to the days of the week headers', () => {
      const weekDays = Array.from(el.renderRoot.querySelectorAll('th[part~="week-day"]'));

      expect(weekDays).to.have.length(7);
    });

    it('should apply "day" to the day buttons', () => {
      const days = Array.from(el.renderRoot.querySelectorAll('button[part~="day"]'));

      expect(days).to.be.length(42);
    });

    it('should apply "previous-month" to days from previous month', () => {
      const prevMonthDays = Array.from(
        el.renderRoot.querySelectorAll('button[part~="previous-month"]')
      );

      expect(prevMonthDays).to.have.length(2);
    });

    it('should apply "next-month" to days from next month', () => {
      const nextMonthDays = Array.from(
        el.renderRoot.querySelectorAll('button[part~="next-month"]')
      );

      expect(nextMonthDays).to.have.length(9);
    });

    it('should apply "today" part when showToday is set', () => {
      const today = el.renderRoot.querySelector('button[part~="today"]');

      expect(today).to.exist;
      expect(today?.textContent?.trim()).to.equal('14');
    });

    it('should apply "selected" to the selected day', async () => {
      el.selected = new Date(el.month.getFullYear(), el.month.getMonth(), 15);
      await el.updateComplete;

      const selected = el.renderRoot.querySelector('button[part~="selected"]');

      expect(selected).to.exist;
      expect(selected?.textContent?.trim()).to.equal('15');
    });

    it('should apply "indicator" part when indicator dates provided', async () => {
      el.indicatorDates = [{ date: new Date(el.month.getFullYear(), el.month.getMonth(), 20) }];
      await el.updateComplete;

      const indicator = el.renderRoot.querySelector('button[part~="indicator"]');

      expect(indicator).to.exist;
      expect(indicator?.textContent?.trim()).to.equal('20');
    });

    it('should apply "indicator-<color>" part when indicator with color is provided', async () => {
      el.indicatorDates = [
        { date: new Date(el.month.getFullYear(), el.month.getMonth(), 20), color: 'red' }
      ];
      await el.updateComplete;

      const indicator = el.renderRoot.querySelector('button[part~="indicator-red"]');

      expect(indicator).to.exist;
      expect(indicator?.textContent?.trim()).to.equal('20');
    });

    it('should apply "disabled" part when disabled dates provided', async () => {
      el.disabledDates = [new Date(el.month.getFullYear(), el.month.getMonth(), 25)];
      await el.updateComplete;

      const disabled = el.renderRoot.querySelector('button[part~="disabled"]');

      expect(disabled).to.exist;
      expect(disabled?.textContent?.trim()).to.equal('25');
    });

    it('should apply "out-of-range" part when min and max are set', async () => {
      el.min = new Date(el.month.getFullYear(), el.month.getMonth(), 10);
      el.max = new Date(el.month.getFullYear(), el.month.getMonth(), 20);
      await el.updateComplete;

      const outOfRange = Array.from(el.renderRoot.querySelectorAll('button[part~="out-of-range"]')),
        outOfRangeDays = outOfRange.map(button => Number(button.textContent?.trim()));

      expect(outOfRangeDays).to.deep.equal([
        27, 28, 1, 2, 3, 4, 5, 6, 7, 8, 9, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 1, 2, 3, 4,
        5, 6, 7, 8, 9
      ]);
    });

    it('should keep min and max dates selectable regardless of time components on month, min, or max', async () => {
      el.month = new Date(2027, 6, 1, 12, 30);
      el.min = new Date(2027, 6, 1, 18, 45);
      el.max = new Date(2027, 6, 31, 0, 0);
      await el.updateComplete;

      const currentMonthButtons = Array.from(
        el.renderRoot.querySelectorAll<HTMLButtonElement>(
          'button[part~="day"]:not([part~="previous-month"]):not([part~="next-month"])'
        )
      );

      expect(currentMonthButtons).to.have.length(31);
      expect(currentMonthButtons.at(0)?.disabled).to.be.false;
      expect(currentMonthButtons.at(-1)?.disabled).to.be.false;
    });
  });

  describe('disabled dates', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-month-view></sl-month-view>`);
    });

    it('should not disable dates by default', () => {
      const buttons = Array.from(el.renderRoot.querySelectorAll('button[disabled]'));

      expect(buttons).to.have.length(0);
    });

    it('should disable specified dates', async () => {
      el.disabledDates = [new Date(el.month.getFullYear(), el.month.getMonth(), 10)];
      await el.updateComplete;

      const button = el.renderRoot.querySelector('button[disabled]');

      expect(button).to.exist;
      expect(button?.textContent?.trim()).to.equal('10');
    });

    it('should skip disabled dates when navigating using arrow left/right', async () => {
      // Disable days 11 and 12
      el.disabledDates = [
        new Date(el.month.getFullYear(), el.month.getMonth(), 11),
        new Date(el.month.getFullYear(), el.month.getMonth(), 12)
      ];
      await el.updateComplete;

      // Focus on day 10
      el.focus(new Date(2023, 2, 10));

      // Press arrow right - should skip 11 and 12, landing on 13
      await userEvent.keyboard('{ArrowRight}');

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.match('button[part~="day"]');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('13');

      // Press arrow left - should skip 12 and 11, landing back on 10
      await userEvent.keyboard('{ArrowLeft}');

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.match('button[part~="day"]');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('10');
    });

    it('should skip disabled dates when navigating using arrow up/down', async () => {
      // Looking at the calendar grid:
      // Mo Tu We Th Fr Sa Su
      //  6  7  8  9 10 11 12
      // 13 14 15 16 17 18 19
      // 20 21 22 23 24 25 26
      //
      // Disable days 13 and 20 (same column as 6 - Monday)
      el.disabledDates = [
        new Date(el.month.getFullYear(), el.month.getMonth(), 13),
        new Date(el.month.getFullYear(), el.month.getMonth(), 20)
      ];
      await el.updateComplete;

      // Focus on day 6 (Monday, week 2)
      el.focus(new Date(2023, 2, 6));

      // Press arrow down - should skip 13 and 20, landing on 27
      await userEvent.keyboard('{ArrowDown}');

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.match('button[part~="day"]');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('27');

      // Press arrow up - should skip 20 and 13, landing back on 6
      await userEvent.keyboard('{ArrowUp}');

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.match('button[part~="day"]');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('6');
    });
  });

  describe('date range', () => {
    const getDayButton = (date: Date): HTMLButtonElement | null =>
      el.renderRoot.querySelector(`td[data-date="${date.toISOString()}"] button`);

    beforeEach(async () => {
      el = await fixture(html`<sl-month-view></sl-month-view>`);
      el.rangeSelection = true;
      await el.updateComplete;
    });

    it('should keep a continuous selected range at the start of a single month', async () => {
      const start = new Date(2023, 1, 27),
        end = new Date(2023, 2, 5),
        boundaries = [new Date(2023, 1, 28), new Date(2023, 2, 1)];
      {
        el.range = [start, end];
      }
      await el.updateComplete;
      const checkBoundary = (date: Date): void => {
        const button = getDayButton(date)!;

        expect(button).to.have.attribute('part').that.contains('in-range');
        expect(button).to.have.attribute('part').that.does.not.contain('range-month-start');
        expect(button).to.have.attribute('part').that.does.not.contain('range-month-end');
        expect(getComputedStyle(button, '::before').backgroundImage).to.equal('none');
      };
      checkBoundary(boundaries[0]);
      checkBoundary(boundaries[1]);
    });

    it('should keep a continuous selected range at the end of a single month', async () => {
      const start = new Date(2023, 2, 29),
        end = new Date(2023, 3, 6),
        boundaries = [new Date(2023, 2, 31), new Date(2023, 3, 1)];
      {
        el.range = [start, end];
      }
      await el.updateComplete;
      const checkBoundary = (date: Date): void => {
        const button = getDayButton(date)!;

        expect(button).to.have.attribute('part').that.contains('in-range');
        expect(button).to.have.attribute('part').that.does.not.contain('range-month-start');
        expect(button).to.have.attribute('part').that.does.not.contain('range-month-end');
        expect(getComputedStyle(button, '::before').backgroundImage).to.equal('none');
      };
      checkBoundary(boundaries[0]);
      checkBoundary(boundaries[1]);
    });

    it('should keep a continuous preview at the start of a single month', async () => {
      const start = new Date(2023, 1, 27),
        end = new Date(2023, 2, 5),
        boundaries = [new Date(2023, 1, 28), new Date(2023, 2, 1)];
      {
        el.rangeStart = start;
        el.rangePreview = end;
      }
      await el.updateComplete;
      const checkBoundary = (date: Date): void => {
        const button = getDayButton(date)!;

        expect(button).to.have.attribute('part').that.contains('in-range');
        expect(button).to.have.attribute('part').that.does.not.contain('range-month-start');
        expect(button).to.have.attribute('part').that.does.not.contain('range-month-end');
        expect(getComputedStyle(button, '::before').backgroundImage).to.equal('none');
      };
      checkBoundary(boundaries[0]);
      checkBoundary(boundaries[1]);
    });

    it('should keep a continuous preview at the end of a single month', async () => {
      const start = new Date(2023, 2, 29),
        end = new Date(2023, 3, 6),
        boundaries = [new Date(2023, 2, 31), new Date(2023, 3, 1)];
      {
        el.rangeStart = start;
        el.rangePreview = end;
      }
      await el.updateComplete;
      const checkBoundary = (date: Date): void => {
        const button = getDayButton(date)!;

        expect(button).to.have.attribute('part').that.contains('in-range');
        expect(button).to.have.attribute('part').that.does.not.contain('range-month-start');
        expect(button).to.have.attribute('part').that.does.not.contain('range-month-end');
        expect(getComputedStyle(button, '::before').backgroundImage).to.equal('none');
      };
      checkBoundary(boundaries[0]);
      checkBoundary(boundaries[1]);
    });

    it('should align week row backgrounds with the day tiles in a widened selected range', async () => {
      el.style.inlineSize = '600px';
      el.range = [new Date(2023, 2, 17), new Date(2023, 2, 28)];
      await el.updateComplete;

      const rowEnd = getDayButton(new Date(2023, 2, 19))!,
        rowEndBounds = rowEnd.getBoundingClientRect(),
        rowEndTile = rowEnd.querySelector('span')!.getBoundingClientRect(),
        rowEndBridge = getComputedStyle(rowEnd, '::before');

      expect(rowEndBounds.right - Number.parseFloat(rowEndBridge.right)).to.be.closeTo(
        rowEndTile.right,
        0.5
      );

      const rowStart = getDayButton(new Date(2023, 2, 20))!,
        rowStartBounds = rowStart.getBoundingClientRect(),
        rowStartTile = rowStart.querySelector('span')!.getBoundingClientRect(),
        rowStartBridge = getComputedStyle(rowStart, '::before');

      expect(rowStartBounds.left + Number.parseFloat(rowStartBridge.left)).to.be.closeTo(
        rowStartTile.left,
        0.5
      );
    });

    it('should align week row backgrounds with the day tiles in a widened preview', async () => {
      el.style.inlineSize = '600px';
      el.rangeStart = new Date(2023, 2, 17);
      el.rangePreview = new Date(2023, 2, 28);
      await el.updateComplete;

      const rowEnd = getDayButton(new Date(2023, 2, 19))!,
        rowEndBounds = rowEnd.getBoundingClientRect(),
        rowEndTile = rowEnd.querySelector('span')!.getBoundingClientRect(),
        rowEndBridge = getComputedStyle(rowEnd, '::before');

      expect(rowEndBounds.right - Number.parseFloat(rowEndBridge.right)).to.be.closeTo(
        rowEndTile.right,
        0.5
      );

      const rowStart = getDayButton(new Date(2023, 2, 20))!,
        rowStartBounds = rowStart.getBoundingClientRect(),
        rowStartTile = rowStart.querySelector('span')!.getBoundingClientRect(),
        rowStartBridge = getComputedStyle(rowStart, '::before');

      expect(rowStartBounds.left + Number.parseFloat(rowStartBridge.left)).to.be.closeTo(
        rowStartTile.left,
        0.5
      );
    });

    it('should render a range in chronological order', async () => {
      el.range = [new Date(2023, 2, 22), new Date(2023, 2, 17)];
      await el.updateComplete;

      expect(getDayButton(new Date(2023, 2, 17)))
        .to.have.attribute('part')
        .that.contains('range-start');
      expect(getDayButton(new Date(2023, 2, 18)))
        .to.have.attribute('part')
        .that.contains('in-range');
      expect(getDayButton(new Date(2023, 2, 22)))
        .to.have.attribute('part')
        .that.contains('range-end');
      expect(getDayButton(new Date(2023, 2, 17))).to.have.attribute('aria-pressed', 'true');
      expect(getDayButton(new Date(2023, 2, 18))).to.have.attribute('aria-pressed', 'false');
      expect(getDayButton(new Date(2023, 2, 22))).to.have.attribute('aria-pressed', 'true');
    });

    it('should not mark range boundaries with a time component as in-range', async () => {
      const start = new Date(2023, 2, 17, 12),
        end = new Date(2023, 2, 22, 12);
      el.range = [start, end];
      await el.updateComplete;

      expect(getDayButton(new Date(2023, 2, 17)))
        .to.have.attribute('part')
        .that.does.not.contain('in-range');
      expect(getDayButton(new Date(2023, 2, 22)))
        .to.have.attribute('part')
        .that.does.not.contain('in-range');
    });

    it('should preview the range when another date is hovered', async () => {
      el.rangeStart = new Date(2023, 2, 17);
      await el.updateComplete;

      const end = getDayButton(new Date(2023, 2, 22))!;
      await userEvent.hover(end);
      await el.updateComplete;

      expect(getDayButton(new Date(2023, 2, 17)))
        .to.have.attribute('part')
        .that.contains('range-start');
      expect(getDayButton(new Date(2023, 2, 17))).to.have.attribute('aria-pressed', 'true');
      expect(getDayButton(new Date(2023, 2, 18)))
        .to.have.attribute('part')
        .that.contains('in-range');
      expect(end).to.have.attribute('part').that.contains('range-end');
      expect(end).to.have.attribute('part').that.contains('range-preview');
      expect(end).to.have.attribute('aria-pressed', 'false');
      expect(el.renderRoot.querySelectorAll('button[part~="range-preview"]')).to.have.lengthOf(6);
    });

    it('should update former preview endpoints immediately without fading over the range', async () => {
      el.rangeStart = new Date(2023, 2, 17);
      await el.updateComplete;

      const endpoint = getDayButton(new Date(2023, 2, 22))!,
        tile = endpoint.querySelector('span')!;

      await userEvent.hover(endpoint);
      await el.updateComplete;
      await userEvent.hover(getDayButton(new Date(2023, 2, 23))!);
      await el.updateComplete;

      expect(endpoint).to.have.attribute('part').that.contains('in-range');
      expect(getComputedStyle(tile).transitionDuration).to.equal('0s');
      expect(tile.getAnimations()).to.be.empty;

      await userEvent.hover(getDayButton(new Date(2023, 2, 20))!);
      await el.updateComplete;

      expect(endpoint).to.have.attribute('part').that.does.not.contain('range-preview');
      expect(getComputedStyle(tile).transitionDuration).to.equal('0s');
      expect(tile.getAnimations()).to.be.empty;
    });

    it('should mark the prospective second selection when previewing backwards', async () => {
      const initialSelection = getDayButton(new Date(2023, 2, 22))!,
        previewEnd = getDayButton(new Date(2023, 2, 17))!;

      el.rangeStart = new Date(2023, 2, 22);
      await el.updateComplete;
      await userEvent.hover(previewEnd);
      await el.updateComplete;

      expect(previewEnd).to.have.attribute('part').that.contains('range-start');
      expect(previewEnd).to.have.attribute('aria-pressed', 'false');
      expect(initialSelection).to.have.attribute('part').that.contains('range-end');
      expect(initialSelection).to.have.attribute('aria-pressed', 'true');
    });

    it('should connect the range bridge under the hover preview tile when selecting forwards', async () => {
      el.rangeStart = new Date(2023, 2, 17);
      await el.updateComplete;

      const endpoint = getDayButton(new Date(2023, 2, 22))!;

      await userEvent.hover(endpoint);
      await el.updateComplete;

      const bridge = getComputedStyle(endpoint, '::before'),
        buttonBounds = endpoint.getBoundingClientRect(),
        tile = endpoint.querySelector('span')!,
        tileBounds = tile.getBoundingClientRect(),
        tileStyle = getComputedStyle(tile);

      expect(endpoint).to.have.attribute('part').that.contains('range-preview');

      expect(getComputedStyle(endpoint).getPropertyValue('--_bg-color').trim()).to.equal(
        getComputedStyle(endpoint).getPropertyValue('--sl-color-background-primary-subtlest').trim()
      );
      expect(tileStyle.backgroundImage).to.contain('linear-gradient');
      expect(tileStyle.backgroundColor).to.match(/^rgb\(/);

      const bridgeEnd = buttonBounds.right - Number.parseFloat(bridge.insetInlineEnd);

      expect(bridgeEnd).to.be.at.least((tileBounds.left + tileBounds.right) / 2);
    });

    it('should connect the range bridge under the hover preview tile when selecting backwards', async () => {
      el.rangeStart = new Date(2023, 2, 22);
      await el.updateComplete;

      const endpoint = getDayButton(new Date(2023, 2, 17))!;

      await userEvent.hover(endpoint);
      await el.updateComplete;

      const bridge = getComputedStyle(endpoint, '::before'),
        buttonBounds = endpoint.getBoundingClientRect(),
        tile = endpoint.querySelector('span')!,
        tileBounds = tile.getBoundingClientRect(),
        tileStyle = getComputedStyle(tile);

      expect(endpoint).to.have.attribute('part').that.contains('range-preview');

      expect(getComputedStyle(endpoint).getPropertyValue('--_bg-color').trim()).to.equal(
        getComputedStyle(endpoint).getPropertyValue('--sl-color-background-primary-subtlest').trim()
      );
      expect(tileStyle.backgroundImage).to.contain('linear-gradient');
      expect(tileStyle.backgroundColor).to.match(/^rgb\(/);

      const bridgeStart = buttonBounds.left + Number.parseFloat(bridge.insetInlineStart);

      expect(bridgeStart).to.be.at.most((tileBounds.left + tileBounds.right) / 2);
    });

    it('should connect the range bridge under the focus preview tile when selecting forwards', async () => {
      el.rangeStart = new Date(2023, 2, 17);
      await el.updateComplete;

      const endpoint = getDayButton(new Date(2023, 2, 22))!;

      endpoint.focus();
      await el.updateComplete;

      const bridge = getComputedStyle(endpoint, '::before'),
        buttonBounds = endpoint.getBoundingClientRect(),
        tile = endpoint.querySelector('span')!,
        tileBounds = tile.getBoundingClientRect(),
        tileStyle = getComputedStyle(tile);

      expect(endpoint).to.have.attribute('part').that.contains('range-preview');

      expect(getComputedStyle(endpoint).getPropertyValue('--_bg-color').trim()).to.equal(
        getComputedStyle(endpoint).getPropertyValue('--sl-color-background-primary-subtlest').trim()
      );
      expect(tileStyle.backgroundImage).to.contain('linear-gradient');
      expect(tileStyle.backgroundColor).to.match(/^rgb\(/);

      const bridgeEnd = buttonBounds.right - Number.parseFloat(bridge.insetInlineEnd);

      expect(bridgeEnd).to.be.at.least((tileBounds.left + tileBounds.right) / 2);
    });

    it('should connect the range bridge under the focus preview tile when selecting backwards', async () => {
      el.rangeStart = new Date(2023, 2, 22);
      await el.updateComplete;

      const endpoint = getDayButton(new Date(2023, 2, 17))!;

      endpoint.focus();
      await el.updateComplete;

      const bridge = getComputedStyle(endpoint, '::before'),
        buttonBounds = endpoint.getBoundingClientRect(),
        tile = endpoint.querySelector('span')!,
        tileBounds = tile.getBoundingClientRect(),
        tileStyle = getComputedStyle(tile);

      expect(endpoint).to.have.attribute('part').that.contains('range-preview');

      expect(getComputedStyle(endpoint).getPropertyValue('--_bg-color').trim()).to.equal(
        getComputedStyle(endpoint).getPropertyValue('--sl-color-background-primary-subtlest').trim()
      );
      expect(tileStyle.backgroundImage).to.contain('linear-gradient');
      expect(tileStyle.backgroundColor).to.match(/^rgb\(/);

      const bridgeStart = buttonBounds.left + Number.parseFloat(bridge.insetInlineStart);

      expect(bridgeStart).to.be.at.most((tileBounds.left + tileBounds.right) / 2);
    });

    it('should ignore incidental hover after keyboard navigation takes over a pointer preview', async () => {
      el.rangeStart = new Date(2023, 2, 17);
      await el.updateComplete;

      const focused = getDayButton(new Date(2023, 2, 20))!,
        hovered = getDayButton(new Date(2023, 2, 24))!;

      focused.focus();
      await userEvent.hover(hovered);
      await userEvent.keyboard('{ArrowRight}');
      await el.updateComplete;
      hovered.dispatchEvent(new PointerEvent('pointerleave'));
      hovered.dispatchEvent(new PointerEvent('pointerenter'));
      await el.updateComplete;

      expect(getDayButton(new Date(2023, 2, 21)))
        .to.have.attribute('part')
        .that.contains('range-end');
      expect(hovered).to.have.attribute('part').that.does.not.contain('range-preview');
    });

    it('should restore the focused preview after a pointer preview ends', async () => {
      el.rangeStart = new Date(2023, 2, 17);
      await el.updateComplete;

      const focusedEnd = getDayButton(new Date(2023, 2, 20))!,
        hoveredEnd = getDayButton(new Date(2023, 2, 22))!;

      focusedEnd.focus();
      await el.updateComplete;
      await userEvent.hover(hoveredEnd);
      await el.updateComplete;

      expect(hoveredEnd).to.have.attribute('part').that.contains('range-end');

      await userEvent.unhover(hoveredEnd);
      await el.updateComplete;

      expect(focusedEnd).to.have.attribute('part').that.contains('range-end');
      expect(focusedEnd).to.have.attribute('part').that.contains('range-preview');
      expect(hoveredEnd).to.have.attribute('part').that.does.not.contain('range-preview');
    });

    it('should add descriptions only to the completed range boundaries', async () => {
      el.range = [new Date(2023, 2, 17), new Date(2023, 2, 22)];
      await el.updateComplete;

      const start = getDayButton(new Date(2023, 2, 17)),
        middle = getDayButton(new Date(2023, 2, 18)),
        end = getDayButton(new Date(2023, 2, 22)),
        startDescription = el.renderRoot.querySelector('#range-start-description'),
        endDescription = el.renderRoot.querySelector('#range-end-description');

      expect(start?.ariaDescribedByElements).to.include(startDescription);
      expect(middle?.ariaDescribedByElements ?? []).to.be.empty;
      expect(end?.ariaDescribedByElements).to.include(endDescription);
      expect(startDescription).to.have.trimmed.text('Start of range');
      expect(endDescription).to.have.trimmed.text('End of range');
      expect(startDescription).to.have.attribute('aria-hidden', 'true');
      expect(endDescription).to.have.attribute('aria-hidden', 'true');
    });
  });

  describe('indicator dates', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-month-view></sl-month-view>`);
    });

    it('should not have indicator dates by default', () => {
      const buttons = Array.from(el.renderRoot.querySelectorAll('button[part~="indicator"]'));

      expect(buttons).to.have.length(0);
    });

    it('should render a tooltip for the indicator with label', async () => {
      el.indicatorDates = [
        { date: new Date(el.month.getFullYear(), el.month.getMonth(), 13), label: 'Special day' }
      ];
      await el.updateComplete;

      const button = el.renderRoot.querySelector<HTMLElement>('button[part~="indicator"]'),
        tooltip = button?.nextElementSibling;

      expect(button).to.exist;
      expect(button?.ariaDescribedByElements).to.have.length(1);
      expect(button?.ariaDescribedByElements).to.include(tooltip);

      expect(tooltip).to.match('sl-tooltip');
      expect(tooltip).to.have.trimmed.text('Special day');
    });

    it('should preserve the indicator description when the date becomes a range boundary', async () => {
      const start = new Date(2023, 2, 13);

      el.indicatorDates = [{ date: start, label: 'Special day' }];
      await el.updateComplete;

      el.rangeSelection = true;
      el.range = [start, new Date(2023, 2, 17)];
      await el.updateComplete;

      const button = el.renderRoot.querySelector<HTMLElement>(
          `td[data-date="${start.toISOString()}"] button`
        ),
        tooltip = el.renderRoot.querySelector(`sl-tooltip[for="${start.toISOString()}"]`),
        rangeDescription = el.renderRoot.querySelector('#range-start-description');

      expect(tooltip).to.match('sl-tooltip');
      expect(button?.ariaDescribedByElements).to.include(tooltip);
      expect(button?.ariaDescribedByElements).to.include(rangeDescription);
    });

    it('should only show one tooltip at a time and maintain ARIA stability', async () => {
      el.indicatorDates = [
        { date: new Date(2023, 2, 13), label: 'First' },
        { date: new Date(2023, 2, 14), label: 'Second' }
      ];
      await el.updateComplete;

      const date13 = new Date(2023, 2, 13).toISOString();
      const date14 = new Date(2023, 2, 14).toISOString();
      const button13 = el.renderRoot.querySelector<HTMLElement>(
        `td[data-date="${date13}"] button`
      )!;
      const button14 = el.renderRoot.querySelector<HTMLElement>(
        `td[data-date="${date14}"] button`
      )!;
      const tooltips = el.renderRoot.querySelectorAll('sl-tooltip');

      expect(tooltips).to.have.length(2);
      expect(button13?.ariaDescribedByElements).to.include(tooltips[0]);
      expect(button14?.ariaDescribedByElements).to.include(tooltips[1]);
      expect(Array.from(tooltips).every(t => !isPopoverOpen(t))).to.be.true;

      // 1. Hover first button
      await userEvent.hover(button13);
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve, Tooltip.hoverShowDelay + 50));

      expect(isPopoverOpen(tooltips[0])).to.be.true;
      expect(isPopoverOpen(tooltips[1])).to.be.false;

      // 2. Transition to second button
      await userEvent.hover(button14);
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve, Tooltip.hoverShowDelay + 50));

      expect(isPopoverOpen(tooltips[0])).to.be.false;
      expect(isPopoverOpen(tooltips[1])).to.be.true;

      // 3. Unhover
      await userEvent.unhover(button14);
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve, Tooltip.hoverHideDelay + 50));

      expect(Array.from(tooltips).every(t => !isPopoverOpen(t))).to.be.true;

      // 4. ARIA stability check (even when closed)
      expect(button13?.ariaDescribedByElements).to.include(tooltips[0]);
      expect(button14?.ariaDescribedByElements).to.include(tooltips[1]);
    });

    it('should render no tooltip when no color or label provided', async () => {
      el.indicatorDates = [{ date: new Date(el.month.getFullYear(), el.month.getMonth(), 15) }];
      await el.updateComplete;

      const button = el.renderRoot.querySelector<HTMLElement>('button[part~="indicator"]');

      expect(button).to.exist;
      expect(button?.nextElementSibling).to.be.null;
    });
  });

  describe('min/max', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-month-view></sl-month-view>`);
    });

    it('should not set min/max by default', () => {
      expect(el.min).to.be.undefined;
      expect(el.max).to.be.undefined;
    });

    it('should not have any out of range dates by default', () => {
      const buttons = Array.from(el.renderRoot.querySelectorAll('button[part~="out-of-range"]'));

      expect(buttons).to.have.length(0);
    });

    it('should disable dates before min', async () => {
      el.min = new Date(el.month.getFullYear(), el.month.getMonth(), 10);
      await el.updateComplete;

      const buttons = Array.from(
          el.renderRoot.querySelectorAll<HTMLButtonElement>('button[part~="out-of-range"]')
        ),
        days = buttons.map(button => Number(button.textContent?.trim()));

      expect(buttons.every(b => b.disabled)).to.be.true;
      expect(days).to.deep.equal([27, 28, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    });

    it('should disable dates after max', async () => {
      el.max = new Date(el.month.getFullYear(), el.month.getMonth(), 20);
      await el.updateComplete;

      const buttons = Array.from(
          el.renderRoot.querySelectorAll<HTMLButtonElement>('button[part~="out-of-range"]')
        ),
        days = buttons.map(button => Number(button.textContent?.trim()));

      expect(buttons.every(b => b.disabled)).to.be.true;
      expect(days).to.deep.equal([
        21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 1, 2, 3, 4, 5, 6, 7, 8, 9
      ]);
    });
  });

  describe('accessibility', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-month-view show-today show-week-numbers></sl-month-view>`);
    });

    it('should have an aria-label on the table', () => {
      const table = el.renderRoot.querySelector('table');

      expect(table).to.have.attribute('aria-label', 'Days of March 2023');
    });

    it('should have an aria-label for the week number column header', () => {
      const weekNumberHeader = el.renderRoot.querySelector('th[part~="week-number"]');

      expect(weekNumberHeader).to.have.attribute('aria-label', 'Week');
    });

    it('should have an aria-label for the week number cells', () => {
      const weekNumberCells = Array.from(el.renderRoot.querySelectorAll('td[part~="week-number"]')),
        labels = weekNumberCells.map(td => td.getAttribute('aria-label'));

      expect(labels).to.deep.equal([
        'Week 9',
        'Week 10',
        'Week 11',
        'Week 12',
        'Week 13',
        'Week 14'
      ]);
    });

    it('should have an aria-label for the days of the week headers', () => {
      const weekDayHeaders = Array.from(el.renderRoot.querySelectorAll('th[part~="week-day"]')),
        labels = weekDayHeaders.map(th => th.getAttribute('aria-label'));

      expect(labels).to.deep.equal([
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday'
      ]);
    });

    it('should set aria-current="date" on today', () => {
      const today = el.renderRoot.querySelector('button[part~="today"]');

      expect(today).to.have.attribute('aria-current', 'date');
    });

    it('should set aria-pressed="true" on selected day', async () => {
      el.selected = new Date(el.month.getFullYear(), el.month.getMonth(), el.month.getDate());
      await el.updateComplete;

      const selected = el.renderRoot.querySelector('button[part~="selected"]');

      expect(selected).to.exist;
      expect(selected).to.have.attribute('aria-pressed', 'true');
    });

    it('should set aria-hidden="true" on the table when the host is aria-hidden', async () => {
      el.setAttribute('aria-hidden', 'true');
      await el.updateComplete;

      const table = el.renderRoot.querySelector('table');

      expect(table).to.have.attribute('aria-hidden', 'true');
    });
  });

  describe('selection', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-month-view></sl-month-view>`);
    });

    describe('current month', () => {
      it('should select a day when clicked', () => {
        let date: Date | null = null;

        el.addEventListener('sl-select', (event: SlChangeEvent<Date>) => (date = event.detail));
        el.renderRoot
          .querySelector<HTMLElement>(
            'button[part~="day"]:not([part~="previous-month"]):not([part~="next-month"])'
          )
          ?.click();

        expect(date).to.equalDate(new Date(2023, 2, 1));
        expect(el.selected).to.equalDate(new Date(2023, 2, 1));
      });

      it('should not emit an sl-select event when clicking an already selected day', async () => {
        const onSelect = spy();

        el.selected = new Date(2023, 2, 1);
        await el.updateComplete;

        el.addEventListener('sl-select', onSelect);
        el.renderRoot
          .querySelector<HTMLElement>(
            'button[part~="day"]:not([part~="previous-month"]):not([part~="next-month"])'
          )
          ?.click();
        await el.updateComplete;

        expect(onSelect).to.not.have.been.called;
      });

      it('should select a day when focused and Enter is pressed', async () => {
        let date: Date | null = null;

        el.addEventListener('sl-select', (event: SlChangeEvent<Date>) => (date = event.detail));
        el.focus();

        await userEvent.keyboard('{Enter}');

        expect(date).to.equalDate(new Date(2023, 2, 1));
        expect(el.selected).to.equalDate(new Date(2023, 2, 1));
      });

      it('should select a day when focused and Space is pressed', async () => {
        let date: Date | null = null;

        el.addEventListener('sl-select', (event: SlChangeEvent<Date>) => (date = event.detail));
        el.focus();

        await userEvent.keyboard('{Space}');

        expect(date).to.equalDate(new Date(2023, 2, 1));
        expect(el.selected).to.equalDate(new Date(2023, 2, 1));
      });

      it('should toggle the selection when a different day is selected', async () => {
        el.selected = new Date(2023, 2, 5);
        await el.updateComplete;

        el.renderRoot
          .querySelector<HTMLElement>(
            'button[part~="day"]:not([part~="previous-month"]):not([part~="next-month"])'
          )
          ?.click();
        await el.updateComplete;

        expect(el.selected).to.equalDate(new Date(2023, 2, 1));
      });
    });

    describe('not the current month', () => {
      it('should select a day when clicked', async () => {
        let date: Date | null = null;

        el.addEventListener('sl-select', (event: SlChangeEvent<Date>) => (date = event.detail));
        el.renderRoot.querySelector<HTMLElement>('button[part~="next-month"]')?.click();
        await el.updateComplete;

        expect(date).to.equalDate(new Date(2023, 3, 1));
        expect(el.selected).to.equalDate(new Date(2023, 3, 1));
      });

      it('should emit an sl-change event when the month changes due to selection', () => {
        let date: Date | null = null;

        el.addEventListener('sl-change', (event: SlChangeEvent<Date>) => (date = event.detail));
        el.renderRoot.querySelector<HTMLElement>('button[part~="next-month"]')?.click();

        expect(date).to.equalDate(new Date(2023, 3, 1));
      });
    });
  });

  describe('focus', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-month-view></sl-month-view>`);
    });

    it('should focus the first day of the month on initial focus', () => {
      el.focus();

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.have.attribute('autofocus');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('1');
      expect(el.shadowRoot?.activeElement).to.match('button[part~="day"]');
    });

    it('should focus the first enabled day of the month on initial focus', async () => {
      el.disabledDates = [
        new Date(el.month.getFullYear(), el.month.getMonth(), 1),
        new Date(el.month.getFullYear(), el.month.getMonth(), 2),
        new Date(el.month.getFullYear(), el.month.getMonth(), 3)
      ];
      await el.updateComplete;

      el.focus();

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.have.attribute('autofocus');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('4');
      expect(el.shadowRoot?.activeElement).to.match('button[part~="day"]');
    });

    it('should focus the first day that is not out of range on initial focus', async () => {
      el.min = new Date(el.month.getFullYear(), el.month.getMonth(), 5);
      await el.updateComplete;

      el.focus();

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.have.attribute('autofocus');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('5');
      expect(el.shadowRoot?.activeElement).to.match('button[part~="day"]');
    });

    it('should focus today on initial focus when showToday is set', async () => {
      el.showToday = true;
      await el.updateComplete;

      el.focus();

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.have.attribute('autofocus');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('14');
      expect(el.shadowRoot?.activeElement).to.match('button[part~="today"]');
    });

    it('should focus the first day of the month on initial focus when today is in another month', async () => {
      el.showToday = true;
      el.month = new Date(2023, 3, 1);
      await el.updateComplete;

      el.focus();

      expect(el.shadowRoot?.activeElement).to.have.attribute('autofocus');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('1');
      expect(el.shadowRoot?.activeElement).not.to.match('button[part~="previous-month"]');
    });

    it('should focus the first day of the month on initial focus when the selected day is in another month', async () => {
      el.selected = new Date(2023, 1, 20);
      await el.updateComplete;

      el.focus();

      expect(el.shadowRoot?.activeElement).to.have.attribute('autofocus');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('1');
      expect(el.shadowRoot?.activeElement).not.to.match('button[part~="previous-month"]');
    });

    it('should focus the selected day on initial focus if set', async () => {
      el.selected = new Date(el.month.getFullYear(), el.month.getMonth(), 20);
      await el.updateComplete;

      el.focus();

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.have.attribute('autofocus');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('20');
      expect(el.shadowRoot?.activeElement).to.match('button[part~="selected"]');
    });

    it('should focus the first day of the month when called without arguments', () => {
      el.focus();

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.match('button[part~="day"]');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('1');
    });

    it('should accept focus options', () => {
      el.focus({ preventScroll: true });

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.match('button[part~="day"]');
    });

    it('should focus a specific date when a Date is passed', () => {
      const targetDate = new Date(2023, 2, 15);

      el.focus(targetDate);

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.match('button[part~="day"]');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('15');
    });

    it('should focus the selected date when it exists', async () => {
      el.selected = new Date(2023, 2, 20);
      await el.updateComplete;

      const targetDate = new Date(2023, 2, 20);

      el.focus(targetDate);

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.match('button[part~="selected"]');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('20');
    });
  });

  describe('keyboard navigation', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-month-view></sl-month-view>`);
    });

    it('should focus the next day on arrow right', async () => {
      el.focus();

      await userEvent.keyboard('{ArrowRight}');

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.match('button[part~="day"]');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('2');
    });

    it('should focus the previous day on arrow left', async () => {
      el.showToday = true;
      await el.updateComplete;

      el.focus();

      await userEvent.keyboard('{ArrowLeft}');

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.match('button[part~="day"]');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('13');
    });

    it('should not change focus when pressing arrow left on the first enabled day of the month', async () => {
      el.min = new Date(el.month.getFullYear(), el.month.getMonth(), 10);
      await el.updateComplete;

      el.focus();

      await userEvent.keyboard('{ArrowLeft}');

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.match('button[part~="day"]');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('10');
    });

    it('should not change focus when pressing arrow right on the last enabled day of the month', async () => {
      el.selected = new Date(2023, 2, 20);
      el.max = new Date(el.month.getFullYear(), el.month.getMonth(), 20);
      await el.updateComplete;

      el.focus();

      await userEvent.keyboard('{ArrowRight}');

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.match('button[part~="day"]');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('20');
    });

    it('should focus the day below on arrow down', async () => {
      el.focus();

      await userEvent.keyboard('{ArrowDown}');

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.match('button[part~="day"]');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('8');
    });

    it('should not change focus when pressing arrow down where there is no enabled day of the month below it', async () => {
      el.selected = new Date(2023, 2, 24);
      el.max = new Date(el.month.getFullYear(), el.month.getMonth(), 30);
      await el.updateComplete;

      el.focus();

      await userEvent.keyboard('{ArrowDown}');

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.match('button[part~="day"]');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('24');
    });

    it('should focus the day above on arrow up', async () => {
      el.showToday = true;
      await el.updateComplete;

      el.focus();

      await userEvent.keyboard('{ArrowUp}');

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.match('button[part~="day"]');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('7');
    });

    it('should not change focus when pressing arrow up where there is no enabled day of the month above it', async () => {
      el.min = new Date(el.month.getFullYear(), el.month.getMonth(), 2);
      el.selected = new Date(2023, 2, 8);
      await el.updateComplete;

      el.focus();

      await userEvent.keyboard('{ArrowUp}');

      expect(el.shadowRoot?.activeElement).to.exist;
      expect(el.shadowRoot?.activeElement).to.match('button[part~="day"]');
      expect(el.shadowRoot?.activeElement).to.have.trimmed.text('8');
    });

    it('should emit an sl-change event after pressing arrow left on the first day of the current month', async () => {
      let date: Date | null = null;

      el.addEventListener('sl-change', (event: SlChangeEvent<Date>) => (date = event.detail));
      el.focus();

      await userEvent.keyboard('{ArrowLeft}');

      expect(date).to.equalDate(new Date(2023, 1, 28));
    });

    it('should emit an sl-change event after pressing arrow right on the last day of the current month', async () => {
      let date: Date | null = null;

      el.selected = new Date(2023, 2, 31);
      await el.updateComplete;

      el.addEventListener('sl-change', (event: SlChangeEvent<Date>) => (date = event.detail));
      el.focus();

      await userEvent.keyboard('{ArrowRight}');

      expect(date).to.equalDate(new Date(2023, 3, 1));
    });

    it('should emit an sl-change event after pressing arrow up on a day in the first week of the current month', async () => {
      let date: Date | null = null;

      el.addEventListener('sl-change', (event: SlChangeEvent<Date>) => (date = event.detail));
      el.focus();

      await userEvent.keyboard('{ArrowUp}');

      expect(date).to.equalDate(new Date(2023, 1, 22));
    });

    it('should emit an sl-change event after pressing arrow down on a day in the last week of the current month', async () => {
      let date: Date | null = null;

      el.selected = new Date(2023, 2, 30);
      await el.updateComplete;

      el.addEventListener('sl-change', (event: SlChangeEvent<Date>) => (date = event.detail));
      el.focus();

      await userEvent.keyboard('{ArrowDown}');

      expect(date).to.equalDate(new Date(2023, 3, 6));
    });

    it('should not emit an sl-change event when navigating within the current month', async () => {
      const onChange = spy();

      el.addEventListener('sl-change', onChange);
      el.focus();

      await userEvent.keyboard('{ArrowRight}{ArrowRight}{ArrowDown}{ArrowLeft}{ArrowUp}');

      expect(onChange).to.not.have.been.called;
    });
  });
});
