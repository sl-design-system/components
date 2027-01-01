import { type Constructor } from '@open-wc/dedupe-mixin';
import { type ReactiveElement } from 'lit';

export interface ObserveAttributesMixinInterface {
  getProxyTarget(): HTMLElement | undefined;
  setAttributesTarget(target: HTMLElement): void;
}

/**
 * Mixin that is used to rewrite aria attributes in the component (based on the observedAttributes)
 * to the focusable target element.
 */
export function ObserveAttributesMixin<
  T extends Constructor<ReactiveElement> & { observedAttributes?: string[] }
>(
  constructor: T,
  observedAttributes: string[] = []
): T & Constructor<ObserveAttributesMixinInterface> {
  class ObserveAttributesImpl extends constructor {
    #targetElement?: HTMLElement;

    static override get observedAttributes(): string[] {
      return [...(super.observedAttributes ?? []), ...observedAttributes];
    }

    /** @internal */
    getProxyTarget(): HTMLElement | undefined {
      return this.#targetElement;
    }

    /** @internal */
    setAttributesTarget(target: HTMLElement): void {
      this.#targetElement = target;
    }

    override attributeChangedCallback(
      name: string,
      oldValue: string | null,
      newValue: string | null
    ): void {
      super.attributeChangedCallback(name, oldValue, newValue);

      requestAnimationFrame(() => {
        if (this.#targetElement && observedAttributes.includes(name)) {
          const value = this.getAttribute(name);

          if (value !== null) {
            this.#targetElement.setAttribute(name, value);
            this.removeAttribute(name);
          }
        }
      });
    }
  }

  return ObserveAttributesImpl;
}
