---
'@sl-design-system/text-field': patch
---

Fix pressing Enter in a native `<form>`:

- Submit the form once instead of twice
- Use the first native submit button as the submitter; the form isn't submitted when that button is disabled
- Don't submit the form when Enter is used to confirm IME input
