---
'@sl-design-system/checkbox': major
'@sl-design-system/tree': patch
---

`sl-checkbox` is now a form associated custom element: the host element _is_ the form control,
rather than a wrapper around an `<input type="checkbox">`. All state is exposed through
`ElementInternals`, so there is no light DOM `<input>`, `<label>` or description to keep in sync
anymore.

Breaking changes:

- The `input` property has been removed, along with the `input` and `label` slots. Anything that
  reached into `sl-checkbox` for its `<input>` (`checkbox.input`, `querySelector('input')`) needs to
  target the `sl-checkbox` element itself.
- The `no-label` attribute has been replaced by the `no-label` custom state, so style it with
  `:host(:state(no-label))` / `sl-checkbox:state(no-label)` instead of `sl-checkbox[no-label]`.
- The `has-description` attribute has been replaced by the `has-description` custom state.
- The checkbox is now the focusable element, so focus, `tabindex` and ARIA all live on the host. A
  checkbox that should not be a tab stop of its own can opt out with `tabindex="-1"`, which the
  component preserves (a disabled checkbox is never focusable regardless).

New:

- A `checked` custom state, so a checked checkbox can be styled with `:state(checked)`.
- A `toggle(force?)` method that sets the checked state as if the user activated the checkbox: it
  clears the indeterminate state, emits `sl-change`, marks the control dirty and updates its
  validity. It does nothing when the checkbox already is in the requested state. Unlike clicking, it
  does not check whether the checkbox is disabled.
- Clicking or pressing <kbd>Space</kbd> on an indeterminate checkbox now clears the indeterminate
  state, like a native checkbox.
- When the checkbox has no label, its `tooltip` now labels it instead of describing it.
- Proper form association: the checkbox contributes its value to the surrounding `<form>` and
  restores its initial state on reset.

`sl-checkbox-group` now uses the `focusgroup` attribute for keyboard navigation instead of the
`RovingTabindexController`. The checkboxes are wrapped in a `[part="wrapper"]` element that carries
the `focusgroup` attribute; the new `wrapper` CSS part is exposed for styling.

`focusgroup` is not supported in every browser yet. Until it is, applications need to load a
polyfill such as `@microsoft/focusgroup-polyfill` for keyboard navigation to work in the browsers
that lack it.

`sl-tree-node` renders its checkbox without the slotted `<input>` and `<label>` it needed before.
