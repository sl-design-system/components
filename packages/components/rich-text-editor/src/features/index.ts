import { characterCountFeature } from './character-count.js';
import { codeFeature } from './code.js';
import { type EditorFeature } from './feature.js';

export * from './character-count.js';
export * from './code.js';
export * from './feature.js';

/** The names of the built-in editor features. */
export type RichTextEditorFeature =
  | 'bold'
  | 'italic'
  | 'underline'
  | 'strike'
  | 'code'
  | 'link'
  | 'headings'
  | 'bullet-list'
  | 'ordered-list'
  | 'checklist'
  | 'quote'
  | 'history'
  | 'character-count';

/** All built-in features, in the order their toolbar buttons appear. */
export const EDITOR_FEATURES: readonly RichTextEditorFeature[] = [
  'headings',
  'bold',
  'italic',
  'underline',
  'strike',
  'code',
  'link',
  'bullet-list',
  'ordered-list',
  'checklist',
  'quote',
  'history',
  'character-count'
];

/**
 * The features you get with `features="default"`, or when the attribute is not set. This list is
 * fixed: opt-in features (`code`, `checklist` and `character-count`) are never part of it, so an
 * editor only gains a capability when someone names it.
 */
export const DEFAULT_FEATURES: readonly RichTextEditorFeature[] = [
  'bold',
  'italic',
  'underline',
  'strike',
  'link',
  'headings',
  'bullet-list',
  'ordered-list',
  'quote',
  'history'
];

const isFeature = (name: string): name is RichTextEditorFeature =>
  (EDITOR_FEATURES as readonly string[]).includes(name);

/**
 * Resolves a `features` attribute value into a set of features. The value is a space-separated list
 * of tokens, read left to right: a name adds a feature, `default` adds the standard set and `-name`
 * removes one. An empty or missing value means `default`. Unknown names log a warning and are
 * skipped.
 */
export const resolveFeatures = (value?: string | null): Set<RichTextEditorFeature> => {
  const tokens = (value ?? '').split(/\s+/).filter(Boolean),
    features = new Set<RichTextEditorFeature>();

  if (tokens.length === 0) {
    tokens.push('default');
  }

  for (const token of tokens) {
    const remove = token.startsWith('-'),
      name = remove ? token.slice(1) : token,
      names = name === 'default' ? DEFAULT_FEATURES : isFeature(name) ? [name] : undefined;

    if (!names) {
      console.warn(`sl-rich-text-editor: unknown feature "${name}" is ignored.`);
      continue;
    }

    names.forEach(feature => (remove ? features.delete(feature) : features.add(feature)));
  }

  return features;
};

/**
 * The features outside the default set. A feature with extra dependencies is a function that loads
 * it, so an editor only downloads it when it uses that feature.
 */
const OPT_IN_FEATURES: Partial<
  Record<RichTextEditorFeature, EditorFeature | (() => Promise<EditorFeature>)>
> = {
  code: codeFeature,
  checklist: async () => (await import('./checklist.js')).checklistFeature,
  'character-count': characterCountFeature
};

/**
 * Returns what the given features add to the editor. This is a promise only when a feature still
 * has to be loaded, so an editor without such a feature renders right away.
 */
export const loadFeatures = (
  features: Set<RichTextEditorFeature>
): EditorFeature[] | Promise<EditorFeature[]> => {
  const names = EDITOR_FEATURES.filter(name => features.has(name) && OPT_IN_FEATURES[name]),
    loaded = names.map(name => OPT_IN_FEATURES[name]!);

  if (loaded.every(feature => typeof feature === 'object')) {
    return loaded;
  }

  return Promise.all(
    names.map(async name => {
      const feature = OPT_IN_FEATURES[name]!;

      // Keep the loaded feature, so the next editor that uses it doesn't have to wait.
      return typeof feature === 'function' ? (OPT_IN_FEATURES[name] = await feature()) : feature;
    })
  );
};
