'use strict';

const assert = require('node:assert/strict'),
  test = require('node:test'),
  { checkCss, createTheme } = require('../src/checker.js');

test('finds undefined and unresolvable tokens at their exact source offsets', () => {
  const theme = createTheme(`:root {
    --sl-good: var(--sl-alias);
    --sl-alias: 12px;
    --sl-broken: var(--sl-absent);
  }`),
    css = `/* var(--sl-comment) */
    a { color: var(--sl-good); margin: var(
      --sl-broken
    ); padding: var(--sl-missing); content: "var(--sl-string)"; }`,
    issues = checkCss(css, theme, '--sl-');

  assert.deepEqual(
    issues.map(issue => [issue.token, issue.reason]),
    [
      ['--sl-broken', 'unresolvable'],
      ['--sl-missing', 'undefined']
    ]
  );
  for (const issue of issues) assert.equal(css.slice(issue.start, issue.end), issue.token);
});

test('follows aliases, fallback values, nested functions and cycles', () => {
  const theme = createTheme(`:root {
    --sl-fallback: var(--sl-absent, calc(2px + var(--sl-base)));
    --sl-base: 1px;
    --sl-cycle-a: var(--sl-cycle-b);
    --sl-cycle-b: var(--sl-cycle-a, red);
    --sl-recovered: var(--sl-cycle-a, blue);
    --sl-variants: var(--sl-absent);
    --sl-variants: 2px;
  }`),
    css = `a {
      a: var(--sl-fallback);
      b: var(--sl-cycle-a);
      c: var(--sl-recovered);
      d: var(--sl-cycle-a, green);
      e: var(--sl-missing, var(--sl-other-missing));
      f: calc(1px + var(--sl-variants));
    }`,
    issues = checkCss(css, theme, '--sl-');

  assert.deepEqual(
    issues.map(issue => issue.token),
    ['--sl-cycle-a', '--sl-missing', '--sl-other-missing']
  );
});

test('does not inspect unused fallbacks and applies the configured prefix', () => {
  const theme = createTheme(':root { --other-valid: 1px; }'),
    css =
      'a { a: var(--other-valid, var(--sl-unused)); b: var(--other-missing); c: var(--app-missing); }';

  assert.deepEqual(checkCss(css, theme, '--sl-'), []);
  assert.deepEqual(
    checkCss(css, theme, '--app-').map(issue => issue.token),
    ['--app-missing']
  );
});

test('excludes locally declared properties regardless of order or theme resolution', () => {
  const theme = createTheme(':root { --sl-broken: var(--sl-absent); }'),
    css = `a {
      color: var(--sl-local);
      border: var(--sl-broken);
      padding: var(--sl-missing);
      margin: var(--sl-Local);
    }
    @media screen {
      b { --sl-local: red; --sl-broken: 1px; }
    }`;

  assert.deepEqual(
    checkCss(css, theme, '--sl-').map(issue => [issue.token, issue.reason]),
    [
      ['--sl-missing', 'undefined'],
      ['--sl-Local', 'undefined']
    ]
  );
  assert.deepEqual(
    checkCss('a { color: var(--sl-local); }', theme, '--sl-').map(issue => issue.token),
    ['--sl-local']
  );
});

test('recognizes local properties in fallbacks while checking their declarations', () => {
  const theme = createTheme(''),
    css = `a {
      --sl-local: var(--sl-missing-value);
      --other-local: blue;
      color: var(--sl-missing, var(--sl-local));
      border: var(--sl-absent, var(--other-local));
      padding: var(--sl-local, var(--sl-unused));
      margin: var(--sl-undefined, var(--sl-other-undefined));
    }`;

  assert.deepEqual(
    checkCss(css, theme, '--sl-').map(issue => issue.token),
    ['--sl-missing-value', '--sl-undefined', '--sl-other-undefined']
  );
});

test('invalidates self-references in unused fallbacks without evaluating other unused values', () => {
  const theme = createTheme(`:root {
    --sl-base: 1px;
    --sl-a: var(--sl-base, var(--sl-a));
    --sl-alias: var(--sl-a);
    --sl-recovered: var(--sl-a, 2px);
    --sl-unused: var(--sl-base, var(--sl-missing));
  }`),
    css = `a {
      a: var(--sl-base);
      b: var(--sl-a);
      c: var(--sl-alias);
      d: var(--sl-recovered);
      e: var(--sl-unused);
      f: var(--sl-a, 3px);
    }`;

  assert.deepEqual(
    checkCss(css, theme, '--sl-').map(issue => [issue.token, issue.reason]),
    [
      ['--sl-a', 'unresolvable'],
      ['--sl-alias', 'unresolvable']
    ]
  );
});

test('finds every member of indirect cycles through nested unused fallbacks', () => {
  const theme = createTheme(`:root {
    --sl-base: 1px;
    --sl-a: var(--sl-base, calc(var(--sl-b) + var(--sl-c)));
    --sl-b: var(--sl-a, 2px);
    --sl-c: var(--sl-b, 3px);
    --sl-safe: var(--sl-base, var(--sl-a));
  }`),
    css = 'a { a: var(--sl-a); b: var(--sl-b); c: var(--sl-c); d: var(--sl-safe); }';

  assert.deepEqual(
    checkCss(css, theme, '--sl-').map(issue => issue.token),
    ['--sl-a', '--sl-b', '--sl-c']
  );
});

test('reports malformed CSS instead of silently returning no issues', () => {
  assert.throws(() => createTheme(':root { --sl-x: red;'));
  assert.throws(() => checkCss('a { color: var(--sl-x);', createTheme(''), '--sl-'));
});
