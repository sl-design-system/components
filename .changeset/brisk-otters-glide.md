---
'@sl-design-system/drawer': minor
---

Rewrite `<sl-drawer>`, based on the drawer of Magister. It slides in from an edge of the viewport, and on mobile it is a bottom sheet that can be dragged down to dismiss it.

This replaces the API of the earlier draft:

- `attachment` is now `placement`, with the values `inline-start`, `inline-end` (default), `block-start` and `block-end`
- `showModal()` and `close()` are now the `open` property and the `toggle(force?)` method. The `--show-drawer`, `--hide-drawer` and `--toggle-drawer` commands work from any button with `commandfor`
- `disable-close` is now `closedby="none"`
- The drawer no longer blocks the page by default; add `lock-scroll` for a modal drawer with a backdrop
- `close-button-size` is removed; use `hide-close-button` to hide the close button
- The `title` slot is now `heading`, and the `actions` slot is replaced by the `buttonbar` and `footer` slots
- `--sl-drawer-max-inline-size` is now `--sl-drawer-max-size`, and `--sl-drawer-size` is new
- An `sl-toggle` event is emitted when the drawer opens or closes

```html
<sl-button command="--toggle-drawer" commandfor="drawer">Filters</sl-button>
<sl-drawer id="drawer">
  <h2 slot="heading">Filters</h2>
  ...
</sl-drawer>
```
