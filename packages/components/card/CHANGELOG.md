# @sl-design-system/card

## 2.0.8

### Patch Changes

- [#4061](https://github.com/sl-design-system/components/pull/4061) [`685c0b4`](https://github.com/sl-design-system/components/commit/685c0b48f06ea3af48cffc833c86d88a17af09e2) - Fix inconsistent text truncation in subgrid cards without media

- Updated dependencies [[`3edf0ad`](https://github.com/sl-design-system/components/commit/3edf0ad2f04e964f4bd7a9672e180bddd006bd93), [`0c168b8`](https://github.com/sl-design-system/components/commit/0c168b841e6920d082fed0f89a36b77cbc7c5da0), [`f2b90d3`](https://github.com/sl-design-system/components/commit/f2b90d30c46af27f179591a1f952d57dc38246a3), [`a5aee4b`](https://github.com/sl-design-system/components/commit/a5aee4be8245176df02bf651e7924eeec3289e20), [`0c168b8`](https://github.com/sl-design-system/components/commit/0c168b841e6920d082fed0f89a36b77cbc7c5da0), [`843591b`](https://github.com/sl-design-system/components/commit/843591bf8f0af171d7e6bb0e28182ba847b031de), [`b1a2354`](https://github.com/sl-design-system/components/commit/b1a235437c4208ce23315ffbbce8475888314854), [`d5e7379`](https://github.com/sl-design-system/components/commit/d5e7379451263161ec20fe7adf80564fb95c0b39)]:
  - @sl-design-system/menu@1.2.0
  - @sl-design-system/toggle-button@2.0.2

## 2.0.7

### Patch Changes

- [#3859](https://github.com/sl-design-system/components/pull/3859) [`c61bb93`](https://github.com/sl-design-system/components/commit/c61bb939254e7a30b49f11b0029f51c7abdbc9e1) - Fixes missing focus indicator for links in the title (that makes the whole card clickable).

- Updated dependencies [[`55e7c0c`](https://github.com/sl-design-system/components/commit/55e7c0cf83eb6733a9663a9c89ce8c07b251ad27), [`aeefda9`](https://github.com/sl-design-system/components/commit/aeefda9c87e33fca82e10de1672825cacd1ebfe1)]:
  - @sl-design-system/menu@1.1.1

## 2.0.6

### Patch Changes

- [#3661](https://github.com/sl-design-system/components/pull/3661) [`fb75897`](https://github.com/sl-design-system/components/commit/fb758975c074fd008bd275f95348e525970bb957) - Changed tokens used for title of card and made setting of font properties more inline with other components

- Updated dependencies [[`839e31f`](https://github.com/sl-design-system/components/commit/839e31febabf9f351617fc4287673016f0a3742b), [`b6659cc`](https://github.com/sl-design-system/components/commit/b6659cc21b5bc6810722dad18a7c265a2487b377)]:
  - @sl-design-system/menu@1.1.0

## 2.0.5

### Patch Changes

- [#3694](https://github.com/sl-design-system/components/pull/3694) [`9417d4a`](https://github.com/sl-design-system/components/commit/9417d4ab0e2f0a2df800db4be713bc4cb7c299c3) - Fix published imports to resolve built JavaScript and type declarations by default, while preserving local source imports through a custom export condition.

- Updated dependencies [[`9417d4a`](https://github.com/sl-design-system/components/commit/9417d4ab0e2f0a2df800db4be713bc4cb7c299c3)]:
  - @sl-design-system/menu@1.0.1
  - @sl-design-system/toggle-button@2.0.1

## 2.0.4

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

- Updated dependencies [[`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`9686464`](https://github.com/sl-design-system/components/commit/968646423dd9442259d35b025be1d5384204804a), [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652), [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652), [`67be16c`](https://github.com/sl-design-system/components/commit/67be16cdeb8469ab3d1f492be2c2ea3d9e45eee8)]:
  - @sl-design-system/menu@1.0.0
  - @sl-design-system/toggle-button@2.0.0

## 2.0.3

### Patch Changes

- [#3499](https://github.com/sl-design-system/components/pull/3499) [`8e583d9`](https://github.com/sl-design-system/components/commit/8e583d9894ad680f4a7141a9c9b03bd999993d3b) - Fixes issue where image is not clipped by border-radius

- [#3501](https://github.com/sl-design-system/components/pull/3501) [`5f88323`](https://github.com/sl-design-system/components/commit/5f8832386719871a6930bb5a6da7b5c5d1a45512) - Prevent duplicate title link clicks in cards with interactive slotted content. Card link proxying now uses a single stable click listener and ignores clicks from controls in the `menu-button` and `actions` slots, including toggle buttons and menu buttons.

## 2.0.2

### Patch Changes

- [#3222](https://github.com/sl-design-system/components/pull/3222) [`5e3f716`](https://github.com/sl-design-system/components/commit/5e3f71620a9df0d6285046fc60e71fd36fa76efb) - Fix: ensure body slot doesn't overlay button when there is no body text.

## 2.0.1

### Patch Changes

- [#2547](https://github.com/sl-design-system/components/pull/2547) [`8f29a45`](https://github.com/sl-design-system/components/commit/8f29a4527d8fbe2bace08e32e31ba93aee0baf68) - Bump patch version of `@open-wc/scoped-elements` peer dependency

## 2.0.0

### Major Changes

- [#2133](https://github.com/sl-design-system/components/pull/2133) [`67df189`](https://github.com/sl-design-system/components/commit/67df189d3333051ca69a779dd1a0c2cbfd0406b0) - Complete overhaul of the card component. Some slots have the same name, but a lot of the options and css-properties have changed.

  Breaking:

  - `--sl-card-media-x` and `--sl-card-media-y` have been removed
  - `--sl-card-stretch-image` is removed, using the `fit-image` attribute has a similar effect.
  - `--sl-card-media-aspect-ratio` is removed. `--sl-card-media-size` is new and has a similar function.
  - `--sl-card-orientation-breakpoint` is renamed to `--sl-card-horizontal-breakpoint`.
  - The `actions` slot is no longer used for the small button at the top right, but for a big button under the body of the card.
  - `padding` is replaced by `media-margin`.
  - `explicit-height` has been removed.
  - `height` is removed, the text (or grid in the case of subgrid) is leading, the image stretches.
  - `media-position` has been removed.

  New:

  - `--sl-card-image-backdrop` is added. This sets the background-property of the backdrop.
  - The `menu-button` slot is added for buttons in the top right of the card.
  - `subgrid` is added letting you control the layout of the card by the grid of the container where the cards are placed
  - `fit-image` is added, When set the image won't be stretched and cropped to fill the whole container, but instead shown fully, with a margin around it.
    In horizontal mode this will need the card to have an explicit image size set, either by subgrid or by `--sl-card-media-size`.
  - `image-backdrop` is added, When `fit-image` is set, setting this will create a blurred copy of the image in the margin around the image.
  - `media-margin` is added. Adds a little margin around the image.

## 1.0.0

### Major Changes

- [#1281](https://github.com/sl-design-system/components/pull/1281) [`c4012af`](https://github.com/sl-design-system/components/commit/c4012af75faaec57e3a1dc5d7f2e8205ce1d3805) - First stable release

## 0.0.6

### Patch Changes

- [#1243](https://github.com/sl-design-system/components/pull/1243) [`6dbe047`](https://github.com/sl-design-system/components/commit/6dbe047d690a069a16c1d96172accce6fa2980cb) - Fix missing `d.ts` files

## 0.0.5

### Patch Changes

- [#1054](https://github.com/sl-design-system/components/pull/1054) [`e3b3e4f`](https://github.com/sl-design-system/components/commit/e3b3e4f1a90fde0fa46d6f65c87d652348eecaee) - Fix responsiveness not working when element had been hidden or rerendered.

## 0.0.4

### Patch Changes

- [#1026](https://github.com/sl-design-system/components/pull/1026) [`10c0cab`](https://github.com/sl-design-system/components/commit/10c0cabf69a1c2561a3ce459ed0ac67c7ae1bd6b) - Linting fixes for styling

## 0.0.3

### Patch Changes

- [#1018](https://github.com/sl-design-system/components/pull/1018) [`aaa09ff`](https://github.com/sl-design-system/components/commit/aaa09ffb78db9df6298ce77d51a79b7aed213e59) - Fix 3rd party dependencies to be peerDependencies instead

- [#995](https://github.com/sl-design-system/components/pull/995) [`12b0477`](https://github.com/sl-design-system/components/commit/12b0477da1f7ce615269b228a6fceb7cb8c6b4f5) - Linting fixes due to new eslint configuration

## 0.0.2

### Patch Changes

- [#884](https://github.com/sl-design-system/components/pull/884) [`be65bf1`](https://github.com/sl-design-system/components/commit/be65bf1344d99bf8f6d0f3b275e49d6f636f64aa) - Added card component
