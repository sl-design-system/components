#!/usr/bin/env node
/**
 * Local counterpart of .github/workflows/storybook-qa.yml. It never posts anything.
 *
 * Node qa-local.mjs prepare <pr-number|preview-url> [--match <regex>] Discovers the verified
 * stories of the preview into .qa/pr-<N>/stories.json. Then write plan.md and qa-manifest.json into
 * that folder (the planner skill does this).
 *
 * Node qa-local.mjs run <pr-number|preview-url> [--headed] Generates the Playwright spec from
 * qa-manifest.json, runs it against the preview and writes the comment text to
 * .qa/pr-<N>/comment.md (the same text the workflow would post).
 *
 * A PR number maps to https://<N>.<domain>, with the domain from STORYBOOK_PREVIEW_DOMAIN (default
 * d12llnftm5436p.amplifyapp.com). A URL is used as is, e.g. http://localhost:6006.
 */
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const [command, target, ...rest] = process.argv.slice(2);
const option = name => {
  const i = rest.indexOf(name);
  return i === -1 ? undefined : rest[i + 1];
};

if (!['prepare', 'run'].includes(command) || !target) {
  console.error(
    'Usage: node qa-local.mjs <prepare|run> <pr-number|preview-url> [--match <regex>] [--headed]'
  );
  process.exit(2);
}

const domain = process.env.STORYBOOK_PREVIEW_DOMAIN ?? 'd12llnftm5436p.amplifyapp.com';
const isPr = /^\d+$/.test(target);
const preview = (isPr ? `https://${target}.${domain}` : target).replace(/\/$/, '');
const dir = resolve(
  '.qa',
  isPr ? `pr-${target}` : `local-${new URL(preview).host.replace(/[^\w]+/g, '-')}`
);
mkdirSync(dir, { recursive: true });

const node = (script, scriptArgs, opts = {}) =>
  spawnSync(process.execPath, [join(here, script), ...scriptArgs], { encoding: 'utf8', ...opts });

if (command === 'prepare') {
  const result = node('discover-stories.mjs', [
    preview,
    ...(option('--match') ? ['--match', option('--match')] : [])
  ]);

  if (result.status !== 0) {
    console.error(result.stdout || result.stderr);
    console.error(
      `No Storybook could be read at ${preview}. Is the preview deployed (or the local Storybook running)?`
    );
    process.exit(1);
  }

  writeFileSync(join(dir, 'stories.json'), result.stdout);
  const { sources, stories } = JSON.parse(result.stdout);

  for (const s of sources)
    console.log(
      `${s.storybook}: ${s.available ? `${s.storyCount} stories` : `unavailable (${s.error})`}`
    );
  console.log(`\nVerified ${stories.length} stories -> ${join(dir, 'stories.json')}`);
  console.log(
    `Next: write ${join(dir, 'plan.md')} and ${join(dir, 'qa-manifest.json')}, then run: node qa-local.mjs run ${target}`
  );
  process.exit(0);
}

// run
const manifest = join(dir, 'qa-manifest.json');
const storiesFile = join(dir, 'stories.json');

if (!existsSync(manifest)) {
  console.error(`Missing ${manifest}. Run the planner first (it writes the manifest and plan.md).`);
  process.exit(1);
}

const gen = node('generate-spec.mjs', [
  manifest,
  ...(existsSync(storiesFile) ? ['--stories', storiesFile] : [])
]);

if (gen.status !== 0) {
  console.error(gen.stderr || gen.stdout);
  process.exit(1);
}

writeFileSync(join(dir, 'spec-summary.json'), gen.stdout);
const summary = JSON.parse(gen.stdout);
const resultsFile = join(dir, 'playwright.json');
let ran = false;

if (summary.generated.length > 0) {
  // Playwright resolves the spec path relative to its testDir, so pass the file name only.
  const pw = spawnSync(
    'npx',
    [
      'playwright',
      'test',
      '--project=storybook',
      'generated/',
      '--reporter=json',
      '--trace=retain-on-failure',
      `--output=${join(dir, 'test-results')}`,
      ...(rest.includes('--headed') ? ['--headed'] : [])
    ],
    {
      encoding: 'utf8',
      maxBuffer: 64 * 1024 * 1024,
      env: { ...process.env, STORYBOOK_URL: preview, PLAYWRIGHT_JSON_OUTPUT_NAME: resultsFile }
    }
  );

  ran = existsSync(resultsFile);
  if (!ran) console.error(pw.stderr || pw.stdout);
}

const report = node('build-report.mjs', [
  '--manifest',
  manifest,
  '--summary',
  join(dir, 'spec-summary.json'),
  ...(ran ? ['--results', resultsFile] : []),
  ...(existsSync(join(dir, 'plan.md')) ? ['--plan', join(dir, 'plan.md')] : []),
  '--preview',
  preview,
  '--note',
  'Local run. Nothing was posted.'
]);

writeFileSync(join(dir, 'comment.md'), report.stdout);
console.log(
  `Generated ${summary.generated.length}, manual ${summary.manual.length}, skipped ${summary.skipped.length}; tests ${ran ? 'ran' : 'did not run'}.`
);
console.log(`Report -> ${join(dir, 'comment.md')}`);
