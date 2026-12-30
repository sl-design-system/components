---
'@sl-design-system/grid': minor
---

Remove the unused `view` property and its view model. The grid stopped using it when that logic moved into the data source. If you call `grid.view.refresh()`, use `grid.requestUpdate()` instead.
