# SL Theme Token Checker

This VS Code extension marks CSS `var(--sl-...)` references with a purple wavy underline when they
cannot be resolved using the selected theme. Hover over a mark for the reason.

Inside `var()`, autocomplete suggests tokens from the configured theme. Type hyphen-separated
parts of a token in any order: for example, `grey-back` matches
`--sl-color-background-accent-grey-subtle`. Use **Ctrl+Space** to open suggestions manually.

## Install and share

From this directory, run `npm install` and `npm run package`. Share the resulting `.vsix` file
privately. In VS Code, colleagues can use **Extensions: Install from VSIX...** from the Command
Palette, or run `code --install-extension path/to/sl-theme-token-checker-0.1.0.vsix`.

To develop the extension, open this directory in VS Code, run `npm install`, and press F5 to launch
an Extension Development Host. Open the project folder in that window.

## Settings

In workspace settings, set for example:

```json
{
  "slThemeTokens.themePath": "packages/themes/sanoma-learning/theme.css",
  "slThemeTokens.tokenPrefix": "--sl-",
  "slThemeTokens.reportExclude": "**/{node_modules,.git,dist,build,coverage}/**"
}
```

The theme path is relative to each workspace folder, or can be absolute. The default is the Sanoma
Learning theme shown above. Theme edits, including unsaved edits, refresh the visible CSS files.
The theme must exist locally; in this repository theme CSS files may need to be generated first.

Run **SL Theme Tokens: Create Workspace Report** from the Command Palette to open an unsaved Markdown
report. It lists file paths, line and column numbers, and any CSS files that could not be parsed.
Save the report if you want to share it. The report scans CSS files in every workspace folder, uses
unsaved open documents, and includes generated CSS unless excluded via `reportExclude`.

## Limitations

This is a static theme check, not a browser's CSS cascade. Custom properties declared anywhere in the
checked file are assumed available, including in fallbacks; their values are checked separately.
Declarations in other stylesheets are not considered. The checker follows theme aliases, detects
reference cycles (including references in unused fallbacks), and accepts resolvable
`var()` fallbacks. Cycle detection uses all theme declarations; tokens participating in a cycle are
invalid, but references to them can still use a valid fallback. Unused fallback values are otherwise
not evaluated. If a non-cyclic token has multiple declarations, it is considered resolvable when any
declaration resolves; selectors, media
queries, inheritance and runtime conditions are not evaluated. This can produce both false
positives and false negatives. The check does not validate whether a resolved value is valid for
the CSS property. Imports are not followed.

CSS being edited must parse successfully before it can be checked. A status bar warning and the
**SL Theme Tokens** output channel show errors; a report lists files it could not check.
