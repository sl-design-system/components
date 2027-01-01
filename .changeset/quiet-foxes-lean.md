---
'@sl-design-system/combobox': patch
'@sl-design-system/select': patch
---

Fix users being able to open and change combobox and select with `aria-disabled="true"`

They now look disabled and can still be focused, but no longer be opened, changed or cleared.
