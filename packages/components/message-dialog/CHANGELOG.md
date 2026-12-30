# @sl-design-system/message-dialog

## 1.2.0

### Minor Changes

- [#4028](https://github.com/sl-design-system/components/pull/4028) [`683ab85`](https://github.com/sl-design-system/components/commit/683ab85e6cbb5abf11fac7924ac7bc877bc6dec9) - New `typeToConfirm` option: the dialog shows a text field, and a button marked with `requiresConfirmation` only continues once the user has typed the given text, ignoring case and surrounding whitespace. Until then, clicking it shows an error on the text field and keeps the dialog open. Use it for destructive actions that are hard to undo. Pass a string, or `{ text, label }` for a custom label. `MessageDialog.confirm()` takes it as a third `options` argument and marks its OK button for you. The message dialog now depends on `@sl-design-system/form` and `@sl-design-system/text-field`.

  Pressing Enter or Space on a button no longer cancels the dialog as if the backdrop was clicked.

  Add the `sl.messageDialog.typeToConfirm` and `sl.messageDialog.typeToConfirmError` translations in Dutch, Italian, Polish and Spanish.

### Patch Changes

- [#3941](https://github.com/sl-design-system/components/pull/3941) [`a5aee4b`](https://github.com/sl-design-system/components/commit/a5aee4be8245176df02bf651e7924eeec3289e20) - Expose more elements as CSS parts:

  - `sl-menu-item-group`: add `heading` part to the group heading
  - `sl-message-dialog`: add `dialog` part to the native `<dialog>` element

- [#4002](https://github.com/sl-design-system/components/pull/4002) [`edaa8bf`](https://github.com/sl-design-system/components/commit/edaa8bf3e695fc0950ea9818cd6f4d6fcd4fed6e) - Log a clear console error instead of throwing when `register.js` is imported after `<sl-message-dialog>` has already been registered

- Updated dependencies [[`96228ce`](https://github.com/sl-design-system/components/commit/96228cea1e0baa4cfaa609ac29ae1c82da488dd0), [`8027fb2`](https://github.com/sl-design-system/components/commit/8027fb262aeb53b743b6dc62e6e4b60403b21c45), [`a026637`](https://github.com/sl-design-system/components/commit/a026637100213990b1f321b9503767c4a1cfc3a2), [`16f49f6`](https://github.com/sl-design-system/components/commit/16f49f6888bdc988b3a29748a3c82549dd8dfb58), [`cc49ebe`](https://github.com/sl-design-system/components/commit/cc49ebeb2edc4c3ec5389428369ed020c38906a6), [`e309176`](https://github.com/sl-design-system/components/commit/e309176b62997514f38a5a2d33ce0c823cc7a95e), [`bffe27f`](https://github.com/sl-design-system/components/commit/bffe27f68ed1ac39d56d6b7abbdbbf95cedf676c), [`97102e7`](https://github.com/sl-design-system/components/commit/97102e7a4db8cd627f38697f490d138c03caf82b), [`a27f2d7`](https://github.com/sl-design-system/components/commit/a27f2d7140d381e2319df84bb535d3ec1dc02db2), [`d5e7379`](https://github.com/sl-design-system/components/commit/d5e7379451263161ec20fe7adf80564fb95c0b39), [`97102e7`](https://github.com/sl-design-system/components/commit/97102e7a4db8cd627f38697f490d138c03caf82b), [`8027fb2`](https://github.com/sl-design-system/components/commit/8027fb262aeb53b743b6dc62e6e4b60403b21c45)]:
  - @sl-design-system/form@1.8.0
  - @sl-design-system/shared@0.15.0
  - @sl-design-system/button@2.3.3
  - @sl-design-system/text-field@1.7.3
  - @sl-design-system/dialog@3.0.0

## 1.1.7

### Patch Changes

- [#3694](https://github.com/sl-design-system/components/pull/3694) [`9417d4a`](https://github.com/sl-design-system/components/commit/9417d4ab0e2f0a2df800db4be713bc4cb7c299c3) - Fix published imports to resolve built JavaScript and type declarations by default, while preserving local source imports through a custom export condition.

- Updated dependencies [[`9417d4a`](https://github.com/sl-design-system/components/commit/9417d4ab0e2f0a2df800db4be713bc4cb7c299c3)]:
  - @sl-design-system/button@2.3.1
  - @sl-design-system/dialog@2.1.4
  - @sl-design-system/shared@0.14.1

## 1.1.6

### Patch Changes

- [#3571](https://github.com/sl-design-system/components/pull/3571) [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652) - Build the package with tsdown

  The build has moved from esbuild to [tsdown](https://tsdown.dev). The public API is unchanged, but the published layout is different: compiled output now lives in `dist/` instead of the package root, and the package is resolved entirely through `exports`. The `main`, `module` and `types` fields have been dropped, since `exports` already points at both the JavaScript and, alongside it, the type declarations.

  Bundlers and TypeScript setups that understand `exports` (`moduleResolution: bundler`, `node16` or `nodenext`) need no changes.

- [#3571](https://github.com/sl-design-system/components/pull/3571) [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652) - Declare dependencies that were previously missing from `package.json`

  These packages imported modules they never declared, relying on those packages happening to be present in the monorepo's hoisted `node_modules`. That works inside this repository, but it leaves consumers to install the transitive dependencies themselves, and it breaks under strict installers such as pnpm or Yarn PnP.

  Newly declared runtime dependencies:

  - `calendar`, `combobox`, `listbox`, `message-dialog`, `time-field` → `@sl-design-system/shared`
  - `card` → `@sl-design-system/menu`, `@sl-design-system/toggle-button`
  - `emoji` → `@sl-design-system/search-field`, `@sl-design-system/tabs`
  - `form` → `@sl-design-system/icon`
  - `paginator` → `@sl-design-system/data-source`, `@sl-design-system/listbox`
  - `panel`, `toggle-button` → `@sl-design-system/button`
  - `tree` → `@sl-design-system/menu`

  Newly declared peer dependencies:

  - `card`, `checkbox`, `editor`, `radio-group`, `toggle-group` → `@open-wc/scoped-elements`
  - `text-area`, `time-field`, `tree` → `@lit/localize`
  - `paginator` → `lit`

  Existing dependency ranges were also brought up to date: `editor` on `@sl-design-system/form` and `@sl-design-system/shared`, `emoji` and `form` on `@sl-design-system/shared`, and `tree` on `@sl-design-system/skeleton`.

- Updated dependencies [[`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652), [`4059835`](https://github.com/sl-design-system/components/commit/405983528dd1437f08ef23ffe095d2da740ba3dd), [`4059835`](https://github.com/sl-design-system/components/commit/405983528dd1437f08ef23ffe095d2da740ba3dd), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652)]:
  - @sl-design-system/button@2.3.0
  - @sl-design-system/dialog@2.1.3
  - @sl-design-system/shared@0.14.0

## 1.1.5

### Patch Changes

- [#3448](https://github.com/sl-design-system/components/pull/3448) [`14ea88b`](https://github.com/sl-design-system/components/commit/14ea88b50c33027cc6b80ad93321b7911d3284f6) - Update `@open-wc/scoped-elements` due to typing fix

  This update fixes the export of the typings, which causes errors due to missing `override` keywords in the components. This is a patch update, as it only contains a fix for the export of the typings and does not introduce any breaking changes.

- Updated dependencies [[`14ea88b`](https://github.com/sl-design-system/components/commit/14ea88b50c33027cc6b80ad93321b7911d3284f6), [`7f08962`](https://github.com/sl-design-system/components/commit/7f08962d1e7313a87b58729d64c88e283c686e68)]:
  - @sl-design-system/dialog@2.1.1
  - @sl-design-system/button@2.1.1

## 1.1.4

### Patch Changes

- [#3147](https://github.com/sl-design-system/components/pull/3147) [`946eda3`](https://github.com/sl-design-system/components/commit/946eda3c933c3fe90c460f0645d90cd45e5738b4) - Use `<h1>` instead of `<h2>` for the dialog title. Since a dialog is independent of the surrounding page content, it has its own heading hierarchy and the title should always be the top-level heading.

- Updated dependencies [[`50590de`](https://github.com/sl-design-system/components/commit/50590de476ff108cc28b865dbc96e3ca48399538), [`dd96d1b`](https://github.com/sl-design-system/components/commit/dd96d1b88f030a7b4a81b51d77a8461b5692909c), [`50590de`](https://github.com/sl-design-system/components/commit/50590de476ff108cc28b865dbc96e3ca48399538), [`946eda3`](https://github.com/sl-design-system/components/commit/946eda3c933c3fe90c460f0645d90cd45e5738b4)]:
  - @sl-design-system/button@2.0.0
  - @sl-design-system/dialog@2.1.0

## 1.1.3

### Patch Changes

- [#2913](https://github.com/sl-design-system/components/pull/2913) [`ce9c4ae`](https://github.com/sl-design-system/components/commit/ce9c4ae7b63b365e95289f2de2f9f13f6120a197) - Accessibility improvement - the message dialog uses `<h2>` for title.

## 1.1.2

### Patch Changes

- [#2481](https://github.com/sl-design-system/components/pull/2481) [`0c4f19b`](https://github.com/sl-design-system/components/commit/0c4f19beb6f66b6cba944c6bc4589252113554fb) - Changed token used for the width of the focusring

- [#2547](https://github.com/sl-design-system/components/pull/2547) [`8f29a45`](https://github.com/sl-design-system/components/commit/8f29a4527d8fbe2bace08e32e31ba93aee0baf68) - Bump patch version of `@open-wc/scoped-elements` peer dependency

- [#2548](https://github.com/sl-design-system/components/pull/2548) [`5db3329`](https://github.com/sl-design-system/components/commit/5db33293ac0ac53dcb13c607a4df76500eca7141) - Fixed wrong token for bold font-weight

- Updated dependencies [[`0c4f19b`](https://github.com/sl-design-system/components/commit/0c4f19beb6f66b6cba944c6bc4589252113554fb), [`0b48907`](https://github.com/sl-design-system/components/commit/0b48907b54289cbfd37266d870a42baba071ba1a), [`0c4f19b`](https://github.com/sl-design-system/components/commit/0c4f19beb6f66b6cba944c6bc4589252113554fb), [`8f29a45`](https://github.com/sl-design-system/components/commit/8f29a4527d8fbe2bace08e32e31ba93aee0baf68), [`17fbc40`](https://github.com/sl-design-system/components/commit/17fbc404a27bada6a5013c84c34a2936de604f16), [`5db3329`](https://github.com/sl-design-system/components/commit/5db33293ac0ac53dcb13c607a4df76500eca7141)]:
  - @sl-design-system/button@1.2.5
  - @sl-design-system/dialog@2.0.2

## 1.1.1

### Patch Changes

- [#2036](https://github.com/sl-design-system/components/pull/2036) [`b411a41`](https://github.com/sl-design-system/components/commit/b411a415b496b0ca15677b58ca41c7d770833b6e) - Improved translations by using `id` to prevent unnecessary overwriting, which will also help with adding translations in more languages in the future.

- Updated dependencies [[`b411a41`](https://github.com/sl-design-system/components/commit/b411a415b496b0ca15677b58ca41c7d770833b6e)]:
  - @sl-design-system/dialog@2.0.1
  - @sl-design-system/button@1.2.4

## 1.1.0

### Minor Changes

- [#1836](https://github.com/sl-design-system/components/pull/1836) [`ab33cc8`](https://github.com/sl-design-system/components/commit/ab33cc86cc01480fb20206be689f9bbdb62bf0ad) - Refactor message-dialog to use contextual tokens
  - Remove the `subtitle` attribute from `MessageDialogConfig` (this is a non-breaking change)
  - Use new contextual tokens for styling
  - Use a plain `<dialog>` instead of inheriting from `<sl-dialog>`
  - Use same desktop animations as `<sl-dialog>`

### Patch Changes

- Updated dependencies [[`ab33cc8`](https://github.com/sl-design-system/components/commit/ab33cc86cc01480fb20206be689f9bbdb62bf0ad)]:
  - @sl-design-system/dialog@2.0.0
  - @sl-design-system/button@1.2.2

## 1.0.1

### Patch Changes

- [#1866](https://github.com/sl-design-system/components/pull/1866) [`fe3c562`](https://github.com/sl-design-system/components/commit/fe3c562d4e18ab93e9209aaab1a604774cfba5fb) - Replace generic `unknown` type with `any` to be more forgiving

- Updated dependencies []:
  - @sl-design-system/button@1.2.1
  - @sl-design-system/dialog@1.2.1

## 1.0.0

### Major Changes

- [`8e75a53`](https://github.com/sl-design-system/components/commit/8e75a5312f15ee77aa61782049acc0a4a54b8aa6) - First stable release

### Patch Changes

- [#1379](https://github.com/sl-design-system/components/pull/1379) [`4242ea2`](https://github.com/sl-design-system/components/commit/4242ea24a85d758a71bb8c88aa6ae8a0aba442b5) - Various improvements:

  - Add `autofocus` attribute to `MessageDialogButton` config
  - Per the documentation, cancel buttons must use `fill="outline"` and `variant="primary"`
  - Improve API documentation

- [#1392](https://github.com/sl-design-system/components/pull/1392) [`fdf3644`](https://github.com/sl-design-system/components/commit/fdf36446ce68afe58d10ace6706258a46c822579) - A message dialog should be centered on mobile, unlike the dialog

- Updated dependencies [[`fdf3644`](https://github.com/sl-design-system/components/commit/fdf36446ce68afe58d10ace6706258a46c822579), [`6c7f900`](https://github.com/sl-design-system/components/commit/6c7f9004959dfbb7a715a6ecec8d82da6b1e5e9c), [`4242ea2`](https://github.com/sl-design-system/components/commit/4242ea24a85d758a71bb8c88aa6ae8a0aba442b5)]:
  - @sl-design-system/dialog@1.0.3
  - @sl-design-system/button@1.0.2

## 0.0.11

### Patch Changes

- Updated dependencies [[`fe047da`](https://github.com/sl-design-system/components/commit/fe047da265a3d657d74ee26df95ebd73f2d7ef7f), [`c4012af`](https://github.com/sl-design-system/components/commit/c4012af75faaec57e3a1dc5d7f2e8205ce1d3805), [`c4012af`](https://github.com/sl-design-system/components/commit/c4012af75faaec57e3a1dc5d7f2e8205ce1d3805)]:
  - @sl-design-system/button@1.0.0
  - @sl-design-system/dialog@1.0.0

## 0.0.10

### Patch Changes

- [#1243](https://github.com/sl-design-system/components/pull/1243) [`6dbe047`](https://github.com/sl-design-system/components/commit/6dbe047d690a069a16c1d96172accce6fa2980cb) - Fix missing `d.ts` files

- Updated dependencies [[`68b6404`](https://github.com/sl-design-system/components/commit/68b6404bc5574b88daae711a2eb535c2572d23b1)]:
  - @sl-design-system/dialog@0.0.17
  - @sl-design-system/button@0.0.28

## 0.0.9

### Patch Changes

- Updated dependencies []:
  - @sl-design-system/button@0.0.27
  - @sl-design-system/dialog@0.0.16

## 0.0.8

### Patch Changes

- Updated dependencies []:
  - @sl-design-system/button@0.0.26
  - @sl-design-system/dialog@0.0.15

## 0.0.7

### Patch Changes

- Updated dependencies []:
  - @sl-design-system/button@0.0.25
  - @sl-design-system/dialog@0.0.14

## 0.0.6

### Patch Changes

- Updated dependencies []:
  - @sl-design-system/button@0.0.24
  - @sl-design-system/dialog@0.0.13

## 0.0.5

### Patch Changes

- Updated dependencies [[`10c0cab`](https://github.com/sl-design-system/components/commit/10c0cabf69a1c2561a3ce459ed0ac67c7ae1bd6b)]:
  - @sl-design-system/button@0.0.23
  - @sl-design-system/dialog@0.0.12

## 0.0.4

### Patch Changes

- [#1018](https://github.com/sl-design-system/components/pull/1018) [`aaa09ff`](https://github.com/sl-design-system/components/commit/aaa09ffb78db9df6298ce77d51a79b7aed213e59) - Fix 3rd party dependencies to be peerDependencies instead

- [#995](https://github.com/sl-design-system/components/pull/995) [`12b0477`](https://github.com/sl-design-system/components/commit/12b0477da1f7ce615269b228a6fceb7cb8c6b4f5) - Linting fixes due to new eslint configuration

- Updated dependencies [[`aaa09ff`](https://github.com/sl-design-system/components/commit/aaa09ffb78db9df6298ce77d51a79b7aed213e59), [`12b0477`](https://github.com/sl-design-system/components/commit/12b0477da1f7ce615269b228a6fceb7cb8c6b4f5)]:
  - @sl-design-system/dialog@0.0.11
  - @sl-design-system/button@0.0.22

## 0.0.3

### Patch Changes

- Updated dependencies []:
  - @sl-design-system/button@0.0.21
  - @sl-design-system/dialog@0.0.10

## 0.0.2

### Patch Changes

- Updated dependencies [[`216d62e`](https://github.com/sl-design-system/components/commit/216d62eb5a16277b4ea2767ea0530e570bf40abf)]:
  - @sl-design-system/button@0.0.20
  - @sl-design-system/dialog@0.0.9

## 0.0.1

### Patch Changes

- [#965](https://github.com/sl-design-system/components/pull/965) [`be112e9`](https://github.com/sl-design-system/components/commit/be112e9521dfba61a0ae2f229915036406f52bc0) - New utility for showing alert, confirmation or custom message dialogs

- Updated dependencies [[`207bb08`](https://github.com/sl-design-system/components/commit/207bb08fdae47c80eb74eb07164d3a0478f6ae78)]:
  - @sl-design-system/dialog@0.0.8
  - @sl-design-system/button@0.0.19
