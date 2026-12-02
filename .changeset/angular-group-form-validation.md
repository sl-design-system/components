---
'@sl-design-system/angular': minor
---

Keep Angular form state in sync with SLDS form controls

- Blur and validation events now use the callbacks Angular currently has registered, including callbacks registered after the form control directive initializes.
- Reactive form validity updates when checkbox and radio groups finish initializing or their constraints change, without rerunning Angular validators when the component reports the same validation result.
- Controls with `updateOn: 'blur'` now commit their value when the component loses focus instead of on every change.
- Add a protected `getValidationErrors()` method to `FormControlElementDirective`. Directives that extend it can override this method instead of `validate()`; existing `validate()` overrides still work.
