---
'@sl-design-system/top-bar': minor
---

Add a responsive `sl-top-bar` shell for product navigation and account actions.

- Compose the bar using logo, menu, navigation, school-selector, search, notifications and profile slots.
- Show navigation and the school selector while all desktop content fits; show the menu instead when space runs out, without a viewport breakpoint.
- Keep the bar sticky while scrolling. In the compact layout, reduce its height from 72px to 64px after scrolling; the desktop layout stays 72px high.
- Collapse empty slots and provide a banner role and a navigation landmark with a localized, customizable label.
