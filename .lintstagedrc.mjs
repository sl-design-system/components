export default {
  'packages/components/**/*.scss': [
    'stylelint --quiet-deprecation-warnings --config packages/components/stylelint.config.mjs --fix',
    'oxfmt --no-error-on-unmatched-pattern'
  ],
  'packages/components/**/*.ts': ['oxlint --fix', 'oxfmt --no-error-on-unmatched-pattern'],
  'docs/{components/**/*.ts,website/**/*.js}': [
    'oxlint --fix',
    'oxfmt --no-error-on-unmatched-pattern'
  ],
  '*.scss': [
    'stylelint --quiet-deprecation-warnings --fix',
    'oxfmt --no-error-on-unmatched-pattern'
  ],
  '!(*.scss)': 'oxfmt --no-error-on-unmatched-pattern'
};
