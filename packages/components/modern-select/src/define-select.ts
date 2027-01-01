import { ModernSelect } from './modern-select.js';

/** Whether this browser supports `<select>` with `appearance: base-select`. */
export const supportsCustomizableSelect = (): boolean => CSS.supports('appearance', 'base-select');

/**
 * Registers the select that fits this browser:
 *
 * - `ModernSelect`, based on the native `<select>`, when the browser supports customizing it.
 * - `FallbackSelect`, based on the current `<sl-select>`, when it does not. That code is only
 *   downloaded by those browsers, so there the element is upgraded asynchronously.
 *
 * Does nothing when the tag name has already been registered.
 */
export async function defineSelect(tagName = 'sl-select'): Promise<void> {
  if (customElements.get(tagName)) {
    return;
  }

  // A constructor can only be registered once; subclass so it can be used for several tag names.
  if (supportsCustomizableSelect()) {
    customElements.define(tagName, class extends ModernSelect {});

    return;
  }

  const { FallbackSelect } = await import('./fallback-select.js');

  // Somebody else may have registered the tag name while the fallback was loading
  if (!customElements.get(tagName)) {
    customElements.define(tagName, class extends FallbackSelect {});
  }
}
