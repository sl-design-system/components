import '@webcomponents/scoped-custom-element-registry/scoped-custom-element-registry.min.js';
// Polyfills `ariaNotify()` in browsers that don't support it yet (e.g. Safari < 27)
import '@github/arianotify-polyfill';
import { configureLocalization } from '@lit/localize';
import { sourceLocale, targetLocales } from '@sl-design-system/locales';
import { Preview } from '@storybook/angular-vite';
import { INITIAL_VIEWPORTS } from 'storybook/viewport';
import { themes, updateTheme } from '../../../.storybook/themes';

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

const nextFrame = async (): Promise<void> => {
  await new Promise(resolve => requestAnimationFrame(resolve));
};

const preview: Preview = {
  decorators: [
    (story, { globals: { locale = sourceLocale } }) => {
      document.documentElement.lang = locale as string;

      // Try and set the @lit/localize locale; ignore failures since the locale
      // can still be valid for components that use the Intl APIs. setLocale
      // throws synchronously on an unknown locale, so catch that as well.
      try {
        void setLocale(locale as string).catch(() => {
          // empty
        });
      } catch {
        console.warn(`Could not set the @lit/localize locale to "${locale as string}"`);
      }

      return story();
    }
  ],
  loaders: [
    async ({ globals: { mode = 'light', theme = 'sanoma-learning' } }) => {
      document.documentElement.style.setProperty('--color-scheme', mode);
      await updateTheme(theme);
      await nextFrame();
      await nextFrame();
    }
  ],
  globalTypes: {
    theme: {
      name: 'Theme',
      defaultValue: 'sanoma-learning',
      toolbar: {
        dynamicTitle: true,
        icon: 'paintbrush',
        items: themes.map(({ id, name }) => ({ value: id, title: name }))
      }
    },
    mode: {
      name: 'Mode',
      description: 'Color mode',
      defaultValue: 'light',
      toolbar: {
        dynamicTitle: true,
        icon: 'mirror',
        items: [
          { value: 'light', icon: 'sun', title: 'Light mode' },
          { value: 'dark', icon: 'moon', title: 'Dark mode' }
        ]
      }
    },
    locale: {
      name: 'Locale',
      description: 'Internationalization locale',
      defaultValue: 'en',
      toolbar: {
        icon: 'globe',
        items: [
          { value: 'en', right: '🇺🇸', title: 'English' },
          { value: 'es-ES', right: '🇪🇸', title: 'Español' },
          { value: 'it', right: '🇮🇹', title: 'Italiano' },
          { value: 'nl', right: '🇳🇱', title: 'Nederlands' },
          { value: 'pl', right: '🇵🇱', title: 'Polski' }
        ]
      }
    }
  },
  parameters: {
    options: {
      storySort: {
        method: 'alphabetical'
      }
    },
    viewport: {
      options: INITIAL_VIEWPORTS
    }
  }
};

export default preview;
