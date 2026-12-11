import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { DateInput, type SlDateInputEvent } from './date-input.js';

// The date input has no tag of its own; components register it in their scoped registry.
customElements.define('sl-date-input', DateInput);

declare global {
  interface HTMLElementTagNameMap {
    'sl-date-input': DateInput;
  }
}

function segments(el: DateInput): HTMLElement[] {
  return Array.from(el.renderRoot.querySelectorAll<HTMLElement>('[role="spinbutton"]'));
}

/** Types the digits one key press at a time, like the date field tests do. */
async function type(digits: string): Promise<void> {
  for (const digit of digits) {
    await userEvent.keyboard(digit);
  }
}

function paste(target: Element, text: string): void {
  const clipboardData = new DataTransfer();
  clipboardData.setData('text/plain', text);

  target.dispatchEvent(
    new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true })
  );
}

describe('sl-date-input', () => {
  let el: DateInput;

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-date-input></sl-date-input>`);
    });

    it('should be a group of one spinbutton per date part', () => {
      expect(el.elementInternals.role).to.equal('group');
      expect(segments(el).map(segment => segment.getAttribute('aria-label'))).to.deep.equal([
        'Month',
        'Day',
        'Year'
      ]);
    });

    it('should not render a picker', () => {
      expect(el.renderRoot.querySelector('sl-field-button')).not.to.exist;
      expect(el.renderRoot.querySelector('dialog')).not.to.exist;
    });

    it('should not have a value', () => {
      expect(el.value).to.be.undefined;
      expect(el.matches(':state(has-value)')).to.be.false;
      expect(segments(el).map(segment => segment.textContent?.trim())).to.deep.equal([
        'MM',
        'DD',
        'YYYY'
      ]);
    });

    it('should follow the order of the locale', async () => {
      el.locale = 'nl';
      el.value = new Date(2026, 2, 14);
      await el.updateComplete;

      expect(segments(el).map(segment => segment.textContent?.trim())).to.deep.equal([
        '14',
        '03',
        '2026'
      ]);
    });
  });

  describe('form integration', () => {
    it('should not take part in a form', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <sl-date-input name="date" .value=${new Date(2026, 2, 14)}></sl-date-input>
        </form>
      `);

      expect(Array.from(new FormData(form).keys())).to.be.empty;
      expect(form.elements).to.have.lengthOf(0);
    });

    it('should not emit form control events', async () => {
      const onEvent = vi.fn<(event: Event) => void>(),
        wrapper = await fixture(html`<div></div>`);

      ['sl-form-control', 'sl-update-state', 'sl-update-validity', 'sl-validate'].forEach(name =>
        wrapper.addEventListener(name, onEvent)
      );

      el = document.createElement('sl-date-input');
      wrapper.append(el);
      await el.updateComplete;

      segments(el)[0].focus();
      await type('03142026');
      segments(el)[2].blur();

      expect(el.value).to.equalDate(new Date(2026, 2, 14));
      expect(onEvent).not.toHaveBeenCalled();
    });
  });

  describe('value', () => {
    beforeEach(async () => {
      el = await fixture(html`<sl-date-input .value=${new Date(2026, 2, 14)}></sl-date-input>`);
    });

    it('should show the value in the segments', () => {
      expect(el.matches(':state(has-value)')).to.be.true;
      expect(segments(el).map(segment => segment.textContent?.trim())).to.deep.equal([
        '03',
        '14',
        '2026'
      ]);
    });

    it('should expose the value to assistive technology', () => {
      expect(segments(el).map(segment => segment.getAttribute('aria-valuenow'))).to.deep.equal([
        '3',
        '14',
        '2026'
      ]);
      expect(segments(el)[0]).to.have.attribute('aria-valuetext', 'March');
    });

    it('should empty the segments when the value is cleared', async () => {
      el.value = undefined;
      await el.updateComplete;

      expect(el.dateParts).to.deep.equal({});
      expect(el.matches(':state(has-value)')).to.be.false;
    });

    it('should not emit events when the value is set from the outside', async () => {
      const onChange = vi.fn<(event: CustomEvent<Date | undefined>) => void>(),
        onInput = vi.fn<(event: SlDateInputEvent) => void>();

      el.addEventListener('sl-change', onChange);
      el.addEventListener('sl-date-input', onInput);

      el.value = new Date(2026, 4, 1);
      await el.updateComplete;

      expect(onChange).not.toHaveBeenCalled();
      expect(onInput).not.toHaveBeenCalled();
    });
  });

  describe('editing', () => {
    let onChange: ReturnType<typeof vi.fn<(event: CustomEvent<Date | undefined>) => void>>,
      onInput: ReturnType<typeof vi.fn<(event: SlDateInputEvent) => void>>;

    beforeEach(async () => {
      el = await fixture(html`<sl-date-input></sl-date-input>`);

      onChange = vi.fn<(event: CustomEvent<Date | undefined>) => void>();
      onInput = vi.fn<(event: SlDateInputEvent) => void>();
      el.addEventListener('sl-change', onChange);
      el.addEventListener('sl-date-input', onInput);

      segments(el)[0].focus();
    });

    it('should set the value once all parts are typed', async () => {
      await type('03142026');

      expect(el.value).to.equalDate(new Date(2026, 2, 14));
      expect(onChange.mock.lastCall?.[0].detail).to.equalDate(new Date(2026, 2, 14));
    });

    it('should move focus to the next segment when a part is complete', async () => {
      await type('03');

      expect(el.shadowRoot?.activeElement).to.equal(segments(el)[1]);
    });

    it('should report a partial date as a user change without a value', async () => {
      await type('03');

      expect(el.value).to.be.undefined;
      expect(el.dateParts).to.deep.equal({ month: 3 });
      expect(onChange).not.toHaveBeenCalled();
      expect(onInput).toHaveBeenCalled();
      expect(onInput.mock.lastCall?.[0].detail).to.deep.equal({ dirty: true });
    });

    it('should not report a change when nothing was entered', async () => {
      await userEvent.keyboard('{ArrowRight}{ArrowLeft}');

      expect(onChange).not.toHaveBeenCalled();
      expect(onInput).not.toHaveBeenCalled();
    });

    it('should step a part with the arrow keys', async () => {
      await userEvent.keyboard('{ArrowUp}{ArrowUp}{ArrowDown}');

      expect(el.dateParts).to.deep.equal({ month: 1 });

      await userEvent.keyboard('{ArrowDown}');

      expect(el.dateParts).to.deep.equal({ month: 12 });
    });

    it('should clear the value when a part is removed', async () => {
      await type('03142026');
      onChange.mockClear();

      segments(el)[1].focus();
      await userEvent.keyboard('{Backspace}');

      expect(el.value).to.be.undefined;
      expect(el.dateParts).to.include({ month: 3, year: 2026 });
      expect(el.dateParts.day).to.be.undefined;
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange.mock.lastCall?.[0].detail).not.to.exist;
    });

    it('should set the value from a pasted date', () => {
      paste(segments(el)[0], '2026-03-14');

      expect(el.value).to.equalDate(new Date(2026, 2, 14));
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onInput.mock.lastCall?.[0].detail).to.deep.equal({ dirty: true });
    });

    it('should ignore pasted text that is not a date', () => {
      paste(segments(el)[0], 'tomorrow');

      expect(el.value).to.be.undefined;
      expect(onChange).not.toHaveBeenCalled();
    });

    it('should report a partial date that is cleared from the outside', async () => {
      await type('03');
      onInput.mockClear();

      el.value = undefined;

      expect(el.dateParts).to.deep.equal({});
      expect(onInput).toHaveBeenCalledTimes(1);
      expect(onInput.mock.lastCall?.[0].detail).to.deep.equal({ dirty: false });
    });
  });

  describe('readonly, select only and disabled', () => {
    it('should not change a readonly input', async () => {
      el = await fixture(
        html`<sl-date-input readonly .value=${new Date(2026, 2, 14)}></sl-date-input>`
      );

      segments(el)[0].focus();
      await type('5');
      await userEvent.keyboard('{ArrowUp}{Backspace}');
      paste(segments(el)[0], '2027-01-01');

      expect(el.value).to.equalDate(new Date(2026, 2, 14));
      expect(segments(el)[0]).to.have.attribute('aria-readonly', 'true');
    });

    it('should not change a select only input', async () => {
      el = await fixture(html`<sl-date-input select-only></sl-date-input>`);

      segments(el)[0].focus();
      await type('03142026');
      paste(segments(el)[0], '2027-01-01');

      expect(el.value).to.be.undefined;
      expect(el.dateParts).to.deep.equal({});
    });

    it('should not be reachable when disabled', async () => {
      el = await fixture(html`<sl-date-input disabled></sl-date-input>`);

      expect(getComputedStyle(el).pointerEvents).to.equal('none');
      segments(el).forEach(segment => {
        expect(segment).to.have.attribute('aria-disabled', 'true');
        expect(segment).to.have.attribute('contenteditable', 'false');
        expect(segment).not.to.have.attribute('tabindex');
      });
    });
  });

  describe('validation message', () => {
    it('should explain that a date does not exist', async () => {
      el = await fixture(html`<sl-date-input></sl-date-input>`);

      segments(el)[0].focus();
      await type('02312026');

      expect(el.value).to.be.undefined;
      expect(el.getDateValidationMessage()).to.equal('Please enter a valid date.');
    });
  });

  describe('validation message with a minimum and maximum', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-date-input
          locale="en-US"
          .max=${new Date(2026, 2, 20)}
          .min=${new Date(2026, 2, 10)}></sl-date-input>
      `);

      segments(el)[0].focus();
    });

    it('should be empty for an empty, partial or allowed date', async () => {
      expect(el.getDateValidationMessage()).to.equal('');

      await type('03');

      expect(el.getDateValidationMessage()).to.equal('');

      await type('142026');

      expect(el.value).to.equalDate(new Date(2026, 2, 14));
      expect(el.getDateValidationMessage()).to.equal('');
    });

    it('should explain that a typed date is before the minimum', async () => {
      await type('03012026');

      expect(el.value).to.be.undefined;
      expect(el.getDateValidationMessage()).to.equal(
        'Please select a date that is no earlier than 03/10/2026.'
      );
    });

    it('should explain that a typed date is after the maximum', async () => {
      await type('03252026');

      expect(el.value).to.be.undefined;
      expect(el.getDateValidationMessage()).to.equal(
        'Please select a date that is no later than 03/20/2026.'
      );
    });

    it('should explain that a value set from the outside is out of range', async () => {
      el.value = new Date(2026, 3, 1);
      await el.updateComplete;

      expect(el.getDateValidationMessage()).to.equal(
        'Please select a date that is no later than 03/20/2026.'
      );
    });
  });

  describe('placeholder', () => {
    beforeEach(async () => {
      const wrapper = await fixture(html`
        <div>
          <sl-date-input placeholder="Pick a date"></sl-date-input>
          <button>After</button>
        </div>
      `);

      el = wrapper.querySelector('sl-date-input')!;
      await el.updateComplete;
    });

    it('should show the placeholder while empty', () => {
      expect(el.matches(':state(placeholder-shown)')).to.be.true;
      expect(el.renderRoot.querySelector('.placeholder')).to.have.trimmed.text('Pick a date');
    });

    it('should hide the placeholder while focused and show it again afterwards', async () => {
      segments(el)[0].focus();
      await el.updateComplete;

      expect(el.matches(':state(placeholder-shown)')).to.be.false;
      expect(el.matches(':state(has-focus)')).to.be.true;

      el.parentElement!.querySelector('button')!.focus();
      await el.updateComplete;

      expect(el.matches(':state(placeholder-shown)')).to.be.true;
      expect(el.matches(':state(has-focus)')).to.be.false;
    });

    it('should hide the placeholder once a date is entered', async () => {
      el.value = new Date(2026, 2, 14);
      await el.updateComplete;

      expect(el.matches(':state(placeholder-shown)')).to.be.false;
    });

    it.each([
      { kind: 'partial', digits: '03', parts: ['03', 'DD', 'YYYY'] },
      { kind: 'impossible', digits: '02312026', parts: ['02', '31', '2026'] }
    ])('should keep a $kind date visible after leaving the input', async ({ digits, parts }) => {
      segments(el)[0].focus();
      await type(digits);
      await userEvent.tab();
      await el.updateComplete;

      expect(el.parentElement!.querySelector('button')!.matches(':focus')).to.be.true;
      expect(el.value).to.be.undefined;
      expect(el.matches(':state(placeholder-shown)')).to.be.false;
      expect(segments(el).map(segment => segment.textContent?.trim())).to.deep.equal(parts);
    });
  });

  describe('select all', () => {
    let after: HTMLButtonElement;

    beforeEach(async () => {
      const wrapper = await fixture(html`
        <div>
          <sl-date-input .value=${new Date(2026, 2, 14)}></sl-date-input>
          <button>After</button>
        </div>
      `);

      el = wrapper.querySelector('sl-date-input')!;
      after = wrapper.querySelector('button')!;
      await el.updateComplete;

      segments(el)[0].focus();
      await userEvent.keyboard('{Control>}a{/Control}');
      await vi.waitUntil(() => el.shadowRoot?.activeElement?.matches('.select-all'));
    });

    it('should show the whole date as one selection', () => {
      expect(el.selectAll).to.be.true;
      expect(el.renderRoot.querySelector('.select-all')).to.have.trimmed.text('03/14/2026');
    });

    it('should let the browser move focus on Tab, as there is no picker button to go to', async () => {
      await userEvent.tab();

      await expect.poll(() => document.activeElement).toBe(after);
      expect(el.selectAll).to.be.false;
    });

    it('should not clear a readonly or select only date on Delete', async () => {
      for (const property of ['readonly', 'selectOnly'] as const) {
        el[property] = true;
        await userEvent.keyboard('{Delete}');

        expect(el.value, property).to.equalDate(new Date(2026, 2, 14));

        el[property] = false;
      }
    });

    it('should clear the date on Delete', async () => {
      const onChange = vi.fn<(event: CustomEvent<Date | undefined>) => void>();

      el.addEventListener('sl-change', onChange);
      await userEvent.keyboard('{Delete}');

      expect(el.value).to.be.undefined;
      expect(el.dateParts).to.deep.equal({});
      expect(onChange).toHaveBeenCalledTimes(1);
      expect(onChange.mock.lastCall?.[0].detail).not.to.exist;
    });
  });
});
