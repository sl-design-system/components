import eleventyNavigationPlugin from '@11ty/eleventy-navigation';
import * as esbuild from 'esbuild';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { parse as HTMLParse } from 'node-html-parser';
import { anchorHeadingsTransformer } from './src/transformers/anchor-headings.js';
import { codeExamplesTransformer } from './src/transformers/code-examples.js';
import { highlightCodeTransformer } from './src/transformers/highlight-code.js';
import { searchPlugin } from './src/plugins/search.js';
import {
  buildDesignTokens,
  designTokenIcons,
  designTokenSections
} from './src/utils/design-tokens.js';
import { getComponents, getCustomElements } from './src/utils/manifest.js';
import { markdown } from './src/utils/markdown.js';

const require = createRequire(import.meta.url);
const themePath = dirname(require.resolve('@sl-design-system/sl-ecosystem/package.json'));
const repoRoot = resolve(import.meta.dirname, '../..');
// emojibase-data is a dependency of the emoji package, so resolve it from there
const emojiDataPath = dirname(
  createRequire(require.resolve('@sl-design-system/emoji/package.json')).resolve(
    'emojibase-data/package.json'
  )
);

/** @param {import('@11ty/eleventy').UserConfig} eleventyConfig */
export default async function (eleventyConfig) {
  let allComponents = await getComponents();
  const customElements = await getCustomElements();

  // Index pages are named after their folder (components/form/form.md); keep them at the folder's
  // URL (/components/form/), as Eleventy 3 did, instead of /components/form/form/.
  eleventyConfig.setPermalinkCollapseMatchingFolder(true);

  eleventyConfig.addGlobalData('customElements', customElements);

  // Design token documentation, grouped by category and generated from the
  // token JSON in packages/tokens. See src/utils/design-tokens.js.
  eleventyConfig.addGlobalData('designTokens', buildDesignTokens());
  eleventyConfig.addGlobalData('designTokenSections', designTokenSections);

  eleventyConfig.addPassthroughCopy({ 'src/assets': 'assets' });
  eleventyConfig.addPassthroughCopy({ 'src/css': 'css' });

  eleventyConfig.addPassthroughCopy({
    [join(themePath, 'theme.css')]: 'theme/theme.css',
    [join(themePath, 'global.css')]: 'theme/global.css',
    [join(themePath, 'fonts.css')]: 'theme/fonts.css',
    [join(themePath, 'fonts')]: 'theme/fonts'
  });

  // The English emoji data for the emoji browser examples (`base-url="/emoji" locale="en"`)
  eleventyConfig.addPassthroughCopy({
    [join(emojiDataPath, 'en/compact.json')]: 'emoji/en/compact.json',
    [join(emojiDataPath, 'en/messages.json')]: 'emoji/en/messages.json'
  });

  eleventyConfig.addWatchTarget('../components/dist/**/*.js');
  eleventyConfig.addWatchTarget('../../packages/components/*/custom-elements.json');
  eleventyConfig.addWatchTarget(
    './src/js/{main,theme,api-reference-overview,components-overview,toggle-badges}.js'
  );
  eleventyConfig.setWatchThrottleWaitTime(1000);

  eleventyConfig.setServerOptions({
    domDiff: false
  });

  eleventyConfig.on('eleventy.beforeWatch', async changes => {
    let updateComponents = false;

    for (const change of changes) {
      if (change.includes('custom-elements.json') || change.includes('package.json')) {
        updateComponents = true;
        break;
      }
    }

    if (updateComponents) {
      allComponents = await getComponents();
    }
  });

  eleventyConfig.addPlugin(eleventyNavigationPlugin);

  eleventyConfig.setLibrary('md', markdown);

  eleventyConfig.addNunjucksGlobal('getComponent', tagName => {
    const component = allComponents.find(c => c.tagName === tagName);
    if (!component) {
      throw new Error(
        `Unable to find "<${tagName}>". Make sure the file name is the same as the tag name (without prefix), or set "tagName" in the front matter.`
      );
    }
    return component;
  });

  const componentPageMap = new Map();

  eleventyConfig.addNunjucksGlobal(
    'getComponentPageUrl',
    packageName => componentPageMap.get(packageName)?.url ?? null
  );

  // The component page's URL plus the front matter links (Figma, Storybook) shown in its header
  eleventyConfig.addNunjucksGlobal(
    'getComponentPage',
    packageName => componentPageMap.get(packageName) ?? null
  );

  // Package metadata (status, version, repository) for a component whose main element isn't in the
  // custom elements manifest, such as `<sl-grid>`. The package name is `@sl-design-system/<name>`.
  eleventyConfig.addNunjucksGlobal('getComponentPackage', name => {
    const packageJsonPath = resolve(repoRoot, 'packages/components', name, 'package.json'),
      packageJson = JSON.parse(readFileSync(packageJsonPath, 'utf-8'));

    return {
      name,
      packageName: packageJson.name,
      repositoryUrl: packageJson.repository?.url,
      repositoryDirectory: packageJson.repository?.directory,
      status: packageJson.status ?? null,
      version: packageJson.version ?? null
    };
  });

  // The parent pages of a page in the navigation, from the top down, as `{ title, url }`. The url is
  // false for a parent that is only a navigation group (such as Introduction). The navigation keys
  // aren't unique across the site (the API reference uses the component titles, so there are two
  // "Form" pages), so a parent in the same section (the top folder in src/content) is preferred.
  const sectionOf = inputPath =>
    relative(eleventyConfig.directories.input, inputPath).split(/[\\/]/).at(0);

  eleventyConfig.addFilter('breadcrumbParents', (pages, inputPath, navigation) => {
    const section = sectionOf(inputPath),
      crumbs = [],
      seen = new Set();

    for (let key = navigation?.parent; key && !seen.has(key);) {
      seen.add(key);

      const candidates = pages.filter(page => page.data.eleventyNavigation?.key === key),
        parent = candidates.find(page => sectionOf(page.inputPath) === section) ?? candidates.at(0);
      if (!parent) {
        break;
      }

      const { eleventyNavigation: nav } = parent.data;
      crumbs.unshift({ title: nav.title ?? parent.data.title, url: parent.url });
      key = nav.parent;
    }

    return crumbs;
  });

  // The component cards of one category, for the category pages
  eleventyConfig.addFilter('inCategory', (cards, category) =>
    cards.filter(card => card.category === category)
  );

  // The number of stable component packages, shown on the homepage
  eleventyConfig.addNunjucksGlobal(
    'getStableComponentCount',
    () => new Set(allComponents.filter(c => c.status === 'stable').map(c => c.packageName)).size
  );

  eleventyConfig.addCollection('componentPages', function (collectionApi) {
    const componentPages = collectionApi.getFilteredByGlob(
      join(eleventyConfig.directories.input, 'components/**/*.md')
    );

    // Category pages (such as Form) list components; they don't document one themselves
    return componentPages.map(page => {
      const tagName = page.data.tagName ?? `sl-${basename(page.inputPath, '.md')}`,
        component =
          page.data.layout === 'category'
            ? undefined
            : allComponents.find(c => c.tagName === tagName);

      // Add component to the page's data
      if (component) {
        page.data.component = component;
        componentPageMap.set(component.packageName, {
          url: page.url,
          figma: page.data.figma,
          storybook: page.data.storybook
        });
      }

      return page;
    });
  });

  // The cards on the components overview: every component page with a `description` in its front
  // matter. The category is the page's parent in the navigation, or the page itself when it is a
  // top-level entry (such as Grid). The status comes from the component's package.json: found via
  // the custom elements manifest, or else the package named after the page (for elements that
  // aren't in the manifest, such as `<sl-grid>`).
  eleventyConfig.addCollection('componentCatalog', function (collectionApi) {
    return collectionApi
      .getFilteredByGlob(join(eleventyConfig.directories.input, 'components/**/*.md'))
      .filter(page => page.data.description)
      .map(page => {
        const { description, eleventyNavigation: nav = {}, title } = page.data,
          slug = page.fileSlug,
          tagName = page.data.tagName ?? `sl-${slug}`;

        let status = allComponents.find(c => c.tagName === tagName)?.status ?? null;
        if (!status) {
          try {
            const packageJsonPath = resolve(repoRoot, 'packages/components', slug, 'package.json');
            status = JSON.parse(readFileSync(packageJsonPath, 'utf-8')).status ?? null;
          } catch {
            console.warn(`No package.json found for component page "${slug}".`);
          }
        }

        return {
          category: nav.parent === 'Components' ? nav.key : nav.parent,
          description,
          status,
          tagName,
          title,
          url: page.url
        };
      })
      .sort((a, b) => a.title.localeCompare(b.title));
  });

  eleventyConfig.addTransform('component', function (content) {
    const doc = HTMLParse(content, { blockTextElements: { code: true } });

    const transformers = [
      anchorHeadingsTransformer(),
      codeExamplesTransformer(),
      highlightCodeTransformer()
    ];

    for (const transformer of transformers) {
      transformer.call(this, doc);
    }

    return doc.toString();
  });

  // Build the client-side search index. Registered after the `component` transform
  // so headings and other content transforms are already applied.
  eleventyConfig.addPlugin(
    searchPlugin({
      selectorsToIgnore: ['doc-code-example', 'doc-page-toc', 'pre'],
      // The API reference shows the tag name (`<sl-button>`) as its title
      getTitle: doc =>
        doc.querySelector('h1.element-title')?.textContent ??
        (doc.querySelector('title')?.textContent ?? '').replace(/\s*\|\s*SL Design System\s*$/, ''),
      // The page's `description` front matter, else its first paragraph
      getDescription: doc =>
        doc.querySelector('meta[name="description"]')?.getAttribute('content') ||
        (doc.querySelector('main.content p')?.textContent ?? ''),
      getContent: doc => doc.querySelector('main.content')?.textContent ?? '',
      // The component page's status badge (stable, preview or draft); the API reference has none
      getStatus: doc => {
        const status =
          doc.querySelector('.component-header sl-badge')?.textContent.trim().toLowerCase() ?? '';

        return !doc.querySelector('h1.element-title') &&
          ['stable', 'preview', 'draft'].includes(status)
          ? status
          : '';
      }
    })
  );

  eleventyConfig.on('eleventy.before', async () => {
    // Scan pages for icon names in eleventyNavigation frontmatter
    const icons = new Set(),
      files = readdirSync('src', { recursive: true });

    for (const file of files) {
      if (typeof file !== 'string' || !file.endsWith('.md')) continue;

      const content = readFileSync(join('src', file), 'utf-8'),
        frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/),
        iconMatch = frontmatterMatch?.[1].match(/^\s+icon:\s*(\S+)/m);

      if (iconMatch) {
        icons.add(iconMatch[1]);
      }
    }

    // The design token pages are generated from a template, so their nav icons
    // aren't picked up by the frontmatter scan above; register them explicitly.
    designTokenIcons.forEach(icon => icons.add(icon));

    // Generate icon registration module
    let iconsJs = '// Auto-generated from page frontmatter icons\n';

    if (icons.size > 0) {
      const importNames = [...icons].map(
        name =>
          'fa' +
          name
            .split('-')
            .map(part => part.charAt(0).toUpperCase() + part.slice(1))
            .join('')
      );
      // Sorted and one per line, so the generated file passes oxlint and oxfmt as is
      importNames.sort();
      const names = importNames.map(name => `  ${name}`).join(',\n');

      iconsJs += `import {\n${names}\n} from '@fortawesome/pro-regular-svg-icons';\n`;
      iconsJs += "import { Icon } from '@sl-design-system/icon';\n\n";
      iconsJs += `Icon.register(\n${names}\n);\n`;
    }

    writeFileSync('src/js/icons.js', iconsJs);

    await esbuild.build({
      entryPoints: ['src/js/main.js'],
      bundle: true,
      format: 'esm',
      outdir: 'dist/js',
      supported: { decorators: false }
    });
  });

  return {
    dir: {
      includes: '../includes',
      input: 'src/content',
      layouts: '../layouts',
      output: 'dist'
    },
    templateFormats: ['njk', 'md'],
    markdownTemplateEngine: 'njk'
  };
}
