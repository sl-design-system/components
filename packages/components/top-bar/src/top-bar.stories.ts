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

    .top-bar-example .identity,
    .top-bar-example .utilities {
      align-items: center;
      display: inline-flex;
      gap: var(--sl-space-new-md);
    }

    .top-bar-example .navigation-menu {
      display: none;
    }

    .top-bar-example sl-top-bar:state(compact) .navigation-menu {
      display: inline-flex;
    }

    .top-bar-example sl-top-bar:state(compact) .navigation-link {
      display: none;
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

    .top-bar-example .school-selector {
      max-inline-size: 240px;
    }

    .top-bar-example .school-selector:has(~ .search, ~ .notifications) {
      margin-inline-end: var(--sl-space-new-md);
    }

    .top-bar-example .profile {
      margin-inline-start: var(--sl-space-new-md);
    }

    .top-bar-example sl-top-bar:state(compact) .school-selector {
      display: none;
    }

    .top-bar-example sl-top-bar:state(compact) .profile {
      margin-inline-start: 0;
    }

    .top-bar-example sl-select.school-selector > sl-select-button {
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

    .top-bar-example sl-top-bar:state(compact) .action:is(.search, .profile),
    .top-bar-example sl-top-bar:state(compact) .action:is(.search, .profile)::part(button) {
      block-size: 36px;
      min-block-size: 36px;
    }

    .top-bar-example sl-top-bar:state(compact) .action.search,
    .top-bar-example sl-top-bar:state(compact) .action.search::part(button) {
      inline-size: 36px;
      min-inline-size: 36px;
    }

    .top-bar-example sl-top-bar:state(compact) .action.profile,
    .top-bar-example sl-top-bar:state(compact) .action.profile::part(button) {
      inline-size: 72px;
    }

    .top-bar-example sl-top-bar:state(compact) .action.profile::part(button) {
      padding: 0 2px;
    }

    .top-bar-example sl-top-bar:state(compact) .action:is(.search, .profile)::part(button) {
      position: relative;
    }

    /* Extend the native button's hit area without changing its visible size. */
    .top-bar-example sl-top-bar:state(compact) .action:is(.search, .profile)::part(button)::after {
      content: '';
      inset: calc(-1 * (var(--sl-space-new-xs) + var(--sl-size-borderWidth-action)));
      position: absolute;
    }

    .top-bar-example sl-top-bar:state(compact) .action.profile::part(button)::after {
      inset-inline: calc(-1 * var(--sl-size-borderWidth-action));
    }
  </style>
`;

const showSlotClick = (event: Event, label: string): void => {
  const element = event.currentTarget as HTMLElement,
    output = element.closest('.top-bar-example')!.querySelector('output')!;

  if (element instanceof HTMLAnchorElement) {
    event.preventDefault();
  }

  output.textContent = `${label} clicked (element in the ${element.closest('[slot]')?.getAttribute('slot')} slot).`;
};

const logo = html`
  <a
    @click=${(event: Event) => showSlotClick(event, 'Logo')}
    class="logo"
    href="#home"
    aria-label="Product home">
    <span>S</span>
  </a>
`;

const profile = html`
  <sl-button
    @click=${(event: Event) => showSlotClick(event, 'Profile')}
    class="action profile"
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
      <div class="identity" slot="identity">${logo}</div>
      <sl-button
        @click=${(event: Event) => showSlotClick(event, 'Menu')}
        class="action navigation-menu"
        slot="navigation"
        aria-label="Open navigation"
        fill="ghost"
        shape="pill">
        <sl-icon name="far-grid-2"></sl-icon>
      </sl-button>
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
      <div class="utilities" slot="utilities">
        <sl-select
          @click=${(event: Event) => showSlotClick(event, 'School selector')}
          class="school-selector"
          aria-label="Select school"
          fill="ghost"
          shape="pill"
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
          class="action search"
          aria-label="Search"
          fill="ghost"
          shape="pill">
          <sl-icon name="far-magnifying-glass"></sl-icon>
        </sl-button>
        <sl-button
          @click=${(event: Event) => showSlotClick(event, 'Notifications')}
          class="action notifications"
          aria-label="Notifications"
          fill="ghost"
          shape="pill">
          <sl-icon name="far-bell"></sl-icon>
        </sl-button>
        ${profile}
      </div>
    </sl-top-bar>
    ${description ? html`<p style="margin: var(--sl-space-new-lg)">${description}</p>` : ''}
    <output aria-live="polite"></output>
    ${
      scrolling
        ? html`
            <main style="padding: var(--sl-space-new-lg)">
              <h1>Scroll the page</h1>
              <p>
                The top bar stays at the top. When desktop content does not fit, the compact bar
                becomes smaller after scrolling. Scroll back to the top to restore its full height.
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
      .top-bar-slots {
        container-type: inline-size;
      }

      .top-bar-slots .placeholder {
        align-items: center;
        border-radius: var(--sl-size-borderRadius-sm);
        box-sizing: border-box;
        font-size: 12px;
        justify-content: center;
        min-block-size: 36px;
        padding-inline: var(--sl-space-075);
        white-space: nowrap;
      }

      .top-bar-slots .placeholder:not(.navigation-menu) {
        display: flex;
      }

      .top-bar-slots sl-top-bar:state(compact) .placeholder {
        padding-inline: 0;
      }

      .top-bar-slots
        sl-top-bar:state(compact)
        :is(.placeholder, [slot='identity'], [slot='navigation'], [slot='utilities']) {
        font-size: 10px;
      }

      @container (max-width: 360px) {
        .top-bar-slots sl-top-bar:state(compact) :is(.identity, .navigation) {
          gap: var(--sl-space-new-2xs);
        }

        .top-bar-slots sl-top-bar:state(compact) .utilities {
          display: grid;
          gap: 0 var(--sl-space-new-md);
          grid-template-columns: repeat(3, max-content);
        }

        .top-bar-slots sl-top-bar:state(compact) .utilities .placeholder {
          grid-row: 1;
          min-block-size: 24px;
        }

        .top-bar-slots sl-top-bar:state(compact) .utilities span {
          grid-column: 1 / -1;
          grid-row: 2;
          line-height: 12px;
        }
      }

      .top-bar-slots .navigation-menu {
        background: var(--sl-color-background-accent-orange-subtle);
        color: var(--sl-color-foreground-accent-orange-bold);
      }

      .top-bar-slots .identity-logo {
        background: var(--sl-color-background-accent-blue-subtle);
        color: var(--sl-color-foreground-accent-blue-bold);
      }

      .top-bar-slots :is([slot='identity'], [slot='navigation'], [slot='utilities']) {
        align-items: center;
        display: inline-flex;
        font-size: 12px;
        gap: var(--sl-space-new-md);
        outline: 1px dashed var(--sl-color-border-neutral-bold);
        outline-offset: 2px;
        white-space: nowrap;
      }

      .top-bar-slots .navigation-links {
        background: var(--sl-color-background-accent-green-subtle);
        color: var(--sl-color-foreground-accent-green-bold);
      }

      .top-bar-slots .school-selector {
        background: var(--sl-color-background-accent-purple-subtle);
        color: var(--sl-color-foreground-accent-purple-bold);
      }

      .top-bar-slots .school-selector:has(~ .search, ~ .notifications),
      .top-bar-slots .profile {
        margin-inline: 0;
      }

      .top-bar-slots .search {
        background: var(--sl-color-background-accent-yellow-subtle);
        color: var(--sl-color-foreground-accent-yellow-bold);
      }

      .top-bar-slots .notifications {
        background: var(--sl-color-background-accent-red-subtle);
        color: var(--sl-color-foreground-accent-red-bold);
      }

      .top-bar-slots .profile {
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
        <div class="identity" slot="identity">
          <div class="placeholder identity-logo">logo</div>
          <span>identity</span>
        </div>
        <div class="navigation" slot="navigation">
          <div class="placeholder navigation-menu">menu</div>
          <div class="placeholder navigation-link navigation-links">links</div>
          <span>navigation</span>
        </div>
        <div class="utilities" slot="utilities">
          <div class="placeholder school-selector">school-selector</div>
          <div class="placeholder search">search</div>
          <div class="placeholder notifications">notification</div>
          <div class="placeholder profile">profile</div>
          <span>utilities</span>
        </div>
      </sl-top-bar>
      <section class="slot-explanation">
        <h2>Top bar slots</h2>
        <p>
          Dashed outlines mark the example containers assigned to the three slots, not necessarily
          the full space available to each slot. The colored blocks represent example content, not
          separate slots. Add your own content using the <code>slot</code> attribute, for example
          <code>slot="identity"</code>. Empty slots take up no space.
        </p>
        <p>
          When the desktop content no longer fits, the bar enters its compact state and navigation
          moves before identity. This example uses that state to show a menu placeholder instead of
          links and hide the school selector. Resize the window to see the change.
        </p>
        <p>The application controls the contents of each slot and their responsive behavior.</p>
        <dl>
          <dt><code>slot="identity"</code></dt>
          <dd>Identity content, such as an application logo.</dd>
          <dt><code>slot="navigation"</code></dt>
          <dd>Navigation content, such as desktop links or a compact menu.</dd>
          <dt><code>slot="utilities"</code></dt>
          <dd>Utility content, such as a school selector, search, notifications and profile.</dd>
        </dl>
      </section>
    </div>
  `
};

export const WithComponents: Story = {
  args: {
    description:
      'This example uses links, a school select and buttons inside the top bar. When desktop content does not fit, its styles show a menu button instead of links and hide the school selector. Click an element to see its slot name; the menu button is a placeholder, not a working menu.'
  },
  render: ({ navigationLabel, description }) => renderExample(navigationLabel, description)
};

export const Mobile: Story = {
  args: {
    description:
      'When desktop content does not fit, this example shows a menu button instead of navigation links and hides the school selector. The logo, search, notifications and profile remain visible. Resize the viewport to see the desktop layout when the content fits.'
  },
  globals: { viewport: { value: 'mobile', isRotated: false } },
  render: ({ navigationLabel, description }) => renderExample(navigationLabel, description)
};

export const Scrolling: Story = {
  args: {
    description:
      'Scroll down to see the sticky top bar. When desktop content does not fit, the compact bar changes from 56px to 48px high and returns to 56px at the top. When desktop content fits, it stays 64px high.'
  },
  render: ({ navigationLabel, description }) =>
    renderExample(navigationLabel, description, false, true)
};
