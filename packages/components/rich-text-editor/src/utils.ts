import { DOMParser, DOMSerializer, type Node, type Schema } from 'prosemirror-model';
import { type EditorState } from 'prosemirror-state';

/** Parses HTML in a template, where it is inert: images don't load and event handlers don't run. */
export const parseHTML = (value: string): HTMLTemplateElement => {
  const template = document.createElement('template');

  template.innerHTML = value;

  return template;
};

export const createContentNode = (schema: Schema, value = ''): Node =>
  DOMParser.fromSchema(schema).parse(parseHTML(value.trim()).content);

export const getHTML = (state: EditorState): string => {
  const fragment = DOMSerializer.fromSchema(state.schema).serializeFragment(state.doc.content),
    element = document.createElement('div');

  element.appendChild(fragment);

  return element.innerHTML;
};

/** The text in an HTML string. */
export const getText = (value: string): string => parseHTML(value).content.textContent ?? '';

/** Whether there is a maximum length. Zero is one as well. */
export const hasMaxLength = (maxLength?: number | null): maxLength is number =>
  typeof maxLength === 'number' && maxLength >= 0;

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
