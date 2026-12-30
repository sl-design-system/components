import { type Calendar } from '@sl-design-system/calendar';
import '@sl-design-system/calendar/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { spy } from 'sinon';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { DateField } from './date-field.js';
import './register.js';

type RenderRootElement = HTMLElement & {
  renderRoot: ShadowRoot;
  updateComplete: Promise<unknown>;
};

describe('sl-date-field', () => {
  let el: DateField;

  beforeEach(() => {
    // March 2026
    // --------------------
    // Su Mo Tu We Th Fr Sa
    //  1  2  3  4  5  6  7
    //  8  9 10 11 12 13 14
    // 15 16 17 18 19 20 21
    // 22 23 24 25 26 27 28
    // 29 30 31  1  2  3  4
    vi.setSystemTime(new Date(2026, 2, 14));
  });

  afterEach(() => vi.useRealTimers());

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-date-field aria-label="Date"></sl-date-field>`);
    });

    it('should render spinbutton spans for each date part', () => {
      const spans = el.renderRoot.querySelectorAll('span[role="spinbutton"]');

      expect(spans).to.have.length(3);
    });

    it('should render separator spans between parts', () => {
      expect(el.renderRoot.querySelectorAll('.separator')).to.have.length(2);
    });

    it('should render parts in locale order', () => {
      // Default locale (en-US): month / day / year
      const spans = el.renderRoot.querySelectorAll('span[role="spinbutton"]');

      expect(spans[0]).to.have.attribute('aria-label', 'Month');
      expect(spans[1]).to.have.attribute('aria-label', 'Day');
      expect(spans[2]).to.have.attribute('aria-label', 'Year');
    });

    it('should render a calendar button', () => {
      const button = el.renderRoot.querySelector('sl-field-button');

      expect(button).to.exist;
    });

    it('should have a calendar icon', () => {
      const icon = el.renderRoot.querySelector('sl-icon[name="calendar"]');

      expect(icon).to.exist;
    });

    it('should not have a calendar by default', () => {
      expect(el.renderRoot.querySelector('sl-calendar')).not.to.exist;
    });

    it('should not be disabled', () => {
      expect(el).not.to.have.attribute('disabled');
      expect(el.disabled).not.to.be.true;
      expect(el.renderRoot.querySelector('sl-field-button')).not.to.have.attribute('disabled');

      el.renderRoot
        .querySelectorAll('span[role="spinbutton"]')
        .forEach(span => expect(span).to.have.attribute('aria-disabled', 'false'));

      el.renderRoot
        .querySelectorAll('span[role="spinbutton"]')
        .forEach(span => expect(span).to.have.attribute('contenteditable', 'true'));
    });

    it('should be disabled when set', async () => {
      el.disabled = true;
      await el.updateComplete;

      expect(el.disabled).to.be.true;
      expect(el.renderRoot.querySelector('sl-field-button')).to.have.attribute('disabled');

      el.renderRoot
        .querySelectorAll('span[role="spinbutton"]')
        .forEach(span => expect(span).to.have.attribute('aria-disabled', 'true'));

      el.renderRoot
        .querySelectorAll('span[role="spinbutton"]')
        .forEach(span => expect(span).to.have.attribute('contenteditable', 'false'));
    });

    it('should not be readonly', () => {
      expect(el).not.to.have.attribute('readonly');
      expect(el.readonly).not.to.be.true;

      el.renderRoot
        .querySelectorAll('span[role="spinbutton"]')
        .forEach(span => expect(span).to.have.attribute('aria-readonly', 'false'));

      el.renderRoot
        .querySelectorAll('span[role="spinbutton"]')
        .forEach(span => expect(span).to.have.attribute('contenteditable', 'true'));
    });

    it('should be readonly when set', async () => {
      el.readonly = true;
      await el.updateComplete;

      const spans = el.renderRoot.querySelectorAll('span[role="spinbutton"]'),
        button = el.renderRoot.querySelector('sl-field-button');

      expect(el.readonly).to.be.true;
      spans.forEach(span => expect(span).to.have.attribute('aria-readonly', 'true'));
      spans.forEach(span => expect(span).to.have.attribute('contenteditable', 'false'));
      expect(button).to.have.attribute('disabled');
    });

    it('should not be required', () => {
      expect(el).not.to.have.attribute('required');
      expect(el.required).not.to.be.true;
    });

    it('should be required when set', async () => {
      el.required = true;
      await el.updateComplete;

      expect(el).to.have.attribute('required');
      expect(el.required).to.be.true;
    });

    it('should not have an explicit shape', () => {
      expect(el).not.to.have.attribute('shape');
      expect(el.shape).to.be.undefined;
    });

    it('should have a pill shape when set', async () => {
      el.shape = 'pill';
      await el.updateComplete;

      expect(el).to.have.attribute('shape', 'pill');
    });

    it('should not be select-only', () => {
      expect(el).not.to.have.attribute('select-only');
      expect(el.selectOnly).not.to.be.true;
    });

    it('should be select-only when set', async () => {
      el.selectOnly = true;
      await el.updateComplete;

      const spans = el.renderRoot.querySelectorAll('span[role="spinbutton"]');

      expect(el).to.have.attribute('select-only');
      expect(el.selectOnly).to.be.true;
      spans.forEach(span => expect(span).to.have.attribute('aria-readonly', 'true'));
      spans.forEach(span => expect(span).to.have.attribute('contenteditable', 'false'));
    });

    it('should not show week numbers', () => {
      expect(el.showWeekNumbers).not.to.be.true;
    });

    it('should show week numbers when set', async () => {
      el.showWeekNumbers = true;
      await el.updateComplete;

      expect(el.showWeekNumbers).to.be.true;
    });

    it('should not have a value', () => {
      const inputs = el.renderRoot.querySelectorAll('span[role="spinbutton"]');

      expect(el.value).to.be.undefined;
      // en-US: MM/DD/YYYY placeholder text
      expect(inputs[0]).to.have.trimmed.text('MM');
      expect(inputs[1]).to.have.trimmed.text('DD');
      expect(inputs[2]).to.have.trimmed.text('YYYY');
    });

    it('should have a value when set', async () => {
      const testDate = new Date(2023, 5, 15);
      el.value = testDate;
      await el.updateComplete;

      const inputs = el.renderRoot.querySelectorAll('span[role="spinbutton"]');

      expect(el.value).to.equalDate(testDate);
      // en-US: month / day / year
      expect(inputs[0]).to.have.trimmed.text('06');
      expect(inputs[1]).to.have.trimmed.text('15');
      expect(inputs[2]).to.have.trimmed.text('2023');
    });

    it('should update inputs when value changes', async () => {
      el.value = new Date(2023, 5, 15);
      await el.updateComplete;

      const newDate = new Date(2023, 11, 25);
      el.value = newDate;
      await el.updateComplete;

      const inputs = el.renderRoot.querySelectorAll('span[role="spinbutton"]');

      expect(inputs[0]).to.have.trimmed.text('12');
      expect(inputs[1]).to.have.trimmed.text('25');
      expect(inputs[2]).to.have.trimmed.text('2023');
    });

    it('should clear inputs when value is undefined', async () => {
      el.value = new Date(2023, 5, 15);
      await el.updateComplete;

      el.value = undefined;
      await el.updateComplete;

      const inputs = el.renderRoot.querySelectorAll('span[role="spinbutton"]');

      // en-US: MM/DD/YYYY placeholder text
      expect(inputs[0]).to.have.trimmed.text('MM');
      expect(inputs[1]).to.have.trimmed.text('DD');
      expect(inputs[2]).to.have.trimmed.text('YYYY');
    });

    it('should have placeholder-shown state when placeholder is set and no value', async () => {
      el.placeholder = 'Pick a date';
      await el.updateComplete;

      expect(el.elementInternals.states.has('placeholder-shown')).to.be.true;
    });

    it('should not have placeholder-shown state when there is no placeholder', () => {
      expect(el.elementInternals.states.has('placeholder-shown')).to.be.false;
    });

    it('should remove placeholder-shown state when a value is set', async () => {
      el.placeholder = 'Pick a date';
      await el.updateComplete;

      expect(el.elementInternals.states.has('placeholder-shown')).to.be.true;

      el.value = new Date(2026, 2, 14);
      await el.updateComplete;

      expect(el.elementInternals.states.has('placeholder-shown')).to.be.false;
    });

    it('should have aria-hidden on the placeholder when the placeholder is not shown', async () => {
      el.placeholder = 'Pick a date';
      el.value = new Date(2026, 2, 14);
      await el.updateComplete;

      const placeholder = el.renderRoot.querySelector('.placeholder');

      expect(placeholder).to.have.attribute('aria-hidden', 'true');
    });

    it('should restore placeholder-shown state when the value is cleared', async () => {
      el.placeholder = 'Pick a date';
      el.value = new Date(2026, 2, 14);
      await el.updateComplete;

      expect(el.elementInternals.states.has('placeholder-shown')).to.be.false;

      el.value = undefined;
      await el.updateComplete;

      expect(el.elementInternals.states.has('placeholder-shown')).to.be.true;
    });

    it('should remove placeholder-shown state when a partial date is entered', async () => {
      el.placeholder = 'Pick a date';
      await el.updateComplete;

      expect(el.elementInternals.states.has('placeholder-shown')).to.be.true;

      const spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');
      spans[0].focus();
      await userEvent.keyboard('5');
      await el.updateComplete;

      expect(el.elementInternals.states.has('placeholder-shown')).to.be.false;
    });

    it('should not have has-value state when there is no value', () => {
      expect(el.elementInternals.states.has('has-value')).to.be.false;
    });

    it('should have has-value state when a value is set', async () => {
      el.value = new Date(2026, 2, 14);
      await el.updateComplete;

      expect(el.elementInternals.states.has('has-value')).to.be.true;
    });

    it('should remove has-value state when the value is cleared', async () => {
      el.value = new Date(2026, 2, 14);
      await el.updateComplete;

      expect(el.elementInternals.states.has('has-value')).to.be.true;

      el.value = undefined;
      await el.updateComplete;

      expect(el.elementInternals.states.has('has-value')).to.be.false;
    });

    it('should have aria-hidden on the placeholder when a value is set', async () => {
      el.placeholder = 'Pick a date';
      el.value = new Date(2026, 2, 14);
      await el.updateComplete;

      const placeholder = el.renderRoot.querySelector('.placeholder');

      expect(placeholder).to.exist;
      expect(placeholder).to.have.attribute('aria-hidden', 'true');
    });

    it('should not have aria-hidden on the placeholder when there is no value', async () => {
      el.placeholder = 'Pick a date';
      await el.updateComplete;

      const placeholder = el.renderRoot.querySelector('.placeholder');

      expect(placeholder).to.exist;
      expect(placeholder).not.to.have.attribute('aria-hidden');
    });

    it('should not require confirmation', () => {
      expect(el.requireConfirmation).not.to.be.true;
    });

    it('should not have min date', () => {
      expect(el.min).to.be.undefined;
    });

    it('should have min date when set', async () => {
      const minDate = new Date(2023, 0, 1);
      el.min = minDate;
      await el.updateComplete;

      expect(el.min).to.equalDate(minDate);
    });

    it('should not have max date', () => {
      expect(el.max).to.be.undefined;
    });

    it('should have max date when set', async () => {
      const maxDate = new Date(2023, 11, 31);
      el.max = maxDate;
      await el.updateComplete;

      expect(el.max).to.equalDate(maxDate);
    });

    it('should set first day of week when set', async () => {
      el.firstDayOfWeek = 0;
      await el.updateComplete;

      expect(el.firstDayOfWeek).to.equal(0);
    });

    it('should have month when set', async () => {
      const monthDate = new Date(2023, 5, 1);
      el.month = monthDate;
      await el.updateComplete;

      expect(el.month).to.equalDate(monthDate);
    });
  });

  describe('dialog', () => {
    const getMaxDateButton = async (): Promise<HTMLButtonElement> => {
      await vi.waitFor(() => expect(el.dialog?.open).to.be.true);
      await el.updateComplete;

      const calendar = el.renderRoot.querySelector<Calendar>('sl-calendar')!;
      await calendar.updateComplete;

      const selectDay = calendar.renderRoot.querySelector<RenderRootElement>('sl-select-day')!;
      await selectDay.updateComplete;

      const monthView = selectDay.renderRoot.querySelector<RenderRootElement>(
        'sl-month-view:not([inert])'
      )!;
      await monthView.updateComplete;

      const button = Array.from(
        monthView.renderRoot.querySelectorAll<HTMLButtonElement>(
          'button[part~="day"]:not([part~="previous-month"]):not([part~="next-month"])'
        )
      ).find(button => button.textContent?.trim() === '31');

      expect(button).to.exist;
      return button!;
    };

    beforeEach(async () => {
      el = await fixture(html`<sl-date-field aria-label="Date"></sl-date-field>`);
    });

    it('should keep the month table above the extra controls', async () => {
      el.requireConfirmation = true;
      el.showPicker();
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve));

      const calendar = el.renderRoot.querySelector<Calendar>('sl-calendar')!;
      calendar.view = 'month';
      await calendar.updateComplete;

      const selector = calendar.renderRoot.querySelector<RenderRootElement>('sl-select-month')!;
      await selector.updateComplete;

      const table = selector.renderRoot.querySelector('table')!,
        controls = el.renderRoot.querySelector('sl-button-bar')!,
        tableBounds = table.getBoundingClientRect();

      expect(tableBounds.height).to.be.greaterThan(0);
      expect(tableBounds.bottom).to.be.at.most(selector.getBoundingClientRect().bottom);
      expect(tableBounds.bottom).to.be.at.most(controls.getBoundingClientRect().top);
    });

    it('should keep the year table above the extra controls', async () => {
      el.requireConfirmation = true;
      el.showPicker();
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve));

      const calendar = el.renderRoot.querySelector<Calendar>('sl-calendar')!;
      calendar.view = 'year';
      await calendar.updateComplete;

      const selector = calendar.renderRoot.querySelector<RenderRootElement>('sl-select-year')!;
      await selector.updateComplete;

      const table = selector.renderRoot.querySelector('table')!,
        controls = el.renderRoot.querySelector('sl-button-bar')!,
        tableBounds = table.getBoundingClientRect();

      expect(tableBounds.height).to.be.greaterThan(0);
      expect(tableBounds.bottom).to.be.at.most(selector.getBoundingClientRect().bottom);
      expect(tableBounds.bottom).to.be.at.most(controls.getBoundingClientRect().top);
    });

    it('should not show calendar initially', () => {
      const dialog = el.renderRoot.querySelector<HTMLDialogElement>('dialog');

      expect(dialog).to.exist;
      expect(dialog!.open).to.be.false;
    });

    it('should size the localized header and keep the visible dates aligned after opening', async () => {
      el.locale = 'nl-NL';
      await el.updateComplete;
      el.showPicker();
      await el.updateComplete;

      const calendar = el.renderRoot.querySelector<Calendar>('sl-calendar')!;
      await calendar.updateComplete;
      const selectDay = calendar.renderRoot.querySelector('sl-select-day')!;

      await vi.waitFor(() => {
        expect(selectDay.style.getPropertyValue('--_header-inline-size')).not.to.equal('');
        const scroller = selectDay.renderRoot.querySelector<HTMLElement>('.scroller')!,
          month = selectDay.renderRoot.querySelector('sl-month-view:not([inert])')!,
          label = selectDay.renderRoot.querySelector<HTMLElement>('.current-month sl-format-date')!;

        expect(month.getBoundingClientRect().left).to.be.closeTo(
          scroller.getBoundingClientRect().left,
          1
        );
        expect(label.scrollWidth).to.be.at.most(label.clientWidth + 1);
      });
    });

    it('should show full month names in the picker at a 320px viewport', async () => {
      await page.viewport(320, 600);
      try {
        el.locale = 'en-GB';
        el.month = new Date(2024, 1, 1);
        el.style.cssText = 'margin: 8px; font-family: Arial, sans-serif; font-size: 16px';
        await el.updateComplete;
        el.showPicker();
        await el.updateComplete;
        const calendar = el.renderRoot.querySelector<Calendar>('sl-calendar')!;
        await calendar.updateComplete;
        const selectDay = calendar.renderRoot.querySelector('sl-select-day')!;

        for (const month of [1, 8, 10, 11]) {
          calendar.month = new Date(2024, month, 1);
          await calendar.updateComplete;
          await selectDay.updateComplete;
          await Promise.all(
            Array.from(selectDay.renderRoot.querySelectorAll('sl-format-date')).map(
              label => label.updateComplete
            )
          );
          await vi.waitFor(() => {
            expect(selectDay.style.getPropertyValue('--_header-inline-size')).not.to.equal('');
            const label = selectDay.renderRoot.querySelector<HTMLElement>(
                '.current-month sl-format-date'
              )!,
              year = selectDay.renderRoot.querySelector('.current-year')!.getBoundingClientRect(),
              arrows = selectDay.renderRoot.querySelector('.arrows')!.getBoundingClientRect();
            expect(label.scrollWidth).to.be.at.most(label.clientWidth + 1);
            expect(label.getBoundingClientRect().right).to.be.at.most(year.left);
            expect(year.right).to.be.at.most(arrows.left);
            expect(arrows.right).to.be.at.most(window.innerWidth);
          });
        }
      } finally {
        el.hidePicker();
        await page.viewport(1024, 768);
      }
    });

    it('should render the calendar when the dialog is opened', async () => {
      const dialog = el.renderRoot.querySelector<HTMLDialogElement>('dialog');

      expect(dialog!.open).to.be.false;
      expect(dialog).not.to.contain('sl-calendar');

      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(dialog!.open).to.be.true;
      expect(dialog).to.contain('sl-calendar');
    });

    it('should announce the previous month and year with a default calendar', async () => {
      el = await fixture(html`
        <sl-date-field aria-label="Date" locale="en-US" month="2026-01-01"></sl-date-field>
      `);

      el.showPicker();
      await vi.waitFor(() => expect(el.dialog?.matches(':modal')).to.be.true);

      await el.calendar!.updateComplete;

      const selectDay = el.calendar!.renderRoot.querySelector<RenderRootElement>('sl-select-day')!;
      await selectDay.updateComplete;
      const ariaNotify = spy(Document.prototype, 'ariaNotify');
      selectDay.renderRoot.querySelector<HTMLElement>('sl-button.previous-month')!.click();

      try {
        await vi.waitFor(() => expect(ariaNotify).to.have.been.calledWith('December 2025'), {
          timeout: 2000
        });
      } finally {
        ariaNotify.restore();
      }
    });

    it('should announce the next month and year with a default calendar', async () => {
      el = await fixture(html`
        <sl-date-field aria-label="Date" locale="en-US" month="2026-01-01"></sl-date-field>
      `);

      el.showPicker();
      await vi.waitFor(() => expect(el.dialog?.matches(':modal')).to.be.true);

      await el.calendar!.updateComplete;

      const selectDay = el.calendar!.renderRoot.querySelector<RenderRootElement>('sl-select-day')!;
      await selectDay.updateComplete;
      const ariaNotify = spy(Document.prototype, 'ariaNotify');
      selectDay.renderRoot.querySelector<HTMLElement>('sl-button.next-month')!.click();

      try {
        await vi.waitFor(() => expect(ariaNotify).to.have.been.calledWith('February 2026'), {
          timeout: 2000
        });
      } finally {
        ariaNotify.restore();
      }
    });

    it('should announce the previous month and year with a custom calendar', async () => {
      el = await fixture(html`
        <sl-date-field aria-label="Date" locale="en-US" month="2026-01-01">
          <sl-calendar slot="calendar" locale="en-US" month="2026-01-01"></sl-calendar>
        </sl-date-field>
      `);

      el.showPicker();
      await vi.waitFor(() => expect(el.dialog?.matches(':modal')).to.be.true);

      await el.calendar!.updateComplete;

      const selectDay = el.calendar!.renderRoot.querySelector<RenderRootElement>('sl-select-day')!;
      await selectDay.updateComplete;
      const ariaNotify = spy(Document.prototype, 'ariaNotify');
      selectDay.renderRoot.querySelector<HTMLElement>('sl-button.previous-month')!.click();

      try {
        await vi.waitFor(() => expect(ariaNotify).to.have.been.calledWith('December 2025'), {
          timeout: 2000
        });
      } finally {
        ariaNotify.restore();
      }
    });

    it('should announce the next month and year with a custom calendar', async () => {
      el = await fixture(html`
        <sl-date-field aria-label="Date" locale="en-US" month="2026-01-01">
          <sl-calendar slot="calendar" locale="en-US" month="2026-01-01"></sl-calendar>
        </sl-date-field>
      `);

      el.showPicker();
      await vi.waitFor(() => expect(el.dialog?.matches(':modal')).to.be.true);

      await el.calendar!.updateComplete;

      const selectDay = el.calendar!.renderRoot.querySelector<RenderRootElement>('sl-select-day')!;
      await selectDay.updateComplete;
      const ariaNotify = spy(Document.prototype, 'ariaNotify');
      selectDay.renderRoot.querySelector<HTMLElement>('sl-button.next-month')!.click();

      try {
        await vi.waitFor(() => expect(ariaNotify).to.have.been.calledWith('February 2026'), {
          timeout: 2000
        });
      } finally {
        ariaNotify.restore();
      }
    });

    it('should cancel a pending open when hidePicker is called before updateComplete resolves', async () => {
      const dialog = el.renderRoot.querySelector<HTMLDialogElement>('dialog');

      el.showPicker();
      el.hidePicker();
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve));

      expect(dialog?.open).to.be.false;
      expect(el.renderRoot.querySelector('sl-calendar')).not.to.exist;
    });

    it('should keep dialog closed when toggled open and immediately closed', async () => {
      const dialog = el.renderRoot.querySelector<HTMLDialogElement>('dialog'),
        button = el.renderRoot.querySelector<HTMLElement>('sl-field-button');

      button?.click();
      button?.click();
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve));

      expect(dialog?.open).to.be.false;
      expect(el.renderRoot.querySelector('sl-calendar')).not.to.exist;
    });

    it('should hide the extra controls area when there are no actions', async () => {
      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      const dialog = el.renderRoot.querySelector<HTMLDialogElement>('dialog');

      expect(dialog!.open).to.be.true;
      expect(dialog).to.contain('sl-calendar');

      const buttonBar = el.renderRoot.querySelector('sl-button-bar');
      expect(buttonBar).not.to.exist;
    });

    it('should close dialog when calendar date is selected', async () => {
      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      const calendar = el.renderRoot.querySelector<HTMLElement>('sl-calendar')!;
      calendar.dispatchEvent(
        new CustomEvent('sl-change', {
          detail: new Date(2023, 5, 15),
          bubbles: true,
          composed: true
        })
      );
      await el.updateComplete;

      expect(el.renderRoot.querySelector('dialog')?.open).to.be.false;
    });

    it('should stop Escape key propagation', async () => {
      const onKeydown = spy();

      document.addEventListener('keydown', onKeydown);

      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));
      await userEvent.type(el.renderRoot.querySelector('dialog')!, '{Escape}');

      expect(onKeydown).not.to.have.been.called;

      document.removeEventListener('keydown', onKeydown);
    });

    it('should pass selected date to calendar', async () => {
      const testDate = new Date(2023, 5, 15);
      el.value = testDate;
      await el.updateComplete;

      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      const calendar = el.renderRoot.querySelector('sl-calendar');
      expect(calendar).to.exist;
      expect(calendar?.selected).to.equalDate(testDate);
    });

    it('should pass show-week-numbers to calendar', async () => {
      el.showWeekNumbers = true;
      await el.updateComplete;

      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(el.renderRoot.querySelector('sl-calendar')).to.have.attribute('show-week-numbers');
    });

    it('should pass first-day-of-week to calendar', async () => {
      el.firstDayOfWeek = 0;
      await el.updateComplete;

      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(el.renderRoot.querySelector('sl-calendar')).to.have.attribute(
        'first-day-of-week',
        '0'
      );
    });

    it('should pass min to calendar', async () => {
      const minDate = new Date(2023, 0, 1);
      el.min = minDate;
      await el.updateComplete;

      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(el.renderRoot.querySelector('sl-calendar')).to.have.attribute(
        'min',
        minDate.toISOString()
      );
    });

    it('should pass max to calendar', async () => {
      const maxDate = new Date(2023, 11, 31);
      el.max = maxDate;
      await el.updateComplete;

      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(el.renderRoot.querySelector('sl-calendar')).to.have.attribute(
        'max',
        maxDate.toISOString()
      );
    });

    it('should keep the max date selectable when value is the first day of the month with a non-midnight time', async () => {
      el.min = new Date(2027, 3, 1);
      el.max = new Date(2027, 6, 31);
      el.value = new Date(2027, 6, 1, 12, 0, 0);
      await el.updateComplete;

      el.showPicker();
      const day31Button = await getMaxDateButton();

      expect(day31Button.disabled).to.be.false;

      day31Button.click();
      await el.updateComplete;

      expect(el.value).to.equalDate(new Date(2027, 6, 31));
    });

    it('should keep max selectable after editing July 2 to July 1 with the keyboard and reloading the saved value', async () => {
      const min = new Date(2027, 3, 1),
        max = new Date(2027, 6, 31);
      el.min = min;
      el.max = max;
      el.value = new Date(2027, 6, 2);
      await el.updateComplete;

      el.showPicker();
      expect((await getMaxDateButton()).disabled).to.be.false;
      el.hidePicker();
      await vi.waitFor(() => expect(el.renderRoot.querySelector('sl-calendar')).to.be.null);

      const onChange = spy();
      el.addEventListener('sl-change', onChange);

      el.renderRoot.querySelector<HTMLElement>('[role="spinbutton"][aria-label="Day"]')!.focus();
      await userEvent.keyboard('{ArrowDown}{Tab}');
      await el.updateComplete;

      expect(el.value).to.equalDate(new Date(2027, 6, 1));
      expect(el.value?.getHours()).to.equal(0);
      expect(onChange).to.have.been.called;
      expect((onChange.lastCall.args[0] as CustomEvent<Date>).detail).to.equalDate(
        new Date(2027, 6, 1)
      );

      // Simulate saving and reopening the form with the persisted date.
      const savedValue = new Date(el.value.getTime());
      el = await fixture(html`
        <sl-date-field required aria-label="Date" .min=${min} .max=${max} .value=${savedValue}>
        </sl-date-field>
      `);
      el.showPicker();

      const day31Button = await getMaxDateButton();
      expect(day31Button.disabled).to.be.false;
      day31Button.click();
      await el.updateComplete;

      expect(el.value).to.equalDate(max);
      expect(el.valid).to.be.true;
    });

    it('should pass month to calendar', async () => {
      const monthDate = new Date(2023, 5, 1);
      el.month = monthDate;
      await el.updateComplete;

      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(el.renderRoot.querySelector('sl-calendar')).to.have.attribute(
        'month',
        monthDate.toISOString()
      );
    });

    it('should have show-today on calendar', async () => {
      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(el.renderRoot.querySelector('sl-calendar')).to.have.attribute('show-today');
    });

    it("should focus today's date when dialog opens", async () => {
      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve, 50));

      const calendar = el.renderRoot.querySelector<HTMLElement>('sl-calendar'),
        selectDay = calendar?.shadowRoot?.querySelector<HTMLElement>('sl-select-day'),
        monthView = selectDay?.shadowRoot?.querySelector<HTMLElement>('sl-month-view[autofocus]');

      expect(monthView?.shadowRoot?.activeElement).to.exist;
      expect(monthView?.shadowRoot?.activeElement).to.have.attribute('aria-current', 'date');
    });

    for (const [year, month, lastDay] of [
      [2026, 3, 30],
      [2026, 1, 28],
      [2028, 1, 29]
    ]) {
      it(`should open month ${month + 1}/${year} on the first attempt from January 31, including after reopening`, async () => {
        const value = new Date(year, 0, 31),
          onChange = vi.fn<(event: Event) => void>();

        el.value = value;
        el.addEventListener('sl-change', onChange);
        await el.updateComplete;

        for (let attempt = 0; attempt < 2; attempt++) {
          el.showPicker();
          await el.updateComplete;
          await new Promise(resolve => setTimeout(resolve, 50));

          const calendar = el.renderRoot.querySelector<Calendar>('sl-calendar')!,
            selectDay = calendar.renderRoot.querySelector('sl-select-day')!;

          selectDay.renderRoot.querySelector<HTMLElement>('.current-month')!.click();
          await calendar.updateComplete;
          await new Promise(resolve => requestAnimationFrame(resolve));

          const monthButtons = calendar.renderRoot
            .querySelector<RenderRootElement>('sl-select-month')!
            .renderRoot.querySelectorAll<HTMLButtonElement>('button');

          monthButtons[month].click();
          await calendar.updateComplete;
          await new Promise(resolve => requestAnimationFrame(resolve));

          expect(calendar.view).to.equal('day');
          expect(calendar.month).to.equalDate(new Date(year, month, lastDay));
          expect(selectDay.month).to.equalDate(new Date(year, month, lastDay));
          expect(calendar.selected).to.equalDate(value);
          expect(el.value).to.equalDate(value);
          expect(onChange).not.toHaveBeenCalled();

          el.hidePicker();
          await el.updateComplete;
        }
      });
    }

    it('should focus the first day of the selected month after choosing a month', async () => {
      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve, 50));

      const calendar = el.renderRoot.querySelector<RenderRootElement>('sl-calendar')!,
        selectDay = calendar.renderRoot.querySelector<RenderRootElement>('sl-select-day');

      selectDay?.renderRoot.querySelector<HTMLElement>('.current-month')?.click();
      await calendar.updateComplete;
      await new Promise(resolve => requestAnimationFrame(resolve));

      const monthButtons = calendar.renderRoot
        .querySelector<RenderRootElement>('sl-select-month')
        ?.renderRoot.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');

      monthButtons?.[5]?.click();
      await calendar.updateComplete;
      await new Promise(resolve => requestAnimationFrame(resolve));

      const monthView = calendar.renderRoot
          .querySelector<RenderRootElement>('sl-select-day')
          ?.renderRoot.querySelector<RenderRootElement>('sl-month-view:not([inert])'),
        activeButton = monthView?.renderRoot.activeElement as HTMLButtonElement | null,
        activeDateCell = activeButton?.closest<HTMLElement>('td[data-date]'),
        activeDate = activeDateCell?.dataset.date
          ? new Date(activeDateCell.dataset.date)
          : undefined;

      expect(activeDate).to.exist;
      expect(activeDate?.getMonth()).to.equal(5);
      expect(activeDate?.getDate()).to.equal(1);
    });

    it('should focus the selected day after choosing the current month with an existing selection', async () => {
      el.value = new Date(2026, 2, 14);
      await el.updateComplete;

      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve, 50));

      const calendar = el.renderRoot.querySelector<RenderRootElement>('sl-calendar')!,
        selectDay = calendar.renderRoot.querySelector<RenderRootElement>('sl-select-day');

      selectDay?.renderRoot.querySelector<HTMLElement>('.current-month')?.click();
      await calendar.updateComplete;
      await new Promise(resolve => requestAnimationFrame(resolve));

      const monthButtons = calendar.renderRoot
        .querySelector<RenderRootElement>('sl-select-month')
        ?.renderRoot.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');

      monthButtons?.[2]?.click();
      await calendar.updateComplete;
      await new Promise(resolve => requestAnimationFrame(resolve));

      const monthView = calendar.renderRoot
          .querySelector<RenderRootElement>('sl-select-day')
          ?.renderRoot.querySelector<RenderRootElement>('sl-month-view:not([inert])'),
        activeButton = monthView?.renderRoot.activeElement as HTMLButtonElement | null,
        activeDateCell = activeButton?.closest<HTMLElement>('td[data-date]'),
        activeDate = activeDateCell?.dataset.date
          ? new Date(activeDateCell.dataset.date)
          : undefined;

      expect(activeDate).to.exist;
      expect(activeDate?.getMonth()).to.equal(2);
      expect(activeDate?.getDate()).to.equal(14);
    });

    it('should focus the selected day after choosing the current year with an existing selection', async () => {
      el.value = new Date(2026, 2, 14);
      await el.updateComplete;

      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve, 50));

      const calendar = el.renderRoot.querySelector<RenderRootElement>('sl-calendar')!,
        selectDay = calendar.renderRoot.querySelector<RenderRootElement>('sl-select-day');

      selectDay?.renderRoot.querySelector<HTMLElement>('.current-year')?.click();
      await calendar.updateComplete;
      await new Promise(resolve => requestAnimationFrame(resolve));

      const yearButtons = calendar.renderRoot
        .querySelector<RenderRootElement>('sl-select-year')
        ?.renderRoot.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');

      yearButtons?.[5]?.click();
      await calendar.updateComplete;
      await new Promise(resolve => requestAnimationFrame(resolve));

      const monthView = calendar.renderRoot
          .querySelector<RenderRootElement>('sl-select-day')
          ?.renderRoot.querySelector<RenderRootElement>('sl-month-view:not([inert])'),
        activeButton = monthView?.renderRoot.activeElement as HTMLButtonElement | null,
        activeDateCell = activeButton?.closest<HTMLElement>('td[data-date]'),
        activeDate = activeDateCell?.dataset.date
          ? new Date(activeDateCell.dataset.date)
          : undefined;

      expect(activeDate).to.exist;
      expect(activeDate?.getMonth()).to.equal(2);
      expect(activeDate?.getDate()).to.equal(14);
    });

    it('should focus the first day of the selected month after choosing the current year with a first-day selection', async () => {
      el.value = new Date(2026, 2, 1);
      await el.updateComplete;

      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve, 50));

      const calendar = el.renderRoot.querySelector<RenderRootElement>('sl-calendar')!,
        selectDay = calendar.renderRoot.querySelector<RenderRootElement>('sl-select-day');

      selectDay?.renderRoot.querySelector<HTMLElement>('.current-year')?.click();
      await calendar.updateComplete;
      await new Promise(resolve => requestAnimationFrame(resolve));

      const yearButtons = calendar.renderRoot
        .querySelector<RenderRootElement>('sl-select-year')
        ?.renderRoot.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');

      yearButtons?.[7]?.click();
      await calendar.updateComplete;
      await new Promise(resolve => requestAnimationFrame(resolve));

      const monthView = calendar.renderRoot
          .querySelector<RenderRootElement>('sl-select-day')
          ?.renderRoot.querySelector<RenderRootElement>('sl-month-view:not([inert])'),
        activeButton = monthView?.renderRoot.activeElement as HTMLButtonElement | null,
        activeDateCell = activeButton?.closest<HTMLElement>('td[data-date]'),
        activeDate = activeDateCell?.dataset.date
          ? new Date(activeDateCell.dataset.date)
          : undefined;

      expect(activeDate).to.exist;
      expect(activeDate?.getFullYear()).to.equal(2028);
      expect(activeDate?.getMonth()).to.equal(2);
      expect(activeDate?.getDate()).to.equal(1);
    });

    it('should focus the first selectable day when the first day is disabled', async () => {
      el.min = new Date(2026, 5, 3);
      await el.updateComplete;

      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve, 50));

      const calendar = el.renderRoot.querySelector<RenderRootElement>('sl-calendar')!,
        selectDay = calendar.renderRoot.querySelector<RenderRootElement>('sl-select-day');

      selectDay?.renderRoot.querySelector<HTMLElement>('.current-month')?.click();
      await calendar.updateComplete;
      await new Promise(resolve => requestAnimationFrame(resolve));

      const monthButtons = calendar.renderRoot
        .querySelector<RenderRootElement>('sl-select-month')
        ?.renderRoot.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');

      monthButtons?.[0]?.click();
      await calendar.updateComplete;
      await new Promise(resolve => requestAnimationFrame(resolve));

      const monthView = calendar.renderRoot
          .querySelector<RenderRootElement>('sl-select-day')
          ?.renderRoot.querySelector<RenderRootElement>('sl-month-view:not([inert])'),
        activeButton = monthView?.renderRoot.activeElement as HTMLButtonElement | null,
        activeDateCell = activeButton?.closest<HTMLElement>('td[data-date]'),
        activeDate = activeDateCell?.dataset.date
          ? new Date(activeDateCell.dataset.date)
          : undefined;

      expect(activeDate).to.exist;
      expect(activeDate?.getMonth()).to.equal(5);
      expect(activeDate?.getDate()).to.equal(3);
    });

    it('should emit sl-change when calendar date is selected', async () => {
      const onChange = spy();

      el.addEventListener('sl-change', onChange);
      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      const testDate = new Date(2023, 5, 15);
      const calendar = el.renderRoot.querySelector<HTMLElement>('sl-calendar')!;
      calendar.dispatchEvent(
        new CustomEvent('sl-change', {
          detail: testDate,
          bubbles: true,
          composed: true
        })
      );

      expect(onChange).to.have.been.calledOnce;
      // oxlint-disable-next-line typescript/no-unsafe-member-access
      expect(onChange.firstCall.args[0].detail).to.equalDate(testDate);
    });

    it('should update value when calendar date is selected', async () => {
      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      const testDate = new Date(2023, 5, 15);
      const calendar = el.renderRoot.querySelector<HTMLElement>('sl-calendar')!;
      calendar.dispatchEvent(
        new CustomEvent('sl-change', {
          detail: testDate,
          bubbles: true,
          composed: true
        })
      );

      expect(el.value).to.equalDate(testDate);
    });

    it('should set time to 00:00:00 when date is selected', async () => {
      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      const calendar = el.renderRoot.querySelector<HTMLElement>('sl-calendar')!;
      calendar.dispatchEvent(
        new CustomEvent('sl-change', {
          detail: new Date(2023, 5, 15, 12, 30, 45),
          bubbles: true,
          composed: true
        })
      );

      expect(el.value?.getHours()).to.equal(0);
      expect(el.value?.getMinutes()).to.equal(0);
      expect(el.value?.getSeconds()).to.equal(0);
    });

    it('should focus first spinbutton after calendar date selection', async () => {
      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      const calendar = el.renderRoot.querySelector<HTMLElement>('sl-calendar')!;
      calendar.dispatchEvent(
        new CustomEvent('sl-change', {
          detail: new Date(2023, 5, 15),
          bubbles: true,
          composed: true
        })
      );
      await new Promise(resolve => setTimeout(resolve, 100));

      const firstSpan = el.renderRoot.querySelector('span[role="spinbutton"]');
      expect((el.renderRoot as ShadowRoot).activeElement).to.equal(firstSpan);
    });

    it('should emit sl-focus when component gains focus', () => {
      const onFocus = spy();
      el.addEventListener('sl-focus', onFocus);

      const firstSpan = el.renderRoot.querySelector<HTMLElement>('span[role="spinbutton"]')!;
      firstSpan.focus();

      expect(onFocus).to.have.been.calledOnce;
    });

    it('should not emit sl-focus again when moving focus between date parts', () => {
      const onFocus = spy();
      el.addEventListener('sl-focus', onFocus);

      const spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');
      spans[0].focus();
      spans[1].focus();
      spans[2].focus();

      expect(onFocus).to.have.been.calledOnce;
    });

    it('should emit sl-blur when component loses focus', () => {
      const onBlur = spy();
      el.addEventListener('sl-blur', onBlur);

      const firstSpan = el.renderRoot.querySelector<HTMLElement>('span[role="spinbutton"]')!;
      firstSpan.focus();
      firstSpan.blur();

      expect(onBlur).to.have.been.calledOnce;
    });

    it('should not emit sl-blur when moving focus between date parts', () => {
      const onBlur = spy();
      el.addEventListener('sl-blur', onBlur);

      const spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');
      spans[0].focus();
      spans[1].focus();
      spans[2].focus();

      expect(onBlur).not.to.have.been.called;
    });
  });

  describe('dialog focus management', () => {
    let dialog: HTMLDialogElement;

    beforeEach(async () => {
      el = await fixture(html`<sl-date-field aria-label="Date"></sl-date-field>`);

      el.renderRoot.querySelector<HTMLElement>('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      dialog = el.renderRoot.querySelector('dialog')!;
    });

    it('should close the dialog and return focus to field button on Escape', async () => {
      expect(dialog.open).to.be.true;

      await userEvent.keyboard('{Escape}');
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve));

      expect(dialog.open).to.be.false;

      const fieldButton = el.renderRoot.querySelector('sl-field-button');
      expect(fieldButton?.matches(':focus-within')).to.be.true;
    });

    it('should open the dialog as a modal', () => {
      expect(dialog).to.match(':modal');
    });

    it('should close the dialog when clicking the backdrop', async () => {
      expect(dialog.open).to.be.true;

      const rect = dialog.getBoundingClientRect();

      // Simulate a click outside the dialog rect (on the backdrop)
      dialog.dispatchEvent(
        new MouseEvent('click', {
          bubbles: true,
          composed: true,
          clientX: rect.left - 10,
          clientY: rect.top - 10
        })
      );
      await el.updateComplete;

      expect(dialog.open).to.be.false;
    });

    it('should not close the dialog when clicking inside it', async () => {
      expect(dialog.open).to.be.true;

      const rect = dialog.getBoundingClientRect();

      // Simulate a click inside the dialog rect
      dialog.dispatchEvent(
        new MouseEvent('click', {
          bubbles: true,
          composed: true,
          clientX: rect.left + rect.width / 2,
          clientY: rect.top + rect.height / 2
        })
      );
      await el.updateComplete;

      expect(dialog.open).to.be.true;
    });

    it('should keep the dialog open when Tab is pressed within the calendar', async () => {
      expect(dialog.open).to.be.true;

      await userEvent.keyboard('{Tab}');
      await el.updateComplete;

      expect(dialog.open).to.be.true;
    });

    it('should keep the dialog open when Shift+Tab is pressed within the calendar', async () => {
      expect(dialog.open).to.be.true;

      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
      await el.updateComplete;

      expect(dialog.open).to.be.true;
    });

    it('should only open the dialog once when showPicker is called multiple times rapidly', async () => {
      // Close the dialog first (it was opened in beforeEach)
      el.hidePicker();
      await el.updateComplete;
      expect(dialog.open).to.be.false;

      // Call showPicker multiple times rapidly
      el.showPicker();
      el.showPicker();
      el.showPicker();
      await new Promise(resolve => setTimeout(resolve));

      expect(dialog.open).to.be.true;

      // Verify there's only one calendar rendered (not multiple)
      const calendars = el.renderRoot.querySelectorAll('sl-calendar');
      expect(calendars).to.have.length(1);
    });
  });

  describe('form integration', () => {
    it('should use ElementInternals for form association', async () => {
      const form = await fixture(html`
        <form>
          <sl-date-field aria-label="Date" name="date"></sl-date-field>
        </form>
      `);
      el = form.querySelector('sl-date-field')!;

      expect(el.elementInternals).to.exist;
      expect(el.elementInternals.form).to.equal(form);
    });

    it('should have role="group" on internals', async () => {
      el = await fixture(html`<sl-date-field aria-label="Date"></sl-date-field>`);

      expect(el.elementInternals.role).to.equal('group');
    });

    it('should update validity when value changes', async () => {
      el = await fixture(html`<sl-date-field aria-label="Date" required></sl-date-field>`);

      expect(el.valid).to.be.false;

      el.value = new Date(2023, 5, 15);
      await el.updateComplete;

      expect(el.valid).to.be.true;
    });

    it('should report form value as ISO string', async () => {
      const form = await fixture(html`
        <form>
          <sl-date-field
            aria-label="Date"
            name="date"
            .value=${new Date(2026, 2, 14)}></sl-date-field>
        </form>
      `);
      el = form.querySelector('sl-date-field')!;
      await el.updateComplete;

      expect(el.formValue).to.equal('2026-03-14');
    });

    it('should clear inputs when formValue is set to undefined externally', async () => {
      el = await fixture(
        html`<sl-date-field aria-label="Date" .value=${new Date(2023, 2, 31)}></sl-date-field>`
      );
      await el.updateComplete;

      const spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');

      spans[0].focus();
      await userEvent.keyboard('{ArrowUp}');
      await el.updateComplete;

      expect(el.value).to.be.undefined;
      expect(el.dateParts).to.deep.equal({ month: 4, day: 31, year: 2023 });

      el.formValue = undefined;
      await el.updateComplete;

      expect(el.dateParts).to.deep.equal({});
      expect(spans[0]).to.have.trimmed.text('MM');
      expect(spans[1]).to.have.trimmed.text('DD');
      expect(spans[2]).to.have.trimmed.text('YYYY');
    });
  });

  describe('accessibility', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-date-field aria-label="Date"></sl-date-field>`);
    });

    it('should have aria-controls on the calendar button', () => {
      const button = el.renderRoot.querySelector('sl-field-button'),
        dialog = el.renderRoot.querySelector('dialog');

      expect(button).to.have.attribute('aria-controls', dialog?.id);
    });

    it('should have aria-expanded false on the calendar button by default', () => {
      const button = el.renderRoot.querySelector('sl-field-button');

      expect(button).to.have.attribute('aria-expanded', 'false');
    });

    it('should have aria-expanded true on the calendar button when the dialog is open', async () => {
      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));
      await el.updateComplete;

      const button = el.renderRoot.querySelector('sl-field-button');

      expect(button).to.have.attribute('aria-expanded', 'true');
    });

    it('should have aria-haspopup dialog on the calendar button', () => {
      const button = el.renderRoot.querySelector('sl-field-button');

      expect(button).to.have.attribute('aria-haspopup', 'dialog');
    });

    it('should have aria-label on calendar button', () => {
      const button = el.renderRoot.querySelector('sl-field-button');

      expect(button).to.have.attribute('aria-label');
    });

    it('should have tabindex 0 on calendar button', () => {
      const button = el.renderRoot.querySelector('sl-field-button');

      expect(button).to.have.attribute('tabindex', '0');
    });

    it('should have tabindex -1 on calendar button when disabled', async () => {
      el.disabled = true;
      await el.updateComplete;

      const button = el.renderRoot.querySelector('sl-field-button');

      expect(button).to.have.attribute('tabindex', '-1');
    });

    it('should have tabindex -1 on calendar button when readonly', async () => {
      el.readonly = true;
      await el.updateComplete;

      const button = el.renderRoot.querySelector('sl-field-button');

      expect(button).to.have.attribute('tabindex', '-1');
    });

    it('should have role="spinbutton" on each date part', () => {
      const spans = el.renderRoot.querySelectorAll('span[role="spinbutton"]');

      expect(spans).to.have.length(3);
      spans.forEach(input => expect(input).to.have.attribute('role', 'spinbutton'));
    });

    it('should have aria-label on each spinbutton', () => {
      const spans = el.renderRoot.querySelectorAll('span[role="spinbutton"]');

      spans.forEach(input => expect(input).to.have.attribute('aria-label'));
    });

    it('should have aria-valuemin and aria-valuemax on each spinbutton', () => {
      const spans = el.renderRoot.querySelectorAll('span[role="spinbutton"]');

      spans.forEach(input => {
        expect(input).to.have.attribute('aria-valuemin');
        expect(input).to.have.attribute('aria-valuemax');
      });

      // en-US: month, day, year
      expect(spans[0]).to.have.attribute('aria-valuemin', '1');
      expect(spans[0]).to.have.attribute('aria-valuemax', '12');
      expect(spans[1]).to.have.attribute('aria-valuemin', '1');
      expect(spans[1]).to.have.attribute('aria-valuemax', '31');
      expect(spans[2]).to.have.attribute('aria-valuemin', '1');
      expect(spans[2]).to.have.attribute('aria-valuemax', '9999');
    });

    it('should have aria-valuenow when part has a value', async () => {
      el.value = new Date(2026, 2, 14);
      await el.updateComplete;

      const spans = el.renderRoot.querySelectorAll('span[role="spinbutton"]');

      // en-US: month=3, day=14, year=2026
      expect(spans[0]).to.have.attribute('aria-valuenow', '3');
      expect(spans[1]).to.have.attribute('aria-valuenow', '14');
      expect(spans[2]).to.have.attribute('aria-valuenow', '2026');
    });

    it('should have aria-valuetext on each spinbutton', async () => {
      el.value = new Date(2026, 2, 14);
      await el.updateComplete;

      const spans = el.renderRoot.querySelectorAll('span[role="spinbutton"]');

      expect(spans[0]).to.have.attribute('aria-valuetext', 'March');
      expect(spans[1]).to.have.attribute('aria-valuetext', '14');
      expect(spans[2]).to.have.attribute('aria-valuetext', '2026');
    });

    it('should use the padded number for aria-valuetext when month is out of range', async () => {
      el = await fixture(html`<sl-date-field aria-label="Date"></sl-date-field>`);
      const spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');

      // Type "0" in the month part to get month value 0 (out of range)
      spans[0].focus();
      await userEvent.keyboard('0');
      await el.updateComplete;

      expect(spans[0]).to.have.attribute('aria-valuetext', '00');
    });

    it('should have aria-valuetext "Empty" when no value is set', () => {
      const spans = el.renderRoot.querySelectorAll('span[role="spinbutton"]');

      spans.forEach(span => expect(span).to.have.attribute('aria-valuetext', 'Empty'));
    });

    it('should have inputmode="numeric" on each spinbutton', () => {
      const spans = el.renderRoot.querySelectorAll('span[role="spinbutton"]');

      spans.forEach(input => expect(input).to.have.attribute('inputmode', 'numeric'));
    });

    it('should have tabindex 0 on the first spinbutton by default', () => {
      const spans = el.renderRoot.querySelectorAll('span[role="spinbutton"]');

      expect(spans[0]).to.have.attribute('tabindex', '0');
    });

    it('should have tabindex -1 on non-active spinbuttons', () => {
      const spans = el.renderRoot.querySelectorAll('span[role="spinbutton"]');

      expect(spans[1]).to.have.attribute('tabindex', '-1');
      expect(spans[2]).to.have.attribute('tabindex', '-1');
    });

    it('should move tabindex 0 to the focused spinbutton', async () => {
      const spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');

      spans[1].focus();
      await el.updateComplete;

      expect(spans[0]).to.have.attribute('tabindex', '-1');
      expect(spans[1]).to.have.attribute('tabindex', '0');
      expect(spans[2]).to.have.attribute('tabindex', '-1');
    });

    it('should update roving tabindex when navigating with arrow keys', async () => {
      const spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');

      spans[0].focus();
      await userEvent.keyboard('{ArrowRight}');
      await el.updateComplete;

      expect(spans[0]).to.have.attribute('tabindex', '-1');
      expect(spans[1]).to.have.attribute('tabindex', '0');
    });

    it('should clear the selection when focus leaves all date parts', async () => {
      el.value = new Date(2026, 2, 14);
      await el.updateComplete;

      const spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');

      spans[0].focus();
      await new Promise(resolve => setTimeout(resolve));

      const selection = el.renderRoot.ownerDocument.getSelection()!;
      expect(selection.rangeCount).to.be.greaterThan(0);

      spans[0].blur();

      expect(selection.rangeCount).to.equal(0);
    });

    it('should set has-focus state when a spinbutton is focused', async () => {
      const spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');

      expect(el.elementInternals.states.has('has-focus')).to.be.false;

      spans[0].focus();
      await el.updateComplete;

      expect(el.elementInternals.states.has('has-focus')).to.be.true;
    });

    it('should maintain has-focus state when moving between spinbuttons', async () => {
      const spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');

      spans[0].focus();
      await el.updateComplete;

      expect(el.elementInternals.states.has('has-focus')).to.be.true;

      spans[1].focus();
      await el.updateComplete;

      expect(el.elementInternals.states.has('has-focus')).to.be.true;
    });

    it('should remove has-focus state when focus leaves all spinbuttons', async () => {
      const spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');

      spans[0].focus();
      await el.updateComplete;

      expect(el.elementInternals.states.has('has-focus')).to.be.true;

      spans[0].blur();
      await el.updateComplete;

      expect(el.elementInternals.states.has('has-focus')).to.be.false;
    });
  });

  describe('text selection', () => {
    async function waitForSelection(): Promise<void> {
      await el.updateComplete;
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    }

    function expectCollapsedSelection(part: HTMLElement): void {
      const selection = el.ownerDocument.getSelection()!;

      expect(el.shadowRoot?.activeElement).to.equal(part);
      expect(selection.rangeCount).to.equal(1);
      expect(selection.isCollapsed).to.be.true;
      expect(selection.toString()).to.equal('');
    }

    it('should keep selection collapsed when navigating empty parts in en-US', async () => {
      el = await fixture(html`<sl-date-field aria-label="Date" locale="en-US"></sl-date-field>`);
      const spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');

      spans[0].focus();
      await waitForSelection();

      expectCollapsedSelection(spans[0]);

      await userEvent.keyboard('{ArrowRight}');
      await waitForSelection();

      expectCollapsedSelection(spans[1]);

      await userEvent.keyboard('{ArrowRight}');
      await waitForSelection();

      expectCollapsedSelection(spans[2]);

      await userEvent.keyboard('{ArrowLeft}');
      await waitForSelection();

      expectCollapsedSelection(spans[1]);

      await userEvent.keyboard('{ArrowLeft}');
      await waitForSelection();

      expectCollapsedSelection(spans[0]);
    });

    it('should keep selection collapsed when navigating filled parts in en-US', async () => {
      el = await fixture(html`
        <sl-date-field
          aria-label="Date"
          locale="en-US"
          .value=${new Date(2026, 2, 14)}></sl-date-field>
      `);
      const spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');

      spans[0].focus();
      await waitForSelection();

      expectCollapsedSelection(spans[0]);

      await userEvent.keyboard('{ArrowRight}');
      await waitForSelection();

      expectCollapsedSelection(spans[1]);

      await userEvent.keyboard('{ArrowRight}');
      await waitForSelection();

      expectCollapsedSelection(spans[2]);

      await userEvent.keyboard('{ArrowLeft}');
      await waitForSelection();

      expectCollapsedSelection(spans[1]);

      await userEvent.keyboard('{ArrowLeft}');
      await waitForSelection();

      expectCollapsedSelection(spans[0]);
    });

    it('should keep selection collapsed when navigating empty parts in en-GB', async () => {
      el = await fixture(html`<sl-date-field aria-label="Date" locale="en-GB"></sl-date-field>`);
      const spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');

      spans[0].focus();
      await waitForSelection();

      expectCollapsedSelection(spans[0]);

      await userEvent.keyboard('{ArrowRight}');
      await waitForSelection();

      expectCollapsedSelection(spans[1]);

      await userEvent.keyboard('{ArrowRight}');
      await waitForSelection();

      expectCollapsedSelection(spans[2]);

      await userEvent.keyboard('{ArrowLeft}');
      await waitForSelection();

      expectCollapsedSelection(spans[1]);

      await userEvent.keyboard('{ArrowLeft}');
      await waitForSelection();

      expectCollapsedSelection(spans[0]);
    });

    it('should keep selection collapsed when navigating filled parts in en-GB', async () => {
      el = await fixture(html`
        <sl-date-field
          aria-label="Date"
          locale="en-GB"
          .value=${new Date(2026, 2, 14)}></sl-date-field>
      `);
      const spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');

      spans[0].focus();
      await waitForSelection();

      expectCollapsedSelection(spans[0]);

      await userEvent.keyboard('{ArrowRight}');
      await waitForSelection();

      expectCollapsedSelection(spans[1]);

      await userEvent.keyboard('{ArrowRight}');
      await waitForSelection();

      expectCollapsedSelection(spans[2]);

      await userEvent.keyboard('{ArrowLeft}');
      await waitForSelection();

      expectCollapsedSelection(spans[1]);

      await userEvent.keyboard('{ArrowLeft}');
      await waitForSelection();

      expectCollapsedSelection(spans[0]);
    });

    it('should keep selection collapsed after editing the day', async () => {
      el = await fixture(html`<sl-date-field aria-label="Date" locale="en-GB"></sl-date-field>`);
      const span = el.renderRoot.querySelector<HTMLElement>(
        'span[role="spinbutton"][aria-label="Day"]'
      )!;

      span.focus();
      await waitForSelection();

      await userEvent.keyboard('1');
      await waitForSelection();

      expectCollapsedSelection(span);
      expect(span).to.have.attribute('aria-valuenow', '1');

      await userEvent.keyboard('{ArrowUp}');
      await waitForSelection();

      expectCollapsedSelection(span);
      expect(span).to.have.attribute('aria-valuenow', '2');

      await userEvent.keyboard('{Backspace}');
      await waitForSelection();

      expectCollapsedSelection(span);
      expect(span).to.have.attribute('aria-valuetext', 'Empty');
    });

    it('should keep selection collapsed after editing the month', async () => {
      el = await fixture(html`<sl-date-field aria-label="Date" locale="en-GB"></sl-date-field>`);
      const span = el.renderRoot.querySelector<HTMLElement>(
        'span[role="spinbutton"][aria-label="Month"]'
      )!;

      span.focus();
      await waitForSelection();

      await userEvent.keyboard('1');
      await waitForSelection();

      expectCollapsedSelection(span);
      expect(span).to.have.attribute('aria-valuenow', '1');

      await userEvent.keyboard('{ArrowUp}');
      await waitForSelection();

      expectCollapsedSelection(span);
      expect(span).to.have.attribute('aria-valuenow', '2');

      await userEvent.keyboard('{Backspace}');
      await waitForSelection();

      expectCollapsedSelection(span);
      expect(span).to.have.attribute('aria-valuetext', 'Empty');
    });

    it('should keep selection collapsed after editing the year', async () => {
      el = await fixture(html`<sl-date-field aria-label="Date" locale="en-GB"></sl-date-field>`);
      const span = el.renderRoot.querySelector<HTMLElement>(
        'span[role="spinbutton"][aria-label="Year"]'
      )!;

      span.focus();
      await waitForSelection();

      await userEvent.keyboard('1');
      await waitForSelection();

      expectCollapsedSelection(span);
      expect(span).to.have.attribute('aria-valuenow', '1');

      await userEvent.keyboard('{ArrowUp}');
      await waitForSelection();

      expectCollapsedSelection(span);
      expect(span).to.have.attribute('aria-valuenow', '2');

      await userEvent.keyboard('{Backspace}');
      await waitForSelection();

      expectCollapsedSelection(span);
      expect(span).to.have.attribute('aria-valuetext', 'Empty');
    });

    it('should not restore focus after leaving a part before the next animation frame', async () => {
      el = await fixture(html`<sl-date-field aria-label="Date"></sl-date-field>`);
      const span = el.renderRoot.querySelector<HTMLElement>('span[role="spinbutton"]')!,
        button = el.renderRoot.querySelector<HTMLElement>('sl-field-button')!;

      span.focus();
      button.focus();
      await waitForSelection();

      expect(el.shadowRoot?.activeElement).to.equal(button);
      expect(el.hasFocus).to.be.false;
    });
  });

  describe('keyboard entry', () => {
    let spans: NodeListOf<HTMLElement>;

    beforeEach(async () => {
      el = await fixture(html`<sl-date-field aria-label="Date"></sl-date-field>`);
      spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');
    });

    it('should show placeholder text on each part', () => {
      // en-US: MM, DD, YYYY
      expect(spans[0]).to.have.trimmed.text('MM');
      expect(spans[1]).to.have.trimmed.text('DD');
      expect(spans[2]).to.have.trimmed.text('YYYY');
    });

    it('should enter single digit in focused part', async () => {
      spans[0].focus();
      await userEvent.keyboard('5');

      expect(spans[0]).to.have.trimmed.text('05');
    });

    it('should keep the selection collapsed after entering a single digit', async () => {
      spans[0].focus();
      await userEvent.keyboard('5');

      await new Promise(resolve => requestAnimationFrame(resolve));

      const selection = document.getSelection();
      expect(selection?.isCollapsed).to.be.true;
      expect(selection?.toString()).to.equal('');
    });

    it('should combine two digits in focused part', async () => {
      spans[0].focus();
      await userEvent.keyboard('1');
      await userEvent.keyboard('2');

      expect(spans[0]).to.have.trimmed.text('12');
    });

    it('should auto-advance to next input after max digits', async () => {
      spans[0].focus();
      await userEvent.keyboard('1');
      await userEvent.keyboard('2');

      expect((el.renderRoot as ShadowRoot).activeElement).to.equal(spans[1]);
    });

    it('should enter digits in day part', async () => {
      spans[1].focus();
      await userEvent.keyboard('1');
      await userEvent.keyboard('5');

      expect(spans[1]).to.have.trimmed.text('15');
    });

    it('should auto-advance from day to year', async () => {
      spans[1].focus();
      await userEvent.keyboard('1');
      await userEvent.keyboard('5');

      expect((el.renderRoot as ShadowRoot).activeElement).to.equal(spans[2]);
    });

    it('should enter four digits in year part', async () => {
      spans[2].focus();
      await userEvent.keyboard('2');
      await userEvent.keyboard('0');
      await userEvent.keyboard('2');
      await userEvent.keyboard('3');

      expect(spans[2]).to.have.trimmed.text('2023');
    });

    it('should set value after entering complete valid date', async () => {
      // Enter month
      spans[0].focus();
      await userEvent.keyboard('0');
      await userEvent.keyboard('6');
      // Auto-advance to day
      await userEvent.keyboard('1');
      await userEvent.keyboard('2');
      // Auto-advance to year
      await userEvent.keyboard('2');
      await userEvent.keyboard('0');
      await userEvent.keyboard('2');
      await userEvent.keyboard('3');

      expect(el.value).to.equalDate(new Date(2023, 5, 12));
    });

    it('should not set value for incomplete date', async () => {
      spans[0].focus();
      await userEvent.keyboard('1');
      await userEvent.keyboard('2');

      expect(el.value).to.be.undefined;
    });

    it('should not set value for invalid date (e.g. Feb 31)', async () => {
      expect(el.dirty).to.be.false;

      // Enter month = 02
      spans[0].focus();
      await userEvent.keyboard('0');
      await userEvent.keyboard('2');
      // Enter day = 31
      await userEvent.keyboard('3');
      await userEvent.keyboard('1');
      // Enter year = 2023
      await userEvent.keyboard('2');
      await userEvent.keyboard('0');
      await userEvent.keyboard('2');
      await userEvent.keyboard('3');

      expect(el.value).to.be.undefined;
      expect(el.dirty).to.be.true;
    });

    it('should move focus to next input on ArrowRight', async () => {
      spans[0].focus();
      await userEvent.keyboard('{ArrowRight}');

      expect((el.renderRoot as ShadowRoot).activeElement).to.equal(spans[1]);
    });

    it('should move focus to previous input on ArrowLeft', async () => {
      spans[1].focus();
      await userEvent.keyboard('{ArrowLeft}');

      expect((el.renderRoot as ShadowRoot).activeElement).to.equal(spans[0]);
    });

    it('should increment value on ArrowUp', async () => {
      el.value = new Date(2026, 2, 14);
      await el.updateComplete;

      spans[0].focus();
      await userEvent.keyboard('{ArrowUp}');

      expect(spans[0]).to.have.trimmed.text('04');
    });

    it('should decrement value on ArrowDown', async () => {
      el.value = new Date(2026, 2, 14);
      await el.updateComplete;

      spans[0].focus();
      await userEvent.keyboard('{ArrowDown}');

      expect(spans[0]).to.have.trimmed.text('02');
    });

    it('should update day on ArrowDown after entering date with arrow keys', async () => {
      // Enter 01/01/2023 using arrow keys
      spans[0].focus();
      await userEvent.keyboard('{ArrowUp}'); // month = 1
      await userEvent.keyboard('{ArrowRight}'); // focus day
      await userEvent.keyboard('{ArrowUp}'); // day = 1
      await userEvent.keyboard('{ArrowRight}'); // focus year
      await userEvent.keyboard('{ArrowUp}'); // year = 2023

      await el.updateComplete;

      // Navigate back to day
      await userEvent.keyboard('{ArrowLeft}');

      // Press ArrowDown on day
      await userEvent.keyboard('{ArrowDown}');

      expect(spans[1]).to.have.trimmed.text('31');
    });

    it('should update day on ArrowDown after typing complete date', async () => {
      // Type 01/01/2023
      spans[0].focus();
      await userEvent.keyboard('0');
      await userEvent.keyboard('1');
      await userEvent.keyboard('0');
      await userEvent.keyboard('1');
      await userEvent.keyboard('2');
      await userEvent.keyboard('0');
      await userEvent.keyboard('2');
      await userEvent.keyboard('3');

      await el.updateComplete;

      // Navigate back to day
      spans[1].focus();
      await new Promise(resolve => requestAnimationFrame(resolve));

      // Press ArrowDown on day
      await userEvent.keyboard('{ArrowDown}');

      expect(spans[1]).to.have.trimmed.text('31');
    });

    it('should preserve parts when arrow adjustment creates an invalid date', async () => {
      // Set March 31 (a month with 31 days)
      el.value = new Date(2023, 2, 31);
      await el.updateComplete;

      // Increment month to April (which only has 30 days, making April 31 invalid)
      spans[0].focus();
      await userEvent.keyboard('{ArrowUp}');

      await el.updateComplete;

      // Value should be undefined (April 31 is not valid)
      expect(el.value).to.be.undefined;

      // But parts should be preserved, not cleared to placeholders
      expect(spans[0]).to.have.trimmed.text('04');
      expect(spans[1]).to.have.trimmed.text('31');
      expect(spans[2]).to.have.trimmed.text('2023');
    });

    it('should clear preserved parts when value is set to undefined externally', async () => {
      el.value = new Date(2023, 2, 31);
      await el.updateComplete;

      spans[0].focus();
      await userEvent.keyboard('{ArrowUp}');
      await el.updateComplete;

      expect(el.value).to.be.undefined;
      expect(el.dateParts).to.deep.equal({ month: 4, day: 31, year: 2023 });
      expect(el.valid).to.be.false;

      el.value = undefined;
      await el.updateComplete;

      expect(el.dateParts).to.deep.equal({});
      expect(el.valid).to.be.true;
      expect(spans[0]).to.have.trimmed.text('MM');
      expect(spans[1]).to.have.trimmed.text('DD');
      expect(spans[2]).to.have.trimmed.text('YYYY');
    });

    it('should clear partial parts from an empty field when value is set to undefined externally', async () => {
      spans[0].focus();
      await userEvent.keyboard('4');
      await el.updateComplete;

      expect(el.value).to.be.undefined;
      expect(el.dateParts).to.deep.equal({ month: 4 });
      expect(el.valid).to.be.true;

      el.value = undefined;
      await el.updateComplete;

      expect(el.dateParts).to.deep.equal({});
      expect(el.valid).to.be.true;
      expect(spans[0]).to.have.trimmed.text('MM');
      expect(spans[1]).to.have.trimmed.text('DD');
      expect(spans[2]).to.have.trimmed.text('YYYY');
    });

    it('should wrap day from 31 to 1 on ArrowUp', async () => {
      el.value = new Date(2026, 0, 31);
      await el.updateComplete;

      spans[1].focus();
      await userEvent.keyboard('{ArrowUp}');

      expect(spans[1]).to.have.trimmed.text('01');
    });

    it('should wrap month from 12 to 1 on ArrowUp', async () => {
      el.value = new Date(2026, 11, 14);
      await el.updateComplete;

      spans[0].focus();
      await userEvent.keyboard('{ArrowUp}');

      expect(spans[0]).to.have.trimmed.text('01');
    });

    it('should clear part on Backspace', async () => {
      el.value = new Date(2026, 2, 14);
      await el.updateComplete;

      spans[0].focus();
      await userEvent.keyboard('{Backspace}');

      expect(spans[0]).to.have.trimmed.text('MM');
      expect(el.value).to.be.undefined;
    });

    it('should clear part on Delete', async () => {
      el.value = new Date(2026, 2, 14);
      await el.updateComplete;

      spans[0].focus();
      await userEvent.keyboard('{Delete}');

      expect(spans[0]).to.have.trimmed.text('MM');
      expect(el.value).to.be.undefined;
    });

    it('should move focus to next input on separator key', async () => {
      spans[0].focus();
      await userEvent.keyboard('/');

      expect((el.renderRoot as ShadowRoot).activeElement).to.equal(spans[1]);
    });

    it('should emit sl-change when complete valid date is entered', async () => {
      const onChange = spy();
      el.addEventListener('sl-change', onChange);

      spans[0].focus();
      await userEvent.keyboard('0');
      await userEvent.keyboard('6');
      await userEvent.keyboard('1');
      await userEvent.keyboard('2');
      await userEvent.keyboard('2');
      await userEvent.keyboard('0');
      await userEvent.keyboard('2');
      await userEvent.keyboard('3');

      expect(onChange).to.have.been.called;
    });

    it('should not do anything on ArrowUp/ArrowDown when selectOnly', async () => {
      el.selectOnly = true;
      await el.updateComplete;

      spans[0].focus();
      await userEvent.keyboard('{ArrowUp}');

      expect(spans[0]).to.have.trimmed.text('MM');
    });

    it('should not allow non-numeric characters to be entered', async () => {
      spans[0].focus();
      await userEvent.keyboard('a');

      expect(spans[0]).to.have.trimmed.text('MM');
    });

    it('should not allow symbol characters to be entered', async () => {
      spans[0].focus();
      await userEvent.keyboard('!');

      expect(spans[0]).to.have.trimmed.text('MM');
    });

    it('should not allow space to be entered', async () => {
      spans[0].focus();
      await userEvent.keyboard(' ');

      expect(spans[0]).to.have.trimmed.text('MM');
    });

    it('should unset the value if an invalid date is entered', async () => {
      const onChange = spy();

      el.addEventListener('sl-change', onChange);

      spans[0].focus();

      // Enter February 1st, 2026 (US locale)
      await userEvent.keyboard('2');
      await userEvent.keyboard('{ArrowRight}');
      await userEvent.keyboard('1');
      await userEvent.keyboard('{ArrowRight}');
      await userEvent.keyboard('{ArrowUp}');

      expect(el.value).to.equalDate(new Date(2026, 1, 1));
      expect(onChange).to.have.been.calledOnce;

      // Decrement the day to 31, which is invalid for February
      await userEvent.keyboard('{ArrowLeft}');
      await userEvent.keyboard('{ArrowDown}');

      expect(el.dateParts).to.deep.equal({ month: 2, day: 31, year: 2026 });
      expect(el.value).to.be.undefined;
      expect(onChange).to.have.been.calledTwice;
    });

    it('should unset the value if a date is entered outside of min/max', async () => {
      const onChange = spy();

      el.min = new Date(2026, 0, 1);
      el.max = new Date(2026, 11, 31);
      el.addEventListener('sl-change', onChange);

      spans[0].focus();

      // Enter January 1st, 2025 (US locale)
      await userEvent.keyboard('1');
      await userEvent.keyboard('{ArrowRight}');
      await userEvent.keyboard('1');
      await userEvent.keyboard('{ArrowRight}');
      await userEvent.keyboard('{ArrowDown}');

      expect(el.value).to.equalDate(new Date(2026, 0, 1));
      expect(onChange).to.have.been.calledOnce;

      // Decrement the year to 2025, which is outside the min/max range
      await userEvent.keyboard('{ArrowDown}');

      expect(el.dateParts).to.deep.equal({ month: 1, day: 1, year: 2025 });
      expect(el.value).to.be.undefined;
      expect(onChange).to.have.been.calledTwice;
    });
  });

  describe('readonly', () => {
    let spans: NodeListOf<HTMLElement>;

    beforeEach(async () => {
      el = await fixture(html`
        <sl-date-field aria-label="Date" readonly .value=${new Date(2026, 2, 14)}></sl-date-field>
      `);
      spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');
    });

    it('should not allow digit entry', async () => {
      spans[0].focus();
      await userEvent.keyboard('5');

      expect(spans[0]).to.have.trimmed.text('03');
    });

    it('should not change value on ArrowUp', async () => {
      spans[0].focus();
      await userEvent.keyboard('{ArrowUp}');

      expect(spans[0]).to.have.trimmed.text('03');
    });

    it('should not change value on ArrowDown', async () => {
      spans[0].focus();
      await userEvent.keyboard('{ArrowDown}');

      expect(spans[0]).to.have.trimmed.text('03');
    });

    it('should not clear value on Backspace', async () => {
      spans[0].focus();
      await userEvent.keyboard('{Backspace}');

      expect(spans[0]).to.have.trimmed.text('03');
      expect(el.value).to.equalDate(new Date(2026, 2, 14));
    });

    it('should not clear value on Delete', async () => {
      spans[0].focus();
      await userEvent.keyboard('{Delete}');

      expect(spans[0]).to.have.trimmed.text('03');
      expect(el.value).to.equalDate(new Date(2026, 2, 14));
    });

    it('should navigate to next part on ArrowRight', async () => {
      spans[0].focus();
      await userEvent.keyboard('{ArrowRight}');

      expect((el.renderRoot as ShadowRoot).activeElement).to.equal(spans[1]);
    });

    it('should navigate to previous part on ArrowLeft', async () => {
      spans[1].focus();
      await userEvent.keyboard('{ArrowLeft}');

      expect((el.renderRoot as ShadowRoot).activeElement).to.equal(spans[0]);
    });
  });

  describe('select all', () => {
    let spans: NodeListOf<HTMLElement>;

    beforeEach(async () => {
      el = await fixture(
        html`<sl-date-field aria-label="Date" .value=${new Date(2026, 2, 15)}></sl-date-field>`
      );
      spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');
    });

    it('should switch to a single select-all input on Ctrl+A', async () => {
      spans[0].focus();
      await userEvent.keyboard('{Control>}a{/Control}');
      await el.updateComplete;

      const selectAll = el.renderRoot.querySelector('.select-all');

      expect(selectAll).to.exist;
      expect(selectAll).to.have.trimmed.text('03/15/2026');
      expect(el.renderRoot.querySelectorAll('span[role="spinbutton"]')).to.have.length(0);
    });

    it('should switch to a single select-all input on Meta+A', async () => {
      spans[0].focus();
      await userEvent.keyboard('{Meta>}a{/Meta}');
      await el.updateComplete;

      const selectAll = el.renderRoot.querySelector('.select-all');

      expect(selectAll).to.exist;
      expect(selectAll).to.have.trimmed.text('03/15/2026');
    });

    it('should select the complete date with Control+A', async () => {
      spans[0].focus();
      await userEvent.keyboard('{Control>}a{/Control}');
      await el.updateComplete;
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

      const selection = el.renderRoot.ownerDocument.getSelection()!;

      expect(el.shadowRoot?.activeElement).to.equal(el.renderRoot.querySelector('.select-all'));
      expect(selection.rangeCount).to.equal(1);
      expect(selection.isCollapsed).to.be.false;
      expect(selection.toString()).to.equal('03/15/2026');
    });

    it('should select the complete date with Meta+A', async () => {
      spans[0].focus();
      await userEvent.keyboard('{Meta>}a{/Meta}');
      await el.updateComplete;
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

      const selection = el.renderRoot.ownerDocument.getSelection()!;

      expect(el.shadowRoot?.activeElement).to.equal(el.renderRoot.querySelector('.select-all'));
      expect(selection.rangeCount).to.equal(1);
      expect(selection.isCollapsed).to.be.false;
      expect(selection.toString()).to.equal('03/15/2026');
    });

    it('should exit select-all mode and restore spinbuttons on keydown', async () => {
      spans[0].focus();
      await userEvent.keyboard('{Control>}a{/Control}');
      await new Promise(resolve => setTimeout(resolve));

      await userEvent.keyboard('{ArrowRight}');
      await new Promise(resolve => setTimeout(resolve));

      expect(el.renderRoot.querySelector('input')).to.not.exist;
      expect(el.renderRoot.querySelectorAll('span[role="spinbutton"]')).to.have.length(3);
    });

    it('should focus the first spinbutton when exiting select-all via keydown', async () => {
      spans[0].focus();
      await userEvent.keyboard('{Control>}a{/Control}');
      await el.updateComplete;

      await userEvent.keyboard('{ArrowRight}');
      await el.updateComplete;

      const newSpans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');

      expect((el.renderRoot as ShadowRoot).activeElement).to.equal(newSpans[0]);
    });

    it('should not exit select-all mode on modifier key alone', async () => {
      spans[0].focus();
      await userEvent.keyboard('{Control>}a{/Control}');
      await el.updateComplete;

      const selectAll = el.renderRoot.querySelector('.select-all')!;
      selectAll.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Control', ctrlKey: true, bubbles: true })
      );
      await el.updateComplete;

      expect(el.renderRoot.querySelector('.select-all')).to.exist;
    });

    it('should allow Ctrl+C without exiting select-all mode', async () => {
      spans[0].focus();
      await userEvent.keyboard('{Control>}a{/Control}');
      await el.updateComplete;

      const selectAll = el.renderRoot.querySelector('.select-all')!;
      selectAll.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'c', ctrlKey: true, bubbles: true, cancelable: true })
      );
      await el.updateComplete;

      expect(el.renderRoot.querySelector('.select-all')).to.exist;
    });

    it('should exit select-all mode on mousedown', async () => {
      spans[0].focus();
      await userEvent.keyboard('{Control>}a{/Control}');
      await el.updateComplete;

      const selectAll = el.renderRoot.querySelector('.select-all')!;
      selectAll.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }));
      await el.updateComplete;

      expect(el.renderRoot.querySelector('.select-all')).to.not.exist;
      expect(el.renderRoot.querySelectorAll('span[role="spinbutton"]')).to.have.length(3);
    });

    it('should exit select-all mode on blur', async () => {
      spans[0].focus();
      await userEvent.keyboard('{Control>}a{/Control}');
      await el.updateComplete;

      const selectAll = el.renderRoot.querySelector('.select-all')!;
      selectAll.dispatchEvent(new FocusEvent('blur', { bubbles: true }));
      await el.updateComplete;

      expect(el.renderRoot.querySelector('.select-all')).to.not.exist;
    });

    it('should show placeholder text for empty parts in select-all mode', async () => {
      el = await fixture(html`<sl-date-field aria-label="Date"></sl-date-field>`);
      const emptyInputs = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');

      emptyInputs[0].focus();
      await userEvent.keyboard('3');

      await userEvent.keyboard('{Control>}a{/Control}');
      await el.updateComplete;

      const selectAll = el.renderRoot.querySelector('.select-all')!;
      expect(selectAll).to.have.trimmed.text('03/DD/YYYY');
    });

    it('should set has-focus state when entering select-all mode', async () => {
      spans[0].focus();
      await el.updateComplete;

      expect(el.elementInternals.states.has('has-focus')).to.be.true;

      await userEvent.keyboard('{Control>}a{/Control}');
      await el.updateComplete;

      expect(el.renderRoot.querySelector('.select-all')).to.exist;
      expect(el.elementInternals.states.has('has-focus')).to.be.true;
    });

    it('should maintain has-focus state when exiting select-all mode via keypress', async () => {
      spans[0].focus();
      await userEvent.keyboard('{Control>}a{/Control}');
      await el.updateComplete;

      expect(el.elementInternals.states.has('has-focus')).to.be.true;

      await userEvent.keyboard('1');
      await el.updateComplete;
      // Wait for the refocus to complete
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el.renderRoot.querySelector('.select-all')).to.not.exist;
      expect(el.elementInternals.states.has('has-focus')).to.be.true;
    });

    it('should exit select-all mode on Tab', async () => {
      spans[0].focus();
      await userEvent.keyboard('{Control>}a{/Control}');
      await el.updateComplete;

      expect(el.renderRoot.querySelector('.select-all')).to.exist;

      await userEvent.keyboard('{Tab}');
      await el.updateComplete;

      expect(el.renderRoot.querySelector('.select-all')).to.not.exist;
    });

    it('should focus the field-button when pressing Tab in select-all mode', async () => {
      spans[0].focus();
      await userEvent.keyboard('{Control>}a{/Control}');
      await el.updateComplete;

      await userEvent.keyboard('{Tab}');
      await el.updateComplete;

      expect((el.renderRoot as ShadowRoot).activeElement).to.equal(
        el.renderRoot.querySelector('sl-field-button')
      );
    });

    it('should exit select-all mode on Shift-Tab', async () => {
      spans[0].focus();
      await userEvent.keyboard('{Control>}a{/Control}');
      await el.updateComplete;

      expect(el.renderRoot.querySelector('.select-all')).to.exist;

      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
      await el.updateComplete;

      expect(el.renderRoot.querySelector('.select-all')).to.not.exist;
    });

    it('should clear the value and date parts when pressing Backspace', async () => {
      spans[0].focus();
      await userEvent.keyboard('{Control>}a{/Control}');
      await el.updateComplete;

      await userEvent.keyboard('{Backspace}');
      await el.updateComplete;

      expect(el.value).to.be.undefined;
      expect(el.dateParts).to.deep.equal({});
      expect(el.renderRoot.querySelector('.select-all')).to.not.exist;
    });

    it('should clear the value and date parts when pressing Delete', async () => {
      spans[0].focus();
      await userEvent.keyboard('{Control>}a{/Control}');
      await el.updateComplete;

      await userEvent.keyboard('{Delete}');
      await el.updateComplete;

      expect(el.value).to.be.undefined;
      expect(el.dateParts).to.deep.equal({});
      expect(el.renderRoot.querySelector('.select-all')).to.not.exist;
    });
  });

  describe('paste', () => {
    let spans: NodeListOf<HTMLElement>;

    beforeEach(async () => {
      el = await fixture(html`<sl-date-field aria-label="Date"></sl-date-field>`);
      spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');
    });

    const paste = (target: HTMLElement, text: string): void => {
      const dataTransfer = new DataTransfer();
      dataTransfer.setData('text/plain', text);

      target.dispatchEvent(
        new ClipboardEvent('paste', {
          clipboardData: dataTransfer,
          bubbles: true,
          cancelable: true
        })
      );
    };

    it('should set the value when pasting a locale-formatted date', async () => {
      spans[0].focus();
      paste(spans[0], '03/14/2026');
      await el.updateComplete;

      expect(el.value).to.deep.equal(new Date(2026, 2, 14));
    });

    it('should set the value when pasting an ISO-formatted date', async () => {
      spans[0].focus();
      paste(spans[0], '2026-03-14');
      await el.updateComplete;

      expect(el.value).to.deep.equal(new Date(2026, 2, 14));
    });

    it('should update the displayed parts after pasting', async () => {
      spans[0].focus();
      paste(spans[0], '03/14/2026');
      await el.updateComplete;

      spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');
      expect(spans[0]).to.have.trimmed.text('03');
      expect(spans[1]).to.have.trimmed.text('14');
      expect(spans[2]).to.have.trimmed.text('2026');
    });

    it('should emit a change event when pasting a valid date', async () => {
      const onChange = spy();
      el.addEventListener('sl-change', onChange);

      spans[0].focus();
      paste(spans[0], '03/14/2026');
      await el.updateComplete;

      expect(onChange).to.have.been.calledOnce;
    });

    it('should not change the value when pasting an invalid string', async () => {
      spans[0].focus();
      paste(spans[0], 'not-a-date');
      await el.updateComplete;

      expect(el.value).to.be.undefined;
    });

    it('should not change the value when pasting an invalid date like Feb 30', async () => {
      spans[0].focus();
      paste(spans[0], '02/30/2026');
      await el.updateComplete;

      expect(el.value).to.be.undefined;
    });

    it('should not change the value when readonly', async () => {
      el.readonly = true;
      await el.updateComplete;
      spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');

      spans[0].focus();
      paste(spans[0], '03/14/2026');
      await el.updateComplete;

      expect(el.value).to.be.undefined;
    });

    it('should not change the value when selectOnly', async () => {
      el.selectOnly = true;
      el.value = new Date(2025, 0, 1);
      await el.updateComplete;
      spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');

      spans[0].focus();
      paste(spans[0], '03/14/2026');
      await el.updateComplete;

      expect(el.value).to.deep.equal(new Date(2025, 0, 1));
    });
  });

  describe('require confirmation', () => {
    beforeEach(async () => {
      el = await fixture(
        html`<sl-date-field aria-label="Date" require-confirmation></sl-date-field>`
      );
    });

    it('should require confirmation', () => {
      expect(el.requireConfirmation).to.be.true;
    });

    it('should render a confirmation button in the dialog', async () => {
      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      const button = el.renderRoot.querySelector('sl-button');
      expect(button).to.exist;
      expect(button).to.have.trimmed.text('Confirm');
    });

    it('should not close the dialog when a date is selected', async () => {
      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      const calendar = el.renderRoot.querySelector<HTMLElement>('sl-calendar')!;
      calendar.dispatchEvent(
        new CustomEvent('sl-change', {
          detail: new Date(2023, 5, 15),
          bubbles: true,
          composed: true
        })
      );
      await el.updateComplete;

      expect(el.renderRoot.querySelector('dialog')?.open).to.be.true;
    });

    it('should close the dialog when the confirm button is clicked', async () => {
      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      const calendar = el.renderRoot.querySelector<HTMLElement>('sl-calendar')!;
      calendar.dispatchEvent(
        new CustomEvent('sl-change', {
          detail: new Date(2023, 5, 15),
          bubbles: true,
          composed: true
        })
      );
      await el.updateComplete;

      el.renderRoot.querySelector('sl-button')?.click();
      await el.updateComplete;

      expect(el.renderRoot.querySelector('dialog')?.open).to.be.false;
    });
  });

  describe('validation', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-date-field aria-label="Date"></sl-date-field>`);
    });

    it('should preserve pending application validation during date checks', async () => {
      el.value = new Date(2026, 2, 14);
      await el.updateComplete;

      const validation = Promise.resolve('Date is unavailable.');
      el.setCustomValidity(validation);
      el.updateValidity();

      expect(el.validityState).to.equal('pending');

      await validation;

      expect(el.validityState).to.equal('invalid');
      expect(el.validationMessage).to.equal('Date is unavailable.');

      el.setCustomValidity('');

      expect(el.valid).to.be.true;
    });

    it('should be invalid when value is before min date', async () => {
      el.min = new Date(2026, 5, 1);
      el.value = new Date(2026, 4, 31);
      await el.updateComplete;

      expect(el.valid).to.be.false;
      expect(el.validationMessage).to.equal(
        'Please select a date that is no earlier than 06/01/2026.'
      );
    });

    it('should be valid when value is equal to min date', async () => {
      el.min = new Date(2026, 5, 1);
      el.value = new Date(2026, 5, 1);
      await el.updateComplete;

      expect(el.valid).to.be.true;
    });

    it('should be valid when value is after min date', async () => {
      el.min = new Date(2026, 5, 1);
      el.value = new Date(2026, 5, 15);
      await el.updateComplete;

      expect(el.valid).to.be.true;
    });

    it('should be invalid when value is after max date', async () => {
      el.max = new Date(2026, 5, 30);
      el.value = new Date(2026, 6, 1);
      await el.updateComplete;

      expect(el.valid).to.be.false;
      expect(el.validationMessage).to.equal(
        'Please select a date that is no later than 06/30/2026.'
      );
    });

    it('should be valid when value is equal to max date', async () => {
      el.max = new Date(2026, 5, 30);
      el.value = new Date(2026, 5, 30);
      await el.updateComplete;

      expect(el.valid).to.be.true;
    });

    it('should be valid when value is before max date', async () => {
      el.max = new Date(2026, 5, 30);
      el.value = new Date(2026, 5, 15);
      await el.updateComplete;

      expect(el.valid).to.be.true;
    });

    it('should be valid when value is between min and max dates', async () => {
      el.min = new Date(2026, 5, 1);
      el.max = new Date(2026, 5, 30);
      el.value = new Date(2026, 5, 15);
      await el.updateComplete;

      expect(el.valid).to.be.true;
    });

    it('should ignore time components when comparing value against min and max', async () => {
      el.min = new Date(2027, 3, 1, 18, 0, 0);
      el.max = new Date(2027, 6, 31, 0, 0, 0);
      el.value = new Date(2027, 6, 31, 12, 0, 0);
      await el.updateComplete;

      expect(el.valid).to.be.true;

      el.value = new Date(2027, 3, 1, 0, 0, 0);
      await el.updateComplete;

      expect(el.valid).to.be.true;
    });

    it('should update validation state when min changes', async () => {
      el.value = new Date(2026, 5, 15);
      await el.updateComplete;

      expect(el.valid).to.be.true;

      el.min = new Date(2026, 5, 20);
      await el.updateComplete;

      expect(el.valid).to.be.false;
    });

    it('should update validation state when max changes', async () => {
      el.value = new Date(2026, 5, 15);
      await el.updateComplete;

      expect(el.valid).to.be.true;

      el.max = new Date(2026, 5, 10);
      await el.updateComplete;

      expect(el.valid).to.be.false;
    });

    it('should not set value when typing a date before min', async () => {
      expect(el.dirty).to.be.false;

      el.min = new Date(2026, 2, 15);
      await el.updateComplete;

      const spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');

      // Type 03/14/2026 (one day before min)
      spans[0].focus();
      await userEvent.keyboard('0');
      await userEvent.keyboard('3');
      await userEvent.keyboard('1');
      await userEvent.keyboard('4');
      await userEvent.keyboard('2');
      await userEvent.keyboard('0');
      await userEvent.keyboard('2');
      await userEvent.keyboard('6');
      await el.updateComplete;

      expect(el.value).to.be.undefined;
      expect(el.dirty).to.be.true;
      expect(el.valid).to.be.false;
      expect(el.validationMessage).to.equal(
        'Please select a date that is no earlier than 03/15/2026.'
      );
    });

    it('should not set value when typing a date after max', async () => {
      expect(el.dirty).to.be.false;

      el.max = new Date(2026, 2, 15);
      await el.updateComplete;

      const spans = el.renderRoot.querySelectorAll<HTMLElement>('span[role="spinbutton"]');

      // Type 03/16/2026 (one day after max)
      spans[0].focus();
      await userEvent.keyboard('0');
      await userEvent.keyboard('3');
      await userEvent.keyboard('1');
      await userEvent.keyboard('6');
      await userEvent.keyboard('2');
      await userEvent.keyboard('0');
      await userEvent.keyboard('2');
      await userEvent.keyboard('6');
      await el.updateComplete;

      expect(el.value).to.be.undefined;
      expect(el.dirty).to.be.true;
      expect(el.valid).to.be.false;
      expect(el.validationMessage).to.equal(
        'Please select a date that is no later than 03/15/2026.'
      );
    });
  });

  describe('custom calendar', () => {
    let calendar: Calendar;

    beforeEach(async () => {
      el = await fixture(html`
        <sl-date-field aria-label="Date">
          <sl-calendar slot="calendar" show-today></sl-calendar>
        </sl-date-field>
      `);
      calendar = el.querySelector<Calendar>('sl-calendar[slot="calendar"]')!;
    });

    it('should work with a slotted calendar for date selection', async () => {
      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      const testDate = new Date(2026, 5, 15);
      calendar.dispatchEvent(
        new CustomEvent('sl-change', {
          detail: testDate,
          bubbles: true,
          composed: true
        })
      );
      await el.updateComplete;

      expect(el.value).to.equalDate(testDate);
    });

    it('should emit sl-change event when slotted calendar date is selected', async () => {
      const onChange = spy();
      el.addEventListener('sl-change', onChange);

      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      const testDate = new Date(2026, 5, 15);
      calendar.dispatchEvent(
        new CustomEvent('sl-change', {
          detail: testDate,
          bubbles: true,
          composed: true
        })
      );
      await el.updateComplete;

      expect(onChange).to.have.been.calledOnce;
    });

    it('should ignore a range selected by a slotted calendar', async () => {
      const initialValue = new Date(2026, 4, 10);
      el.value = initialValue;
      calendar.mode = 'range';
      await el.updateComplete;

      calendar.dispatchEvent(
        new CustomEvent('sl-change', {
          detail: [new Date(2026, 5, 15), new Date(2026, 5, 20)],
          bubbles: true,
          composed: true
        })
      );
      await el.updateComplete;

      expect(el.value).to.equalDate(initialValue);
    });

    describe('with requireConfirmation', () => {
      beforeEach(async () => {
        el.requireConfirmation = true;
        await el.updateComplete;
      });

      it('should not update value immediately when calendar date is selected', async () => {
        el.renderRoot.querySelector('sl-field-button')?.click();
        await new Promise(resolve => setTimeout(resolve));

        calendar.renderRoot
          .querySelector('sl-select-day')
          ?.renderRoot.querySelector<RenderRootElement>('sl-month-view:not([inert])')
          ?.renderRoot.querySelector<HTMLElement>('button[part~="today"]')
          ?.click();

        expect(el.value).to.be.undefined;

        el.renderRoot.querySelector('sl-button')?.click();
        await el.updateComplete;

        expect(el.value).to.equalDate(new Date(2026, 2, 14));
      });

      it('should not confirm a range selected by a slotted calendar', async () => {
        const initialValue = new Date(2026, 4, 10);
        el.value = initialValue;
        calendar.mode = 'range';
        calendar.range = [new Date(2026, 5, 15), new Date(2026, 5, 20)];
        await el.updateComplete;

        el.renderRoot.querySelector('sl-field-button')?.click();
        await new Promise(resolve => setTimeout(resolve));
        el.renderRoot.querySelector('sl-button')?.click();
        await el.updateComplete;

        expect(el.value).to.equalDate(initialValue);
        expect(el.dialog?.open).to.be.true;
      });

      it('should show the extra controls area when confirmation is required', async () => {
        el.renderRoot.querySelector('sl-field-button')?.click();
        await new Promise(resolve => setTimeout(resolve));

        expect(calendar.renderRoot.querySelector('sl-select-day')).to.exist;

        const buttonBar = el.renderRoot.querySelector<HTMLElement>('sl-button-bar');

        if (!buttonBar) {
          throw new Error('Expected sl-button-bar to be rendered when confirmation is required');
        }

        await (buttonBar as HTMLElement & { updateComplete?: Promise<unknown> }).updateComplete;

        let confirmButton = buttonBar.querySelector('sl-button');

        for (let i = 0; i < 10 && !confirmButton; i += 1) {
          await new Promise(resolve => setTimeout(resolve, 10));
          confirmButton = buttonBar.querySelector('sl-button');
        }

        expect(confirmButton).to.exist;
      });

      it('should not emit sl-change immediately when calendar date is selected', async () => {
        const onChange = spy();
        el.addEventListener('sl-change', onChange);

        el.renderRoot.querySelector('sl-field-button')?.click();
        await new Promise(resolve => setTimeout(resolve));

        calendar.renderRoot
          .querySelector('sl-select-day')
          ?.renderRoot.querySelector<RenderRootElement>('sl-month-view:not([inert])')
          ?.renderRoot.querySelector<HTMLElement>('button[part~="today"]')
          ?.click();

        expect(onChange).not.to.have.been.called;

        el.renderRoot.querySelector('sl-button')?.click();
        await el.updateComplete;

        expect(onChange).to.have.been.calledOnce;
      });
    });
  });

  describe('extra controls', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-date-field aria-label="Date">
          <sl-button>Clear</sl-button>
        </sl-date-field>
      `);
    });

    it('should show the extra controls area when custom actions are slotted', async () => {
      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      const buttonBar = el.renderRoot.querySelector<HTMLElement>('sl-button-bar');

      expect(buttonBar).to.exist;
    });

    it('should keep the picker open when a slotted action without hide-picker is clicked', async () => {
      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      el.querySelector<HTMLElement>('sl-button')?.click();
      await el.updateComplete;

      expect(el.renderRoot.querySelector('dialog')?.open).to.be.true;
    });

    it('should call the slotted action handler and then close the picker when hide-picker is set', async () => {
      let dialogOpenDuringClick = false;
      const onAction = (): void => {
        dialogOpenDuringClick = el.renderRoot.querySelector('dialog')?.open ?? false;
      };

      el = await fixture(html`
        <sl-date-field aria-label="Date">
          <button @click=${onAction} hide-picker type="button">Today</button>
        </sl-date-field>
      `);

      el.renderRoot.querySelector('sl-field-button')?.click();
      await new Promise(resolve => setTimeout(resolve));

      el.querySelector<HTMLButtonElement>('button')?.click();
      await el.updateComplete;

      expect(dialogOpenDuringClick).to.be.true;
      expect(el.renderRoot.querySelector('dialog')?.open).to.be.false;
    });
  });

  describe('label association', () => {
    let label: HTMLLabelElement;

    beforeEach(async () => {
      const container = await fixture(html`
        <div>
          <label for="date-field">Select Date</label>
          <sl-date-field id="date-field"></sl-date-field>
        </div>
      `);

      label = container.querySelector('label') as HTMLLabelElement;
      el = container.querySelector('sl-date-field') as DateField;
    });

    it('should focus the first spinbutton when label is clicked', async () => {
      label.click();
      await el.updateComplete;

      const firstSpinbutton = el.renderRoot.querySelector<HTMLElement>('span[role="spinbutton"]');
      expect(el.shadowRoot?.activeElement).to.equal(firstSpinbutton);
    });

    it('should not open the dialog when label is clicked', async () => {
      const dialog = el.renderRoot.querySelector<HTMLDialogElement>('dialog')!;

      label.click();
      await el.updateComplete;

      expect(dialog.open).to.be.false;
    });

    it('should set has-focus state when label click focuses the spinbutton', async () => {
      label.click();
      await el.updateComplete;

      expect(el.elementInternals.states.has('has-focus')).to.be.true;
    });

    it('should allow dialog to open normally after label click', async () => {
      const button = el.renderRoot.querySelector<HTMLElement>('sl-field-button')!;

      label.click();
      await el.updateComplete;

      button.click();
      await el.updateComplete;

      const dialog = el.renderRoot.querySelector<HTMLDialogElement>('dialog')!;
      expect(dialog.open).to.be.true;
    });
  });
});
