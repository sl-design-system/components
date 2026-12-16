import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('./publish-canary.js', import.meta.url));
const version = '0.0.0-canary-20261128120000';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'slds-canary-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const originals = new Map();
  const writeJson = (path, value) => {
    mkdirSync(join(path, '..'), { recursive: true });
    const content = JSON.stringify(value);
    writeFileSync(path, content);
    originals.set(path, content);
  };
  writeJson(join(root, 'package.json'), { private: true, workspaces: ['packages/*'] });
  writeJson(join(root, '.changeset/config.json'), { access: 'restricted' });
  writeFileSync(join(root, '.npmrc'), '@sl-design-system:registry=https://npm.pkg.github.com\n');
  const bin = join(root, 'bin');
  mkdirSync(bin);
  // Replace npm completely: real Changesets runs, but cannot contact a registry.
  writeFileSync(
    join(bin, 'npm'),
    `#!${process.execPath}
const fs = require('node:fs');
const path = require('node:path');
const args = process.argv.slice(2);
if (!['info', 'profile', 'publish'].includes(args[0])) process.exit(90);
let entry = {args, project: process.cwd()};
if (args[0] === 'publish') {
  entry.package = JSON.parse(fs.readFileSync(path.join(args[1], 'package.json'), 'utf8'));
}
fs.appendFileSync(process.env.CANARY_TEST_LOG, JSON.stringify(entry) + '\\n');
if (args[0] === 'info') {
  console.log(JSON.stringify({versions: process.env.CANARY_TEST_ALREADY_PUBLISHED ? ['${version}'] : []}));
} else {
  console.log('{}');
}
if (args[0] === 'publish' && process.env.CANARY_TEST_PUBLISH_FAILS) process.exit(1);
`,
    { mode: 0o755 }
  );

  return {
    add(name, packageVersion, options = {}) {
      const { builtVersion, ...extra } = options;
      const pkg = {
        name: `@sl-design-system/${name}`,
        version: packageVersion,
        publishConfig: { registry: 'https://npm.pkg.github.com' },
        ...extra
      };
      writeJson(join(root, 'packages', name, 'package.json'), pkg);
      if (pkg.publishConfig.directory) {
        writeJson(join(root, 'packages', name, pkg.publishConfig.directory, 'package.json'), {
          ...pkg,
          version: builtVersion ?? packageVersion
        });
      }
    },
    run(extraEnv = {}) {
      const log = join(root, 'npm.jsonl');
      const result = spawnSync(process.execPath, [script], {
        cwd: root,
        encoding: 'utf8',
        env: {
          ...process.env,
          PATH: `${bin}:${process.env.PATH}`,
          CANARY_TEST_LOG: log,
          ...extraEnv
        },
        timeout: 30000
      });
      assert.ifError(result.error);
      for (const [path, content] of originals) {
        assert.equal(readFileSync(path, 'utf8'), content, `Changed original manifest: ${path}`);
      }
      const calls = existsSync(log)
        ? readFileSync(log, 'utf8')
            .trim()
            .split('\n')
            .filter(Boolean)
            .map(line => JSON.parse(line))
        : [];
      for (const call of calls) {
        assert.equal(existsSync(call.project), false, 'Temporary publish project was not removed');
      }
      return { result, calls, published: calls.filter(call => call.args[0] === 'publish') };
    }
  };
}

test('publishes only snapshots even when stable packages have never been published', t => {
  const f = fixture(t);
  f.add('tree', version);
  f.add('stable', '5.0.1');
  f.add('other-prerelease', '0.0.0-beta-20261128120000');
  f.add('private', version, { private: true });
  f.add('angular', version, {
    publishConfig: { directory: 'dist', registry: 'https://npm.pkg.github.com' }
  });
  const { result, calls, published } = f.run();
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.deepEqual(published.map(call => call.package.name).sort(), [
    '@sl-design-system/angular',
    '@sl-design-system/tree'
  ]);
  const queried = calls.filter(call => call.args[0] === 'info').map(call => call.args[1]);
  assert.ok(
    queried.every(name => ['@sl-design-system/angular', '@sl-design-system/tree'].includes(name))
  );
  for (const call of published) {
    assert.equal(call.package.version, version);
    assert.equal(call.args[call.args.indexOf('--tag') + 1], 'canary');
  }
});

test('refuses a direct invocation without canary snapshots before calling npm', t => {
  const f = fixture(t);
  f.add('stable', '5.0.1');
  const { result, calls } = f.run();
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /No canary snapshots/);
  assert.deepEqual(calls, []);
});

test('succeeds without calling npm when only private packages have snapshots', t => {
  const f = fixture(t);
  f.add('private', version, { private: true });
  f.add('stable', '5.0.1');
  const { result, calls } = f.run();
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.match(result.stdout, /nothing to publish/);
  assert.deepEqual(calls, []);
});

test('rejects stale built package versions before publishing any snapshots', t => {
  const f = fixture(t);
  f.add('tree', version);
  f.add('angular', version, {
    publishConfig: { directory: 'dist', registry: 'https://npm.pkg.github.com' },
    builtVersion: '5.0.1'
  });
  const { result, calls } = f.run();
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /built package must match its canary snapshot/);
  assert.deepEqual(calls, []);
});

test('keeps Changesets handling of previously published snapshots', t => {
  const f = fixture(t);
  f.add('tree', version);
  const { result, published } = f.run({ CANARY_TEST_ALREADY_PUBLISHED: '1' });
  assert.equal(result.status, 0, result.stdout + result.stderr);
  assert.deepEqual(published, []);
});

test('propagates publication errors and leaves stable release manifests untouched', t => {
  const f = fixture(t);
  f.add('tree', version);
  f.add('stable', '5.0.1');
  const { result, published } = f.run({ CANARY_TEST_PUBLISH_FAILS: '1' });
  assert.notEqual(result.status, 0);
  assert.equal(published.length, 1);
  assert.equal(published[0].package.name, '@sl-design-system/tree');
});
