import { DOMParser, DOMSerializer, type Node, type Schema } from 'prosemirror-model';
import { type EditorState } from 'prosemirror-state';

export const createContentNode = (schema: Schema, value = ''): Node => {
  const element = document.createElement('div');

  element.innerHTML = value.trim();

  return DOMParser.fromSchema(schema).parse(element);
};

export const getHTML = (state: EditorState): string => {
  const fragment = DOMSerializer.fromSchema(state.schema).serializeFragment(state.doc.content),
    element = document.createElement('div');

  element.appendChild(fragment);

  return element.innerHTML;
};

/** The text in an HTML string. */
export const getText = (value: string): string => {
  const template = document.createElement('template');

  template.innerHTML = value;

  return template.content.textContent ?? '';
};

/**
 * Completes an address the way people type it: `example.com` becomes `https://example.com`, and an
 * email address becomes a `mailto:` link. Anything else stays as it is.
 */
export const normalizeHref = (value: string): string => {
  const href = value.trim();

  if (/^[^\s@:/?#]+@[^\s@:/?#]+\.[^\s@:/?#]+$/.test(href)) {
    return `mailto:${href}`;
  }

  return /^([\p{L}\d-]+\.)+\p{L}{2,}(:\d+)?([/?#]\S*)?$/u.test(href) ? `https://${href}` : href;
};
