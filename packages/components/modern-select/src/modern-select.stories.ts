import {
  faCircle as fasCircle,
  faHexagon as fasHexagon,
  faSquare as fasSquare,
  faTriangle as fasTriangle
} from '@fortawesome/pro-solid-svg-icons';
import '@sl-design-system/avatar/register.js';
import '@sl-design-system/button/register.js';
import '@sl-design-system/button-bar/register.js';
import '@sl-design-system/dialog/register.js';
import '@sl-design-system/form/register.js';
import { Icon } from '@sl-design-system/icon';
import '@sl-design-system/icon/register.js';
import '@sl-design-system/select/register.js';
import { type Meta, type StoryObj } from '@storybook/web-components-vite';
import { type TemplateResult, html, nothing } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { defineSelect, supportsCustomizableSelect } from './define-select.js';
import { ModernSelect } from './modern-select.js';

/**
 * These stories use `<sl-modern-select>`, so they can live next to the current `<sl-select>`. An
 * application that only wants the modern select imports
 * `@sl-design-system/modern-select/register.js`, which registers `<sl-select>` instead.
 */
void defineSelect('sl-modern-select');

// Always the native select, so you can see how that degrades in a browser without support for it.
if (!customElements.get('sl-native-select')) {
  customElements.define('sl-native-select', class extends ModernSelect {});
}

type Props = Pick<
  ModernSelect,
  'clearable' | 'disabled' | 'fill' | 'placeholder' | 'required' | 'shape' | 'size' | 'value'
> & {
  hint?: string;
  label?: string;
  options?(): TemplateResult;
  reportValidity?: boolean;
  slot?(): TemplateResult;
};
type Story = StoryObj<Props>;

Icon.register(fasCircle, fasTriangle, fasHexagon, fasSquare);

const onReportValidity = (event: Event & { target: HTMLElement }): void => {
  event.target.closest('sl-form')?.reportValidity();
};

const engine = (): TemplateResult => html`
  <p style="color: var(--sl-color-foreground-subtlest); margin-block: 0 1rem">
    This browser uses
    ${
      supportsCustomizableSelect()
        ? html`the <strong>native</strong> select (<code>appearance: base-select</code>).`
        : html`the <strong>fallback</strong>: the current <code>&lt;sl-select&gt;</code>.`
    }
  </p>
`;

export default {
  title: 'Form/Modern select',
  args: {
    disabled: false,
    label: 'Label',
    placeholder: 'Select an option',
    required: false,
    shape: 'rect',
    size: 'md'
  },
  argTypes: {
    fill: {
      control: 'inline-radio',
      options: ['ghost', 'outline']
    },
    shape: {
      control: 'inline-radio',
      options: ['rect', 'pill']
    },
    size: {
      control: 'inline-radio',
      options: ['md', 'lg']
    },
    options: { table: { disable: true } },
    slot: { table: { disable: true } },
    value: {
      control: 'text'
    }
  },
  parameters: {
    // Give the picker some room, so it can be aligned with the selected option
    layout: 'centered'
  },
  render: ({
    clearable,
    disabled,
    fill,
    hint,
    label,
    options,
    placeholder,
    reportValidity,
    required,
    shape,
    size,
    slot,
    value
  }) => html`
    ${engine()}
    <sl-form>
      <sl-form-field .hint=${hint} .label=${label}>
        ${
          slot?.() ??
          html`
            <sl-modern-select
              ?clearable=${clearable}
              ?disabled=${disabled}
              ?required=${required}
              .value=${value}
              fill=${ifDefined(fill)}
              placeholder=${ifDefined(placeholder)}
              shape=${ifDefined(shape)}
              size=${ifDefined(size)}>
              ${
                options?.() ??
                html`
                  <option value="1">Option 1</option>
                  <option value="2">Option 2</option>
                  <option value="3">Option 3</option>
                `
              }
            </sl-modern-select>
          `
        }
      </sl-form-field>
      ${
        reportValidity
          ? html`
              <sl-button-bar>
                <sl-button @click=${onReportValidity}>Report validity</sl-button>
              </sl-button-bar>
            `
          : nothing
      }
    </sl-form>
  `
} satisfies Meta<Props>;

export const Basic: Story = {};

export const Selected: Story = {
  args: {
    options: () => html`
      <option>January</option>
      <option>February</option>
      <option>March</option>
      <option>April</option>
      <option selected>May</option>
      <option>June</option>
      <option>July</option>
      <option>August</option>
      <option>September</option>
      <option>October</option>
      <option>November</option>
      <option>December</option>
    `
  }
};

export const Ghost: Story = {
  args: {
    fill: 'ghost',
    value: '2'
  }
};

export const Pill: Story = {
  args: {
    shape: 'pill',
    value: '2'
  }
};

export const Clearable: Story = {
  args: {
    clearable: true,
    value: '2'
  }
};

export const Disabled: Story = {
  args: {
    disabled: true,
    value: '2'
  }
};

export const DisabledOptions: Story = {
  args: {
    options: () => html`
      <option value="1" disabled>Option 1</option>
      <option value="2">Option 2</option>
      <option value="3" disabled>Option 3</option>
      <option value="4">Option 4</option>
    `
  }
};

export const Groups: Story = {
  args: {
    options: () => html`
      <optgroup label="Happy">
        <option>😄 Grinning Face with Smiling Eyes</option>
        <option>😂 Face with Tears of Joy</option>
        <option>😊 Smiling Face with Smiling Eyes</option>
        <option>🤩 Star-Struck</option>
        <option disabled>🙂 Slightly Smiling Face</option>
        <option>🥳 Partying Face</option>
      </optgroup>
      <option>😶 Unfazed</option>
      <optgroup label="Sad">
        <option>😒 Unamused Face</option>
        <option>🤧 Sneezing Face</option>
        <option>😓 Downcast Face with Sweat</option>
        <option>😡 Enraged Face</option>
      </optgroup>
      <optgroup>
        <option>🐷 Pig</option>
        <option selected>🐨 Koala</option>
        <option>🐼 Panda</option>
        <option>🦊 Fox</option>
      </optgroup>
      <hr />
      <option>🤖 Robot</option>
    `
  }
};

export const RichOptions: Story = {
  args: {
    label: 'Student',
    slot: () => html`
      <sl-modern-select placeholder="Select a student" value="2">
        ${['Ashley Howard', 'Aria Bailey', 'Cooper Philips', 'Abigail Lewis', 'Zoe Robinson'].map(
          (name, index) => html`
            <option value=${index + 1}>
              <sl-avatar display-name=${name} size="sm"></sl-avatar>
            </option>
          `
        )}
      </sl-modern-select>
    `
  }
};

export const CustomStyling: Story = {
  args: {
    label: 'Favorite shape',
    slot: () => html`
      <style>
        .shape {
          align-items: center;
          display: flex;
          gap: 0.5rem;
        }

        .shape small {
          color: var(--sl-color-foreground-subtlest);
          display: block;
        }

        .shape sl-icon {
          color: var(--sl-color-foreground-primary-bold);
        }

        /* Leave out the description in the button; the fallback has its own button */
        :is(selectedcontent, sl-select-button) .shape small {
          display: none;
        }
      </style>
      <sl-modern-select value="triangle">
        ${[
          { icon: 'fas-circle', label: 'Circle', value: 'circle', corners: 'No corners' },
          { icon: 'fas-triangle', label: 'Triangle', value: 'triangle', corners: '3 corners' },
          { icon: 'fas-square', label: 'Square', value: 'square', corners: '4 corners' },
          { icon: 'fas-hexagon', label: 'Hexagon', value: 'hexagon', corners: '6 corners' }
        ].map(
          ({ corners, icon, label, value }) => html`
            <option value=${value}>
              <span class="shape">
                <sl-icon name=${icon}></sl-icon>
                <span>${label} <small>${corners}</small></span>
              </span>
            </option>
          `
        )}
      </sl-modern-select>
    `
  }
};

export const NoVisibleLabel: Story = {
  render: () => html`
    ${engine()}
    <sl-modern-select aria-label="Select an option" placeholder="Select an option">
      <option value="1">Option 1</option>
      <option value="2">Option 2</option>
      <option value="3">Option 3</option>
    </sl-modern-select>
  `
};

export const OptionOverflow: Story = {
  args: {
    hint: 'The list scrolls to the selected option, which is still on top of the button.',
    options: () => html`
      ${Array.from(
        { length: 100 },
        (_, index) => html`<option value=${index + 1}>Option ${index + 1}</option>`
      )}
    `,
    value: '50'
  }
};

export const TextOverflow: Story = {
  args: {
    slot: () => html`
      <sl-modern-select style="inline-size: 200px" value="1">
        <option value="1">
          Voluptate sint ullamco proident cillum sint nostrud laborum labore et ad minim veniam.
        </option>
        <option value="2">Consequat cupidatat amet sunt laborum laborum quis.</option>
        <option value="3">
          Culpa cillum nulla aute non quis deserunt minim sit magna. Consectetur in laborum mollit
          ea cillum dolor est ut deserunt qui nostrud deserunt.
        </option>
      </sl-modern-select>
    `
  }
};

export const ViewportEdges: Story = {
  render: () => {
    const options = Array.from(
      { length: 12 },
      (_, index) => html`<option value=${index + 1}>Option ${index + 1}</option>`
    );

    return html`
      <style>
        .edges {
          block-size: calc(100dvb - 2rem);
          display: grid;
          grid-template-columns: auto auto auto;
          inline-size: calc(100dvi - 2rem);
          place-content: space-between;
        }
      </style>
      <div class="edges">
        ${['1', '6', '12', '6', '6', '6', '1', '6', '12'].map(
          (value, index) => html`
            <sl-modern-select aria-label="Select ${index + 1}" value=${value}>
              ${options}
            </sl-modern-select>
          `
        )}
      </div>
    `;
  }
};

export const Required: Story = {
  args: {
    clearable: true,
    hint: 'This field is required, if you leave it empty you will see an error message when clicking the button.',
    reportValidity: true,
    required: true
  }
};

export const CustomValidity: Story = {
  args: {
    hint: 'This story has both builtin validation (required) and custom validation. The second option should be selected to make the field valid.',
    reportValidity: true,
    slot: () => {
      const onValidate = (event: Event & { target: ModernSelect<string> }): void => {
        event.target.setCustomValidity(
          event.target.value === '2' ? '' : 'Select the second option.'
        );
      };

      return html`
        <sl-modern-select @sl-validate=${onValidate} placeholder="Select an option" required>
          <option value="1">Option 1</option>
          <option value="2">Option 2</option>
          <option value="3">Option 3</option>
        </sl-modern-select>
      `;
    }
  }
};

export const NativeForm: Story = {
  render: () => {
    const onUpdate = (event: Event & { currentTarget: HTMLFormElement }): void => {
      const form = event.currentTarget;

      event.preventDefault();

      // Wait for the form to be reset
      setTimeout(() => {
        form.querySelector('output')!.textContent = new URLSearchParams(
          new FormData(form) as unknown as Record<string, string>
        ).toString();
      });
    };

    return html`
      ${engine()}
      <form
        @reset=${(event: Event & { currentTarget: HTMLFormElement }) => {
          const form = event.currentTarget;

          setTimeout(() => (form.querySelector('output')!.textContent = 'Reset'));
        }}
        @submit=${onUpdate}>
        <sl-label for="country">Country</sl-label>
        <sl-modern-select id="country" name="country" value="nl">
          <option value="be">Belgium</option>
          <option value="nl">The Netherlands</option>
          <option value="es">Spain</option>
        </sl-modern-select>
        <sl-button-bar style="margin-block: 1rem">
          <sl-button type="submit">Submit</sl-button>
          <sl-button type="reset">Reset</sl-button>
        </sl-button-bar>
        <output></output>
      </form>
    `;
  }
};

export const DynamicOptions: Story = {
  render: () => {
    const getSelect = (event: Event): HTMLElement =>
      (event.target as HTMLElement).closest('div')!.querySelector('#dynamic')!;

    const onAdd = (event: Event): void => {
      const select = getSelect(event),
        option = document.createElement('option'),
        count = select.querySelectorAll(':scope > option').length + 1;

      option.value = count.toString();
      option.textContent = `Option ${count}`;
      select.append(option);
    };

    const onRename = (event: Event): void => {
      getSelect(event).querySelector(':scope > option')!.textContent = `Renamed ${Date.now()}`;
    };

    const onRemove = (event: Event): void => {
      getSelect(event).querySelector(':scope > option:last-of-type')?.remove();
    };

    return html`
      ${engine()}
      <div>
        <sl-modern-select aria-label="Dynamic options" id="dynamic" value="1">
          <option value="1">Option 1</option>
          <option value="2">Option 2</option>
        </sl-modern-select>
        <sl-button-bar style="margin-block-start: 1rem">
          <sl-button @click=${onAdd}>Add</sl-button>
          <sl-button @click=${onRename}>Rename first</sl-button>
          <sl-button @click=${onRemove}>Remove last</sl-button>
        </sl-button-bar>
      </div>
    `;
  }
};

export const InDialog: Story = {
  render: () => {
    const onClick = (event: Event & { target: HTMLElement }): void => {
      (event.target.nextElementSibling as HTMLElement & { showModal(): void }).showModal();
    };

    return html`
      ${engine()}
      <sl-button @click=${onClick}>Open dialog</sl-button>
      <sl-dialog closing-button>
        <span slot="title">Dialog</span>
        <p>Pressing Escape closes the picker first, and the dialog after that.</p>
        <sl-form-field label="Label">
          <sl-modern-select value="2">
            <option value="1">Option 1</option>
            <option value="2">Option 2</option>
            <option value="3">Option 3</option>
          </sl-modern-select>
        </sl-form-field>
      </sl-dialog>
    `;
  }
};

/** Markup for the current `<sl-select>` works without changes. */
export const ExistingMarkup: Story = {
  args: {
    options: () => html`
      <sl-option-group label="Happy">
        <sl-option value="grinning">😄 Grinning Face with Smiling Eyes</sl-option>
        <sl-option value="joy">😂 Face with Tears of Joy</sl-option>
        <sl-option value="smiling" disabled>🙂 Slightly Smiling Face</sl-option>
      </sl-option-group>
      <sl-option-group label="Sad">
        <sl-option value="unamused">😒 Unamused Face</sl-option>
        <sl-option value="enraged">😡 Enraged Face</sl-option>
      </sl-option-group>
      <sl-option value="robot">🤖 Robot</sl-option>
    `,
    value: 'joy'
  }
};

/** The same markup in the current and the modern select. */
export const SideBySide: Story = {
  render: () => {
    const text = html`
        <sl-option value="1">Option 1</sl-option>
        <sl-option value="2">Option 2</sl-option>
        <sl-option value="3">A somewhat longer option</sl-option>
      `,
      rich = html`
        <sl-option value="1">
          <sl-avatar display-name="Ashley Howard" size="sm"></sl-avatar>
        </sl-option>
        <sl-option value="2">
          <sl-avatar display-name="Aria Bailey" size="sm"></sl-avatar>
        </sl-option>
      `;

    return html`
      ${engine()}
      <style>
        .side-by-side {
          align-items: center;
          display: inline-grid;
          gap: 1rem 2rem;
          grid-template-columns: auto auto auto;
          justify-items: start;
        }
      </style>
      <div class="side-by-side">
        <span></span>
        <strong>sl-select</strong>
        <strong>sl-modern-select</strong>

        <span>Placeholder</span>
        <sl-select aria-label="Current" placeholder="Select an option">${text}</sl-select>
        <sl-modern-select aria-label="Modern" placeholder="Select an option">
          ${text}
        </sl-modern-select>

        <span>Selected</span>
        <sl-select aria-label="Current" value="2">${text}</sl-select>
        <sl-modern-select aria-label="Modern" value="2">${text}</sl-modern-select>

        <span>Large</span>
        <sl-select aria-label="Current" size="lg" value="2">${text}</sl-select>
        <sl-modern-select aria-label="Modern" size="lg" value="2">${text}</sl-modern-select>

        <span>Pill</span>
        <sl-select aria-label="Current" shape="pill" value="2">${text}</sl-select>
        <sl-modern-select aria-label="Modern" shape="pill" value="2">${text}</sl-modern-select>

        <span>Large pill</span>
        <sl-select aria-label="Current" shape="pill" size="lg" value="2">${text}</sl-select>
        <sl-modern-select aria-label="Modern" shape="pill" size="lg" value="2">
          ${text}
        </sl-modern-select>

        <span>Ghost</span>
        <sl-select aria-label="Current" fill="ghost" value="2">${text}</sl-select>
        <sl-modern-select aria-label="Modern" fill="ghost" value="2">${text}</sl-modern-select>

        <span>Clearable</span>
        <sl-select aria-label="Current" clearable value="2">${text}</sl-select>
        <sl-modern-select aria-label="Modern" clearable value="2">${text}</sl-modern-select>

        <span>Large clearable</span>
        <sl-select aria-label="Current" clearable size="lg" value="2">${text}</sl-select>
        <sl-modern-select aria-label="Modern" clearable size="lg" value="2">
          ${text}
        </sl-modern-select>

        <span>Invalid</span>
        <sl-select aria-label="Current" show-validity="invalid" value="2">${text}</sl-select>
        <sl-modern-select aria-label="Modern" show-validity="invalid" value="2">
          ${text}
        </sl-modern-select>

        <span>Valid</span>
        <sl-select aria-label="Current" show-validity="valid" value="2">${text}</sl-select>
        <sl-modern-select aria-label="Modern" show-validity="valid" value="2">
          ${text}
        </sl-modern-select>

        <span>Disabled</span>
        <sl-select aria-label="Current" disabled value="2">${text}</sl-select>
        <sl-modern-select aria-label="Modern" disabled value="2">${text}</sl-modern-select>

        <span>Rich options</span>
        <sl-select aria-label="Current" value="2">${rich}</sl-select>
        <sl-modern-select aria-label="Modern" value="2">${rich}</sl-modern-select>
      </div>
    `;
  }
};

/**
 * The native select without the fallback. This is the same as `<sl-modern-select>`, except in a
 * browser without support for a customizable select: there it is a styled button, in combination
 * with the dropdown of the operating system.
 */
export const WithoutFallback: Story = {
  render: () => html`
    <sl-form>
      <sl-form-field label="Text">
        <sl-native-select clearable placeholder="Select an option" value="2">
          <option value="1">Option 1</option>
          <option value="2">Option 2</option>
          <option value="3">A somewhat longer option</option>
        </sl-native-select>
      </sl-form-field>
      <sl-form-field label="Groups">
        <sl-native-select placeholder="Select an option">
          <optgroup label="Happy">
            <option>😄 Grinning Face with Smiling Eyes</option>
            <option>😂 Face with Tears of Joy</option>
          </optgroup>
          <optgroup label="Sad">
            <option>😒 Unamused Face</option>
            <option>😡 Enraged Face</option>
          </optgroup>
        </sl-native-select>
      </sl-form-field>
      <sl-form-field
        hint="The avatar renders its name in the shadow DOM, so there is no text to show in a browser without support."
        label="Rich options">
        <sl-native-select value="1">
          <option value="1"><sl-avatar display-name="Ashley Howard" size="sm"></sl-avatar></option>
          <option value="2"><sl-avatar display-name="Aria Bailey" size="sm"></sl-avatar></option>
        </sl-native-select>
      </sl-form-field>
    </sl-form>
  `
};
