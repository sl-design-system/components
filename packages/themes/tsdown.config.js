import { existsSync, globSync } from 'node:fs';
import { dirname } from 'node:path';
import { defineConfig } from 'tsdown';

const cwd = new URL('.', import.meta.url);

export default defineConfig({
  workspace: globSync('*/package.json', { cwd })
    .map(dirname)
    .filter(theme => existsSync(new URL(`${theme}/index.ts`, cwd))),
  entry: ['index.ts'],

  clean: !process.argv.includes('--watch'),
  deps: {
    neverBundle: true
  },
  dts: {
    tsgo: true
  },
  exports: {
    // The stylesheets are built by `build-themes.js`, not by tsdown, so keep the
    // package's own exports for them next to the generated JavaScript exports.
    customExports(exports, { pkg }) {
      const { '.': _, './package.json': __, ...styles } = pkg.exports ?? {};

      return { ...exports, ...styles };
    },
    devExports: '@sl-design-system/source',
    extensions: true
  },
  hash: false,
  platform: 'browser',
  sourcemap: true,
  treeshake: false,
  unbundle: true
});
