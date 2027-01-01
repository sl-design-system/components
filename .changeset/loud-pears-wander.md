---
'@sl-design-system/button': patch
'@sl-design-system/checkbox': patch
'@sl-design-system/combobox': patch
'@sl-design-system/date-field': patch
'@sl-design-system/date-range-field': patch
'@sl-design-system/form': patch
'@sl-design-system/number-field': patch
'@sl-design-system/radio-group': patch
'@sl-design-system/search-field': patch
'@sl-design-system/select': patch
'@sl-design-system/switch': patch
'@sl-design-system/text-area': patch
'@sl-design-system/text-field': patch
'@sl-design-system/time-field': patch
---

Fix form controls and buttons inside a `<fieldset disabled>`: they now look disabled and cannot be focused or changed

To style a disabled control, use the new `:state(disabled)`. It also matches when the control is disabled by a fieldset or has `aria-disabled="true"`, unlike `[disabled]`.

If you extend checkbox, radio, text area or text field (or a field based on text field) and call `attachInternals()` yourself, use the `elementInternals` property instead. These components now attach the internals, which is only possible once per element.
