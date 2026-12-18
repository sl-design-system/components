---
'@sl-design-system/select': minor
---

Use a native customizable `<select>` in browsers that support it, falling back to the custom button and listbox elsewhere. Both look the same.

- The `button` property is `undefined` when the native select is used; use `sl-select::part(select)` to style it and `sl-select:state(native)` to detect it
- A select containing `sl-option-group` elements always uses the fallback
- Fix `sl-blur` not being emitted when focus moves to the document body
