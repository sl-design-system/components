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
  'quote',
  'history',
  'character-count'
];

/**
 * The features you get with `features="default"`, or when the attribute is not set. This list is
 * fixed: opt-in features (`code` and `character-count`) and registered features are never part of
 * it, so an editor only gains a capability when someone names it.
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

/** The value of the `features` property: the same tokens as the attribute, or a list with features. */
export type RichTextEditorFeatures = string | ReadonlyArray<string | EditorFeature>;

/** Features added with `RichTextEditor.register()`. */
const registered = new Map<string, EditorFeature>();

const listeners = new Set<(name: string) => void>();

/** Features of this package that have their own import, so apps without them don't load them. */
const SEPARATE_FEATURES = ['checklist', 'mentions'];

const isBuiltIn = (name: string): name is RichTextEditorFeature =>
  (EDITOR_FEATURES as readonly string[]).includes(name);

const toTokens = (value?: RichTextEditorFeatures | null): Array<string | EditorFeature> =>
  (typeof value === 'string' ? [value] : (value ?? [])).flatMap<string | EditorFeature>(item =>
    typeof item === 'string' ? item.split(/\s+/).filter(Boolean) : [item]
  );

/** Makes a feature known by its name. Throws when the name is invalid or already in use. */
export const registerFeature = (feature: EditorFeature): void => {
  const { name } = feature;

  if (!/^[a-z][a-z0-9]*(-[a-z0-9]+)*$/.test(name)) {
    throw new Error(`sl-rich-text-editor: the feature name "${name}" is not in kebab-case.`);
  } else if (name === 'default' || isBuiltIn(name) || registered.has(name)) {
    throw new Error(`sl-rich-text-editor: there already is a feature with the name "${name}".`);
  }

  registered.set(name, feature);
  listeners.forEach(listener => listener(name));
};

/** Calls the listener with the name of each feature that is registered, until the signal aborts. */
export const onFeatureRegistered = (
  listener: (name: string) => void,
  signal: AbortSignal
): void => {
  listeners.add(listener);
  signal.addEventListener('abort', () => listeners.delete(listener), { once: true });
};

/** Whether the value names a feature that is registered now, but isn't in the given set. */
export const hasNewFeature = (
  value: RichTextEditorFeatures | undefined,
  features: Set<string>
): boolean => {
  const missing = toTokens(value).some(
    token => typeof token === 'string' && registered.has(token) && !features.has(token)
  );

  // It may be missing because it is also removed.
  return missing && [...resolveFeatures(value)].some(name => !features.has(name));
};

/**
 * Resolves a `features` value into a set of names. The value holds tokens, read left to right: a
 * name or a feature adds that feature, `default` adds the standard set and `-name` removes one. An
 * empty or missing value means `default`. Unknown names log a warning and are skipped.
 */
export const resolveFeatures = (value?: RichTextEditorFeatures | null): Set<string> => {
  const tokens = toTokens(value),
    features = new Set<string>();

  if (tokens.length === 0) {
    tokens.push('default');
  }

  for (const token of tokens) {
    if (typeof token !== 'string') {
      if (isBuiltIn(token.name)) {
        console.warn(
          `sl-rich-text-editor: "${token.name}" is the name of a built-in feature, so your feature is ignored.`
        );
      } else {
        features.add(token.name);
      }

      continue;
    }

    const remove = token.startsWith('-'),
      name = remove ? token.slice(1) : token,
      known = isBuiltIn(name) || registered.has(name) || features.has(name),
      names = name === 'default' ? DEFAULT_FEATURES : known ? [name] : undefined;

    if (!names) {
      console.warn(
        SEPARATE_FEATURES.includes(name)
          ? `sl-rich-text-editor: the "${name}" feature is ignored because it is not registered. Import it from "@sl-design-system/rich-text-editor/features/${name}.js" and add it with RichTextEditor.register().`
          : `sl-rich-text-editor: unknown feature "${name}" is ignored. Add your own features with RichTextEditor.register().`
      );
      continue;
    }

    names.forEach(feature => (remove ? features.delete(feature) : features.add(feature)));
  }

  return features;
};

/** The built-in features outside the default set. */
const OPT_IN_FEATURES: Record<string, EditorFeature> = {
  code: codeFeature,
  'character-count': characterCountFeature
};

/**
 * Returns what the given features add to the editor, in the order of their toolbar buttons: first
 * the built-in ones, then the others in the order they are named. A feature in the value itself
 * goes before a registered one with the same name.
 */
export const getOptInFeatures = (
  names: Set<string>,
  value?: RichTextEditorFeatures | null
): EditorFeature[] => {
  const local = new Map<string, EditorFeature>();

  toTokens(value).forEach(token => {
    if (typeof token !== 'string') {
      local.set(token.name, token);
    }
  });

  return [
    ...EDITOR_FEATURES.filter(name => names.has(name)).flatMap(name => OPT_IN_FEATURES[name] ?? []),
    ...[...names]
      .filter(name => !isBuiltIn(name))
      .map(name => local.get(name) ?? registered.get(name)!)
  ];
};
