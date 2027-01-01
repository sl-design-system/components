---
'@sl-design-system/checkbox': patch
'@sl-design-system/form': patch
'@sl-design-system/radio-group': patch
'@sl-design-system/shared': patch
'@sl-design-system/text-field': patch
---

Fix checkbox group, radio group and form enabling controls that were disabled themselves

Controls with their own `disabled` now stay disabled when the group or form around them is enabled.
