---
'@sl-design-system/top-bar': minor
---

Add a responsive `sl-top-bar` shell for product navigation and account actions.

- Compose the bar using identity, navigation and utilities slots.
- Switch to a compact layout when desktop content no longer fits, without a viewport breakpoint; use the compact state to adjust navigation, identity and utilities content.
- Place navigation before identity in the compact layout, including for keyboard navigation.
- Provide `refresh()` to recheck content fit after hidden slotted components update their shadow content.
- Keep the bar sticky while scrolling.
- Collapse empty slots and provide a banner role and a navigation landmark with a localized, customizable label.
