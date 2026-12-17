---
'@sl-design-system/dialog': minor
---

New mobile header, cancelling that works the same way everywhere, a header that stays visible above the iOS keyboard, and no more body animation.

**Mobile header**, matched to the task dialog design:

- the title is left-aligned next to the first primary action, at 18px, and takes the space between the actions
- the first of two primary actions is now a ghost button instead of a link; its label or icon lines up with the body content
- the last of two primary actions is now a solid button instead of a link, so the confirming action stands out
- the header has a minimum height of 56px and a border below it
- a long title wraps before the close button, a long word in it (such as a URL) breaks rather than pushing the primary action off the screen, and primary actions from `renderPrimaryActions()` are laid out like slotted ones

**Closing and cancelling**:

- New `closedby` attribute, which sets `closedby` on the `<dialog>`: `any` (default) lets the user cancel the dialog with Escape or by clicking outside it, `closerequest` only with Escape, and `none` only with an action in the dialog. Browsers that do not support `closedby` yet, such as Safari, need the [`dialog-closedby-polyfill`](https://github.com/tak-dcxi/dialog-closedby-polyfill); without it, clicking outside the dialog no longer cancels it there. `disable-cancel` is deprecated; use `closedby="none"` instead.
- New `sl-dialog-cancel` attribute: clicking a button with it cancels the dialog. On mobile, a first primary action with `sl-dialog-cancel` is shown as an icon-only ✕ button at the start of the header, named after the button's label; clicking it clicks the button. The ✕ is disabled (or `aria-disabled`) when the button is, is renamed when the button's label changes, and appears or disappears when `sl-dialog-cancel` is added to or removed from the first primary action.
- `sl-cancel` can now be prevented with `preventDefault()` to keep the dialog open. When the user presses Escape, the browser may not allow that.
- `requestClose()`, the `--request-close` command and the close button now emit `sl-cancel` before closing, and `requestClose()` uses the close transition in Safari and Firefox. The close button did not emit `sl-cancel` before.
- The value of `sl-dialog-close` (and `sl-dialog-cancel`) now becomes the return value of the dialog; an empty value gives an empty return value. Opening the dialog clears the return value, so cancelling it does not return the value of an earlier close.

**On-screen keyboard**: the dialog header stays visible when the keyboard opens on iOS. The dialog stays within the visible part of the page and below the top safe area. Its height never exceeds the space between its top and bottom insets, so a bottom inset set for the keyboard (for example `sl-dialog::part(dialog) { inset-block-end: <keyboard height> }` in a native app) also makes it shorter. The body then scrolls beneath the header.

**iOS landscape**: text in the dialog, such as the value of a select and the hint of a text field, is no longer enlarged in landscape.

**Footer border**: the border and shadow above the footer no longer stay visible, or flicker, when the body is scrolled to the bottom on screens with a fractional device pixel ratio, such as many Android phones.

**Body animation removed**: on mobile, the page behind the dialog no longer scales down and moves when the dialog opens. The dialog itself still slides in from the bottom, and scrolling is still disabled while it is open. The backdrop and body now also have `overscroll-behavior: contain`, which keeps the page from scrolling in Chrome and Firefox; `overflow: hidden` on `<html>` stays as the fallback for Safari. The `disable-body-animation` attribute (`disableBodyAnimation` property) is deprecated: it no longer has any effect and will be removed in the next major version. The `sl-dialog-enter` and `sl-dialog-leave` classes are no longer added to `<html>`.
