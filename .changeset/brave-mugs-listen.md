---
'@sl-design-system/checkbox': patch
'@sl-design-system/radio-group': patch
'@sl-design-system/shared': patch
---

Fix users being able to change checkboxes, radios and their groups with `aria-disabled="true"`

They can still be focused, but no longer be changed. A group with `aria-disabled="true"` now also makes the options inside it look disabled.
