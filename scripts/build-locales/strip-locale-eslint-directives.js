// lit-localize adds `/* eslint-disable ... */` comments to every generated locale module.
// `eslint --fix` used to remove them as unused directives; oxlint only removes one per run,
// so strip them here before the generated files are linted and formatted.
import { globSync, readFileSync, writeFileSync } from 'node:fs';

for (const file of globSync('packages/locales/src/*.ts')) {
  const source = readFileSync(file, 'utf8'),
    stripped = source.replace(/^[ \t]*\/\* eslint-disable [^*]*\*\/\r?\n/gm, '');

  if (stripped !== source) {
    writeFileSync(file, stripped);
  }
}
