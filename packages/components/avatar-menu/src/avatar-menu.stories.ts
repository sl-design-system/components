import {
  faArrowRightFromBracket,
  faComments,
  faGear,
  faGlobe,
  faSchool
} from '@fortawesome/pro-regular-svg-icons';
import '@sl-design-system/avatar/register.js';
import { Icon } from '@sl-design-system/icon';
import '@sl-design-system/icon/register.js';
import '@sl-design-system/menu/register.js';
import { type Meta, type StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { type AvatarMenu } from './avatar-menu.js';
import './register.js';

Icon.register(faArrowRightFromBracket, faComments, faGear, faGlobe, faSchool);

type Props = Pick<AvatarMenu, 'disabled'> & { description: string };
type Story = StoryObj<Props>;

export default {
  title: 'Actions/Avatar menu',
  args: { disabled: false },
  argTypes: { description: { table: { disable: true } }, disabled: { control: 'boolean' } },
  decorators: [
    (story, { args }) => html`
      <div
        style="box-sizing: border-box; display: grid; grid-template-rows: 1fr auto 1fr; min-block-size: 100vh; padding: 1rem;">
        <p style="align-self: start; margin: 0">${args.description}</p>
        <div style="display: flex; justify-self: center">${story()}</div>
      </div>
    `
  ],
  parameters: { layout: 'fullscreen' },
  render: ({ disabled }) => html`
    <sl-avatar-menu ?disabled=${disabled}>
      <sl-avatar slot="avatar" color="blue" display-name="Name Surname" href="/profile">
        name@school.com
      </sl-avatar>
      <sl-menu-item href="/administration"
        ><sl-icon name="far-school"></sl-icon>Administration</sl-menu-item
      >
      <sl-menu-item href="/settings"><sl-icon name="far-gear"></sl-icon>Settings</sl-menu-item>
      <sl-menu-item>
        <sl-icon name="far-globe"></sl-icon>English
        <sl-menu slot="submenu">
          <sl-menu-item>English</sl-menu-item>
          <sl-menu-item>Dutch</sl-menu-item>
        </sl-menu>
      </sl-menu-item>
      <sl-menu-item><sl-icon name="far-comments"></sl-icon>Contact</sl-menu-item>
      <hr />
      <sl-menu-item><sl-icon name="far-arrow-right-from-bracket"></sl-icon>Log out</sl-menu-item>
    </sl-avatar-menu>
  `
} satisfies Meta<Props>;

export const Basic: Story = {
  args: {
    description:
      'An avatar menu (account menu) with a profile link, navigation links, actions and a submenu. Links use example paths.'
  }
};

export const Disabled: Story = {
  args: {
    description: 'A disabled avatar menu cannot be opened.',
    disabled: true
  }
};

export const StaticIdentity: Story = {
  args: {
    description: 'An avatar without an href displays the identity without a profile link.'
  },
  render: ({ disabled }) => html`
    <sl-avatar-menu ?disabled=${disabled}>
      <sl-avatar slot="avatar" display-name="Morgan Lee" color="purple">Teacher</sl-avatar>
      <sl-menu-item href="/settings">Settings</sl-menu-item>
      <sl-menu-item>Sign out</sl-menu-item>
    </sl-avatar-menu>
  `
};

export const CustomFallback: Story = {
  args: {
    description: 'Use the avatar fallback slot to provide content when no picture is available.'
  },
  render: ({ disabled }) => html`
    <sl-avatar-menu ?disabled=${disabled}>
      <sl-avatar slot="avatar" display-name="Morgan Lee" href="/profile">
        <span slot="fallback">ML</span>
        morgan@example.com
      </sl-avatar>
      <sl-menu-item href="/settings">Settings</sl-menu-item>
      <hr />
      <sl-menu-item>Sign out</sl-menu-item>
    </sl-avatar-menu>
  `
};

export const Picture: Story = {
  args: {
    description: 'Set the avatar picture URL to show a picture in the trigger and identity.'
  },
  render: ({ disabled }) => html`
    <sl-avatar-menu ?disabled=${disabled}>
      <sl-avatar
        slot="avatar"
        display-name="Alex Smith"
        href="/profile"
        picture-url="/images/avatar-1.jpg">
        alex@example.com
      </sl-avatar>
      <sl-menu-item href="/settings">Settings</sl-menu-item>
      <sl-menu-item>Sign out</sl-menu-item>
    </sl-avatar-menu>
  `
};

export const CustomAccessibleName: Story = {
  args: {
    description: 'Use aria-label to override the localized accessible name of the menu trigger.'
  },
  render: ({ disabled }) => html`
    <sl-avatar-menu ?disabled=${disabled} aria-label="Open account settings">
      <sl-avatar slot="avatar" display-name="Alex Smith">alex@example.com</sl-avatar>
      <sl-menu-item href="/settings">Settings</sl-menu-item>
    </sl-avatar-menu>
  `
};
