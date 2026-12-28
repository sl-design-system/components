---
'@sl-design-system/emoji': patch
---

Fix `sl-emoji-browser` showing no emojis, and throwing on search or `frequently-used`, when `locale` is not set:

- The `locale` now defaults to the document's language, like other components
- A regional locale without emoji data uses its language (`nl-NL` loads `nl`), and an unsupported locale falls back to English
