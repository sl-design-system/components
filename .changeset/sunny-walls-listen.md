---
'@sl-design-system/button': patch
'@sl-design-system/checkbox': patch
'@sl-design-system/combobox': patch
'@sl-design-system/date-field': patch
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

Fix form controls and buttons inside a `<fieldset disabled>`

They now look disabled, cannot be focused or changed, and close their popover or dialog when the fieldset is disabled. The `disabled` property of the control itself does not change. Use the new `disabled` CSS state to style a disabled control, since `[disabled]` does not match when it is disabled by a fieldset.
