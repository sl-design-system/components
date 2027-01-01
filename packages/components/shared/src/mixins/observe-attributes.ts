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
    /** The attributes that have been moved to the target, and their values. */
    #forwarded = new Map<string, string>();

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
      const replaced = this.#targetElement && this.#targetElement !== target;

      this.#targetElement = target;

      if (replaced) {
        this.requestUpdate();
      }
    }

    /** @internal */
    getForwardedAttribute(name: string): string | null {
      return this.#forwarded.get(name) ?? null;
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
            this.#forwarded.set(name, value);

            // Not `this.removeAttribute()`, because that also removes it from the target
            super.removeAttribute(name);
          }
        }
      });
    }

    /**
     * The attribute is no longer on the host after it has been moved, so also remove it from the
     * target. Leave it alone if something else has changed it in the meantime.
     */
    override removeAttribute(name: string): void {
      const value = this.#forwarded.get(name);

      if (value !== undefined) {
        this.#forwarded.delete(name);

        if (this.#targetElement?.getAttribute(name) === value) {
          this.#targetElement.removeAttribute(name);
        }
      }

      super.removeAttribute(name);
    }
  }

  // The native property only looks at the host, so it can't clear an attribute that has been moved
  if (observedAttributes.includes('aria-disabled')) {
    Object.defineProperty(ObserveAttributesImpl.prototype, 'ariaDisabled', {
      configurable: true,
      enumerable: true,
      get(this: ObserveAttributesImpl): string | null {
        return this.getAttribute('aria-disabled') ?? this.getForwardedAttribute('aria-disabled');
      },
      set(this: ObserveAttributesImpl, value: string | null) {
        if (value === null || value === undefined) {
          this.removeAttribute('aria-disabled');
        } else {
          this.setAttribute('aria-disabled', value);
        }
      }
    });
  }

  return ObserveAttributesImpl;
}
