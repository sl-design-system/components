import { importCssSheet } from '@sl-design-system/rolldown-plugin-css-sheet';
import { type StorybookConfig } from '@storybook/web-components-vite';
import { fileURLToPath } from 'node:url';

const config: StorybookConfig = {
  stories: ['./stories/**/*.stories.ts'],
  addons: [
    '@storybook/addon-a11y',
    '@storybook/addon-docs',
    '@storybook/addon-themes',
    'storybook-addon-pseudo-states'
  ],
  core: {
    disableTelemetry: true
  },
  framework: '@storybook/web-components-vite',
  storySorts: [{ method: 'alphabetical' }],
  staticDirs: [
    { from: '../../packages/themes', to: '/themes' },
    { from: '../../.storybook/images', to: '/images' }
  ],
  viteFinal: async config => {
    const { defaultClientConditions, mergeConfig } = await import('vite');

    return mergeConfig(config, {
      logLevel: 'warn',
      plugins: [importCssSheet()],
      resolve: {
        alias: { '#storybook': fileURLToPath(new URL('../../.storybook', import.meta.url)) },
        conditions: [
          ...(config.resolve?.conditions ?? defaultClientConditions),
          '@sl-design-system/source'
        ]
      }
    });
  }
};

export default config;
