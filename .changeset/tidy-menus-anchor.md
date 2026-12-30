---
'@sl-design-system/menu': minor
'@sl-design-system/shared': minor
---

Add optional CSS Anchor Positioning to `AnchorController` and use it for menus and submenus. Fall back to Floating UI when native positioning is unavailable or places the menu away from its trigger.

Keep trigger accessibility attributes in sync and discard pending positioning results when a popover closes.
