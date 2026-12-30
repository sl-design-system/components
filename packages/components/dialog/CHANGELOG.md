# @sl-design-system/dialog

## 3.0.0

### Major Changes

- [#4014](https://github.com/sl-design-system/components/pull/4014) [`97102e7`](https://github.com/sl-design-system/components/commit/97102e7a4db8cd627f38697f490d138c03caf82b) - Use `MediaQueryController` instead of `MediaController`, and style the mobile layout with the `mobile` custom state instead of media queries. The dialog looks the same, and the styles keep their specificity, so the styles of a subclass still override them.

  Breaking: `Dialog` now attaches its `ElementInternals` itself, and an element can only call `attachInternals()` once. To migrate, a subclass that calls `this.attachInternals()` should use `this.elementInternals` instead.

### Minor Changes

- [#3943](https://github.com/sl-design-system/components/pull/3943) [`e309176`](https://github.com/sl-design-system/components/commit/e309176b62997514f38a5a2d33ce0c823cc7a95e) - Deprecate `@sl-design-system/announcer` in favor of the native [`document.ariaNotify()`](https://developer.mozilla.org/en-US/docs/Web/API/Document/ariaNotify) method. Components now use the new `ariaNotify()` function from `@sl-design-system/shared/helpers/aria-notify.js` instead of `announce()`. It calls `document.ariaNotify()` after a short delay, so that VoiceOver does not replace the message with what it says about the focused element. `<sl-dialog>` and `<sl-date-field>` no longer render an `<sl-announcer>`. You no longer need an `<sl-announcer>` in your application for these announcements. Browsers without `ariaNotify()` support do not announce them; use the [ariaNotify polyfill](https://github.com/github/arianotify-polyfill) if you need them there.

- [#3990](https://github.com/sl-design-system/components/pull/3990) [`a27f2d7`](https://github.com/sl-design-system/components/commit/a27f2d7140d381e2319df84bb535d3ec1dc02db2) - Add a composed `sl-dialog-toggle` event to `<sl-dialog>`, emitted when the dialog opens or closes, with the native dialog element in `detail.dialog`. Components that need to stay above a modal dialog, such as the notification stack, can follow it into the top layer.

  The native `<dialog>` element has no open event. Its `toggle` and `close` events don't bubble and don't cross shadow roots, so a listener on the document never sees them for a dialog inside a component such as `<sl-dialog>`. Hence this event.

- [#4012](https://github.com/sl-design-system/components/pull/4012) [`8027fb2`](https://github.com/sl-design-system/components/commit/8027fb262aeb53b743b6dc62e6e4b60403b21c45) - New mobile header, cancelling that works the same way everywhere, a header that stays visible above the iOS keyboard, and no more body animation.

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

### Patch Changes

- Updated dependencies [[`8027fb2`](https://github.com/sl-design-system/components/commit/8027fb262aeb53b743b6dc62e6e4b60403b21c45), [`a026637`](https://github.com/sl-design-system/components/commit/a026637100213990b1f321b9503767c4a1cfc3a2), [`e309176`](https://github.com/sl-design-system/components/commit/e309176b62997514f38a5a2d33ce0c823cc7a95e), [`bffe27f`](https://github.com/sl-design-system/components/commit/bffe27f68ed1ac39d56d6b7abbdbbf95cedf676c), [`d5e7379`](https://github.com/sl-design-system/components/commit/d5e7379451263161ec20fe7adf80564fb95c0b39), [`97102e7`](https://github.com/sl-design-system/components/commit/97102e7a4db8cd627f38697f490d138c03caf82b)]:
  - @sl-design-system/shared@0.15.0
  - @sl-design-system/button@2.3.3
  - @sl-design-system/icon@1.4.7

## 2.2.0

### Minor Changes

- [#3774](https://github.com/sl-design-system/components/pull/3774) [`21b7197`](https://github.com/sl-design-system/components/commit/21b7197e59184feeac60ad1b68c7d63f3d1f8414) - Add `disable-body-animation` to opt out of the body scale and translate animation on mobile, for example in hybrid apps. The dialog still animates and retains modal behavior and scroll locking.

### Patch Changes

- [#3824](https://github.com/sl-design-system/components/pull/3824) [`bef12a5`](https://github.com/sl-design-system/components/commit/bef12a5510079f7f6e4f398a07b17b19688b135e) - Add an announcer inside the modal dialog so screen readers can announce form validation errors and other live messages while the rest of the page is inert. This also applies to components extending Dialog.

- Updated dependencies [[`d7f73ee`](https://github.com/sl-design-system/components/commit/d7f73ee60cb1c85667aed63a3484a80a838d9e4c), [`196ef77`](https://github.com/sl-design-system/components/commit/196ef77d942f737c1fb432bdc6242dd3e84e51b0)]:
  - @sl-design-system/shared@0.14.2

## 2.1.4

### Patch Changes

- [#3694](https://github.com/sl-design-system/components/pull/3694) [`9417d4a`](https://github.com/sl-design-system/components/commit/9417d4ab0e2f0a2df800db4be713bc4cb7c299c3) - Fix published imports to resolve built JavaScript and type declarations by default, while preserving local source imports through a custom export condition.

- Updated dependencies [[`9417d4a`](https://github.com/sl-design-system/components/commit/9417d4ab0e2f0a2df800db4be713bc4cb7c299c3)]:
  - @sl-design-system/button@2.3.1
  - @sl-design-system/button-bar@1.6.1
  - @sl-design-system/icon@1.4.5
  - @sl-design-system/shared@0.14.1

## 2.1.3

### Patch Changes

- [#3571](https://github.com/sl-design-system/components/pull/3571) [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652) - Build the package with tsdown

  The build has moved from esbuild to [tsdown](https://tsdown.dev). The public API is unchanged, but the published layout is different: compiled output now lives in `dist/` instead of the package root, and the package is resolved entirely through `exports`. The `main`, `module` and `types` fields have been dropped, since `exports` already points at both the JavaScript and, alongside it, the type declarations.

  Bundlers and TypeScript setups that understand `exports` (`moduleResolution: bundler`, `node16` or `nodenext`) need no changes.

- Updated dependencies [[`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652), [`4059835`](https://github.com/sl-design-system/components/commit/405983528dd1437f08ef23ffe095d2da740ba3dd), [`4059835`](https://github.com/sl-design-system/components/commit/405983528dd1437f08ef23ffe095d2da740ba3dd), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652), [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652)]:
  - @sl-design-system/button@2.3.0
  - @sl-design-system/button-bar@1.6.0
  - @sl-design-system/icon@1.4.4
  - @sl-design-system/shared@0.14.0

## 2.1.2

### Patch Changes

- Updated dependencies [[`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03), [`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03), [`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03)]:
  - @sl-design-system/button@2.2.0
  - @sl-design-system/shared@0.13.0
  - @sl-design-system/button-bar@1.5.1

## 2.1.1

### Patch Changes

- [#3448](https://github.com/sl-design-system/components/pull/3448) [`14ea88b`](https://github.com/sl-design-system/components/commit/14ea88b50c33027cc6b80ad93321b7911d3284f6) - Update `@open-wc/scoped-elements` due to typing fix

  This update fixes the export of the typings, which causes errors due to missing `override` keywords in the components. This is a patch update, as it only contains a fix for the export of the typings and does not introduce any breaking changes.

- Updated dependencies [[`b19dbe7`](https://github.com/sl-design-system/components/commit/b19dbe7d6bffbf3f7e1373f4bcc5693b4352c3ba), [`7f08962`](https://github.com/sl-design-system/components/commit/7f08962d1e7313a87b58729d64c88e283c686e68)]:
  - @sl-design-system/shared@0.12.2
  - @sl-design-system/button@2.1.1

## 2.1.0

### Minor Changes

- [#3139](https://github.com/sl-design-system/components/pull/3139) [`50590de`](https://github.com/sl-design-system/components/commit/50590de476ff108cc28b865dbc96e3ca48399538) - Add support for the [Invoker Commands API](https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API) (`--show-modal`, `--close` and `--request-close` commands)

  The dialog now listens for `command` events and responds to:

  - `--show-modal` by calling `showModal()`
  - `--close` by calling `close()`
  - `--request-close` by calling `requestClose()`, which fires a `cancel` event that can be prevented

  Additionally, `close()` and `requestClose()` now accept an optional `returnValue` parameter.

  This allows buttons to declaratively open and close dialogs without writing any JavaScript.

  Because we wrap the native `<dialog>` element inside `<sl-dialog>`, we use custom command names (`--show-modal`, `--close` and `--request-close`). Using the standard `show-modal` and `close` command names is not allowed and will result in the `command` event not being dispatched.

### Patch Changes

- [#3142](https://github.com/sl-design-system/components/pull/3142) [`dd96d1b`](https://github.com/sl-design-system/components/commit/dd96d1b88f030a7b4a81b51d77a8461b5692909c) - Fixed dialog flickering on viewport resize and improved close/open animations:

  - Fixed flickering when resizing between mobile and desktop,
  - Fixed close animation in Safari/Firefox: Browsers without `overlay` support remove the dialog from the top layer immediately on `close()`, which broke exit transitions. The `close()` method now adds a `.closing` class and waits for animations to finish before calling the native `dialog.close()`, so the exit animation plays while the dialog is still visible.

- [#3147](https://github.com/sl-design-system/components/pull/3147) [`946eda3`](https://github.com/sl-design-system/components/commit/946eda3c933c3fe90c460f0645d90cd45e5738b4) - Fix styling of title to override any global styles

  Always use an `<h1>` element with `slot="title"` for the dialog title; the component now correctly resets heading styles so it displays properly. Since a dialog is independent of the surrounding page content, it has its own content hierarchy. This means it should not follow the `h1` > `h2` > `h3` convention of the page it is opened from; the dialog title is always the top-level heading within its own context.

- Updated dependencies [[`50590de`](https://github.com/sl-design-system/components/commit/50590de476ff108cc28b865dbc96e3ca48399538), [`50590de`](https://github.com/sl-design-system/components/commit/50590de476ff108cc28b865dbc96e3ca48399538), [`50590de`](https://github.com/sl-design-system/components/commit/50590de476ff108cc28b865dbc96e3ca48399538), [`dd96d1b`](https://github.com/sl-design-system/components/commit/dd96d1b88f030a7b4a81b51d77a8461b5692909c), [`50590de`](https://github.com/sl-design-system/components/commit/50590de476ff108cc28b865dbc96e3ca48399538)]:
  - @sl-design-system/button@2.0.0
  - @sl-design-system/button-bar@1.5.0
  - @sl-design-system/shared@0.12.0

## 2.0.4

### Patch Changes

- Updated dependencies [[`a4a0c23`](https://github.com/sl-design-system/components/commit/a4a0c23a5341a2026c23e6e7fdf05cfdd44dc16c), [`716e305`](https://github.com/sl-design-system/components/commit/716e305a7cc5cbafb5dd97b16c9f70e4320d45e4), [`9e361f4`](https://github.com/sl-design-system/components/commit/9e361f40a25242652c3f7878851fbfd2a75c8f3d), [`330e06f`](https://github.com/sl-design-system/components/commit/330e06ff36c7a5c96cf313b60a5013d6307477c7), [`14e1286`](https://github.com/sl-design-system/components/commit/14e12869d8250c9292b15c60e69c99907277302e), [`2f8d8bf`](https://github.com/sl-design-system/components/commit/2f8d8bf32ca6e90eb9d117c1fcc434a59905769c), [`2f8d8bf`](https://github.com/sl-design-system/components/commit/2f8d8bf32ca6e90eb9d117c1fcc434a59905769c)]:
  - @sl-design-system/button@1.3.4
  - @sl-design-system/shared@0.11.0
  - @sl-design-system/icon@1.4.2
  - @sl-design-system/button-bar@1.4.0

## 2.0.3

### Patch Changes

- Updated dependencies [[`e3eb2de`](https://github.com/sl-design-system/components/commit/e3eb2de61e86203aab22cd55bbad4cc058e66a2d)]:
  - @sl-design-system/shared@0.10.0
  - @sl-design-system/button@1.3.3

## 2.0.2

### Patch Changes

- [#2086](https://github.com/sl-design-system/components/pull/2086) [`0b48907`](https://github.com/sl-design-system/components/commit/0b48907b54289cbfd37266d870a42baba071ba1a) - Various fixes:

  - Fix unexpected closing of dialog due to click events "leaking"
  - Fix scroll indicators not updating due to dialog resizing

- [#2481](https://github.com/sl-design-system/components/pull/2481) [`0c4f19b`](https://github.com/sl-design-system/components/commit/0c4f19beb6f66b6cba944c6bc4589252113554fb) - Changed token used for the width of the focusring

- [#2547](https://github.com/sl-design-system/components/pull/2547) [`8f29a45`](https://github.com/sl-design-system/components/commit/8f29a4527d8fbe2bace08e32e31ba93aee0baf68) - Bump patch version of `@open-wc/scoped-elements` peer dependency

- [#2331](https://github.com/sl-design-system/components/pull/2331) [`17fbc40`](https://github.com/sl-design-system/components/commit/17fbc404a27bada6a5013c84c34a2936de604f16) - Fixes closing the dialog when clicking the backdrop.
  The dialog should close only when the dialog element itself is clicked, not when a child of the dialog is clicked.

- [#2548](https://github.com/sl-design-system/components/pull/2548) [`5db3329`](https://github.com/sl-design-system/components/commit/5db33293ac0ac53dcb13c607a4df76500eca7141) - Fixed wrong token for bold font-weight

- Updated dependencies [[`0c4f19b`](https://github.com/sl-design-system/components/commit/0c4f19beb6f66b6cba944c6bc4589252113554fb), [`0c4f19b`](https://github.com/sl-design-system/components/commit/0c4f19beb6f66b6cba944c6bc4589252113554fb), [`8f29a45`](https://github.com/sl-design-system/components/commit/8f29a4527d8fbe2bace08e32e31ba93aee0baf68), [`8f29a45`](https://github.com/sl-design-system/components/commit/8f29a4527d8fbe2bace08e32e31ba93aee0baf68), [`29f38d4`](https://github.com/sl-design-system/components/commit/29f38d4a44003f63e20965ed176dfa9bc16851e7), [`0e2e426`](https://github.com/sl-design-system/components/commit/0e2e426041997a299f3e35bcde499909d62f7ce9), [`17fbc40`](https://github.com/sl-design-system/components/commit/17fbc404a27bada6a5013c84c34a2936de604f16)]:
  - @sl-design-system/button@1.2.5
  - @sl-design-system/button-bar@1.2.1
  - @sl-design-system/shared@0.9.0
  - @sl-design-system/icon@1.3.0

## 2.0.1

### Patch Changes

- [#2036](https://github.com/sl-design-system/components/pull/2036) [`b411a41`](https://github.com/sl-design-system/components/commit/b411a415b496b0ca15677b58ca41c7d770833b6e) - Improved translations by using `id` to prevent unnecessary overwriting, which will also help with adding translations in more languages in the future.

- Updated dependencies [[`1072075`](https://github.com/sl-design-system/components/commit/1072075e3f1b5f0bf8b07dc1f89fd39b9f7103d0), [`4a6f8ba`](https://github.com/sl-design-system/components/commit/4a6f8ba02f49e8be7b37028c9b6a558ad91d9664)]:
  - @sl-design-system/shared@0.8.0
  - @sl-design-system/button@1.2.4

## 2.0.0

### Major Changes

- [#1836](https://github.com/sl-design-system/components/pull/1836) [`ab33cc8`](https://github.com/sl-design-system/components/commit/ab33cc86cc01480fb20206be689f9bbdb62bf0ad) - Refactor dialog to better work on mobile devices:

  - Add `primary-actions` and `secondary-actions` slots

  This was done to make it easier to position the actions at the top of the dialog on mobile devices. On mobile, primary actions are positioned on both sides of the title, and secondary actions are positioned at the bottom of the body of the dialog. On desktop, the secondary actions are automatically positioned at the bottom left of the dialog.

  This change also includes new `renderPrimaryActions()` and `renderSecondaryActions()` methods that can be overridden by developers who need to customize the rendering of the dialog.

  The dialog automatically sets the `fill` property on the primary action buttons, depending on the size of the viewport.

  - Make the dialog header and footer behave as sticky when scrolling
  - Animate the dialog using only CSS
    - Add distinct entry and exit animations for both desktop & mobile
    - Support `<body>` entry/exit animations on mobile devices
    - Enable animations only when the `prefers-reduced-motion: no-preference` media feature is met
    - Disable exit animations when the `overlay` CSS property is not supported (Safari and Firefox at the time of writing)
  - Use new contextual tokens
  - Fix bug where the `keydown` event wasn't captured when emitted by light DOM elements
  - Remove light DOM styling workaround, now that `::backdrop` styles are inherited
  - Remove subtitle slot

### Patch Changes

- Updated dependencies [[`ab33cc8`](https://github.com/sl-design-system/components/commit/ab33cc86cc01480fb20206be689f9bbdb62bf0ad)]:
  - @sl-design-system/shared@0.7.0
  - @sl-design-system/button@1.2.2

## 1.2.1

### Patch Changes

- Updated dependencies [[`fa0b85d`](https://github.com/sl-design-system/components/commit/fa0b85d46c08018cd43de432c3a9705e7aede2c8), [`eaca9d2`](https://github.com/sl-design-system/components/commit/eaca9d24a6086d7a60dc5efc5332f16e80485d36), [`fe3c562`](https://github.com/sl-design-system/components/commit/fe3c562d4e18ab93e9209aaab1a604774cfba5fb)]:
  - @sl-design-system/shared@0.6.0
  - @sl-design-system/button@1.2.1

## 1.2.0

### Minor Changes

- [#1679](https://github.com/sl-design-system/components/pull/1679) [`aefe4ec`](https://github.com/sl-design-system/components/commit/aefe4ecebafaf538b9bf129f66216413173686fe) - Refactor styling to use contextual tokens.

  This also removes the CSS custom properties for the responsive behavior. It now
  just sets the `flex-direction` and `align-items` directly from dialog.

  ```css
  @media (width <= 600px) {
    sl-button-bar {
      align-items: stretch;
      flex-direction: column-reverse;
    }
  }
  ```

### Patch Changes

- [#1659](https://github.com/sl-design-system/components/pull/1659) [`c19862e`](https://github.com/sl-design-system/components/commit/c19862e56455c3d8e27a9afc33bf684f89b04b75) - Accessibility improvement: add focus-trap to the dialog component.

- [#1667](https://github.com/sl-design-system/components/pull/1667) [`6309452`](https://github.com/sl-design-system/components/commit/63094521a7b262bd80c1a9a377086093d2844a8d) - Fix bug where you could still close a dialog with `disableCancel` by pressing
  the Escape key twice. This is because when you press the Escape key, both the
  `cancel` _and_ `close` events are fired. With this fix, we no longer rely
  on the `cancel` event from the dialog itself, but handle the keydown event ourselves.
- Updated dependencies [[`389d0e2`](https://github.com/sl-design-system/components/commit/389d0e2a982dd40b4e3a04cf3b1d8b34204236a0), [`6309452`](https://github.com/sl-design-system/components/commit/63094521a7b262bd80c1a9a377086093d2844a8d), [`94e2a7b`](https://github.com/sl-design-system/components/commit/94e2a7bf1ccaaa9d547654603554cc6bdfdf66fb), [`cab0938`](https://github.com/sl-design-system/components/commit/cab093898b324073801945fc3771eec2014d6652), [`e0b5ae4`](https://github.com/sl-design-system/components/commit/e0b5ae44fd61afd603927522fc8024c6ae7829bb), [`40cc538`](https://github.com/sl-design-system/components/commit/40cc538648e6ed5ac453fbe708bae8761caaab5e), [`c4a93fb`](https://github.com/sl-design-system/components/commit/c4a93fba6f40b8e843a169117dfdd331a5d9d6e6), [`c19862e`](https://github.com/sl-design-system/components/commit/c19862e56455c3d8e27a9afc33bf684f89b04b75), [`bbcb7f7`](https://github.com/sl-design-system/components/commit/bbcb7f7cd48e22fa1e61f24ba645a4131b0c75ee), [`1a9604e`](https://github.com/sl-design-system/components/commit/1a9604e1fc70a6382a3545dafee527d7d674179d), [`b1e3b74`](https://github.com/sl-design-system/components/commit/b1e3b741e78400e3755ddaa0c5c4fdeed2e3f960), [`e0b5ae4`](https://github.com/sl-design-system/components/commit/e0b5ae44fd61afd603927522fc8024c6ae7829bb), [`4e57f9c`](https://github.com/sl-design-system/components/commit/4e57f9c60835a07db45f74fde73a3bf13b6abe51), [`01abf58`](https://github.com/sl-design-system/components/commit/01abf5833d364a76dbdf4e0df0587d0fbec3848e), [`aefe4ec`](https://github.com/sl-design-system/components/commit/aefe4ecebafaf538b9bf129f66216413173686fe)]:
  - @sl-design-system/button@1.2.0
  - @sl-design-system/shared@0.5.0
  - @sl-design-system/icon@1.1.0
  - @sl-design-system/button-bar@1.2.0

## 1.1.0

### Minor Changes

- [#1576](https://github.com/sl-design-system/components/pull/1576) [`b3619c7`](https://github.com/sl-design-system/components/commit/b3619c75d92f72d1db06146c93b98a3a5f86c035) - Improve ability to `extends Dialog`

  This change improves the ability to extend the Dialog component by splitting the `render()` method into smaller methods. This makes it easier to override specific parts of the Dialog component:

  - `renderHeader(title: string, subtitle: string)`
  - `renderBody()`
  - `renderFooter()`
  - `renderActions()`

  The `renderHeader` method is slightly different. If all you want to do is add a title or subtitle to the header, you can override the method and call `return super.renderHeader('My title', 'My subtitle')`.

  To be clear: the above API is only meant to be used when you are _extending_ the `Dialog` class. If you are using the `<sl-dialog>` element in your HTML, than you can still use the `header`, `body`, and `footer` slots as before.

### Patch Changes

- Updated dependencies [[`33fd543`](https://github.com/sl-design-system/components/commit/33fd5432f1499051071662aaca9974c212304bc6), [`4714b36`](https://github.com/sl-design-system/components/commit/4714b36f1387d4d1731a310b621caf5a33be105b), [`ebe4c8a`](https://github.com/sl-design-system/components/commit/ebe4c8a32e85b753e2aa752a13b2dc23616bf1a9), [`33fd543`](https://github.com/sl-design-system/components/commit/33fd5432f1499051071662aaca9974c212304bc6)]:
  - @sl-design-system/button@1.1.0
  - @sl-design-system/shared@0.4.0

## 1.0.4

### Patch Changes

- Updated dependencies [[`e3597ad`](https://github.com/sl-design-system/components/commit/e3597adca3a2b98f1507af55b7fb3748d9c29ffb), [`347418f`](https://github.com/sl-design-system/components/commit/347418fa98477365f5bc0aef1c70c9da4579f2a4), [`c8b9c89`](https://github.com/sl-design-system/components/commit/c8b9c89a367066ab241348c9f93e6e087ec796ea), [`ff1618c`](https://github.com/sl-design-system/components/commit/ff1618cdfa4d0060465d993f656345ba1044f88c), [`96c5ade`](https://github.com/sl-design-system/components/commit/96c5ade1562ca5faf936ce59f13a2fb84abeac56)]:
  - @sl-design-system/icon@1.0.2
  - @sl-design-system/button@1.0.3
  - @sl-design-system/shared@0.3.0

## 1.0.3

### Patch Changes

- [#1392](https://github.com/sl-design-system/components/pull/1392) [`fdf3644`](https://github.com/sl-design-system/components/commit/fdf36446ce68afe58d10ace6706258a46c822579) - Fix `max-inline-size` default behavior to account for inline margins

- [#1379](https://github.com/sl-design-system/components/pull/1379) [`4242ea2`](https://github.com/sl-design-system/components/commit/4242ea24a85d758a71bb8c88aa6ae8a0aba442b5) - Fix various issues:
  - Add focus outline for `<dialog>`; see https://adrianroselli.com/2020/10/dialog-focus-in-screen-readers.html#Update01
  - Add workaround for dialog focus behavior in combination with slots; see https://github.com/whatwg/html/issues/9245
  - Improve API documentation
- Updated dependencies [[`1ea82aa`](https://github.com/sl-design-system/components/commit/1ea82aad5579752ba52e8e6c08c97e3c14237816), [`1647361`](https://github.com/sl-design-system/components/commit/1647361aba7af478745fc30a8067154debff0808), [`5212fb6`](https://github.com/sl-design-system/components/commit/5212fb638d3eeb535d5988b8793db21fb4fcc220), [`6c7f900`](https://github.com/sl-design-system/components/commit/6c7f9004959dfbb7a715a6ecec8d82da6b1e5e9c)]:
  - @sl-design-system/button-bar@1.1.0
  - @sl-design-system/icon@1.0.1
  - @sl-design-system/shared@0.2.13
  - @sl-design-system/button@1.0.2

## 1.0.2

### Patch Changes

- [#1374](https://github.com/sl-design-system/components/pull/1374) [`836d6d5`](https://github.com/sl-design-system/components/commit/836d6d54ff835b81378d996deb8bf6cb8a108b43) - Remove any margin on the slotted (sub)title

## 1.0.1

### Patch Changes

- Updated dependencies [[`d787820`](https://github.com/sl-design-system/components/commit/d7878202384eab3f58908b1cf252851c6a3d2744), [`a705c3f`](https://github.com/sl-design-system/components/commit/a705c3f7034207b19a10a819bccd85a3347e0204), [`5f4226f`](https://github.com/sl-design-system/components/commit/5f4226f0025e4839fc5c8a694c2df26bafea67c2)]:
  - @sl-design-system/button-bar@1.0.0
  - @sl-design-system/shared@0.2.12

## 1.0.0

### Major Changes

- [#1281](https://github.com/sl-design-system/components/pull/1281) [`c4012af`](https://github.com/sl-design-system/components/commit/c4012af75faaec57e3a1dc5d7f2e8205ce1d3805) - First stable release

### Patch Changes

- Updated dependencies [[`c4012af`](https://github.com/sl-design-system/components/commit/c4012af75faaec57e3a1dc5d7f2e8205ce1d3805), [`fe047da`](https://github.com/sl-design-system/components/commit/fe047da265a3d657d74ee26df95ebd73f2d7ef7f), [`c4012af`](https://github.com/sl-design-system/components/commit/c4012af75faaec57e3a1dc5d7f2e8205ce1d3805)]:
  - @sl-design-system/icon@1.0.0
  - @sl-design-system/button@1.0.0

## 0.0.17

### Patch Changes

- [#1233](https://github.com/sl-design-system/components/pull/1233) [`68b6404`](https://github.com/sl-design-system/components/commit/68b6404bc5574b88daae711a2eb535c2572d23b1) - Fix dialog clipping the focus outline of form fields.

- Updated dependencies [[`59a41aa`](https://github.com/sl-design-system/components/commit/59a41aa4b6530d5002e6e45313249e4abe7dac3b), [`39c22ca`](https://github.com/sl-design-system/components/commit/39c22cad76661ad4b1f3a8f4bc56c576c36a94be)]:
  - @sl-design-system/shared@0.2.11
  - @sl-design-system/button-bar@0.0.7
  - @sl-design-system/button@0.0.28

## 0.0.16

### Patch Changes

- Updated dependencies [[`3295fa8`](https://github.com/sl-design-system/components/commit/3295fa8a92a7b0284a422232884f5fef77aa8537), [`3295fa8`](https://github.com/sl-design-system/components/commit/3295fa8a92a7b0284a422232884f5fef77aa8537), [`3295fa8`](https://github.com/sl-design-system/components/commit/3295fa8a92a7b0284a422232884f5fef77aa8537)]:
  - @sl-design-system/shared@0.2.10
  - @sl-design-system/icon@0.0.10
  - @sl-design-system/button@0.0.27

## 0.0.15

### Patch Changes

- Updated dependencies [[`d22722e`](https://github.com/sl-design-system/components/commit/d22722e6792c19c76d0fb6ec476fac1ff241d52b)]:
  - @sl-design-system/shared@0.2.9
  - @sl-design-system/button@0.0.26

## 0.0.14

### Patch Changes

- Updated dependencies [[`090c7b0`](https://github.com/sl-design-system/components/commit/090c7b039c8a7cadbdfbed0563764445d792c3da), [`090c7b0`](https://github.com/sl-design-system/components/commit/090c7b039c8a7cadbdfbed0563764445d792c3da)]:
  - @sl-design-system/shared@0.2.8
  - @sl-design-system/button@0.0.25

## 0.0.13

### Patch Changes

- Updated dependencies [[`38b0ca4`](https://github.com/sl-design-system/components/commit/38b0ca4d72014605418639b69410863eb8e231ad)]:
  - @sl-design-system/shared@0.2.7
  - @sl-design-system/button@0.0.24

## 0.0.12

### Patch Changes

- [#1026](https://github.com/sl-design-system/components/pull/1026) [`10c0cab`](https://github.com/sl-design-system/components/commit/10c0cabf69a1c2561a3ce459ed0ac67c7ae1bd6b) - Linting fixes for styling

- Updated dependencies [[`10c0cab`](https://github.com/sl-design-system/components/commit/10c0cabf69a1c2561a3ce459ed0ac67c7ae1bd6b), [`10c0cab`](https://github.com/sl-design-system/components/commit/10c0cabf69a1c2561a3ce459ed0ac67c7ae1bd6b)]:
  - @sl-design-system/button-bar@0.0.6
  - @sl-design-system/button@0.0.23
  - @sl-design-system/icon@0.0.9

## 0.0.11

### Patch Changes

- [#1018](https://github.com/sl-design-system/components/pull/1018) [`aaa09ff`](https://github.com/sl-design-system/components/commit/aaa09ffb78db9df6298ce77d51a79b7aed213e59) - Fix 3rd party dependencies to be peerDependencies instead

- [#995](https://github.com/sl-design-system/components/pull/995) [`12b0477`](https://github.com/sl-design-system/components/commit/12b0477da1f7ce615269b228a6fceb7cb8c6b4f5) - Linting fixes due to new eslint configuration

- Updated dependencies [[`aaa09ff`](https://github.com/sl-design-system/components/commit/aaa09ffb78db9df6298ce77d51a79b7aed213e59), [`12b0477`](https://github.com/sl-design-system/components/commit/12b0477da1f7ce615269b228a6fceb7cb8c6b4f5)]:
  - @sl-design-system/button-bar@0.0.5
  - @sl-design-system/shared@0.2.6
  - @sl-design-system/icon@0.0.8
  - @sl-design-system/button@0.0.22

## 0.0.10

### Patch Changes

- Updated dependencies [[`dbc032b`](https://github.com/sl-design-system/components/commit/dbc032b3a7587dfcbdb6a2118330b039765cf0fb), [`5da216b`](https://github.com/sl-design-system/components/commit/5da216b3713c328eba06113d77d642462e1f05fc)]:
  - @sl-design-system/shared@0.2.5
  - @sl-design-system/button@0.0.21

## 0.0.9

### Patch Changes

- Updated dependencies [[`216d62e`](https://github.com/sl-design-system/components/commit/216d62eb5a16277b4ea2767ea0530e570bf40abf), [`216d62e`](https://github.com/sl-design-system/components/commit/216d62eb5a16277b4ea2767ea0530e570bf40abf), [`216d62e`](https://github.com/sl-design-system/components/commit/216d62eb5a16277b4ea2767ea0530e570bf40abf)]:
  - @sl-design-system/shared@0.2.4
  - @sl-design-system/button@0.0.20

## 0.0.8

### Patch Changes

- [#969](https://github.com/sl-design-system/components/pull/969) [`207bb08`](https://github.com/sl-design-system/components/commit/207bb08fdae47c80eb74eb07164d3a0478f6ae78) - Set dialog overflow from hidden (default) to visible

- Updated dependencies [[`afc3d60`](https://github.com/sl-design-system/components/commit/afc3d606c20409b4ad2d589ffc0b899d3f853997)]:
  - @sl-design-system/shared@0.2.3
  - @sl-design-system/button@0.0.19

## 0.0.7

### Patch Changes

- [#937](https://github.com/sl-design-system/components/pull/937) [`e4e94cb`](https://github.com/sl-design-system/components/commit/e4e94cbae85ef09c029920db0cb0ac9c92939097) - - Fix large body text

  - Fix backdrop not fading in/out during show/close
  - Fix backdrop not animating after pressing Escape
  - Add `--sl-dialog-max-inline-size` CSS public API

- [#925](https://github.com/sl-design-system/components/pull/925) [`2aff1dd`](https://github.com/sl-design-system/components/commit/2aff1dd7aa946cb2ee998d7d121ab585ca9ad39b) - - Add `sl-cancel` and `sl-close` events

  - Rename `disableClose` to `disableCancel` to better reflect its behavior
  - Rename `closingButton` to `closeButton` to better align with naming conventions

- [#925](https://github.com/sl-design-system/components/pull/925) [`2aff1dd`](https://github.com/sl-design-system/components/commit/2aff1dd7aa946cb2ee998d7d121ab585ca9ad39b) - Bump Lit and related dependencies

- Updated dependencies [[`06cfb6b`](https://github.com/sl-design-system/components/commit/06cfb6bff8f2c1a8d4a132099f21f2e8dc4f2461), [`e4e94cb`](https://github.com/sl-design-system/components/commit/e4e94cbae85ef09c029920db0cb0ac9c92939097), [`9320cbc`](https://github.com/sl-design-system/components/commit/9320cbc446e479435860ad5f9756725b36acf764), [`2aff1dd`](https://github.com/sl-design-system/components/commit/2aff1dd7aa946cb2ee998d7d121ab585ca9ad39b)]:
  - @sl-design-system/shared@0.2.2
  - @sl-design-system/button-bar@0.0.4
  - @sl-design-system/icon@0.0.7
  - @sl-design-system/button@0.0.18

## 0.0.6

### Patch Changes

- [#887](https://github.com/sl-design-system/components/pull/887) [`316c87a`](https://github.com/sl-design-system/components/commit/316c87a2eca2b7a0c9c7b0f5225e63a5ecdb5b26) - Added an animation of 0.001 seconds on open and close when reduced motion is on, otherwise the 'animationend' event isn't triggerd and the dialog doesn't close. (0s causes it still not to work in older versions of safari)

- Updated dependencies [[`c9c1395`](https://github.com/sl-design-system/components/commit/c9c1395c60eeb958dd25098e85c94818fac635bc)]:
  - @sl-design-system/button@0.0.17

## 0.0.5

### Patch Changes

- [#800](https://github.com/sl-design-system/components/pull/800) [`72212cb`](https://github.com/sl-design-system/components/commit/72212cbd4a60737b1077d98a94fc0e37188ffcec) - Added aria-label to icon-only close button

- Updated dependencies [[`820171d`](https://github.com/sl-design-system/components/commit/820171dd3b507d92a4e885e2fb452d2984c0f27b), [`a05db1d`](https://github.com/sl-design-system/components/commit/a05db1dcc19153ce0c843782c6d5aff46a992acf), [`bbf18f7`](https://github.com/sl-design-system/components/commit/bbf18f7453debffe8f3bebf096a0552b8df60500), [`555c301`](https://github.com/sl-design-system/components/commit/555c301f416a7a35dad4f167b21b91f0c735ce51), [`820171d`](https://github.com/sl-design-system/components/commit/820171dd3b507d92a4e885e2fb452d2984c0f27b), [`0b41208`](https://github.com/sl-design-system/components/commit/0b41208f390b27e3738e0d81258abeaa18e19a0f), [`b507ee0`](https://github.com/sl-design-system/components/commit/b507ee07e119733d285a348e74f34c4b2d172902), [`d881d5f`](https://github.com/sl-design-system/components/commit/d881d5fc5274be5275f910f445a16408d6bb2373)]:
  - @sl-design-system/button@0.0.16
  - @sl-design-system/icon@0.0.6
  - @sl-design-system/shared@0.2.1

## 0.0.4

### Patch Changes

- [#790](https://github.com/sl-design-system/components/pull/790) [`9b8e371`](https://github.com/sl-design-system/components/commit/9b8e371932fbe979f3250e07c605ad39239d4f82) - Upgrade to latest `@open-wc/scoped-elements` to track the standards spec

- Updated dependencies [[`4ca7b20`](https://github.com/sl-design-system/components/commit/4ca7b20ee7d09ee2ccfcf2743fd48f00a8207e39), [`4ca7b20`](https://github.com/sl-design-system/components/commit/4ca7b20ee7d09ee2ccfcf2743fd48f00a8207e39), [`9b8e371`](https://github.com/sl-design-system/components/commit/9b8e371932fbe979f3250e07c605ad39239d4f82)]:
  - @sl-design-system/icon@0.0.5

## 0.0.3

### Patch Changes

- [#679](https://github.com/sl-design-system/components/pull/679) [`e123f89`](https://github.com/sl-design-system/components/commit/e123f894a45a70d0d26ebd5f8a66bc41ea78814d) - Added dialog component

- [#688](https://github.com/sl-design-system/components/pull/688) [`a816bfe`](https://github.com/sl-design-system/components/commit/a816bfec8e3459cc3b12def88922a421345768f0) - Upgrade to Lit 3.0

- Updated dependencies [[`a816bfe`](https://github.com/sl-design-system/components/commit/a816bfec8e3459cc3b12def88922a421345768f0)]:
  - @sl-design-system/button-bar@0.0.3
  - @sl-design-system/icon@0.0.4

## 0.0.2

### Patch Changes

- [#381](https://github.com/sl-design-system/components/pull/381) [`bf663ee`](https://github.com/sl-design-system/components/commit/bf663eecbb5e1607562c94058002569d481298eb) - Fix types to work without "nodenext" module resolution

- Updated dependencies [[`bf663ee`](https://github.com/sl-design-system/components/commit/bf663eecbb5e1607562c94058002569d481298eb)]:
  - @sl-design-system/button-bar@0.0.2

## 0.0.1

### Patch Changes

- [#352](https://github.com/sl-design-system/components/pull/352) [`26866e0`](https://github.com/sl-design-system/components/commit/26866e0eda550e6c17f37f0e9cb6a9d4302c06bb) - Refactor all NPM packages to `@sl-design-system/<component|theme>`

- Updated dependencies [[`26866e0`](https://github.com/sl-design-system/components/commit/26866e0eda550e6c17f37f0e9cb6a9d4302c06bb)]:
  - @sl-design-system/button-bar@0.0.1
