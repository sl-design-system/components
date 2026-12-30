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

const studentNotes = [
  { student: 'Emma de Vries', note: 'Review the next assignment', status: 'Needs review' },
  { student: 'Noah Jansen', note: '', status: 'Complete' },
  { student: 'Sofia Bakker', note: 'Discuss progress at the next lesson', status: 'In progress' }
];

export const ArrowNavigationWithTextField: Story = {
  render: () => html`
    <p>
      Use the arrow keys to focus a note. Press Enter or Space to edit. Enter saves the note and
      Escape discards the change.
    </p>
    <sl-grid
      aria-label="Student notes"
      arrow-navigation
      .items=${studentNotes.map(item => ({ ...item }))}>
      <sl-grid-column header="Student" path="student" width="200"></sl-grid-column>
      <sl-grid-text-field-column
        header="Teacher note"
        path="note"
        placeholder="Add a note"
        width="300"></sl-grid-text-field-column>
    </sl-grid>
  `
};

export const ArrowNavigationWithSelect: Story = {
  render: () => html`
    <p>
      Use the arrow keys to focus a status. Press Enter or Space to access the select. Escape closes
      the dropdown first, then returns to cell navigation.
    </p>
    <sl-grid
      aria-label="Assignment status"
      arrow-navigation
      .items=${studentNotes.map(item => ({ ...item }))}>
      <sl-grid-column header="Student" path="student" width="200"></sl-grid-column>
      <sl-grid-select-column
        header="Assignment status"
        path="status"
        .options=${['Needs review', 'In progress', 'Complete']}
        width="220"></sl-grid-select-column>
    </sl-grid>
  `
};
