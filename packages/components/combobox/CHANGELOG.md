# @sl-design-system/combobox

## 0.3.3

### Patch Changes

- [#4008](https://github.com/sl-design-system/components/pull/4008) [`cc49ebe`](https://github.com/sl-design-system/components/commit/cc49ebeb2edc4c3ec5389428369ed020c38906a6) - Make disabled options reachable with the keyboard, so assistive technology users can discover them; they still cannot be selected. Pressing Enter on an option in an open combobox no longer submits the surrounding form, and the text field no longer submits the form when the Enter keydown was default-prevented.

- Updated dependencies [[`96228ce`](https://github.com/sl-design-system/components/commit/96228cea1e0baa4cfaa609ac29ae1c82da488dd0), [`8027fb2`](https://github.com/sl-design-system/components/commit/8027fb262aeb53b743b6dc62e6e4b60403b21c45), [`16f49f6`](https://github.com/sl-design-system/components/commit/16f49f6888bdc988b3a29748a3c82549dd8dfb58), [`cc49ebe`](https://github.com/sl-design-system/components/commit/cc49ebeb2edc4c3ec5389428369ed020c38906a6), [`e309176`](https://github.com/sl-design-system/components/commit/e309176b62997514f38a5a2d33ce0c823cc7a95e), [`bffe27f`](https://github.com/sl-design-system/components/commit/bffe27f68ed1ac39d56d6b7abbdbbf95cedf676c), [`d5e7379`](https://github.com/sl-design-system/components/commit/d5e7379451263161ec20fe7adf80564fb95c0b39), [`97102e7`](https://github.com/sl-design-system/components/commit/97102e7a4db8cd627f38697f490d138c03caf82b)]:
  - @sl-design-system/form@1.8.0
  - @sl-design-system/shared@0.15.0
  - @sl-design-system/text-field@1.7.3
  - @sl-design-system/icon@1.4.7
  - @sl-design-system/listbox@0.2.4
  - @sl-design-system/tag@1.0.2

## 0.3.2

### Patch Changes

- [#3660](https://github.com/sl-design-system/components/pull/3660) [`b6c9da6`](https://github.com/sl-design-system/components/commit/b6c9da6d9e940ffcb0757ba272671640a29a2706) - Fix `sl-combobox` validation behavior when `validate-on-blur` is enabled on the parent `sl-form`:

  - Keyboard deselecting the last selected option in a required single or multiple combobox now shows the invalid state immediately, without needing to move focus elsewhere first.

- Updated dependencies [[`b6c9da6`](https://github.com/sl-design-system/components/commit/b6c9da6d9e940ffcb0757ba272671640a29a2706)]:
  - @sl-design-system/form@1.6.0

## 0.3.1

### Patch Changes

- [#3694](https://github.com/sl-design-system/components/pull/3694) [`9417d4a`](https://github.com/sl-design-system/components/commit/9417d4ab0e2f0a2df800db4be713bc4cb7c299c3) - Fix published imports to resolve built JavaScript and type declarations by default, while preserving local source imports through a custom export condition.

- Updated dependencies [[`9417d4a`](https://github.com/sl-design-system/components/commit/9417d4ab0e2f0a2df800db4be713bc4cb7c299c3)]:
  - @sl-design-system/form@1.5.1
  - @sl-design-system/icon@1.4.5
  - @sl-design-system/listbox@0.2.3
  - @sl-design-system/shared@0.14.1
  - @sl-design-system/tag@1.0.1
  - @sl-design-system/text-field@1.7.2

## 0.3.0

### Minor Changes

- [#3612](https://github.com/sl-design-system/components/pull/3612) [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707) - These components use the new `ElementInternalsMixin` for their `ElementInternals`. The `internals`
  property has been renamed to `elementInternals`. The old `internals` property is still available as
  a deprecated alias, so this is not a breaking change, but you should update your code, for example
  in tests, to use `elementInternals` instead. Reading `internals` logs a deprecation warning to the
  console in development builds.

### Patch Changes

- [#3677](https://github.com/sl-design-system/components/pull/3677) [`064ad56`](https://github.com/sl-design-system/components/commit/064ad561281faab7e431e6316d32759420ac0042) - Clear the selected value in single-select comboboxes when the input is emptied, and keep required validation aligned with the selected options after focus leaves the control.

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

- [#3656](https://github.com/sl-design-system/components/pull/3656) [`a05ffb3`](https://github.com/sl-design-system/components/commit/a05ffb3038b7846331fcc898843c26fbab1a2eff) - Keep the options list open when screen reader focus moves from the combobox input to an option.

- Updated dependencies [[`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652), [`4059835`](https://github.com/sl-design-system/components/commit/405983528dd1437f08ef23ffe095d2da740ba3dd), [`4059835`](https://github.com/sl-design-system/components/commit/405983528dd1437f08ef23ffe095d2da740ba3dd), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652), [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652), [`67be16c`](https://github.com/sl-design-system/components/commit/67be16cdeb8469ab3d1f492be2c2ea3d9e45eee8)]:
  - @sl-design-system/form@1.5.0
  - @sl-design-system/icon@1.4.4
  - @sl-design-system/listbox@0.2.2
  - @sl-design-system/shared@0.14.0
  - @sl-design-system/tag@1.0.0
  - @sl-design-system/text-field@1.7.1

## 0.2.0

### Minor Changes

- [#3594](https://github.com/sl-design-system/components/pull/3594) [`05b9cfb`](https://github.com/sl-design-system/components/commit/05b9cfbf3e7149b6258a8f11519425fabeb60c60) - A new `shape` property that defaults to `rect` but also accepts `pill` for rounded corners.

### Patch Changes

- [#3532](https://github.com/sl-design-system/components/pull/3532) [`6fcae28`](https://github.com/sl-design-system/components/commit/6fcae285fa32e17026b3267c8075c78c6e009af5) - Add `option-disabled-path` to map disabled option state when rendering combobox options from the `options` property.

- [#3581](https://github.com/sl-design-system/components/pull/3581) [`318505d`](https://github.com/sl-design-system/components/commit/318505dbab6aae74f5638d2d6378a0f34c694030) - Fixed stacked tag lists and multi-select comboboxes so at least one selected tag remains visible and removable when selected values overflow. Long visible tags are now constrained and truncated instead of being hidden entirely behind the stack counter, and comboboxes no longer create a large gap between the visible tags and the input caret when stacking is active.

- [#3593](https://github.com/sl-design-system/components/pull/3593) [`249b261`](https://github.com/sl-design-system/components/commit/249b261b85d36ace190d8eb80e0ec460377a8ac4) - Fix invalid combobox styling by applying `show-validity` to the internal text field.

- Updated dependencies [[`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03), [`05b9cfb`](https://github.com/sl-design-system/components/commit/05b9cfbf3e7149b6258a8f11519425fabeb60c60), [`05b9cfb`](https://github.com/sl-design-system/components/commit/05b9cfbf3e7149b6258a8f11519425fabeb60c60), [`318505d`](https://github.com/sl-design-system/components/commit/318505dbab6aae74f5638d2d6378a0f34c694030)]:
  - @sl-design-system/tag@0.2.0
  - @sl-design-system/text-field@1.7.0
  - @sl-design-system/form@1.4.3

## 0.1.11

### Patch Changes

- [#3464](https://github.com/sl-design-system/components/pull/3464) [`31092f3`](https://github.com/sl-design-system/components/commit/31092f3f6405344998dac94b5dbd70dc917c45da) - Improved virtual list scrolling and grouped option behavior.

  - Fixed `scrollMargin` handling so automatic window-scroll offsets are not overwritten by an implicit `0`, and clearing `scrollMargin` restores automatic behavior.
  - Kept cached virtual-list measurements enabled internally for more stable rendering
  - Prevented grouped combobox headers from being matched and selected as regular options
  - Updated virtual-list and listbox stories to use deterministic `auto` scrolling and rerender selected item state correctly near the end of long lists

- [#3478](https://github.com/sl-design-system/components/pull/3478) [`294cd38`](https://github.com/sl-design-system/components/commit/294cd38b8d5484fe06c8f83d85e74762639535ae) - Fix Safari-specific combobox animations by rotating the chevron from the toggle button's `aria-expanded` state and avoiding unsupported `overlay` transition behavior when closing the listbox.

- [#3487](https://github.com/sl-design-system/components/pull/3487) [`b061815`](https://github.com/sl-design-system/components/commit/b061815e01985d973dcf93fbde20c9c595095987) - Export listbox components from the combobox and select packages and automatically register the listbox, option, and option group elements when importing `register.js` to simplify using options.

- [#3543](https://github.com/sl-design-system/components/pull/3543) [`c399b00`](https://github.com/sl-design-system/components/commit/c399b0041473ee71943619133dbe05e640924186) - Improve VoiceOver support for virtualized combobox options by rendering listbox-managed virtual options in the light DOM and stabilizing `aria-activedescendant` updates during virtual scrolling.

- [#3474](https://github.com/sl-design-system/components/pull/3474) [`ad9eb4c`](https://github.com/sl-design-system/components/commit/ad9eb4cc09826019d53960222e47f2f86b297671) - Improved keyboard and screen reader behavior for removable tags in comboboxes and tag lists. Comboboxes no longer move fake focus from the input to selected tags with Left/Right arrow keys, while tag navigation remains available once focus is inside the tag list. The hidden tag-list navigation instructions are now `aria-hidden` while still being exposed through `aria-describedby`.

- [#3214](https://github.com/sl-design-system/components/pull/3214) [`29fbc5e`](https://github.com/sl-design-system/components/commit/29fbc5e9e8f4620c2f22a050ec0b8fa85341163b) - Improved keyboard focus behavior for removable selected tags in multi-select comboboxes. Focus now stays within the selected tag list when removing tags one by one and only returns to the input after the last tag is removed. The combobox also avoids showing a separate fake tag focus indicator when focus is on a tag remove button

- Updated dependencies [[`29fbc5e`](https://github.com/sl-design-system/components/commit/29fbc5e9e8f4620c2f22a050ec0b8fa85341163b), [`ab43bd7`](https://github.com/sl-design-system/components/commit/ab43bd715bfb51b1a007bf2acb87e7061ae8ad19), [`ad9eb4c`](https://github.com/sl-design-system/components/commit/ad9eb4cc09826019d53960222e47f2f86b297671), [`c7efbd2`](https://github.com/sl-design-system/components/commit/c7efbd275e4638d5e94daa5d1a46fba73711f340), [`289ea43`](https://github.com/sl-design-system/components/commit/289ea4305ee138d52fe9007a6836df013402120e)]:
  - @sl-design-system/tag@0.1.14
  - @sl-design-system/icon@1.4.3
  - @sl-design-system/listbox@0.2.1

## 0.1.10

### Patch Changes

- [#3409](https://github.com/sl-design-system/components/pull/3409) [`7d96c3a`](https://github.com/sl-design-system/components/commit/7d96c3aebdc8922f0b031f2ea84aa04c12db2c59) - Improve scroll-to-item behavior and virtual list handling

  Internal improvements to scrolling and virtual list constraints for better user experience. These improvements depend on the updated `@sl-design-system/listbox` and `@sl-design-system/virtual-list` packages.

  - Improved scroll-to-item behavior when selecting options
  - Better handling of virtual list constraints

- [#3432](https://github.com/sl-design-system/components/pull/3432) [`d968f3e`](https://github.com/sl-design-system/components/commit/d968f3ed2c3601aaed68352feb1147f2ead35499) - Accessibility improvements for combobox screen reader support

  - Set `aria-activedescendant` when the popover opens so screen readers announce the current option immediately
  - Set `aria-activedescendant` on mouse-open so AT context is maintained without applying a visual highlight
  - Remove `aria-owns` from the combobox input because it is not needed for this implementation
  - Fixes issue where you can select an option multiple times when the "group selected" option is true

- [#3427](https://github.com/sl-design-system/components/pull/3427) [`a2713a8`](https://github.com/sl-design-system/components/commit/a2713a8fd882d7672816aef39e09581c7ab559b0) - Fix combobox selection matching when option values and the combobox value use different primitive types.

  The combobox now treats primitive values such as `1` and "1" as equivalent when resolving selected options. This prevents the selected option from being cleared when a value is provided as a string while the matching `sl-option` value is a number.

- [#3448](https://github.com/sl-design-system/components/pull/3448) [`14ea88b`](https://github.com/sl-design-system/components/commit/14ea88b50c33027cc6b80ad93321b7911d3284f6) - Update `@open-wc/scoped-elements` due to typing fix

  This update fixes the export of the typings, which causes errors due to missing `override` keywords in the components. This is a patch update, as it only contains a fix for the export of the typings and does not introduce any breaking changes.

- [#3398](https://github.com/sl-design-system/components/pull/3398) [`0b948e2`](https://github.com/sl-design-system/components/commit/0b948e282dedb6787eb116d991233b4b2a766225) - Fixed select-only comboboxes so keyboard users can select and deselect the current option with Space while editable comboboxes still insert spaces in the input field

- Updated dependencies [[`d6f8588`](https://github.com/sl-design-system/components/commit/d6f858895428de34e4398e275c4e6246b2088882), [`14ea88b`](https://github.com/sl-design-system/components/commit/14ea88b50c33027cc6b80ad93321b7911d3284f6), [`7d96c3a`](https://github.com/sl-design-system/components/commit/7d96c3aebdc8922f0b031f2ea84aa04c12db2c59), [`d968f3e`](https://github.com/sl-design-system/components/commit/d968f3ed2c3601aaed68352feb1147f2ead35499)]:
  - @sl-design-system/tag@0.1.13
  - @sl-design-system/text-field@1.6.11
  - @sl-design-system/listbox@0.2.0
  - @sl-design-system/form@1.4.2

## 0.1.9

### Patch Changes

- [#3366](https://github.com/sl-design-system/components/pull/3366) [`a4fc3d8`](https://github.com/sl-design-system/components/commit/a4fc3d88a9982bc6fa3d7a750ba321ac0c31f054) - Accessibility improvements of the toggle button, now uses proper aria: aria-label and aria-expanded (includes the new `sl.combobox.options` locale key).

- [#3297](https://github.com/sl-design-system/components/pull/3297) [`5592e42`](https://github.com/sl-design-system/components/commit/5592e4221c4cb279449ec450624d26796ecc5f4a) - Align `sl-combobox-create-custom-option` styling with other options styling.

- [#3231](https://github.com/sl-design-system/components/pull/3231) [`1480226`](https://github.com/sl-design-system/components/commit/1480226d34dc977bcc40b80878ff6ce28ece301d) - Changed the translation keys for certain elements. Make sure you also update `@sl-design-system/locales` when updating to these component versions.

- Updated dependencies [[`5592e42`](https://github.com/sl-design-system/components/commit/5592e4221c4cb279449ec450624d26796ecc5f4a), [`1480226`](https://github.com/sl-design-system/components/commit/1480226d34dc977bcc40b80878ff6ce28ece301d), [`1480226`](https://github.com/sl-design-system/components/commit/1480226d34dc977bcc40b80878ff6ce28ece301d)]:
  - @sl-design-system/listbox@0.1.7
  - @sl-design-system/form@1.4.1
  - @sl-design-system/text-field@1.6.10

## 0.1.8

### Patch Changes

- [#3211](https://github.com/sl-design-system/components/pull/3211) [`20a1178`](https://github.com/sl-design-system/components/commit/20a1178f0f1548bd083df7d337ecba443daf579f) - Functional changes:

  - The popover opens when you click in the combobox, no longer when you enter the combobox with keyboard navigation.

  Accessibility improvements:

  - Forward ARIA attributes (`aria-label`, `aria-describedby`, `aria-labelledby`) from host element to the input element for proper screen reader support
  - Automatically associate label with input via `aria-labelledby` when a label is present

- [#3112](https://github.com/sl-design-system/components/pull/3112) [`43a7273`](https://github.com/sl-design-system/components/commit/43a727325e6db87d8cbe71f5f4bc900b98996f56) - Fixed an issue in `sl-combobox` where tag remove icons were unclickable due to the input element overlapping them. Also resolved layout flickering in multiple selection mode by stabilizing the space distribution for the tag list.

- [#3272](https://github.com/sl-design-system/components/pull/3272) [`3463445`](https://github.com/sl-design-system/components/commit/3463445833fe1d6993017c5b357ede54c34be09b) - Fix `filter-results` behavior in `sl-combobox` when leaving the field without selecting an option.

  Previously, typing a search value and blurring the component could clear the input while keeping the internal filtered state, so reopening the list showed only stale filtered results.
  Now, when focus leaves the component, filtered option visibility is reset to match the restored input value.

- Updated dependencies [[`43a7273`](https://github.com/sl-design-system/components/commit/43a727325e6db87d8cbe71f5f4bc900b98996f56), [`20a1178`](https://github.com/sl-design-system/components/commit/20a1178f0f1548bd083df7d337ecba443daf579f), [`fc60898`](https://github.com/sl-design-system/components/commit/fc60898ea3c7b5b234a13c6bf157e89528f3a11f), [`40304dd`](https://github.com/sl-design-system/components/commit/40304ddcd4d74cf94a51ada5729a31ff05437f5e)]:
  - @sl-design-system/tag@0.1.12
  - @sl-design-system/form@1.4.0

## 0.1.7

### Patch Changes

- [#3044](https://github.com/sl-design-system/components/pull/3044) [`a8d2247`](https://github.com/sl-design-system/components/commit/a8d22476ef580f2534bf3e585d72e5d8db8313dc) - accessibility fix - remove aria-hidden from <sl-tag> elements in a disabled combobox

- [#3048](https://github.com/sl-design-system/components/pull/3048) [`f82f7e9`](https://github.com/sl-design-system/components/commit/f82f7e94cb966f02f62fd1ff0c9f2d7d4144cf75) - Fix disappearing placeholder in multiple and single comboboxes when value is set programmatically

- Updated dependencies [[`330e06f`](https://github.com/sl-design-system/components/commit/330e06ff36c7a5c96cf313b60a5013d6307477c7), [`ed7376b`](https://github.com/sl-design-system/components/commit/ed7376b4aa21c5df7d50119d839000abbab1cbcf), [`ae8b9da`](https://github.com/sl-design-system/components/commit/ae8b9da97d3e5adc0a9ecb8feabec67699893bcc)]:
  - @sl-design-system/icon@1.4.2
  - @sl-design-system/form@1.3.5
  - @sl-design-system/tag@0.1.10
  - @sl-design-system/text-field@1.6.8

## 0.1.6

### Patch Changes

- [#2931](https://github.com/sl-design-system/components/pull/2931) [`44bbe8a`](https://github.com/sl-design-system/components/commit/44bbe8a224712e118d4294af11f904417ec14a2b) - fix aria-autocomplete property behaviour when selectOnly is applied

- Updated dependencies []:
  - @sl-design-system/form@1.3.3
  - @sl-design-system/tag@0.1.9
  - @sl-design-system/text-field@1.6.7

## 0.1.5

### Patch Changes

- [#2331](https://github.com/sl-design-system/components/pull/2331) [`17fbc40`](https://github.com/sl-design-system/components/commit/17fbc404a27bada6a5013c84c34a2936de604f16) - Fixes the issue where pressing the `Escape` key inside the combobox closes parent containers (such as dialogs).

- [#2547](https://github.com/sl-design-system/components/pull/2547) [`8f29a45`](https://github.com/sl-design-system/components/commit/8f29a4527d8fbe2bace08e32e31ba93aee0baf68) - Bump patch version of `@open-wc/scoped-elements` peer dependency

- [#2615](https://github.com/sl-design-system/components/pull/2615) [`e5fa66b`](https://github.com/sl-design-system/components/commit/e5fa66b00e9b89445a724890e28e6ba12dc19b92) - Fix Angular timing issue in `slotchange` handler

- Updated dependencies [[`0c4f19b`](https://github.com/sl-design-system/components/commit/0c4f19beb6f66b6cba944c6bc4589252113554fb), [`0b48907`](https://github.com/sl-design-system/components/commit/0b48907b54289cbfd37266d870a42baba071ba1a), [`8f29a45`](https://github.com/sl-design-system/components/commit/8f29a4527d8fbe2bace08e32e31ba93aee0baf68), [`0b48907`](https://github.com/sl-design-system/components/commit/0b48907b54289cbfd37266d870a42baba071ba1a), [`29f38d4`](https://github.com/sl-design-system/components/commit/29f38d4a44003f63e20965ed176dfa9bc16851e7), [`0e2e426`](https://github.com/sl-design-system/components/commit/0e2e426041997a299f3e35bcde499909d62f7ce9), [`5db3329`](https://github.com/sl-design-system/components/commit/5db33293ac0ac53dcb13c607a4df76500eca7141)]:
  - @sl-design-system/text-field@1.6.6
  - @sl-design-system/tag@0.1.6
  - @sl-design-system/form@1.3.0
  - @sl-design-system/listbox@0.1.4
  - @sl-design-system/icon@1.3.0

## 0.1.4

### Patch Changes

- [#2198](https://github.com/sl-design-system/components/pull/2198) [`51f596d`](https://github.com/sl-design-system/components/commit/51f596d5abf535c0a8e35adea6f7bc04c35ac226) - Fixes issue where chosen option disappears when option has a 'value' attribute.

- [#2125](https://github.com/sl-design-system/components/pull/2125) [`ea31f40`](https://github.com/sl-design-system/components/commit/ea31f4082be6b0ae423e0feded698f679046f7b9) - Fixes dispatching `sl-change` event when initial value is set.

- Updated dependencies [[`e973712`](https://github.com/sl-design-system/components/commit/e973712439e562714aa0dfe427f88288a8ab78eb), [`5748337`](https://github.com/sl-design-system/components/commit/574833761ff5d1965f21ded94c26f1ff42272420), [`7371487`](https://github.com/sl-design-system/components/commit/7371487bd75cfceca454c243d199c572378d726f), [`919f116`](https://github.com/sl-design-system/components/commit/919f1168712569c5022a4ad6840fbce692ce6ea0)]:
  - @sl-design-system/icon@1.2.1
  - @sl-design-system/form@1.2.4
  - @sl-design-system/text-field@1.6.5

## 0.1.3

### Patch Changes

- [#2036](https://github.com/sl-design-system/components/pull/2036) [`b411a41`](https://github.com/sl-design-system/components/commit/b411a415b496b0ca15677b58ca41c7d770833b6e) - Improved translations by using `id` to prevent unnecessary overwriting, which will also help with adding translations in more languages in the future.

- [#2067](https://github.com/sl-design-system/components/pull/2067) [`68ea3c8`](https://github.com/sl-design-system/components/commit/68ea3c849b07a3a9b4e5071447794ac658937e44) - Fixes issue that showed incorrect validity when using multiple mode and the field was required.

- Updated dependencies [[`b411a41`](https://github.com/sl-design-system/components/commit/b411a415b496b0ca15677b58ca41c7d770833b6e), [`0ce2293`](https://github.com/sl-design-system/components/commit/0ce22939899889ab60bdd387ff88a10fa9d7f84e), [`094e4c7`](https://github.com/sl-design-system/components/commit/094e4c7d9e975e7e7a2d28e80d1c6980786492da)]:
  - @sl-design-system/form@1.2.3
  - @sl-design-system/tag@0.1.5
  - @sl-design-system/text-field@1.6.4
  - @sl-design-system/listbox@0.1.3

## 0.1.2

### Patch Changes

- [#1869](https://github.com/sl-design-system/components/pull/1869) [`0b9a134`](https://github.com/sl-design-system/components/commit/0b9a134a6d1752f40245e72e9e01fc918b09a5a6) - Various fixes:
  - Fix the placeholder being visible in Safari when multiple values are selected
  - Fix resize observer loop on FF when it keeps toggling the stack visibility
- Updated dependencies [[`0db4860`](https://github.com/sl-design-system/components/commit/0db48604f9cbae73af25a08437a806dc7566273e), [`eaca9d2`](https://github.com/sl-design-system/components/commit/eaca9d24a6086d7a60dc5efc5332f16e80485d36), [`4b68034`](https://github.com/sl-design-system/components/commit/4b680344816bb1cefb66a6bc9fac7f9501f18ace), [`fe3c562`](https://github.com/sl-design-system/components/commit/fe3c562d4e18ab93e9209aaab1a604774cfba5fb)]:
  - @sl-design-system/form@1.2.1
  - @sl-design-system/listbox@0.1.1
  - @sl-design-system/tag@0.1.1
  - @sl-design-system/text-field@1.6.2

## 0.1.1

### Patch Changes

- [#1833](https://github.com/sl-design-system/components/pull/1833) [`b37b9a2`](https://github.com/sl-design-system/components/commit/b37b9a26dd9b0b0fe2f412a08803e75168cc4f1c) - Combobox improvements:
  - Show hover style on combobox, similar to text-field
  - Remove create-custom-option when you select an option
  - Use built-in plus icon instead of importing it
  - Fix styling of `<sl-combobox-create-custom-option>`
  - Add hidden placeholder for the selected items when in multiple mode
  - Start keyboard navigation on the selected item when in single mode
  - Hide popover when the focus leaves the combobox
  - Reset the text to the selected option when focus leaves the combobox
  - Show the popover immediately and only fade-out when hiding it
- Updated dependencies [[`94ec687`](https://github.com/sl-design-system/components/commit/94ec687d8d37f12dd569c902dd777b965ae3a029), [`b37b9a2`](https://github.com/sl-design-system/components/commit/b37b9a26dd9b0b0fe2f412a08803e75168cc4f1c)]:
  - @sl-design-system/text-field@1.6.1

## 0.1.0

### Minor Changes

- [#1805](https://github.com/sl-design-system/components/pull/1805) [`94e2a7b`](https://github.com/sl-design-system/components/commit/94e2a7bf1ccaaa9d547654603554cc6bdfdf66fb) - Increase the padding for `md` from `32px` to `36px` and for `lg` from `40px` to `48px`.

- [#1791](https://github.com/sl-design-system/components/pull/1791) [`133b883`](https://github.com/sl-design-system/components/commit/133b883234d911dabe37bd3c8acef26afea20fe9) - Replace `--sl-size-borderWidth-subtle` with `--sl-size-borderWidth-default`

- [#1664](https://github.com/sl-design-system/components/pull/1664) [`849b154`](https://github.com/sl-design-system/components/commit/849b1544bcc7cc60de1eb37ec282f2e467efc7eb) - Use `--sl-size-borderWidth-subtle` instead of the old "default" token

- [#1713](https://github.com/sl-design-system/components/pull/1713) [`01abf58`](https://github.com/sl-design-system/components/commit/01abf5833d364a76dbdf4e0df0587d0fbec3848e) - Refactor styling to use new contextual tokens

### Patch Changes

- [#1632](https://github.com/sl-design-system/components/pull/1632) [`e68df34`](https://github.com/sl-design-system/components/commit/e68df344917a8d0bdc6a4c92f59079a247c6e7a9) - Toggle the listbox when clicking the chevron button

- [#1632](https://github.com/sl-design-system/components/pull/1632) [`e68df34`](https://github.com/sl-design-system/components/commit/e68df344917a8d0bdc6a4c92f59079a247c6e7a9) - Add the ability to render the options using a virtual list:

  You can already render the options yourself by doing

  ```html
  <sl-combobox>
    <sl-listbox>
      <sl-option>Option 1</sl-option>
      <sl-option>Option 2</sl-option>
      <sl-option>Option 3</sl-option>
    </sl-listbox>
  </sl-combobox>
  ```

  But for large numbers of options, this can be slow. You can now use the `options` property to have the combobox render the options for you:

  ```html
  <sl-combobox .options=${['Option 1', 'Option 2', 'Option 3', ...]}></sl-combobox>
  ```

  You can customize the rendering of each option by using:

  - `optionLabelPath` to specify the path to the label in each option object
  - `optionValuePath` to specify the path to the value in each option object

  You can also group the options by using `optionGroupPath`. This will group the options by the value of the property specified in `optionGroupPath`. The value is also used as the label for the group.

  There is no difference how the options are rendered in the DOM. You can customize
  the options in both scenarios by using the `sl-option { ... }` selector.

- [#1642](https://github.com/sl-design-system/components/pull/1642) [`cef2371`](https://github.com/sl-design-system/components/commit/cef2371d5868439edbba8156bf38c167b72f0f39) - Various combobox fixes:

  - Add `aria-owns` for linking the input to the listbox
  - Add `aria-posinset` and `aria-setsize` to the listbox options for virtual lists
  - Add focus style to tags
  - Remove `aria-current` from the listbox options (invalid usage of the attribute)
  - Improve keyboard navigation between the input and the tags using the left/right arrow keys
  - Fix the listbox popover not having the correct size on WebKit
  - Fix VoiceOver not announcing any option navigation after the first/last selection

- [#1813](https://github.com/sl-design-system/components/pull/1813) [`7b2fdc6`](https://github.com/sl-design-system/components/commit/7b2fdc6ee42af1b096b6f019b0f9e9daba5ed950) - Disable the stack tag when the combobox is disabled

- Updated dependencies [[`7b2fdc6`](https://github.com/sl-design-system/components/commit/7b2fdc6ee42af1b096b6f019b0f9e9daba5ed950), [`94e2a7b`](https://github.com/sl-design-system/components/commit/94e2a7bf1ccaaa9d547654603554cc6bdfdf66fb), [`7e8a441`](https://github.com/sl-design-system/components/commit/7e8a441b053715b896bb7ef775d4a24a93a5a9dd), [`cab0938`](https://github.com/sl-design-system/components/commit/cab093898b324073801945fc3771eec2014d6652), [`133b883`](https://github.com/sl-design-system/components/commit/133b883234d911dabe37bd3c8acef26afea20fe9), [`e68df34`](https://github.com/sl-design-system/components/commit/e68df344917a8d0bdc6a4c92f59079a247c6e7a9), [`cef2371`](https://github.com/sl-design-system/components/commit/cef2371d5868439edbba8156bf38c167b72f0f39), [`40cc538`](https://github.com/sl-design-system/components/commit/40cc538648e6ed5ac453fbe708bae8761caaab5e), [`94e2a7b`](https://github.com/sl-design-system/components/commit/94e2a7bf1ccaaa9d547654603554cc6bdfdf66fb), [`4e80437`](https://github.com/sl-design-system/components/commit/4e804374c3a02e88b04e4c1df662967740461f7c), [`bbcb7f7`](https://github.com/sl-design-system/components/commit/bbcb7f7cd48e22fa1e61f24ba645a4131b0c75ee), [`a62dee4`](https://github.com/sl-design-system/components/commit/a62dee4a381450cca44c647a54d850290e5b0f11), [`94e2a7b`](https://github.com/sl-design-system/components/commit/94e2a7bf1ccaaa9d547654603554cc6bdfdf66fb), [`99482e3`](https://github.com/sl-design-system/components/commit/99482e31dfee77fb99bf74a4fe325c3ccc08f6e6), [`849b154`](https://github.com/sl-design-system/components/commit/849b1544bcc7cc60de1eb37ec282f2e467efc7eb), [`01abf58`](https://github.com/sl-design-system/components/commit/01abf5833d364a76dbdf4e0df0587d0fbec3848e), [`7e8a441`](https://github.com/sl-design-system/components/commit/7e8a441b053715b896bb7ef775d4a24a93a5a9dd)]:
  - @sl-design-system/tag@0.1.0
  - @sl-design-system/text-field@1.6.0
  - @sl-design-system/form@1.2.0
  - @sl-design-system/listbox@0.1.0
  - @sl-design-system/icon@1.1.0

## 0.0.3

### Patch Changes

- [#1599](https://github.com/sl-design-system/components/pull/1599) [`4714b36`](https://github.com/sl-design-system/components/commit/4714b36f1387d4d1731a310b621caf5a33be105b) - Various a11y related fixes/improvements:

  - The label was associated with the `<sl-combobox>` element instead of the `<input>` element
  - `aria-selected="false"` was missing on the non-selected options
  - `aria-multiselectable="true"` was missing on the listbox when the multiple property is set
  - Add an `aria-label` to the `<sl-tag-list>` with value `"Selected options"`
  - Fix validation message not being translated
  - Remove Form Associated Custom Element code in favor of native form association with `<input>`

- [#1551](https://github.com/sl-design-system/components/pull/1551) [`99d6174`](https://github.com/sl-design-system/components/commit/99d6174945e6189125271d30a79028134c4ebeae) - Hide the placeholder when there is a selection in multiple mode

- [#1563](https://github.com/sl-design-system/components/pull/1563) [`ae44384`](https://github.com/sl-design-system/components/commit/ae44384129f1a787a82fd35262f3f24e0883df58) - Fix missing types in NPM package

- Updated dependencies [[`33fd543`](https://github.com/sl-design-system/components/commit/33fd5432f1499051071662aaca9974c212304bc6), [`4714b36`](https://github.com/sl-design-system/components/commit/4714b36f1387d4d1731a310b621caf5a33be105b), [`33fd543`](https://github.com/sl-design-system/components/commit/33fd5432f1499051071662aaca9974c212304bc6), [`ae44384`](https://github.com/sl-design-system/components/commit/ae44384129f1a787a82fd35262f3f24e0883df58)]:
  - @sl-design-system/text-field@1.5.0
  - @sl-design-system/tag@0.0.4
  - @sl-design-system/form@1.1.0
  - @sl-design-system/listbox@0.0.2

## 0.0.2

### Patch Changes

- [#1539](https://github.com/sl-design-system/components/pull/1539) [`48cd7d6`](https://github.com/sl-design-system/components/commit/48cd7d60f994fb9517b89c3c4d2d674c5491aa30) - Show a message when there are no filter matches

## 0.0.1

### Patch Changes

- [#1492](https://github.com/sl-design-system/components/pull/1492) [`21302c2`](https://github.com/sl-design-system/components/commit/21302c28065512f1c89ffde17dbc3241a2306d5d) - New `<sl-combobox>` component

- [#1536](https://github.com/sl-design-system/components/pull/1536) [`d79c397`](https://github.com/sl-design-system/components/commit/d79c3977b15cf55c8a83db94fc4ab98a1fe7e328) - Fix combobox, radio-group and select not focusing the form control when clicking the label

- Updated dependencies [[`21302c2`](https://github.com/sl-design-system/components/commit/21302c28065512f1c89ffde17dbc3241a2306d5d), [`21302c2`](https://github.com/sl-design-system/components/commit/21302c28065512f1c89ffde17dbc3241a2306d5d), [`21302c2`](https://github.com/sl-design-system/components/commit/21302c28065512f1c89ffde17dbc3241a2306d5d), [`000723a`](https://github.com/sl-design-system/components/commit/000723a8e42cb468383fa0b968eb31a672b95e80), [`21302c2`](https://github.com/sl-design-system/components/commit/21302c28065512f1c89ffde17dbc3241a2306d5d)]:
  - @sl-design-system/text-field@1.4.0
  - @sl-design-system/listbox@0.0.1
  - @sl-design-system/form@1.0.4
  - @sl-design-system/tag@0.0.3
