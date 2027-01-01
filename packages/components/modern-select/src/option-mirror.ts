import {
  cloneContent,
  copyAttributes,
  getGroupLabel,
  getOptionValue,
  isDisabled,
  isGroup,
  isOption,
  reconcileChildren
} from './option-source.js';

/**
 * Keeps a copy of the options in the light DOM of the select (the sources) inside a native
 * `<select>`.
 *
 * Copying is necessary because a `<select>` only considers its DOM descendants to be options: it
 * ignores options that are slotted into it. Moving the options instead would take them away from
 * the framework that rendered them.
 *
 * Mirrors are reused between updates, so changing one option does not affect the focus or the
 * selectedness of the others.
 */
export class OptionMirror {
  /** The HTML that was last copied from a source, to tell whether it has changed. */
  #content = new WeakMap<Element, string>();

  /** Mirrors by their source. */
  #mirrors = new WeakMap<Element, HTMLElement>();

  /** Sources by their mirror. */
  #sources = new WeakMap<Element, HTMLElement>();

  getMirror(source?: Element): HTMLOptionElement | undefined {
    return source ? (this.#mirrors.get(source) as HTMLOptionElement | undefined) : undefined;
  }

  getSource(mirror?: Element): HTMLElement | undefined {
    return mirror ? this.#sources.get(mirror) : undefined;
  }

  /**
   * Updates the container so it reflects the sources.
   *
   * @param leading Elements that are not a mirror, but have to come before them.
   */
  sync(sources: Element[], container: Element, leading: Element[] = []): void {
    reconcileChildren(container, [...leading, ...this.#mirrorAll(sources)]);
  }

  #mirrorAll(sources: Element[]): HTMLElement[] {
    return sources.flatMap((source): HTMLElement | HTMLElement[] => {
      if (isOption(source)) {
        return this.#mirrorOption(source);
      } else if (isGroup(source)) {
        return this.#mirrorGroup(source);
      } else if (source instanceof HTMLHRElement) {
        return this.#getOrCreate(source, 'hr');
      } else {
        return [];
      }
    });
  }

  #mirrorGroup(source: HTMLElement): HTMLOptGroupElement {
    const mirror = this.#getOrCreate(source, 'optgroup'),
      label = getGroupLabel(source) ?? '',
      legend =
        mirror.querySelector<HTMLLegendElement>(':scope > legend') ??
        document.createElement('legend');

    copyAttributes(source, mirror);
    mirror.disabled = isDisabled(source);

    // The attribute is used when the operating system renders the options, the legend when we do.
    // Without a legend, Safari reserves space for the label even if there is none.
    mirror.label = label;
    legend.hidden = !label;
    legend.textContent = label;

    reconcileChildren(mirror, [legend, ...this.#mirrorAll([...source.children])]);

    return mirror;
  }

  #mirrorOption(source: HTMLElement): HTMLOptionElement {
    const mirror = this.#getOrCreate(source, 'option');

    copyAttributes(source, mirror);
    mirror.disabled = isDisabled(source);
    // oxlint-disable-next-line typescript/no-base-to-string
    mirror.value = String(getOptionValue(source) ?? '');

    if (this.#content.get(source) !== source.innerHTML) {
      this.#content.set(source, source.innerHTML);
      mirror.replaceChildren(...cloneContent(source));
    }

    return mirror;
  }

  #getOrCreate<K extends keyof HTMLElementTagNameMap>(
    source: HTMLElement,
    tagName: K
  ): HTMLElementTagNameMap[K] {
    let mirror = this.#mirrors.get(source) as HTMLElementTagNameMap[K] | undefined;

    if (!mirror) {
      mirror = document.createElement(tagName);

      this.#mirrors.set(source, mirror);
      this.#sources.set(mirror, source);
    }

    return mirror;
  }
}
