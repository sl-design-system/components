import { type Person, getPeople } from '@sl-design-system/example-data';
import { type Meta, type StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import '.././register.js';

type Story = StoryObj;

const personLabel = ({ firstName, lastName }: Person): string => `${firstName} ${lastName}`;

export default {
  title: 'Grid/Editing',
  loaders: [async () => ({ people: (await getPeople()).people })],
  parameters: {
    // Disables Chromatic's snapshotting on a story level
    chromatic: { disableSnapshot: true }
  }
} satisfies Meta;

export const TextField: Story = {
  render: (_, { loaded: { people } }) => html`
    <sl-grid .items=${people}>
      <sl-grid-column path="firstName"></sl-grid-column>
      <sl-grid-column path="lastName"></sl-grid-column>
      <sl-grid-text-field-column
        path="address.zip"
        .formControlLabel=${personLabel}></sl-grid-text-field-column>
    </sl-grid>
  `
};

export const TextFieldRequired: Story = {
  render: (_, { loaded: { people } }) => html`
    <sl-grid .items=${people}>
      <sl-grid-column path="firstName"></sl-grid-column>
      <sl-grid-column path="lastName"></sl-grid-column>
      <sl-grid-text-field-column
        path="address.zip"
        required
        .formControlLabel=${personLabel}></sl-grid-text-field-column>
    </sl-grid>
  `
};

export const TextFieldMaxLength: Story = {
  render: (_, { loaded: { people } }) => html`
    <sl-grid .items=${people}>
      <sl-grid-column path="firstName"></sl-grid-column>
      <sl-grid-column path="lastName"></sl-grid-column>
      <sl-grid-text-field-column
        path="address.zip"
        maxlength="5"
        .formControlLabel=${personLabel}></sl-grid-text-field-column>
    </sl-grid>
  `
};

export const Select: Story = {
  render: (_, { loaded: { people } }) => html`
    <sl-grid .items=${people}>
      <sl-grid-column path="firstName"></sl-grid-column>
      <sl-grid-column path="lastName"></sl-grid-column>
      <sl-grid-select-column
        .options=${['Available', 'Busy']}
        .formControlLabel=${personLabel}
        path="status"></sl-grid-select-column>
    </sl-grid>
  `
};
