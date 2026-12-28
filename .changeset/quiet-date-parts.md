---
'@sl-design-system/date-field': patch
---

Use CSS highlighting instead of text selection for focused date parts to avoid competing VoiceOver announcements in Safari. Preserve full-date selection for copying and prevent deferred selection updates from restoring focus after leaving a part.
