---
'@sl-design-system/announcer': minor
'@sl-design-system/calendar': minor
'@sl-design-system/date-field': minor
'@sl-design-system/dialog': minor
'@sl-design-system/form': minor
'@sl-design-system/grid': minor
'@sl-design-system/inline-message': minor
'@sl-design-system/paginator': minor
'@sl-design-system/progress-bar': minor
'@sl-design-system/text-area': minor
---

Deprecate `@sl-design-system/announcer` in favor of the native [`document.ariaNotify()`](https://developer.mozilla.org/en-US/docs/Web/API/Document/ariaNotify) method. Components now call `document.ariaNotify()` directly instead of `announce()`, and `<sl-dialog>` and `<sl-date-field>` no longer render an `<sl-announcer>`. You no longer need an `<sl-announcer>` in your application for these announcements. Browsers without `ariaNotify()` support do not announce them; use the [ariaNotify polyfill](https://github.com/github/arianotify-polyfill) if you need them there.
