---
'@sl-design-system/menu': patch
---

Keep a submenu open when the pointer leaves it

A submenu now only closes when the pointer moves over the parent menu (except over the submenu's own menu item), when clicking outside the menus or when using the keyboard. The safe triangle now also covers the menu items below the parent item, so moving the pointer diagonally to a submenu no longer opens another submenu on the way.

A nested submenu that is fading out also no longer flashes in the top left corner of the viewport when its parent menu reopens.
