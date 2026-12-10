import { readFile, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

// Repo root is 4 levels up from this file (docs/website/src/utils/manifest.js)
const repoRoot = fileURLToPath(new URL('../../../../', import.meta.url));

// The directory containing the component packages. The new `@pwrs/cem` generates
// a `custom-elements.json` inside each component folder (driven by the
// `customElements` field in its package.json), instead of one aggregated file.
const componentsDir = join(repoRoot, 'packages/components');

const metadataFromPackageJson = packageJson => ({
  packageName: packageJson.name || null,
  // Some packages use the git URL ending in `.git`; the docs link to pages under the repository
  repositoryUrl: packageJson.repository?.url?.replace(/\.git$/, '') ?? null,
  repositoryDirectory: packageJson.repository?.directory ?? null,
  status: packageJson.status || null,
  version: packageJson.version || null
});

/**
 * Reads every per-component `custom-elements.json` together with the metadata from its
 * package.json. Folders without a manifest are skipped.
 */
const loadComponentManifests = async () => {
  const dirents = await readdir(componentsDir, { withFileTypes: true }),
    manifests = [];

  for (const dirent of dirents) {
    if (!dirent.isDirectory()) {
      continue;
    }

    const folder = join(componentsDir, dirent.name);

    let manifest;
    try {
      manifest = JSON.parse(await readFile(join(folder, 'custom-elements.json'), 'utf-8'));
    } catch {
      // No manifest in this folder (e.g. it doesn't define custom elements).
      continue;
    }

    let metadata = metadataFromPackageJson({});
    try {
      metadata = metadataFromPackageJson(
        JSON.parse(await readFile(join(folder, 'package.json'), 'utf-8'))
      );
    } catch (err) {
      console.error(`Error reading package.json for component "${dirent.name}":`, err);
    }

    manifests.push({ manifest, metadata });
  }

  return manifests;
};

const sortByName = (a, b) => (a.name || '').localeCompare(b.name || '');

const toTitle = name => {
  const words = name
    .replace(/([A-Z])/g, ' $1')
    .trim()
    .toLowerCase()
    .split(' ');
  return (
    words[0].charAt(0).toUpperCase() +
    words[0].slice(1) +
    (words.length > 1 ? ' ' + words.slice(1).join(' ') : '')
  );
};

const escapeHtml = str => str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const backtickToCode = str => {
  if (typeof str !== 'string') return str;
  return escapeHtml(str).replace(/`([^`]+)`/g, '<code>$1</code>');
};

const transformDescriptions = item => {
  if (!item || typeof item !== 'object') return item;
  if (Array.isArray(item)) return item.map(transformDescriptions);
  const result = { ...item };
  if ('description' in result) result.description = backtickToCode(result.description);
  for (const key of Object.keys(result)) {
    if (Array.isArray(result[key])) result[key] = result[key].map(transformDescriptions);
  }
  return result;
};

export async function getComponents() {
  const manifests = await loadComponentManifests(),
    components = [];

  for (const { manifest, metadata } of manifests) {
    if (!metadata.packageName) {
      continue;
    }

    const name = metadata.packageName.split('/').at(-1);

    for (const module of manifest.modules || []) {
      for (const declaration of module.declarations || []) {
        if (declaration.customElement) {
          const cssParts = declaration.cssParts?.sort(sortByName);
          const cssProperties = declaration.cssProperties?.sort(sortByName);
          const cssStates = declaration.cssStates?.sort(sortByName);
          const events = declaration.events?.sort(sortByName);
          const members = declaration.members?.sort(sortByName);
          const slots = declaration.slots?.sort(sortByName);

          components.push({
            ...declaration,
            ...metadata,
            cssParts,
            cssProperties,
            cssStates,
            events,
            members,
            name,
            slots
          });
        }
      }
    }
  }

  return components;
}

export async function getCustomElements() {
  const manifests = await loadComponentManifests(),
    elements = [];

  for (const { manifest, metadata } of manifests) {
    for (const module of manifest.modules || []) {
      for (const declaration of module.declarations || []) {
        if (!declaration.customElement) continue;

        const transformed = transformDescriptions(declaration);
        const fields = (transformed.members || []).filter(m => m.kind === 'field').sort(sortByName);
        const methods = (transformed.members || [])
          .filter(m => m.kind === 'method')
          .sort(sortByName);

        const coveredAttributes = new Set(fields.map(f => f.attribute).filter(Boolean));
        const standaloneAttributes = (transformed.attributes || [])
          .filter(a => !coveredAttributes.has(a.name))
          .sort(sortByName);
        const attributesAndProperties = [...fields, ...standaloneAttributes].sort(sortByName);

        elements.push({
          ...transformed,
          ...metadata,
          title: toTitle(declaration.name),
          attributesAndProperties,
          methods,
          // A short description for the overview: the summary, or else the first paragraph
          shortDescription:
            backtickToCode(declaration.summary) ||
            transformed.description?.split(/\n\s*\n/)[0] ||
            ''
        });
      }
    }
  }

  return elements.sort((a, b) => a.title.localeCompare(b.title));
}
