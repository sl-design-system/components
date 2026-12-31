import { type Constructor, dedupeMixin } from '@open-wc/dedupe-mixin';
import { type PropertyValues, type ReactiveElement } from 'lit';
import { type ElementInternalsMixinInterface } from './element-internals.js';

export interface DisabledMixinInterface {
  /** @internal Whether the element is disabled, either by itself or by a `<fieldset disabled>`. */
  readonly isDisabled: boolean;

  /** @internal */
  formDisabledCallback(disabled: boolean): void;
}

/**
 * Returns the `<fieldset>` ancestors of the element. Just like in the browser itself, this does not
 * cross shadow boundaries.
 */
export function getFieldsets(element: Element): HTMLFieldSetElement[] {
  const fieldsets: HTMLFieldSetElement[] = [];

  let fieldset = element.parentElement?.closest('fieldset');
  while (fieldset) {
    fieldsets.push(fieldset);
    fieldset = fieldset.parentElement?.closest('fieldset');
  }

  return fieldsets;
}

/**
 * Returns whether the element is disabled by one of its `<fieldset>` ancestors. Elements inside the
 * first `<legend>` of a fieldset are not disabled by that fieldset.
 */
export function isDisabledByFieldset(element: Element): boolean {
  return getFieldsets(element).some(
    fieldset => fieldset.disabled && !fieldset.querySelector(':scope > legend')?.contains(element)
  );
}

const Mixin = <T extends Constructor<ReactiveElement>>(
  constructor: T
): T & Constructor<DisabledMixinInterface> => {
  class DisabledImpl extends constructor {
    /** Only used by elements that aren't form-associated. */
    #fieldsetObserver?: MutationObserver;

    /** The value of `isDisabled` during the last update. */
    #wasDisabled = false;

    /**
     * This is deliberately not stored: `formDisabledCallback` is also called while Lit reflects the
     * `disabled` property, and any reactive property that changes at that point won't cause an
     * update.
     *
     * @internal
     */
    get isDisabled(): boolean {
      return !!(this as { disabled?: boolean }).disabled || isDisabledByFieldset(this);
    }

    /** @internal */
    override connectedCallback(): void {
      super.connectedCallback();

      if ((this.constructor as { formAssociated?: boolean }).formAssociated) {
        return;
      }

      // The browser only calls `formDisabledCallback` for form-associated elements
      const fieldsets = getFieldsets(this);
      if (fieldsets.length) {
        this.#fieldsetObserver = new MutationObserver(() => this.requestUpdate());

        fieldsets.forEach(fieldset =>
          this.#fieldsetObserver!.observe(fieldset, { attributeFilter: ['disabled'] })
        );
      }

      // The element may have been moved in or out of a disabled fieldset
      if (this.isDisabled !== this.#wasDisabled) {
        this.requestUpdate();
      }
    }

    /** @internal */
    override disconnectedCallback(): void {
      this.#fieldsetObserver?.disconnect();
      this.#fieldsetObserver = undefined;

      super.disconnectedCallback();
    }

    /** @internal */
    formDisabledCallback(_disabled: boolean): void {
      this.requestUpdate();
    }

    /** @internal */
    override willUpdate(changes: PropertyValues): void {
      const isDisabled = this.isDisabled;

      if (isDisabled !== this.#wasDisabled) {
        // Allow components to use `changes.has('isDisabled')`
        changes.set('isDisabled', this.#wasDisabled);
        this.#wasDisabled = isDisabled;

        // Not using `@cssState` here, because it requires the element to have element internals
        const { elementInternals } = this as Partial<ElementInternalsMixinInterface>;
        if (isDisabled) {
          elementInternals?.states.add('disabled');
        } else {
          elementInternals?.states.delete('disabled');
        }
      }

      super.willUpdate(changes);
    }
  }

  return DisabledImpl;
};

/**
 * Mixin for elements with a `disabled` property that also need to be disabled when they are inside
 * a `<fieldset disabled>`. The `disabled` property only ever contains what has been set on the
 * element itself; use `isDisabled` to know if the element is actually disabled:
 *
 * ```ts
 * class MyElement extends DisabledMixin(ElementInternalsMixin(LitElement)) {
 *   @property({ type: Boolean, reflect: true }) disabled?: boolean;
 *
 *   override render(): TemplateResult {
 *     return html`<input ?disabled=${this.isDisabled} />`;
 *   }
 * }
 * ```
 *
 * If the element has the `ElementInternalsMixin` applied, the `disabled` CSS state is set while the
 * element is disabled. Style it using `:host(:state(disabled))` instead of `:host([disabled])`.
 */
export const DisabledMixin = dedupeMixin(Mixin);
