import { type Constructor } from '@open-wc/dedupe-mixin';
import { type PropertyValues, type ReactiveElement } from 'lit';
import { property } from 'lit/decorators.js';
import { type ElementInternalsMixinInterface } from './element-internals.js';
import { type ForwardAriaMixinInterface } from './forward-aria.js';

export interface DisabledMixinInterface {
  disabled?: boolean;

  /** @internal */
  readonly actuallyDisabled: boolean;

  /** @internal */
  readonly interactive: boolean;

  /** @internal */
  formDisabledCallback(disabled: boolean): void;
}

/** Just like in the browser itself, this does not cross shadow boundaries. */
function getFieldsets(element: Element): HTMLFieldSetElement[] {
  const fieldsets: HTMLFieldSetElement[] = [];

  let fieldset = element.parentElement?.closest('fieldset');
  while (fieldset) {
    fieldsets.push(fieldset);
    fieldset = fieldset.parentElement?.closest('fieldset');
  }

  return fieldsets;
}

/** A fieldset does not disable the elements inside its first `<legend>`. */
function isDisabledByFieldset(element: Element): boolean {
  return getFieldsets(element).some(
    fieldset => fieldset.disabled && !fieldset.querySelector(':scope > legend')?.contains(element)
  );
}

function getProxyTarget(element: HTMLElement): HTMLElement | undefined {
  return (element as Partial<ForwardAriaMixinInterface>).getProxyTarget?.();
}

/**
 * Several components move `aria-disabled` from the host to an element inside of them, so follow
 * those elements until there is one that has the attribute.
 *
 * @internal
 */
export function isAriaDisabled(element: HTMLElement): boolean {
  const value = element.getAttribute('aria-disabled');
  if (value !== null) {
    return value === 'true';
  }

  const target = getProxyTarget(element);

  // Without a target, the property may have been set before the target has been rendered
  return target ? isAriaDisabled(target) : element.ariaDisabled === 'true';
}

/**
 * Mixin for form controls and buttons that can be disabled. There are 3 properties:
 *
 * - `disabled` works like it does on an `<input>`: it only contains what has been set on the element
 *   itself, and does not change when the element is inside a `<fieldset disabled>`.
 * - `actuallyDisabled` includes the fieldset. Use it to disable the elements that the component
 *   renders.
 * - `interactive` is `false` when the element is disabled, but also when it has
 *   `aria-disabled="true"`. Such an element can still be focused, but should ignore everything the
 *   user does. It does not include `readonly`.
 *
 * If the element has element internals, the `disabled` CSS state is set when it isn't interactive.
 *
 * ```ts
 * class MyElement extends DisabledMixin(ElementInternalsMixin(LitElement)) {
 *   override render(): TemplateResult {
 *     return html`<button
 *       @click=${this.#onClick}
 *       ?disabled=${this.actuallyDisabled}></button>`;
 *   }
 *
 *   #onClick(): void {
 *     if (!this.interactive) {
 *       return;
 *     }
 *   }
 * }
 * ```
 */
export function DisabledMixin<T extends Constructor<ReactiveElement>>(
  constructor: T
): T & Constructor<DisabledMixinInterface> {
  // The mixin has already been applied
  if ('actuallyDisabled' in constructor.prototype) {
    return constructor as T & Constructor<DisabledMixinInterface>;
  }

  class DisabledImpl extends constructor {
    /**
     * Not using `observedAttributes` for `aria-disabled`, because Chromium does not call
     * `attributeChangedCallback()` when the `ariaDisabled` property is set.
     */
    #observer = new MutationObserver(() => this.#onMutation());

    /** The element that `aria-disabled` is moved to, if it is being observed. */
    #observedTarget?: HTMLElement;

    /** The value of `actuallyDisabled` during the last update. */
    #wasDisabled = false;

    /** The value of `interactive` during the last update. */
    #wasInteractive = true;

    /** Whether the component is disabled; when set no interaction is possible. */
    @property({ type: Boolean, reflect: true }) disabled?: boolean;

    /**
     * Whether the element is disabled, either by itself or by a fieldset.
     *
     * This is not stored, because the browser also calls `formDisabledCallback()` while Lit
     * reflects `disabled`. Lit ignores reactive properties that change at that point.
     *
     * @internal
     */
    get actuallyDisabled(): boolean {
      return !!this.disabled || isDisabledByFieldset(this);
    }

    /** @internal Whether the user can interact with the element. */
    get interactive(): boolean {
      return !this.actuallyDisabled && !isAriaDisabled(this);
    }

    /** @internal */
    override connectedCallback(): void {
      super.connectedCallback();

      this.#observe();

      // The element may have been moved in or out of a disabled fieldset
      if (this.hasUpdated) {
        this.requestUpdate();
      }
    }

    /** @internal */
    override disconnectedCallback(): void {
      this.#observer.disconnect();

      super.disconnectedCallback();
    }

    /** @internal */
    formDisabledCallback(_disabled: boolean): void {
      this.requestUpdate();
    }

    /** @internal */
    override willUpdate(changes: PropertyValues): void {
      const { actuallyDisabled } = this;

      // Allow components to use `changes.has('actuallyDisabled')` and `changes.has('interactive')`
      if (actuallyDisabled !== this.#wasDisabled) {
        changes.set('actuallyDisabled', this.#wasDisabled);
        this.#wasDisabled = actuallyDisabled;
      }

      // Not using `@cssState` here, because it requires the element to have element internals
      const { elementInternals } = this as Partial<ElementInternalsMixinInterface>;
      const { interactive } = this;
      if (interactive !== this.#wasInteractive) {
        changes.set('interactive', this.#wasInteractive);
        this.#wasInteractive = interactive;
      }

      if (interactive) {
        elementInternals?.states.delete('disabled');
      } else {
        elementInternals?.states.add('disabled');
      }

      super.willUpdate(changes);
    }

    /** @internal */
    override updated(changes: PropertyValues): void {
      super.updated(changes);

      // The target is only available after the first update, and may be replaced later on. Wait
      // until the component is done, because it may set the target in its own `updated()`.
      queueMicrotask(() => {
        if (this.isConnected && this.#observedTarget !== getProxyTarget(this)) {
          this.#observe();
          this.#onMutation();
        }
      });
    }

    #observe(): void {
      this.#observer.disconnect();
      this.#observer.observe(this, { attributeFilter: ['aria-disabled'] });

      this.#observedTarget = getProxyTarget(this);
      if (this.#observedTarget) {
        this.#observer.observe(this.#observedTarget, { attributeFilter: ['aria-disabled'] });
      }

      // The browser only calls `formDisabledCallback()` for form-associated elements
      if (!(this.constructor as { formAssociated?: boolean }).formAssociated) {
        getFieldsets(this).forEach(fieldset =>
          // Observe the children as well, because another `<legend>` may become the first one
          this.#observer.observe(fieldset, { attributeFilter: ['disabled'], childList: true })
        );
      }
    }

    /** Components may set the same `aria-disabled` during every update, so ignore those. */
    #onMutation(): void {
      if (
        this.actuallyDisabled !== this.#wasDisabled ||
        this.interactive !== this.#wasInteractive
      ) {
        this.requestUpdate();
      }
    }
  }

  return DisabledImpl;
}
