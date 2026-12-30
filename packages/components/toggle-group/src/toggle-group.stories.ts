import {
  faAlignJustify,
  faAlignLeft,
  faAlignRight,
  faBold,
  faItalic,
  faMedal,
  faUnderline
} from '@fortawesome/pro-regular-svg-icons';
import {
  faAlignJustify as fasAlignJustify,
  faAlignLeft as fasAlignLeft,
  faAlignRight as fasAlignRight,
  faBold as fasBold,
  faFaceSmile as fasFaceSmile,
  faItalic as fasItalic,
  faMedal as fasMedal,
  faStar as fasStar,
  faUnderline as fasUnderline
} from '@fortawesome/pro-solid-svg-icons';
import '@sl-design-system/button-bar/register.js';
import { Icon } from '@sl-design-system/icon';
import '@sl-design-system/icon/register.js';
import '@sl-design-system/toggle-button/register.js';
import { type Meta, type StoryObj } from '@storybook/web-components-vite';
import { type TemplateResult, html } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import './register.js';
import { type ToggleGroup, ToggleGroupFill } from './toggle-group.js';

type Props = Pick<
  ToggleGroup,
  'chips' | 'disabled' | 'fill' | 'inverted' | 'multiple' | 'shape' | 'size'
> & {
  slot?(): TemplateResult;
};
type Story = StoryObj<Props>;

Icon.register(
  faAlignJustify,
  faAlignLeft,
  faAlignRight,
  faBold,
  faItalic,
  faMedal,
  faUnderline,
  fasAlignJustify,
  fasAlignLeft,
  fasAlignRight,
  fasBold,
  fasFaceSmile,
  fasItalic,
  fasMedal,
  fasStar,
  fasUnderline
);

export default {
  title: 'Actions/Toggle group',
  args: {
    chips: false,
    disabled: false,
    multiple: false
  },
  argTypes: {
    chips: {
      control: 'boolean'
    },
    size: {
      control: 'inline-radio',
      options: ['sm', 'md', 'lg']
    },
    fill: {
      control: 'inline-radio',
      options: ['outline', 'solid']
    },
    shape: {
      control: 'inline-radio',
      options: ['pill', 'rect']
    },
    slot: {
      table: { disable: true }
    }
  },
  render: ({ chips, disabled, fill, inverted, multiple, shape, size, slot }) => {
    return html`
      <sl-toggle-group
        ?chips=${chips}
        ?disabled=${disabled}
        ?inverted=${inverted}
        ?multiple=${multiple}
        fill=${ifDefined(fill)}
        shape=${ifDefined(shape)}
        size=${ifDefined(size)}
        >${slot?.()}</sl-toggle-group
      >
    `;
  }
} satisfies Meta<Props>;

export const Basic: Story = {
  args: {
    slot: () => html`
      <sl-toggle-button tooltip="Align left">
        <sl-icon name="far-align-left" slot="default"></sl-icon>
        <sl-icon name="fas-align-left" slot="pressed"></sl-icon>
      </sl-toggle-button>
      <sl-toggle-button tooltip="Justify">
        <sl-icon name="far-align-justify" slot="default"></sl-icon>
        <sl-icon name="fas-align-justify" slot="pressed"></sl-icon>
      </sl-toggle-button>
      <sl-toggle-button tooltip="Align right">
        <sl-icon name="far-align-right" slot="default"></sl-icon>
        <sl-icon name="fas-align-right" slot="pressed"></sl-icon>
      </sl-toggle-button>
    `
  }
};

export const Disabled: Story = {
  args: {
    ...Basic.args,
    disabled: true
  }
};

export const Multiple: Story = {
  args: {
    multiple: true,
    slot: () => html`
      <sl-toggle-button tooltip="Bold">
        <sl-icon name="far-bold" slot="default"></sl-icon>
        <sl-icon name="fas-bold" slot="pressed"></sl-icon>
      </sl-toggle-button>
      <sl-toggle-button tooltip="Italic">
        <sl-icon name="far-italic" slot="default"></sl-icon>
        <sl-icon name="fas-italic" slot="pressed"></sl-icon>
      </sl-toggle-button>
      <sl-toggle-button tooltip="Underline">
        <sl-icon name="far-underline" slot="default"></sl-icon>
        <sl-icon name="fas-underline" slot="pressed"></sl-icon>
      </sl-toggle-button>
    `
  }
};

export const Chips: Story = {
  args: {
    chips: true,
    multiple: true,
    shape: 'pill',
    slot: () => html`
      <sl-toggle-button>Science</sl-toggle-button>
      <sl-toggle-button pressed>Math</sl-toggle-button>
      <sl-toggle-button>History</sl-toggle-button>
    `
  }
};

export const Text: Story = {
  args: {
    slot: () => html`
      <sl-toggle-button>Easy</sl-toggle-button>
      <sl-toggle-button>Medium</sl-toggle-button>
      <sl-toggle-button>Hard</sl-toggle-button>
    `
  }
};

export const TextWithIcons: Story = {
  args: {
    slot: () => html`
      <sl-toggle-button>
        <sl-icon name="face-smile" slot="default"></sl-icon>
        <sl-icon name="fas-face-smile" slot="pressed"></sl-icon>
        Easy
      </sl-toggle-button>
      <sl-toggle-button>
        <sl-icon name="star" slot="default"></sl-icon>
        <sl-icon name="fas-star" slot="pressed"></sl-icon>
        Medium
      </sl-toggle-button>
      <sl-toggle-button>
        <sl-icon name="far-medal" slot="default"></sl-icon>
        <sl-icon name="fas-medal" slot="pressed"></sl-icon>
        Hard
      </sl-toggle-button>
    `
  }
};

export const Inverted: Story = {
  render: () => {
    const renderGroup = (
      options: Pick<Props, 'chips' | 'disabled' | 'fill' | 'shape'>,
      content: TemplateResult
    ) => html`
      <sl-toggle-group
        ?chips=${options.chips}
        ?disabled=${options.disabled}
        fill=${ifDefined(options.fill)}
        inverted
        multiple
        shape=${ifDefined(options.shape)}
        >${content}</sl-toggle-group
      >
    `;

    const icons = html`
      <sl-toggle-button aria-label="Bold" pressed>
        <sl-icon name="far-bold" slot="default"></sl-icon>
        <sl-icon name="fas-bold" slot="pressed"></sl-icon>
      </sl-toggle-button>
      <sl-toggle-button aria-label="Italic" pressed>
        <sl-icon name="far-italic" slot="default"></sl-icon>
        <sl-icon name="fas-italic" slot="pressed"></sl-icon>
      </sl-toggle-button>
      <sl-toggle-button aria-label="Underline">
        <sl-icon name="far-underline" slot="default"></sl-icon>
        <sl-icon name="fas-underline" slot="pressed"></sl-icon>
      </sl-toggle-button>
    `;

    const text = html`
      <sl-toggle-button>Easy</sl-toggle-button>
      <sl-toggle-button pressed>Medium</sl-toggle-button>
      <sl-toggle-button>Hard</sl-toggle-button>
    `;

    return html`
      <style>
        .inverted {
          align-items: center;
          background: var(--sl-elevation-surface-raised-primary);
          color: var(--sl-color-foreground-inverted-bold);
          display: inline-grid;
          gap: 1rem 2rem;
          grid-template-columns: repeat(4, auto);
          justify-items: start;
          padding: 1rem;
        }
      </style>
      <div class="inverted">
        ${[
          { fill: 'solid' as const },
          { fill: 'outline' as const },
          { fill: 'outline' as const, shape: 'pill' as const },
          { chips: true, fill: 'solid' as const },
          { chips: true, fill: 'outline' as const, shape: 'pill' as const }
        ].map(
          options => html`
            <span>
              ${[options.fill, options.chips && 'chips', options.shape].filter(Boolean).join(' + ')}
            </span>
            ${renderGroup(options, icons)} ${renderGroup(options, text)}
            ${renderGroup({ ...options, disabled: true }, icons)}
          `
        )}
      </div>
    `;
  }
};

export const AllFunctionalVariants: Story = {
  render: () => html`
    <style>
      #root-inner {
        display: flex;
        flex-direction: column;
        gap: 1rem;
      }
      #root-inner > div {
        align-items: center;
        align-self: start;
        display: inline-grid;
        gap: 1rem 2rem;
        grid-template-columns: auto 1fr 1fr 1fr 1fr;
        justify-items: center;
      }
      #root-inner > div:last-child {
        grid-template-columns: auto 1fr 1fr 1fr;
      }
    </style>
    <div>
      <span></span>
      <span>Multiple</span>
      <span>Multiple, pressed</span>
      <span>Disabled</span>
      <span>Single</span>

      <span>md</span>
      <sl-toggle-group multiple>
        <sl-toggle-button tooltip="Bold">
          <sl-icon name="far-bold" slot="default"></sl-icon>
          <sl-icon name="fas-bold" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button tooltip="Italic">
          <sl-icon name="far-italic" slot="default"></sl-icon>
          <sl-icon name="fas-italic" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button tooltip="Underline">
          <sl-icon name="far-underline" slot="default"></sl-icon>
          <sl-icon name="fas-underline" slot="pressed"></sl-icon>
        </sl-toggle-button>
      </sl-toggle-group>
      <sl-toggle-group multiple>
        <sl-toggle-button tooltip="Bold" pressed>
          <sl-icon name="far-bold" slot="default"></sl-icon>
          <sl-icon name="fas-bold" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button tooltip="Italic">
          <sl-icon name="far-italic" slot="default"></sl-icon>
          <sl-icon name="fas-italic" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button tooltip="Underline" pressed>
          <sl-icon name="far-underline" slot="default"></sl-icon>
          <sl-icon name="fas-underline" slot="pressed"></sl-icon>
        </sl-toggle-button>
      </sl-toggle-group>
      <sl-toggle-group disabled>
        <sl-toggle-button tooltip="Bold">
          <sl-icon name="far-bold" slot="default"></sl-icon>
          <sl-icon name="fas-bold" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button tooltip="Italic">
          <sl-icon name="far-italic" slot="default"></sl-icon>
          <sl-icon name="fas-italic" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button tooltip="Underline">
          <sl-icon name="far-underline" slot="default"></sl-icon>
          <sl-icon name="fas-underline" slot="pressed"></sl-icon>
        </sl-toggle-button>
      </sl-toggle-group>
      <sl-toggle-group>
        <sl-toggle-button tooltip="Align left" pressed>
          <sl-icon name="far-align-left" slot="default"></sl-icon>
          <sl-icon name="fas-align-left" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button tooltip="Justify">
          <sl-icon name="far-align-justify" slot="default"></sl-icon>
          <sl-icon name="fas-align-justify" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button tooltip="Align right">
          <sl-icon name="far-align-right" slot="default"></sl-icon>
          <sl-icon name="fas-align-right" slot="pressed"></sl-icon>
        </sl-toggle-button>
      </sl-toggle-group>

      <span>lg</span>
      <sl-toggle-group multiple size="lg">
        <sl-toggle-button tooltip="Bold">
          <sl-icon name="far-bold" slot="default"></sl-icon>
          <sl-icon name="fas-bold" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button tooltip="Italic">
          <sl-icon name="far-italic" slot="default"></sl-icon>
          <sl-icon name="fas-italic" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button tooltip="Underline">
          <sl-icon name="far-underline" slot="default"></sl-icon>
          <sl-icon name="fas-underline" slot="pressed"></sl-icon>
        </sl-toggle-button>
      </sl-toggle-group>
      <sl-toggle-group multiple size="lg">
        <sl-toggle-button tooltip="Bold" pressed>
          <sl-icon name="far-bold" slot="default"></sl-icon>
          <sl-icon name="fas-bold" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button tooltip="Italic">
          <sl-icon name="far-italic" slot="default"></sl-icon>
          <sl-icon name="fas-italic" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button tooltip="Underline" pressed>
          <sl-icon name="far-underline" slot="default"></sl-icon>
          <sl-icon name="fas-underline" slot="pressed"></sl-icon>
        </sl-toggle-button>
      </sl-toggle-group>
      <sl-toggle-group disabled size="lg">
        <sl-toggle-button tooltip="Bold">
          <sl-icon name="far-bold" slot="default"></sl-icon>
          <sl-icon name="fas-bold" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button tooltip="Italic">
          <sl-icon name="far-italic" slot="default"></sl-icon>
          <sl-icon name="fas-italic" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button tooltip="Underline">
          <sl-icon name="far-underline" slot="default"></sl-icon>
          <sl-icon name="fas-underline" slot="pressed"></sl-icon>
        </sl-toggle-button>
      </sl-toggle-group>
      <sl-toggle-group size="lg">
        <sl-toggle-button tooltip="Align left" pressed>
          <sl-icon name="far-align-left" slot="default"></sl-icon>
          <sl-icon name="fas-align-left" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button tooltip="Justify">
          <sl-icon name="far-align-justify" slot="default"></sl-icon>
          <sl-icon name="fas-align-justify" slot="pressed"></sl-icon>
        </sl-toggle-button>
        <sl-toggle-button tooltip="Align right">
          <sl-icon name="far-align-right" slot="default"></sl-icon>
          <sl-icon name="fas-align-right" slot="pressed"></sl-icon>
        </sl-toggle-button>
      </sl-toggle-group>
    </div>

    <div>
      <span></span>
      <span>Text</span>
      <span>Text, pressed</span>
      <span>Text, custom icons</span>

      <span>md</span>
      <sl-toggle-group>
        <sl-toggle-button>Easy</sl-toggle-button>
        <sl-toggle-button>Medium</sl-toggle-button>
        <sl-toggle-button>Hard</sl-toggle-button>
      </sl-toggle-group>
      <sl-toggle-group>
        <sl-toggle-button>Easy</sl-toggle-button>
        <sl-toggle-button>Medium</sl-toggle-button>
        <sl-toggle-button pressed>Hard</sl-toggle-button>
      </sl-toggle-group>
      <sl-toggle-group>
        <sl-toggle-button>
          <sl-icon name="face-smile" slot="default"></sl-icon>
          <sl-icon name="fas-face-smile" slot="pressed"></sl-icon>
          Easy
        </sl-toggle-button>
        <sl-toggle-button>
          <sl-icon name="star" slot="default"></sl-icon>
          <sl-icon name="fas-star" slot="pressed"></sl-icon>
          Medium
        </sl-toggle-button>
        <sl-toggle-button>
          <sl-icon name="far-medal" slot="default"></sl-icon>
          <sl-icon name="fas-medal" slot="pressed"></sl-icon>
          Hard
        </sl-toggle-button>
      </sl-toggle-group>

      <span>lg</span>
      <sl-toggle-group size="lg">
        <sl-toggle-button>Easy</sl-toggle-button>
        <sl-toggle-button>Medium</sl-toggle-button>
        <sl-toggle-button>Hard</sl-toggle-button>
      </sl-toggle-group>
      <sl-toggle-group size="lg">
        <sl-toggle-button>Easy</sl-toggle-button>
        <sl-toggle-button>Medium</sl-toggle-button>
        <sl-toggle-button pressed>Hard</sl-toggle-button>
      </sl-toggle-group>
      <sl-toggle-group size="lg">
        <sl-toggle-button>
          <sl-icon name="face-smile" slot="default"></sl-icon>
          <sl-icon name="fas-face-smile" slot="pressed"></sl-icon>
          Easy
        </sl-toggle-button>
        <sl-toggle-button>
          <sl-icon name="star" slot="default"></sl-icon>
          <sl-icon name="fas-star" slot="pressed"></sl-icon>
          Medium
        </sl-toggle-button>
        <sl-toggle-button>
          <sl-icon name="far-medal" slot="default"></sl-icon>
          <sl-icon name="fas-medal" slot="pressed"></sl-icon>
          Hard
        </sl-toggle-button>
      </sl-toggle-group>
    </div>
  `
};

export const All: Story = {
  render: () => {
    const renderRow = (options: {
      chips?: boolean;
      content?: 'button' | 'text';
      fill: ToggleGroupFill;
    }) => {
      const buttons = (buttonoptions: string[]) => {
        return html`
          <sl-toggle-button tooltip="Bold" ?pressed=${buttonoptions.includes('pressed')}>
            <sl-icon name="far-bold" slot="default"></sl-icon>
            <sl-icon name="fas-bold" slot="pressed"></sl-icon>
          </sl-toggle-button>
          <sl-toggle-button tooltip="Italic" ?pressed=${buttonoptions.includes('pressed')}>
            <sl-icon name="far-italic" slot="default"></sl-icon>
            <sl-icon name="fas-italic" slot="pressed"></sl-icon>
          </sl-toggle-button>
          <sl-toggle-button tooltip="Underline">
            <sl-icon name="far-underline" slot="default"></sl-icon>
            <sl-icon name="fas-underline" slot="pressed"></sl-icon>
          </sl-toggle-button>
        `;
      };
      const text = (buttonoptions: string[]) => {
        return html`
          <sl-toggle-button ?pressed=${buttonoptions.includes('pressed')}>Read</sl-toggle-button>
          <sl-toggle-button>Write</sl-toggle-button>
        `;
      };

      const rowLabel = [options.fill, options.chips ? 'chips' : undefined]
        .filter(Boolean)
        .join(' + ');

      return html`
        <tr>
          <th>${rowLabel}</th>
          <td>
            <div class="cell-stack">
              <sl-toggle-group
                ?chips=${options.chips}
                multiple
                fill=${ifDefined(options.fill)}
                size="sm">
                ${options.content === 'text' ? text(['pressed']) : buttons(['pressed'])}
              </sl-toggle-group>
              <sl-toggle-group
                ?chips=${options.chips}
                multiple
                fill=${ifDefined(options.fill)}
                shape="pill"
                size="sm">
                ${options.content === 'text' ? text(['pressed']) : buttons(['pressed'])}
              </sl-toggle-group>
            </div>
          </td>
          <td>
            <div class="cell-stack">
              <sl-toggle-group
                ?chips=${options.chips}
                multiple
                fill=${ifDefined(options.fill)}
                disabled
                size="sm">
                ${options.content === 'text' ? text(['pressed']) : buttons(['pressed'])}
              </sl-toggle-group>
              <sl-toggle-group
                ?chips=${options.chips}
                multiple
                disabled
                fill=${ifDefined(options.fill)}
                shape="pill"
                size="sm">
                ${options.content === 'text' ? text(['pressed']) : buttons(['pressed'])}
              </sl-toggle-group>
            </div>
          </td>
          <td>
            <div class="cell-stack">
              <sl-toggle-group ?chips=${options.chips} multiple fill=${ifDefined(options.fill)}>
                ${options.content === 'text' ? text(['pressed']) : buttons(['pressed'])}
              </sl-toggle-group>
              <sl-toggle-group
                ?chips=${options.chips}
                multiple
                fill=${ifDefined(options.fill)}
                shape="pill">
                ${options.content === 'text' ? text(['pressed']) : buttons(['pressed'])}
              </sl-toggle-group>
            </div>
          </td>
          <td>
            <div class="cell-stack">
              <sl-toggle-group
                ?chips=${options.chips}
                multiple
                fill=${ifDefined(options.fill)}
                disabled>
                ${options.content === 'text' ? text(['pressed']) : buttons(['pressed'])}
              </sl-toggle-group>
              <sl-toggle-group
                ?chips=${options.chips}
                multiple
                disabled
                fill=${ifDefined(options.fill)}
                shape="pill">
                ${options.content === 'text' ? text(['pressed']) : buttons(['pressed'])}
              </sl-toggle-group>
            </div>
          </td>
          <td>
            <div class="cell-stack">
              <sl-toggle-group
                ?chips=${options.chips}
                multiple
                fill=${ifDefined(options.fill)}
                size="lg">
                ${options.content === 'text' ? text(['pressed']) : buttons(['pressed'])}
              </sl-toggle-group>
              <sl-toggle-group
                ?chips=${options.chips}
                multiple
                fill=${ifDefined(options.fill)}
                shape="pill"
                size="lg">
                ${options.content === 'text' ? text(['pressed']) : buttons(['pressed'])}
              </sl-toggle-group>
            </div>
          </td>
          <td>
            <div class="cell-stack">
              <sl-toggle-group
                ?chips=${options.chips}
                multiple
                fill=${ifDefined(options.fill)}
                disabled
                size="lg">
                ${options.content === 'text' ? text(['pressed']) : buttons(['pressed'])}
              </sl-toggle-group>
              <sl-toggle-group
                ?chips=${options.chips}
                multiple
                disabled
                fill=${ifDefined(options.fill)}
                shape="pill"
                size="lg">
                ${options.content === 'text' ? text(['pressed']) : buttons(['pressed'])}
              </sl-toggle-group>
            </div>
          </td>
        </tr>
      `;
    };
    return html`
      <style>
        table {
          border-collapse: separate;
          border-spacing: 0 var(--sl-size-100);
        }

        table + table {
          margin-block-start: var(--sl-size-400);
        }

        th,
        td {
          padding-inline-end: var(--sl-size-400);
          text-align: start;
          vertical-align: top;
        }

        th:last-child,
        td:last-child {
          padding-inline-end: 0;
        }

        .cell-stack {
          display: flex;
          flex-direction: column;
          gap: var(--sl-size-200);
          align-items: flex-start;
        }
      </style>
      <table>
        <tr>
          <th>Options</th>
          <th>Enabled - sm</th>
          <th>Disabled - sm</th>
          <th>Pressed - md</th>
          <th>Disabled - md</th>
          <th>Pressed - lg</th>
          <th>Disabled - lg</th>
        </tr>
        ${renderRow({
          fill: 'outline'
        })}
        ${renderRow({
          fill: 'solid'
        })}
        ${renderRow({
          chips: true,
          fill: 'outline'
        })}
        ${renderRow({
          chips: true,
          fill: 'solid'
        })}
      </table>

      <table>
        <tr>
          <th>Options</th>
          <th>Enabled - sm</th>
          <th>Disabled - sm</th>
          <th>Enabled - md</th>
          <th>Disabled - md</th>
          <th>Enabled - lg</th>
          <th>Disabled - lg</th>
        </tr>
        ${renderRow({
          fill: 'outline',
          content: 'text'
        })}
        ${renderRow({
          fill: 'solid',
          content: 'text'
        })}
        ${renderRow({
          chips: true,
          fill: 'outline',
          content: 'text'
        })}
        ${renderRow({
          chips: true,
          fill: 'solid',
          content: 'text'
        })}
      </table>
    `;
  }
};
