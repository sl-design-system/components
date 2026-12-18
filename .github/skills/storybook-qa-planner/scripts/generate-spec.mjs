#!/usr/bin/env node
/**
 * Generates a Playwright spec from a QA manifest (see ../manifest.schema.md).
 *
 * Node generate-spec.mjs <manifest.json> [--stories <discover-stories-output.json>] [--out <file>]
 *
 * - Only tests with a non-empty `automation` list are generated; everything else is reported as
 *   manual.
 * - With --stories, tests whose story ID does not exist in that Storybook are skipped and reported,
 *   never generated against a guessed ID.
 * - The default output is tests/storybook/generated/pr-<N>.spec.ts (git-ignored, not meant to be
 *   committed).
 * - Prints a JSON summary { spec, generated, manual, skipped } to stdout.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const args = process.argv.slice(2);
const option = name => {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
};

const manifestPath = args.find(
  (a, i) => !a.startsWith('--') && !(i > 0 && ['--stories', '--out'].includes(args[i - 1]))
);

if (!manifestPath) {
  console.error(
    'Usage: node generate-spec.mjs <manifest.json> [--stories <stories.json>] [--out <file>]'
  );
  process.exit(2);
}

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const known = option('--stories')
  ? new Set(
      JSON.parse(readFileSync(option('--stories'), 'utf8')).stories.map(
        s => `${s.storybook}:${s.id}`
      )
    )
  : undefined;

const q = value => JSON.stringify(value);

const locator = t => {
  const base = baseLocator(t);
  return Number.isInteger(t.nth) ? `${base}.nth(${t.nth})` : base;
};

const baseLocator = t => {
  if (!t) throw new Error('step needs a "target"');
  if (t.role)
    return `page.getByRole(${q(t.role)}${t.name ? `, { name: ${q(t.name)}${t.exact ? ', exact: true' : ''} }` : ''})`;
  if (t.label) return `page.getByLabel(${q(t.label)})`;
  if (t.text) return `page.getByText(${q(t.text)})`;
  if (t.css) return `page.locator(${q(t.css)})`;
  throw new Error(`unsupported target ${JSON.stringify(t)}; use role, label, text or css`);
};

const stepCode = step => {
  if (step.do) {
    switch (step.do) {
      case 'press':
        return `for (let i = 0; i < ${step.times ?? 1}; i++) await page.keyboard.press(${q(step.key)});`;
      case 'click':
        return `await ${locator(step.target)}.click();`;
      case 'hover':
        return `await ${locator(step.target)}.hover();`;
      case 'focus':
        return `await ${locator(step.target)}.focus();`;
      case 'type':
        return step.target
          ? `await ${locator(step.target)}.fill(${q(step.text)});`
          : `await page.keyboard.type(${q(step.text)});`;
      case 'wait':
        return `await page.waitForTimeout(${Number(step.ms)});`;
      default:
        throw new Error(`unknown action "${step.do}"`);
    }
  }

  switch (step.expect) {
    case 'visible':
      return `await expect(${locator(step.target)}).toBeVisible();`;
    case 'hidden':
      return `await expect(${locator(step.target)}).toBeHidden();`;
    case 'focused':
      return `await expect(${locator(step.target)}).toBeFocused();`;
    case 'attribute':
      return `await expect(${locator(step.target)}).toHaveAttribute(${q(step.name)}, ${q(String(step.value))});`;
    case 'text':
      return `await expect(${locator(step.target)}).toContainText(${q(step.value)});`;
    case 'count':
      return `await expect(${locator(step.target)}).toHaveCount(${Number(step.value)});`;
    case 'axe':
      return `{
      const results = await new AxeBuilder({ page })${step.target?.css ? `.include(${q(step.target.css)})` : ''}.withTags(${q(step.tags ?? ['wcag2a', 'wcag2aa', 'wcag22aa'])}).analyze();

      expect(results.violations, JSON.stringify(results.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })), null, 2)).toEqual([]);
    }`;
    default:
      throw new Error(`unknown expectation "${step.expect}"`);
  }
};

const generated = [],
  manual = [],
  skipped = [];
const blocks = [];

for (const test of manifest.tests ?? []) {
  const label = `${test.id}`;

  if (!test.automation?.length) {
    manual.push({ id: test.id, priority: test.priority, scenario: test.scenario });
    continue;
  }

  if (
    !test.storyId ||
    test.storyVerified === false ||
    (known && !known.has(`${test.storybook}:${test.storyId}`))
  ) {
    skipped.push({
      id: test.id,
      reason: `story "${test.storyId ?? '?'}" not verified in ${test.storybook} Storybook`
    });
    continue;
  }

  try {
    const body = test.automation.map(s => `    ${stepCode(s)}`).join('\n');

    blocks.push(`  test(${q(`[${test.priority}] ${label}: ${test.scenario}`)}, async ({ page }) => {
    await page.goto(storyUrl(${q(test.storybook)}, ${q(test.storyId)}));
    await page.locator('#storybook-root, #root').first().waitFor({ state: 'attached' });

${body}
  });`);
    generated.push({ id: test.id, priority: test.priority, storyId: test.storyId });
  } catch (error) {
    skipped.push({ id: test.id, reason: error.message });
  }
}

const spec = `// GENERATED by storybook-qa-planner/scripts/generate-spec.mjs from ${manifestPath.split('/').pop()}. Do not edit; do not commit.
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const WEB = (process.env.STORYBOOK_URL ?? ${q(manifest.baseUrl ?? 'http://localhost:6006')}).replace(/\\/$/, '');
const ANGULAR = (process.env.ANGULAR_STORYBOOK_URL ?? \`\${WEB}/angular\`).replace(/\\/$/, '');

const storyUrl = (storybook: string, id: string): string =>
  \`\${storybook === 'Angular' ? ANGULAR : WEB}/iframe.html?id=\${id}&viewMode=story\`;

test.describe(${q(`PR ${manifest.pr ?? '?'} QA`)}, () => {
${blocks.join('\n\n')}
});
`;

const out = resolve(
  option('--out') ?? `tests/storybook/generated/pr-${manifest.pr ?? 'local'}.spec.ts`
);

if (blocks.length) {
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, spec);
}

console.log(
  JSON.stringify({ spec: blocks.length ? out : null, generated, manual, skipped }, null, 2)
);
