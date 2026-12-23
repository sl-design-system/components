import { faStrawberry } from '@fortawesome/pro-regular-svg-icons';
import '@sl-design-system/form/register.js';
import { Icon } from '@sl-design-system/icon';
import '@sl-design-system/icon/register.js';
import '@sl-design-system/text-field/register.js';
import { html } from 'lit';
import './register.js';
import preview from '#storybook/preview.js';

type Props = { content: string };

Icon.register(faStrawberry);

const meta = preview.type<{ args: Props }>().meta({
  title: 'Overlay/Infotip',
  args: {
    content: 'This field requires a unique identifier used for account login.'
  },
  render: ({ content }) => html`<sl-infotip>${content}</sl-infotip>`
});

export const Basic = meta.story();

export const CustomIcon = meta.story({
  args: {
    content: 'Strawberries are good for you.'
  },
  render: ({ content }) => html`
    <sl-infotip>
      <sl-icon name="far-strawberry" slot="icon"></sl-icon>
      ${content}
    </sl-infotip>
  `
});

export const RichContent = meta.story({
  render: () => html`
    <sl-infotip>
      <strong>Password requirements</strong>
      <ul style="margin: 0.25rem 0 0; padding-inline-start: 1.25rem;">
        <li>At least 8 characters</li>
        <li>One uppercase letter</li>
        <li>One number or special character</li>
      </ul>
    </sl-infotip>
  `
});

export const InContext = meta.story({
  render: ({ content }) => html`
    <sl-form-field>
      <sl-label>
        Username
        <sl-infotip slot="infotip">${content}</sl-infotip>
      </sl-label>
      <sl-text-field placeholder="Username"></sl-text-field>
    </sl-form-field>
  `
});
