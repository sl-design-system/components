# @sl-design-system/grid

## 0.9.0

### Minor Changes

- [#3980](https://github.com/sl-design-system/components/pull/3980) [`bffe27f`](https://github.com/sl-design-system/components/commit/bffe27f68ed1ac39d56d6b7abbdbbf95cedf676c) - Added a `type` property to grid columns; a column without a type behaves as a `string` column:

  - `type="number"` formats values with `Intl.NumberFormat`, aligns them to the end and renders tabular numbers
  - `type="date"` formats `Date` objects, timestamps and date strings with `Intl.DateTimeFormat` and renders tabular numbers
  - the new `formatOptions` property is passed to the formatter for the column type, for example for currencies, percentages or date and time styles

- [#3883](https://github.com/sl-design-system/components/pull/3883) [`c5eb9c8`](https://github.com/sl-design-system/components/commit/c5eb9c8e7a682e2dd0ef59f5091cb4e42afc2af4) - Add an opt-in `arrow-navigation` variant with arrow-key navigation across cells and headers, a single tab stop and restoration of the last focused cell.

  Support configurable page navigation through `keyboard-page-size`, text editing with Enter to save and Escape to discard, and access to multiple controls by pressing Enter or Space on the focused cell. Edits are also saved when focus leaves the cell. Include support for virtualized rows, select components, grouped rows, bulk actions and disabled controls. Cells with multiple controls receive focus as a whole. Restore focus to the menu trigger after Escape closes its popup, and keep edit focus indicators visible inside the cell.

  Preserve column indices, header associations and sticky positioning in text-field and select columns.

- [#4000](https://github.com/sl-design-system/components/pull/4000) [`16f49f6`](https://github.com/sl-design-system/components/commit/16f49f6888bdc988b3a29748a3c82549dd8dfb58) - Add `required` and `maxlength` properties to `sl-grid-text-field-column`

  Both properties apply to every text field in the column. Changing them after the grid has rendered updates the existing fields.

- [#3943](https://github.com/sl-design-system/components/pull/3943) [`e309176`](https://github.com/sl-design-system/components/commit/e309176b62997514f38a5a2d33ce0c823cc7a95e) - Deprecate `@sl-design-system/announcer` in favor of the native [`document.ariaNotify()`](https://developer.mozilla.org/en-US/docs/Web/API/Document/ariaNotify) method. Components now use the new `ariaNotify()` function from `@sl-design-system/shared/helpers/aria-notify.js` instead of `announce()`. It calls `document.ariaNotify()` after a short delay, so that VoiceOver does not replace the message with what it says about the focused element. `<sl-dialog>` and `<sl-date-field>` no longer render an `<sl-announcer>`. You no longer need an `<sl-announcer>` in your application for these announcements. Browsers without `ariaNotify()` support do not announce them; use the [ariaNotify polyfill](https://github.com/github/arianotify-polyfill) if you need them there.

- [#3894](https://github.com/sl-design-system/components/pull/3894) [`178ca0a`](https://github.com/sl-design-system/components/commit/178ca0a0d52ed602011566fd0f2e4cd02b6f70f2) - Keep the current grid group header below the sticky column header while scrolling vertically, including when its rows are virtualized or loading. Preserve sticky columns and group controls.

### Patch Changes

- [#3884](https://github.com/sl-design-system/components/pull/3884) [`08444b0`](https://github.com/sl-design-system/components/commit/08444b0dacd1096532cacd5312232a8463108da3) - Include the column name in the accessible label of each grid sorting button. Announce the column name and current sorting state when users change or remove grid sorting. Add translations for Dutch, Italian, Polish, and Spanish.

- [#3936](https://github.com/sl-design-system/components/pull/3936) [`eede43e`](https://github.com/sl-design-system/components/commit/eede43e622c32b8f795b19fbe20453db7abfef7e) - Fix "ResizeObserver loop completed with undelivered notifications." errors while scrolling the grid

- [#3894](https://github.com/sl-design-system/components/pull/3894) [`178ca0a`](https://github.com/sl-design-system/components/commit/178ca0a0d52ed602011566fd0f2e4cd02b6f70f2) - Makes group header sticky when scrolling vertically.

- [#3978](https://github.com/sl-design-system/components/pull/3978) [`6b98e9f`](https://github.com/sl-design-system/components/commit/6b98e9fa355aab776b5de0b6ec41bb8059d7c18f) - Fix the drag image when dragging a row: no more copy of the row at the end of the grid, no double bottom border, Safari now shows the whole row instead of only the drag handle and images, and Firefox no longer leaves out images such as avatars.

- Updated dependencies [[`c9c7ed6`](https://github.com/sl-design-system/components/commit/c9c7ed6fe48ef6aa3eda18848787988e16adddb8), [`61cd74d`](https://github.com/sl-design-system/components/commit/61cd74df6e1e0d9ee14f0fe610f32355d9d8268a), [`8027fb2`](https://github.com/sl-design-system/components/commit/8027fb262aeb53b743b6dc62e6e4b60403b21c45), [`bffe27f`](https://github.com/sl-design-system/components/commit/bffe27f68ed1ac39d56d6b7abbdbbf95cedf676c), [`a026637`](https://github.com/sl-design-system/components/commit/a026637100213990b1f321b9503767c4a1cfc3a2), [`16f49f6`](https://github.com/sl-design-system/components/commit/16f49f6888bdc988b3a29748a3c82549dd8dfb58), [`cc49ebe`](https://github.com/sl-design-system/components/commit/cc49ebeb2edc4c3ec5389428369ed020c38906a6), [`e309176`](https://github.com/sl-design-system/components/commit/e309176b62997514f38a5a2d33ce0c823cc7a95e), [`817e64e`](https://github.com/sl-design-system/components/commit/817e64ed4d77c1629b0f7126707214ab9d83a118), [`178ca0a`](https://github.com/sl-design-system/components/commit/178ca0a0d52ed602011566fd0f2e4cd02b6f70f2), [`bffe27f`](https://github.com/sl-design-system/components/commit/bffe27f68ed1ac39d56d6b7abbdbbf95cedf676c), [`d5e7379`](https://github.com/sl-design-system/components/commit/d5e7379451263161ec20fe7adf80564fb95c0b39), [`97102e7`](https://github.com/sl-design-system/components/commit/97102e7a4db8cd627f38697f490d138c03caf82b)]:
  - @sl-design-system/select@2.4.3
  - @sl-design-system/checkbox@2.4.4
  - @sl-design-system/shared@0.15.0
  - @sl-design-system/data-source@0.4.7
  - @sl-design-system/button@2.3.3
  - @sl-design-system/text-field@1.7.3
  - @sl-design-system/search-field@1.1.0
  - @sl-design-system/icon@1.4.7
  - @sl-design-system/listbox@0.2.4
  - @sl-design-system/toggle-group@1.1.1
  - @sl-design-system/tooltip@3.0.3

## 0.8.5

### Patch Changes

- [#3765](https://github.com/sl-design-system/components/pull/3765) [`74d5c80`](https://github.com/sl-design-system/components/commit/74d5c80c84539584c30b740dc45a461036486df2) - Fix column headers and cells being announced incorrectly by screen readers for column groups.

  Accessibility improvements:

  - Headers inside a column group are now exposed as cells, so VoiceOver reads them only once and no longer pairs them with the wrong group header.
  - Group headers now have `aria-colindex` and `aria-colspan` and can be focused.
  - Cells in a column group are now named by their group header(s) and column header, for example "Name First name Sophie".
  - Form controls (text field and select) in grouped columns now include the group header(s) in their label.
  - Columns with `hide-header-text` now set `aria-label` on the header, also for column groups.
  - `aria-sort` is only set on headers that are real column headers.
  - Hidden columns are now counted in `aria-colcount` and `aria-colindex`, as they are still rendered.

  Fixes:

  - Adding or removing a column in a column group now updates the header rows, accessibility attributes and column widths.
  - Removing a sorted or filtered column from a column group now also removes its sort or filter from the data source.
  - Header cells are now keyed by column, so removing a column no longer mixes up the filter and sort controls of the remaining columns.

- [#3817](https://github.com/sl-design-system/components/pull/3817) [`2d53fc7`](https://github.com/sl-design-system/components/commit/2d53fc7408744df9189ea7245cc1daf758754475) - Accessibility improvement: the toggle button in each group header now has a unique name that includes the name of the group, for example "Toggle group Allergist". The name is set with `aria-labelledby`, so it also works with a custom `groupHeaderRenderer`.

- [#3780](https://github.com/sl-design-system/components/pull/3780) [`a374c93`](https://github.com/sl-design-system/components/commit/a374c937778204c10f379a667af6a6697c9f5ea4) - Measure automatic column widths after custom cell renderers and fonts are ready, using the full intrinsic content width. Grow automatic columns when virtual scrolling renders longer content, retaining their widths when scrolling back to shorter rows.

- [#3806](https://github.com/sl-design-system/components/pull/3806) [`05327d3`](https://github.com/sl-design-system/components/commit/05327d3870c98211d30eb01e6b8d3cb2e7be9769) - Limit the grid header selection toggle to filtered array data and calculate its checked state from those results. Preserve hidden selections when deselecting filtered rows, including grouped and paginated data.

  Synchronize group selection markers after filtered batch changes. Use known unfiltered remote totals when resetting select-all, without treating estimated or filtered counts as the complete dataset.

  Invalidate underestimated remote totals when fetched rows exceed them. Index unfiltered group membership for efficient batch reconciliation, preserve single-selection group members, and disable the select-all checkbox for empty results.

  Recalculate aggregate lower bounds after every remote response, including filtered totals, empty pages, and partially known group totals. Reset stored selection ids when an unfiltered refresh shrinks the dataset, while preserving select-all without exclusions.

- [#3788](https://github.com/sl-design-system/components/pull/3788) [`ec51ec7`](https://github.com/sl-design-system/components/commit/ec51ec77fdde2a8e2a5c45ce2099b75bfed04abc) - Fix incorrect grid body height after filtering or lazy loading changes the rendered rows, preventing clipped wrapped text and excess space below the last row.

- [#3830](https://github.com/sl-design-system/components/pull/3830) [`356d520`](https://github.com/sl-design-system/components/commit/356d5207031d9b7bc6477527522e7bd57811b8f2) - Accessibility improvements:

  - The checkbox in each group header now has a unique name that includes the name of the group, for example "Select group Allergist",
  - The row checkboxes in `sl-grid-selection-column` now have a unique name that includes the row context, for example "Select row John Doe". Use the `formControlLabel` property of the column to provide the row label. Without `formControlLabel`, the row checkboxes keep the generic name "Select row".

- [#3787](https://github.com/sl-design-system/components/pull/3787) [`f328d4a`](https://github.com/sl-design-system/components/commit/f328d4a2ad8d7d0e630c5ece7dd507eed4c8c343) - Prevent auto-sized columns from flashing their temporary widths on initial render. Reveal the table after the initial virtualized rows, custom cell content, fonts, and column measurements are ready.

- [#3815](https://github.com/sl-design-system/components/pull/3815) [`c4af0c9`](https://github.com/sl-design-system/components/commit/c4af0c92d450700b4868e231bec457314a92b408) - Fix grouped rows becoming non-draggable after their first drag and drop. Groups now remain draggable after reordering, both when expanded and collapsed.

- [#3805](https://github.com/sl-design-system/components/pull/3805) [`1eeafbc`](https://github.com/sl-design-system/components/commit/1eeafbc02edd3075f47dff544b4187057e71302a) - Preserve rendered rows and the dragging indicator while reordering so consecutive native drag-and-drop gestures complete without interruption.

  Keep loading placeholders keyed separately while retaining stable keys for loaded rows.

- [#3802](https://github.com/sl-design-system/components/pull/3802) [`bdb01c6`](https://github.com/sl-design-system/components/commit/bdb01c60ffd1540c1e7ad28e75e8ffe3e25544ca) - Preserve keyboard focus when activating, selecting or deselecting grid rows by using stable item IDs when rendering virtualized rows, and prevent view jumps when scrolling and selecting rows in Firefox.

  Invalidate cached row heights after content edits, including in-place mutations, and retain small measured changes to the scroll extent.

  Bound content snapshots so records referencing large shared collections do not undermine virtualization.

- [#3801](https://github.com/sl-design-system/components/pull/3801) [`121bce5`](https://github.com/sl-design-system/components/commit/121bce5f8519644717cc780f33ff3d82178642c4) - Fix missing interactive cell backgrounds for grid row actions by resolving the overlay on each cell, restoring hover feedback and the active and selected row colors.

  Keep activated rows highlighted when the pointer leaves the row by applying the same opaque base background as selected rows, independently of the interactive overlay opacity.

- Updated dependencies [[`c1d1f67`](https://github.com/sl-design-system/components/commit/c1d1f67920b238029af172c262258cf5d0da5658), [`2d22d25`](https://github.com/sl-design-system/components/commit/2d22d2522183f5ad64a011fea4faee6f22d99caa), [`05327d3`](https://github.com/sl-design-system/components/commit/05327d3870c98211d30eb01e6b8d3cb2e7be9769), [`d7f73ee`](https://github.com/sl-design-system/components/commit/d7f73ee60cb1c85667aed63a3484a80a838d9e4c), [`40788ea`](https://github.com/sl-design-system/components/commit/40788eab424ba7ae14d569cf0219d7e1cda7c6e3), [`9d41e31`](https://github.com/sl-design-system/components/commit/9d41e3153731587d3c77bc2416adb6345192b65b), [`196ef77`](https://github.com/sl-design-system/components/commit/196ef77d942f737c1fb432bdc6242dd3e84e51b0)]:
  - @sl-design-system/tool-bar@0.4.3
  - @sl-design-system/data-source@0.4.6
  - @sl-design-system/shared@0.14.2
  - @sl-design-system/checkbox@2.4.3

## 0.8.4

### Patch Changes

- [#3723](https://github.com/sl-design-system/components/pull/3723) [`dc0e426`](https://github.com/sl-design-system/components/commit/dc0e42689c470426303a311eacaa71d3b1a30b15) - Fix grouped selection state when selecting filtered rows or groups and clearing filters.

- Updated dependencies [[`ccab9a2`](https://github.com/sl-design-system/components/commit/ccab9a2576fe970febfa730c690eb71bac12559a), [`b6659cc`](https://github.com/sl-design-system/components/commit/b6659cc21b5bc6810722dad18a7c265a2487b377), [`fb75897`](https://github.com/sl-design-system/components/commit/fb758975c074fd008bd275f95348e525970bb957), [`dc0e426`](https://github.com/sl-design-system/components/commit/dc0e42689c470426303a311eacaa71d3b1a30b15), [`fb75897`](https://github.com/sl-design-system/components/commit/fb758975c074fd008bd275f95348e525970bb957)]:
  - @sl-design-system/toggle-group@1.1.0
  - @sl-design-system/tool-bar@0.4.2
  - @sl-design-system/icon@1.4.6
  - @sl-design-system/data-source@0.4.5
  - @sl-design-system/button@2.3.2

## 0.8.3

### Patch Changes

- [#3692](https://github.com/sl-design-system/components/pull/3692) [`8804103`](https://github.com/sl-design-system/components/commit/88041037c9b7e70c84cfbdb3d3916051945fa186) - Fix custom header renderers in sortable grid columns.

- [#3693](https://github.com/sl-design-system/components/pull/3693) [`c808f17`](https://github.com/sl-design-system/components/commit/c808f176e9ca3c91d113de02639c9d19b6fc073d) - Prevent native draggable content inside grid cells from starting row drag and drop unless the current pointer gesture originated from a drag handle.

- [#3717](https://github.com/sl-design-system/components/pull/3717) [`1568062`](https://github.com/sl-design-system/components/commit/1568062e5c9811ba4dd829a20dfb521057d4b765) - Use the default cursor for non-draggable grid group-header rows.

- Updated dependencies [[`b6c9da6`](https://github.com/sl-design-system/components/commit/b6c9da6d9e940ffcb0757ba272671640a29a2706), [`b6c9da6`](https://github.com/sl-design-system/components/commit/b6c9da6d9e940ffcb0757ba272671640a29a2706), [`f01a4ed`](https://github.com/sl-design-system/components/commit/f01a4ed4cafd0534748a6932a02fee275cb57343)]:
  - @sl-design-system/select@2.4.2
  - @sl-design-system/checkbox@2.4.2
  - @sl-design-system/search-field@1.0.2

## 0.8.2

### Patch Changes

- [#3694](https://github.com/sl-design-system/components/pull/3694) [`9417d4a`](https://github.com/sl-design-system/components/commit/9417d4ab0e2f0a2df800db4be713bc4cb7c299c3) - Fix published imports to resolve built JavaScript and type declarations by default, while preserving local source imports through a custom export condition.

- Updated dependencies [[`9417d4a`](https://github.com/sl-design-system/components/commit/9417d4ab0e2f0a2df800db4be713bc4cb7c299c3)]:
  - @sl-design-system/announcer@0.1.3
  - @sl-design-system/button@2.3.1
  - @sl-design-system/checkbox@2.4.1
  - @sl-design-system/data-source@0.4.4
  - @sl-design-system/ellipsize-text@0.1.2
  - @sl-design-system/icon@1.4.5
  - @sl-design-system/listbox@0.2.3
  - @sl-design-system/scrollbar@0.1.4
  - @sl-design-system/search-field@1.0.1
  - @sl-design-system/select@2.4.1
  - @sl-design-system/shared@0.14.1
  - @sl-design-system/skeleton@1.1.2
  - @sl-design-system/text-field@1.7.2
  - @sl-design-system/toggle-group@1.0.1
  - @sl-design-system/tool-bar@0.4.1
  - @sl-design-system/tooltip@3.0.2

## 0.8.1

### Patch Changes

- [#3571](https://github.com/sl-design-system/components/pull/3571) [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652) - Build the package with tsdown

  The build has moved from esbuild to [tsdown](https://tsdown.dev). The public API is unchanged, but the published layout is different: compiled output now lives in `dist/` instead of the package root, and the package is resolved entirely through `exports`. The `main`, `module` and `types` fields have been dropped, since `exports` already points at both the JavaScript and, alongside it, the type declarations.

  Bundlers and TypeScript setups that understand `exports` (`moduleResolution: bundler`, `node16` or `nodenext`) need no changes.

- [#3592](https://github.com/sl-design-system/components/pull/3592) [`f822368`](https://github.com/sl-design-system/components/commit/f8223686ea9c82e1546c9e90feb0bcd0b6301484) - Fix group headers so custom group headers follow sticky start columns during horizontal scrolling.

- Updated dependencies [[`9686464`](https://github.com/sl-design-system/components/commit/968646423dd9442259d35b025be1d5384204804a), [`8ac4830`](https://github.com/sl-design-system/components/commit/8ac48302219897f50b0dbae07690c588a8380e69), [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652), [`4059835`](https://github.com/sl-design-system/components/commit/405983528dd1437f08ef23ffe095d2da740ba3dd), [`4059835`](https://github.com/sl-design-system/components/commit/405983528dd1437f08ef23ffe095d2da740ba3dd), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`1f40a9f`](https://github.com/sl-design-system/components/commit/1f40a9f5df96aa267ad2a9e4b84560baafda9707), [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652), [`064ad56`](https://github.com/sl-design-system/components/commit/064ad561281faab7e431e6316d32759420ac0042), [`07bc4e5`](https://github.com/sl-design-system/components/commit/07bc4e59839582242bda1dddbea1dda5cd404652), [`f5207d1`](https://github.com/sl-design-system/components/commit/f5207d132805c4a4e6f7253057babb8cc70705c4), [`108c0c7`](https://github.com/sl-design-system/components/commit/108c0c735a95df8659be1417fb463b02ac651fe8), [`67be16c`](https://github.com/sl-design-system/components/commit/67be16cdeb8469ab3d1f492be2c2ea3d9e45eee8)]:
  - @sl-design-system/tool-bar@0.4.0
  - @sl-design-system/announcer@0.1.2
  - @sl-design-system/button@2.3.0
  - @sl-design-system/checkbox@2.4.0
  - @sl-design-system/data-source@0.4.3
  - @sl-design-system/ellipsize-text@0.1.1
  - @sl-design-system/icon@1.4.4
  - @sl-design-system/listbox@0.2.2
  - @sl-design-system/scrollbar@0.1.3
  - @sl-design-system/search-field@1.0.0
  - @sl-design-system/select@2.4.0
  - @sl-design-system/shared@0.14.0
  - @sl-design-system/skeleton@1.1.1
  - @sl-design-system/text-field@1.7.1
  - @sl-design-system/toggle-group@1.0.0
  - @sl-design-system/tooltip@3.0.1

## 0.8.0

### Minor Changes

- [#3560](https://github.com/sl-design-system/components/pull/3560) [`101ff8e`](https://github.com/sl-design-system/components/commit/101ff8ed072142b2fc8259ffec961e50b7a34612) - Improve drag-and-drop behavior for grouped grids.

  - Add support for dragging complete group rows (`tr[part~='group']`) and dropping them to reorder groups.
  - Let users drop rows on a group header to move rows into that group.
  - Add `group-label` to `sl-grid-group-header` so the group checkbox gets a clear `aria-label` (for example, `School A group`).
  - Fix `sl-grid-drop` `position` in `between` mode — was always `'after'`, now correctly `'before'` or `'after'`.
  - Improve drag feedback and refresh timing so reordered rows become visible immediately after drop.

- [#3368](https://github.com/sl-design-system/components/pull/3368) [`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03) - Use the new tooltip implementation

### Patch Changes

- [#3544](https://github.com/sl-design-system/components/pull/3544) [`ac75744`](https://github.com/sl-design-system/components/commit/ac75744df5693d272123778b53bba368992dad2c) - Add missing `aria-label` to `sl-grid-filter` and `sl-grid-group-header`.

- [#3570](https://github.com/sl-design-system/components/pull/3570) [`dcace67`](https://github.com/sl-design-system/components/commit/dcace67b5d3102aee3de52c08e43e978d4567b2c) - Fix grid rows shrinking when hovering ellipsized cell content.

- Updated dependencies [[`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03), [`eb6b814`](https://github.com/sl-design-system/components/commit/eb6b814cc0b4b8dc93c4e0338194761e86bfd713), [`101ff8e`](https://github.com/sl-design-system/components/commit/101ff8ed072142b2fc8259ffec961e50b7a34612), [`05b9cfb`](https://github.com/sl-design-system/components/commit/05b9cfbf3e7149b6258a8f11519425fabeb60c60), [`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03), [`05b9cfb`](https://github.com/sl-design-system/components/commit/05b9cfbf3e7149b6258a8f11519425fabeb60c60), [`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03), [`05b9cfb`](https://github.com/sl-design-system/components/commit/05b9cfbf3e7149b6258a8f11519425fabeb60c60), [`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03), [`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03), [`dd4b09b`](https://github.com/sl-design-system/components/commit/dd4b09bc9f93c61280ffb681e00288630c655f03)]:
  - @sl-design-system/button@2.2.0
  - @sl-design-system/toggle-group@0.1.0
  - @sl-design-system/data-source@0.4.2
  - @sl-design-system/text-field@1.7.0
  - @sl-design-system/shared@0.13.0
  - @sl-design-system/select@2.3.0
  - @sl-design-system/checkbox@2.3.0
  - @sl-design-system/search-field@0.3.0
  - @sl-design-system/ellipsize-text@0.1.0
  - @sl-design-system/tooltip@3.0.0
  - @sl-design-system/tool-bar@0.3.1
  - @sl-design-system/announcer@0.1.1

## 0.7.5

### Patch Changes

- [#3508](https://github.com/sl-design-system/components/pull/3508) [`89f2dc9`](https://github.com/sl-design-system/components/commit/89f2dc9729425ecd5f0bb029aeb476c1f33e3d2f) - Added accessible names to text field and select controls rendered inside editable grid cells. New `formControlColumnLabel` and `formControlLabel` properties can be used to customize the generated label with column and row context, such as `Zip John Doe` or `Status John Doe`, improving screen reader navigation in editable grids.

- [#3525](https://github.com/sl-design-system/components/pull/3525) [`c864af4`](https://github.com/sl-design-system/components/commit/c864af478c373179c7ae662ba8caefbdde9a544c) - Fix horizontal scroll synchronization when keyboard focus moves through sortable grid column headers. The grid now keeps the header and body aligned when the header is scrolled by keyboard navigation.

- Updated dependencies [[`c7efbd2`](https://github.com/sl-design-system/components/commit/c7efbd275e4638d5e94daa5d1a46fba73711f340), [`b061815`](https://github.com/sl-design-system/components/commit/b061815e01985d973dcf93fbde20c9c595095987), [`de31def`](https://github.com/sl-design-system/components/commit/de31defb47c51816aabf8dfa5d53666378f2d07c), [`ab43bd7`](https://github.com/sl-design-system/components/commit/ab43bd715bfb51b1a007bf2acb87e7061ae8ad19), [`b40a00a`](https://github.com/sl-design-system/components/commit/b40a00a7d2987aebe11982476f5dd6f158eab3b1), [`0a4f62e`](https://github.com/sl-design-system/components/commit/0a4f62e454ad02ea56889f73e0a5f35cda488dbc), [`5ac49c3`](https://github.com/sl-design-system/components/commit/5ac49c306cc25d5ae7a334e87fc26736dcade9a7), [`c7efbd2`](https://github.com/sl-design-system/components/commit/c7efbd275e4638d5e94daa5d1a46fba73711f340), [`0dfc899`](https://github.com/sl-design-system/components/commit/0dfc899ea8a7596850cec225ff5c73362e7314ee), [`8e583d9`](https://github.com/sl-design-system/components/commit/8e583d9894ad680f4a7141a9c9b03bd999993d3b), [`289ea43`](https://github.com/sl-design-system/components/commit/289ea4305ee138d52fe9007a6836df013402120e), [`9ca0bc2`](https://github.com/sl-design-system/components/commit/9ca0bc28d6596c061f33205f3422169960c8c180), [`e5ba453`](https://github.com/sl-design-system/components/commit/e5ba453452a216af22326950d0d121d7f0cf3401), [`1dc227b`](https://github.com/sl-design-system/components/commit/1dc227bea30bebf0b912252ea1cf2cc608e76db2)]:
  - @sl-design-system/checkbox@2.2.0
  - @sl-design-system/select@2.2.0
  - @sl-design-system/icon@1.4.3
  - @sl-design-system/shared@0.12.3
  - @sl-design-system/tool-bar@0.3.0
  - @sl-design-system/listbox@0.2.1
  - @sl-design-system/data-source@0.4.1
  - @sl-design-system/button@2.1.2
  - @sl-design-system/toggle-group@0.0.17

## 0.7.4

### Patch Changes

- [#3376](https://github.com/sl-design-system/components/pull/3376) [`54e1beb`](https://github.com/sl-design-system/components/commit/54e1bebbb047dadca5213ce0fcb5049319c1f5e0) - Fixed sticky grid columns becoming transparent when using `row-action="activate"`

- [#3448](https://github.com/sl-design-system/components/pull/3448) [`14ea88b`](https://github.com/sl-design-system/components/commit/14ea88b50c33027cc6b80ad93321b7911d3284f6) - Update `@open-wc/scoped-elements` due to typing fix

  This update fixes the export of the typings, which causes errors due to missing `override` keywords in the components. This is a patch update, as it only contains a fix for the export of the typings and does not introduce any breaking changes.

- [#3379](https://github.com/sl-design-system/components/pull/3379) [`a470889`](https://github.com/sl-design-system/components/commit/a47088978b07ef027090972b93394c6c2ad58b01) - Added a `hide-header-text` property to Grid columns so header text can be visually hidden while remaining available to assistive technologies.

- [#3390](https://github.com/sl-design-system/components/pull/3390) [`b558bd7`](https://github.com/sl-design-system/components/commit/b558bd704911d6bbd090b51c7f98000666b9094f) - Accessibility improvements for row activation and selection:

  - Added `aria-selected` to the active/selected row in activate and single-select modes.
  - The grid now announces row activation and deactivation to screen readers.
  - When you focus an already active row with the keyboard, the grid reannounces it (using `force`).

  **Note:** If you use a button to trigger row activation, you should add `aria-pressed` and `aria-description` to it yourself. The grid does not set these for you. See the `'Activate'` story for an example of how to do this.

- [#3385](https://github.com/sl-design-system/components/pull/3385) [`5210ab7`](https://github.com/sl-design-system/components/commit/5210ab73ef22fed783135a1aa93dc73b32112f3a) - Accessibility improvement: added `aria-expanded` to the toggle group button in the group header.

- Updated dependencies [[`14ea88b`](https://github.com/sl-design-system/components/commit/14ea88b50c33027cc6b80ad93321b7911d3284f6), [`b19dbe7`](https://github.com/sl-design-system/components/commit/b19dbe7d6bffbf3f7e1373f4bcc5693b4352c3ba), [`d968f3e`](https://github.com/sl-design-system/components/commit/d968f3ed2c3601aaed68352feb1147f2ead35499), [`14ea88b`](https://github.com/sl-design-system/components/commit/14ea88b50c33027cc6b80ad93321b7911d3284f6), [`b558bd7`](https://github.com/sl-design-system/components/commit/b558bd704911d6bbd090b51c7f98000666b9094f), [`7f08962`](https://github.com/sl-design-system/components/commit/7f08962d1e7313a87b58729d64c88e283c686e68), [`7d96c3a`](https://github.com/sl-design-system/components/commit/7d96c3aebdc8922f0b031f2ea84aa04c12db2c59), [`d968f3e`](https://github.com/sl-design-system/components/commit/d968f3ed2c3601aaed68352feb1147f2ead35499)]:
  - @sl-design-system/search-field@0.2.6
  - @sl-design-system/toggle-group@0.0.16
  - @sl-design-system/shared@0.12.2
  - @sl-design-system/tool-bar@0.2.5
  - @sl-design-system/select@2.1.5
  - @sl-design-system/ellipsize-text@0.0.4
  - @sl-design-system/text-field@1.6.11
  - @sl-design-system/listbox@0.2.0
  - @sl-design-system/tooltip@2.0.1
  - @sl-design-system/announcer@0.1.0
  - @sl-design-system/button@2.1.1

## 0.7.3

### Patch Changes

- [#3377](https://github.com/sl-design-system/components/pull/3377) [`112ba2f`](https://github.com/sl-design-system/components/commit/112ba2f0c36771746beb9ea55c6ba30753984400) - Fixed Grid row accessibility by rendering `aria-rowindex` as a 1-based value for both data rows and group rows instead of using the internal zero-based virtualizer index

- [#3362](https://github.com/sl-design-system/components/pull/3362) [`32cbeef`](https://github.com/sl-design-system/components/commit/32cbeef88dc3a235f18653a1767c60b2b9fd3e85) - Add a localized, visually hidden label to the drag handle column header so screen readers can announce the column's purpose properly (includes the new `sl.grid.reorder` locale key).

- Updated dependencies [[`5592e42`](https://github.com/sl-design-system/components/commit/5592e4221c4cb279449ec450624d26796ecc5f4a), [`78e7333`](https://github.com/sl-design-system/components/commit/78e733338fd67ef59797b3e02b22907fe0f5c638), [`7163d4e`](https://github.com/sl-design-system/components/commit/7163d4ee4cb47e4db591aceba2e3978f8f31b2c7), [`1480226`](https://github.com/sl-design-system/components/commit/1480226d34dc977bcc40b80878ff6ce28ece301d), [`7163d4e`](https://github.com/sl-design-system/components/commit/7163d4ee4cb47e4db591aceba2e3978f8f31b2c7)]:
  - @sl-design-system/listbox@0.1.7
  - @sl-design-system/button@2.1.0
  - @sl-design-system/shared@0.12.1
  - @sl-design-system/text-field@1.6.10

## 0.7.2

### Patch Changes

- [#3241](https://github.com/sl-design-system/components/pull/3241) [`af5594c`](https://github.com/sl-design-system/components/commit/af5594c2bece0792652e17a7f5088532aacc9411) - Added `overflow: clip` to the grid's table bulk-actions (toolbar) for improved layout and to prevent unwanted scrollbars or overflows.

- Updated dependencies [[`cf96680`](https://github.com/sl-design-system/components/commit/cf966804d9b39e98af54dbd6331c6a269e2da333), [`e19736a`](https://github.com/sl-design-system/components/commit/e19736a4334f6b260c521da7b6f77da485468ddd), [`af5594c`](https://github.com/sl-design-system/components/commit/af5594c2bece0792652e17a7f5088532aacc9411), [`7156788`](https://github.com/sl-design-system/components/commit/71567885f818c1725916456bda135c08a8f7abef), [`5993ed3`](https://github.com/sl-design-system/components/commit/5993ed3c3826cae829b7e67917a0e77399da04eb), [`f7ad9c9`](https://github.com/sl-design-system/components/commit/f7ad9c907f7661a542889c7140e9161774d9dc86), [`53cdac2`](https://github.com/sl-design-system/components/commit/53cdac2ee98ebfe90587479a9c101c1e0d248c5b)]:
  - @sl-design-system/button@2.0.1
  - @sl-design-system/tool-bar@0.2.4
  - @sl-design-system/tooltip@2.0.0
  - @sl-design-system/select@2.1.4
  - @sl-design-system/ellipsize-text@0.0.3
  - @sl-design-system/toggle-group@0.0.15

## 0.7.1

### Patch Changes

- [#3163](https://github.com/sl-design-system/components/pull/3163) [`9562b5c`](https://github.com/sl-design-system/components/commit/9562b5cb6e6c0320c1edc0e660df4a25f8185d78) - Fixed z-index issue which appeared when columns with an avatar were scrolled "underneath" sticky columns

- Updated dependencies [[`50590de`](https://github.com/sl-design-system/components/commit/50590de476ff108cc28b865dbc96e3ca48399538), [`b68dbc8`](https://github.com/sl-design-system/components/commit/b68dbc853697b015be8ab99a89c936dd627a9de4), [`50590de`](https://github.com/sl-design-system/components/commit/50590de476ff108cc28b865dbc96e3ca48399538), [`dd96d1b`](https://github.com/sl-design-system/components/commit/dd96d1b88f030a7b4a81b51d77a8461b5692909c), [`01c7740`](https://github.com/sl-design-system/components/commit/01c7740ba9f15a3cbee3065a798424d783b2c452), [`50590de`](https://github.com/sl-design-system/components/commit/50590de476ff108cc28b865dbc96e3ca48399538), [`f2493fb`](https://github.com/sl-design-system/components/commit/f2493fb09e2f6c31cd84826351078ea324621640), [`0d948ac`](https://github.com/sl-design-system/components/commit/0d948ac198645410455b47037fea89b25117e537)]:
  - @sl-design-system/button@2.0.0
  - @sl-design-system/tooltip@1.4.0
  - @sl-design-system/shared@0.12.0
  - @sl-design-system/select@2.1.3
  - @sl-design-system/data-source@0.4.0
  - @sl-design-system/tool-bar@0.2.3
  - @sl-design-system/checkbox@2.1.10
  - @sl-design-system/search-field@0.2.5
  - @sl-design-system/text-field@1.6.9
  - @sl-design-system/toggle-group@0.0.14

## 0.7.0

### Minor Changes

- [#3087](https://github.com/sl-design-system/components/pull/3087) [`9988030`](https://github.com/sl-design-system/components/commit/998803034373309dd8ada34540d06bfeb9cac783) - Add a new `setData(items: T[])` method to `ArrayListDataSource` for updating the data without losing state. This allows for bulk actions on selected rows in the grid, as shown in the updated selection story.

  This also refactors how we store the collapsed group state in `ListDataSource` by moving it from the group item to a private set of collapsed group ids. This ensures that the collapsed state is preserved even when the group items are updated, which is important for the new `setData` method. The `FetchListDataSource` is also updated to reflect this change in how collapsed state is handled.

### Patch Changes

- [#3018](https://github.com/sl-design-system/components/pull/3018) [`bbeba0e`](https://github.com/sl-design-system/components/commit/bbeba0ede6c4beb883b1a9b945f7874c7e64f9ab) - Fix scopedElements timing issue in columns when used in Angular

  The sort column adds the `<sl-grid-sorter>` element to the scoped elements of the column. It did this in `connectedCallback`, which caused a timing issue in Angular. The fix is to have separate getters and setters for `scopedElements` and make sure the sorter is always part of the scoped elements. Any internal scoped elements should be defined in the `baseScopedElements` getter, which is merged with the user-defined `scopedElements` in the setter. This way, the sorter is always available when the user sets their own scoped elements, and there are no timing issues in Angular.

- Updated dependencies [[`a4a0c23`](https://github.com/sl-design-system/components/commit/a4a0c23a5341a2026c23e6e7fdf05cfdd44dc16c), [`716e305`](https://github.com/sl-design-system/components/commit/716e305a7cc5cbafb5dd97b16c9f70e4320d45e4), [`bd7a08e`](https://github.com/sl-design-system/components/commit/bd7a08e52d65dea1d2b6ff04009afbbc3ab68f0d), [`1eb362d`](https://github.com/sl-design-system/components/commit/1eb362dd94930ce7c1cf028f3cfa7a3eec903ab2), [`716e305`](https://github.com/sl-design-system/components/commit/716e305a7cc5cbafb5dd97b16c9f70e4320d45e4), [`9e361f4`](https://github.com/sl-design-system/components/commit/9e361f40a25242652c3f7878851fbfd2a75c8f3d), [`a4a0c23`](https://github.com/sl-design-system/components/commit/a4a0c23a5341a2026c23e6e7fdf05cfdd44dc16c), [`330e06f`](https://github.com/sl-design-system/components/commit/330e06ff36c7a5c96cf313b60a5013d6307477c7), [`771727b`](https://github.com/sl-design-system/components/commit/771727b4fa8ef952c01f72f9548ba6c74d9cb02d), [`9988030`](https://github.com/sl-design-system/components/commit/998803034373309dd8ada34540d06bfeb9cac783), [`14e1286`](https://github.com/sl-design-system/components/commit/14e12869d8250c9292b15c60e69c99907277302e), [`2f8d8bf`](https://github.com/sl-design-system/components/commit/2f8d8bf32ca6e90eb9d117c1fcc434a59905769c), [`771727b`](https://github.com/sl-design-system/components/commit/771727b4fa8ef952c01f72f9548ba6c74d9cb02d), [`a7ac909`](https://github.com/sl-design-system/components/commit/a7ac90987881881bd0cb916c583e68c785b52622), [`16de6e2`](https://github.com/sl-design-system/components/commit/16de6e28a36896904a0da7e6e72f0e859d5ed351)]:
  - @sl-design-system/button@1.3.4
  - @sl-design-system/tooltip@1.3.2
  - @sl-design-system/search-field@0.2.4
  - @sl-design-system/shared@0.11.0
  - @sl-design-system/tool-bar@0.2.2
  - @sl-design-system/icon@1.4.2
  - @sl-design-system/select@2.1.2
  - @sl-design-system/data-source@0.3.0
  - @sl-design-system/checkbox@2.1.9
  - @sl-design-system/text-field@1.6.8
  - @sl-design-system/toggle-group@0.0.13

## 0.6.6

### Patch Changes

- Updated dependencies [[`e3eb2de`](https://github.com/sl-design-system/components/commit/e3eb2de61e86203aab22cd55bbad4cc058e66a2d), [`00dfe6c`](https://github.com/sl-design-system/components/commit/00dfe6c7dee443324748524b45dd25c4ca39278e)]:
  - @sl-design-system/shared@0.10.0
  - @sl-design-system/select@2.1.1
  - @sl-design-system/button@1.3.3
  - @sl-design-system/checkbox@2.1.8
  - @sl-design-system/data-source@0.2.4
  - @sl-design-system/search-field@0.2.3
  - @sl-design-system/text-field@1.6.7
  - @sl-design-system/toggle-group@0.0.12
  - @sl-design-system/tooltip@1.3.1
  - @sl-design-system/tool-bar@0.2.1

## 0.6.5

### Patch Changes

- [#2867](https://github.com/sl-design-system/components/pull/2867) [`198b92f`](https://github.com/sl-design-system/components/commit/198b92f8ef43283e9809b80e348e03ed45103fe9) - Fixes styling issues in bulk-actions and moves the close button outside the tool-bar in the bulk-actions.

- Updated dependencies [[`73fbd20`](https://github.com/sl-design-system/components/commit/73fbd2021c53a4729d9bbe5dcb697c0449a33a75), [`198b92f`](https://github.com/sl-design-system/components/commit/198b92f8ef43283e9809b80e348e03ed45103fe9)]:
  - @sl-design-system/tool-bar@0.2.0

## 0.6.4

### Patch Changes

- [#2813](https://github.com/sl-design-system/components/pull/2813) [`8ef0b55`](https://github.com/sl-design-system/components/commit/8ef0b553f42a8287bde1b2d5d2e123a3386e13d3) - Improve reliability of selection mode

  When you add an `<sl-grid-selection-column>` to a grid, the selection column automatically enables multiple selection mode on the data source. However, if you then changed the `items` property, the new data source would not have selection enabled. This fixes both cases by having a `selects` property on grid that is kept in sync with the data source. The selection column also sets the `selects` property on the grid.

- Updated dependencies [[`df7af95`](https://github.com/sl-design-system/components/commit/df7af9509ebf675a572267f30cf36e835075b0fe), [`f676dd5`](https://github.com/sl-design-system/components/commit/f676dd52c83ef2f3429d9a393b5ec634fc05bf0e), [`39b286c`](https://github.com/sl-design-system/components/commit/39b286c8937f2f9d8339864d44a1c666e50ec6ea), [`f676dd5`](https://github.com/sl-design-system/components/commit/f676dd52c83ef2f3429d9a393b5ec634fc05bf0e), [`891f599`](https://github.com/sl-design-system/components/commit/891f599ea42ba8c01c08310abe945d20e11f9978), [`d807cb2`](https://github.com/sl-design-system/components/commit/d807cb22702dc5ac1399cf0528f9ceeeb1f09f60), [`ef77be3`](https://github.com/sl-design-system/components/commit/ef77be3c11c6811d2f220c898847bd351c657435)]:
  - @sl-design-system/data-source@0.2.3
  - @sl-design-system/icon@1.4.1
  - @sl-design-system/select@2.1.0
  - @sl-design-system/toggle-group@0.0.11
  - @sl-design-system/search-field@0.2.2
  - @sl-design-system/button@1.3.2
  - @sl-design-system/tool-bar@0.1.2

## 0.6.3

### Patch Changes

- [#2788](https://github.com/sl-design-system/components/pull/2788) [`55e879d`](https://github.com/sl-design-system/components/commit/55e879d6553fe93d5a811754d83edf79a2b18b6c) - Fix changes in the nested bulk actions slot in `<sl-grid>` not propagating to `<sl-tool-bar>`

  The bulk actions `<slot>` is nested in the default slot of `<sl-tool-bar>`. This means that changes to the bulk actions slot are not automatically observed by the tool-bar. To work around this, we explicitly call `refresh()` on the tool-bar when the bulk actions slot changes. `refresh()` will update the mapping of the tool-bar actions.

- Updated dependencies [[`063faff`](https://github.com/sl-design-system/components/commit/063faff05434c2e0dae8176d7ebe5f9b4562492f), [`0a615b1`](https://github.com/sl-design-system/components/commit/0a615b17e65995cf637dec9c2aa17b390bafcb7e), [`063faff`](https://github.com/sl-design-system/components/commit/063faff05434c2e0dae8176d7ebe5f9b4562492f), [`d01fc71`](https://github.com/sl-design-system/components/commit/d01fc710e95210aa7c76b0fd68e849b988840dd9), [`d3fc554`](https://github.com/sl-design-system/components/commit/d3fc554054266612c6000c29a631386dcbc6e946), [`1e7b6f6`](https://github.com/sl-design-system/components/commit/1e7b6f629f79d77576c2cb19d20f8884bb2f30c4), [`2af40f7`](https://github.com/sl-design-system/components/commit/2af40f78d9d0f07f3c15c1d9f7926ceca48f12f9), [`d0c4db2`](https://github.com/sl-design-system/components/commit/d0c4db220c6a5826a0c9e5bc8ab3943884dfcd9c), [`55e879d`](https://github.com/sl-design-system/components/commit/55e879d6553fe93d5a811754d83edf79a2b18b6c)]:
  - @sl-design-system/select@2.0.6
  - @sl-design-system/checkbox@2.1.7
  - @sl-design-system/listbox@0.1.6
  - @sl-design-system/button@1.3.1
  - @sl-design-system/icon@1.4.0
  - @sl-design-system/tool-bar@0.1.1
  - @sl-design-system/shared@0.9.2

## 0.6.2

### Patch Changes

- [#2691](https://github.com/sl-design-system/components/pull/2691) [`c17cd0d`](https://github.com/sl-design-system/components/commit/c17cd0d26d799c134c205fa659a8783580d35750) - Fix transparent background color for sticky columns

- [#2653](https://github.com/sl-design-system/components/pull/2653) [`3fd461e`](https://github.com/sl-design-system/components/commit/3fd461e4cc2d17bdcc2d0b5231e8aa4999b185b7) - Reset the selection state when the data source is replaced

- [#2655](https://github.com/sl-design-system/components/pull/2655) [`8d7163c`](https://github.com/sl-design-system/components/commit/8d7163cd05c3483cbdc2cb907236066ed90b963b) - Fix incorrect icon for drag and drop in a group header row

- Updated dependencies [[`d3b9d45`](https://github.com/sl-design-system/components/commit/d3b9d4512e33dbf10a2aa28efc94a54b93002285), [`9afb9ff`](https://github.com/sl-design-system/components/commit/9afb9fffc65bdeb70e85747ffb3ca6e2fdf14463), [`659a92a`](https://github.com/sl-design-system/components/commit/659a92af4732d339f9830368b1e0e3bd48221714), [`0964af6`](https://github.com/sl-design-system/components/commit/0964af6411a6a6175d4cf104ad2411c7ac71b33a), [`f025c0f`](https://github.com/sl-design-system/components/commit/f025c0f3cbb83b72c80563e9d989402608add193), [`c76f3c8`](https://github.com/sl-design-system/components/commit/c76f3c86cc289be16bdf7ad4ec09baf910d67361), [`8d7163c`](https://github.com/sl-design-system/components/commit/8d7163cd05c3483cbdc2cb907236066ed90b963b), [`61989c4`](https://github.com/sl-design-system/components/commit/61989c46d7592bad8e48e6e29866a87ed222a229), [`9b9a724`](https://github.com/sl-design-system/components/commit/9b9a72437620de637c42ec3884173cf7d25286b5), [`f025c0f`](https://github.com/sl-design-system/components/commit/f025c0f3cbb83b72c80563e9d989402608add193), [`e2543df`](https://github.com/sl-design-system/components/commit/e2543df011b9d65b8e11a07323b3712f52859e0e), [`1603ff3`](https://github.com/sl-design-system/components/commit/1603ff3e291dc95100de65627d26dd45067f86d7), [`f025c0f`](https://github.com/sl-design-system/components/commit/f025c0f3cbb83b72c80563e9d989402608add193)]:
  - @sl-design-system/tooltip@1.3.0
  - @sl-design-system/tool-bar@0.1.0
  - @sl-design-system/shared@0.9.1
  - @sl-design-system/button@1.3.0
  - @sl-design-system/icon@1.3.1
  - @sl-design-system/data-source@0.2.2
  - @sl-design-system/checkbox@2.1.6
  - @sl-design-system/toggle-group@0.0.10

## 0.6.1

### Patch Changes

- [#2481](https://github.com/sl-design-system/components/pull/2481) [`0c4f19b`](https://github.com/sl-design-system/components/commit/0c4f19beb6f66b6cba944c6bc4589252113554fb) - Changed token used for the width of the focusring

- [#2547](https://github.com/sl-design-system/components/pull/2547) [`8f29a45`](https://github.com/sl-design-system/components/commit/8f29a4527d8fbe2bace08e32e31ba93aee0baf68) - Bump patch version of `@open-wc/scoped-elements` peer dependency

- [#2579](https://github.com/sl-design-system/components/pull/2579) [`6c72794`](https://github.com/sl-design-system/components/commit/6c727949b5aef75e1548416f80a7595fbd51e312) - Fix bug where calling `deselectAll()` on the data source did not update the UI

- [#2548](https://github.com/sl-design-system/components/pull/2548) [`5db3329`](https://github.com/sl-design-system/components/commit/5db33293ac0ac53dcb13c607a4df76500eca7141) - Fixed wrong token for bold font-weight

- Updated dependencies [[`0b48907`](https://github.com/sl-design-system/components/commit/0b48907b54289cbfd37266d870a42baba071ba1a), [`0c4f19b`](https://github.com/sl-design-system/components/commit/0c4f19beb6f66b6cba944c6bc4589252113554fb), [`0c4f19b`](https://github.com/sl-design-system/components/commit/0c4f19beb6f66b6cba944c6bc4589252113554fb), [`8f29a45`](https://github.com/sl-design-system/components/commit/8f29a4527d8fbe2bace08e32e31ba93aee0baf68), [`061367b`](https://github.com/sl-design-system/components/commit/061367b5daf905c9fe52a3630d9eaebc4bcb4e80), [`8f29a45`](https://github.com/sl-design-system/components/commit/8f29a4527d8fbe2bace08e32e31ba93aee0baf68), [`0b48907`](https://github.com/sl-design-system/components/commit/0b48907b54289cbfd37266d870a42baba071ba1a), [`17fbc40`](https://github.com/sl-design-system/components/commit/17fbc404a27bada6a5013c84c34a2936de604f16), [`29f38d4`](https://github.com/sl-design-system/components/commit/29f38d4a44003f63e20965ed176dfa9bc16851e7), [`6c72794`](https://github.com/sl-design-system/components/commit/6c727949b5aef75e1548416f80a7595fbd51e312), [`0e2e426`](https://github.com/sl-design-system/components/commit/0e2e426041997a299f3e35bcde499909d62f7ce9), [`17fbc40`](https://github.com/sl-design-system/components/commit/17fbc404a27bada6a5013c84c34a2936de604f16)]:
  - @sl-design-system/select@2.0.5
  - @sl-design-system/button@1.2.5
  - @sl-design-system/text-field@1.6.6
  - @sl-design-system/checkbox@2.1.5
  - @sl-design-system/ellipsize-text@0.0.2
  - @sl-design-system/search-field@0.2.1
  - @sl-design-system/toggle-group@0.0.9
  - @sl-design-system/scrollbar@0.1.2
  - @sl-design-system/skeleton@1.0.1
  - @sl-design-system/tool-bar@0.0.11
  - @sl-design-system/listbox@0.1.4
  - @sl-design-system/shared@0.9.0
  - @sl-design-system/icon@1.3.0
  - @sl-design-system/data-source@0.2.1
  - @sl-design-system/tooltip@1.1.7

## 0.6.0

### Minor Changes

- [#2089](https://github.com/sl-design-system/components/pull/2089) [`5a6de74`](https://github.com/sl-design-system/components/commit/5a6de74b02391e6f625ba54897caa4e20d82a0ab) - This adds a new property `row-action` and removes the `selects` property. Using `row-action="activate"` will now activate the row when clicked, while `row-action="select"` will select the row. The `selects` property is no longer supported.

  You should always have an interactive element inside the row, such as a button or link, to ensure proper accessibility and user experience. Do not rely on just `row-action` for interaction.

### Patch Changes

- [#2094](https://github.com/sl-design-system/components/pull/2094) [`48c7578`](https://github.com/sl-design-system/components/commit/48c7578e932501d4d207f37a41509441e735f595) - Fixes issue where skip links are not visible because they are positioned underneath the grid

- Updated dependencies [[`0fd9ced`](https://github.com/sl-design-system/components/commit/0fd9ced50957e6afee406b2557705fc0ccc886d5)]:
  - @sl-design-system/tool-bar@0.0.10

## 0.5.0

### Minor Changes

- [#2034](https://github.com/sl-design-system/components/pull/2034) [`1072075`](https://github.com/sl-design-system/components/commit/1072075e3f1b5f0bf8b07dc1f89fd39b9f7103d0) - Big improvements:

  - New visual styles throughout all components
  - Refactored to use the new `ListDataSource` class and view model types
  - Removed `SelectionController` since that logic is now part of `ListDataSource`
  - Replaced the `clickable-row` property with `selects`; this new property combines the functionality of `clickable-row` and selection mode into a single property
    - `single-row`: Only one row can be selected at a time, by clicking anywhere on the row.
    - `multiple`: Multiple rows can be selected, but just by clicking on the selection column.
    - `multiple-row`: Multiple rows can be selected by clicking anywhere on the row.
  - Removed the `sl-active-item-change` change event. Use the `sl-selection-change` event in combination with `selects="single-row"` to get the same behavior
  - Fixed removing sort unnecessarily in certain cases
  - Fixed superfluous calls to `dataSource.update()` when the data source was not changed

- [#2064](https://github.com/sl-design-system/components/pull/2064) [`fbc2ba9`](https://github.com/sl-design-system/components/commit/fbc2ba976d9fee2ca5e117f747048ed0b50e1178) - Add `activeRow` property to grid with accompanying event

  This changes adds a new `activeRow` property to the `<sl-grid>` component. This allows users to specify which row should be marked as active. The active row is marked using the `active` DOM part. It is styled similarly to a selected row. In order to enable the ability to activate a row, you need to add the `activatable-row` attribute to the `<sl-grid>` component. When the active row changes, an `sl-grid-active-row-change` event is dispatched.

  You can combine the `activatable-row` feature with `selects="multiple"` feature to allow users to both activate and select a row.

- [#2079](https://github.com/sl-design-system/components/pull/2079) [`7abe33c`](https://github.com/sl-design-system/components/commit/7abe33ca01303febb6185c65782d65a6246c766c) - Refactor row activation to work with keyboard

  This change removes the `activatable-row` property and instead leaves it to the user to set the `activeRow` property on the `sl-grid` component. The examples in Storybook now also use a button with an avatar to activate the row, which is more accessible than using a checkbox. This fixes the issue we had before where we could not find a solution how to make the row activatable with the keyboard, while also keeping the checkbox for selection. Now, the row can be activated with the keyboard by focusing the button and pressing Enter or Space. And at the same time, the checkbox can still be used for selection.

- [#2024](https://github.com/sl-design-system/components/pull/2024) [`a343e29`](https://github.com/sl-design-system/components/commit/a343e298d6b65966e04b3fbfc3598305a29bf1cc) - Grid improvements:

  - Add "Cancel selection" button to the bulk action toolbar
  - Add `column` argument to `GridColumnHeaderRenderer` type
  - Fix missing aria-label on a selection column checkbox
  - Fix styling so a small button does not expand the header row above 48px
  - Fix styling so a row has a height of 40px
  - Fix empty `class` attributes
  - Fix missing `role="columnheader"` on the header cells

- [#1975](https://github.com/sl-design-system/components/pull/1975) [`4a6f8ba`](https://github.com/sl-design-system/components/commit/4a6f8ba02f49e8be7b37028c9b6a558ad91d9664) - Various improvements:
  - Bulk selection actions are now shown in a floating tool-bar instead of replacing the header
  - Filter column uses inline filters instead of popovers
  - Filter column inherits from the sort column
  - Filter column now supports custom filter functions
  - Selection column now supports clicking anywhere inside the cell
  - Sort column uses the new contextual tokens
  - Fixes unregistering filter & sort columns
  - Fixes styling issue with rows scrolling underneath a sticky header
  - Fixes unnecessary updates to data-source, view-model and grid
  - New `waitForGridToRenderData` utility method to be used in tests; available through the `@sl-design-system/grid/utils.js` import

### Patch Changes

- [#2077](https://github.com/sl-design-system/components/pull/2077) [`778e8a1`](https://github.com/sl-design-system/components/commit/778e8a1ae5dc7908e5c000a620b8143883c75a91) - - Adds option to have no skip table links

  - Fixes issue for Safari (an other browsers that don't support native anchor positioning) where to "Skip to start of table" link was positioned incorrectly

- [#2072](https://github.com/sl-design-system/components/pull/2072) [`77b348d`](https://github.com/sl-design-system/components/commit/77b348d19a4869f9242d8ea1c70d32d1e6d04212) - Fix regression with basic drag and drop of rows within grid

- [#2036](https://github.com/sl-design-system/components/pull/2036) [`b411a41`](https://github.com/sl-design-system/components/commit/b411a415b496b0ca15677b58ca41c7d770833b6e) - Improved translations by using `id` to prevent unnecessary overwriting, which will also help with adding translations in more languages in the future.

- [#2081](https://github.com/sl-design-system/components/pull/2081) [`604dc17`](https://github.com/sl-design-system/components/commit/604dc17be38f77fa099ffc890fcbe8f3768755a6) - Various styling improvements to bulk actions

- Updated dependencies [[`d212503`](https://github.com/sl-design-system/components/commit/d21250333818c229635688c01a139b57ccd5ec86), [`604dc17`](https://github.com/sl-design-system/components/commit/604dc17be38f77fa099ffc890fcbe8f3768755a6), [`77b348d`](https://github.com/sl-design-system/components/commit/77b348d19a4869f9242d8ea1c70d32d1e6d04212), [`4943f52`](https://github.com/sl-design-system/components/commit/4943f5217ec0d2ba4a1902c2841daa729b6426bd), [`4a6f8ba`](https://github.com/sl-design-system/components/commit/4a6f8ba02f49e8be7b37028c9b6a558ad91d9664), [`4a6f8ba`](https://github.com/sl-design-system/components/commit/4a6f8ba02f49e8be7b37028c9b6a558ad91d9664), [`4a6f8ba`](https://github.com/sl-design-system/components/commit/4a6f8ba02f49e8be7b37028c9b6a558ad91d9664), [`1072075`](https://github.com/sl-design-system/components/commit/1072075e3f1b5f0bf8b07dc1f89fd39b9f7103d0), [`4a6f8ba`](https://github.com/sl-design-system/components/commit/4a6f8ba02f49e8be7b37028c9b6a558ad91d9664), [`4a6f8ba`](https://github.com/sl-design-system/components/commit/4a6f8ba02f49e8be7b37028c9b6a558ad91d9664), [`b411a41`](https://github.com/sl-design-system/components/commit/b411a415b496b0ca15677b58ca41c7d770833b6e), [`1072075`](https://github.com/sl-design-system/components/commit/1072075e3f1b5f0bf8b07dc1f89fd39b9f7103d0), [`4a6f8ba`](https://github.com/sl-design-system/components/commit/4a6f8ba02f49e8be7b37028c9b6a558ad91d9664), [`1072075`](https://github.com/sl-design-system/components/commit/1072075e3f1b5f0bf8b07dc1f89fd39b9f7103d0), [`a343e29`](https://github.com/sl-design-system/components/commit/a343e298d6b65966e04b3fbfc3598305a29bf1cc), [`094e4c7`](https://github.com/sl-design-system/components/commit/094e4c7d9e975e7e7a2d28e80d1c6980786492da)]:
  - @sl-design-system/tooltip@1.1.5
  - @sl-design-system/tool-bar@0.0.9
  - @sl-design-system/data-source@0.2.0
  - @sl-design-system/select@2.0.4
  - @sl-design-system/search-field@0.2.0
  - @sl-design-system/shared@0.8.0
  - @sl-design-system/checkbox@2.1.4
  - @sl-design-system/text-field@1.6.4
  - @sl-design-system/listbox@0.1.3
  - @sl-design-system/button@1.2.4
  - @sl-design-system/toggle-group@0.0.8

## 0.4.0

### Minor Changes

- [#1957](https://github.com/sl-design-system/components/pull/1957) [`8a08521`](https://github.com/sl-design-system/components/commit/8a08521ce3396630669fbc0c888e4a4d96aeaee5) - Minor improvements to filtering:
  - Use the `originalItems` on `ListDataSource` to determine the filter options
  - Add a new `getDisplayValue` method in `GridColumn` that can be overridden to customize the display value
  - Add a new `labelPath` property to `<sl-grid-filter-column>` to specify the label for the display value

### Patch Changes

- [#1963](https://github.com/sl-design-system/components/pull/1963) [`0a45fb2`](https://github.com/sl-design-system/components/commit/0a45fb23105fce305650c96c5962afe0bb10b930) - Add `selected` attribute to `SelectionController` that returns the number of selected items

- [#1965](https://github.com/sl-design-system/components/pull/1965) [`cae9352`](https://github.com/sl-design-system/components/commit/cae9352f9d9fef34ef29fec1a475d0e4225d69e3) - Fix bug where adding/removing columns to the grid would not update the scrollbar

- [#1966](https://github.com/sl-design-system/components/pull/1966) [`9e5b45f`](https://github.com/sl-design-system/components/commit/9e5b45f1e7d62028b977a42827e79cc894260f2b) - Fix colors on hover/active clickable grid rows

- [#1954](https://github.com/sl-design-system/components/pull/1954) [`9fbfdac`](https://github.com/sl-design-system/components/commit/9fbfdac76b8b5d151f8d71af493e20c3c87ae459) - Fix "No path set" displayed value for empty columns

- Updated dependencies [[`0a45fb2`](https://github.com/sl-design-system/components/commit/0a45fb23105fce305650c96c5962afe0bb10b930), [`cae9352`](https://github.com/sl-design-system/components/commit/cae9352f9d9fef34ef29fec1a475d0e4225d69e3), [`8a08521`](https://github.com/sl-design-system/components/commit/8a08521ce3396630669fbc0c888e4a4d96aeaee5), [`f09f025`](https://github.com/sl-design-system/components/commit/f09f0259b4c0fb0a139974431b8a4bad7d9df6c8)]:
  - @sl-design-system/shared@0.7.1
  - @sl-design-system/scrollbar@0.1.1
  - @sl-design-system/data-source@0.1.3
  - @sl-design-system/icon@1.2.0

## 0.3.4

### Patch Changes

- [#1926](https://github.com/sl-design-system/components/pull/1926) [`3766da5`](https://github.com/sl-design-system/components/commit/3766da571ddde0baea8daf63bd0d18a94b333a9d) - Adds the `filter-label` option to `sl-grid-filter-column` in order to control what is shown in the heading of the filter popover.

- [#1905](https://github.com/sl-design-system/components/pull/1905) [`cfcd262`](https://github.com/sl-design-system/components/commit/cfcd262dd65859170196af041f1f6bdceefaf4f5) - Improved styling of filter popovers

- Updated dependencies [[`ab33cc8`](https://github.com/sl-design-system/components/commit/ab33cc86cc01480fb20206be689f9bbdb62bf0ad), [`f4e2875`](https://github.com/sl-design-system/components/commit/f4e2875883fd0b8501fa346c17e775a317b85926), [`cfcd262`](https://github.com/sl-design-system/components/commit/cfcd262dd65859170196af041f1f6bdceefaf4f5), [`cfcd262`](https://github.com/sl-design-system/components/commit/cfcd262dd65859170196af041f1f6bdceefaf4f5)]:
  - @sl-design-system/shared@0.7.0
  - @sl-design-system/data-source@0.1.2
  - @sl-design-system/popover@1.2.2
  - @sl-design-system/checkbox@2.1.3
  - @sl-design-system/select@2.0.3
  - @sl-design-system/text-field@1.6.3

## 0.3.3

### Patch Changes

- [#1866](https://github.com/sl-design-system/components/pull/1866) [`fe3c562`](https://github.com/sl-design-system/components/commit/fe3c562d4e18ab93e9209aaab1a604774cfba5fb) - Replace generic `unknown` type with `any` to be more forgiving

- Updated dependencies [[`fa0b85d`](https://github.com/sl-design-system/components/commit/fa0b85d46c08018cd43de432c3a9705e7aede2c8), [`1d5a785`](https://github.com/sl-design-system/components/commit/1d5a785b38bc6243f7ab05205669e970a1355324), [`eaca9d2`](https://github.com/sl-design-system/components/commit/eaca9d24a6086d7a60dc5efc5332f16e80485d36), [`2eb8a85`](https://github.com/sl-design-system/components/commit/2eb8a857761c43c5be1ba06c5dc4a82a0c6c7151), [`fe3c562`](https://github.com/sl-design-system/components/commit/fe3c562d4e18ab93e9209aaab1a604774cfba5fb)]:
  - @sl-design-system/shared@0.6.0
  - @sl-design-system/select@2.0.2
  - @sl-design-system/checkbox@2.1.2
  - @sl-design-system/data-source@0.1.1
  - @sl-design-system/popover@1.2.1
  - @sl-design-system/text-field@1.6.2

## 0.3.2

### Patch Changes

- [#1842](https://github.com/sl-design-system/components/pull/1842) [`b5c43d4`](https://github.com/sl-design-system/components/commit/b5c43d44a7d0ecebd9e72cdebd3a5c6ce56d2a70) - Fixed link colours, both for the skip table link and for links in the table

- Updated dependencies [[`4db6380`](https://github.com/sl-design-system/components/commit/4db63809185726e6ec40b4c15a2e927a009d472f), [`0251830`](https://github.com/sl-design-system/components/commit/025183019319ffe77e665224c2e545a4a67e8c8b), [`94ec687`](https://github.com/sl-design-system/components/commit/94ec687d8d37f12dd569c902dd777b965ae3a029), [`b37b9a2`](https://github.com/sl-design-system/components/commit/b37b9a26dd9b0b0fe2f412a08803e75168cc4f1c)]:
  - @sl-design-system/checkbox@2.1.1
  - @sl-design-system/select@2.0.1
  - @sl-design-system/text-field@1.6.1

## 0.3.1

### Patch Changes

- [#1831](https://github.com/sl-design-system/components/pull/1831) [`242c6d0`](https://github.com/sl-design-system/components/commit/242c6d0cd7cb277b1dfbe29eae8f7c9cac7f211a) - Fix transparent backgrounds due to obsolete tokens

## 0.3.0

### Minor Changes

- [#1791](https://github.com/sl-design-system/components/pull/1791) [`133b883`](https://github.com/sl-design-system/components/commit/133b883234d911dabe37bd3c8acef26afea20fe9) - Replace `--sl-size-borderWidth-subtle` with `--sl-size-borderWidth-default`

- [#1653](https://github.com/sl-design-system/components/pull/1653) [`f15d75c`](https://github.com/sl-design-system/components/commit/f15d75c6c3765b797f0bed57c5d1f2855cab4f7e) - Improve horizontal scrolling experience:

  - Add shadows to the left and right of the grid when it is scrollable
  - Add the new `<sl-scrollbar>` when the grid is horizontally scrollable
  - Make sure the scrollbar is always visible (sticky at the bottom of the grid)
  - Position the scrollbar relative to the sticky columns
  - Add ability to use sticky columns at the end of the grid

- [#1664](https://github.com/sl-design-system/components/pull/1664) [`849b154`](https://github.com/sl-design-system/components/commit/849b1544bcc7cc60de1eb37ec282f2e467efc7eb) - Use `--sl-size-borderWidth-subtle` instead of the old "default" token

- [#1607](https://github.com/sl-design-system/components/pull/1607) [`e184512`](https://github.com/sl-design-system/components/commit/e1845127a49819b7ab8d5a0a6a246576195cbe81) - Refactor styling to use the new contextual tokens

- [#1794](https://github.com/sl-design-system/components/pull/1794) [`e0b5ae4`](https://github.com/sl-design-system/components/commit/e0b5ae44fd61afd603927522fc8024c6ae7829bb) - Replace `<sl-select-option>` with `<sl-option>`

- [#1713](https://github.com/sl-design-system/components/pull/1713) [`01abf58`](https://github.com/sl-design-system/components/commit/01abf5833d364a76dbdf4e0df0587d0fbec3848e) - Refactor styling to use new contextual tokens

### Patch Changes

- [#1624](https://github.com/sl-design-system/components/pull/1624) [`cab0938`](https://github.com/sl-design-system/components/commit/cab093898b324073801945fc3771eec2014d6652) - Refactor `getValueByPath` and related functions to properly infer type

- [#1680](https://github.com/sl-design-system/components/pull/1680) [`6076acd`](https://github.com/sl-design-system/components/commit/6076acd410b435f7c9d041f296040c4f2221c0a5) - Fix timing bug where the column width was never calculated

- [#1817](https://github.com/sl-design-system/components/pull/1817) [`ac0da6a`](https://github.com/sl-design-system/components/commit/ac0da6a50899a937176a1c53a4fc59eb65aa0df7) - Style fixes to align with new tokens

- [#1609](https://github.com/sl-design-system/components/pull/1609) [`515e2fb`](https://github.com/sl-design-system/components/commit/515e2fbbda7ecee92392b8ddf9f98c335fe32cf6) - Added tokens for grid

- [#1616](https://github.com/sl-design-system/components/pull/1616) [`b1e3b74`](https://github.com/sl-design-system/components/commit/b1e3b741e78400e3755ddaa0c5c4fdeed2e3f960) - Improved accessibilty of the table;

  - Added aria-rowindex and aria-rowcount;
  - Improved keyboardnavigation, including skip table links
  - Changed the way selecting works; active row by clicking on the entire row and selecting a row by checking the checkbox

- [#1693](https://github.com/sl-design-system/components/pull/1693) [`4e57f9c`](https://github.com/sl-design-system/components/commit/4e57f9c60835a07db45f74fde73a3bf13b6abe51) - Fix incorrect type import using absolute path

- [#1695](https://github.com/sl-design-system/components/pull/1695) [`88a3ffa`](https://github.com/sl-design-system/components/commit/88a3ffa9901e3efc886ab3979662b2a8194dc924) - Fixed the positioning of the skip table links when the table was near and edge of the viewport, causing the link to render outside the viewport.

- [#1788](https://github.com/sl-design-system/components/pull/1788) [`8ee707a`](https://github.com/sl-design-system/components/commit/8ee707ad3baf733ee37f5734395db6ab2369ab27) - Fix bug where a path with an empty string value renders as "No path set"

- [#1676](https://github.com/sl-design-system/components/pull/1676) [`1b9463f`](https://github.com/sl-design-system/components/commit/1b9463fd91d5e3d99918868fbbd231b425a2a16d) - Fix custom sorting to make it working with `path` on the `sl-grid-sort-column`.

- [#1550](https://github.com/sl-design-system/components/pull/1550) [`ac23d84`](https://github.com/sl-design-system/components/commit/ac23d848177945256fd34f94045361485a79e80d) - Changed the way selection works; there are now 2 distinct functionalities; selecting one or more rows with checkboxes, for bulk actions for example and clicking and highlighting an entire row as a way of selecting it for a detailed view for example

- [#1693](https://github.com/sl-design-system/components/pull/1693) [`4e57f9c`](https://github.com/sl-design-system/components/commit/4e57f9c60835a07db45f74fde73a3bf13b6abe51) - Refactor existing data sources into list specific datasources, clearing
  the way to add `TreeDataSource` in the `@sl-design-system/tree` package.

  - The base `DataSource` class has support for sorting and filtering
  - Grouping and pagination has been moved to the `ListDataSource` class
  - `ArrayDataSource` and `FetchDataSource` have been renamed to `ArrayListDataSource` and `FetchListDataSource` respectively

- [#1642](https://github.com/sl-design-system/components/pull/1642) [`cef2371`](https://github.com/sl-design-system/components/commit/cef2371d5868439edbba8156bf38c167b72f0f39) - Replace `--sl-color-text-default` with `--sl-color-text-plain`

- Updated dependencies [[`6309452`](https://github.com/sl-design-system/components/commit/63094521a7b262bd80c1a9a377086093d2844a8d), [`94e2a7b`](https://github.com/sl-design-system/components/commit/94e2a7bf1ccaaa9d547654603554cc6bdfdf66fb), [`4e57f9c`](https://github.com/sl-design-system/components/commit/4e57f9c60835a07db45f74fde73a3bf13b6abe51), [`cab0938`](https://github.com/sl-design-system/components/commit/cab093898b324073801945fc3771eec2014d6652), [`e0b5ae4`](https://github.com/sl-design-system/components/commit/e0b5ae44fd61afd603927522fc8024c6ae7829bb), [`133b883`](https://github.com/sl-design-system/components/commit/133b883234d911dabe37bd3c8acef26afea20fe9), [`1a9604e`](https://github.com/sl-design-system/components/commit/1a9604e1fc70a6382a3545dafee527d7d674179d), [`7a62e08`](https://github.com/sl-design-system/components/commit/7a62e08afbcd5768277164a8075939c3d8c17667), [`de95129`](https://github.com/sl-design-system/components/commit/de951293157d273600e9f5bd97dd25cb21ce6d69), [`e0b5ae4`](https://github.com/sl-design-system/components/commit/e0b5ae44fd61afd603927522fc8024c6ae7829bb), [`40cc538`](https://github.com/sl-design-system/components/commit/40cc538648e6ed5ac453fbe708bae8761caaab5e), [`c4a93fb`](https://github.com/sl-design-system/components/commit/c4a93fba6f40b8e843a169117dfdd331a5d9d6e6), [`ac0da6a`](https://github.com/sl-design-system/components/commit/ac0da6a50899a937176a1c53a4fc59eb65aa0df7), [`849b154`](https://github.com/sl-design-system/components/commit/849b1544bcc7cc60de1eb37ec282f2e467efc7eb), [`c19862e`](https://github.com/sl-design-system/components/commit/c19862e56455c3d8e27a9afc33bf684f89b04b75), [`94e2a7b`](https://github.com/sl-design-system/components/commit/94e2a7bf1ccaaa9d547654603554cc6bdfdf66fb), [`4e80437`](https://github.com/sl-design-system/components/commit/4e804374c3a02e88b04e4c1df662967740461f7c), [`bbcb7f7`](https://github.com/sl-design-system/components/commit/bbcb7f7cd48e22fa1e61f24ba645a4131b0c75ee), [`8b16a0f`](https://github.com/sl-design-system/components/commit/8b16a0fe9f7fbbbb76f92d112d94bf4c5e1d0995), [`b413dae`](https://github.com/sl-design-system/components/commit/b413dae4961f8b1a4ee8e45ab9a421af455ffc51), [`1b9463f`](https://github.com/sl-design-system/components/commit/1b9463fd91d5e3d99918868fbbd231b425a2a16d), [`a62dee4`](https://github.com/sl-design-system/components/commit/a62dee4a381450cca44c647a54d850290e5b0f11), [`b1e3b74`](https://github.com/sl-design-system/components/commit/b1e3b741e78400e3755ddaa0c5c4fdeed2e3f960), [`f15d75c`](https://github.com/sl-design-system/components/commit/f15d75c6c3765b797f0bed57c5d1f2855cab4f7e), [`dd63dd8`](https://github.com/sl-design-system/components/commit/dd63dd88f83f81316dd133b2eb9383454dae0b2f), [`e0b5ae4`](https://github.com/sl-design-system/components/commit/e0b5ae44fd61afd603927522fc8024c6ae7829bb), [`94e2a7b`](https://github.com/sl-design-system/components/commit/94e2a7bf1ccaaa9d547654603554cc6bdfdf66fb), [`4e57f9c`](https://github.com/sl-design-system/components/commit/4e57f9c60835a07db45f74fde73a3bf13b6abe51), [`01abf58`](https://github.com/sl-design-system/components/commit/01abf5833d364a76dbdf4e0df0587d0fbec3848e), [`4e57f9c`](https://github.com/sl-design-system/components/commit/4e57f9c60835a07db45f74fde73a3bf13b6abe51), [`cab0938`](https://github.com/sl-design-system/components/commit/cab093898b324073801945fc3771eec2014d6652), [`7e8a441`](https://github.com/sl-design-system/components/commit/7e8a441b053715b896bb7ef775d4a24a93a5a9dd), [`dd63dd8`](https://github.com/sl-design-system/components/commit/dd63dd88f83f81316dd133b2eb9383454dae0b2f)]:
  - @sl-design-system/shared@0.5.0
  - @sl-design-system/text-field@1.6.0
  - @sl-design-system/select@2.0.0
  - @sl-design-system/checkbox@2.1.0
  - @sl-design-system/data-source@0.1.0
  - @sl-design-system/popover@1.2.0
  - @sl-design-system/icon@1.1.0
  - @sl-design-system/scrollbar@0.1.0

## 0.2.0

### Minor Changes

- [#1575](https://github.com/sl-design-system/components/pull/1575) [`ebe4c8a`](https://github.com/sl-design-system/components/commit/ebe4c8a32e85b753e2aa752a13b2dc23616bf1a9) - Migrate `DataSource` and `ArrayDataSource` to dedicated `@sl-design-system/data-source` package.

  Since these are only used in the grid component, and that component is still in draft, migrating
  this code into its own package is not considered a breaking change.

### Patch Changes

- [#1567](https://github.com/sl-design-system/components/pull/1567) [`f8c6b86`](https://github.com/sl-design-system/components/commit/f8c6b8609ed138033cb76a475a9301c1a523a85a) - Add `ellipsizeText` property to grid and column

  When set on either `<sl-grid>` or `<sl-grid-column>` (or any of their variants), the `ellipsizeText` property
  will render the table data using the `<sl-ellipsize-text>` component, which truncates text with an ellipsis when it
  overflows its container. This is useful for tables with long text that would otherwise cause row height to grow.
  The component also automatically adds a tooltip to the truncated text so that it can still be viewed.

- [#1575](https://github.com/sl-design-system/components/pull/1575) [`ebe4c8a`](https://github.com/sl-design-system/components/commit/ebe4c8a32e85b753e2aa752a13b2dc23616bf1a9) - Automatically render an `<sl-skeleton>` component in each `<td>` element

  When an item to be rendered equals `FetchDataSourcePlaceholder`, the column will render a
  skeleton component instead of the item itself. This will help users understand that the
  data is being fetched and will be displayed soon.

  You have the option to customize the skeleton component by passing custom `renderer` function
  to the column component. See Storybook for an example.

  You will automatically get this behavior if you use the `FetchDataSource` (from the
  `@sl-design-system/data-source` package) with the grid.

- Updated dependencies [[`33fd543`](https://github.com/sl-design-system/components/commit/33fd5432f1499051071662aaca9974c212304bc6), [`4714b36`](https://github.com/sl-design-system/components/commit/4714b36f1387d4d1731a310b621caf5a33be105b), [`ebe4c8a`](https://github.com/sl-design-system/components/commit/ebe4c8a32e85b753e2aa752a13b2dc23616bf1a9), [`ebe4c8a`](https://github.com/sl-design-system/components/commit/ebe4c8a32e85b753e2aa752a13b2dc23616bf1a9), [`4714b36`](https://github.com/sl-design-system/components/commit/4714b36f1387d4d1731a310b621caf5a33be105b), [`33fd543`](https://github.com/sl-design-system/components/commit/33fd5432f1499051071662aaca9974c212304bc6), [`f8c6b86`](https://github.com/sl-design-system/components/commit/f8c6b8609ed138033cb76a475a9301c1a523a85a)]:
  - @sl-design-system/text-field@1.5.0
  - @sl-design-system/shared@0.4.0
  - @sl-design-system/data-source@0.0.1
  - @sl-design-system/checkbox@2.0.1
  - @sl-design-system/ellipsize-text@0.0.1
  - @sl-design-system/popover@1.1.1
  - @sl-design-system/select@1.1.2

## 0.1.15

### Patch Changes

- [#1547](https://github.com/sl-design-system/components/pull/1547) [`89e8cbc`](https://github.com/sl-design-system/components/commit/89e8cbceeb1b2a9e1f498a26e251a956e04bb246) - Fix error in code when flattening column groups

## 0.1.14

### Patch Changes

- [#1523](https://github.com/sl-design-system/components/pull/1523) [`31e3c16`](https://github.com/sl-design-system/components/commit/31e3c16b49056e2a90764ebd9e05d02bf0ccfb44) - Fix bug where reordering columns could cause events from the parent grid to no longer be received

- [#1523](https://github.com/sl-design-system/components/pull/1523) [`31e3c16`](https://github.com/sl-design-system/components/commit/31e3c16b49056e2a90764ebd9e05d02bf0ccfb44) - Fix a bug where reordering filter columns wouldn't always update the checkbox group inside the filter popover

- Updated dependencies [[`21302c2`](https://github.com/sl-design-system/components/commit/21302c28065512f1c89ffde17dbc3241a2306d5d), [`21302c2`](https://github.com/sl-design-system/components/commit/21302c28065512f1c89ffde17dbc3241a2306d5d), [`21302c2`](https://github.com/sl-design-system/components/commit/21302c28065512f1c89ffde17dbc3241a2306d5d), [`d79c397`](https://github.com/sl-design-system/components/commit/d79c3977b15cf55c8a83db94fc4ab98a1fe7e328), [`21302c2`](https://github.com/sl-design-system/components/commit/21302c28065512f1c89ffde17dbc3241a2306d5d)]:
  - @sl-design-system/shared@0.3.2
  - @sl-design-system/text-field@1.4.0
  - @sl-design-system/select@1.1.1

## 0.1.13

### Patch Changes

- Updated dependencies [[`e3597ad`](https://github.com/sl-design-system/components/commit/e3597adca3a2b98f1507af55b7fb3748d9c29ffb), [`07b4c26`](https://github.com/sl-design-system/components/commit/07b4c2697c0a8221f808927b0c52f4a0c46567e9), [`5679f25`](https://github.com/sl-design-system/components/commit/5679f25338d5d5e356c6d5c0052bb7bf4a066f50), [`c8b9c89`](https://github.com/sl-design-system/components/commit/c8b9c89a367066ab241348c9f93e6e087ec796ea), [`ff1618c`](https://github.com/sl-design-system/components/commit/ff1618cdfa4d0060465d993f656345ba1044f88c), [`96c5ade`](https://github.com/sl-design-system/components/commit/96c5ade1562ca5faf936ce59f13a2fb84abeac56)]:
  - @sl-design-system/icon@1.0.2
  - @sl-design-system/checkbox@2.0.0
  - @sl-design-system/popover@1.1.0
  - @sl-design-system/select@1.1.0
  - @sl-design-system/shared@0.3.0
  - @sl-design-system/text-field@1.3.5

## 0.1.12

### Patch Changes

- Updated dependencies [[`6ab0c88`](https://github.com/sl-design-system/components/commit/6ab0c88a6fa49d3ea14cd42739458f98ce01e4cb), [`ac092e1`](https://github.com/sl-design-system/components/commit/ac092e16d29d3a0e404f2a05dbc35a7774e7fd7e), [`c4012af`](https://github.com/sl-design-system/components/commit/c4012af75faaec57e3a1dc5d7f2e8205ce1d3805), [`c4012af`](https://github.com/sl-design-system/components/commit/c4012af75faaec57e3a1dc5d7f2e8205ce1d3805), [`c4012af`](https://github.com/sl-design-system/components/commit/c4012af75faaec57e3a1dc5d7f2e8205ce1d3805), [`a3da76c`](https://github.com/sl-design-system/components/commit/a3da76c7df521c2241b565dc22025715f1231e9c), [`405689c`](https://github.com/sl-design-system/components/commit/405689ce9230d69cb5e839ef7b4d3444c1ad4a39), [`6ab0c88`](https://github.com/sl-design-system/components/commit/6ab0c88a6fa49d3ea14cd42739458f98ce01e4cb), [`ac092e1`](https://github.com/sl-design-system/components/commit/ac092e16d29d3a0e404f2a05dbc35a7774e7fd7e)]:
  - @sl-design-system/text-field@1.0.0
  - @sl-design-system/checkbox@1.0.0
  - @sl-design-system/select@1.0.0
  - @sl-design-system/icon@1.0.0
  - @sl-design-system/popover@1.0.0

## 0.1.11

### Patch Changes

- Updated dependencies [[`27ad98d`](https://github.com/sl-design-system/components/commit/27ad98dc8add269600afc90d59c07d768989928d), [`59a41aa`](https://github.com/sl-design-system/components/commit/59a41aa4b6530d5002e6e45313249e4abe7dac3b), [`1a25611`](https://github.com/sl-design-system/components/commit/1a25611d2727aefb2d3535c303714cff49def731)]:
  - @sl-design-system/text-field@0.1.25
  - @sl-design-system/popover@0.1.12
  - @sl-design-system/shared@0.2.11
  - @sl-design-system/select@0.0.28
  - @sl-design-system/checkbox@0.0.29

## 0.1.10

### Patch Changes

- Updated dependencies [[`244d50f`](https://github.com/sl-design-system/components/commit/244d50f46ee4c87aab26e167c8ca5b200c1d30c2)]:
  - @sl-design-system/text-field@0.1.24

## 0.1.9

### Patch Changes

- [#1116](https://github.com/sl-design-system/components/pull/1116) [`3295fa8`](https://github.com/sl-design-system/components/commit/3295fa8a92a7b0284a422232884f5fef77aa8537) - Various improvements and bug fixes:
  - Add missing select dependency
  - Fix issue with filter column not working with zero `0`
  - Fix drag & drop in combination with grouping
  - Add more stories with groupby combinations
  - Add hack to remove the "extra padding" at bottom of the body when using groups
  - Remove custom icons that are already part of the theme
  - Fix rendering of selection header when first column is a drag handle
  - Add ability to slot custom content in the group header (with example story)
  - Fix filter & sorter `change-in-update` Lit warning
  - Fix broken filter due to event naming regression
  - Refactor `groupBy` functionality to a single API in dataSource; previously you could also set group by using the `items-group-by` attribute/property, leading to unnecessary complexity
- Updated dependencies [[`3295fa8`](https://github.com/sl-design-system/components/commit/3295fa8a92a7b0284a422232884f5fef77aa8537), [`3295fa8`](https://github.com/sl-design-system/components/commit/3295fa8a92a7b0284a422232884f5fef77aa8537), [`3295fa8`](https://github.com/sl-design-system/components/commit/3295fa8a92a7b0284a422232884f5fef77aa8537)]:
  - @sl-design-system/shared@0.2.10
  - @sl-design-system/icon@0.0.10
  - @sl-design-system/checkbox@0.0.28
  - @sl-design-system/popover@0.1.11
  - @sl-design-system/select@0.0.27
  - @sl-design-system/text-field@0.1.23

## 0.1.8

### Patch Changes

- [#1110](https://github.com/sl-design-system/components/pull/1110) [`d22722e`](https://github.com/sl-design-system/components/commit/d22722e6792c19c76d0fb6ec476fac1ff241d52b) - Fix filter being reset after selection

- Updated dependencies [[`d22722e`](https://github.com/sl-design-system/components/commit/d22722e6792c19c76d0fb6ec476fac1ff241d52b)]:
  - @sl-design-system/shared@0.2.9
  - @sl-design-system/checkbox@0.0.27
  - @sl-design-system/popover@0.1.10
  - @sl-design-system/text-field@0.1.22

## 0.1.7

### Patch Changes

- [#1084](https://github.com/sl-design-system/components/pull/1084) [`a323fde`](https://github.com/sl-design-system/components/commit/a323fdea3595304caac520fa05c111d015f7d5fd) - Fix incorrect filter event names

## 0.1.6

### Patch Changes

- [#1081](https://github.com/sl-design-system/components/pull/1081) [`8da4a25`](https://github.com/sl-design-system/components/commit/8da4a251ccc588987850738e52c5b94ddd554a51) - Revert breaking event naming changes from #1061

- Updated dependencies [[`090c7b0`](https://github.com/sl-design-system/components/commit/090c7b039c8a7cadbdfbed0563764445d792c3da), [`090c7b0`](https://github.com/sl-design-system/components/commit/090c7b039c8a7cadbdfbed0563764445d792c3da), [`0d641dc`](https://github.com/sl-design-system/components/commit/0d641dcaa3a288111c3c6bf4862d3f6bed5a2cc3)]:
  - @sl-design-system/shared@0.2.8
  - @sl-design-system/popover@0.1.9
  - @sl-design-system/checkbox@0.0.26
  - @sl-design-system/text-field@0.1.21

## 0.1.5

### Patch Changes

- Updated dependencies [[`38b0ca4`](https://github.com/sl-design-system/components/commit/38b0ca4d72014605418639b69410863eb8e231ad)]:
  - @sl-design-system/shared@0.2.7
  - @sl-design-system/checkbox@0.0.25
  - @sl-design-system/popover@0.1.8
  - @sl-design-system/text-field@0.1.20

## 0.1.4

### Patch Changes

- [#1056](https://github.com/sl-design-system/components/pull/1056) [`51a32d1`](https://github.com/sl-design-system/components/commit/51a32d1331298cf1bc6c0a2311ec6204606d1126) - Fixed checkbox checked value;
  When a grid includes both a selection column and a filter column, a potential issue may arise. If you select a filter and then proceed to check a checkbox in the selection column, subsequently deselecting it, the checked status of the filtered item might not be visible. However, the filtering functionality remains intact.

  Fixed it by changing ?checked to .checked since it should have the same effect, as both the property and attribute control whether the checkbox is checked or not.

## 0.1.3

### Patch Changes

- [#1026](https://github.com/sl-design-system/components/pull/1026) [`10c0cab`](https://github.com/sl-design-system/components/commit/10c0cabf69a1c2561a3ce459ed0ac67c7ae1bd6b) - Linting fixes for styling

- [#1027](https://github.com/sl-design-system/components/pull/1027) [`3be7a02`](https://github.com/sl-design-system/components/commit/3be7a02b4bc5218e5dd8f6e3405e6573cbd65c5f) - Cleaner workaround for grid scrolling bug

- Updated dependencies [[`10c0cab`](https://github.com/sl-design-system/components/commit/10c0cabf69a1c2561a3ce459ed0ac67c7ae1bd6b), [`10c0cab`](https://github.com/sl-design-system/components/commit/10c0cabf69a1c2561a3ce459ed0ac67c7ae1bd6b)]:
  - @sl-design-system/text-field@0.1.19
  - @sl-design-system/checkbox@0.0.24
  - @sl-design-system/popover@0.1.7
  - @sl-design-system/icon@0.0.9

## 0.1.2

### Patch Changes

- [#1018](https://github.com/sl-design-system/components/pull/1018) [`aaa09ff`](https://github.com/sl-design-system/components/commit/aaa09ffb78db9df6298ce77d51a79b7aed213e59) - Fix 3rd party dependencies to be peerDependencies instead

- [#995](https://github.com/sl-design-system/components/pull/995) [`12b0477`](https://github.com/sl-design-system/components/commit/12b0477da1f7ce615269b228a6fceb7cb8c6b4f5) - Linting fixes due to new eslint configuration

- Updated dependencies [[`aaa09ff`](https://github.com/sl-design-system/components/commit/aaa09ffb78db9df6298ce77d51a79b7aed213e59), [`12b0477`](https://github.com/sl-design-system/components/commit/12b0477da1f7ce615269b228a6fceb7cb8c6b4f5)]:
  - @sl-design-system/text-field@0.1.18
  - @sl-design-system/checkbox@0.0.23
  - @sl-design-system/shared@0.2.6
  - @sl-design-system/icon@0.0.8
  - @sl-design-system/popover@0.1.6

## 0.1.1

### Patch Changes

- Updated dependencies [[`dbc032b`](https://github.com/sl-design-system/components/commit/dbc032b3a7587dfcbdb6a2118330b039765cf0fb), [`5da216b`](https://github.com/sl-design-system/components/commit/5da216b3713c328eba06113d77d642462e1f05fc)]:
  - @sl-design-system/shared@0.2.5
  - @sl-design-system/popover@0.1.5
  - @sl-design-system/checkbox@0.0.22
  - @sl-design-system/text-field@0.1.17

## 0.1.0

### Minor Changes

- [#987](https://github.com/sl-design-system/components/pull/987) [`8ce8ec6`](https://github.com/sl-design-system/components/commit/8ce8ec64aafbc94916adfe7b7c25968a1b0975db) - Fix grid selection with DataSource

### Patch Changes

- Updated dependencies [[`216d62e`](https://github.com/sl-design-system/components/commit/216d62eb5a16277b4ea2767ea0530e570bf40abf), [`216d62e`](https://github.com/sl-design-system/components/commit/216d62eb5a16277b4ea2767ea0530e570bf40abf)]:
  - @sl-design-system/popover@0.1.4
  - @sl-design-system/shared@0.2.4
  - @sl-design-system/checkbox@0.0.21
  - @sl-design-system/text-field@0.1.16

## 0.0.36

### Patch Changes

- [#939](https://github.com/sl-design-system/components/pull/939) [`afc3d60`](https://github.com/sl-design-system/components/commit/afc3d606c20409b4ad2d589ffc0b899d3f853997) - Add support for grouping rows by an item property

- Updated dependencies [[`afc3d60`](https://github.com/sl-design-system/components/commit/afc3d606c20409b4ad2d589ffc0b899d3f853997)]:
  - @sl-design-system/shared@0.2.3
  - @sl-design-system/checkbox@0.0.20
  - @sl-design-system/popover@0.1.3
  - @sl-design-system/text-field@0.1.15

## 0.0.35

### Patch Changes

- Updated dependencies [[`e3c8bbb`](https://github.com/sl-design-system/components/commit/e3c8bbbd400ad07aa6ad0f984fc2b2d5e88c1e94), [`e3c8bbb`](https://github.com/sl-design-system/components/commit/e3c8bbbd400ad07aa6ad0f984fc2b2d5e88c1e94)]:
  - @sl-design-system/text-field@0.1.14
  - @sl-design-system/checkbox@0.0.19

## 0.0.34

### Patch Changes

- [#917](https://github.com/sl-design-system/components/pull/917) [`06cfb6b`](https://github.com/sl-design-system/components/commit/06cfb6bff8f2c1a8d4a132099f21f2e8dc4f2461) - Add select & text-field columns to grid

- [#903](https://github.com/sl-design-system/components/pull/903) [`9320cbc`](https://github.com/sl-design-system/components/commit/9320cbc446e479435860ad5f9756725b36acf764) - Add ability to drag and drop rows.

- [#925](https://github.com/sl-design-system/components/pull/925) [`2aff1dd`](https://github.com/sl-design-system/components/commit/2aff1dd7aa946cb2ee998d7d121ab585ca9ad39b) - Bump Lit and related dependencies

- Updated dependencies [[`06cfb6b`](https://github.com/sl-design-system/components/commit/06cfb6bff8f2c1a8d4a132099f21f2e8dc4f2461), [`9320cbc`](https://github.com/sl-design-system/components/commit/9320cbc446e479435860ad5f9756725b36acf764), [`2aff1dd`](https://github.com/sl-design-system/components/commit/2aff1dd7aa946cb2ee998d7d121ab585ca9ad39b)]:
  - @sl-design-system/shared@0.2.2
  - @sl-design-system/text-field@0.1.13
  - @sl-design-system/icon@0.0.7
  - @sl-design-system/checkbox@0.0.18
  - @sl-design-system/popover@0.1.2

## 0.0.33

### Patch Changes

- [#895](https://github.com/sl-design-system/components/pull/895) [`4b8e714`](https://github.com/sl-design-system/components/commit/4b8e714a7bdbc16c5066a8ef7a14528e7922ad4a) - Added vertical alignment for checkbox in header and rows of selection-column

- [#897](https://github.com/sl-design-system/components/pull/897) [`1623a24`](https://github.com/sl-design-system/components/commit/1623a247db8a6f5dd60b0c495061ed95c0e5b8f3) - Fix checked state not applying to selection column

- Updated dependencies []:
  - @sl-design-system/checkbox@0.0.17
  - @sl-design-system/text-field@0.1.12

## 0.0.32

### Patch Changes

- Updated dependencies [[`a05db1d`](https://github.com/sl-design-system/components/commit/a05db1dcc19153ce0c843782c6d5aff46a992acf), [`bbf18f7`](https://github.com/sl-design-system/components/commit/bbf18f7453debffe8f3bebf096a0552b8df60500), [`d881d5f`](https://github.com/sl-design-system/components/commit/d881d5fc5274be5275f910f445a16408d6bb2373), [`416a4bd`](https://github.com/sl-design-system/components/commit/416a4bdc49dd334d4a3c89c4697e9f69f22bf84b), [`85f57c8`](https://github.com/sl-design-system/components/commit/85f57c8ae5922a24edf1b6bdaef2554e5a057ed3), [`da5784c`](https://github.com/sl-design-system/components/commit/da5784ca4aec18bdd1b5326274e59e803d7859ec), [`bde9afa`](https://github.com/sl-design-system/components/commit/bde9afa06833adf91122df3960d04db6cb34d536), [`1b0c3e7`](https://github.com/sl-design-system/components/commit/1b0c3e7923300ea9c282398e5cc41669f441395a), [`0b41208`](https://github.com/sl-design-system/components/commit/0b41208f390b27e3738e0d81258abeaa18e19a0f), [`b507ee0`](https://github.com/sl-design-system/components/commit/b507ee07e119733d285a348e74f34c4b2d172902), [`d881d5f`](https://github.com/sl-design-system/components/commit/d881d5fc5274be5275f910f445a16408d6bb2373), [`c358c27`](https://github.com/sl-design-system/components/commit/c358c279fe022cc3935284e2dc7add6a57eda7c2), [`da5784c`](https://github.com/sl-design-system/components/commit/da5784ca4aec18bdd1b5326274e59e803d7859ec)]:
  - @sl-design-system/icon@0.0.6
  - @sl-design-system/text-field@0.1.11
  - @sl-design-system/checkbox@0.0.16
  - @sl-design-system/shared@0.2.1
  - @sl-design-system/popover@0.1.1

## 0.0.31

### Patch Changes

- [#790](https://github.com/sl-design-system/components/pull/790) [`9b8e371`](https://github.com/sl-design-system/components/commit/9b8e371932fbe979f3250e07c605ad39239d4f82) - Upgrade to latest `@open-wc/scoped-elements` to track the standards spec

- Updated dependencies [[`4ca7b20`](https://github.com/sl-design-system/components/commit/4ca7b20ee7d09ee2ccfcf2743fd48f00a8207e39), [`198c7c2`](https://github.com/sl-design-system/components/commit/198c7c277787d48276d402522f94f2d0d5132152), [`4ca7b20`](https://github.com/sl-design-system/components/commit/4ca7b20ee7d09ee2ccfcf2743fd48f00a8207e39), [`9b8e371`](https://github.com/sl-design-system/components/commit/9b8e371932fbe979f3250e07c605ad39239d4f82), [`9b8e371`](https://github.com/sl-design-system/components/commit/9b8e371932fbe979f3250e07c605ad39239d4f82), [`b3f9d42`](https://github.com/sl-design-system/components/commit/b3f9d42945c7b427105353ede3cf74ba3191792d)]:
  - @sl-design-system/icon@0.0.5
  - @sl-design-system/popover@0.1.0
  - @sl-design-system/shared@0.2.0
  - @sl-design-system/text-field@0.1.10
  - @sl-design-system/checkbox@0.0.15

## 0.0.30

### Patch Changes

- [#688](https://github.com/sl-design-system/components/pull/688) [`a816bfe`](https://github.com/sl-design-system/components/commit/a816bfec8e3459cc3b12def88922a421345768f0) - Upgrade to Lit 3.0

- [#736](https://github.com/sl-design-system/components/pull/736) [`83d016c`](https://github.com/sl-design-system/components/commit/83d016c5dee5918046aff29519b9356da51f8abc) - Add workaround for virtualizer scrolling bug https://github.com/lit/lit/issues/4232

- Updated dependencies [[`5883fee`](https://github.com/sl-design-system/components/commit/5883fee3bb584130e5cd0009b7a2ed9b45d124af), [`45bff4d`](https://github.com/sl-design-system/components/commit/45bff4d60a32f4d46d8c9c99200efeaa1be6a2f0), [`199a2fc`](https://github.com/sl-design-system/components/commit/199a2fc0b3f0efb54c06429fd91fa09071b337de), [`f3993f3`](https://github.com/sl-design-system/components/commit/f3993f394e17fe14c8a1fccb9d79e33d8aac4163), [`a816bfe`](https://github.com/sl-design-system/components/commit/a816bfec8e3459cc3b12def88922a421345768f0), [`1be481a`](https://github.com/sl-design-system/components/commit/1be481aa6b300d50ddcf9a36b7e2d14942baaef7)]:
  - @sl-design-system/text-field@0.1.9
  - @sl-design-system/shared@0.1.9
  - @sl-design-system/checkbox@0.0.14
  - @sl-design-system/popover@0.0.13
  - @sl-design-system/icon@0.0.4

## 0.0.29

### Patch Changes

- [#676](https://github.com/sl-design-system/components/pull/676) [`8210783`](https://github.com/sl-design-system/components/commit/8210783b47f97d299ea4005628cbfc21d3e393b9) - Fix missing parts in columns

## 0.0.28

### Patch Changes

- [#674](https://github.com/sl-design-system/components/pull/674) [`dac4905`](https://github.com/sl-design-system/components/commit/dac4905063ad4aafb238a515b133b6621901da44) - Fix selection count when filter is active

## 0.0.27

### Patch Changes

- [#672](https://github.com/sl-design-system/components/pull/672) [`6992852`](https://github.com/sl-design-system/components/commit/69928524af458423710621b82d70e6356637b38a) - Fix incorrect selection count after all rows have been selected

- Updated dependencies [[`680e9a9`](https://github.com/sl-design-system/components/commit/680e9a97c4332a37b5949ca74eb699a3bc95f448), [`5208fa3`](https://github.com/sl-design-system/components/commit/5208fa38b4d702f9939a2b6c19065bc7a6ffa2cb), [`7fc4823`](https://github.com/sl-design-system/components/commit/7fc482392ab89ca8cb15f0c9254b6758f6171baa)]:
  - @sl-design-system/text-input@0.1.8
  - @sl-design-system/checkbox@0.0.13
  - @sl-design-system/shared@0.1.8
  - @sl-design-system/popover@0.0.12

## 0.0.26

### Patch Changes

- Updated dependencies [[`34696fb`](https://github.com/sl-design-system/components/commit/34696fb6c288a8c6101b7a5b80cef1240229a522)]:
  - @sl-design-system/shared@0.1.7
  - @sl-design-system/checkbox@0.0.12
  - @sl-design-system/popover@0.0.11
  - @sl-design-system/text-input@0.1.7

## 0.0.25

### Patch Changes

- Updated dependencies [[`c901f6c`](https://github.com/sl-design-system/components/commit/c901f6c5409367d19f2ced63c486f820af834faf), [`2203785`](https://github.com/sl-design-system/components/commit/22037855352e444362e42ebfebf9e6d1295bada1), [`b9a0b33`](https://github.com/sl-design-system/components/commit/b9a0b338b4e4047dbd809e501c163fa97a39130e)]:
  - @sl-design-system/shared@0.1.6
  - @sl-design-system/popover@0.0.10
  - @sl-design-system/checkbox@0.0.11
  - @sl-design-system/text-input@0.1.6

## 0.0.24

### Patch Changes

- [#546](https://github.com/sl-design-system/components/pull/546) [`f1aed34`](https://github.com/sl-design-system/components/commit/f1aed34f48df752f74e218558948315234e2fa49) - Fix the grid not updating when the data-source updates

## 0.0.23

### Patch Changes

- [#543](https://github.com/sl-design-system/components/pull/543) [`6f125e6`](https://github.com/sl-design-system/components/commit/6f125e6886f85fcfb8521e656f682e7385fe8aff) - Various improvements to data source & grid state

- Updated dependencies [[`6f125e6`](https://github.com/sl-design-system/components/commit/6f125e6886f85fcfb8521e656f682e7385fe8aff)]:
  - @sl-design-system/shared@0.1.5
  - @sl-design-system/checkbox@0.0.10
  - @sl-design-system/popover@0.0.9
  - @sl-design-system/text-input@0.1.5

## 0.0.22

### Patch Changes

- [#541](https://github.com/sl-design-system/components/pull/541) [`8fee657`](https://github.com/sl-design-system/components/commit/8fee65766edce4b08815a8744196d728949226d9) - Update filter & sort state from dataSource

- Updated dependencies [[`46c49dd`](https://github.com/sl-design-system/components/commit/46c49dd2e281d7efbeed40c9ee1e22b44265bc1a)]:
  - @sl-design-system/shared@0.1.4
  - @sl-design-system/checkbox@0.0.9
  - @sl-design-system/popover@0.0.8
  - @sl-design-system/text-input@0.1.4

## 0.0.21

### Patch Changes

- [#536](https://github.com/sl-design-system/components/pull/536) [`fea2ecf`](https://github.com/sl-design-system/components/commit/fea2ecfc9c30d8525dec95eed269daadf1f54a9b) - Fix dependency issue by grouping events

## 0.0.20

### Patch Changes

- [#534](https://github.com/sl-design-system/components/pull/534) [`a4b8d7c`](https://github.com/sl-design-system/components/commit/a4b8d7cd9bbf6234fd0d0a85bb47b63d4e627132) - Cleanup types

## 0.0.19

### Patch Changes

- [#533](https://github.com/sl-design-system/components/pull/533) [`ac9fbc8`](https://github.com/sl-design-system/components/commit/ac9fbc8e3ff2a1408800b17db7cde56a32b8b3a6) - Add `position="bottom"` to filter popover so it does not appear below a sticky header above it in browsers that do not support popover yet

- [#533](https://github.com/sl-design-system/components/pull/533) [`ac9fbc8`](https://github.com/sl-design-system/components/commit/ac9fbc8e3ff2a1408800b17db7cde56a32b8b3a6) - Use explicit grid events instead of `CustomEvent`. Allows us to add a `column` property for column related events.

## 0.0.18

### Patch Changes

- [#521](https://github.com/sl-design-system/components/pull/521) [`46fe06a`](https://github.com/sl-design-system/components/commit/46fe06a1be95b1bc1c5244ee5631006bf9c91fc8) - Handle null & undefined when filtering

## 0.0.17

### Patch Changes

- [#519](https://github.com/sl-design-system/components/pull/519) [`13aa7e7`](https://github.com/sl-design-system/components/commit/13aa7e75e2f26262261dba498fde3412d4259939) - Handle blank values properly when filtering

- Updated dependencies [[`13aa7e7`](https://github.com/sl-design-system/components/commit/13aa7e75e2f26262261dba498fde3412d4259939)]:
  - @sl-design-system/shared@0.1.3
  - @sl-design-system/checkbox@0.0.8
  - @sl-design-system/popover@0.0.7
  - @sl-design-system/text-input@0.1.3

## 0.0.16

### Patch Changes

- Updated dependencies [[`8a53d80`](https://github.com/sl-design-system/components/commit/8a53d800564073f7840a9f6365b234df3351c44f)]:
  - @sl-design-system/shared@0.1.2
  - @sl-design-system/checkbox@0.0.7
  - @sl-design-system/popover@0.0.6
  - @sl-design-system/text-input@0.1.2

## 0.0.15

### Patch Changes

- [#515](https://github.com/sl-design-system/components/pull/515) [`b5f3257`](https://github.com/sl-design-system/components/commit/b5f3257d069613bce30e9417318b246023dffbab) - Add ability to use a custom sort function

## 0.0.14

### Patch Changes

- [#502](https://github.com/sl-design-system/components/pull/502) [`87a4d29`](https://github.com/sl-design-system/components/commit/87a4d2932a2ce45ae7767e2b988af7fe807916f4) - Fix tbody min-height not taking the border width into account

## 0.0.13

### Patch Changes

- [#500](https://github.com/sl-design-system/components/pull/500) [`3570d7f`](https://github.com/sl-design-system/components/commit/3570d7f87b98190a5bc5ce71718f93004f935cf4) - Add missing part names to sort & selection column

## 0.0.12

### Patch Changes

- [#497](https://github.com/sl-design-system/components/pull/497) [`bcb01a4`](https://github.com/sl-design-system/components/commit/bcb01a425048570dcca4e2dd3e909b6c2893b952) - Fix regresion with filter column click

## 0.0.11

### Patch Changes

- Updated dependencies [[`d7f7af8`](https://github.com/sl-design-system/components/commit/d7f7af8908b83a5ff5f88400d44cb578eb51e7bb), [`d7f7af8`](https://github.com/sl-design-system/components/commit/d7f7af8908b83a5ff5f88400d44cb578eb51e7bb), [`d7f7af8`](https://github.com/sl-design-system/components/commit/d7f7af8908b83a5ff5f88400d44cb578eb51e7bb), [`d7f7af8`](https://github.com/sl-design-system/components/commit/d7f7af8908b83a5ff5f88400d44cb578eb51e7bb)]:
  - @sl-design-system/shared@0.1.1
  - @sl-design-system/text-input@0.1.1
  - @sl-design-system/popover@0.0.5
  - @sl-design-system/checkbox@0.0.6

## 0.0.10

### Patch Changes

- [#462](https://github.com/sl-design-system/components/pull/462) [`df14a96`](https://github.com/sl-design-system/components/commit/df14a962e8771101feb9edf10b19fd256287189b) - Fix various grid issues:
  - Fix unexported filter types
  - Add `GridColumnAlignment` type
  - Add `itemsChanged()` callback for when the items in the grid have changed
  - Fix name of sorter direction change event to match other events
  - Fix initial checked state in selection column header

## 0.0.9

### Patch Changes

- [#456](https://github.com/sl-design-system/components/pull/456) [`0ea4cc3`](https://github.com/sl-design-system/components/commit/0ea4cc3b4345fcadff3687ae3c8730707088a874) - Various grid fixes

## 0.0.8

### Patch Changes

- [#453](https://github.com/sl-design-system/components/pull/453) [`36e9946`](https://github.com/sl-design-system/components/commit/36e9946d5eea0c76207fc3273563bacdd2ea01d5) - Add support for initial filtered/sorted columns

- [#450](https://github.com/sl-design-system/components/pull/450) [`0246004`](https://github.com/sl-design-system/components/commit/0246004048c9f66dd19bee69177d1cecaacd1b95) - Add support for options in the grid filter column

- [#451](https://github.com/sl-design-system/components/pull/451) [`7923328`](https://github.com/sl-design-system/components/commit/7923328bbd949d761803f28bb8ce18efdae8c1ef) - Fix missing border with horizontal overflow

- [#452](https://github.com/sl-design-system/components/pull/452) [`892687a`](https://github.com/sl-design-system/components/commit/892687a3c4c0306964641c0e62ffb015227d58d2) - When 1 or more rows are selected, change the header

- Updated dependencies [[`4c1ba25`](https://github.com/sl-design-system/components/commit/4c1ba250a5b5edc65a74c47b9fbd869324791f17), [`0246004`](https://github.com/sl-design-system/components/commit/0246004048c9f66dd19bee69177d1cecaacd1b95), [`4c1ba25`](https://github.com/sl-design-system/components/commit/4c1ba250a5b5edc65a74c47b9fbd869324791f17)]:
  - @sl-design-system/shared@0.1.0
  - @sl-design-system/checkbox@0.0.5
  - @sl-design-system/text-input@0.1.0

## 0.0.7

### Patch Changes

- [#422](https://github.com/sl-design-system/components/pull/422) [`441aca8`](https://github.com/sl-design-system/components/commit/441aca8e4c7d399b64462ef96e8461e4f0f7f738) - Add proper sort column icons

- [#401](https://github.com/sl-design-system/components/pull/401) [`bf18dd9`](https://github.com/sl-design-system/components/commit/bf18dd96c01d3af263c675c6d91d1d31e39904cf) - Relax `GridColumnRenderer` return types

- [#411](https://github.com/sl-design-system/components/pull/411) [`af16ed2`](https://github.com/sl-design-system/components/commit/af16ed273175db2e1cc92d22d616fbc572c73af6) - Improve scrolling behavior to allow for sticky header and columns at the same time

- [#431](https://github.com/sl-design-system/components/pull/431) [`e4f7724`](https://github.com/sl-design-system/components/commit/e4f77249d2f42bd9b5c170afda38e7c6a1c2b6c7) - Fix sort column scoped elements value

- [#424](https://github.com/sl-design-system/components/pull/424) [`0feefd4`](https://github.com/sl-design-system/components/commit/0feefd4405e44f37d3c566acac99a645bdcf688b) - Fix selection column width

- Updated dependencies [[`81957ec`](https://github.com/sl-design-system/components/commit/81957ec587349c09d0a3d4e8ae41301c5730785f), [`d0eae48`](https://github.com/sl-design-system/components/commit/d0eae48a112ec6c096ca6f3804cb248a390f04c8), [`8bf9457`](https://github.com/sl-design-system/components/commit/8bf945764ab0fec52c87053d4758f86f4f21ae05)]:
  - @sl-design-system/checkbox@0.0.4
  - @sl-design-system/icon@0.0.3

## 0.0.6

### Patch Changes

- [#391](https://github.com/sl-design-system/components/pull/391) [`7f57d0e`](https://github.com/sl-design-system/components/commit/7f57d0ec7427d1e6b55c08f01a8546611a71eed7) - Enable customisation of `<thead>` using CSS parts

## 0.0.5

### Patch Changes

- Updated dependencies [[`d45dbfa`](https://github.com/sl-design-system/components/commit/d45dbfa4289439cdfba237190dbf910478f282db)]:
  - @sl-design-system/shared@0.0.3
  - @sl-design-system/checkbox@0.0.3
  - @sl-design-system/input@0.0.3

## 0.0.4

### Patch Changes

- [#386](https://github.com/sl-design-system/components/pull/386) [`81c8d1f`](https://github.com/sl-design-system/components/commit/81c8d1f445e524c3b70ec3f8e4e106630dd60ea5) - Fix external styling on row hover

## 0.0.3

### Patch Changes

- [#384](https://github.com/sl-design-system/components/pull/384) [`155195e`](https://github.com/sl-design-system/components/commit/155195ef3d6531d991346d6aaff685ca64be210a) - Fix scoped elements with sortable column

## 0.0.2

### Patch Changes

- [#381](https://github.com/sl-design-system/components/pull/381) [`bf663ee`](https://github.com/sl-design-system/components/commit/bf663eecbb5e1607562c94058002569d481298eb) - Fix types to work without "nodenext" module resolution

- Updated dependencies [[`bf663ee`](https://github.com/sl-design-system/components/commit/bf663eecbb5e1607562c94058002569d481298eb)]:
  - @sl-design-system/checkbox@0.0.2
  - @sl-design-system/icon@0.0.2
  - @sl-design-system/input@0.0.2
  - @sl-design-system/shared@0.0.2

## 0.0.1

### Patch Changes

- [#352](https://github.com/sl-design-system/components/pull/352) [`26866e0`](https://github.com/sl-design-system/components/commit/26866e0eda550e6c17f37f0e9cb6a9d4302c06bb) - Refactor all NPM packages to `@sl-design-system/<component|theme>`

- [#378](https://github.com/sl-design-system/components/pull/378) [`9391d10`](https://github.com/sl-design-system/components/commit/9391d109252e5038e7eae7d8b42e305a49ef8e9f) - Use icons instead of emojis for the sorting headers

- Updated dependencies [[`9391d10`](https://github.com/sl-design-system/components/commit/9391d109252e5038e7eae7d8b42e305a49ef8e9f), [`26866e0`](https://github.com/sl-design-system/components/commit/26866e0eda550e6c17f37f0e9cb6a9d4302c06bb)]:
  - @sl-design-system/icon@0.0.1
  - @sl-design-system/checkbox@0.0.1
  - @sl-design-system/shared@0.0.1
  - @sl-design-system/input@0.0.1
