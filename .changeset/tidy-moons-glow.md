---
'@sl-design-system/shared': minor
---

Replace `MediaController` with `MediaQueryController`

`MediaQueryController` has the same `mobile`, `tablet`, `desktop` and `digiboard` breakpoints. When you pass the host's `ElementInternals`, it sets the matching custom state on the host, so its styles can use `:host(:state(mobile))` instead of a media query. When the viewport crosses a breakpoint, it dispatches an `sl-media-query-change` event on the host.

`MediaController` is removed. To migrate, replace `new MediaController(this)` with `new MediaQueryController(this)`. There is no `device` getter or `onChange` callback anymore: read the boolean getters, or listen for `sl-media-query-change`.
