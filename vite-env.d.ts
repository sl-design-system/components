/// <reference types="vite/client" />

declare module '*.css' {
  const css: CSSStyleSheet;
  export default css;
}

// The polyfill has no type declarations; it is only imported for its side effects.
declare module '@github/arianotify-polyfill';

// TODO: Remove once `ariaNotify()` is part of TypeScript's DOM lib. Not every browser supports it
// yet, so call it with optional chaining: `element.ariaNotify?.(...)`.
// https://developer.mozilla.org/en-US/docs/Web/API/Element/ariaNotify
interface AriaNotificationOptions {
  priority?: 'normal' | 'high';
}

interface Element {
  ariaNotify(announcement: string, options?: AriaNotificationOptions): void;
}

interface Document {
  ariaNotify(announcement: string, options?: AriaNotificationOptions): void;
}
