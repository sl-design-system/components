import { html, nothing } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import './register.js';
import preview from '#storybook/preview.js';
import { type RelativeTime } from './relative-time.js';

type Props = Pick<RelativeTime, 'format' | 'locale' | 'numeric' | 'sync' | 'tooltip'> & {
  date: number;
};

const locales = ['de', 'en-GB', 'es', 'fi', 'fr', 'it', 'nl', 'nl-BE', 'no', 'pl', 'sv'];

const MINUTE = 60_000,
  HOUR = 60 * MINUTE,
  DAY = 24 * HOUR;

const meta = preview.type<{ args: Props }>().meta({
  title: 'Utilities/Relative time',
  args: {
    date: Date.now() - 5 * MINUTE,
    format: 'long',
    numeric: 'auto',
    sync: true,
    tooltip: false
  },
  argTypes: {
    date: { control: 'date' },
    format: {
      control: 'inline-radio',
      options: ['long', 'short', 'narrow']
    },
    locale: {
      control: 'inline-radio',
      options: locales
    },
    numeric: {
      control: 'inline-radio',
      options: ['auto', 'always']
    }
  },
  render: ({ date, format, locale, numeric, sync, tooltip }) => html`
    <sl-relative-time
      .date=${date}
      ?sync=${sync}
      ?tooltip=${tooltip}
      format=${ifDefined(format)}
      locale=${ifDefined(locale)}
      numeric=${ifDefined(numeric)}></sl-relative-time>
  `
});

export const Basic = meta.story();

export const Tooltip = meta.story({
  args: {
    date: Date.now() - 3 * DAY,
    tooltip: true
  }
});

export const All = meta.story({
  render: ({ format, locale, numeric }) => {
    const now = Date.now(),
      examples: Array<[string, number]> = [
        ['Now', now],
        ['Now − 5 minutes', now - 5 * MINUTE],
        ['Now − 3 hours', now - 3 * HOUR],
        ['Yesterday, 10:00', new Date(now - DAY).setHours(10, 0, 0, 0)],
        ['Now − 3 days', now - 3 * DAY],
        ['Now − 14 days', now - 14 * DAY],
        ['Now − 120 days', now - 120 * DAY],
        ['Now − 730 days', now - 730 * DAY],
        ['Now + 10 minutes', now + 10 * MINUTE],
        ['Tomorrow, 9:30', new Date(now + DAY).setHours(9, 30, 0, 0)],
        ['Now + 21 days', now + 21 * DAY]
      ];

    return html`
      <style>
        dl {
          display: grid;
          gap: 0.5rem 2rem;
          grid-template-columns: auto 1fr;
          margin: 0;
        }
        dt {
          color: var(--sl-color-foreground-subtle);
        }
        dd {
          margin: 0;
        }
      </style>
      <p>The date that is passed in, and how it is shown.</p>
      ${
        import.meta.env.DEV
          ? nothing
          : html`
              <p>
                In the published Storybook, the current date is fixed to 1 June 2025, 00:00 UTC, so
                visual tests stay the same. The examples are relative to that date: "now" is
                ${new Date(now).toLocaleString(locale)}.
              </p>
            `
      }
      <dl>
        ${examples.map(
          ([label, date]) => html`
            <dt>${label}</dt>
            <dd>
              <sl-relative-time
                .date=${date}
                format=${ifDefined(format)}
                locale=${ifDefined(locale)}
                numeric=${ifDefined(numeric)}
                sync></sl-relative-time>
            </dd>
          `
        )}
      </dl>
    `;
  }
});
