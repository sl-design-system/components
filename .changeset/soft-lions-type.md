---
'@sl-design-system/form': patch
'@sl-design-system/number-field': patch
'@sl-design-system/search-field': patch
'@sl-design-system/shared': patch
'@sl-design-system/text-area': patch
'@sl-design-system/text-field': patch
---

Fix users being able to change text field, text area, number field and search field with `aria-disabled="true"`

They can still be focused, but no longer be edited. Controls with `aria-disabled="true"` are also no longer validated, because users can't fix an error in them.
