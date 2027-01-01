import { type ScopedElementsMap } from '@open-wc/scoped-elements/lit-element.js';
import { Option, OptionGroup } from '@sl-design-system/listbox';
import { Select } from '@sl-design-system/select';
import { type CSSResultGroup } from 'lit';
import styles from './fallback-select.css' with { type: 'css' };
import {
  cloneContent,
  copyAttributes,
  flattenOptions,
  getGroupLabel,
  isDisabled,
  isNativeGroup,
  isNativeOption,
  isOption,
  isSelected,
  reconcileChildren
} from './option-source.js';

/** Marks the elements that are created by the fallback, to tell them apart from the originals. */
const MIRROR_ATTRIBUTE = 'data-mirror';

/**
 * The current `<sl-select>`, extended to understand native `<option>`, `<optgroup>` and `<hr>`
 * elements. It is used in browsers that can't style a native `<select>` yet.
 *
 * With `<sl-option>` children this is exactly the current `<sl-select>`. With native options, it
 * adds an `<sl-option>` for every `<option>` and hides the original.
 */
// oxlint-disable-next-line typescript/no-explicit-any
export class FallbackSelect<T = any> extends Select<T> {
  /** @internal */
  static override get scopedElements(): ScopedElementsMap {
    return { ...super.scopedElements, 'sl-option': Option, 'sl-option-group': OptionGroup };
  }

  /** @internal */
  static override styles: CSSResultGroup = [Select.styles, styles];

  /** The HTML that was last copied from a source, to tell whether it has changed. */
  #content = new WeakMap<Element, string>();

  /** Mirrors by their source. */
  #mirrors = new WeakMap<Element, Element>();

  /** Detects changes to the native options. */
  #sourceObserver = new MutationObserver(() => this.#mirrorNativeOptions());

  override connectedCallback(): void {
    super.connectedCallback();

    this.#mirrorNativeOptions();
  }

  override disconnectedCallback(): void {
    this.#sourceObserver.disconnect();

    super.disconnectedCallback();
  }

  #mirrorNativeOptions(): void {
    const sources = [...this.children].filter(
        element => !element.slot && !element.hasAttribute(MIRROR_ATTRIBUTE)
      ),
      hasNativeOptions = flattenOptions(sources).some(isNativeOption);

    // Our own changes should not trigger the observer
    this.#sourceObserver.disconnect();

    reconcileChildren(
      this,
      hasNativeOptions ? this.#mirrorAll(sources) : [],
      [...this.children].filter(element => element.hasAttribute(MIRROR_ATTRIBUTE))
    );

    if (hasNativeOptions) {
      this.elementInternals.states.add('mirrored');

      for (const source of sources) {
        this.#sourceObserver.observe(source, {
          attributes: true,
          characterData: true,
          childList: true,
          subtree: true
        });
      }
    } else {
      this.elementInternals.states.delete('mirrored');
    }

    this.#sourceObserver.observe(this, { childList: true });
  }

  #mirrorAll(sources: Element[]): Element[] {
    return sources.flatMap(source => {
      if (isNativeOption(source)) {
        return this.#mirrorOption(source);
      } else if (isNativeGroup(source)) {
        return this.#mirrorGroup(source);
      } else if (isOption(source) || source instanceof HTMLHRElement) {
        return this.#getOrCreate(source, () => source.cloneNode(true) as Element);
      } else {
        return [];
      }
    });
  }

  #mirrorGroup(source: HTMLOptGroupElement): OptionGroup {
    const mirror = this.#getOrCreate(source, () =>
      this.shadowRoot!.createElement('sl-option-group')
    );

    mirror.label = getGroupLabel(source);
    reconcileChildren(mirror, this.#mirrorAll([...source.children]));

    return mirror;
  }

  #mirrorOption(source: HTMLOptionElement): Option {
    const mirror = this.#getOrCreate(source, () => {
      const option = this.shadowRoot!.createElement('sl-option');
      // Don't undo it when the user has cleared the value
      option.selected = (isSelected(source) && !this.dirty) || undefined;

      return option;
    });

    copyAttributes(source, mirror);
    mirror.disabled = isDisabled(source) || undefined;
    // The select observes the attribute of the selected option
    mirror.setAttribute('value', source.value);

    if (this.#content.get(source) !== source.innerHTML) {
      this.#content.set(source, source.innerHTML);
      mirror.replaceChildren(...cloneContent(source));
    }

    return mirror;
  }

  #getOrCreate<T extends Element>(source: Element, create: () => T): T {
    let mirror = this.#mirrors.get(source) as T | undefined;

    if (!mirror) {
      mirror = create();
      mirror.setAttribute(MIRROR_ATTRIBUTE, '');

      this.#mirrors.set(source, mirror);
    }

    return mirror;
  }
}
