import { argv } from 'node:process';
import { fileURLToPath } from 'node:url';
import { importCssSheet } from '@sl-design-system/rolldown-plugin-css-sheet';
import { type StorybookConfig } from '@storybook/web-components-vite';
import { injectComponentMetadata } from './helpers.ts';

const devMode = !argv.includes('build');

const config: StorybookConfig = {
  stories: [
    '*.mdx',
    'stories/*.stories.ts',
    '../packages/components/**/*.stories.ts',
    '../examples/**/*.stories.ts'
  ],
  addons: [
    '@storybook/addon-a11y',
    '@storybook/addon-docs',
    '@storybook/addon-vitest',
    'storybook-addon-tag-badges'
  ],
  core: {
    disableTelemetry: true
  },
  experimental_indexers: indexers => injectComponentMetadata(indexers),
  framework: '@storybook/web-components-vite',
  refs: {
    angular: {
      title: 'Angular',
      url: devMode ? 'http://localhost:6007' : '/angular/'
    }
  },
  storySorts: [{ method: 'alphabetical', order: ['Welcome', 'Getting started'] }],
  staticDirs: [
    { from: '../node_modules/emojibase-data', to: '/emoji' },
    { from: '../packages/themes', to: '/themes' },
    { from: './images', to: '/images' },
    { from: './public', to: '/storybook-static' }
  ],
  viteFinal: async config => {
    const { defaultClientConditions, mergeConfig } = await import('vite');

    return mergeConfig(config, {
      logLevel: 'warn',
      plugins: [importCssSheet()],
      resolve: {
        alias: { '#storybook': fileURLToPath(new URL('.', import.meta.url)) },
        conditions: [
          ...(config.resolve?.conditions ?? defaultClientConditions),
          '@sl-design-system/source'
        ]
      }
    });
  }
};

export default config;
