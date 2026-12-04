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

type Props = Pick<AvatarMenu, 'disabled'>;
type Story = StoryObj<Props>;

export default {
  title: 'Actions/Avatar menu',
  args: { disabled: false },
  argTypes: { disabled: { control: 'boolean' } },
  parameters: { layout: 'centered' },
  render: ({ disabled }) => html`
    <sl-avatar-menu ?disabled=${disabled}>
      <sl-avatar slot="avatar" color="blue" display-name="Name Surname" href="#profile">
        name@school.com
      </sl-avatar>
      <sl-menu-item href="#administration"
        ><sl-icon name="far-school"></sl-icon>Administration</sl-menu-item
      >
      <sl-menu-item href="#settings"><sl-icon name="far-gear"></sl-icon>Settings</sl-menu-item>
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

export const Basic: Story = {};

export const Disabled: Story = { args: { disabled: true } };

export const StaticIdentity: Story = {
  render: ({ disabled }) => html`
    <sl-avatar-menu ?disabled=${disabled}>
      <sl-avatar slot="avatar" display-name="Morgan Lee" color="purple">Teacher</sl-avatar>
      <sl-menu-item href="#settings">Settings</sl-menu-item>
      <sl-menu-item>Sign out</sl-menu-item>
    </sl-avatar-menu>
  `
};

export const CustomFallback: Story = {
  render: ({ disabled }) => html`
    <sl-avatar-menu ?disabled=${disabled}>
      <sl-avatar slot="avatar" display-name="Morgan Lee" href="#profile">
        <span slot="fallback">ML</span>
        morgan@example.com
      </sl-avatar>
      <sl-menu-item href="#settings">Settings</sl-menu-item>
      <hr />
      <sl-menu-item>Sign out</sl-menu-item>
    </sl-avatar-menu>
  `
};

export const Picture: Story = {
  render: ({ disabled }) => html`
    <sl-avatar-menu ?disabled=${disabled}>
      <sl-avatar
        slot="avatar"
        display-name="Alex Smith"
        href="#profile"
        picture-url="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' fill='%238db5ea'/%3E%3Ccircle cx='32' cy='24' r='12' fill='%23fff'/%3E%3Cpath d='M10 64c0-15 10-24 22-24s22 9 22 24' fill='%23fff'/%3E%3C/svg%3E">
        alex@example.com
      </sl-avatar>
      <sl-menu-item href="#settings">Settings</sl-menu-item>
      <sl-menu-item>Sign out</sl-menu-item>
    </sl-avatar-menu>
  `
};

export const CustomAccessibleName: Story = {
  render: ({ disabled }) => html`
    <sl-avatar-menu ?disabled=${disabled} aria-label="Open account settings">
      <sl-avatar slot="avatar" display-name="Alex Smith">alex@example.com</sl-avatar>
      <sl-menu-item href="#settings">Settings</sl-menu-item>
    </sl-avatar-menu>
  `
};
