import { faBell, faGrid2, faMagnifyingGlass } from '@fortawesome/pro-regular-svg-icons';
import '@sl-design-system/avatar/register.js';
import '@sl-design-system/button/register.js';
import { Icon } from '@sl-design-system/icon';
import '@sl-design-system/icon/register.js';
import '@sl-design-system/select/register.js';
import { type Meta, type StoryObj } from '@storybook/web-components-vite';
import { html } from 'lit';
import { type TopBar } from './top-bar.js';
import './register.js';

Icon.register(faBell, faGrid2, faMagnifyingGlass);

type Props = Pick<TopBar, 'navigationLabel'> & { description: string };
type Story = StoryObj<Props>;

const styles = html`
  <style>
    body {
      min-inline-size: 0;
    }

    .top-bar-example {
      inline-size: 100%;
    }

    .top-bar-example .logo,
    .top-bar-example .navigation-link {
      align-items: center;
      box-sizing: border-box;
      display: inline-flex;
      min-block-size: 44px;
      text-decoration: none;
    }

    .top-bar-example .logo {
      inline-size: 44px;
      justify-content: center;
    }

    .top-bar-example .logo span {
      align-items: center;
      background: var(--sl-color-background-primary-bold);
      border-radius: var(--sl-size-borderRadius-sm);
      color: var(--sl-color-foreground-primary-onBold);
      display: inline-flex;
      font-family: var(--sl-text-new-heading-md-fontFamily);
      font-size: var(--sl-text-new-heading-md-fontSize);
      line-height: var(--sl-text-new-heading-md-lineHeight);
      block-size: 36px;
      inline-size: 36px;
      justify-content: center;
    }

    .top-bar-example .navigation-link {
      color: var(--sl-color-foreground-plain);
      font-family: var(--sl-text-new-heading-sm-fontFamily);
      font-size: var(--sl-text-new-heading-sm-fontSize);
      line-height: var(--sl-text-new-heading-sm-lineHeight);
      padding-inline: var(--sl-space-new-lg);
      position: relative;
      white-space: nowrap;
    }

    .top-bar-example .navigation-link[aria-current='page'] {
      color: var(--sl-color-foreground-primary-bold);
    }

    .top-bar-example .navigation-link[aria-current='page']::after {
      background: currentColor;
      block-size: var(--sl-size-borderWidth-bold);
      border-start-start-radius: var(--sl-size-borderRadius-sm);
      border-start-end-radius: var(--sl-size-borderRadius-sm);
      content: '';
      inset-block-end: 0;
      inset-inline: var(--sl-space-new-lg);
      position: absolute;
    }

    .top-bar-example a:focus-visible {
      outline: var(--sl-size-borderWidth-focusRing) solid var(--sl-color-border-focused);
      outline-offset: calc(-1 * var(--sl-size-borderWidth-focusRing));
    }

    .top-bar-example .action,
    .top-bar-example .action::part(button) {
      min-block-size: 44px;
      min-inline-size: 44px;
    }

    .top-bar-example sl-select[slot='school-switcher'] {
      max-inline-size: 240px;
    }

    .top-bar-example sl-select[slot='school-switcher'] > sl-select-button {
      box-sizing: border-box;
      min-block-size: 44px;
    }

    .top-bar-example output {
      display: block;
      margin: var(--sl-space-new-lg);
    }
  </style>
`;

const showSlotClick = (event: Event, label: string): void => {
  const element = event.currentTarget as HTMLElement,
    output = element.closest('.top-bar-example')!.querySelector('output')!;

  if (element instanceof HTMLAnchorElement) {
    event.preventDefault();
  }

  output.textContent = `${label} clicked (element in the ${element.slot} slot).`;
};

const logo = html`
  <a
    @click=${(event: Event) => showSlotClick(event, 'Logo')}
    class="logo"
    slot="logo"
    href="#home"
    aria-label="Product home">
    <span>S</span>
  </a>
`;

const profile = html`
  <sl-button
    @click=${(event: Event) => showSlotClick(event, 'Profile')}
    class="action"
    slot="profile"
    aria-label="Account menu, Jules Vaughan"
    shape="pill">
    <sl-avatar display-name="Jules Vaughan" image-only size="sm"></sl-avatar>
    <sl-icon name="angle-down"></sl-icon>
  </sl-button>
`;

const renderExample = (navigationLabel?: string, longContent = false) => html`
  ${styles}
  <div class="top-bar-example">
    <sl-top-bar .navigationLabel=${navigationLabel}>
      <sl-button
        @click=${(event: Event) => showSlotClick(event, 'Menu')}
        class="action"
        slot="menu"
        aria-label="Open navigation"
        fill="ghost"
        shape="pill">
        <sl-icon name="far-grid-2"></sl-icon>
      </sl-button>
      ${logo}
      <a
        @click=${(event: Event) => showSlotClick(event, 'Classes')}
        class="navigation-link"
        slot="navigation"
        href="#classes"
        aria-current="page">
        ${longContent ? 'Classes and learning activities' : 'Classes'}
      </a>
      <a
        @click=${(event: Event) => showSlotClick(event, 'Materials')}
        class="navigation-link"
        slot="navigation"
        href="#materials">
        ${longContent ? 'Teaching materials and resources' : 'Materials'}
      </a>
      <sl-select
        @click=${(event: Event) => showSlotClick(event, 'School switcher')}
        slot="school-switcher"
        fill="ghost"
        aria-label="Switch school"
        value="northgate">
        <sl-option value="northgate">
          <sl-avatar
            display-name=${
              longContent
                ? 'Northgate Secondary School and Learning Community'
                : 'Northgate Secondary'
            }
            display-initials="NS"
            shape="square"
            size="sm"></sl-avatar>
        </sl-option>
        <sl-option value="riverside">
          <sl-avatar display-name="Riverside Institute" shape="square" size="sm"></sl-avatar>
        </sl-option>
      </sl-select>
      <sl-button
        @click=${(event: Event) => showSlotClick(event, 'Search')}
        class="action"
        slot="search"
        aria-label="Search"
        fill="ghost"
        shape="pill">
        <sl-icon name="far-magnifying-glass"></sl-icon>
      </sl-button>
      <sl-button
        @click=${(event: Event) => showSlotClick(event, 'Notifications')}
        class="action"
        slot="notifications"
        aria-label="Notifications"
        fill="ghost"
        shape="pill">
        <sl-icon name="far-bell"></sl-icon>
      </sl-button>
      ${profile}
    </sl-top-bar>
    <output aria-live="polite"></output>
  </div>
`;

export default {
  title: 'Navigation/Top bar',
  parameters: {
    layout: 'fullscreen'
  },
  decorators: [
    (story, { args: { description } }) => html`
      ${story()}
      <p style="margin: var(--sl-space-new-lg)">${description}</p>
    `
  ],
  argTypes: {
    description: { table: { disable: true } },
    navigationLabel: { control: 'text' }
  }
} satisfies Meta<Props>;

export const Basic: Story = {
  args: {
    description:
      'A shell-only example with colored placeholders for all seven named slots. Each block shows its slot name; the explanations above describe its purpose. Resize the viewport to explore the desktop and compact layouts.'
  },
  render: ({ navigationLabel }) => html`
    ${styles}
    <style>
      .top-bar-slots .placeholder {
        align-items: center;
        border-radius: var(--sl-size-borderRadius-sm);
        box-sizing: border-box;
        display: flex;
        font-size: 12px;
        justify-content: center;
        min-block-size: 36px;
        padding-inline: var(--sl-space-075);
        white-space: nowrap;
      }

      .top-bar-slots [slot='menu'] {
        background: var(--sl-color-background-accent-orange-subtle);
        color: var(--sl-color-foreground-accent-orange-bold);
      }

      .top-bar-slots [slot='logo'] {
        background: var(--sl-color-background-accent-blue-subtle);
        color: var(--sl-color-foreground-accent-blue-bold);
      }

      .top-bar-slots [slot='navigation'] {
        background: var(--sl-color-background-accent-green-subtle);
        color: var(--sl-color-foreground-accent-green-bold);
      }

      .top-bar-slots [slot='school-switcher'] {
        background: var(--sl-color-background-accent-purple-subtle);
        color: var(--sl-color-foreground-accent-purple-bold);
      }

      .top-bar-slots [slot='search'] {
        background: var(--sl-color-background-accent-yellow-subtle);
        color: var(--sl-color-foreground-accent-yellow-bold);
      }

      .top-bar-slots [slot='notifications'] {
        background: var(--sl-color-background-accent-red-subtle);
        color: var(--sl-color-foreground-accent-red-bold);
      }

      .top-bar-slots [slot='profile'] {
        background: var(--sl-color-background-neutral-subtle);
        color: var(--sl-color-foreground-neutral-bold);
      }

      .top-bar-slots .slot-explanation {
        padding: var(--sl-space-new-lg);
      }

      .top-bar-slots dt {
        font-weight: bold;
        margin-block-start: var(--sl-space-new-lg);
      }

      .top-bar-slots dd {
        margin: 0;
      }
    </style>
    <div class="top-bar-example top-bar-slots">
      <sl-top-bar .navigationLabel=${navigationLabel}>
        <div class="placeholder" slot="menu">menu</div>
        <div class="placeholder" slot="logo">logo</div>
        <div class="placeholder" slot="navigation">navigation</div>
        <div class="placeholder" slot="school-switcher">school-switcher</div>
        <div class="placeholder" slot="search">search</div>
        <div class="placeholder" slot="notifications">notifications</div>
        <div class="placeholder" slot="profile">profile</div>
      </sl-top-bar>
      <section class="slot-explanation">
        <h2>Top bar slots</h2>
        <p>
          Colored blocks show where your content goes. They are placeholders, not interactive
          controls. The shell provides layout and landmarks; your application supplies the content
          and its behavior. Empty slots do not reserve space.
        </p>
        <p>
          Each block is labeled with its exact slot name. Use the <code>slot</code> attribute to
          place your content, for example <code>slot="logo"</code> on your product logo.
        </p>
        <p>
          Resize the viewport to see the compact layout at 900px and below: the menu appears, while
          navigation and the school switcher are hidden.
        </p>
        <dl>
          <dt><code>slot="menu"</code></dt>
          <dd>A navigation trigger for mobile and tablet. Hidden on desktop.</dd>
          <dt><code>slot="logo"</code></dt>
          <dd>The product logo, optionally linked to the product home.</dd>
          <dt><code>slot="navigation"</code></dt>
          <dd>Desktop navigation links, inside the shell's named navigation landmark.</dd>
          <dt><code>slot="school-switcher"</code></dt>
          <dd>A school or organization selector. Hidden in the compact layout.</dd>
          <dt><code>slot="search"</code></dt>
          <dd>A control that opens your application's search.</dd>
          <dt><code>slot="notifications"</code></dt>
          <dd>A control for notifications or unread updates.</dd>
          <dt><code>slot="profile"</code></dt>
          <dd>An account trigger, avatar or profile menu.</dd>
        </dl>
      </section>
    </div>
  `
};

export const WithComponents: Story = {
  args: {
    description:
      'An example composed with navigation links, a ghost school select, icon buttons and a profile placeholder. Click the controls to see which slot they occupy. The application supplies their behavior; the top bar only manages layout and landmarks.'
  },
  render: ({ navigationLabel }) => renderExample(navigationLabel)
};

export const Mobile: Story = {
  args: {
    description:
      'The compact layout on a mobile viewport. The menu trigger is visible, while navigation links and the school switcher are hidden. Logo, search, notifications and profile remain visible. Click a control to show its slot.'
  },
  globals: { viewport: { value: 'mobile', isRotated: false } },
  render: ({ navigationLabel }) => renderExample(navigationLabel)
};

export const Tablet: Story = {
  args: {
    description:
      'Tablets use the same compact layout as mobile at viewport widths of 900px and below. Applications can provide navigation through the menu trigger and school switching through their profile menu; the shell does not move hidden content automatically.'
  },
  globals: { viewport: { value: 'tablet', isRotated: false } },
  render: ({ navigationLabel }) => renderExample(navigationLabel)
};

export const LongContent: Story = {
  args: {
    description:
      'Long navigation labels and a long school name demonstrate limited horizontal space. Navigation can scroll horizontally, and the school select constrains its label. At 900px and below, both slots are hidden in favor of the compact layout.'
  },
  render: ({ navigationLabel }) => renderExample(navigationLabel, true)
};
