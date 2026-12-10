import { type Meta, type StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { TextStyle } from './text-style.js';

type Props = Pick<TextStyle, 'heading' | 'tokenPrefix'> & { sample: string };
type Story = StoryObj<Props>;

try {
  customElements.define('doc-text-style', TextStyle);
} catch {
  /* empty */
}

export default {
  title: 'Text style',
  args: {
    heading: 'Heading md',
    tokenPrefix: '--sl-typography-heading-md',
    sample: 'Made for the classroom'
  },
  render: ({ heading, tokenPrefix, sample }) => html`
    <doc-text-style .heading=${heading} .tokenPrefix=${tokenPrefix}>${sample}</doc-text-style>
  `
} satisfies Meta<Props>;

export const Basic: Story = {};

export const Body: Story = {
  args: {
    heading: 'Body md',
    tokenPrefix: '--sl-text-new-body-md',
    sample: 'Every pupil learns at their own pace, and good tools help them along the way.'
  }
};
