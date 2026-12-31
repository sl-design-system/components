import { type Calendar, type MonthView } from '@sl-design-system/calendar';
import '@sl-design-system/calendar/register.js';
import { type DateInput } from '@sl-design-system/date-field';
import '@sl-design-system/form/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html, render } from 'lit';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { type DateRange, type DateRangeField } from './date-range-field.js';
import './register.js';

const month = new Date(2026, 2, 14);

function pickerButton() {
  return page.getByRole('button', { includeHidden: true, name: 'Select date range' });
}

function listenForAnnouncements() {
  const notify = vi.spyOn(document, 'ariaNotify');
  onTestFinished(() => {
    notify.mockRestore();
  });

  return () => notify.mock.calls.map(([message]) => message);
}

function dayButton(calendar: Calendar, day: number): HTMLButtonElement {
  const date = new Date(2026, 2, day).toISOString(),
    months = visibleMonths(calendar);

  return Array.from(months)
    .map(view => view.renderRoot.querySelector<HTMLButtonElement>(`td[data-date="${date}"] button`))
    .find(button => button !== null)!;
}

function visibleMonths(calendar: Calendar): NodeListOf<MonthView> {
  const selectDay = calendar.renderRoot.querySelector('sl-select-day')!;

  return selectDay.renderRoot.querySelectorAll<MonthView>('sl-month-view:not([inert])');
}

function editor(field: DateRangeField, id: 'start' | 'end'): DateInput {
  return field.renderRoot.querySelector<DateInput>(`#${id}`)!;
}

async function firstSegment(field: DateRangeField, id: 'start' | 'end'): Promise<HTMLElement> {
  await editor(field, id).updateComplete;

  return editor(field, id).renderRoot.querySelector<HTMLElement>('[role="spinbutton"]')!;
}

function paste(input: Element, date: string): void {
  const clipboardData = new DataTransfer();
  clipboardData.setData('text/plain', date);

  input.dispatchEvent(
    new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true })
  );
}

describe('sl-date-range-field', () => {
  it('should render labeled date editors and one calendar button', async () => {
    await fixture(html`<sl-date-range-field aria-label="Booking dates"></sl-date-range-field>`);

    await expect.element(page.getByRole('group', { name: 'Start date' })).toBeVisible();
    await expect.element(page.getByRole('group', { name: 'End date' })).toBeVisible();
    await expect
      .element(page.getByRole('button', { name: 'Select date range' }))
      .toHaveAttribute('aria-expanded', 'false');
  });

  it.each([
    ['en-GB', 'ltr', '{ArrowRight}', '{ArrowLeft}'],
    ['ja-JP', 'ltr', '{ArrowRight}', '{ArrowLeft}'],
    ['en-GB', 'rtl', '{ArrowLeft}', '{ArrowRight}']
  ])(
    'should move between date editors with the horizontal arrows in %s (%s)',
    async (locale, dir, forward, backward) => {
      const field = await fixture<DateRangeField>(html`
          <sl-date-range-field
            dir=${dir}
            locale=${locale}
            value="2026-03-14/2026-03-20"></sl-date-range-field>
        `),
        start = page.getByRole('group', { name: 'Start date' }).getByRole('spinbutton'),
        end = page.getByRole('group', { name: 'End date' }).getByRole('spinbutton'),
        change = vi.fn<(event: Event) => void>();

      field.addEventListener('sl-change', change);
      field.focus();
      await userEvent.keyboard(backward);

      expect(start.first().element().matches(':focus')).to.be.true;

      await userEvent.keyboard(forward.repeat(2));

      expect(start.last().element().matches(':focus')).to.be.true;

      await userEvent.keyboard(forward);

      expect(end.first().element().matches(':focus')).to.be.true;

      await userEvent.keyboard(backward);

      expect(start.last().element().matches(':focus')).to.be.true;

      await userEvent.keyboard(forward.repeat(4));

      expect(end.last().element().matches(':focus')).to.be.true;

      expect(change).not.toHaveBeenCalled();
    }
  );

  it('should keep focus in the start date after typing its last segment or a separator', async () => {
    const field = await fixture<DateRangeField>(html`
        <sl-date-range-field locale="en-GB"></sl-date-range-field>
      `),
      year = page.getByRole('group', { name: 'Start date' }).getByRole('spinbutton').last();

    field.focus();
    await userEvent.keyboard('14032026');
    expect(year.element().matches(':focus')).to.be.true;
    await userEvent.keyboard('/');
    expect(year.element().matches(':focus')).to.be.true;
    expect(editor(field, 'start').value).to.equalDate(month);
    expect(editor(field, 'end').value).to.be.undefined;
  });

  it.each(['start', 'end'] as const)(
    'should collapse segment selection and preserve full-date copying in the %s editor',
    async id => {
      const field = await fixture<DateRangeField>(html`
          <sl-date-range-field value="2026-03-14/2026-03-20"></sl-date-range-field>
        `),
        input = editor(field, id),
        segment = await firstSegment(field, id);

      segment.focus();
      await input.updateComplete;
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

      const selection = field.ownerDocument.getSelection()!;

      expect(input.shadowRoot?.activeElement).to.equal(segment);
      expect(selection.rangeCount).to.equal(1);
      expect(selection.isCollapsed).to.be.true;
      expect(selection.toString()).to.equal('');

      await userEvent.keyboard('{Control>}a{/Control}');
      await input.updateComplete;
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));

      expect(input.shadowRoot?.activeElement).to.equal(
        input.renderRoot.querySelector('.select-all')
      );
      expect(selection.isCollapsed).to.be.false;
      expect(selection.toString()).to.equal(id === 'start' ? '03/14/2026' : '03/20/2026');
    }
  );

  it('should submit and reset a range as a local-date ISO interval', async () => {
    const form = await fixture<HTMLFormElement>(html`
        <form>
          <sl-date-range-field name="dates" value="2026-03-20/2026-03-14"></sl-date-range-field>
        </form>
      `),
      field = form.querySelector('sl-date-range-field')!;

    expect(new FormData(form).get('dates')).to.equal('2026-03-14/2026-03-20');

    field.value = [new Date(2026, 2, 16, 15), new Date(2026, 2, 16, 19)];
    await field.updateComplete;

    expect(new FormData(form).get('dates')).to.equal('2026-03-16/2026-03-16');

    form.reset();
    await field.updateComplete;

    expect(new FormData(form).get('dates')).to.equal('2026-03-14/2026-03-20');
  });

  it('should preserve the first typed date and report validity until the range is complete', async () => {
    const field = await fixture<DateRangeField>(html`<sl-date-range-field></sl-date-range-field>`),
      start = page.getByRole('group', { name: 'Start date' }).getByRole('spinbutton').first(),
      end = page.getByRole('group', { name: 'End date' }).getByRole('spinbutton').first(),
      change = vi.fn<(event: Event) => void>();

    field.addEventListener('sl-change', change);
    paste(start.element(), '2026-03-14');
    await field.updateComplete;

    expect(field.valid).to.be.false;
    expect(field.formValue).to.be.null;
    expect(change).not.toHaveBeenCalled();

    paste(end.element(), '2026-03-20');
    await field.updateComplete;

    expect(field.valid).to.be.true;
    expect(field.formValue).to.equal('2026-03-14/2026-03-20');
    expect(change).toHaveBeenCalledTimes(1);
  });

  it('should commit a range in chronological order and announce it after selection', async () => {
    const field = await fixture<DateRangeField>(
        html`<sl-date-range-field .month=${month}></sl-date-range-field>`
      ),
      announcements = listenForAnnouncements(),
      button = pickerButton(),
      change = vi.fn<(event: Event) => void>();

    field.addEventListener('sl-change', change);
    await button.click();

    const calendar = field.renderRoot.querySelector<Calendar>('sl-calendar')!;

    await expect.poll(() => calendar.visibleMonthCount).toBe(2);

    await userEvent.click(dayButton(calendar, 20));

    expect(field.value).to.be.undefined;
    await expect.poll(announcements).toEqual([expect.stringContaining('Select second date')]);

    await userEvent.click(dayButton(calendar, 14));

    await expect.element(button).toHaveAttribute('aria-expanded', 'false');

    expect(field.formValue).to.equal('2026-03-14/2026-03-20');
    expect(change).toHaveBeenCalledTimes(1);
    expect((await firstSegment(field, 'start')).matches(':focus')).to.be.true;
    await expect
      .poll(announcements)
      .toEqual([
        expect.stringContaining('Select second date'),
        expect.stringContaining('You selected range')
      ]);
  });

  it('should let Escape cancel an unfinished range before dismissing the picker', async () => {
    const field = await fixture<DateRangeField>(
        html`<sl-date-range-field number-of-months="1" .month=${month}></sl-date-range-field>`
      ),
      button = pickerButton(),
      onEscape = vi.fn<(event: KeyboardEvent) => void>();

    const parent = field.parentElement!;
    parent.addEventListener('keydown', onEscape);
    onTestFinished(() => parent.removeEventListener('keydown', onEscape));

    await button.click();

    const calendar = field.renderRoot.querySelector<Calendar>('sl-calendar')!;

    await expect.poll(() => dayButton(calendar, 14)).toBeTruthy();

    visibleMonths(calendar)[0].focus(month);
    await userEvent.keyboard('{Enter}');

    expect(calendar.rangeStart).to.equalDate(month);

    await userEvent.keyboard('{ArrowRight}');

    await expect.poll(() => dayButton(calendar, 15)?.part.contains('range-preview')).toBe(true);

    await userEvent.keyboard('{Escape}');

    expect(calendar.rangeStart).to.be.undefined;
    await expect.element(button).toHaveAttribute('aria-expanded', 'true');

    await userEvent.keyboard('{Escape}');

    await expect.element(button).toHaveAttribute('aria-expanded', 'false');
    expect(button.element().matches(':focus')).to.be.true;
    expect(field.value).to.be.undefined;
    expect(onEscape.mock.calls.some(([event]) => event.key === 'Escape')).to.be.false;
  });

  it('should allow calendar browsing in readonly mode without enabling date selection', async () => {
    const field = await fixture<DateRangeField>(
      html`<sl-date-range-field readonly .month=${month}></sl-date-range-field>`
    );

    await page.getByRole('button', { name: 'Select date range' }).click();

    const calendar = field.renderRoot.querySelector<Calendar>('sl-calendar')!;

    await expect.poll(() => dayButton(calendar, 14)?.disabled).toBe(true);
    await expect.element(page.getByRole('button', { name: /Next month/ })).toBeEnabled();
  });

  it('should clear a pointer preview when focus leaves the calendar and keep the start date', async () => {
    const field = await fixture<DateRangeField>(html`
        <sl-date-range-field
          number-of-months="1"
          require-confirmation
          .month=${month}></sl-date-range-field>
      `),
      button = pickerButton();

    await button.click();

    const calendar = field.renderRoot.querySelector<Calendar>('sl-calendar')!;

    await expect.poll(() => dayButton(calendar, 14)).toBeTruthy();

    await userEvent.click(dayButton(calendar, 14));
    await userEvent.hover(dayButton(calendar, 20));

    expect(dayButton(calendar, 20).part.contains('range-preview')).to.be.true;

    (page.getByRole('button', { name: 'Confirm' }).element() as HTMLElement).focus();

    await expect.poll(() => dayButton(calendar, 20).part.contains('range-preview')).toBe(false);
    expect(calendar.rangeStart).to.equalDate(month);
    await expect.element(button).toHaveAttribute('aria-expanded', 'true');
  });

  it('should close the picker when the backdrop is clicked', async () => {
    const field = await fixture<DateRangeField>(
        html`<sl-date-range-field .month=${month}></sl-date-range-field>`
      ),
      button = pickerButton();

    await button.click();
    const dialog = field.renderRoot.querySelector('dialog')!;

    await expect.poll(() => dialog.matches(':modal')).toBe(true);

    const { left, top } = dialog.getBoundingClientRect();
    dialog.dispatchEvent(
      new MouseEvent('click', { clientX: left - 1, clientY: top, bubbles: true })
    );

    await expect.element(button).toHaveAttribute('aria-expanded', 'false');
    expect(button.element().matches(':focus')).to.be.true;
  });

  it('should keep the field editors and other page controls out of the modal focus order', async () => {
    const wrapper = await fixture(html`
      <div>
        <sl-date-range-field number-of-months="1" .month=${month}></sl-date-range-field>
        <button>Outside the picker</button>
      </div>
    `);

    const field = wrapper.querySelector('sl-date-range-field')!,
      button = pickerButton(),
      start = await firstSegment(field, 'start'),
      outside = wrapper.querySelector('button')!;

    await button.click();

    await expect
      .poll(() => field.renderRoot.querySelector('sl-calendar')?.matches(':focus-within'))
      .toBe(true);

    start.focus();
    outside.focus();

    expect(field.calendar?.matches(':focus-within')).to.be.true;

    for (let i = 0; i < 6; i++) {
      await userEvent.tab();

      expect(start.matches(':focus')).to.be.false;
      expect(button.element().matches(':focus')).to.be.false;
      expect(outside.matches(':focus')).to.be.false;
    }

    await expect.element(button).toHaveAttribute('aria-expanded', 'true');
  });

  it('should move focus to the start date after completing a range with the keyboard', async () => {
    const field = await fixture<DateRangeField>(
        html`<sl-date-range-field number-of-months="1" .month=${month}></sl-date-range-field>`
      ),
      button = pickerButton();

    await button.click();

    const calendar = field.renderRoot.querySelector<Calendar>('sl-calendar')!;

    await expect.poll(() => dayButton(calendar, 14)).toBeTruthy();

    visibleMonths(calendar)[0].focus(month);
    await userEvent.keyboard('{Enter}{ArrowRight}{Enter}');

    await expect.element(button).toHaveAttribute('aria-expanded', 'false');
    expect(field.formValue).to.equal('2026-03-14/2026-03-15');
    expect((await firstSegment(field, 'start')).matches(':focus')).to.be.true;
  });

  it('should keep a custom error until it is cleared and then show the range error', async () => {
    const field = await fixture<DateRangeField>(html`
      <sl-date-range-field value="2026-03-14/2026-03-20"></sl-date-range-field>
    `);

    field.setCustomValidity('Dates are unavailable.');
    expect(field.valid).to.be.false;
    expect(field.validationMessage).to.equal('Dates are unavailable.');

    field.required = true;
    field.value = undefined;
    await field.updateComplete;
    expect(field.validationMessage).to.equal('Dates are unavailable.');

    field.setCustomValidity('');
    expect(field.valid).to.be.false;
    expect(field.validationMessage).to.equal('Please enter a start and end date.');
  });

  it('should keep an asynchronous sl-validate error after the promise resolves', async () => {
    const form = await fixture<HTMLFormElement>(html`
        <form>
          <sl-date-range-field value="2026-03-14/2026-03-20"></sl-date-range-field>
        </form>
      `),
      field = form.querySelector('sl-date-range-field')!,
      validate = vi.fn<() => void>(() => {
        field.setCustomValidity(Promise.resolve('Dates are unavailable.'));
      });

    field.addEventListener('sl-validate', validate);
    field.updateValidity();
    expect(field.validityState).to.equal('pending');
    await expect.poll(() => field.validityState).not.to.equal('pending');

    expect(validate).toHaveBeenCalledTimes(1);
    expect(field.validityState).to.equal('invalid');
    expect(field.validationMessage).to.equal('Dates are unavailable.');
    expect(form.checkValidity()).to.be.false;
  });

  it('should keep a validation message set while handling sl-validate', async () => {
    const field = await fixture<DateRangeField>(html`<sl-date-range-field></sl-date-range-field>`);

    field.addEventListener('sl-validate', () => {
      field.setCustomValidity(field.value ? 'These dates are taken.' : '');
    });
    field.value = [new Date(2026, 2, 14), new Date(2026, 2, 20)];
    await field.updateComplete;
    await Promise.all([editor(field, 'start').updateComplete, editor(field, 'end').updateComplete]);

    expect(field.valid).to.be.false;
    expect(field.validationMessage).to.equal('These dates are taken.');
  });

  it('should preserve drafts when a Lit app renders the emitted value back asynchronously', async () => {
    const wrapper = await fixture<HTMLDivElement>(html`<div></div>`);
    let range: DateRange | undefined = [month, new Date(2026, 2, 20)];

    const renderApp = (): void => {
      render(
        html`
          <sl-date-range-field
            locale="en-GB"
            .value=${range}
            @sl-change=${(event: CustomEvent<DateRange | undefined>) => {
              range = event.detail;
              queueMicrotask(renderApp);
            }}></sl-date-range-field>
          <button>Outside the field</button>
        `,
        wrapper
      );
    };

    renderApp();
    const field = wrapper.querySelector('sl-date-range-field')!;
    await field.updateComplete;
    const start = editor(field, 'start'),
      end = editor(field, 'end'),
      day = await firstSegment(field, 'start');

    day.focus();
    await userEvent.keyboard('{Backspace}');
    await field.updateComplete;

    expect(range).to.be.null;
    expect(start.dateParts).to.deep.equal({ day: undefined, month: 3, year: 2026 });
    expect(end.value).to.equalDate(new Date(2026, 2, 20));
    expect(field.valid).to.be.false;

    await userEvent.keyboard('25');
    await field.updateComplete;

    expect(field.formValue).to.equal('2026-03-20/2026-03-25');
    expect(start.value).to.equalDate(new Date(2026, 2, 25));
    expect(end.value).to.equalDate(new Date(2026, 2, 20));

    wrapper.querySelector('button')!.focus();
    await field.updateComplete;

    expect(start.value).to.equalDate(new Date(2026, 2, 20));
    expect(end.value).to.equalDate(new Date(2026, 2, 25));
  });

  it('should only reorder typed dates when focus leaves the field', async () => {
    const wrapper = await fixture(html`
        <div>
          <sl-date-range-field value="2026-03-14/2026-03-20"></sl-date-range-field>
          <button>Outside the field</button>
        </div>
      `),
      field = wrapper.querySelector('sl-date-range-field')!,
      start = await firstSegment(field, 'start'),
      end = await firstSegment(field, 'end');

    field.addEventListener('sl-change', (event: CustomEvent<DateRange | undefined>) => {
      field.value = event.detail;
    });

    start.focus();
    paste(start, '2026-03-25');
    end.focus();
    await field.updateComplete;

    expect(editor(field, 'start').value).to.equalDate(new Date(2026, 2, 25));
    expect(editor(field, 'end').value).to.equalDate(new Date(2026, 2, 20));

    paste(end, '2026-03-30');
    await field.updateComplete;

    expect(field.formValue).to.equal('2026-03-25/2026-03-30');

    paste(end, '2026-03-10');
    wrapper.querySelector('button')!.focus();
    await field.updateComplete;

    expect(editor(field, 'start').value).to.equalDate(new Date(2026, 2, 10));
    expect(editor(field, 'end').value).to.equalDate(new Date(2026, 2, 25));
    expect(field.formValue).to.equal('2026-03-10/2026-03-25');
  });

  it('should preserve the remaining date parts when an app writes back sl-change', async () => {
    const field = await fixture<DateRangeField>(html`
        <sl-date-range-field locale="en-GB" value="2026-03-14/2026-03-20"></sl-date-range-field>
      `),
      start = editor(field, 'start'),
      end = editor(field, 'end');

    field.addEventListener('sl-change', (event: CustomEvent<DateRange | undefined>) => {
      field.value = event.detail;
    });

    (await firstSegment(field, 'start')).focus();
    await userEvent.keyboard('{Backspace}');
    await field.updateComplete;
    await Promise.all([start.updateComplete, end.updateComplete]);

    expect(field.formValue).to.be.null;
    expect(start.dateParts.month).to.equal(3);
    expect(start.dateParts.year).to.equal(2026);
    expect(start.dateParts.day).to.be.undefined;
    expect(end.value).to.equalDate(new Date(2026, 2, 20));
    expect(field.valid).to.be.false;

    field.value = undefined;
    await field.updateComplete;
    await Promise.all([start.updateComplete, end.updateComplete]);

    expect(start.dateParts).to.deep.equal({});
    expect(end.dateParts).to.deep.equal({});
  });

  it('should move focus to the end date when tabbing out of a fully selected start date', async () => {
    const field = await fixture<DateRangeField>(
      html`<sl-date-range-field value="2026-03-14/2026-03-20"></sl-date-range-field>`
    );

    (await firstSegment(field, 'start')).focus();
    await userEvent.keyboard('{Control>}a{/Control}');

    await expect.poll(() => editor(field, 'start').selectAll).toBe(true);

    await userEvent.tab();

    await expect.poll(async () => (await firstSegment(field, 'end')).matches(':focus')).toBe(true);
  });

  it('should only apply a range chosen in the calendar after it is confirmed', async () => {
    const field = await fixture<DateRangeField>(html`
        <sl-date-range-field
          number-of-months="1"
          require-confirmation
          .month=${month}></sl-date-range-field>
      `),
      announcements = listenForAnnouncements(),
      button = pickerButton(),
      change = vi.fn<(event: Event) => void>();

    field.addEventListener('sl-change', change);
    await button.click();

    const calendar = field.renderRoot.querySelector<Calendar>('sl-calendar')!;

    await expect.poll(() => dayButton(calendar, 14)).toBeTruthy();

    await userEvent.click(dayButton(calendar, 14));

    await expect.poll(announcements).toEqual([expect.stringContaining('Select second date')]);

    await userEvent.click(dayButton(calendar, 20));

    await expect.element(button).toHaveAttribute('aria-expanded', 'true');
    expect(field.value).to.be.undefined;
    await expect
      .poll(announcements)
      .toEqual([
        expect.stringContaining('Select second date'),
        expect.stringContaining('Confirm to apply.')
      ]);
    expect(announcements()[1]).to.contain('March 14, 2026');
    expect(announcements()[1]).to.contain('March 20, 2026');

    await page.getByRole('button', { name: 'Confirm' }).click();

    await expect.element(button).toHaveAttribute('aria-expanded', 'false');
    expect(field.formValue).to.equal('2026-03-14/2026-03-20');
    expect(change).toHaveBeenCalledTimes(1);
    expect((await firstSegment(field, 'start')).matches(':focus')).to.be.true;
    await expect
      .poll(announcements)
      .toEqual([
        expect.stringContaining('Select second date'),
        expect.stringContaining('Confirm to apply.'),
        expect.stringContaining('You selected range')
      ]);
  });

  it('should preserve a typed start date when confirming an empty picker', async () => {
    const field = await fixture<DateRangeField>(
        html`<sl-date-range-field require-confirmation></sl-date-range-field>`
      ),
      start = editor(field, 'start');

    paste(await firstSegment(field, 'start'), '2026-03-14');
    await start.updateComplete;
    await pickerButton().click();
    await page.getByRole('button', { name: 'Confirm' }).click();
    await field.updateComplete;
    await start.updateComplete;

    expect(start.value).to.equalDate(month);
    expect(field.formValue).to.be.null;
    expect(field.valid).to.be.false;
  });

  it('should apply an explicit clear when confirming the picker', async () => {
    const field = await fixture<DateRangeField>(html`
      <sl-date-range-field require-confirmation value="2026-03-14/2026-03-20"></sl-date-range-field>
    `);

    await pickerButton().click();
    field.calendar!.range = undefined;
    await page.getByRole('button', { name: 'Confirm' }).click();
    await field.updateComplete;

    expect(field.value).to.be.undefined;
    expect(editor(field, 'start').value).to.be.undefined;
    expect(editor(field, 'end').value).to.be.undefined;
  });

  it('should clear a typed draft when the picker explicitly selects an empty range', async () => {
    const field = await fixture<DateRangeField>(
        html`<sl-date-range-field require-confirmation></sl-date-range-field>`
      ),
      start = editor(field, 'start');

    paste(await firstSegment(field, 'start'), '2026-03-14');
    await start.updateComplete;
    await pickerButton().click();
    field.calendar!.range = [];
    await page.getByRole('button', { name: 'Confirm' }).click();
    await field.updateComplete;
    await start.updateComplete;

    expect(start.value).to.be.undefined;
    expect(field.valid).to.be.true;
  });

  it('should only close the picker for slotted actions that have hide-picker', async () => {
    const onAction = vi.fn<(event: MouseEvent) => void>();

    await fixture(html`
      <sl-date-range-field number-of-months="1" .month=${month}>
        <button type="button">Help</button>
        <button @click=${onAction} hide-picker type="button">Next 7 days</button>
      </sl-date-range-field>
    `);

    const button = pickerButton();

    await button.click();
    await page.getByRole('button', { name: 'Help' }).click();

    await expect.element(button).toHaveAttribute('aria-expanded', 'true');

    await page.getByRole('button', { name: 'Next 7 days' }).click();

    expect(onAction).toHaveBeenCalledTimes(1);
    await expect.element(button).toHaveAttribute('aria-expanded', 'false');
  });

  it('should choose the range in a slotted calendar', async () => {
    const field = await fixture<DateRangeField>(html`
        <sl-date-range-field value="2026-03-02/2026-03-05">
          <sl-calendar slot="calendar" mode="range"></sl-calendar>
        </sl-date-range-field>
      `),
      calendar = field.querySelector<Calendar>('sl-calendar')!,
      button = pickerButton();

    expect(field.calendar).to.equal(calendar);
    expect(calendar.range?.[1]).to.equalDate(new Date(2026, 2, 5));

    await button.click();

    await expect.poll(() => calendar.matches(':focus-within')).toBe(true);

    (button.element() as HTMLElement).focus();

    expect(calendar.matches(':focus-within')).to.be.true;
    await expect.element(button).toHaveAttribute('aria-expanded', 'true');

    await userEvent.click(dayButton(calendar, 14));
    await userEvent.click(dayButton(calendar, 20));

    await expect.element(button).toHaveAttribute('aria-expanded', 'false');
    expect(field.formValue).to.equal('2026-03-14/2026-03-20');
  });

  it('should discard an unfinished range in a slotted calendar when confirming', async () => {
    const field = await fixture<DateRangeField>(html`
        <sl-date-range-field require-confirmation>
          <sl-calendar slot="calendar" mode="range" .month=${month}></sl-calendar>
        </sl-date-range-field>
      `),
      calendar = field.querySelector('sl-calendar')!,
      button = pickerButton();

    await button.click();

    await expect.poll(() => calendar.matches(':focus-within')).toBe(true);

    await userEvent.click(dayButton(calendar, 14));

    expect(calendar.rangeStart).to.equalDate(month);

    await page.getByRole('button', { name: 'Confirm' }).click();

    await expect.element(button).toHaveAttribute('aria-expanded', 'false');
    expect(field.value).to.be.undefined;

    await button.click();

    await expect.poll(() => calendar.matches(':focus-within')).toBe(true);

    await userEvent.click(dayButton(calendar, 20));

    expect(calendar.range).to.be.undefined;
    expect(calendar.rangeStart).to.equalDate(new Date(2026, 2, 20));
  });

  it('should use the form label’s default semibold weight', async () => {
    const formField = await fixture(html`
      <sl-form-field label="Booking dates">
        <sl-date-range-field></sl-date-range-field>
      </sl-form-field>
    `);

    await expect
      .poll(() => {
        const label = formField.querySelector('sl-label label');

        return label && getComputedStyle(label).fontWeight;
      })
      .toBe('600');
  });

  it('should tint the dates on hover, but not while the calendar button is hovered', async () => {
    const field = await fixture<DateRangeField>(html`<sl-date-range-field></sl-date-range-field>`),
      wrapper = field.renderRoot.querySelector('.wrapper')!,
      idle = getComputedStyle(wrapper).backgroundColor;

    await userEvent.hover(editor(field, 'start'));

    expect(getComputedStyle(wrapper).backgroundColor).not.to.equal(idle);

    await userEvent.hover(field.renderRoot.querySelector('sl-field-button')!);

    expect(getComputedStyle(wrapper).backgroundColor).to.equal(idle);
  });

  it('should not tint the dates on hover while editing or when disabled', async () => {
    const field = await fixture<DateRangeField>(html`<sl-date-range-field></sl-date-range-field>`),
      wrapper = field.renderRoot.querySelector('.wrapper')!,
      idle = getComputedStyle(wrapper).backgroundColor;

    (await firstSegment(field, 'start')).focus();
    await userEvent.hover(editor(field, 'end'));

    expect(getComputedStyle(wrapper).backgroundColor).to.equal(idle);

    field.disabled = true;
    await field.updateComplete;

    expect(getComputedStyle(wrapper).backgroundColor).to.equal(idle);
  });

  it('should be enabled again after disabled is set back to false', async () => {
    const field = await fixture<DateRangeField>(html`<sl-date-range-field></sl-date-range-field>`),
      button = field.renderRoot.querySelector('sl-field-button')!;

    field.disabled = true;
    await field.updateComplete;

    expect(button.disabled).to.be.true;

    field.disabled = false;
    await field.updateComplete;

    expect(button.disabled).to.be.false;
  });

  it('should not let a slotted calendar change a readonly field', async () => {
    const field = await fixture<DateRangeField>(html`
        <sl-date-range-field readonly require-confirmation value="2026-03-02/2026-03-05">
          <sl-calendar slot="calendar" mode="range"></sl-calendar>
        </sl-date-range-field>
      `),
      calendar = field.querySelector<Calendar>('sl-calendar')!,
      button = page.getByRole('button', { name: 'Select date range' }),
      change = vi.fn<(event: Event) => void>();

    field.addEventListener('sl-change', change);
    await button.click();

    await expect.poll(() => calendar.matches(':focus-within')).toBe(true);

    await userEvent.click(dayButton(calendar, 14));
    await userEvent.click(dayButton(calendar, 20));
    await page.getByRole('button', { name: 'Confirm' }).click();

    await expect.element(button).toHaveAttribute('aria-expanded', 'false');
    expect(field.formValue).to.equal('2026-03-02/2026-03-05');
    expect(calendar.range?.[0]).to.equalDate(new Date(2026, 2, 2));
    expect(change).not.toHaveBeenCalled();

    // Without confirmation the calendar reports the range right away, which is ignored as well.
    field.requireConfirmation = false;
    await button.click();

    await expect.poll(() => calendar.matches(':focus-within')).toBe(true);

    await userEvent.click(dayButton(calendar, 14));
    await userEvent.click(dayButton(calendar, 20));

    expect(field.formValue).to.equal('2026-03-02/2026-03-05');
    expect(calendar.range?.[1]).to.equalDate(new Date(2026, 2, 5));
    expect(change).not.toHaveBeenCalled();
  });

  describe('validation', () => {
    const range = (start: number, end: number): [Date, Date] => [
      new Date(2026, 2, start),
      new Date(2026, 2, end)
    ];

    it('should require a range when required, and be valid once there is one', async () => {
      const field = await fixture<DateRangeField>(
        html`<sl-date-range-field required></sl-date-range-field>`
      );

      expect(field.valid).to.be.false;
      expect(field.validationMessage).to.equal('Please enter a start and end date.');

      field.value = range(14, 20);
      await field.updateComplete;

      expect(field.valid).to.be.true;
      expect(field.validationMessage).to.equal('');

      field.value = undefined;
      await field.updateComplete;

      expect(field.valid).to.be.false;
    });

    it('should not require a range when optional', async () => {
      const field = await fixture<DateRangeField>(
        html`<sl-date-range-field></sl-date-range-field>`
      );

      expect(field.valid).to.be.true;
    });

    it('should reject a range that starts before the minimum, the minimum itself included', async () => {
      const field = await fixture<DateRangeField>(
        html`<sl-date-range-field .min=${new Date(2026, 2, 10)}></sl-date-range-field>`
      );

      field.value = range(9, 20);
      await field.updateComplete;

      expect(field.valid).to.be.false;
      expect(field.validationMessage).to.match(/^Please select a date that is no earlier than /);

      field.value = range(10, 20);
      await field.updateComplete;

      expect(field.valid).to.be.true;
    });

    it('should reject a range that ends after the maximum, the maximum itself included', async () => {
      const field = await fixture<DateRangeField>(
        html`<sl-date-range-field .max=${new Date(2026, 2, 25)}></sl-date-range-field>`
      );

      field.value = range(14, 26);
      await field.updateComplete;

      expect(field.valid).to.be.false;
      expect(field.validationMessage).to.match(/^Please select a date that is no later than /);

      field.value = range(14, 25);
      await field.updateComplete;

      expect(field.valid).to.be.true;
    });

    it('should compare the dates with a minimum and maximum that have a time', async () => {
      const field = await fixture<DateRangeField>(html`
        <sl-date-range-field
          .max=${new Date(2026, 2, 25, 8)}
          .min=${new Date(2026, 2, 10, 18)}
          .value=${range(10, 25)}></sl-date-range-field>
      `);

      expect(field.valid).to.be.true;
    });

    it('should reject a range that starts or ends on a disabled date', async () => {
      const field = await fixture<DateRangeField>(html`
        <sl-date-range-field
          .disabledDates=${[new Date(2026, 2, 14), new Date(2026, 2, 17)]}></sl-date-range-field>
      `);

      for (const value of [range(14, 20), range(10, 14)]) {
        field.value = value;
        await field.updateComplete;

        expect(field.valid, field.formValue!).to.be.false;
        expect(field.validationMessage).to.equal('Please choose dates that are available.');
      }

      // A disabled date in between is allowed, like when choosing the range in the calendar.
      field.value = range(15, 20);
      await field.updateComplete;

      expect(field.valid).to.be.true;
    });

    it('should validate again when the constraints change', async () => {
      const field = await fixture<DateRangeField>(
        html`<sl-date-range-field .value=${range(14, 20)}></sl-date-range-field>`
      );

      expect(field.valid).to.be.true;

      field.min = new Date(2026, 2, 15);
      await field.updateComplete;

      expect(field.valid).to.be.false;

      field.min = undefined;
      field.max = new Date(2026, 2, 19);
      await field.updateComplete;

      expect(field.valid).to.be.false;

      field.max = undefined;
      field.disabledDates = [new Date(2026, 2, 20)];
      await field.updateComplete;

      expect(field.valid).to.be.false;

      field.disabledDates = undefined;
      field.required = true;
      await field.updateComplete;

      expect(field.valid).to.be.true;
    });

    it('should be valid again after an invalid range is corrected or cleared', async () => {
      const field = await fixture<DateRangeField>(html`
        <sl-date-range-field
          .min=${new Date(2026, 2, 10)}
          .value=${range(5, 20)}></sl-date-range-field>
      `);

      expect(field.valid).to.be.false;

      field.value = range(12, 20);
      await field.updateComplete;

      expect(field.valid).to.be.true;

      field.value = range(5, 20);
      await field.updateComplete;

      expect(field.valid).to.be.false;

      field.value = undefined;
      await field.updateComplete;

      expect(field.valid).to.be.true;
    });

    it.each([
      {
        action: 'resetting the form',
        clear: (form: HTMLFormElement, _field: DateRangeField) => form.reset()
      },
      {
        action: 'clearing the value',
        clear: (_form: HTMLFormElement, field: DateRangeField) => {
          field.value = undefined;
        }
      }
    ])('should clear mixed date drafts and restore validity after $action', async ({ clear }) => {
      const form = await fixture<HTMLFormElement>(html`
          <form>
            <sl-date-range-field locale="en-US" name="dates"></sl-date-range-field>
          </form>
        `),
        field = form.querySelector('sl-date-range-field')!,
        start = editor(field, 'start'),
        end = editor(field, 'end');

      (await firstSegment(field, 'start')).focus();
      await userEvent.keyboard('3');
      paste(await firstSegment(field, 'end'), '2026-03-20');
      await end.updateComplete;

      expect(start.dateParts).to.deep.equal({ month: 3 });
      expect(end.value).to.equalDate(new Date(2026, 2, 20));
      expect(form.checkValidity()).to.be.false;

      clear(form, field);
      await field.updateComplete;
      await Promise.all([start.updateComplete, end.updateComplete]);

      expect(start.dateParts).to.deep.equal({});
      expect(end.dateParts).to.deep.equal({});
      expect(field.validationMessage).to.equal('');
      expect(form.checkValidity()).to.be.true;
      expect(new FormData(form).get('dates')).to.be.null;
    });

    it('should submit nothing while the range is invalid', async () => {
      const form = await fixture<HTMLFormElement>(html`
          <form>
            <sl-date-range-field
              name="dates"
              .max=${new Date(2026, 2, 25)}
              .value=${range(14, 30)}></sl-date-range-field>
          </form>
        `),
        field = form.querySelector('sl-date-range-field')!;

      expect(form.checkValidity()).to.be.false;

      field.value = range(14, 25);
      await field.updateComplete;

      expect(form.checkValidity()).to.be.true;
      expect(new FormData(form).get('dates')).to.equal('2026-03-14/2026-03-25');
    });
  });
});
