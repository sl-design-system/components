---
title: Upgrading SLDS
description: Align installed packages, update polyfills and migrate deprecated tokens without losing application behavior.
layout: categories/getting-started.njk
eleventyNavigation:
  parent: Support
  key: Upgrading SLDS
---

<section>

## Match guidance to the installed packages

Components, Angular wrappers and themes have separate package versions. The website describes the current implementation; an application pinned to an earlier version may expose different properties, events or CSS parts. Read the installed package's `package.json`, its `custom-elements.json` when provided, and the [release notes](https://github.com/sl-design-system/components/releases) before adopting a new API.

Check the Angular wrapper's installed peer/dependency declarations and the components they resolve to. A permissive peer range is not evidence that every older component implements every generated wrapper input. Upgrade related packages together when a feature depends on a new event or property. Keep the lockfile with the upgrade so reviews can see the resolved dependency changes.

| API used by the application | Verify during an upgrade |
| --- | --- |
| Angular wrappers | Component inputs, camelCase outputs and value-accessor directives |
| Tooltip | `for`, label/description semantics and anchor-positioning setup |
| Menu button | Availability of `tooltip` and `slToggle` in the installed version |
| Form controls | User edits, initial values, asynchronous options, disabled state and reset |
| Theme | Current tokens, deprecated stylesheets, fonts and icon setup |

{.ds-table .ds-table-align-top}

Find current [Angular setup](/categories/support/angular/) and [tooltip migration](/categories/components/tooltip/code/#migrating-from-older-versions). For wrappers, prefer an explicit list of imports over a global registration file; use a shared Angular module only where its re-exports are actually useful.

</section>

<section>

## Update polyfills and bootstrap order

Use the [current polyfill instructions](/categories/getting-started/developers/#add-polyfills) and your supported browser matrix when changing component versions. Keep the scoped-registry polyfill ahead of component registration. If applying the CSS anchor-positioning patch asynchronously, finish that patch before importing the application module that imports SLDS wrappers.

Static imports are evaluated before the importing module's body. Putting an `await` before a static `import './app'` in the source text does not defer that import. Use a separate bootstrap module and a dynamic import, as shown in the getting-started guide.

Remove an obsolete polyfill only after checking other dependencies in the application. An old application may load an ElementInternals or popover polyfill for another library. Re-test native-form iteration when removing application patches associated with those polyfills.

</section>

<section>

## Migrate deprecated tokens

Load your theme's `theme.css` for current tokens. Include a deprecated stylesheet only while application styles or older components still need it. Replace token references by their resolved value and intended use, rather than by a similar name. For example, legacy `--sl-space-sm` represents 8px, which maps to `--sl-space-100`, not an arbitrary new token containing `sm`.

These mappings illustrate the legacy spacing and radius scales. Verify the values in the theme version installed by your product before applying them across an application.

| Legacy token | Legacy value | Current token |
| --- | --- | --- |
| `--sl-space-2xs` | 2px | `--sl-space-025` |
| `--sl-space-xs` | 4px | `--sl-space-050` |
| `--sl-space-sm` | 8px | `--sl-space-100` |
| `--sl-space-md` | 12px | `--sl-space-150` |
| `--sl-space-lg` | 16px | `--sl-space-200` |
| `--sl-space-xl` | 24px | `--sl-space-300` |
| `--sl-border-radius-default` | 4px | `--sl-size-borderRadius-default` |
| `--sl-border-radius-sm` | 8px | `--sl-size-borderRadius-lg` |
| `--sl-border-radius-lg` | 12px | `--sl-size-borderRadius-xl` |

{.ds-table .ds-table-align-top}

Use the published [space](/categories/design-tokens/space/) and [text](/categories/design-tokens/text/) tokens in new styles. Typography migrations may replace a shorthand token with separate font-family, font-size, font-weight and line-height values. Check the theme's declarations instead of inventing a weight token for a heading that does not define one.

Search application styles, shared styles and lazy features for remaining references before removing a deprecated stylesheet. Compare representative pages at normal and increased text size, including a dialog, an error state and a page using older components.

</section>

<section>

## Retire application workarounds

For each workaround, record the affected package versions, a link to the report, and the behavior that must pass before removal. Reproduce the original case after an upgrade. A deferred initial value, a manual `adoptedStyleSheets` patch or a custom focus trap should not become an undocumented dependency of every new screen.

For integration coverage, use the [browser smoke tests](/categories/support/angular-testing/#browser-smoke-tests). Include direct page entry, routing, overlays, form reset and keyboard interaction. A unit test that mocks the design system cannot establish that the workaround is no longer needed.

</section>
