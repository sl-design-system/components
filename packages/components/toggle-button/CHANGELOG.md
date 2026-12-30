# @sl-design-system/toggle-button

## 2.0.2

### Patch Changes

- [#3904](https://github.com/sl-design-system/components/pull/3904) [`f2b90d3`](https://github.com/sl-design-system/components/commit/f2b90d30c46af27f179591a1f952d57dc38246a3) - Fix disabled background styling for toggle buttons, including `aria-disabled` buttons.

- Updated dependencies [[`8027fb2`](https://github.com/sl-design-system/components/commit/8027fb262aeb53b743b6dc62e6e4b60403b21c45), [`a026637`](https://github.com/sl-design-system/components/commit/a026637100213990b1f321b9503767c4a1cfc3a2), [`e309176`](https://github.com/sl-design-system/components/commit/e309176b62997514f38a5a2d33ce0c823cc7a95e), [`bffe27f`](https://github.com/sl-design-system/components/commit/bffe27f68ed1ac39d56d6b7abbdbbf95cedf676c), [`d5e7379`](https://github.com/sl-design-system/components/commit/d5e7379451263161ec20fe7adf80564fb95c0b39), [`97102e7`](https://github.com/sl-design-system/components/commit/97102e7a4db8cd627f38697f490d138c03caf82b)]:
  - @sl-design-system/shared@0.15.0
  - @sl-design-system/button@2.3.3
  - @sl-design-system/icon@1.4.7
  - @sl-design-system/tooltip@3.0.3

## 2.0.1

### Patch Changes

- [#3694](https://github.com/sl-design-system/components/pull/3694) [`9417d4a`](https://github.com/sl-design-system/components/commit/9417d4ab0e2f0a2df800db4be713bc4cb7c299c3) - Fix published imports to resolve built JavaScript and type declarations by default, while preserving local source imports through a custom export condition.

- Updated dependencies [[`9417d4a`](https://github.com/sl-design-system/components/commit/9417d4ab0e2f0a2df800db4be713bc4cb7c299c3)]:
  - @sl-design-system/button@2.3.1
  - @sl-design-system/icon@1.4.5
  - @sl-design-system/shared@0.14.1
  - @sl-design-system/tooltip@3.0.2

## 2.0.0

### Major Changes

- [#3687](https://github.com/sl-design-system/components/pull/3687) [`67be16c`](https://github.com/sl-design-system/components/commit/67be16cdeb8469ab3d1f492be2c2ea3d9e45eee8) - First stable release

### Minor Changes

- [#3612](https://github.com/sl-design-system/components/pull/3612) [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707) - These components use the new `ElementInternalsMixin` for their `ElementInternals`. The `internals`
  property has been renamed to `elementInternals`. The old `internals` property is still available as
  a deprecated alias, so this is not a breaking change, but you should update your code, for example
  in tests, to use `elementInternals` instead. Reading `internals` logs a deprecation warning to the
  console in development builds.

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

- [#3571](https://github.com/sl-design-system/components/pull/3571) [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652) - Add `isDevMode()`, available from `@sl-design-system/shared/dev-mode.js`

  Returns whether the code is running in a development build. Bundlers such as Vite replace `import.meta.env.DEV` at build time; in any other environment it is simply `undefined`, so the helper is safe to call anywhere.

  ```ts
  import { isDevMode } from "@sl-design-system/shared/dev-mode.js";

  if (isDevMode()) {
    console.warn("This warning is stripped from production builds");
  }
  ```

  It replaces the inline `import.meta.env?.DEV` checks that guard developer warnings in `@sl-design-system/combobox` (conflicting `autocomplete` and `select-only` configuration), `@sl-design-system/icon` (registering an icon that is already in the registry) and `@sl-design-system/toggle-button` (missing `sl-icon` in the default slot). The behaviour of those warnings is unchanged.

  Previously each of those files reached for the typing via `/// <reference types="vite/client" />`. That is not a private detail: it also declares `*.css` as an _empty_ ambient module in every TypeScript program that compiles these sources, which broke `import styles from './x.css'` for downstream consumers that do not use Vite. Typing `import.meta.env` locally in one place keeps that out of the published sources.

  Note that `@sl-design-system/icon` now depends on `@sl-design-system/shared`; previously it had no dependencies of its own.

- Updated dependencies [[`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652), [`4059835`](https://github.com/sl-design-system/components/commit/405983528dd1437f08ef23ffe095d2da740ba3dd), [`4059835`](https://github.com/sl-design-system/components/commit/405983528dd1437f08ef23ffe095d2da740ba3dd), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652)]:
  - @sl-design-system/button@2.3.0
  - @sl-design-system/icon@1.4.4
  - @sl-design-system/shared@0.14.0
  - @sl-design-system/tooltip@3.0.1

## 1.0.0

### Major Changes

- [#3368](https://github.com/sl-design-system/components/pull/3368) [`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03) - Refactor toggle button to use an internal `<button>` element. This improves accessibility and removes the need for manual keyboard and ARIA handling.

  **Breaking changes**

  - The `[pressed]`, `[icon-only]`, `[text-only]`, and `[error]` attributes have been replaced by CSS custom states (`:state(pressed)`, `:state(icon-only)`, `:state(text-only)`, `:state(error)`). Update any custom styles targeting these attributes.
  - The `shape` property type has changed from `ButtonShape` to `ToggleButtonShape` (`'rect' | 'pill'`).
  - The `pressed` property is no longer reflected as an attribute. Use `:state(pressed)` for styling.
  - The `label` property (previously reflected as `aria-label`) has been removed. Use the new `tooltip` property instead.

  **New features**

  - Added a `tooltip` property for declaratively adding a tooltip. For icon-only buttons the tooltip acts as the accessible label; for other buttons it acts as an accessible description.
  - Added CSS parts `button` and `tooltip` for styling the internal elements.
  - Focus is now delegated to the internal `<button>` via `delegatesFocus: true`.
  - ARIA attributes set on the host are now forwarded to the internal `<button>` via `ForwardAriaMixin`.

### Minor Changes

- [#3368](https://github.com/sl-design-system/components/pull/3368) [`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03) - Add `tooltip` property

  Previously, adding a tooltip to any kind of component required adding a sibling `<sl-tooltip>` element manually and wiring up the correct `aria-describedby` or `aria-labelledby` relationship by hand. This was especially cumbersome for icon-only buttons, where the tooltip doubles as the accessible label.

  The new `tooltip` property improves the Developer Experience by letting you set a tooltip directly on the component.

  For buttons, it handles all the accessibility wiring automatically:

  - For **icon-only buttons** the tooltip text acts as the accessible label (`aria-labelledby`).
  - For **text buttons** the tooltip text acts as an accessible description (`aria-describedby`).

### Patch Changes

- Updated dependencies [[`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03), [`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03)]:
  - @sl-design-system/shared@0.13.0
  - @sl-design-system/tooltip@3.0.0

## 0.0.17

### Patch Changes

- [#3499](https://github.com/sl-design-system/components/pull/3499) [`8e583d9`](https://github.com/sl-design-system/components/commit/8e583d9894ad680f4a7141a9c9b03bd999993d3b) - Changed the default color of the icon from --sl-color-foreground-neutral-bold to --sl-color-foreground-neutral-onBold.

- Updated dependencies [[`ab43bd7`](https://github.com/sl-design-system/components/commit/ab43bd715bfb51b1a007bf2acb87e7061ae8ad19), [`b40a00a`](https://github.com/sl-design-system/components/commit/b40a00a7d2987aebe11982476f5dd6f158eab3b1), [`c7efbd2`](https://github.com/sl-design-system/components/commit/c7efbd275e4638d5e94daa5d1a46fba73711f340)]:
  - @sl-design-system/icon@1.4.3
  - @sl-design-system/shared@0.12.3

## 0.0.16

### Patch Changes

- [#3392](https://github.com/sl-design-system/components/pull/3392) [`f2d2914`](https://github.com/sl-design-system/components/commit/f2d2914f4622de01b49e49b78abc17956e7438d3) - Expose and enforce `aria-disabled="true"` on disabled menu items and toggle buttons so assistive technologies announce them as unavailable and the components remain non-interactive

- [#3448](https://github.com/sl-design-system/components/pull/3448) [`14ea88b`](https://github.com/sl-design-system/components/commit/14ea88b50c33027cc6b80ad93321b7911d3284f6) - Update `@open-wc/scoped-elements` due to typing fix

  This update fixes the export of the typings, which causes errors due to missing `override` keywords in the components. This is a patch update, as it only contains a fix for the export of the typings and does not introduce any breaking changes.

- Updated dependencies [[`b19dbe7`](https://github.com/sl-design-system/components/commit/b19dbe7d6bffbf3f7e1373f4bcc5693b4352c3ba), [`14ea88b`](https://github.com/sl-design-system/components/commit/14ea88b50c33027cc6b80ad93321b7911d3284f6)]:
  - @sl-design-system/shared@0.12.2
  - @sl-design-system/tooltip@2.0.1

## 0.0.15

### Patch Changes

- Updated dependencies [[`7156788`](https://github.com/sl-design-system/components/commit/71567885f818c1725916456bda135c08a8f7abef), [`53cdac2`](https://github.com/sl-design-system/components/commit/53cdac2ee98ebfe90587479a9c101c1e0d248c5b)]:
  - @sl-design-system/tooltip@2.0.0

## 0.0.14

### Patch Changes

- [#3089](https://github.com/sl-design-system/components/pull/3089) [`5773ea6`](https://github.com/sl-design-system/components/commit/5773ea6399073ba3f212b5fbfdbab3138b8d1894) - Updated sl-toggle-button to use aria-labelledby for its tooltip connection when in icon-only mode. This ensures better accessibility and prevents duplicate labels by removing the redundant aria-label attribute from the host element while preserving its `label` property value.

- Updated dependencies [[`b68dbc8`](https://github.com/sl-design-system/components/commit/b68dbc853697b015be8ab99a89c936dd627a9de4), [`50590de`](https://github.com/sl-design-system/components/commit/50590de476ff108cc28b865dbc96e3ca48399538), [`dd96d1b`](https://github.com/sl-design-system/components/commit/dd96d1b88f030a7b4a81b51d77a8461b5692909c), [`50590de`](https://github.com/sl-design-system/components/commit/50590de476ff108cc28b865dbc96e3ca48399538)]:
  - @sl-design-system/tooltip@1.4.0
  - @sl-design-system/shared@0.12.0

## 0.0.13

### Patch Changes

- Updated dependencies [[`716e305`](https://github.com/sl-design-system/components/commit/716e305a7cc5cbafb5dd97b16c9f70e4320d45e4), [`1eb362d`](https://github.com/sl-design-system/components/commit/1eb362dd94930ce7c1cf028f3cfa7a3eec903ab2), [`716e305`](https://github.com/sl-design-system/components/commit/716e305a7cc5cbafb5dd97b16c9f70e4320d45e4), [`330e06f`](https://github.com/sl-design-system/components/commit/330e06ff36c7a5c96cf313b60a5013d6307477c7), [`14e1286`](https://github.com/sl-design-system/components/commit/14e12869d8250c9292b15c60e69c99907277302e), [`2f8d8bf`](https://github.com/sl-design-system/components/commit/2f8d8bf32ca6e90eb9d117c1fcc434a59905769c), [`16de6e2`](https://github.com/sl-design-system/components/commit/16de6e28a36896904a0da7e6e72f0e859d5ed351)]:
  - @sl-design-system/tooltip@1.3.2
  - @sl-design-system/shared@0.11.0
  - @sl-design-system/icon@1.4.2

## 0.0.12

### Patch Changes

- Updated dependencies [[`e3eb2de`](https://github.com/sl-design-system/components/commit/e3eb2de61e86203aab22cd55bbad4cc058e66a2d)]:
  - @sl-design-system/shared@0.10.0
  - @sl-design-system/tooltip@1.3.1

## 0.0.11

### Patch Changes

- [#2734](https://github.com/sl-design-system/components/pull/2734) [`f676dd5`](https://github.com/sl-design-system/components/commit/f676dd52c83ef2f3429d9a393b5ec634fc05bf0e) - Refactored token for icon sizing, this was still using tokens that have now moved to the deprecated css files.

- Updated dependencies [[`f676dd5`](https://github.com/sl-design-system/components/commit/f676dd52c83ef2f3429d9a393b5ec634fc05bf0e), [`d807cb2`](https://github.com/sl-design-system/components/commit/d807cb22702dc5ac1399cf0528f9ceeeb1f09f60)]:
  - @sl-design-system/icon@1.4.1

## 0.0.10

### Patch Changes

- [#2677](https://github.com/sl-design-system/components/pull/2677) [`c76f3c8`](https://github.com/sl-design-system/components/commit/c76f3c86cc289be16bdf7ad4ec09baf910d67361) - Use `import.meta.env.DEV` instead of custom `isDevMode()` check

- Updated dependencies [[`d3b9d45`](https://github.com/sl-design-system/components/commit/d3b9d4512e33dbf10a2aa28efc94a54b93002285), [`659a92a`](https://github.com/sl-design-system/components/commit/659a92af4732d339f9830368b1e0e3bd48221714), [`c76f3c8`](https://github.com/sl-design-system/components/commit/c76f3c86cc289be16bdf7ad4ec09baf910d67361), [`f025c0f`](https://github.com/sl-design-system/components/commit/f025c0f3cbb83b72c80563e9d989402608add193), [`e2543df`](https://github.com/sl-design-system/components/commit/e2543df011b9d65b8e11a07323b3712f52859e0e)]:
  - @sl-design-system/tooltip@1.3.0
  - @sl-design-system/shared@0.9.1
  - @sl-design-system/icon@1.3.1

## 0.0.9

### Patch Changes

- [#2481](https://github.com/sl-design-system/components/pull/2481) [`0c4f19b`](https://github.com/sl-design-system/components/commit/0c4f19beb6f66b6cba944c6bc4589252113554fb) - Changed token used for the width of the focusring

- [#2547](https://github.com/sl-design-system/components/pull/2547) [`8f29a45`](https://github.com/sl-design-system/components/commit/8f29a4527d8fbe2bace08e32e31ba93aee0baf68) - Bump patch version of `@open-wc/scoped-elements` peer dependency

- Updated dependencies [[`8f29a45`](https://github.com/sl-design-system/components/commit/8f29a4527d8fbe2bace08e32e31ba93aee0baf68), [`8f29a45`](https://github.com/sl-design-system/components/commit/8f29a4527d8fbe2bace08e32e31ba93aee0baf68), [`29f38d4`](https://github.com/sl-design-system/components/commit/29f38d4a44003f63e20965ed176dfa9bc16851e7), [`0e2e426`](https://github.com/sl-design-system/components/commit/0e2e426041997a299f3e35bcde499909d62f7ce9), [`17fbc40`](https://github.com/sl-design-system/components/commit/17fbc404a27bada6a5013c84c34a2936de604f16)]:
  - @sl-design-system/shared@0.9.0
  - @sl-design-system/icon@1.3.0
  - @sl-design-system/tooltip@1.1.7

## 0.0.8

### Patch Changes

- Updated dependencies [[`d212503`](https://github.com/sl-design-system/components/commit/d21250333818c229635688c01a139b57ccd5ec86), [`1072075`](https://github.com/sl-design-system/components/commit/1072075e3f1b5f0bf8b07dc1f89fd39b9f7103d0), [`4a6f8ba`](https://github.com/sl-design-system/components/commit/4a6f8ba02f49e8be7b37028c9b6a558ad91d9664)]:
  - @sl-design-system/tooltip@1.1.5
  - @sl-design-system/shared@0.8.0

## 0.0.7

### Patch Changes

- [#1902](https://github.com/sl-design-system/components/pull/1902) [`c4c3ba2`](https://github.com/sl-design-system/components/commit/c4c3ba21ef185ff2fa08f7ed0f04dc17029c2d6b) - Improved contrast between selected and unselected toggle button

- Updated dependencies [[`ab33cc8`](https://github.com/sl-design-system/components/commit/ab33cc86cc01480fb20206be689f9bbdb62bf0ad), [`cfcd262`](https://github.com/sl-design-system/components/commit/cfcd262dd65859170196af041f1f6bdceefaf4f5)]:
  - @sl-design-system/shared@0.7.0
  - @sl-design-system/tooltip@1.1.4

## 0.0.6

### Patch Changes

- Updated dependencies [[`fa0b85d`](https://github.com/sl-design-system/components/commit/fa0b85d46c08018cd43de432c3a9705e7aede2c8), [`eaca9d2`](https://github.com/sl-design-system/components/commit/eaca9d24a6086d7a60dc5efc5332f16e80485d36), [`fe3c562`](https://github.com/sl-design-system/components/commit/fe3c562d4e18ab93e9209aaab1a604774cfba5fb)]:
  - @sl-design-system/shared@0.6.0
  - @sl-design-system/tooltip@1.1.3

## 0.0.5

### Patch Changes

- [#1602](https://github.com/sl-design-system/components/pull/1602) [`6866dd0`](https://github.com/sl-design-system/components/commit/6866dd0f47f7decf2938e62edc8e3f6a865e6f6b) - Fixed toggling `text-only` attribute.

- [#1807](https://github.com/sl-design-system/components/pull/1807) [`b0ac221`](https://github.com/sl-design-system/components/commit/b0ac22130da66c4f1ce68bf008a4e22a456ea768) - Incorporate the new contextual tokens and add new options:

  - add size `sm`
  - add shape `pill` | `square`
  - changed fill `ghost` `to solid`

  Toggle button now defaults to `solid` instead of `outline` fill, to match the behaviour of the regular button.

- Updated dependencies [[`6309452`](https://github.com/sl-design-system/components/commit/63094521a7b262bd80c1a9a377086093d2844a8d), [`cab0938`](https://github.com/sl-design-system/components/commit/cab093898b324073801945fc3771eec2014d6652), [`e0b5ae4`](https://github.com/sl-design-system/components/commit/e0b5ae44fd61afd603927522fc8024c6ae7829bb), [`40cc538`](https://github.com/sl-design-system/components/commit/40cc538648e6ed5ac453fbe708bae8761caaab5e), [`c4a93fb`](https://github.com/sl-design-system/components/commit/c4a93fba6f40b8e843a169117dfdd331a5d9d6e6), [`c19862e`](https://github.com/sl-design-system/components/commit/c19862e56455c3d8e27a9afc33bf684f89b04b75), [`bbcb7f7`](https://github.com/sl-design-system/components/commit/bbcb7f7cd48e22fa1e61f24ba645a4131b0c75ee), [`b1e3b74`](https://github.com/sl-design-system/components/commit/b1e3b741e78400e3755ddaa0c5c4fdeed2e3f960), [`e0b5ae4`](https://github.com/sl-design-system/components/commit/e0b5ae44fd61afd603927522fc8024c6ae7829bb), [`4e57f9c`](https://github.com/sl-design-system/components/commit/4e57f9c60835a07db45f74fde73a3bf13b6abe51), [`cab0938`](https://github.com/sl-design-system/components/commit/cab093898b324073801945fc3771eec2014d6652)]:
  - @sl-design-system/shared@0.5.0
  - @sl-design-system/icon@1.1.0
  - @sl-design-system/tooltip@1.1.2

## 0.0.4

### Patch Changes

- Updated dependencies [[`4714b36`](https://github.com/sl-design-system/components/commit/4714b36f1387d4d1731a310b621caf5a33be105b), [`4714b36`](https://github.com/sl-design-system/components/commit/4714b36f1387d4d1731a310b621caf5a33be105b), [`ebe4c8a`](https://github.com/sl-design-system/components/commit/ebe4c8a32e85b753e2aa752a13b2dc23616bf1a9), [`3ce1a3b`](https://github.com/sl-design-system/components/commit/3ce1a3b2c7c185ae6499b7dad22056d4de96a3a0), [`33fd543`](https://github.com/sl-design-system/components/commit/33fd5432f1499051071662aaca9974c212304bc6)]:
  - @sl-design-system/tooltip@1.1.1
  - @sl-design-system/shared@0.4.0

## 0.0.3

### Patch Changes

- [#1488](https://github.com/sl-design-system/components/pull/1488) [`b724cf6`](https://github.com/sl-design-system/components/commit/b724cf629b28ee7afb85ccc072a4a07c8aa0e6bc) - Fixed several issues in toggle button and group that were cause by not using the correct tokens.
  Also fixed an issue that would cause the `calc()` function to be missing in certain tokens.
- Updated dependencies [[`21302c2`](https://github.com/sl-design-system/components/commit/21302c28065512f1c89ffde17dbc3241a2306d5d)]:
  - @sl-design-system/shared@0.3.2

## 0.0.2

### Patch Changes

- [#1479](https://github.com/sl-design-system/components/pull/1479) [`5c4063e`](https://github.com/sl-design-system/components/commit/5c4063ed63560ca3e07940492653d23a4ec009d8) - Add proper tooltip cleanup

- [#1454](https://github.com/sl-design-system/components/pull/1454) [`af62ce4`](https://github.com/sl-design-system/components/commit/af62ce4d0e65b1363b9cede48642bc22d1fc9365) - Refactor and make ready for use in toggle-group

- Updated dependencies [[`e3597ad`](https://github.com/sl-design-system/components/commit/e3597adca3a2b98f1507af55b7fb3748d9c29ffb), [`5c4063e`](https://github.com/sl-design-system/components/commit/5c4063ed63560ca3e07940492653d23a4ec009d8), [`c8b9c89`](https://github.com/sl-design-system/components/commit/c8b9c89a367066ab241348c9f93e6e087ec796ea), [`3070e81`](https://github.com/sl-design-system/components/commit/3070e81b03ec83ef79149c84d3e5e7876b38591f), [`ff1618c`](https://github.com/sl-design-system/components/commit/ff1618cdfa4d0060465d993f656345ba1044f88c), [`96c5ade`](https://github.com/sl-design-system/components/commit/96c5ade1562ca5faf936ce59f13a2fb84abeac56)]:
  - @sl-design-system/icon@1.0.2
  - @sl-design-system/tooltip@1.1.0
  - @sl-design-system/shared@0.3.0

## 0.0.1

### Patch Changes

- [#1365](https://github.com/sl-design-system/components/pull/1365) [`6c7f900`](https://github.com/sl-design-system/components/commit/6c7f9004959dfbb7a715a6ecec8d82da6b1e5e9c) - Added tokens for toggle button and updated style for ghost button to match

- [#1365](https://github.com/sl-design-system/components/pull/1365) [`6c7f900`](https://github.com/sl-design-system/components/commit/6c7f9004959dfbb7a715a6ecec8d82da6b1e5e9c) - Added toggle button component
