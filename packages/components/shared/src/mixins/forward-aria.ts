import { type Constructor } from '@open-wc/dedupe-mixin';
import { type ReactiveElement } from 'lit';

export interface ForwardAriaMixinInterface {
  getProxyTarget(): HTMLElement | undefined;
  hasAccessibleName(): boolean;
  setProxyTarget(target: HTMLElement): void;
}

const ELEMENT_REFERENCES: Record<string, keyof ARIAMixin> = {
  'aria-activedescendant': 'ariaActiveDescendantElement',
  'aria-controls': 'ariaControlsElements',
  'aria-describedby': 'ariaDescribedByElements',
  'aria-details': 'ariaDetailsElements',
  'aria-labelledby': 'ariaLabelledByElements',
  'aria-owns': 'ariaOwnsElements'
};

/**
 * The attribute `<sl-label>` sets on a form control to communicate the id of its `<label>` element.
 * A `<label for="...">` can only point at an element in the same tree, so when the control renders
 * its actual form control element in the shadow DOM the native association never reaches it. This
 * attribute is treated as an `aria-labelledby` so the label is forwarded to the target as an
 * element reference, which does cross the shadow boundary.
 */
const LABEL_ID_ATTRIBUTE = 'data-label-id';

/** The attributes that give the element an accessible name; see `hasAccessibleName()`. */
const NAME_ATTRIBUTES = ['aria-label', 'aria-labelledby', LABEL_ID_ATTRIBUTE];

/** Returns whether the attribute is one this mixin forwards to the target. */
const isForwardable = (name: string): boolean =>
  name.startsWith('aria-') || name === LABEL_ID_ATTRIBUTE;

/** Returns the element reference property an attribute forwards to, if any. */
const elementReference = (name: string): keyof ARIAMixin | undefined =>
  name === LABEL_ID_ATTRIBUTE ? 'ariaLabelledByElements' : ELEMENT_REFERENCES[name];

/**
 * Returns the elements the _other_ forwarded attributes contributed to the same element reference
 * property. Two attributes can end up in the same property and point at the same element:
 * `data-label-id` and `aria-labelledby` both feed `ariaLabelledByElements` and may reference the
 * same `<sl-label>`. Clearing one contribution must not remove an element the other still owns.
 */
const referencesOwnedByOthers = (
  forwarded: Map<string, Element[]> | undefined,
  name: string,
  prop: keyof ARIAMixin
): Set<Element> => {
  const owned = new Set<Element>();

  for (const [attribute, elements] of forwarded ?? []) {
    if (attribute !== name && elementReference(attribute) === prop) {
      for (const element of elements) {
        owned.add(element);
      }
    }
  }

  return owned;
};

function setAriaDisabled(target: HTMLElement, value: string | null): void {
  target.ariaDisabled = value === 'true' ? 'true' : null;
}

/**
 * Mixin that forwards ARIA attributes from a custom element host to a target element inside its
 * shadow DOM. This is necessary because screen readers cannot pierce the shadow boundary, so ARIA
 * attributes set on the host (e.g. by a consumer) must be forwarded to the actual interactive
 * element (e.g. a native `<button>`).
 *
 * The host calls `setProxyTarget(element)` (typically in `firstUpdated`) to designate the element
 * that should receive the forwarded attributes.
 *
 * There are two categories of ARIA attributes:
 *
 * - **Reference attributes** like `aria-labelledby` and `aria-describedby` point to other elements by
 *   ID. These are resolved to actual DOM elements and set via the corresponding element reference
 *   properties (e.g. `ariaLabelledByElements`) on the target.
 * - **Value attributes** like `aria-label` and `aria-disabled` are simple strings and are forwarded
 *   as regular attributes on the target.
 *
 * In both cases the attribute is removed from the host after forwarding, so the host element does
 * not expose duplicate or stale ARIA information.
 *
 * **`ariaDisabled` property:** The mixin intercepts the `ariaDisabled` property directly so that
 * both setting and clearing it are forwarded to the target. Setting `ariaDisabled` to `'true'` adds
 * `aria-disabled="true"` on the target; setting it to `null` (or any value other than `'true'`)
 * removes `aria-disabled` from the target. This is necessary because the `MutationObserver` path
 * cannot detect attribute _removal_ and would otherwise leave the target in a stale disabled
 * state.
 *
 * **Nesting:** When two components using this mixin are nested (e.g. `<sl-menu-button>` containing
 * `<sl-button>`), the outer mixin sets element reference properties on the inner host. The inner
 * host intercepts these property assignments and forwards them to its own target, so references
 * propagate all the way to the deepest native element.
 *
 * **Observed attributes:** Pass an array of attribute names to forward only those. When omitted,
 * all `aria-*` attributes are forwarded automatically using a MutationObserver.
 *
 * **`data-label-id`:** The attribute `<sl-label>` sets on a form control is forwarded as if it were
 * `aria-labelledby`, so the `<label>` reaches a target inside the shadow DOM, where a `<label
 * for="...">` cannot. Unlike the ARIA attributes it is left on the host, since `<sl-label>` manages
 * it.
 *
 * **Rendering:** the host can render based on the ARIA information it received, so a forward that
 * changes what the target exposes requests an update. `hasAccessibleName()` answers whether the
 * element is named from the outside, which is how a component decides whether its tooltip should
 * label or describe it.
 */
export function ForwardAriaMixin<
  T extends Constructor<ReactiveElement> & { observedAttributes?: string[] }
>(constructor: T, observedAttributes?: string[]): T & Constructor<ForwardAriaMixinInterface> {
  // Build the set of element reference properties (e.g. ariaLabelledByElements) that
  // correspond to the observed attributes. These need prototype-level property interceptors
  // to support nesting (see the defineProperty loop below).
  const interceptedProps = new Set<keyof ARIAMixin>();
  if (observedAttributes) {
    for (const attr of observedAttributes) {
      const prop = elementReference(attr);
      if (prop) {
        interceptedProps.add(prop);
      }
    }
  } else {
    for (const prop of Object.values(ELEMENT_REFERENCES)) {
      interceptedProps.add(prop);
    }
  }

  // WeakMaps keyed by instance so private state is accessible from both the class
  // methods and the defineProperty interceptors (which can't access #private fields).
  const targetElements = new WeakMap<ForwardAriaImpl, HTMLElement>(),
    propertyStorage = new WeakMap<ForwardAriaImpl, Map<string, Element[] | Element | null>>(),
    ariaDisabledStorage = new WeakMap<ForwardAriaImpl, string | null>(),
    // Tracks which elements each attribute forward contributed to the target's element
    // reference properties, so a re-forward or removal only replaces our own references
    // and leaves references added by others (e.g. a tooltip registering itself) intact.
    forwardedElementsStorage = new WeakMap<ForwardAriaImpl, Map<string, Element[]>>();

  class ForwardAriaImpl extends constructor {
    /** Set while `#forwardAttributes()` cleans up the host attribute it just forwarded. */
    #forwarding = false;

    /** Set while `setProxyTarget()` flushes what was set before the target existed. */
    #initializing = false;

    #observer?: MutationObserver;
    #pendingAttributes = new Set<string>();

    static override get observedAttributes(): string[] {
      return [...(super.observedAttributes ?? []), ...(observedAttributes ?? [])];
    }

    /** @internal */
    getProxyTarget(): HTMLElement | undefined {
      return targetElements.get(this);
    }

    /**
     * Returns whether the element is given an accessible name from the outside: an `aria-label`, an
     * `aria-labelledby`, or the `<label>` of an `<sl-label>`. A name the element gets from its own
     * content is not visible from here; that is up to the component itself.
     *
     * Only the references this mixin forwarded count. Anything else that registered itself on the
     * target - an `<sl-tooltip>` adding itself to `ariaLabelledByElements`, for example - is not a
     * name from the outside, so a component can use this to decide whether its tooltip should label
     * or describe it without that decision feeding back into itself.
     *
     * @internal
     */
    hasAccessibleName(): boolean {
      // Until the attributes are forwarded, they are still on the host.
      if (NAME_ATTRIBUTES.some(name => this.getAttribute(name))) {
        return true;
      }

      const target = targetElements.get(this);
      if (!target) {
        return false;
      }

      // `aria-label` is forwarded as a plain attribute, the other two as element references.
      const forwarded = forwardedElementsStorage.get(this);
      if (
        target.getAttribute('aria-label') ||
        NAME_ATTRIBUTES.some(name => forwarded?.get(name)?.length)
      ) {
        return true;
      }

      // Nesting: a component using this mixin around this one resolved its `aria-labelledby` and
      // set the element references as a property.
      const labelledBy = propertyStorage.get(this)?.get('ariaLabelledByElements');

      return Array.isArray(labelledBy) ? labelledBy.length > 0 : !!labelledBy;
    }

    /** @internal */
    setProxyTarget(target: HTMLElement): void {
      targetElements.set(this, target);

      // What is flushed below was already set on the host during the render that created the
      // target, so it does not need a rerender; requesting one from `firstUpdated()` would only
      // schedule a wasted update.
      this.#initializing = true;

      // Forward any element reference properties that were set before the target was available.
      // Empty values are skipped: components may call this again on an already initialized target
      // (a checkbox re-syncs its input on every change, for example), and replaying "no references"
      // would clobber references the target set on itself, since assigning null or an empty array
      // reflects a removed or empty attribute.
      const stored = propertyStorage.get(this);
      if (stored) {
        for (const [prop, value] of stored) {
          if (value === null || (Array.isArray(value) && value.length === 0)) {
            continue;
          }

          (target as unknown as Record<string, Element[] | Element | null>)[prop] = value;
        }
      }

      // Forward ariaDisabled if it was set via property before the target was available
      if (ariaDisabledStorage.has(this)) {
        const value = ariaDisabledStorage.get(this) ?? null;
        setAriaDisabled(target, value);
      }

      // Forward any attributes that were set before the target was available
      this.#forwardAttributes();

      this.#initializing = false;
    }

    override connectedCallback(): void {
      super.connectedCallback();

      // When no explicit list of attributes is provided, use a MutationObserver to
      // catch any aria-* attribute that gets set on the host (including ones set
      // before the element upgraded or before the target is available).
      if (!observedAttributes) {
        // Collect any aria-* attributes already present on the element
        for (const { name } of this.attributes) {
          if (isForwardable(name)) {
            this.#pendingAttributes.add(name);
          }
        }

        this.#observer = new MutationObserver(mutations => {
          for (const { attributeName } of mutations) {
            if (attributeName && isForwardable(attributeName)) {
              this.#pendingAttributes.add(attributeName);
            }
          }

          this.#forwardAttributes();
        });
        this.#observer.observe(this, { attributes: true });
      }
    }

    override disconnectedCallback(): void {
      this.#observer?.disconnect();
      this.#observer = undefined;

      super.disconnectedCallback();
    }

    override attributeChangedCallback(
      name: string,
      oldValue: string | null,
      newValue: string | null
    ): void {
      super.attributeChangedCallback(name, oldValue, newValue);

      // Only intercept attributes from our explicit list (the MutationObserver
      // path handles the "observe everything" case in connectedCallback).
      if (observedAttributes?.includes(name) && newValue !== null) {
        this.#pendingAttributes.add(name);
        this.#forwardAttributes();
      }
    }

    override removeAttribute(name: string): void {
      if (observedAttributes ? observedAttributes.includes(name) : isForwardable(name)) {
        // Always remove from pending so a queued forward doesn't re-add it.
        this.#pendingAttributes.delete(name);

        // #forwardAttributes removes the attribute from the host after forwarding it; the proxy
        // was just set correctly, so leave it alone. Only an external removal should clear the
        // proxy. The attribute being present on the host cannot be used to tell the two apart:
        // when the host is observed by MutationObserver, a `setAttribute` followed by a
        // `removeAttribute` in the same task removes an attribute that was never forwarded, and
        // the proxy would keep the previously forwarded value.
        if (!this.#forwarding) {
          const target = targetElements.get(this);
          if (target) {
            if (name === 'aria-disabled') {
              setAriaDisabled(target, null);
              ariaDisabledStorage.set(this, null);
            } else {
              const elementsProp = elementReference(name);
              if (elementsProp?.endsWith('Elements')) {
                const forwarded = forwardedElementsStorage.get(this),
                  stillOwned = referencesOwnedByOthers(forwarded, name, elementsProp),
                  // Only drop what this attribute alone contributed; an element another
                  // forwarded attribute also references stays.
                  previous = (forwarded?.get(name) ?? []).filter(el => !stillOwned.has(el)),
                  current =
                    (target as unknown as Record<string, Element[] | null>)[elementsProp] ?? [],
                  remaining = current.filter(el => !previous.includes(el));

                (target as unknown as Record<string, Element[] | null>)[elementsProp] =
                  remaining.length ? remaining : null;
                forwarded?.delete(name);
              } else if (elementsProp) {
                (target as unknown as Record<string, Element | null>)[elementsProp] = null;
              } else {
                target.removeAttribute(name);
              }
            }

            // The target lost ARIA information the host renders from; see `#forwardAttributes()`.
            this.requestUpdate();
          }
        }
      }

      super.removeAttribute(name);
    }

    #forwardAttributes(): void {
      const targetElement = targetElements.get(this);

      if (!targetElement || this.#pendingAttributes.size === 0) {
        return;
      }

      // Resolve IDs from the host's root (light DOM document or parent shadow root),
      // not from our own shadow root.
      const root = this.getRootNode() as Document | ShadowRoot;

      // Whether the target ends up with different ARIA information than it had before. Forwarding
      // the same value again (the same `data-label-id` on every render of an `<sl-label>`, for
      // example) leaves it unchanged.
      let changed = false;

      for (const name of this.#pendingAttributes) {
        const value = this.getAttribute(name);
        if (!value) {
          continue;
        }

        const elementsProp = elementReference(name);
        if (elementsProp) {
          // Reference attribute: resolve space-separated IDs to DOM elements and
          // assign via the element reference property (singular or plural).
          const elements = value
            .split(/\s+/)
            .map(id => root.querySelector<HTMLElement>(`#${CSS.escape(id)}`))
            .filter((el): el is HTMLElement => el !== null);

          if (elementsProp.endsWith('Elements')) {
            let forwarded = forwardedElementsStorage.get(this);
            if (!forwarded) {
              forwarded = new Map();
              forwardedElementsStorage.set(this, forwarded);
            }

            const previous = forwarded.get(name) ?? [],
              current =
                (targetElement as unknown as Record<string, Element[] | null>)[elementsProp] ?? [],
              stillOwned = referencesOwnedByOthers(forwarded, name, elementsProp),
              ours = new Set<Element>([...previous.filter(el => !stillOwned.has(el)), ...elements]);

            changed ||=
              previous.length !== elements.length ||
              previous.some((element, index) => element !== elements[index]);

            // Keep references added by others (including the ones forwarded for another
            // attribute), but replace the ones from our previous forward of this attribute
            (targetElement as unknown as Record<string, Element[]>)[elementsProp] = [
              ...current.filter(el => !ours.has(el)),
              ...elements
            ];

            forwarded.set(name, elements);
          } else {
            const element = elements[0] ?? null;

            changed ||=
              (targetElement as unknown as Record<string, Element | null>)[elementsProp] !==
              element;

            (targetElement as unknown as Record<string, Element | null>)[elementsProp] = element;
          }
        } else {
          changed ||= targetElement.getAttribute(name) !== value;

          targetElement.setAttribute(name, value);
        }

        // Leave `data-label-id` in place: it is not ARIA information that would be duplicated on
        // the host, and `<sl-label>` owns the attribute; it sets and removes it as the form control
        // it labels changes.
        if (name !== LABEL_ID_ATTRIBUTE) {
          this.#forwarding = true;
          this.removeAttribute(name);
          this.#forwarding = false;
        }
      }

      this.#pendingAttributes.clear();

      // The forwarded attributes are part of what the host renders from: whether it has an
      // accessible name, for one. The MutationObserver that picked them up bypasses Lit, so the
      // update that reflects the new ARIA information has to be requested here.
      if (changed && !this.#initializing) {
        this.requestUpdate();
      }
    }
  }

  // Intercept the ariaDisabled property so that setting it to null/false removes
  // aria-disabled from the target, which the MutationObserver/attributeChangedCallback
  // path cannot do (it skips null attribute values in #forwardAttributes).
  Object.defineProperty(ForwardAriaImpl.prototype, 'ariaDisabled', {
    configurable: true,
    enumerable: true,
    get(this: ForwardAriaImpl): string | null {
      return ariaDisabledStorage.get(this) ?? null;
    },
    set(this: ForwardAriaImpl, value: string | null) {
      ariaDisabledStorage.set(this, value);

      const target = targetElements.get(this);
      if (target) {
        const previous = target.ariaDisabled;

        setAriaDisabled(target, value);

        // The host may render based on this; see `#forwardAttributes()`.
        if (target.ariaDisabled !== previous) {
          this.requestUpdate();
        }
      }
    }
  });

  // Intercept element reference property assignments on the prototype. This is what
  // enables nesting: when a parent mixin resolves e.g. aria-labelledby to elements and
  // sets ariaLabelledByElements on this host, the setter stores the value *and* forwards
  // it to our own proxy target. If the target isn't available yet (it renders later),
  // the value is buffered in propertyStorage and flushed in setProxyTarget.
  for (const prop of interceptedProps) {
    Object.defineProperty(ForwardAriaImpl.prototype, prop, {
      configurable: true,
      enumerable: true,
      get(this: ForwardAriaImpl) {
        return propertyStorage.get(this)?.get(prop) ?? null;
      },
      set(this: ForwardAriaImpl, value: Element[] | Element | null) {
        let stored = propertyStorage.get(this);
        if (!stored) {
          stored = new Map();
          propertyStorage.set(this, stored);
        }
        stored.set(prop, value);

        const target = targetElements.get(this);
        if (target) {
          (target as unknown as Record<string, Element[] | Element | null>)[prop] = value;
        }
      }
    });
  }

  return ForwardAriaImpl;
}
