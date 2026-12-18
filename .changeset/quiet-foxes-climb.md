---
'@sl-design-system/menu': patch
---

Make submenus reachable with iOS VoiceOver swipe navigation

iOS VoiceOver treats a menu item as a single element and never moves into its content, so a submenu slotted inside a menu item could only be reached by touch. The menu (or group) containing the menu item now owns the submenu right after it, using `ariaOwnsElements`, so swiping right from an expanded menu item moves into its submenu.

A menu item with a submenu now also has `aria-haspopup="menu"` and `aria-controls` on itself. They were on an element inside its shadow root, where screen readers didn't associate them with the menu item and `aria-controls` couldn't reach the submenu.
