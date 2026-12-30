# @sl-design-system/date-field

## 0.5.0

### Minor Changes

- [#3945](https://github.com/sl-design-system/components/pull/3945) [`b7d664e`](https://github.com/sl-design-system/components/commit/b7d664e41d2bf9ff2c2dcc415007694572609296) - Declare `@lit/localize` as a peer dependency.

- [#3943](https://github.com/sl-design-system/components/pull/3943) [`e309176`](https://github.com/sl-design-system/components/commit/e309176b62997514f38a5a2d33ce0c823cc7a95e) - Deprecate `@sl-design-system/announcer` in favor of the native [`document.ariaNotify()`](https://developer.mozilla.org/en-US/docs/Web/API/Document/ariaNotify) method. Components now use the new `ariaNotify()` function from `@sl-design-system/shared/helpers/aria-notify.js` instead of `announce()`. It calls `document.ariaNotify()` after a short delay, so that VoiceOver does not replace the message with what it says about the focused element. `<sl-dialog>` and `<sl-date-field>` no longer render an `<sl-announcer>`. You no longer need an `<sl-announcer>` in your application for these announcements. Browsers without `ariaNotify()` support do not announce them; use the [ariaNotify polyfill](https://github.com/github/arianotify-polyfill) if you need them there.

- [#3917](https://github.com/sl-design-system/components/pull/3917) [`96228ce`](https://github.com/sl-design-system/components/commit/96228cea1e0baa4cfaa609ac29ae1c82da488dd0) - Add `DateInput`: the editable date segments of the date field, without the picker and the form integration

  `sl-date-field` is now built on top of it, so other components, such as the date range field, can reuse the segments.

### Patch Changes

- [#3917](https://github.com/sl-design-system/components/pull/3917) [`96228ce`](https://github.com/sl-design-system/components/commit/96228cea1e0baa4cfaa609ac29ae1c82da488dd0) - Localize date segment labels when `Intl.DurationFormat` is unavailable and display validation messages for form controls that are already invalid on first render.

  Keep application errors set with `setCustomValidity()` until they are cleared or replaced. Ignore outdated asynchronous validation results when a newer validation has started or the error has been cleared.

- [#3966](https://github.com/sl-design-system/components/pull/3966) [`6ee071f`](https://github.com/sl-design-system/components/commit/6ee071f6281d91feead6ebbf06d992367897a376) - Use CSS highlighting instead of text selection for focused date parts to avoid competing VoiceOver announcements in Safari. Preserve full-date selection for copying and prevent deferred selection updates from restoring focus after leaving a part.

- [#3917](https://github.com/sl-design-system/components/pull/3917) [`96228ce`](https://github.com/sl-design-system/components/commit/96228cea1e0baa4cfaa609ac29ae1c82da488dd0) - Fix a readonly or select-only date field being cleared by selecting the whole date with Ctrl/Cmd+A and pressing Delete or Backspace.

- Updated dependencies [[`96228ce`](https://github.com/sl-design-system/components/commit/96228cea1e0baa4cfaa609ac29ae1c82da488dd0), [`96228ce`](https://github.com/sl-design-system/components/commit/96228cea1e0baa4cfaa609ac29ae1c82da488dd0), [`8027fb2`](https://github.com/sl-design-system/components/commit/8027fb262aeb53b743b6dc62e6e4b60403b21c45), [`a026637`](https://github.com/sl-design-system/components/commit/a026637100213990b1f321b9503767c4a1cfc3a2), [`16f49f6`](https://github.com/sl-design-system/components/commit/16f49f6888bdc988b3a29748a3c82549dd8dfb58), [`cc49ebe`](https://github.com/sl-design-system/components/commit/cc49ebeb2edc4c3ec5389428369ed020c38906a6), [`e309176`](https://github.com/sl-design-system/components/commit/e309176b62997514f38a5a2d33ce0c823cc7a95e), [`bffe27f`](https://github.com/sl-design-system/components/commit/bffe27f68ed1ac39d56d6b7abbdbbf95cedf676c), [`c253b6a`](https://github.com/sl-design-system/components/commit/c253b6a19117c1a81c7abe7fb7dc19cfed4ece76), [`d5e7379`](https://github.com/sl-design-system/components/commit/d5e7379451263161ec20fe7adf80564fb95c0b39), [`97102e7`](https://github.com/sl-design-system/components/commit/97102e7a4db8cd627f38697f490d138c03caf82b)]:
  - @sl-design-system/calendar@0.3.0
  - @sl-design-system/form@1.8.0
  - @sl-design-system/shared@0.15.0
  - @sl-design-system/button@2.3.3
  - @sl-design-system/text-field@1.7.3
  - @sl-design-system/icon@1.4.7

## 0.4.1

### Patch Changes

- [#3868](https://github.com/sl-design-system/components/pull/3868) [`d7f73ee`](https://github.com/sl-design-system/components/commit/d7f73ee60cb1c85667aed63a3484a80a838d9e4c) - Normalize date time components when generating calendar days and validating `min`/`max` boundaries so `min` and `max` dates remain selectable regardless of the time of day on `value`, `selected`, `month`, `min`, or `max`.

- [#3727](https://github.com/sl-design-system/components/pull/3727) [`196ef77`](https://github.com/sl-design-system/components/commit/196ef77d942f737c1fb432bdc6242dd3e84e51b0) - Preserve focus restoration when switching between calendar views and safely ignore date ranges from custom slotted calendars.

- [#3833](https://github.com/sl-design-system/components/pull/3833) [`8e09ebd`](https://github.com/sl-design-system/components/commit/8e09ebd7ccd2adf63ef4a9dd6a33874295341180) - Announce the displayed month and year after scrolling finishes and navigation button labels update, with a short delay to avoid interrupting the announcement. Add an announcer inside the date picker modal so these messages are available to screen readers there.

- [#3796](https://github.com/sl-design-system/components/pull/3796) [`c334cbd`](https://github.com/sl-design-system/components/commit/c334cbdffe62c4f3c4faef9172ef825b95b8ae03) - Improve calendar layout, date range selection, and keyboard navigation.

  Layout and styling

  - Keep the header and navigation controls aligned across views and stable as localized labels, fonts, and date constraints change.
  - Align the weekday headers, day cells, and week numbers. Keep six week rows and end the week number separator at the last visible week.
  - Use a 24px gap between months and align the second month heading with its grid. Adjust the date field picker padding to match the calendar.
  - Align range backgrounds with day tiles and blend the hover state into the range preview.
  - Use equal-width highlights with a 40px height inside 48px month and year tiles. Truncate long month labels when space is limited.

  Selection and navigation

  - Show two years of months and 20 years in the expanded view. Adjust paging, keyboard navigation, and accessible navigation labels to match.
  - Preserve the browsed month or year and keyboard focus when resizing. Keep selectable dates visible when the previous view overlaps the minimum date.
  - Highlight months and years that overlap the selected range and expose their pressed states. Keep full accessible names for truncated month labels.

- Updated dependencies [[`196ef77`](https://github.com/sl-design-system/components/commit/196ef77d942f737c1fb432bdc6242dd3e84e51b0), [`d7f73ee`](https://github.com/sl-design-system/components/commit/d7f73ee60cb1c85667aed63a3484a80a838d9e4c), [`6e6e6de`](https://github.com/sl-design-system/components/commit/6e6e6de025a8278a342471d0681a87b100291854), [`8e09ebd`](https://github.com/sl-design-system/components/commit/8e09ebd7ccd2adf63ef4a9dd6a33874295341180), [`15e9297`](https://github.com/sl-design-system/components/commit/15e9297c4b193d9d1b3012fe97c2232b5f11080c), [`c334cbd`](https://github.com/sl-design-system/components/commit/c334cbdffe62c4f3c4faef9172ef825b95b8ae03), [`196ef77`](https://github.com/sl-design-system/components/commit/196ef77d942f737c1fb432bdc6242dd3e84e51b0)]:
  - @sl-design-system/calendar@0.2.0
  - @sl-design-system/shared@0.14.2
  - @sl-design-system/form@1.7.1

## 0.4.0

### Minor Changes

- [#3740](https://github.com/sl-design-system/components/pull/3740) [`57cd33d`](https://github.com/sl-design-system/components/commit/57cd33dbe1afb6a8cf5294a1528a21b83c9b1504) - Add a `hide-picker` attribute for custom action controls slotted into `<sl-date-field>` so they can close the calendar popup after handling their own click.

  This makes it easy to build actions like 'Today' or 'Clear' that update the field and then dismiss the picker automatically.

### Patch Changes

- Updated dependencies [[`f2e06b9`](https://github.com/sl-design-system/components/commit/f2e06b99db6014649e20cf6edff9660b5ebe4031), [`f2e06b9`](https://github.com/sl-design-system/components/commit/f2e06b99db6014649e20cf6edff9660b5ebe4031), [`fb75897`](https://github.com/sl-design-system/components/commit/fb758975c074fd008bd275f95348e525970bb957), [`fb75897`](https://github.com/sl-design-system/components/commit/fb758975c074fd008bd275f95348e525970bb957)]:
  - @sl-design-system/form@1.7.0
  - @sl-design-system/icon@1.4.6
  - @sl-design-system/button@2.3.2

## 0.3.2

### Patch Changes

- [#3709](https://github.com/sl-design-system/components/pull/3709) [`9cb15fb`](https://github.com/sl-design-system/components/commit/9cb15fb00aa1b447b0ea2910f65126457fc494b1) - Accessibility improvement: in the date-field calendar dialog, when returning from month/year selection, focus now moves to the selected day when it is enabled; otherwise it moves to the first day of the displayed month if enabled, or the first selectable day in that month.

- [#3660](https://github.com/sl-design-system/components/pull/3660) [`b6c9da6`](https://github.com/sl-design-system/components/commit/b6c9da6d9e940ffcb0757ba272671640a29a2706) - Fix `sl-date-field` behavior when `validate-on-blur` is enabled on the parent `sl-form`:

  - The field is now correctly marked as dirty after user interaction, including partial date input and complete but invalid or out-of-range date input. This prevents required validation from being incorrectly suppressed on blur after the user has interacted with the field.

- Updated dependencies [[`2f66df5`](https://github.com/sl-design-system/components/commit/2f66df5d450242a8182477939a849a848f5e4beb), [`b6c9da6`](https://github.com/sl-design-system/components/commit/b6c9da6d9e940ffcb0757ba272671640a29a2706)]:
  - @sl-design-system/calendar@0.1.3
  - @sl-design-system/form@1.6.0

## 0.3.1

### Patch Changes

- [#3694](https://github.com/sl-design-system/components/pull/3694) [`9417d4a`](https://github.com/sl-design-system/components/commit/9417d4ab0e2f0a2df800db4be713bc4cb7c299c3) - Fix published imports to resolve built JavaScript and type declarations by default, while preserving local source imports through a custom export condition.

- Updated dependencies [[`9417d4a`](https://github.com/sl-design-system/components/commit/9417d4ab0e2f0a2df800db4be713bc4cb7c299c3)]:
  - @sl-design-system/button@2.3.1
  - @sl-design-system/button-bar@1.6.1
  - @sl-design-system/calendar@0.1.2
  - @sl-design-system/form@1.5.1
  - @sl-design-system/icon@1.4.5
  - @sl-design-system/shared@0.14.1
  - @sl-design-system/text-field@1.7.2

## 0.3.0

### Minor Changes

- [#3612](https://github.com/sl-design-system/components/pull/3612) [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707) - These components use the new `ElementInternalsMixin` for their `ElementInternals`. The `internals`
  property has been renamed to `elementInternals`. The old `internals` property is still available as
  a deprecated alias, so this is not a breaking change, but you should update your code, for example
  in tests, to use `elementInternals` instead. Reading `internals` logs a deprecation warning to the
  console in development builds.

### Patch Changes

- [#3649](https://github.com/sl-design-system/components/pull/3649) [`030a5d4`](https://github.com/sl-design-system/components/commit/030a5d41b03201c45d3b357f9725f2188374db64) - Fix clearing preserved date parts when the date field value is externally set to `undefined`.

- [#3571](https://github.com/sl-design-system/components/pull/3571) [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652) - Build the package with tsdown

  The build has moved from esbuild to [tsdown](https://tsdown.dev). The public API is unchanged, but the published layout is different: compiled output now lives in `dist/` instead of the package root, and the package is resolved entirely through `exports`. The `main`, `module` and `types` fields have been dropped, since `exports` already points at both the JavaScript and, alongside it, the type declarations.

  Bundlers and TypeScript setups that understand `exports` (`moduleResolution: bundler`, `node16` or `nodenext`) need no changes.

- Updated dependencies [[`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652), [`4059835`](https://github.com/sl-design-system/components/commit/405983528dd1437f08ef23ffe095d2da740ba3dd), [`4059835`](https://github.com/sl-design-system/components/commit/405983528dd1437f08ef23ffe095d2da740ba3dd), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652), [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652)]:
  - @sl-design-system/button@2.3.0
  - @sl-design-system/button-bar@1.6.0
  - @sl-design-system/calendar@0.1.1
  - @sl-design-system/form@1.5.0
  - @sl-design-system/icon@1.4.4
  - @sl-design-system/shared@0.14.0
  - @sl-design-system/text-field@1.7.1

## 0.2.0

### Minor Changes

- [#3594](https://github.com/sl-design-system/components/pull/3594) [`05b9cfb`](https://github.com/sl-design-system/components/commit/05b9cfbf3e7149b6258a8f11519425fabeb60c60) - A new `shape` property that defaults to `rect` but also accepts `pill` for rounded corners.
  A new `size` property that defaults to `md` but also accepts `lg`.
  New styling of the field button.

### Patch Changes

- [#3582](https://github.com/sl-design-system/components/pull/3582) [`f28ec84`](https://github.com/sl-design-system/components/commit/f28ec84fceec18eb920d5e76a59304f564577f92) - Fixes incorrect text color in year select dialog

- Updated dependencies [[`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03), [`05b9cfb`](https://github.com/sl-design-system/components/commit/05b9cfbf3e7149b6258a8f11519425fabeb60c60), [`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03), [`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03), [`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03)]:
  - @sl-design-system/button@2.2.0
  - @sl-design-system/text-field@1.7.0
  - @sl-design-system/shared@0.13.0
  - @sl-design-system/button-bar@1.5.1
  - @sl-design-system/calendar@0.1.0
  - @sl-design-system/form@1.4.3

## 0.1.5

### Patch Changes

- [#3381](https://github.com/sl-design-system/components/pull/3381) [`b40a00a`](https://github.com/sl-design-system/components/commit/b40a00a7d2987aebe11982476f5dd6f158eab3b1) - Accessibility improvements: the calendar picker changed from a popover to a native `<dialog>` using `showModal()` for better focus trapping and screen reader support. Added `aria-label` to the dialog, improved backdrop click detection and kept `aria-expanded` in sync when closing.

- Updated dependencies [[`ab43bd7`](https://github.com/sl-design-system/components/commit/ab43bd715bfb51b1a007bf2acb87e7061ae8ad19), [`b40a00a`](https://github.com/sl-design-system/components/commit/b40a00a7d2987aebe11982476f5dd6f158eab3b1), [`b40a00a`](https://github.com/sl-design-system/components/commit/b40a00a7d2987aebe11982476f5dd6f158eab3b1), [`c7efbd2`](https://github.com/sl-design-system/components/commit/c7efbd275e4638d5e94daa5d1a46fba73711f340), [`3031653`](https://github.com/sl-design-system/components/commit/3031653700af857a00bc49770a36a52f72f3fcaf), [`1dc227b`](https://github.com/sl-design-system/components/commit/1dc227bea30bebf0b912252ea1cf2cc608e76db2)]:
  - @sl-design-system/icon@1.4.3
  - @sl-design-system/shared@0.12.3
  - @sl-design-system/calendar@0.0.10
  - @sl-design-system/button@2.1.2

## 0.1.4

### Patch Changes

- [#3448](https://github.com/sl-design-system/components/pull/3448) [`14ea88b`](https://github.com/sl-design-system/components/commit/14ea88b50c33027cc6b80ad93321b7911d3284f6) - Update `@open-wc/scoped-elements` due to typing fix

  This update fixes the export of the typings, which causes errors due to missing `override` keywords in the components. This is a patch update, as it only contains a fix for the export of the typings and does not introduce any breaking changes.

- Updated dependencies [[`b19dbe7`](https://github.com/sl-design-system/components/commit/b19dbe7d6bffbf3f7e1373f4bcc5693b4352c3ba), [`14ea88b`](https://github.com/sl-design-system/components/commit/14ea88b50c33027cc6b80ad93321b7911d3284f6), [`7f08962`](https://github.com/sl-design-system/components/commit/7f08962d1e7313a87b58729d64c88e283c686e68)]:
  - @sl-design-system/shared@0.12.2
  - @sl-design-system/text-field@1.6.11
  - @sl-design-system/calendar@0.0.9
  - @sl-design-system/form@1.4.2
  - @sl-design-system/button@2.1.1

## 0.1.3

### Patch Changes

- Updated dependencies [[`78e7333`](https://github.com/sl-design-system/components/commit/78e733338fd67ef59797b3e02b22907fe0f5c638), [`7163d4e`](https://github.com/sl-design-system/components/commit/7163d4ee4cb47e4db591aceba2e3978f8f31b2c7), [`6882876`](https://github.com/sl-design-system/components/commit/6882876fb35019f2b69d30dadb23780d577bb591), [`1480226`](https://github.com/sl-design-system/components/commit/1480226d34dc977bcc40b80878ff6ce28ece301d), [`7163d4e`](https://github.com/sl-design-system/components/commit/7163d4ee4cb47e4db591aceba2e3978f8f31b2c7), [`1480226`](https://github.com/sl-design-system/components/commit/1480226d34dc977bcc40b80878ff6ce28ece301d)]:
  - @sl-design-system/button@2.1.0
  - @sl-design-system/calendar@0.0.8
  - @sl-design-system/form@1.4.1
  - @sl-design-system/shared@0.12.1
  - @sl-design-system/text-field@1.6.10

## 0.1.2

### Patch Changes

- [#3084](https://github.com/sl-design-system/components/pull/3084) [`a0cf57d`](https://github.com/sl-design-system/components/commit/a0cf57dc9617a8d484b89e6fe3b21770f4e0856e) - Align calendar and date-field spacing, padding and width behavior with the updated picker layout

- Updated dependencies [[`a0cf57d`](https://github.com/sl-design-system/components/commit/a0cf57dc9617a8d484b89e6fe3b21770f4e0856e), [`cf96680`](https://github.com/sl-design-system/components/commit/cf966804d9b39e98af54dbd6331c6a269e2da333), [`20a1178`](https://github.com/sl-design-system/components/commit/20a1178f0f1548bd083df7d337ecba443daf579f), [`fc60898`](https://github.com/sl-design-system/components/commit/fc60898ea3c7b5b234a13c6bf157e89528f3a11f), [`40304dd`](https://github.com/sl-design-system/components/commit/40304ddcd4d74cf94a51ada5729a31ff05437f5e)]:
  - @sl-design-system/calendar@0.0.7
  - @sl-design-system/button@2.0.1
  - @sl-design-system/form@1.4.0

## 0.1.1

### Patch Changes

- [#3077](https://github.com/sl-design-system/components/pull/3077) [`03d369c`](https://github.com/sl-design-system/components/commit/03d369cfb7fccd00ee0d4572b854213df138b1dd) - Fixes a rare issue where it would display an incorrect value if you drag and drop text inside the input parts.

- [#3123](https://github.com/sl-design-system/components/pull/3123) [`5d4d740`](https://github.com/sl-design-system/components/commit/5d4d740e249baa31f8dfe27055faeb8c56c8d21e) - Improved focus handling; clicking on the associated label works and the focus state when navigating to the chooser-button is improved

- [#3125](https://github.com/sl-design-system/components/pull/3125) [`50af60e`](https://github.com/sl-design-system/components/commit/50af60e9372ae9b8c0bda2c5160f57de23528a2d) - Fix field not growing when it has an explicit width

- Updated dependencies [[`50590de`](https://github.com/sl-design-system/components/commit/50590de476ff108cc28b865dbc96e3ca48399538), [`50590de`](https://github.com/sl-design-system/components/commit/50590de476ff108cc28b865dbc96e3ca48399538), [`50590de`](https://github.com/sl-design-system/components/commit/50590de476ff108cc28b865dbc96e3ca48399538), [`dd96d1b`](https://github.com/sl-design-system/components/commit/dd96d1b88f030a7b4a81b51d77a8461b5692909c), [`99c1464`](https://github.com/sl-design-system/components/commit/99c1464e46f0f6c2f17d7d8ccd62f58bacaceeb3), [`50590de`](https://github.com/sl-design-system/components/commit/50590de476ff108cc28b865dbc96e3ca48399538)]:
  - @sl-design-system/button@2.0.0
  - @sl-design-system/button-bar@1.5.0
  - @sl-design-system/shared@0.12.0
  - @sl-design-system/form@1.3.6
  - @sl-design-system/calendar@0.0.6
  - @sl-design-system/text-field@1.6.9

## 0.1.0

### Minor Changes

- [#3012](https://github.com/sl-design-system/components/pull/3012) [`2f8d8bf`](https://github.com/sl-design-system/components/commit/2f8d8bf32ca6e90eb9d117c1fcc434a59905769c) - Various improvements:
  - Major improvements to accessibility by having separate spinbutton inputs for each date part
  - Keyboard entry is now supported. Users can type in a date, but they can also use the arrow keys to navigate between date parts and increment/decrement values. This works for any locale
  - Require confirmation is a new prop that, when enabled, requires users to confirm their selection in the calendar popover before it is applied to the input field. This prevents accidental date changes and allows users to review their selection before confirming it
  - Styling improvements

### Patch Changes

- [#3073](https://github.com/sl-design-system/components/pull/3073) [`14e1286`](https://github.com/sl-design-system/components/commit/14e12869d8250c9292b15c60e69c99907277302e) - Fix positioning of popover when there's not enough space

  Due to the calendar element lazy rendering, the anchor directive was initialized before the calendar element was rendered. This caused the directive to calculate the position of the popover based on the height of the popover without the calendar. When the calendar was later rendered, the popover became taller and there was not enough space to position the popover at the bottom.

  This problem will not happen when CSS Anchor Positioning is used. This standard is already supported in all latest browsers, but in some older versions (which we still support), it doesn't work.

  The anchor directive has been changed so you can tell it to do nothing if CSS Anchor Positioning is supported. In that case, the directive will only initialize if the browser does not support CSS Anchor Positioning. This way, the popover will be positioned correctly in all browsers.

- Updated dependencies [[`a4a0c23`](https://github.com/sl-design-system/components/commit/a4a0c23a5341a2026c23e6e7fdf05cfdd44dc16c), [`6470631`](https://github.com/sl-design-system/components/commit/64706319468be7753a04742dd0d0920912076eec), [`716e305`](https://github.com/sl-design-system/components/commit/716e305a7cc5cbafb5dd97b16c9f70e4320d45e4), [`9e361f4`](https://github.com/sl-design-system/components/commit/9e361f40a25242652c3f7878851fbfd2a75c8f3d), [`330e06f`](https://github.com/sl-design-system/components/commit/330e06ff36c7a5c96cf313b60a5013d6307477c7), [`192a51d`](https://github.com/sl-design-system/components/commit/192a51d63689cca9d91cdee60c7d4389905d8257), [`3dd4bf8`](https://github.com/sl-design-system/components/commit/3dd4bf8c1f0fd0d94494f741e95ad8ddd5613fe4), [`14e1286`](https://github.com/sl-design-system/components/commit/14e12869d8250c9292b15c60e69c99907277302e), [`ed7376b`](https://github.com/sl-design-system/components/commit/ed7376b4aa21c5df7d50119d839000abbab1cbcf), [`2f8d8bf`](https://github.com/sl-design-system/components/commit/2f8d8bf32ca6e90eb9d117c1fcc434a59905769c), [`2f8d8bf`](https://github.com/sl-design-system/components/commit/2f8d8bf32ca6e90eb9d117c1fcc434a59905769c), [`2f8d8bf`](https://github.com/sl-design-system/components/commit/2f8d8bf32ca6e90eb9d117c1fcc434a59905769c), [`ae8b9da`](https://github.com/sl-design-system/components/commit/ae8b9da97d3e5adc0a9ecb8feabec67699893bcc), [`ed7376b`](https://github.com/sl-design-system/components/commit/ed7376b4aa21c5df7d50119d839000abbab1cbcf)]:
  - @sl-design-system/button@1.3.4
  - @sl-design-system/calendar@0.0.5
  - @sl-design-system/shared@0.11.0
  - @sl-design-system/icon@1.4.2
  - @sl-design-system/form@1.3.5
  - @sl-design-system/button-bar@1.4.0
  - @sl-design-system/text-field@1.6.8

## 0.0.5

### Patch Changes

- [#2636](https://github.com/sl-design-system/components/pull/2636) [`e3eb2de`](https://github.com/sl-design-system/components/commit/e3eb2de61e86203aab22cd55bbad4cc058e66a2d) - Make a date-field working with dates (not dates and hours).

- Updated dependencies [[`e3eb2de`](https://github.com/sl-design-system/components/commit/e3eb2de61e86203aab22cd55bbad4cc058e66a2d)]:
  - @sl-design-system/calendar@0.0.4
  - @sl-design-system/form@1.3.3
  - @sl-design-system/text-field@1.6.7

## 0.0.4

### Patch Changes

- [#2481](https://github.com/sl-design-system/components/pull/2481) [`0c4f19b`](https://github.com/sl-design-system/components/commit/0c4f19beb6f66b6cba944c6bc4589252113554fb) - Changed token used for the width of the focusring

- [#2547](https://github.com/sl-design-system/components/pull/2547) [`8f29a45`](https://github.com/sl-design-system/components/commit/8f29a4527d8fbe2bace08e32e31ba93aee0baf68) - Bump patch version of `@open-wc/scoped-elements` peer dependency

- [#2331](https://github.com/sl-design-system/components/pull/2331) [`17fbc40`](https://github.com/sl-design-system/components/commit/17fbc404a27bada6a5013c84c34a2936de604f16) - Fixes the issue where pressing the `Escape` key inside the date picker (calendar) closes parent containers (such as dialogs).
  Prevents the Escape key event from bubbling up, so pressing Escape inside the date field does not close the dialog (or other parent container).
- Updated dependencies [[`0c4f19b`](https://github.com/sl-design-system/components/commit/0c4f19beb6f66b6cba944c6bc4589252113554fb), [`0b48907`](https://github.com/sl-design-system/components/commit/0b48907b54289cbfd37266d870a42baba071ba1a), [`8f29a45`](https://github.com/sl-design-system/components/commit/8f29a4527d8fbe2bace08e32e31ba93aee0baf68), [`0b48907`](https://github.com/sl-design-system/components/commit/0b48907b54289cbfd37266d870a42baba071ba1a), [`29f38d4`](https://github.com/sl-design-system/components/commit/29f38d4a44003f63e20965ed176dfa9bc16851e7), [`0e2e426`](https://github.com/sl-design-system/components/commit/0e2e426041997a299f3e35bcde499909d62f7ce9), [`5db3329`](https://github.com/sl-design-system/components/commit/5db33293ac0ac53dcb13c607a4df76500eca7141)]:
  - @sl-design-system/text-field@1.6.6
  - @sl-design-system/calendar@0.0.3
  - @sl-design-system/form@1.3.0
  - @sl-design-system/icon@1.3.0

## 0.0.3

### Patch Changes

- [#2131](https://github.com/sl-design-system/components/pull/2131) [`919f116`](https://github.com/sl-design-system/components/commit/919f1168712569c5022a4ad6840fbce692ce6ea0) - Fixes showing/removing invalid state for required validation.

- Updated dependencies [[`e973712`](https://github.com/sl-design-system/components/commit/e973712439e562714aa0dfe427f88288a8ab78eb), [`5748337`](https://github.com/sl-design-system/components/commit/574833761ff5d1965f21ded94c26f1ff42272420), [`7371487`](https://github.com/sl-design-system/components/commit/7371487bd75cfceca454c243d199c572378d726f), [`919f116`](https://github.com/sl-design-system/components/commit/919f1168712569c5022a4ad6840fbce692ce6ea0)]:
  - @sl-design-system/icon@1.2.1
  - @sl-design-system/form@1.2.4
  - @sl-design-system/text-field@1.6.5

## 0.0.2

### Patch Changes

- [#2036](https://github.com/sl-design-system/components/pull/2036) [`b411a41`](https://github.com/sl-design-system/components/commit/b411a415b496b0ca15677b58ca41c7d770833b6e) - Improved translations by using `id` to prevent unnecessary overwriting, which will also help with adding translations in more languages in the future.

- Updated dependencies [[`b411a41`](https://github.com/sl-design-system/components/commit/b411a415b496b0ca15677b58ca41c7d770833b6e)]:
  - @sl-design-system/calendar@0.0.2
  - @sl-design-system/form@1.2.3
  - @sl-design-system/text-field@1.6.4

## 0.0.1

### Patch Changes

- [#1593](https://github.com/sl-design-system/components/pull/1593) [`fa0b85d`](https://github.com/sl-design-system/components/commit/fa0b85d46c08018cd43de432c3a9705e7aede2c8) - New `<sl-date-field>` component:
  - Uses the `Intl` APIs for date formatting and localization
  - Integrates with other form field components
  - Allows for custom date formatting
  - Supports `select-only` mode, which disables text editing
  - Reuses `<sl-calendar>` in the popover
- Updated dependencies [[`0db4860`](https://github.com/sl-design-system/components/commit/0db48604f9cbae73af25a08437a806dc7566273e), [`eaca9d2`](https://github.com/sl-design-system/components/commit/eaca9d24a6086d7a60dc5efc5332f16e80485d36), [`fa0b85d`](https://github.com/sl-design-system/components/commit/fa0b85d46c08018cd43de432c3a9705e7aede2c8), [`fe3c562`](https://github.com/sl-design-system/components/commit/fe3c562d4e18ab93e9209aaab1a604774cfba5fb)]:
  - @sl-design-system/form@1.2.1
  - @sl-design-system/calendar@0.0.1
  - @sl-design-system/text-field@1.6.2
