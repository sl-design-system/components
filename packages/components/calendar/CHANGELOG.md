# @sl-design-system/calendar

## 0.3.0

### Minor Changes

- [#3943](https://github.com/sl-design-system/components/pull/3943) [`e309176`](https://github.com/sl-design-system/components/commit/e309176b62997514f38a5a2d33ce0c823cc7a95e) - Deprecate `@sl-design-system/announcer` in favor of the native [`document.ariaNotify()`](https://developer.mozilla.org/en-US/docs/Web/API/Document/ariaNotify) method. Components now use the new `ariaNotify()` function from `@sl-design-system/shared/helpers/aria-notify.js` instead of `announce()`. It calls `document.ariaNotify()` after a short delay, so that VoiceOver does not replace the message with what it says about the focused element. `<sl-dialog>` and `<sl-date-field>` no longer render an `<sl-announcer>`. You no longer need an `<sl-announcer>` in your application for these announcements. Browsers without `ariaNotify()` support do not announce them; use the [ariaNotify polyfill](https://github.com/github/arianotify-polyfill) if you need them there.

### Patch Changes

- [#3917](https://github.com/sl-design-system/components/pull/3917) [`96228ce`](https://github.com/sl-design-system/components/commit/96228cea1e0baa4cfaa609ac29ae1c82da488dd0) - Improve range selection in `sl-calendar`:

  - Update typography, date colors, spacing and navigation focus rings in the day, month and year views of every `sl-calendar` with `mode="range"`, including standalone calendars.
  - A moving pointer now takes priority over keyboard focus when previewing a range,
  - The range preview is cleared when focus leaves the calendar, while the selected start date is kept,
  - Only the start and end of a range are exposed as selected to assistive technology, no longer the days in between,
  - Fix the initial focus landing on a day of an adjacent month when the displayed month contains neither today nor a selected date.
  - Let a containing picker handle calendar announcements and announce a completed range when it applies the selection.

- [#3836](https://github.com/sl-design-system/components/pull/3836) [`c253b6a`](https://github.com/sl-design-system/components/commit/c253b6a19117c1a81c7abe7fb7dc19cfed4ece76) - Fix month and year tables overflowing the calendar and overlapping helper text or date field controls in Safari.

- Updated dependencies [[`8027fb2`](https://github.com/sl-design-system/components/commit/8027fb262aeb53b743b6dc62e6e4b60403b21c45), [`a026637`](https://github.com/sl-design-system/components/commit/a026637100213990b1f321b9503767c4a1cfc3a2), [`e309176`](https://github.com/sl-design-system/components/commit/e309176b62997514f38a5a2d33ce0c823cc7a95e), [`bffe27f`](https://github.com/sl-design-system/components/commit/bffe27f68ed1ac39d56d6b7abbdbbf95cedf676c), [`d5e7379`](https://github.com/sl-design-system/components/commit/d5e7379451263161ec20fe7adf80564fb95c0b39), [`97102e7`](https://github.com/sl-design-system/components/commit/97102e7a4db8cd627f38697f490d138c03caf82b)]:
  - @sl-design-system/shared@0.15.0
  - @sl-design-system/button@2.3.3
  - @sl-design-system/format-date@0.1.10
  - @sl-design-system/icon@1.4.7
  - @sl-design-system/tooltip@3.0.3

## 0.2.0

### Minor Changes

- [#3727](https://github.com/sl-design-system/components/pull/3727) [`196ef77`](https://github.com/sl-design-system/components/commit/196ef77d942f737c1fb432bdc6242dd3e84e51b0) - Add date range selection to `sl-calendar` with hover previews, keyboard cancellation, accessible range announcements and an optional responsive two-month layout.

### Patch Changes

- [#3868](https://github.com/sl-design-system/components/pull/3868) [`d7f73ee`](https://github.com/sl-design-system/components/commit/d7f73ee60cb1c85667aed63a3484a80a838d9e4c) - Normalize date time components when generating calendar days and validating `min`/`max` boundaries so `min` and `max` dates remain selectable regardless of the time of day on `value`, `selected`, `month`, `min`, or `max`.

- [#3833](https://github.com/sl-design-system/components/pull/3833) [`8e09ebd`](https://github.com/sl-design-system/components/commit/8e09ebd7ccd2adf63ef4a9dd6a33874295341180) - Announce the displayed month and year after scrolling finishes and navigation button labels update, with a short delay to avoid interrupting the announcement. Add an announcer inside the date picker modal so these messages are available to screen readers there.

- [#3810](https://github.com/sl-design-system/components/pull/3810) [`15e9297`](https://github.com/sl-design-system/components/commit/15e9297c4b193d9d1b3012fe97c2232b5f11080c) - Keep the requested month visible when navigating from a day that does not exist in the target month or year, including in date fields.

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

- Updated dependencies [[`d7f73ee`](https://github.com/sl-design-system/components/commit/d7f73ee60cb1c85667aed63a3484a80a838d9e4c), [`196ef77`](https://github.com/sl-design-system/components/commit/196ef77d942f737c1fb432bdc6242dd3e84e51b0)]:
  - @sl-design-system/shared@0.14.2

## 0.1.3

### Patch Changes

- [#3718](https://github.com/sl-design-system/components/pull/3718) [`2f66df5`](https://github.com/sl-design-system/components/commit/2f66df5d450242a8182477939a849a848f5e4beb) - Improved calendar accessibility: when `<sl-month-view>` has `aria-hidden="true"`, its internal `<table>` now also gets `aria-hidden="true"`.

## 0.1.2

### Patch Changes

- [#3694](https://github.com/sl-design-system/components/pull/3694) [`9417d4a`](https://github.com/sl-design-system/components/commit/9417d4ab0e2f0a2df800db4be713bc4cb7c299c3) - Fix published imports to resolve built JavaScript and type declarations by default, while preserving local source imports through a custom export condition.

- Updated dependencies [[`9417d4a`](https://github.com/sl-design-system/components/commit/9417d4ab0e2f0a2df800db4be713bc4cb7c299c3)]:
  - @sl-design-system/button@2.3.1
  - @sl-design-system/format-date@0.1.9
  - @sl-design-system/icon@1.4.5
  - @sl-design-system/shared@0.14.1
  - @sl-design-system/tooltip@3.0.2

## 0.1.1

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
  - @sl-design-system/format-date@0.1.8
  - @sl-design-system/icon@1.4.4
  - @sl-design-system/shared@0.14.0
  - @sl-design-system/tooltip@3.0.1

## 0.1.0

### Minor Changes

- [#3368](https://github.com/sl-design-system/components/pull/3368) [`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03) - Use the new tooltip implementation

### Patch Changes

- Updated dependencies [[`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03), [`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03)]:
  - @sl-design-system/button@2.2.0
  - @sl-design-system/tooltip@3.0.0
  - @sl-design-system/format-date@0.1.7

## 0.0.10

### Patch Changes

- [#3381](https://github.com/sl-design-system/components/pull/3381) [`b40a00a`](https://github.com/sl-design-system/components/commit/b40a00a7d2987aebe11982476f5dd6f158eab3b1) - Accessibility improvements in calendar: improved keyboard navigation for select-month and select-year.

- [#3507](https://github.com/sl-design-system/components/pull/3507) [`3031653`](https://github.com/sl-design-system/components/commit/3031653700af857a00bc49770a36a52f72f3fcaf) - Fix focus management when selecting a year from the year view after opening it from the month view. Focus now returns to the active month selector instead of the hidden day selector, so keyboard users land on the first selectable month.

- Updated dependencies [[`ab43bd7`](https://github.com/sl-design-system/components/commit/ab43bd715bfb51b1a007bf2acb87e7061ae8ad19), [`c7efbd2`](https://github.com/sl-design-system/components/commit/c7efbd275e4638d5e94daa5d1a46fba73711f340), [`1dc227b`](https://github.com/sl-design-system/components/commit/1dc227bea30bebf0b912252ea1cf2cc608e76db2)]:
  - @sl-design-system/icon@1.4.3
  - @sl-design-system/button@2.1.2

## 0.0.9

### Patch Changes

- [#3448](https://github.com/sl-design-system/components/pull/3448) [`14ea88b`](https://github.com/sl-design-system/components/commit/14ea88b50c33027cc6b80ad93321b7911d3284f6) - Update `@open-wc/scoped-elements` due to typing fix

  This update fixes the export of the typings, which causes errors due to missing `override` keywords in the components. This is a patch update, as it only contains a fix for the export of the typings and does not introduce any breaking changes.

- Updated dependencies [[`14ea88b`](https://github.com/sl-design-system/components/commit/14ea88b50c33027cc6b80ad93321b7911d3284f6), [`7f08962`](https://github.com/sl-design-system/components/commit/7f08962d1e7313a87b58729d64c88e283c686e68)]:
  - @sl-design-system/tooltip@2.0.1
  - @sl-design-system/button@2.1.1

## 0.0.8

### Patch Changes

- [#3361](https://github.com/sl-design-system/components/pull/3361) [`6882876`](https://github.com/sl-design-system/components/commit/6882876fb35019f2b69d30dadb23780d577bb591) - Fix accidental global `<sl-tooltip>` register

- Updated dependencies [[`78e7333`](https://github.com/sl-design-system/components/commit/78e733338fd67ef59797b3e02b22907fe0f5c638), [`7163d4e`](https://github.com/sl-design-system/components/commit/7163d4ee4cb47e4db591aceba2e3978f8f31b2c7), [`7163d4e`](https://github.com/sl-design-system/components/commit/7163d4ee4cb47e4db591aceba2e3978f8f31b2c7)]:
  - @sl-design-system/button@2.1.0

## 0.0.7

### Patch Changes

- [#3084](https://github.com/sl-design-system/components/pull/3084) [`a0cf57d`](https://github.com/sl-design-system/components/commit/a0cf57dc9617a8d484b89e6fe3b21770f4e0856e) - Align calendar and date-field spacing, padding and width behavior with the updated picker layout

- Updated dependencies [[`cf96680`](https://github.com/sl-design-system/components/commit/cf966804d9b39e98af54dbd6331c6a269e2da333), [`7156788`](https://github.com/sl-design-system/components/commit/71567885f818c1725916456bda135c08a8f7abef), [`53cdac2`](https://github.com/sl-design-system/components/commit/53cdac2ee98ebfe90587479a9c101c1e0d248c5b)]:
  - @sl-design-system/button@2.0.1
  - @sl-design-system/tooltip@2.0.0

## 0.0.6

### Patch Changes

- Updated dependencies [[`50590de`](https://github.com/sl-design-system/components/commit/50590de476ff108cc28b865dbc96e3ca48399538), [`b68dbc8`](https://github.com/sl-design-system/components/commit/b68dbc853697b015be8ab99a89c936dd627a9de4), [`7fe0989`](https://github.com/sl-design-system/components/commit/7fe09894e806c3817599e6b0e53b749a01111117)]:
  - @sl-design-system/button@2.0.0
  - @sl-design-system/tooltip@1.4.0
  - @sl-design-system/format-date@0.1.6

## 0.0.5

### Patch Changes

- [#3075](https://github.com/sl-design-system/components/pull/3075) [`6470631`](https://github.com/sl-design-system/components/commit/64706319468be7753a04742dd0d0920912076eec) - Added helper text when `min`, `max` or both are set, showing the allowed date range. The helper text is also linked to the focused button via `ariaDescribedByElements` to improve accessibility.

- [#3021](https://github.com/sl-design-system/components/pull/3021) [`192a51d`](https://github.com/sl-design-system/components/commit/192a51d63689cca9d91cdee60c7d4389905d8257) - Remove aria-selected attributes from grid cells

- [#3082](https://github.com/sl-design-system/components/pull/3082) [`3dd4bf8`](https://github.com/sl-design-system/components/commit/3dd4bf8c1f0fd0d94494f741e95ad8ddd5613fe4) - Fix bug where `showCurrent` wasn't set for select month & year

- [#3012](https://github.com/sl-design-system/components/pull/3012) [`2f8d8bf`](https://github.com/sl-design-system/components/commit/2f8d8bf32ca6e90eb9d117c1fcc434a59905769c) - Fix `autofocus` behavior

  This fix ensures that when a calendar is focused, it focuses the correct day. By default it will focus the current day, but if a date is already selected it will focus that one instead.

- [#2955](https://github.com/sl-design-system/components/pull/2955) [`ed7376b`](https://github.com/sl-design-system/components/commit/ed7376b4aa21c5df7d50119d839000abbab1cbcf) - Fix code formatting issues.

- Updated dependencies [[`a4a0c23`](https://github.com/sl-design-system/components/commit/a4a0c23a5341a2026c23e6e7fdf05cfdd44dc16c), [`716e305`](https://github.com/sl-design-system/components/commit/716e305a7cc5cbafb5dd97b16c9f70e4320d45e4), [`1eb362d`](https://github.com/sl-design-system/components/commit/1eb362dd94930ce7c1cf028f3cfa7a3eec903ab2), [`9e361f4`](https://github.com/sl-design-system/components/commit/9e361f40a25242652c3f7878851fbfd2a75c8f3d), [`330e06f`](https://github.com/sl-design-system/components/commit/330e06ff36c7a5c96cf313b60a5013d6307477c7), [`16de6e2`](https://github.com/sl-design-system/components/commit/16de6e28a36896904a0da7e6e72f0e859d5ed351)]:
  - @sl-design-system/button@1.3.4
  - @sl-design-system/tooltip@1.3.2
  - @sl-design-system/icon@1.4.2
  - @sl-design-system/format-date@0.1.5

## 0.0.4

### Patch Changes

- [#2636](https://github.com/sl-design-system/components/pull/2636) [`e3eb2de`](https://github.com/sl-design-system/components/commit/e3eb2de61e86203aab22cd55bbad4cc058e66a2d) - New version of the calendar component. Improved styling and accessibility.

- Updated dependencies []:
  - @sl-design-system/button@1.3.3
  - @sl-design-system/format-date@0.1.4
  - @sl-design-system/tooltip@1.3.1

## 0.0.3

### Patch Changes

- [#2481](https://github.com/sl-design-system/components/pull/2481) [`0c4f19b`](https://github.com/sl-design-system/components/commit/0c4f19beb6f66b6cba944c6bc4589252113554fb) - Changed token used for the width of the focusring

- [#2547](https://github.com/sl-design-system/components/pull/2547) [`8f29a45`](https://github.com/sl-design-system/components/commit/8f29a4527d8fbe2bace08e32e31ba93aee0baf68) - Bump patch version of `@open-wc/scoped-elements` peer dependency

- [#2548](https://github.com/sl-design-system/components/pull/2548) [`5db3329`](https://github.com/sl-design-system/components/commit/5db33293ac0ac53dcb13c607a4df76500eca7141) - Fixed wrong token for bold font-weight

- Updated dependencies [[`0c4f19b`](https://github.com/sl-design-system/components/commit/0c4f19beb6f66b6cba944c6bc4589252113554fb), [`0c4f19b`](https://github.com/sl-design-system/components/commit/0c4f19beb6f66b6cba944c6bc4589252113554fb), [`8f29a45`](https://github.com/sl-design-system/components/commit/8f29a4527d8fbe2bace08e32e31ba93aee0baf68), [`29f38d4`](https://github.com/sl-design-system/components/commit/29f38d4a44003f63e20965ed176dfa9bc16851e7)]:
  - @sl-design-system/button@1.2.5
  - @sl-design-system/icon@1.3.0
  - @sl-design-system/format-date@0.1.3

## 0.0.2

### Patch Changes

- [#2036](https://github.com/sl-design-system/components/pull/2036) [`b411a41`](https://github.com/sl-design-system/components/commit/b411a415b496b0ca15677b58ca41c7d770833b6e) - Improved translations by using `id` to prevent unnecessary overwriting, which will also help with adding translations in more languages in the future.

- Updated dependencies []:
  - @sl-design-system/button@1.2.4
  - @sl-design-system/format-date@0.1.2

## 0.0.1

### Patch Changes

- [#1593](https://github.com/sl-design-system/components/pull/1593) [`fa0b85d`](https://github.com/sl-design-system/components/commit/fa0b85d46c08018cd43de432c3a9705e7aede2c8) - New `<sl-calendar>` component:
  - Uses the `Intl` APIs for date formatting and localization
  - Supports quick navigation to different months and years
  - Supports swiping to navigate between months
  - Ability to customize rendering of days
  - Ability to change the first day of the week
  - Toggles for week numbers and highlighting today's date
  - Separate `<sl-month-view>` component for rendering individual months
- Updated dependencies [[`fa0b85d`](https://github.com/sl-design-system/components/commit/fa0b85d46c08018cd43de432c3a9705e7aede2c8), [`eaca9d2`](https://github.com/sl-design-system/components/commit/eaca9d24a6086d7a60dc5efc5332f16e80485d36)]:
  - @sl-design-system/format-date@0.1.0
  - @sl-design-system/button@1.2.1
