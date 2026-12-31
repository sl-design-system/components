import '@sl-design-system/button/register.js';
import '@sl-design-system/icon/register.js';
import { type Meta, type StoryObj } from '@storybook/web-components-vite';
import { type TemplateResult, html } from 'lit';
import { type ProgressBar } from './progress-bar.js';
import './register.js';

type Props = Pick<
  ProgressBar,
  'indeterminate' | 'label' | 'max' | 'segmented' | 'variant' | 'value'
> & {
  slot?(): TemplateResult;
};
type Story = StoryObj<Props>;

export default {
  title: 'Feedback & status/Progress bar',
  args: {
    label: 'This is the label of progress bar',
    value: 60,
    indeterminate: false,
    max: 100,
    segmented: false,
    variant: undefined
  },
  argTypes: {
    value: {
      control: {
        type: 'range',
        min: 0,
        max: 100
      }
    },
    variant: {
      control: 'inline-radio',
      options: [undefined, 'success', 'warning', 'error']
    },
    slot: {
      table: {
        disable: true
      }
    }
  },
  render: ({ indeterminate, label, max, segmented, slot, value, variant }) => {
    return html`
      <sl-progress-bar
        ?indeterminate=${indeterminate}
        ?segmented=${segmented}
        .max=${max}
        .value=${value}
        .label=${label}
        .variant=${variant}>
        ${slot?.() ?? html`Uploaded ${value}% of 100%`}
      </sl-progress-bar>
    `;
  }
} satisfies Meta<Props>;

export const Basic: Story = {};

export const Overflow: Story = {
  ...Basic,
  args: {
    label:
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. ' +
      'Nunc lobortis mattis aliquam faucibus purus in massa tempor nec. Tincidunt eget nullam non nisi est sit amet facilisis magna. ' +
      'Dignissim convallis aenean et tortor. Facilisis leo vel fringilla est ullamcorper. Mi proin sed libero enim sed faucibus turpis in. ' +
      'Ullamcorper malesuada proin libero nunc consequat interdum varius. Eget egestas purus viverra accumsan in nisl nisi scelerisque. ' +
      'Erat imperdiet sed euismod nisi porta. Pulvinar pellentesque habitant morbi tristique. Lobortis elementum nibh tellus molestie nunc non blandit massa enim.'
  },
  render: ({ indeterminate, variant, value, label }) => {
    setTimeout(() => {
      const progressBar = document.querySelector('sl-progress-bar') as ProgressBar,
        subtractButton = progressBar?.nextElementSibling,
        addButton = subtractButton?.nextElementSibling;

      addButton?.addEventListener('click', () => {
        const newValue = Math.min(100, progressBar.value + 5);
        progressBar.value = newValue;
        progressBar.requestUpdate();
      });

      subtractButton?.addEventListener('click', () => {
        const newValue = Math.max(0, progressBar.value - 5);
        progressBar.value = newValue;
        progressBar.requestUpdate();
      });
    });

    return html`
      <style>
        sl-progress-bar {
          margin-block-end: 32px;
        }
      </style>
      <sl-progress-bar
        ?indeterminate=${indeterminate}
        .value=${value}
        .label=${label}
        .variant=${variant}>
        <span>Uploaded ${value}% of 100%</span>
      </sl-progress-bar>
      <sl-button fill="outline" class="minus">Decrease</sl-button>
      <sl-button fill="outline" class="plus">Increase</sl-button>
    `;
  }
};

export const Indeterminate: Story = {
  args: {
    indeterminate: true,
    label: 'Generating report',
    slot: () => html`<span>This may take a few minutes</span>`
  }
};

export const Segmented: Story = {
  args: {
    label: 'Assignments',
    max: 8,
    segmented: true,
    value: 3
  },
  argTypes: {
    value: {
      control: {
        type: 'number',
        min: 0
      }
    }
  },
  render: ({ indeterminate, label, max, segmented, value, variant }) => html`
    <sl-progress-bar
      ?indeterminate=${indeterminate}
      ?segmented=${segmented}
      .label=${label}
      .max=${max}
      .value=${value}
      .variant=${variant}>
      ${value} of ${max} completed
    </sl-progress-bar>
  `
};

export const SegmentedAll: StoryObj = {
  parameters: {
    controls: { disable: true }
  },
  render: () => html`
    <style>
      #root-inner {
        display: flex;
        flex-direction: column;
        gap: 32px;
      }

      table {
        border-collapse: collapse;
        inline-size: 480px;
        table-layout: fixed;
      }

      td,
      th {
        border: 1px solid var(--sl-color-border-plain);
        padding: 8px;
        text-align: start;
      }
    </style>
    <h2>Values</h2>
    <sl-progress-bar label="Nothing completed" max="6" segmented value="0">
      0 of 6 completed
    </sl-progress-bar>
    <sl-progress-bar label="Partly completed" max="6" segmented value="2.5">
      2.5 of 6 completed
    </sl-progress-bar>
    <sl-progress-bar label="Everything completed" max="6" segmented value="6" variant="success">
      6 of 6 completed
    </sl-progress-bar>
    <sl-progress-bar label="Warning" max="6" segmented value="4" variant="warning">
      4 of 6 completed
    </sl-progress-bar>
    <sl-progress-bar label="Purple" color="purple" max="6" segmented value="4">
      4 of 6 completed
    </sl-progress-bar>
    <sl-progress-bar indeterminate label="Indeterminate" max="6" segmented>
      Loading assignments
    </sl-progress-bar>
    <sl-progress-bar dir="rtl" label="Right-to-left" max="6" segmented value="2">
      2 of 6 completed
    </sl-progress-bar>

    <h2>In a small space</h2>
    <p>The bar is not segmented when the segments would be smaller than 4px.</p>
    <table>
      <thead>
        <tr>
          <th>Chapter</th>
          <th>Assignments</th>
        </tr>
      </thead>
      <tbody>
        ${[5, 20, 60].map(
          max => html`
            <tr>
              <td>${max} assignments</td>
              <td>
                <sl-progress-bar
                  aria-label="Assignments"
                  max=${max}
                  segmented
                  value=${max * 0.4}></sl-progress-bar>
              </td>
            </tr>
          `
        )}
      </tbody>
    </table>
  `
};

export const Download: StoryObj = {
  args: {
    ...Basic.args
  },
  argTypes: {
    label: {
      table: {
        disable: true
      }
    },
    value: {
      table: {
        disable: true
      }
    },
    indeterminate: {
      table: {
        disable: true
      }
    },
    variant: {
      table: {
        disable: true
      }
    }
  },
  render: () => {
    let progressBar: ProgressBar, currentProgress: number;
    const helperText = 'Preparing download';
    setTimeout(() => {
      const size = 100;
      progressBar = document.querySelector('sl-progress-bar') as ProgressBar;
      setTimeout(() => {
        const interval = setInterval(() => {
          currentProgress = progressBar.value;
          const progressBarHelper = progressBar.querySelector('span.my-helper'),
            step = Math.random() * 8;

          const running = progressBar.value > 0;
          progressBarHelper!.innerHTML = running
            ? `Downloading ${progressBar.value.toFixed(1)}MB of ${size}MB`
            : 'Preparing download';
          if (currentProgress + step >= 100) {
            progressBar.value = 100;
            progressBarHelper!.innerHTML = 'Done';
          }
          progressBar.variant = progressBar.value >= 100 ? 'success' : undefined;
          if (currentProgress + step < size) {
            progressBar.removeAttribute('indeterminate');
            progressBar.value = Math.round(currentProgress + step);
            return currentProgress + step;
          } else {
            clearInterval(interval);
            return size;
          }
        }, 300);
      }, 6000);
    });
    return html`
      <style>
        #root-inner {
          display: flex;
          flex-direction: column;
          inline-size: 400px;
        }
      </style>
      <sl-progress-bar indeterminate label="File download">
        <span class="my-helper">${helperText}</span>
      </sl-progress-bar>
    `;
  }
};

export const Colors: StoryObj = {
  argTypes: {
    label: {
      table: {
        disable: true
      }
    },
    value: {
      table: {
        disable: true
      }
    },
    indeterminate: {
      table: {
        disable: true
      }
    },
    variant: {
      table: {
        disable: true
      }
    }
  },
  render: () => html`
    <style>
      #root-inner {
        display: flex;
        flex-direction: column;
        gap: 32px;
      }
    </style>
    <h2>With color</h2>
    <sl-progress-bar value="60" label="Color blue" color="blue"></sl-progress-bar>
    <sl-progress-bar value="60" label="Color green" color="green"></sl-progress-bar>
    <sl-progress-bar value="60" label="Color orange" color="orange"></sl-progress-bar>
    <sl-progress-bar value="60" label="Color purple" color="purple"></sl-progress-bar>
    <sl-progress-bar value="60" label="Color red" color="red"></sl-progress-bar>
    <sl-progress-bar value="60" label="Color teal" color="teal"></sl-progress-bar>
    <sl-progress-bar value="60" label="Color yellow" color="yellow"></sl-progress-bar>

    <h2>In combination with a variant:</h2>
    <sl-progress-bar
      value="60"
      label="This should be the default succes color, event though the color is set to red"
      variant="success"
      color="red">
      60% of 100%
    </sl-progress-bar>
  `
};

export const All: StoryObj = {
  argTypes: {
    label: {
      table: {
        disable: true
      }
    },
    value: {
      table: {
        disable: true
      }
    },
    indeterminate: {
      table: {
        disable: true
      }
    },
    variant: {
      table: {
        disable: true
      }
    }
  },
  render: () => html`
    <style>
      #root-inner {
        display: flex;
        flex-direction: column;
        gap: 32px;
      }
    </style>
    <h2>With label</h2>
    <sl-progress-bar value="20" label="Progress bar label in the default variant">
      20% of 100%
    </sl-progress-bar>
    <sl-progress-bar
      value="100"
      label="Progress bar label in the success variant"
      variant="success">
      File downloaded
    </sl-progress-bar>
    <sl-progress-bar value="40" label="Progress bar label in the warning variant" variant="warning">
      40% of 100%
    </sl-progress-bar>
    <sl-progress-bar value="50" label="Progress bar label in the error variant" variant="error">
      50% of 100%
    </sl-progress-bar>
    <sl-progress-bar indeterminate label="Progress bar label in the indeterminate state">
      Preparing download
    </sl-progress-bar>
    <h2>No label</h2>
    <sl-progress-bar value="20" aria-label="Progress bar label in the default variant">
      20% of 100%
    </sl-progress-bar>
    <sl-progress-bar
      value="100"
      variant="success"
      aria-label="Progress bar label in the success variant">
      File uploaded
    </sl-progress-bar>
    <sl-progress-bar
      value="40"
      variant="warning"
      aria-label="Progress bar label in the warning variant">
      40% of 100%
    </sl-progress-bar>
    <sl-progress-bar
      value="50"
      variant="error"
      aria-label="Progress bar label in the error variant">
      50% of 100%
      <span slot="error">This is a <strong>custom</strong> error</span>
    </sl-progress-bar>
    <sl-progress-bar indeterminate aria-label="Progress bar label in the indeterminate state">
      Preparing download
    </sl-progress-bar>
    <h2>With color</h2>
    <sl-progress-bar value="60" label="Color blue" color="blue"></sl-progress-bar>
    <sl-progress-bar value="60" label="Color green" color="green"></sl-progress-bar>
    <sl-progress-bar value="60" label="Color orange" color="orange"></sl-progress-bar>
    <sl-progress-bar value="60" label="Color purple" color="purple"></sl-progress-bar>
    <sl-progress-bar value="60" label="Color red" color="red"></sl-progress-bar>
    <sl-progress-bar value="60" label="Color teal" color="teal"></sl-progress-bar>
    <sl-progress-bar value="60" label="Color yellow" color="yellow"></sl-progress-bar>
  `
};
