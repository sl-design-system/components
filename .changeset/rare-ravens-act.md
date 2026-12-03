---
'@sl-design-system/announcer': minor
'@sl-design-system/calendar': patch
'@sl-design-system/date-field': patch
'@sl-design-system/dialog': patch
'@sl-design-system/form': patch
'@sl-design-system/grid': patch
'@sl-design-system/inline-message': patch
'@sl-design-system/paginator': patch
'@sl-design-system/progress-bar': patch
'@sl-design-system/text-area': patch
---

Deprecate `@sl-design-system/announcer` in favor of the native [`ariaNotify()`](https://developer.mozilla.org/en-US/docs/Web/API/Element/ariaNotify) method. Components now call `ariaNotify()` directly instead of `announce()`, and `<sl-dialog>` and `<sl-date-field>` no longer render an `<sl-announcer>`. You no longer need an `<sl-announcer>` in your application for these announcements. Browsers without `ariaNotify()` support do not announce them; use the [ariaNotify polyfill](https://github.com/github/arianotify-polyfill) if you need them there.
