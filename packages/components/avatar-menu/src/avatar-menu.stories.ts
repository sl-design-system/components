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

const showActionFeedback = (event: Event): void => {
  const action = event
    .composedPath()
    .find(
      element => element instanceof HTMLElement && element.matches('sl-menu-item[data-feedback]')
    );

  if (action instanceof HTMLElement && event.currentTarget instanceof HTMLElement) {
    event.currentTarget.querySelector('[role="status"]')!.textContent =
      action.getAttribute('data-feedback');
  }
};

export default {
  title: 'Actions/Avatar menu',
  args: { disabled: false },
  argTypes: { description: { table: { disable: true } }, disabled: { control: 'boolean' } },
  decorators: [
    (story, { args }) => html`
      <style>
        .avatar-menu-story-status {
          align-self: start;
          justify-self: center;
          margin: 1rem 0 0;
        }
      </style>
      <div
        style="box-sizing: border-box; display: grid; grid-template-rows: 1fr auto 1fr; min-block-size: 100vh; padding: 1rem;"
        @click=${showActionFeedback}>
        <p style="align-self: start; margin: 0">${args.description}</p>
        <div style="display: flex; justify-self: center">${story()}</div>
        <p class="avatar-menu-story-status" role="status"></p>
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
          <sl-menu-item data-feedback="Example: English selected.">English</sl-menu-item>
          <sl-menu-item data-feedback="Example: Dutch selected.">Dutch</sl-menu-item>
        </sl-menu>
      </sl-menu-item>
      <sl-menu-item data-feedback="Example: Contact selected."
        ><sl-icon name="far-comments"></sl-icon>Contact</sl-menu-item
      >
      <hr />
      <sl-menu-item data-feedback="Example: You have been logged out."
        ><sl-icon name="far-arrow-right-from-bracket"></sl-icon>Log out</sl-menu-item
      >
    </sl-avatar-menu>
  `
} satisfies Meta<Props>;

export const Basic: Story = {
  args: {
    description:
      'An avatar menu (account menu) with a profile link, navigation links, actions and a submenu. Links use example paths; actions show example feedback.'
  }
};

export const Disabled: Story = {
  args: {
    description: 'A disabled avatar menu cannot be opened.',
    disabled: true
  }
};

export const DisabledMenuItem: Story = {
  args: {
    description: 'Individual menu items can be disabled while the avatar menu remains available.'
  },
  render: ({ disabled }) => html`
    <sl-avatar-menu ?disabled=${disabled}>
      <sl-avatar slot="avatar" display-name="Morgan Lee" color="purple">Teacher</sl-avatar>
      <sl-menu-item aria-disabled="true">
        <sl-icon name="far-school"></sl-icon>Administration
      </sl-menu-item>
      <sl-menu-item data-feedback="Example: Settings selected.">
        <sl-icon name="far-gear"></sl-icon>Settings
      </sl-menu-item>
      <hr />
      <sl-menu-item data-feedback="Example: You have been signed out.">
        <sl-icon name="far-arrow-right-from-bracket"></sl-icon>Sign out
      </sl-menu-item>
    </sl-avatar-menu>
  `
};

export const Overflow: Story = {
  args: {
    description: 'An avatar menu with a long name, email address and menu item labels.'
  },
  render: ({ disabled }) => html`
    <sl-avatar-menu ?disabled=${disabled}>
      <sl-avatar
        slot="avatar"
        color="blue"
        display-name="Alexandria Catherine Montgomery-Wellington">
        alexandria.montgomery-wellington@example.school
      </sl-avatar>
      <sl-menu-item data-feedback="Example: School selection opened.">
        <sl-icon name="far-school"></sl-icon>Switch school or learning organisation
      </sl-menu-item>
      <sl-menu-item data-feedback="Example: Notification preferences opened.">
        <sl-icon name="far-gear"></sl-icon>Manage notifications and email preferences
      </sl-menu-item>
      <sl-menu-item data-feedback="Example: Language preferences opened.">
        <sl-icon name="far-globe"></sl-icon>Change language and accessibility preferences
      </sl-menu-item>
      <hr />
      <sl-menu-item data-feedback="Example: You have been signed out.">
        <sl-icon name="far-arrow-right-from-bracket"></sl-icon>Sign out
      </sl-menu-item>
    </sl-avatar-menu>
  `
};

export const StaticIdentity: Story = {
  args: {
    description: 'An avatar without an href displays the identity without a profile link.'
  },
  render: ({ disabled }) => html`
    <sl-avatar-menu ?disabled=${disabled}>
      <sl-avatar slot="avatar" display-name="Morgan Lee" color="purple">Teacher</sl-avatar>
      <sl-menu-item href="/settings">Settings</sl-menu-item>
      <sl-menu-item data-feedback="Example: You have been signed out.">Sign out</sl-menu-item>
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
      <sl-menu-item data-feedback="Example: You have been signed out.">Sign out</sl-menu-item>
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
      <sl-menu-item data-feedback="Example: You have been signed out.">Sign out</sl-menu-item>
    </sl-avatar-menu>
  `
};
