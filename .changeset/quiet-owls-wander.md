---
'@sl-design-system/combobox': patch
'@sl-design-system/select': patch
'@sl-design-system/text-field': patch
---

Make disabled options reachable with the keyboard, so assistive technology users can discover them; they still cannot be selected. Pressing Enter on an option in an open combobox no longer submits the surrounding form, and the text field no longer submits the form when the Enter keydown was default-prevented.
