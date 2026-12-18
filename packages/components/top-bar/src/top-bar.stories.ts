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

type Props = Pick<TopBar, 'navigationLabel'> & { description?: string };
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

    .top-bar-example .navigation-link:focus-visible {
      outline-offset: var(--sl-size-outlineOffset-default);
    }

    .top-bar-example .action,
    .top-bar-example .action::part(button) {
      min-block-size: 44px;
      min-inline-size: 44px;
    }

    .top-bar-example sl-select[slot='school-selector'] {
      max-inline-size: 240px;
    }

    .top-bar-example sl-select[slot='school-selector'] > sl-select-button {
      box-sizing: border-box;
      min-block-size: 44px;
    }

    .top-bar-example output {
      display: block;
      margin: var(--sl-space-new-lg);
    }

    .top-bar-example sl-top-bar:state(compact) .action,
    .top-bar-example sl-top-bar:state(compact) .action::part(button) {
      block-size: 44px;
      box-sizing: border-box;
      inline-size: 44px;
    }

    .top-bar-example sl-top-bar:state(compact) .action:is([slot='search'], [slot='profile']),
    .top-bar-example
      sl-top-bar:state(compact)
      .action:is([slot='search'], [slot='profile'])::part(button) {
      block-size: 36px;
      min-block-size: 36px;
    }

    .top-bar-example sl-top-bar:state(compact) .action[slot='search'],
    .top-bar-example sl-top-bar:state(compact) .action[slot='search']::part(button) {
      inline-size: 36px;
      min-inline-size: 36px;
    }

    .top-bar-example sl-top-bar:state(compact) .action[slot='profile'],
    .top-bar-example sl-top-bar:state(compact) .action[slot='profile']::part(button) {
      inline-size: 72px;
    }

    .top-bar-example sl-top-bar:state(compact) .action[slot='profile']::part(button) {
      padding: 0 2px;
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

const renderExample = (
  navigationLabel?: string,
  description?: string,
  longContent = false,
  scrolling = false
) => html`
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
        @click=${(event: Event) => showSlotClick(event, 'School selector')}
        slot="school-selector"
        fill="ghost"
        aria-label="Select school"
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
    ${description ? html`<p style="margin: var(--sl-space-new-lg)">${description}</p>` : ''}
    <output aria-live="polite"></output>
    ${
      scrolling
        ? html`
            <main style="padding: var(--sl-space-new-lg)">
              <h1>Scroll the page</h1>
              <p>
                The top bar stays at the top. In the compact layout, it becomes smaller after
                scrolling. Scroll back to the top to restore its full height.
              </p>
              ${Array.from(
                { length: 16 },
                (_, index) => html`
                  <section style="min-block-size: 160px">
                    <h2>Section ${index + 1}</h2>
                    <p>
                      This is sample page content. Keep scrolling to see the sticky top bar, or use
                      its buttons while reading the page.
                    </p>
                  </section>
                `
              )}
            </main>
          `
        : ''
    }
  </div>
`;

export default {
  title: 'Navigation/Top bar',
  parameters: {
    layout: 'fullscreen'
  },
  argTypes: {
    description: { table: { disable: true } },
    navigationLabel: { control: 'text' }
  }
} satisfies Meta<Props>;

export const Basic: Story = {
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

      .top-bar-slots [slot='school-selector'] {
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
        <div class="placeholder" slot="school-selector">school-selector</div>
        <div class="placeholder" slot="search">search</div>
        <div class="placeholder" slot="notifications">notifications</div>
        <div class="placeholder" slot="profile">profile</div>
      </sl-top-bar>
      <section class="slot-explanation">
        <h2>Top bar slots</h2>
        <p>
          Colored blocks show the slot names. Add your own content using the
          <code>slot</code> attribute, for example <code>slot="logo"</code>. Empty slots take up no
          space.
        </p>
        <p>
          When the content no longer fits, the menu appears and navigation and the school selector
          are hidden. Resize the window to see the change.
        </p>
        <dl>
          <dt><code>slot="menu"</code></dt>
          <dd>Menu button when the content does not fit.</dd>
          <dt><code>slot="logo"</code></dt>
          <dd>Application logo.</dd>
          <dt><code>slot="navigation"</code></dt>
          <dd>Navigation links for desktop.</dd>
          <dt><code>slot="school-selector"</code></dt>
          <dd>School selector for desktop.</dd>
          <dt><code>slot="search"</code></dt>
          <dd>Search button.</dd>
          <dt><code>slot="notifications"</code></dt>
          <dd>Notifications button.</dd>
          <dt><code>slot="profile"</code></dt>
          <dd>Account button (avatar or profile menu).</dd>
        </dl>
      </section>
    </div>
  `
};

export const WithComponents: Story = {
  args: {
    description:
      'This example uses links, a school select and buttons inside the top bar. Click an element to see its slot name. Your application decides what these elements do.'
  },
  render: ({ navigationLabel, description }) => renderExample(navigationLabel, description)
};

export const Responsive: Story = {
  args: {
    description:
      'Drag the bottom-right corner of this box to resize it. The menu replaces navigation and the school selector only when the desktop content no longer fits. Widen the box to show them again.'
  },
  render: ({ navigationLabel, description }) => html`
    <div
      style="inline-size: 100%; max-inline-size: 100%; min-inline-size: 320px; overflow: auto; resize: horizontal">
      ${renderExample(navigationLabel, description)}
    </div>
  `
};

export const Mobile: Story = {
  args: {
    description:
      'In this narrow viewport, the content does not fit, so the menu replaces navigation links and the school selector. The logo, search, notifications and profile remain visible. Click an element to see its slot name.'
  },
  globals: { viewport: { value: 'mobile', isRotated: false } },
  render: ({ navigationLabel, description }) => renderExample(navigationLabel, description)
};

export const Tablet: Story = {
  args: {
    description:
      'The bar keeps the desktop layout while all content fits. If it runs out of space, it shows the menu instead of navigation links and the school selector. Resize the window to see the change.'
  },
  globals: { viewport: { value: 'tablet', isRotated: false } },
  render: ({ navigationLabel, description }) => renderExample(navigationLabel, description)
};

export const Scrolling: Story = {
  args: {
    description:
      'Scroll down to see the sticky top bar. In the compact layout, its height changes from 72px to 64px. When all desktop content fits, it stays 72px high.'
  },
  globals: { viewport: { value: 'mobile', isRotated: false } },
  render: ({ navigationLabel, description }) =>
    renderExample(navigationLabel, description, false, true)
};

export const ScrollingInContainer: Story = {
  args: {
    description:
      'Scroll inside this box to see the sticky top bar. When there is not enough room for all content, the bar uses the compact layout and becomes smaller after scrolling.'
  },
  render: ({ navigationLabel, description }) => html`
    <div style="block-size: 400px; overflow-y: auto">
      ${renderExample(navigationLabel, description, false, true)}
    </div>
  `
};
