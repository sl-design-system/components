import { announce } from '@sl-design-system/announcer';
import '@sl-design-system/button/register.js';
import { type Calendar, getRangeSelectionMessage } from '@sl-design-system/calendar';
import '@sl-design-system/calendar/register.js';
import '@sl-design-system/form/register.js';
import { type Meta, type StoryObj } from '@storybook/web-components-vite';
import { type TemplateResult, html, nothing } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { type DateRangeField } from './date-range-field.js';
import './register.js';

type Props = Pick<
  DateRangeField,
  | 'disabled'
  | 'numberOfMonths'
  | 'readonly'
  | 'requireConfirmation'
  | 'shape'
  | 'showValidity'
  | 'showWeekNumbers'
  | 'size'
  | 'value'
> & {
  /** The accessible name of a field that is rendered without a visible label. */
  ariaLabel?: string;
  description?: string | TemplateResult;
  /** Pass `null` to render the field without a visible label. */
  label?: string | null;
  slot?(): TemplateResult;
};

type Story = StoryObj<Props>;

const selectedRange: DateRangeField['value'] = [new Date(2025, 8, 17), new Date(2025, 9, 14)];

function getNextWeekRange(): [Date, Date] {
  const today = new Date();

  return [today, new Date(today.getFullYear(), today.getMonth(), today.getDate() + 6)];
}

const renderField = ({
  ariaLabel = 'Date range',
  description,
  disabled,
  label = 'Date range',
  numberOfMonths,
  readonly,
  requireConfirmation,
  shape,
  showValidity,
  showWeekNumbers,
  size,
  slot,
  value
}: Props): TemplateResult => {
  const error = value ? 'These dates are not available.' : 'Please select a date range.';

  return html`
    ${description ? html`<p>${description}</p>` : nothing}
    <sl-form-field .label=${label ?? undefined} style="max-inline-size: 452px">
      <sl-date-range-field
        ?disabled=${disabled}
        ?readonly=${readonly}
        ?require-confirmation=${requireConfirmation}
        ?show-week-numbers=${showWeekNumbers}
        .value=${value}
        .numberOfMonths=${numberOfMonths ?? 2}
        aria-label=${ifDefined(label === null ? ariaLabel : undefined)}
        custom-validity=${ifDefined(showValidity === 'invalid' ? error : undefined)}
        end-placeholder="End date"
        name="date-range"
        shape=${ifDefined(shape)}
        show-validity=${ifDefined(showValidity)}
        size=${ifDefined(size)}
        start-placeholder="Start date"
        style=${ifDefined(label === null ? 'margin-block-start: 0' : undefined)}>
        ${slot?.()}
      </sl-date-range-field>
    </sl-form-field>
  `;
};

export default {
  title: 'Form/Date range field',
  tags: ['draft'],
  args: { numberOfMonths: 2, requireConfirmation: false, showWeekNumbers: true },
  argTypes: {
    ariaLabel: { table: { disable: true } },
    description: { table: { disable: true } },
    label: { table: { disable: true } },
    numberOfMonths: { control: 'inline-radio', options: [1, 2] },
    shape: { control: 'inline-radio', options: ['rect', 'pill'] },
    showValidity: { control: 'inline-radio', options: ['valid', 'invalid'] },
    size: { control: 'inline-radio', options: ['md', 'lg'] },
    slot: { table: { disable: true } }
  },
  render: renderField
} satisfies Meta<Props>;

export const Basic: Story = {};

export const SelectedRange: Story = {
  args: { value: selectedRange }
};

export const ExtraControls: Story = {
  args: {
    description: html`
      This example shows extra controls rendered below the calendar when
      <code>require-confirmation</code> is enabled. The <code>Next 7 days</code> button selects a
      range in the calendar, the <code>Clear</code> button clears the selection, and the separate
      Confirm button applies the chosen range to the field.
    `,
    requireConfirmation: true,
    slot: () => {
      const calendarOf = (event: Event & { target: HTMLElement }): Calendar | null | undefined =>
        event.target.closest<DateRangeField>('sl-date-range-field')?.calendar;

      const onClear = (event: Event & { target: HTMLElement }): void => {
        const calendar = calendarOf(event);

        if (calendar) {
          calendar.rangeStart = undefined;
          calendar.range = undefined;
        }
      };

      const onNextWeek = (event: Event & { target: HTMLElement }): void => {
        const calendar = calendarOf(event);

        if (calendar) {
          calendar.range = getNextWeekRange();
          announce('Next 7 days selected. Confirm to apply.', 'polite', true, calendar);
        }
      };

      return html`
        <sl-button @click=${onNextWeek} fill="link" variant="primary">Next 7 days</sl-button>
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
      In this example, the click handler sets the field value to the next 7 days before the picker
      is closed.
    `,
    slot: () => {
      let announcementTimeout: number | undefined;

      const onNextWeek = (event: Event & { target: HTMLElement }): void => {
        const field = event.target.closest<DateRangeField>('sl-date-range-field');

        if (field) {
          const range = getNextWeekRange();
          field.value = range;

          // Wait for hide-picker to close the dialog and for focus to return to the field button.
          clearTimeout(announcementTimeout);
          announcementTimeout = window.setTimeout(() => {
            if (field.isConnected && !field.calendar) {
              announce(getRangeSelectionMessage(range, field.locale), 'polite', true);
            }
          }, 250);
        }
      };

      return html`
        <sl-button @click=${onNextWeek} fill="link" hide-picker variant="primary"
          >Next 7 days</sl-button
        >
      `;
    }
  }
};

export const CustomCalendar: Story = {
  args: {
    slot: () => html`
      <sl-calendar slot="calendar" mode="range" number-of-months="2" show-today></sl-calendar>
    `
  }
};

export const All: Story = {
  render: args => {
    const states = [
      { name: 'Default' },
      { name: 'Invalid', showValidity: 'invalid' },
      { name: 'Valid', showValidity: 'valid' },
      { name: 'Disabled', disabled: true }
    ] as const;

    return html`
      <style>
        .variants {
          align-items: start;
          display: grid;
          gap: 1.5rem 1rem;
          grid-template-columns: repeat(2, minmax(0, 452px));
        }

        @media (width < 640px) {
          .variants {
            grid-template-columns: minmax(0, 452px);
          }
        }

        .variants small {
          color: var(--sl-color-foreground-subtlest);
          display: block;
          margin-block-start: 0.25rem;
        }
      </style>
      ${[true, false].map(
        withLabel => html`
          <section aria-label=${withLabel ? 'With label' : 'Without label'}>
            <h2>${withLabel ? 'With label' : 'Without label'}</h2>
            ${(['rect', 'pill'] as const).flatMap(shape =>
              (['md', 'lg'] as const).map(
                size => html`
                  <h3>${shape === 'rect' ? 'Rect' : 'Pill'}, ${size}</h3>
                  <div class="variants">
                    ${states.flatMap(({ name, ...state }) =>
                      [undefined, selectedRange].map(value => {
                        const variant = `${name}, ${value ? 'filled' : 'empty'}`;

                        // The label names the variant; without one, a caption below does.
                        return html`
                          <div>
                            ${renderField({
                              ...args,
                              ...state,
                              ariaLabel: variant,
                              label: withLabel ? variant : null,
                              shape,
                              size,
                              value
                            })}
                            ${withLabel ? nothing : html`<small>${variant}</small>`}
                          </div>
                        `;
                      })
                    )}
                  </div>
                `
              )
            )}
          </section>
        `
      )}
    `;
  }
};
