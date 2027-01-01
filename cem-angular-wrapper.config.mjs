import angularWrapperPlugin from './scripts/cem/cem-plugin-angular-wrapper.js';
import { eventDecoratorPlugin } from './scripts/cem/cem-plugin-event-decorator.js';

export default {
  globs: ['./packages/components/**/*.ts'],
  exclude: [
    './packages/components/**/*.{d,spec,stories}.ts',
    // Experimental and not published, so the published wrappers can't depend on it
    './packages/components/modern-select/**'
  ],
  litelement: true,
  packagejson: false,
  plugins: [eventDecoratorPlugin(), angularWrapperPlugin({ outDir: 'packages/angular/src/' })]
};
