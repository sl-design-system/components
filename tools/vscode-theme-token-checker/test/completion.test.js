'use strict';

const assert = require('node:assert/strict'),
  test = require('node:test'),
  { createTheme } = require('../src/checker.js'),
  { tokenCompletionContext, tokenCompletions } = require('../src/completion.js');

const theme = createTheme(`:root {
  --sl-color-background-accent-grey-subtle: grey;
  --sl-color-foreground-accent-grey-bold: grey;
  --sl-color-background-accent-blue-subtle: blue;
  --other-background-grey: grey;
}`);

function complete(text, prefix = '--sl-') {
  const offset = text.indexOf('|'),
    css = text.replace('|', '');
  assert.notEqual(offset, -1);
  const context = tokenCompletionContext(css, offset);
  if (!context) return;
  return { ...context, tokens: tokenCompletions(context.query, theme, prefix) };
}

test('matches partial hyphen-separated words in any order', () => {
  const result = complete('a { color: var(--sl-grey-back|); }');
  assert.deepEqual(result.tokens, ['--sl-color-background-accent-grey-subtle']);
  assert.equal(result.query, '--sl-grey-back');
  assert.deepEqual(complete('a { color: var(back-grey|); }').tokens, result.tokens);
  assert.deepEqual(complete('a { color: var(--sl-GREY-BACK|); }').tokens, result.tokens);
  assert.deepEqual(complete('a { color: var(--sl-unknown|); }').tokens, []);
});

test('replaces the full token when the cursor is in the middle', () => {
  const css = 'a { color: var(--sl-grey|old-token, red); }',
    result = complete(css),
    text = css.replace('|', '');
  assert.equal(text.slice(result.start, result.end), '--sl-greyold-token');
});

test('offers tokens only inside a var argument and honors the prefix', () => {
  assert.equal(complete('a { color: --sl-grey|; }'), undefined);
  assert.equal(complete('a { color: var(--sl-grey, blue|); }'), undefined);
  assert.deepEqual(complete('a { color: var(--other-back|); }', '--other-').tokens, [
    '--other-background-grey'
  ]);
  assert.equal(complete('a { color: var(|); }').tokens.length, 3);
  assert.equal(complete('a { color: var(--sl-missing, var(\n  grey|)); }').tokens.length, 2);
});
