import { MenuItem } from './menu-item.js';

/**
 * Makes `container` own the submenu of each menu item in `elements`, right after that menu item.
 *
 * A submenu is slotted inside its menu item, but iOS VoiceOver treats a menu item as a single
 * element and never moves into its content. Owning the submenu from the menu (or group) that
 * contains the menu item turns it into the next sibling of the menu item in the accessibility tree,
 * so swiping right from the menu item moves into the open submenu.
 *
 * Chromium does not support `ariaOwnsElements`, but screen readers there already reach the submenu.
 */
export const ownSubmenus = (container: HTMLElement, elements: Element[]): void => {
  if (elements.some(element => element instanceof MenuItem && element.submenu)) {
    container.ariaOwnsElements = elements.flatMap(element =>
      element instanceof MenuItem && element.submenu ? [element, element.submenu] : [element]
    );
  } else if (container.ariaOwnsElements) {
    container.ariaOwnsElements = null;
  }
};
