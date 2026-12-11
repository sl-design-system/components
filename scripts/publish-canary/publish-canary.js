import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  globSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync
} from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';

const root = process.cwd();
const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
// Matches the snapshots produced by `changeset version --snapshot canary`.
const isCanary = version => /^0\.0\.0-canary-\d{14}$/.test(version);
const manifest = readJson(join(root, 'package.json'));
const packages = [];
let privateSnapshots = 0;

for (const path of globSync(
  manifest.workspaces.map(workspace => `${workspace}/package.json`),
  {
    cwd: root
  }
)) {
  const directory = dirname(join(root, path));
  const pkg = readJson(join(directory, 'package.json'));
  if (!isCanary(pkg.version)) continue;
  if (pkg.private) {
    privateSnapshots++;
    continue;
  }

  const publishDirectory = resolve(directory, pkg.publishConfig?.directory ?? '.');
  const published = readJson(join(publishDirectory, 'package.json'));
  if (published.private || published.name !== pkg.name || published.version !== pkg.version) {
    throw new Error(
      `Refusing to publish ${pkg.name}: built package must match its canary snapshot.`
    );
  }

  packages.push({ ...pkg, publishConfig: { ...pkg.publishConfig, directory: publishDirectory } });
}

if (packages.length === 0) {
  if (privateSnapshots === 0) {
    throw new Error('No canary snapshots to publish. Run yarn version:canary first.');
  }

  // Pending changesets can concern private packages only, such as an on-hold theme.
  console.log('Only private packages have canary snapshots; nothing to publish.');
  process.exit(0);
}

// Give Changesets only the selected snapshots. Its publish command otherwise considers
// every unpublished public workspace, including stable versions. Keep the real manifests
// untouched so that a failure or interruption cannot alter the subsequent stable release.
const temporary = mkdtempSync(join(tmpdir(), 'slds-canary-publish-'));
try {
  const writeJson = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2));
  writeJson(join(temporary, 'package.json'), {
    name: 'canary-publish',
    private: true,
    workspaces: ['packages/*']
  });
  mkdirSync(join(temporary, '.changeset'));
  const config = readJson(join(root, '.changeset/config.json'));
  writeJson(join(temporary, '.changeset/config.json'), {
    ...config,
    changelog: false,
    ignore: [],
    privatePackages: { version: false, tag: false }
  });
  if (existsSync(join(root, '.npmrc'))) {
    copyFileSync(join(root, '.npmrc'), join(temporary, '.npmrc'));
  }
  for (const [index, pkg] of packages.entries()) {
    const directory = join(temporary, 'packages', String(index));
    mkdirSync(directory, { recursive: true });
    writeJson(join(directory, 'package.json'), pkg);
  }

  const require = createRequire(import.meta.url);
  const result = spawnSync(
    process.execPath,
    [require.resolve('@changesets/cli/bin.js'), 'publish', '--tag', 'canary', '--no-git-tag'],
    { cwd: temporary, stdio: 'inherit' }
  );
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  rmSync(temporary, { recursive: true, force: true });
}
