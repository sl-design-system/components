import '@webcomponents/scoped-custom-element-registry/scoped-custom-element-registry.min.js';
import { configureLocalization } from '@lit/localize';
import { sourceLocale, targetLocales } from '@sl-design-system/locales';
import addonA11y from '@storybook/addon-a11y';
import addonDocs from '@storybook/addon-docs';
import addonVitest from '@storybook/addon-vitest';
import { definePreview } from '@storybook/web-components-vite';
import MockDate from 'mockdate';
import { type GlobalTypes } from 'storybook/internal/types';
import { type ViewportMap } from 'storybook/viewport';
import { themes, updateTheme } from './themes.js';

// Load the CSS Anchor Positioning polyfill if needed
if (!('anchorName' in document.documentElement.style)) {
  // oxlint-disable-next-line typescript/no-explicit-any, typescript/no-unsafe-member-access
  (window as any).ANCHOR_POSITIONING_POLYFILL_OPTIONS = {
    positionAreaContainingBlock: false
  };

  const { default: polyfill, patchAndPolyfillConstructedStylesheets } =
    await import('@oddbird/css-anchor-positioning/fn');

  patchAndPolyfillConstructedStylesheets();

  await polyfill();
}

// Load the polyfill for the Invoker API if needed
if (!('command' in HTMLButtonElement.prototype)) {
  const { apply } = await import('invokers-polyfill/fn');

  apply();
}

// Load the polyfill for closedby on <dialog> if needed; it checks for support itself, which a
// plain `in` check can't do for Safari 26.2 (it has the property but ignores the attribute)
{
  const { apply, isSupported } = await import('dialog-closedby-polyfill/fn');

  if (!isSupported()) {
    apply();
  }
}

// Load the polyfill for the scrollend event if needed
if (!('onscrollend' in window)) {
  // oxlint-disable-next-line typescript/no-explicit-any, typescript/no-unnecessary-type-assertion
  await import('@af-utils/scrollend-polyfill' as any);
}

// Load the polyfill for ariaNotify() if needed (e.g. Safari < 27)
if (!('ariaNotify' in document)) {
  await import('@github/arianotify-polyfill');
}

// Set a fixed date in non-development environments for consistent Storybook snapshots
if (!import.meta.env?.DEV) {
  MockDate.set('2025-06-01T00:00:00Z');
}

// Lazy-loading map for locale modules
const locales = {
  'es-ES': () => import('@sl-design-system/locales/es-ES.js'),
  it: () => import('@sl-design-system/locales/it.js'),
  nl: () => import('@sl-design-system/locales/nl.js'),
  pl: () => import('@sl-design-system/locales/pl.js')
} as const;

const { setLocale } = configureLocalization({
  sourceLocale,
  targetLocales,
  loadLocale: async locale => {
    const localeKey = locale as keyof typeof locales,
      loader = locales[localeKey];

    if (!loader) {
      console.warn(`Unsupported locale: ${locale}`);
      return { templates: {} };
    }
    return await loader();
  }
});

const customViewports: ViewportMap = {
  mobileSmall: {
    name: 'Mobile small',
    styles: {
      width: '320px',
      height: '480px'
    },
    type: 'mobile'
  },
  mobile: {
    name: 'Mobile',
    styles: {
      width: '375px',
      height: '667px'
    },
    type: 'mobile'
  },
  mobileLarge: {
    name: 'Mobile large',
    styles: {
      width: '425px',
      height: '750px'
    },
    type: 'mobile'
  },
  tablet: {
    name: 'Tablet',
    styles: {
      width: '768px',
      height: '1024px'
    },
    type: 'tablet'
  },
  desktop: {
    name: 'Desktop',
    styles: {
      width: '1280px',
      height: '800px'
    },
    type: 'desktop'
  }
};

/** The globals the decorators and loaders below read. */
interface Globals {
  density?: string;
  locale?: string;
  mode?: string;
  subtheme?: string;
  theme?: string;
  userGroup?: string;
  viewport?: { value?: string };
}

export default definePreview({
  addons: [addonA11y(), addonDocs(), addonVitest()],
  decorators: [
    (story, { globals }) => {
      const { locale: selectedLocale } = globals as Globals,
        locale = typeof selectedLocale === 'string' ? selectedLocale : sourceLocale,
        [language] = locale.split('-'),
        translationLocale =
          targetLocales.find(code => code === locale) ??
          targetLocales.find(code => code === language) ??
          sourceLocale;

      // Intl formatting uses the regional locale, even when messages share a language bundle.
      document.documentElement.lang = locale;
      void setLocale(translationLocale).catch(error => {
        console.error(`Failed to load Storybook translations for ${translationLocale}.`, error);
      });

      return story();
    },
    (story, { globals }) => {
      const { userGroup = 'poweruser' } = globals as Globals;

      document.querySelector('body')?.setAttribute('data-User-Group', userGroup);

      return story();
    },
    (story, { globals }) => {
      document.body.setAttribute('data-density', (globals as Globals).density ?? 'default');

      return story();
    },
    (story, { globals }) => {
      const { mode = 'light' } = globals as Globals;

      // If you remove this it takes the user preference from the system.
      document.documentElement.style.setProperty('--color-scheme', mode);

      return story();
    },
    (story, { globals }) => {
      const { theme = 'sanoma-learning', subtheme } = globals as Globals,
        body = document.body;

      body
        .getAttributeNames()
        .filter(name => name.endsWith('-subthemes'))
        .forEach(name => body.removeAttribute(name));

      if (subtheme && themes.find(({ id }) => id === theme)?.subthemes?.includes(subtheme)) {
        body.setAttribute(`data-${theme}-subthemes`, subtheme);
      }

      return story();
    },
    (story, { globals }) => {
      const { viewport } = globals as Globals;

      document.documentElement.setAttribute('data-Device', viewport?.value || 'desktop');
      return story();
    }
  ],
  loaders: [
    async ({ globals }) => {
      const { theme = 'sanoma-learning' } = globals as Globals;

      await updateTheme(theme);
    }
  ],
  initialGlobals: {
    backgrounds: { value: 'default' },
    theme: 'sanoma-learning',
    userGroup: 'poweruser',
    density: 'default',
    mode: 'light',
    locale: 'en-GB'
  },
  globalTypes: {
    theme: {
      name: 'Theme',
      toolbar: {
        dynamicTitle: true,
        icon: 'paintbrush',
        items: themes.map(({ id, name }) => ({ value: id, title: name }))
      }
    },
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
          { value: 'compact', title: 'Compact density' },
          { value: 'default', title: 'Default density' },
          { value: 'relaxed', title: 'Relaxed density' }
        ]
      }
    },
    mode: {
      name: 'Mode',
      description: 'Color mode',
      toolbar: {
        dynamicTitle: true,
        icon: 'mirror',
        items: [
          { value: 'light', icon: 'sun', title: 'Light mode' },
          { value: 'dark', icon: 'moon', title: 'Dark mode' }
        ]
      }
    },
    // No toolbar here: the subtheme selector is rendered by manager.ts, only for themes with subthemes
    subtheme: {
      name: 'Subtheme',
      description: 'Subtheme of the current theme',
      // Read by manager.ts, so the manager doesn't have to import (and bundle) themes.ts
      subthemes: Object.fromEntries(
        themes
          .filter(({ subthemes }) => subthemes?.length)
          .map(({ id, subthemes }) => [id, subthemes])
      )
    } as GlobalTypes[string],
    locale: {
      name: 'Locale',
      description: 'Internationalization locale',
      toolbar: {
        dynamicTitle: true,
        icon: 'globe',
        items: [
          { value: 'de', right: '🇩🇪', title: 'Deutsch' },
          { value: 'en-GB', right: '🇬🇧', title: 'English (UK)' },
          { value: 'es-ES', right: '🇪🇸', title: 'Español' },
          { value: 'fr', right: '🇫🇷', title: 'Français' },
          { value: 'it', right: '🇮🇹', title: 'Italiano' },
          { value: 'nl', right: '🇳🇱', title: 'Nederlands' },
          { value: 'nl-BE', right: '🇧🇪', title: 'Nederlands (België)' },
          { value: 'no', right: '🇳🇴', title: 'Norsk' },
          { value: 'pl', right: '🇵🇱', title: 'Polski' },
          { value: 'fi', right: '🇫🇮', title: 'Suomi' },
          { value: 'sv', right: '🇸🇪', title: 'Svenska' }
        ]
      }
    }
  },
  parameters: {
    backgrounds: {
      options: {
        default: { name: 'Default', value: 'var(--sl-elevation-surface-base-default)' },
        raised: { name: 'Raised', value: 'var(--sl-elevation-surface-raised-default)' },
        raisedAlternative: {
          name: 'Raised alternative',
          value: 'var(--sl-elevation-surface-raised-alternative)'
        },
        raisedSunken: { name: 'Raised sunken', value: 'var(--sl-elevation-surface-raised-sunken)' },
        inverted: { name: 'Inverted', value: 'var(--sl-color-palette-grey-900)' }
      }
    },
    viewport: {
      options: customViewports
    },
    a11y: {
      config: {
        rules: [
          {
            id: 'aria-valid-attr-value',
            selector: '*:not([aria-controls][aria-haspopup])'
          },
          {
            id: 'color-contrast',
            selector: '*:not([aria-disabled="true"], [disabled])'
          }
        ]
      },
      options: {
        preload: false
      }
    }
  }
});
