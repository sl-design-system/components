import { getTsProgram, expandTypesPlugin } from 'cem-plugin-expanded-types';
import { excludeStandardMethodsPlugin, methodAndFieldPlugin, noPrivateFieldsPlugin, sortMembersPlugin, omitPlugin } from '../scripts/cem/cem-plugins.js';
import { eventDecoratorPlugin } from '../scripts/cem/cem-plugin-event-decorator.js';

export default {
  globs: ['../packages/components/**/*.ts'],
  exclude: ['../packages/components/**/*.{d,spec,stories}.ts'],
  outdir: 'src/_data/custom-elements',
  litelement: true,
  plugins: [
    eventDecoratorPlugin(),
    noPrivateFieldsPlugin(),
    excludeStandardMethodsPlugin(),
    methodAndFieldPlugin('method'),
    methodAndFieldPlugin('field'),
    sortMembersPlugin(),
    expandTypesPlugin(),
    omitPlugin()
  ],

  /** Overrides default module creation: */
  overrideModuleCreation: ({ ts, globs }) => {
    const program = getTsProgram(ts, globs, 'tsconfig.cem.json');

    return program.getSourceFiles()
      .filter(sf => globs.find(glob => sf.fileName.includes(glob.replace('../',''))));
  }
}
