import '@sl-design-system/button/register.js';
import '@sl-design-system/button-bar/register.js';
import '@sl-design-system/calendar/register.js';
import '@sl-design-system/form/register.js';
import '@sl-design-system/icon/register.js';
import { type Meta, type StoryObj } from '@storybook/web-components-vite';
import { type TemplateResult, html, nothing } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { ref } from 'lit/directives/ref.js';
import { type DateField } from './date-field.js';
import './register.js';

type Props = Pick<
  DateField,
  | 'disabled'
  | 'max'
  | 'min'
  | 'month'
  | 'placeholder'
  | 'readonly'
  | 'requireConfirmation'
  | 'required'
  | 'selectOnly'
  | 'shape'
  | 'showValid'
  | 'showWeekNumbers'
  | 'size'
  | 'value'
> & {
  description?: string | TemplateResult;
  hint?: string | TemplateResult;
  label?: string;
  reportValidity?: boolean;
  slot?(): TemplateResult;
  width?: string;
};
type Story = StoryObj<Props>;

export default {
  title: 'Form/Date field',
  args: {
    disabled: false,
    label: 'Date',
    readonly: false,
    requireConfirmation: false,
    required: false,
    selectOnly: false,
    showValid: true,
    showWeekNumbers: false,
    width: 'fit-content'
  },
  argTypes: {
    description: {
      table: { disable: true }
    },
    hint: {
      table: { disable: true }
    },
    label: {
      table: { disable: true }
    },
    max: {
      control: 'date'
    },
    min: {
      control: 'date'
    },
    month: {
      control: 'date'
    },
    slot: {
      table: { disable: true }
    },
    shape: {
      control: 'inline-radio',
      options: ['rect', 'pill']
    },
    size: {
      control: 'inline-radio',
      options: ['md', 'lg']
    },
    value: {
      control: 'date'
    }
  },
  render: ({
    description,
    disabled,
    hint,
    label,
    max,
    min,
    month,
    placeholder,
    readonly,
    reportValidity,
    requireConfirmation,
    required,
    selectOnly,
    shape,
    showValid,
    showWeekNumbers,
    size,
    slot,
    value,
    width
  }) => {
    const onClick = (event: Event & { target: HTMLElement }): void => {
      event.target.closest('sl-form')?.reportValidity();
    };

    return html`
      ${description ? html`<p>${description}</p>` : nothing}
      <sl-form>
        <sl-form-field .hint=${hint} .label=${label}>
          <sl-date-field
            ?disabled=${disabled}
            ?readonly=${readonly}
            ?require-confirmation=${requireConfirmation}
            ?required=${required}
            ?select-only=${selectOnly}
            ?show-valid=${showValid}
            ?show-week-numbers=${showWeekNumbers}
            .value=${value}
            max=${ifDefined(max?.toISOString())}
            min=${ifDefined(min?.toISOString())}
            month=${ifDefined(month?.toISOString())}
            placeholder=${ifDefined(placeholder)}
            shape=${ifDefined(shape)}
            size=${ifDefined(size)}
            style="width: ${width}">
            ${slot?.()}
          </sl-date-field>
        </sl-form-field>
        ${
          reportValidity
            ? html`
                <sl-button-bar>
                  <sl-button @click=${onClick}>Report validity</sl-button>
                </sl-button-bar>
              `
            : nothing
        }
      </sl-form>
    `;
  }
} satisfies Meta<Props>;

export const Basic: Story = {};

export const Pill: Story = {
  args: {
    shape: 'pill',
    value: new Date(2025, 0, 15)
  }
};

export const Disabled: Story = {
  args: {
    disabled: true,
    value: new Date(2025, 0, 15)
  }
};

export const ExplicitWidth: Story = {
  args: {
    width: '250px'
  }
};

export const ExtraControls: Story = {
  args: {
    description: html`
      This example shows extra controls rendered below the calendar when
      <code>require-confirmation</code> is enabled. The <code>Today</code> button selects today in
      the calendar, the <code>Clear</code> button clears the selection, and the separate Confirm
      button applies the chosen date to the field.
    `,
    requireConfirmation: true,
    slot: () => {
      const onClear = (): void => {
        const dateField = document.querySelector('sl-date-field');

        if (dateField?.calendar) {
          dateField.calendar.selected = undefined;
        }
      };

      const onToday = (): void => {
        const dateField = document.querySelector('sl-date-field');

        if (dateField?.calendar) {
          dateField.calendar.selected = new Date();
        }
      };

      return html`
        <sl-button @click=${onToday} fill="link" variant="primary">Today</sl-button>
        <sl-button @click=${onClear} fill="link" variant="primary">Clear</sl-button>
      `;
    }
  }
};

export const HidePicker: Story = {
  args: {
    description: html`
      This example shows how a custom action can use the <code>hide-picker</code> attribute to run
      its click handler and then automatically close the calendar popup. The
      <code>hide-picker</code> attribute only closes the popup, it does not set a value by itself.
      In this example, the click handler sets the date field value to today before the picker is
      closed.
    `,
    requireConfirmation: false,
    slot: () => {
      const onToday = (event: Event & { target: HTMLElement }): void => {
        const dateField = event.target.closest<DateField>('sl-date-field');

        if (dateField) {
          dateField.value = new Date();
        }
      };

      return html`<sl-button @click=${onToday} fill="link" hide-picker>Today</sl-button>`;
    }
  }
};

export const MinMax: Story = {
  args: {
    hint: 'This story has a minimum date of January 10, 2025 and a maximum date of January 20, 2025. The calendar will open to January 2025 by default.',
    month: new Date(2025, 0, 1),
    max: new Date(2025, 0, 20),
    min: new Date(2025, 0, 10),
    reportValidity: true,
    required: true
  }
};

export const Placeholder: Story = {
  args: {
    hint: 'The component will show a default placeholder that is the date template. You can also set a custom placeholder, but be careful you are not degrading the user experience by doing so.',
    placeholder: 'Pick a date'
  }
};

export const Readonly: Story = {
  args: {
    readonly: true,
    value: new Date(2025, 0, 15)
  }
};

export const Required: Story = {
  args: {
    hint: 'This field is required, if you leave it empty you will see an error message when clicking the button.',
    reportValidity: true,
    required: true
  }
};

export const ValidateOnBlur: Story = {
  render: () => {
    const onClick = (event: Event & { target: HTMLElement }): void => {
      event.target.closest('sl-form')?.reportValidity();
    };

    return html`
      <p>
        This form uses <code>validate-on-blur</code>. Enter a date and clear it, then leave the
        field to see the required validation on blur.
      </p>
      <sl-form validate-on-blur>
        <sl-form-field hint="Required field" label="Date">
          <sl-date-field required></sl-date-field>
        </sl-form-field>
        <sl-button-bar>
          <sl-button @click=${onClick}>Report validity</sl-button>
        </sl-button-bar>
      </sl-form>
    `;
  }
};

export const SelectOnly: Story = {
  args: {
    selectOnly: true,
    slot: () => {
      const onClear = (event: Event & { target: HTMLElement }): void => {
        const dateField = event.target.closest<DateField>('sl-date-field')!;

        dateField.value = undefined;
      };

      return html`<sl-button @click=${onClear} fill="link" hide-picker>Clear date</sl-button>`;
    }
  }
};

export const ShowWeekNumbers: Story = {
  args: {
    showWeekNumbers: true
  }
};

export const Value: Story = {
  args: {
    value: new Date(2024, 8, 12)
  }
};

export const ExternalUndefinedValue: Story = {
  render: () => {
    const formatValue = (dateField: DateField): string => {
      return dateField.value ? dateField.value.toLocaleDateString('en-US') : 'undefined';
    };

    const updateStatus = (root: HTMLElement): void => {
      const dateField = root.querySelector<DateField>('sl-date-field')!,
        output = root.querySelector<HTMLOutputElement>('output')!;

      output.value = `Current value: ${formatValue(dateField)}`;
    };

    const onClear = (event: Event & { target: HTMLElement }): void => {
      const root = event.target.closest('.external-undefined-value') as HTMLElement,
        dateField = root.querySelector<DateField>('sl-date-field')!;

      dateField.value = undefined;
      void dateField.updateComplete.then(() => updateStatus(root));
    };

    const onReset = (event: Event & { target: HTMLElement }): void => {
      const root = event.target.closest('.external-undefined-value') as HTMLElement,
        dateField = root.querySelector<DateField>('sl-date-field')!;

      dateField.value = new Date(2023, 2, 31);
      void dateField.updateComplete.then(() => updateStatus(root));
    };

    const onChange = (event: Event & { target: DateField }): void => {
      const root = event.target.closest('.external-undefined-value') as HTMLElement;

      updateStatus(root);
    };

    return html`
      <div class="external-undefined-value">
        <sl-form>
          <sl-form-field
            hint="Use ArrowUp on the month part to create 04/31/2023, then set the external value to undefined."
            label="Date">
            <sl-date-field
              @sl-change=${onChange}
              .value=${new Date(2023, 2, 31)}
              style="width: fit-content"></sl-date-field>
          </sl-form-field>
          <sl-button-bar>
            <sl-button @click=${onClear}>Set value to undefined</sl-button>
            <sl-button @click=${onReset}>Reset value</sl-button>
          </sl-button-bar>
        </sl-form>
        <output>Current value: 3/31/2023</output>
      </div>
    `;
  }
};

export const CustomCalendar: Story = {
  args: {
    slot: () => html`<sl-calendar slot="calendar" show-today></sl-calendar>`
  }
};

/**
 * Device check for #3908: open this story on a phone with VoiceOver or TalkBack and log which
 * events reach the page when swiping through the days and using the exit gesture.
 */
export const ScreenReaderEventLog: Story = {
  render: () => {
    const describe = (target: EventTarget | null | undefined): string => {
      if (!(target instanceof Element)) {
        return target === window
          ? 'window'
          : target === document
            ? 'document'
            : (target?.constructor.name ?? 'none');
      }

      const label = target.getAttribute('aria-label'),
        part = target.getAttribute('part');

      return [
        target.localName,
        label ? `"${label}"` : '',
        part ? `[${part}]` : '',
        target.getAttribute('tabindex') !== null
          ? `tabindex=${target.getAttribute('tabindex')}`
          : ''
      ]
        .filter(Boolean)
        .join(' ');
    };

    let log: HTMLOListElement | undefined;

    const write = (source: string, event: Event): void => {
      if (!log) {
        return;
      }

      const item = document.createElement('li'),
        target = event.composedPath()[0],
        key = event instanceof KeyboardEvent ? ` key=${event.key}` : '',
        focusVisible =
          event.type === 'focusin' && target instanceof Element
            ? ` focus-visible=${target.matches(':focus-visible')}`
            : '';

      item.textContent = `${new Date().toISOString().slice(11, 23)} ${source} ${event.type}${key}${focusVisible} → ${describe(target)}`;
      log.prepend(item);
    };

    const setUp = (element?: Element): void => {
      if (!(element instanceof HTMLElement) || element.dataset.listening) {
        return;
      }

      element.dataset.listening = 'true';
      log = element.querySelector('ol')!;

      const calendar = element.querySelector('sl-calendar')!;
      ['focusin', 'keydown', 'click'].forEach(type =>
        calendar.addEventListener(type, event => write('calendar', event), { capture: true })
      );

      const dateField = element.querySelector<DateField>('sl-date-field')!;
      void dateField.updateComplete.then(() => {
        const dialog = dateField.renderRoot.querySelector('dialog')!;

        ['cancel', 'close', 'focusin', 'keydown', 'click'].forEach(type =>
          dialog.addEventListener(type, event => write('picker', event), { capture: true })
        );
      });

      // Catch everything else, such as an exit gesture that reaches the document instead of the dialog
      ['keydown', 'keyup'].forEach(type =>
        window.addEventListener(type, event => write('window', event), { capture: true })
      );
    };

    const onClear = (): void => log?.replaceChildren();

    return html`
      <style>
        .event-log ol {
          font-family: monospace;
          font-size: 0.75rem;
          max-block-size: 50vh;
          overflow: auto;
          padding-inline-start: 1.5rem;
        }
      </style>
      <div class="event-log" ${ref(setUp)}>
        <p>
          pointer: coarse = ${matchMedia('(pointer: coarse)').matches}<br />
          ${navigator.userAgent}
        </p>

        <h2>Calendar</h2>
        <p>Swipe onto the days of the previous and next month.</p>
        <sl-calendar show-today></sl-calendar>

        <h2>Date picker</h2>
        <p>Open the picker, swipe to a day and use the exit gesture twice.</p>
        <sl-form-field label="Date">
          <sl-date-field></sl-date-field>
        </sl-form-field>

        <h2>Event log (newest first)</h2>
        <sl-button @click=${onClear}>Clear log</sl-button>
        <ol></ol>
      </div>
    `;
  }
};

export const All: Story = {
  render: () => {
    // Mock date in Chromatic is 2025-06-01
    const mockDate = new Date('2025-06-15');

    return html`
      <style>
        section {
          display: inline-grid;
          gap: 2rem;
          grid-template-columns: repeat(2, auto);
        }
        .date-field-wrapper {
          display: flex;
          flex-direction: column;
          gap: 0.5rem;
        }
        .date-field-wrapper > span {
          font-weight: var(--sl-text-new-typeset-fontWeight-semiBold);
        }
      </style>
      <section>
        <div class="date-field-wrapper">
          <span>Basic</span>
          <sl-form-field label="Date">
            <sl-date-field></sl-date-field>
          </sl-form-field>
        </div>

        <div class="date-field-wrapper">
          <span>With Value</span>
          <sl-form-field label="Date">
            <sl-date-field .value=${mockDate}></sl-date-field>
          </sl-form-field>
        </div>

        <div class="date-field-wrapper">
          <span>Required</span>
          <sl-form-field label="Date">
            <sl-date-field required></sl-date-field>
          </sl-form-field>
        </div>

        <div class="date-field-wrapper">
          <span>Disabled</span>
          <sl-form-field label="Date">
            <sl-date-field disabled></sl-date-field>
          </sl-form-field>
        </div>

        <div class="date-field-wrapper">
          <span>Readonly</span>
          <sl-form-field label="Date">
            <sl-date-field .value=${mockDate} readonly></sl-date-field>
          </sl-form-field>
        </div>

        <div class="date-field-wrapper">
          <span>Select Only</span>
          <sl-form-field label="Date">
            <sl-date-field select-only></sl-date-field>
          </sl-form-field>
        </div>

        <div class="date-field-wrapper">
          <span>Week Numbers</span>
          <sl-form-field label="Date">
            <sl-date-field show-week-numbers></sl-date-field>
          </sl-form-field>
        </div>

        <div class="date-field-wrapper">
          <span>Min/Max</span>
          <sl-form-field label="Date">
            <sl-date-field
              max=${new Date('2025-06-20').toISOString()}
              min=${new Date('2025-06-10').toISOString()}
              month=${new Date('2025-06-01').toISOString()}></sl-date-field>
          </sl-form-field>
        </div>

        <div class="date-field-wrapper">
          <span>Size md</span>
          <sl-form-field label="Date">
            <sl-date-field size="md"></sl-date-field>
          </sl-form-field>
        </div>

        <div class="date-field-wrapper">
          <span>Size lg</span>
          <sl-form-field label="Date">
            <sl-date-field size="lg"></sl-date-field>
          </sl-form-field>
        </div>

        <div class="date-field-wrapper">
          <span>Pill</span>
          <sl-form-field label="Date">
            <sl-date-field shape="pill"></sl-date-field>
          </sl-form-field>
        </div>

        <div class="date-field-wrapper">
          <span>Pill with value</span>
          <sl-form-field label="Date">
            <sl-date-field .value=${mockDate} shape="pill"></sl-date-field>
          </sl-form-field>
        </div>

        <div class="date-field-wrapper">
          <span>Pill size md</span>
          <sl-form-field label="Date">
            <sl-date-field shape="pill" size="md"></sl-date-field>
          </sl-form-field>
        </div>

        <div class="date-field-wrapper">
          <span>Pill size lg</span>
          <sl-form-field label="Date">
            <sl-date-field shape="pill" size="lg"></sl-date-field>
          </sl-form-field>
        </div>
      </section>
    `;
  }
};
