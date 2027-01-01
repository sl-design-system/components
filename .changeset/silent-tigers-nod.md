---
'@sl-design-system/form': patch
'@sl-design-system/text-area': patch
'@sl-design-system/time-field': patch
---

Fix form controls that are disabled or readonly being invalid

Just like in a native form, they are not validated. Previously, an empty required control that was disabled made the whole `<sl-form>` invalid. Text area and time field now also reflect `readonly` to the attribute, like the other controls do.
