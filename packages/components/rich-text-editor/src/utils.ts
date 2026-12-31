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

/** Whether there is nothing in the document that a reader would see, such as text or an image. */
export const isEmptyDocument = (doc: Node): boolean => {
  let empty = !doc.textContent.trim();

  doc.descendants(node => {
    empty &&= node.isText || !node.isAtom || node.type.name === 'hardBreak';

    return empty;
  });

  return empty;
};

/** The kinds of address a link can have. Others, such as `javascript:`, can run code. */
const SAFE_PROTOCOLS = ['ftp:', 'http:', 'https:', 'mailto:', 'sms:', 'tel:'];

/** Whether a link can have the address. Addresses without a scheme are relative to the page. */
export const isSafeHref = (href: string): boolean => {
  try {
    // Reads the address like a browser does, which ignores the line breaks in `java\nscript:`.
    return SAFE_PROTOCOLS.includes(new URL(href, 'https://example.com').protocol);
  } catch {
    // Not an address, so a link with it goes nowhere.
    return true;
  }
};

/** Whether there is a maximum length. Zero is one as well. */
export const hasMaxLength = (maxLength?: number | null): maxLength is number =>
  typeof maxLength === 'number' && maxLength >= 0;

/**
 * Completes an address the way people type it: `example.com` becomes `https://example.com`, and an
 * email address becomes a `mailto:` link. An address that isn't safe becomes an empty string, and
 * anything else stays as it is.
 */
export const normalizeHref = (value: string): string => {
  const href = value.trim();

  if (/^[^\s@:/?#]+@[^\s@:/?#]+\.[^\s@:/?#]+$/.test(href)) {
    return `mailto:${href}`;
  }

  if (/^([\p{L}\d-]+\.)+\p{L}{2,}(:\d+)?([/?#]\S*)?$/u.test(href)) {
    return `https://${href}`;
  }

  return isSafeHref(href) ? href : '';
};
