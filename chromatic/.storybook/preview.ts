/// <reference types="vite/client" />
import { withThemeFromJSXProvider } from '@storybook/addon-themes';
import { type Preview } from '@storybook/web-components';
import '@webcomponents/scoped-custom-element-registry/scoped-custom-element-registry.min.js';
import { html } from 'lit';
import { type Mode, themes, updateTheme } from '../../.storybook/themes';
import MockDate from 'mockdate';
import { type GlobalTypes } from 'storybook/internal/types';

// Id's of components that only need to be rendered once, not in all mock states.
const singleState = [
  'all--badge',
  'all--calendar',
  'all--card',
  'all--dialog',
  'all--icon',
  'all--inline-message',
  'all--message-dialog',
  'all--month-view',
  'all--popover',
  'all--select-day',
  'all--select-month',
  'all--select-year',
  'all--skeleton',
  'all--spinner',
  'all--tooltip',
  'all-user-groups--typography',
  'all-user-groups--all-form',
  'all-user-groups--actions-and-navigation',
  'all-user-groups--content-layout'
];

if (!import.meta.env?.DEV) {
  MockDate.set('2025-06-01T00:00:00Z');
}

const preview: Preview = {
  decorators: [
    (story, data) => {
      return html`
        <style>
          h1:not(:first-of-type) {
            margin-top: 40px;
            border-top: 1px solid currentColor;
            padding-top: 24px;
          }

          #root-inner {
            max-width: 1280px;
            padding: 16px;
          }
        </style>
        ${
          singleState.includes(data.id) || data.title.startsWith('Tokens/')
            ? story()
            : html`<h1>State: Default <small>(including "disabled")</small></h1>
                ${story()}
                <h1>State: Hover</h1>
                <div class="sb-fake-hover">${story()}</div>
                <h1>State: Active</h1>
                <div class="sb-fake-active">${story()}</div>
                <h1>State: Focus</h1>
                <div class="sb-fake-focus-visible">${story()}</div> `
        }
      `;
    },
    story => {
      withThemeFromJSXProvider({
        themes: Object.fromEntries(themes.map(t => [t.id, t])),
        defaultTheme: 'sanoma-learning'
      });

      return story();
    },
    (story, { globals: { userGroup = 'poweruser' } }) => {
      document.querySelector('body')?.setAttribute('data-User-Group', userGroup);

      return story();
    },
    (story, { globals }) => {
      document.body.setAttribute(
        'data-density',
        (globals.density as string | undefined) ?? 'default'
      );

      return story();
    },
    (story, { globals }) => {
      const { theme = 'sanoma-learning', subtheme } = globals as {
          theme?: string;
          subtheme?: string;
        },
        body = document.body;

      body
        .getAttributeNames()
        .filter(name => name.endsWith('-subthemes'))
        .forEach(name => body.removeAttribute(name));

      if (subtheme && themes.find(({ id }) => id === theme)?.subthemes?.includes(subtheme)) {
        body.setAttribute(`data-${theme}-subthemes`, subtheme);
      }

      return story();
    }
  ],
  loaders: [
    async ({ globals: { theme = 'sanoma-learning' } }) => {
      await updateTheme(theme || 'sanoma-learning');
    }
  ],
  initialGlobals: {
    userGroup: 'poweruser',
    density: 'default'
  },
  globalTypes: {
    subtheme: {
      name: 'Subtheme',
      description: 'Subtheme of the current theme',
      subthemes: Object.fromEntries(
        themes
          .filter(({ subthemes }) => subthemes?.length)
          .map(({ id, subthemes }) => [id, subthemes])
      )
    } as GlobalTypes[string],
    userGroup: {
      name: 'Target Group',
      toolbar: {
        dynamicTitle: true,
        icon: 'users',
        items: [
          { value: 'early', title: 'Early (Draft)' },
          { value: 'developing', title: 'Developing (Draft)' },
          { value: 'advanced', title: 'Advanced (Draft)' },
          { value: 'poweruser', title: 'Poweruser' }
        ]
      }
    },
    density: {
      name: 'Density',
      toolbar: {
        dynamicTitle: true,
        icon: 'menu',
        items: [
          { value: 'compact', title: 'Compact' },
          { value: 'default', title: 'Default' },
          { value: 'relaxed', title: 'Relaxed' }
        ]
      }
    }
  },
  parameters: {
    pseudo: {
      hover: '.sb-fake-hover *',
      active: '.sb-fake-active *',
      focusVisible: '.sb-fake-focus-visible *'
    },
    a11y: {
      options: {
        preload: false
      }
    }
  }
};

export default preview;
