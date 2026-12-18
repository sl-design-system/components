---
'@sl-design-system/menu': patch
---

Make submenus reachable with iOS VoiceOver swipe navigation

iOS VoiceOver treats a menu item as a single element and never moves into its content, so a submenu slotted inside a menu item could only be reached by touch. The menu (or group) containing the menu item now owns the submenu right after it, using `ariaOwnsElements`, so swiping right from an expanded menu item moves into its submenu.
