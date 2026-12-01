import { faFloppyDisk, faMagnifyingGlass } from '@fortawesome/pro-regular-svg-icons';
import '@sl-design-system/button/register.js';
import { Icon } from '@sl-design-system/icon';
import '@sl-design-system/icon/register.js';
import '@sl-design-system/text-field/register.js';
import { type Meta, type StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { ComponentAnatomyItem } from './component-anatomy-item.js';
import { ComponentAnatomy } from './component-anatomy.js';

type Story = StoryObj;

Icon.register(faFloppyDisk, faMagnifyingGlass);

try {
  customElements.define('doc-component-anatomy', ComponentAnatomy);
  customElements.define('doc-component-anatomy-item', ComponentAnatomyItem);
} catch {
  /* empty */
}

export default {
  title: 'Component Anatomy',
  parameters: {
    layout: 'padded'
  }
} satisfies Meta;

export const Basic: Story = {
  render: () => html`
    <doc-component-anatomy>
      <sl-button size="lg" variant="primary">
        <sl-icon name="far-floppy-disk"></sl-icon>
        <span>Save changes</span>
      </sl-button>

      <doc-component-anatomy-item slot="list" selector="span" heading="Text label" optional>
        Tells users what happens when they click or tap the button.
      </doc-component-anatomy-item>
      <doc-component-anatomy-item slot="list" selector="::part(button)" heading="Container">
        Gives the button its shape, fill and clickable area.
      </doc-component-anatomy-item>
      <doc-component-anatomy-item slot="list" selector="sl-icon" heading="Icon" optional>
        A visual cue that adds context to the label.
      </doc-component-anatomy-item>
    </doc-component-anatomy>
  `
};

export const Overlapping: Story = {
  render: () => html`
    <p>The parts are close together, so the markers are pushed apart and their lines bend.</p>
    <doc-component-anatomy>
      <sl-button size="sm" variant="primary">
        <sl-icon name="far-floppy-disk"></sl-icon>
        <span>Save</span>
      </sl-button>

      <doc-component-anatomy-item slot="list" selector="sl-icon" heading="Icon">
        A visual cue that adds context to the label.
      </doc-component-anatomy-item>
      <doc-component-anatomy-item slot="list" selector="span" heading="Text label">
        Tells users what happens when they click or tap the button.
      </doc-component-anatomy-item>
      <doc-component-anatomy-item slot="list" selector=":host" heading="Button">
        The button as a whole.
      </doc-component-anatomy-item>
    </doc-component-anatomy>
  `
};

export const TextField: Story = {
  render: () => html`
    <doc-component-anatomy>
      <sl-text-field placeholder="Search" style="inline-size: 320px">
        <sl-icon name="far-magnifying-glass" slot="prefix"></sl-icon>
      </sl-text-field>

      <doc-component-anatomy-item slot="list" selector="sl-icon" heading="Prefix" optional>
        Content shown before the input, such as an icon.
      </doc-component-anatomy-item>
      <doc-component-anatomy-item slot="list" selector="input" heading="Input">
        Where the user types.
      </doc-component-anatomy-item>
      <doc-component-anatomy-item slot="list" heading="Container">
        The border and background around the field.
      </doc-component-anatomy-item>
    </doc-component-anatomy>
  `
};

export const Unresolved: Story = {
  render: () => html`
    <p>
      The second item's selector does not match anything, so it gets no marker and is greyed out.
    </p>
    <doc-component-anatomy>
      <sl-button variant="primary">Save changes</sl-button>

      <doc-component-anatomy-item slot="list" selector="::part(button)" heading="Container">
        Gives the button its shape, fill and clickable area.
      </doc-component-anatomy-item>
      <doc-component-anatomy-item slot="list" selector="sl-icon" heading="Icon" optional>
        A visual cue that adds context to the label.
      </doc-component-anatomy-item>
    </doc-component-anatomy>
  `
};

export const Narrow: Story = {
  render: () => html` <div style="max-inline-size: 360px">${Basic.render!({}, {} as never)}</div> `
};
