/**
 * Helpers for reading the options a developer has put in the light DOM of the select. Those can be
 * native `<option>`, `<optgroup>` and `<hr>` elements, or the `<sl-option>` and `<sl-option-group>`
 * elements the current `<sl-select>` uses.
 *
 * The `<sl-*>` elements are recognised by their tag name only. They don't have to be registered, so
 * markup for the current `<sl-select>` works without having to load `@sl-design-system/listbox`.
 */

/** Attributes that are copied from a source to its mirror. */
const MIRRORED_ATTRIBUTES = ['class', 'dir', 'hidden', 'label', 'lang', 'style', 'title'];

export const isNativeOption = (element: Element): element is HTMLOptionElement =>
  element instanceof HTMLOptionElement;

export const isNativeGroup = (element: Element): element is HTMLOptGroupElement =>
  element instanceof HTMLOptGroupElement;

export const isOption = (element: Element): element is HTMLElement =>
  isNativeOption(element) || element.localName === 'sl-option';

export const isGroup = (element: Element): element is HTMLElement =>
  isNativeGroup(element) || element.localName === 'sl-option-group';

/** Returns all options, including the ones in a group. */
export const flattenOptions = (elements: Element[]): HTMLElement[] =>
  elements.flatMap(element =>
    isOption(element) ? element : isGroup(element) ? flattenOptions([...element.children]) : []
  );

/**
 * Returns the value of an option. This is always a string for a native `<option>`, but it can be
 * anything for an `<sl-option>`.
 */
export const getOptionValue = (option: Element): unknown =>
  'value' in option
    ? option.value
    : (option.getAttribute('value') ?? option.textContent?.trim() ?? '');

export const isSelected = (option: Element): boolean =>
  option.hasAttribute('selected') || ('selected' in option && option.selected === true);

export const isDisabled = (element: Element): boolean =>
  element.hasAttribute('disabled') || ('disabled' in element && element.disabled === true);

/** Returns the label of a group; `<sl-option-group>` moves its attribute to a property. */
export const getGroupLabel = (group: Element): string | undefined =>
  (group as HTMLOptGroupElement).label ||
  group.getAttribute('label') ||
  group.querySelector(':scope > legend')?.textContent?.trim() ||
  undefined;

/** Clones the contents of an option. */
export const cloneContent = (source: Element): Node[] =>
  Array.from(source.childNodes)
    .filter(node => node.nodeType !== Node.COMMENT_NODE)
    .map(node => {
      // Use the scoped importNode() when there is one, so custom elements that are only known in the
      // scope of the select are upgraded as well.
      const root = node.getRootNode() as Partial<Pick<Document, 'importNode'>>;

      return typeof root.importNode === 'function'
        ? root.importNode(node, true)
        : document.importNode(node, true);
    });

/** Copies the attributes that are relevant for the mirror of a source element. */
export const copyAttributes = (source: Element, mirror: Element): void => {
  for (const name of MIRRORED_ATTRIBUTES) {
    const value = source.getAttribute(name);

    if (value === null) {
      mirror.removeAttribute(name);
    } else if (mirror.getAttribute(name) !== value) {
      mirror.setAttribute(name, value);
    }
  }
};

/**
 * Makes sure the container ends with these children, while moving as few of them as possible.
 *
 * @param current The children to replace; those that are no longer needed are removed.
 */
export const reconcileChildren = (
  container: Element,
  children: Element[],
  current = Array.from(container.children)
): void => {
  const needed = new Set(children);

  let next: Element | null = null;

  current.filter(child => !needed.has(child)).forEach(child => child.remove());

  for (const child of children.toReversed()) {
    if (child.parentElement !== container || child.nextElementSibling !== next) {
      container.insertBefore(child, next);
    }

    next = child;
  }
};
