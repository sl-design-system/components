import { isAriaDisabled } from './mixins/disabled.js';

/**
 * Lets a parent, such as a checkbox group, disable the elements inside it. When the parent is
 * enabled again, this only enables the elements that the parent disabled. Elements that were
 * already disabled by themselves stay that way.
 *
 * @internal
 */
export class DisabledElements {
  #ariaDisabledElements = new WeakSet<HTMLElement>();
  #elements = new WeakSet<{ disabled?: boolean }>();

  /** Call this when the parent is disabled or enabled, or when it has new elements. */
  update(elements: Iterable<{ disabled?: boolean }>, disabled?: boolean): void {
    for (const element of elements) {
      if (disabled && !element.disabled) {
        element.disabled = true;
        this.#elements.add(element);
      } else if (!disabled && this.#elements.delete(element)) {
        element.disabled = false;
      }
    }
  }

  /** Does the same as `update()`, for a parent with `aria-disabled="true"`. */
  updateAria(elements: Iterable<HTMLElement>, disabled?: boolean): void {
    for (const element of elements) {
      if (disabled && !isAriaDisabled(element)) {
        element.setAttribute('aria-disabled', 'true');
        this.#ariaDisabledElements.add(element);
      } else if (!disabled && this.#ariaDisabledElements.delete(element)) {
        element.removeAttribute('aria-disabled');
      }
    }
  }
}
