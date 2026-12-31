import { ScopedElementsMixin } from '@open-wc/scoped-elements/html-element.js';
import '@sl-design-system/button/register.js';
import '@sl-design-system/button-bar/register.js';
import '@sl-design-system/checkbox/register.js';
import '@sl-design-system/combobox/register.js';
import '@sl-design-system/date-field/register.js';
import '@sl-design-system/form/register.js';
import '@sl-design-system/listbox/register.js';
import '@sl-design-system/number-field/register.js';
import '@sl-design-system/radio-group/register.js';
import '@sl-design-system/select/register.js';
import '@sl-design-system/switch/register.js';
import '@sl-design-system/text-area/register.js';
import '@sl-design-system/text-field/register.js';
import '@sl-design-system/time-field/register.js';
import { type Meta, type StoryObj } from '@storybook/web-components-vite';
import { LitElement, type TemplateResult, html, nothing } from 'lit';
import { ifDefined } from 'lit/directives/if-defined.js';
import { type Form } from './form.js';
import './register.js';

type Props = Pick<Form, 'disabled' | 'mark' | 'validateOnBlur' | 'value'> & {
  buttons?(): TemplateResult;
  fields(args: Props): TemplateResult;
  reset: boolean;
  reportValidity?: boolean;
};
type Story = StoryObj<Props>;

type AllStoryOptions = {
  shape?: 'pill';
  size?: 'lg';
};

interface SelectElement extends HTMLElement {
  value?: string;
}

class customComponent extends ScopedElementsMixin(LitElement) {
  constructor() {
    super();
  }

  override render() {
    return html`
      <sl-form-field label="Text field">
        <sl-text-field name="textField" required></sl-text-field>
      </sl-form-field>
    `;
  }
}

try {
  customElements.define('custom-component', customComponent);
} catch {
  /* empty */
}

const renderAllFields = (
  { disabled }: Pick<Props, 'disabled'>,
  options: AllStoryOptions = {}
): TemplateResult => {
  const { shape, size } = options,
    isPill = shape === 'pill';

  return html`
    <sl-form-field hint="Hint text" label="Text field">
      <sl-text-field
        ?disabled=${disabled}
        name="textField"
        placeholder="Placeholder"
        required
        shape=${ifDefined(shape)}
        size=${ifDefined(size)}></sl-text-field>
    </sl-form-field>

    <sl-form-field hint="Hint text" label="Date field">
      <sl-date-field
        name="dateField"
        required
        shape=${ifDefined(shape)}
        size=${ifDefined(size)}></sl-date-field>
    </sl-form-field>

    <sl-form-field hint="Hint text" label="Time field">
      <sl-time-field
        name="timeField"
        required
        shape=${ifDefined(shape)}
        size=${ifDefined(size)}></sl-time-field>
    </sl-form-field>

    <sl-form-field hint="Hint text" label="Number field">
      <sl-number-field
        name="numberField"
        placeholder="123"
        required
        shape=${ifDefined(shape)}
        size=${ifDefined(size)}
        style="max-inline-size: 12rem;"
        step-buttons="end"></sl-number-field>
    </sl-form-field>

    ${
      isPill
        ? nothing
        : html`
            <sl-form-field hint="Hint text" label="Text area">
              <sl-text-area
                ?disabled=${disabled}
                name="textArea"
                placeholder="Placeholder"
                required
                size=${ifDefined(size)}></sl-text-area>
            </sl-form-field>

            <sl-form-field hint="Hint text" label="Checkbox">
              <sl-checkbox
                ?disabled=${disabled}
                name="checkbox"
                required
                size=${ifDefined(size)}
                value="checked"
                >Checkbox</sl-checkbox
              >
            </sl-form-field>

            <sl-form-field hint="Hint text" label="Checkbox group">
              <sl-checkbox-group
                ?disabled=${disabled}
                name="checkboxGroup"
                required
                size=${ifDefined(size)}>
                <sl-checkbox value="0">Check me</sl-checkbox>
                <sl-checkbox value="1">No me</sl-checkbox>
                <sl-checkbox value="2">I was here first</sl-checkbox>
              </sl-checkbox-group>
            </sl-form-field>
          `
    }

    <sl-form-field hint="Hint text" label="Combobox single">
      <sl-combobox
        ?disabled=${disabled}
        name="comboboxSingle"
        placeholder="Single select"
        required
        shape=${ifDefined(shape)}
        size=${ifDefined(size)}>
        <sl-listbox>
          <sl-option>Option 1</sl-option>
          <sl-option>Option 2</sl-option>
          <sl-option>Option 3</sl-option>
          <sl-option>Option 4</sl-option>
        </sl-listbox>
      </sl-combobox>
    </sl-form-field>

    <sl-form-field hint="Hint text" label="Combobox multiple">
      <sl-combobox
        ?disabled=${disabled}
        name="comboboxMultiple"
        multiple
        placeholder="Multiple select"
        required
        shape=${ifDefined(shape)}
        size=${ifDefined(size)}>
        <sl-listbox>
          <sl-option>Option 1</sl-option>
          <sl-option>Option 2</sl-option>
          <sl-option>Option 3</sl-option>
          <sl-option>Option 4</sl-option>
        </sl-listbox>
      </sl-combobox>
    </sl-form-field>

    ${
      isPill
        ? nothing
        : html`
            <sl-form-field hint="Hint text" label="Radio group">
              <sl-radio-group
                ?disabled=${disabled}
                name="radioGroup"
                required
                size=${ifDefined(size)}>
                <sl-radio value="1">One</sl-radio>
                <sl-radio value="2">Two</sl-radio>
                <sl-radio value="3">Three</sl-radio>
              </sl-radio-group>
            </sl-form-field>
          `
    }

    <sl-form-field hint="Hint text" label="Select">
      <sl-select
        ?disabled=${disabled}
        clearable
        name="select"
        placeholder="Placeholder"
        required
        shape=${ifDefined(shape)}
        size=${ifDefined(size)}>
        <sl-option value="1">Option 1</sl-option>
        <sl-option value="2">Option 2</sl-option>
        <sl-option value="3">Option 3</sl-option>
      </sl-select>
    </sl-form-field>

    ${
      isPill
        ? nothing
        : html`
            <sl-form-field hint="Hint text" label="Switch">
              <sl-switch
                ?disabled=${disabled}
                name="switch"
                reverse
                size=${ifDefined(size)}
                value="toggled"
                >Toggle me</sl-switch
              >
            </sl-form-field>
          `
    }
  `;
};

const createAllArgs = (options: AllStoryOptions = {}): Pick<Props, 'fields'> => ({
  fields: args => renderAllFields(args, options)
});

const renderFormStory = (args: Props, description?: TemplateResult): TemplateResult => {
  const { buttons, disabled, fields, mark, reportValidity, reset, validateOnBlur, value } = args;

  const onToggle = (): void => {
    const form = document.querySelector('sl-form')!;

    form.disabled = !form.disabled;
  };

  const onReport = (): void => {
    const form = document.querySelector('sl-form');

    console.log(form?.reportValidity(), form?.value);
  };

  const onReset = (): void => {
    document.querySelector('sl-form')?.reset();
  };

  const onUpdate = (): void => {
    const form = document.querySelector('sl-form')!,
      pre = form.nextElementSibling as HTMLPreElement;

    pre.textContent = JSON.stringify(form.value, null, 2);
  };

  if (reportValidity) {
    setTimeout(() => document.querySelector('sl-form')?.reportValidity(), 100);
  }

  return html`
    <style>
      sl-button[variant='primary'] {
        margin-inline-start: auto;
      }
    </style>
    ${description ? html`<p>${description}</p>` : nothing}
    <sl-form
      @sl-update-state=${onUpdate}
      @sl-update-validity=${onUpdate}
      ?disabled=${disabled}
      ?validate-on-blur=${validateOnBlur}
      mark=${ifDefined(mark)}
      .value=${value}>
      ${fields(args)}
      <sl-button-bar>
        ${
          buttons?.() ??
          html`
            <sl-button @click=${onToggle}>Toggle</sl-button>
            ${reset ? html`<sl-button @click=${onReset}>Reset</sl-button>` : nothing}
            <sl-button @click=${onReport} variant="primary">Report</sl-button>
          `
        }
      </sl-button-bar>
    </sl-form>
    <pre>${JSON.stringify(value, null, 2)}</pre>
  `;
};

export default {
  title: 'Form/Form',
  args: {
    disabled: false,
    reportValidity: false,
    validateOnBlur: false
  },
  argTypes: {
    mark: {
      control: 'inline-radio',
      options: [undefined, 'required', 'optional']
    }
  },
  render: args => renderFormStory(args)
} satisfies Meta<Props>;

export const Basic: Story = {
  render: args =>
    renderFormStory(
      args,
      html`
        <strong>Simple required text field.</strong> Use this story to test basic form behavior.
      `
    ),
  args: {
    fields: () => html`
      <sl-form-field label="Text field">
        <sl-text-field name="textField" required></sl-text-field>
      </sl-form-field>
    `
  }
};

export const Autofocus: Story = {
  args: {
    fields: () => html`
      <sl-form-field label="Text field 1 (autofocus)">
        <sl-text-field name="textField-1" required autofocus></sl-text-field>
      </sl-form-field>
      <sl-form-field label="Text field 2">
        <sl-text-field name="textField-2"></sl-text-field>
      </sl-form-field>
      <sl-form-field label="Text field 3">
        <sl-text-field name="textField-3"></sl-text-field>
      </sl-form-field>
    `
  }
};

export const Reset: Story = {
  render: args =>
    renderFormStory(
      args,
      html`
        <strong>Reset with start values.</strong> The first field starts filled. The second required
        field starts empty. Click <strong>Reset</strong> to restore these values.
      `
    ),
  args: {
    reset: true,
    reportValidity: true,
    fields: () => html`
      <sl-form-field hint="Has value on load" label="Text field">
        <sl-text-field
          name="input"
          placeholder="Placeholder"
          required
          value="Value set initially"></sl-text-field>
      </sl-form-field>
      <sl-form-field hint="Has no value on load" label="Text field">
        <sl-text-field name="input2" placeholder="Placeholder" required></sl-text-field>
      </sl-form-field>
    `,
    value: {
      input: 'Value set initially'
    }
  }
};

export const Array: Story = {
  args: {
    fields: () => html`
      <sl-form-field label="Item 1">
        <sl-text-field name="items[0]" required></sl-text-field>
      </sl-form-field>
      <sl-form-field label="Item 2">
        <sl-text-field name="items[1]" required></sl-text-field>
      </sl-form-field>
      <sl-form-field label="Item 3">
        <sl-text-field name="items[2]" required></sl-text-field>
      </sl-form-field>
    `
  }
};

export const DeepName: Story = {
  args: {
    fields: () => html`
      <sl-form-field label="Deep name">
        <sl-text-field name="deep.name" required></sl-text-field>
      </sl-form-field>
    `,
    value: {
      deep: {
        name: 'Deep name'
      }
    }
  }
};

export const Disabled: Story = {
  args: {
    ...Basic.args,
    disabled: true
  }
};

export const Value: Story = {
  args: {
    ...Basic.args,
    value: {
      textField: 'Hello world'
    }
  }
};

export const ValidateOnBlur: Story = {
  render: args =>
    renderFormStory(
      args,
      html`
        <strong>Validate on blur.</strong> Format and pattern errors show on blur. For required
        fields, validation is designed with accessibility in mind: just tabbing through shows no
        error (so keyboard and screen reader users can explore the form without error noise). If you
        type and clear, the error shows on blur. Untouched fields still validate on submit.
      `
    ),
  args: {
    fields: () => html`
      <sl-form-field hint="Invalid email format is shown on blur" label="Email">
        <sl-text-field name="email" type="email"></sl-text-field>
      </sl-form-field>

      <sl-form-field hint="Must match pattern AB-123 (shown on blur)" label="Code">
        <sl-text-field name="code" pattern="[A-Z]{2}-[0-9]{3}" placeholder="AB-123"></sl-text-field>
      </sl-form-field>

      <sl-form-field hint="Shown on blur when touched and cleared" label="Required text field">
        <sl-text-field name="requiredField" required></sl-text-field>
      </sl-form-field>
    `,
    validateOnBlur: true
  }
};

export const Mark: Story = {
  render: args =>
    renderFormStory(
      args,
      html`
        <strong>Explicit mark.</strong> Switching between the options adds and removes required
        fields. With <code>mark</code> set, the same kind of fields stays marked. Clear
        <code>mark</code> in the controls to see the form switch between marking the required and
        the optional fields.
      `
    ),
  args: {
    mark: 'required',
    fields: () => {
      const onChange = (event: Event & { target: HTMLElement & { value?: string } }): void => {
        const field = event.target.closest('sl-form-field')!,
          form = field.closest('sl-form')!;

        form.querySelectorAll('.conditional').forEach(el => el.remove());

        if (event.target.value === 'specific') {
          ['Department', 'Location'].forEach(label => {
            const conditional = document.createElement('sl-form-field'),
              control = document.createElement('sl-text-field');

            control.name = label.toLowerCase();
            control.required = true;
            conditional.className = 'conditional';
            conditional.label = label;
            conditional.append(control);
            field.after(conditional);
          });
        }
      };

      return html`
        <sl-form-field label="Template for">
          <sl-radio-group @sl-change=${onChange} name="scope" required value="all">
            <sl-radio value="all">The entire organisation</sl-radio>
            <sl-radio value="specific">Specific parts of the organisation</sl-radio>
          </sl-radio-group>
        </sl-form-field>
        <sl-form-field label="Name">
          <sl-text-field name="name" required></sl-text-field>
        </sl-form-field>
        <sl-form-field label="School name">
          <sl-text-field name="schoolName"></sl-text-field>
        </sl-form-field>
        <sl-form-field label="Message">
          <sl-text-area name="message"></sl-text-area>
        </sl-form-field>
      `;
    }
  }
};

export const CustomComponent: Story = {
  args: {
    reportValidity: false,
    fields: ({ disabled }) => html`
      <sl-form-field hint="Hint text" label="Text field">
        <sl-text-field
          ?disabled=${disabled}
          name="customTextField"
          placeholder="Placeholder"
          required></sl-text-field>
      </sl-form-field>
      <custom-component></custom-component>
    `
  }
};

export const All: Story = {
  render: args =>
    renderFormStory(
      args,
      html`
        <strong>All field types in default state.</strong> This story shows all controls from the
        default form. All visible fields are required except <strong>Switch</strong>. Click
        <strong>Report</strong> to validate everything.
      `
    ),
  args: {
    ...createAllArgs()
  }
};

export const AllDisabled: Story = {
  render: args =>
    renderFormStory(
      args,
      html`
        <strong>All field types, disabled.</strong> This is the same set as <strong>All</strong>,
        but disabled. All visible fields are required except <strong>Switch</strong>.
      `
    ),
  args: {
    ...All.args,
    disabled: true
  }
};

export const AllInvalid: Story = {
  render: args =>
    renderFormStory(
      args,
      html`
        <strong>All field types after validation.</strong> Every visible required field starts
        invalid until it has a value. <strong>Switch</strong> is optional.
      `
    ),
  args: {
    ...All.args,
    reportValidity: true
  }
};

export const AllValid: Story = {
  render: args =>
    renderFormStory(
      args,
      html`
        <strong>All field types with valid values.</strong> Every visible required field is filled.
        <strong>Switch</strong> stays optional. This story shows a form ready to submit.
      `
    ),
  args: {
    ...All.args,
    reportValidity: true,
    reset: true,
    value: {
      checkbox: 'checked',
      checkboxGroup: ['1'],
      comboboxSingle: 'Option 2',
      comboboxMultiple: ['Option 1', 'Option 2'],
      dateField: new Date(),
      numberField: '123',
      radioGroup: '2',
      select: '2',
      textArea: 'Text area',
      textField: 'Text field',
      timeField: '12:00'
    }
  }
};

export const AllValidateOnBlur: Story = {
  render: args =>
    renderFormStory(
      args,
      html`
        <strong>Validate on blur for the full form.</strong> All visible fields are required except
        <strong>Switch</strong>. For required fields, validation is designed with accessibility in
        mind: just tabbing through shows no error (so keyboard and screen reader users can explore
        the form without hearing error announcements). If you type and clear, the error shows on
        blur. Untouched fields still validate on submit.
      `
    ),
  args: {
    reportValidity: false,
    validateOnBlur: true,
    ...createAllArgs()
  }
};

export const AllLarge: Story = {
  render: args =>
    renderFormStory(
      args,
      html`
        <strong>All field types in large size.</strong> Same fields as <strong>All</strong>, but
        larger. All visible fields are required except <strong>Switch</strong>.
      `
    ),
  args: {
    ...createAllArgs({ size: 'lg' })
  }
};

export const AllPill: Story = {
  render: args =>
    renderFormStory(
      args,
      html`
        <strong>Pill shaped form controls.</strong> This story shows only controls that support pill
        shape in this demo. Every visible field is required. Text area, checkbox, checkbox group,
        radio group, and switch are not shown because they do not support the
        <strong>shape</strong> property.
      `
    ),
  args: {
    ...createAllArgs({ shape: 'pill' })
  }
};

export const AllPillLarge: Story = {
  render: args =>
    renderFormStory(
      args,
      html`
        <strong>Pill-shaped controls in large size.</strong> This is the large version of
        <strong>All Pill</strong>. It shows the same pill shaped form controls, and every visible
        field is required. Other controls are not shown because they do not support the
        <strong>shape</strong> property.
      `
    ),
  args: {
    ...createAllArgs({ shape: 'pill', size: 'lg' })
  }
};

export const AsyncValidation: Story = {
  render: () => {
    const onSync = async (): Promise<void> => {
      const form = document.querySelector<Form>('sl-form');
      const select = form?.querySelector<SelectElement>('sl-select');

      if (!form || !select) return;

      select.value = '1';
      await form.updateComplete;

      select.value = undefined;

      alert(
        `Synchronous (form.valid): ${form.valid}\n(Returns true because the update cycle hasn't finished)`
      );
    };

    const onAsync = async (): Promise<void> => {
      const form = document.querySelector<Form>('sl-form');
      const select = form?.querySelector<SelectElement>('sl-select');

      if (!form || !select) return;

      select.value = '1';
      await form.updateComplete;

      select.value = undefined;

      await form.updateComplete;
      const isValid = form.valid;
      alert(
        `Asynchronous (form.updateComplete): ${isValid}\n(Correctly waits and reflects the invalid state)`
      );
    };

    return html`
      <p style="margin-bottom: var(--sl-size-200);">
        This demo shows how to correctly check form validity after a programmatic change. Clicking
        the buttons will automatically set the required select to an invalid state (empty) and then
        immediately check the form's validity.
      </p>
      <sl-form id="async-validation-form">
        <sl-form-field label="Select (required)">
          <sl-select value="1" required placeholder="Select an option">
            <sl-option value="1">Option 1</sl-option>
            <sl-option value="2">Option 2</sl-option>
          </sl-select>
        </sl-form-field>
        <sl-button-bar>
          <sl-button @click=${onSync}>Sync way (buggy)</sl-button>
          <sl-button @click=${onAsync} variant="primary">Async way (correct)</sl-button>
        </sl-button-bar>
      </sl-form>
    `;
  }
};
