---
name: changeset
description: 'Create or update the changesets for the changes in a branch. Use when: the user asks to create, add, generate, split or fix a changeset, or to write release notes for changed packages.'
---

# Create Changeset

## Purpose

Create changeset files for the changes on the current branch compared to the `main` branch. Changesets are used by `@changesets/cli` to version packages and generate changelogs in this monorepo.

## When to Use

- When the user asks to create, add, generate, split or fix a changeset
- When the user asks to write release notes for changes
- After completing a feature or bug fix that needs a version bump

## When Not to Use

- Do not use if there are no changes to _published_ packages (e.g. only changes to root config files, scripts, tools)

## Rules

- **Always create the file with `yarn changeset`**, never by hand: it picks a unique, random name (`few-queens-end.md`). See step 6.
- **Never mix `major` with `minor` or `patch` in one changeset**, unless it can't be avoided. A breaking change goes in a changeset of its own, so its changelog entry is only about what consumers have to change. See step 4.
- **A change that depends on a `major` change is never `patch`**: bump it `minor` at least. See step 3.

## Procedure

### 1. Determine Changed Packages

Use the terminal to get the list of changed files compared to `main`:

```bash
git diff --name-only main...HEAD
```

Map each changed file to its package by looking at the closest `package.json` in the directory hierarchy. For example:

- `packages/angular/` → `@sl-design-system/angular`
- `packages/components/<name>/` → `@sl-design-system/<name>`
- `packages/locales/` → `@sl-design-system/locales`
- `packages/themes/<name>` → `@sl-design-system/<name>`
- `tools/eslint-config/` → `@sl-design-system/eslint-config`

Changes to tests (`*.spec.ts`) and stories (`*.stories.ts`) alone do not need a changeset.

Also check the existing changesets on the branch (`git diff --name-only main...HEAD -- .changeset`); update those rather than adding overlapping ones.

### 2. Filter Out Ignored Packages

The following packages are **excluded** from changesets (configured in `.changeset/config.json`):

- `@sl-design-system/chromatic`
- `@sl-design-system/example-data`
- `@sl-design-system/lit-examples`
- `@sl-design-system/scripts-*`
- `@sl-design-system/website`

Also exclude changes to files outside of packages (e.g. root config files, scripts, tools).

If no packages remain after filtering, inform the user that no changeset is needed.

### 3. Determine the Bump Type

Summarize the changes found and prompt the user what kind of version bump is appropriate, unless the context makes it obvious:

- **patch**: Bug fixes, documentation updates, accessibility fixes
- **minor**: New features, new components, new public API methods/properties, and changes to what a component depends on or how it integrates with the app (e.g. dropping or swapping a dependency on another package)
- **major**: Breaking changes (removed/renamed public API, changed behavior consumers have to adapt to)

A change that depends on a `major` change in another package is at least `minor`, never `patch`: the package now needs the new major version of its dependency. For example, a component adapting to a breaking change in `sl-checkbox` gets a `minor` changeset.

### 4. Determine the Number of Changesets

Group the changes into changesets:

1. **Split by bump type first**: put every `major` package in its own changeset(s), and the `minor` and `patch` packages in separate ones. A package that has both a breaking change and a new feature is bumped `major` once; describe the feature in that same changeset, since a package only appears once per changeset.
2. Only combine `major` with `minor`/`patch` in one changeset when it can't be avoided: the summary describes one change that cannot be told apart per package, and splitting it would only repeat the same text. Say so to the user when you do.
3. Then split unrelated changes: one changeset per change a consumer would recognize. Prompt the user if they want one changeset or separate ones for different groups of changes, unless it's obvious.

### 5. Write the Summary

Write a clear, concise summary of the changes. Follow these guidelines:

- First line: Brief one-line description of the change
- Additional lines (optional): More detail if the change is complex
- Write from the user's perspective (what changed, not how it was implemented)
- Use imperative mood ("Add support for..." not "Added support for...")
- For a `major` changeset, list exactly what consumers have to change, and how

Study the git diff (use `git diff main...HEAD`) to understand the actual changes and write an accurate summary.

#### Examples

Simple patch:

```
Fix field not growing when it has an explicit width
```

Feature with description:

```
Add `getSelectedItems()` method to ArrayListDataSource

This is a utility method that will return the raw data objects of all currently selected items.
```

Accessibility improvement:

```
Accessibility improvements:
- Moved the clear button from `sl-select-button` to `sl-select`, the clear button is now focusable on its own,
- Added `aria-keyshortcuts` attribute to announce Backspace/Delete shortcuts to assistive technology.
```

Breaking change:

```
Remove the `input` property from `sl-checkbox`

The checkbox is now the form control itself. Code that reached into `checkbox.input` needs to target the `sl-checkbox` element instead.
```

### 6. Generate the Changeset Files

For each changeset, let `yarn changeset` create the file, so it gets a unique, random name. The interactive `yarn changeset` cannot be driven from an agent's terminal, so create an empty one:

```bash
yarn changeset add --empty
```

It prints the path of the new file (e.g. `.changeset/few-queens-end.md`), which only contains the empty front matter. Fill it in with this format:

```markdown
---
'<package-name>': <bump-type>
---

<summary>
```

Never rename the file or make up a name yourself. When replacing an existing changeset (for example to split it), create the new files with `yarn changeset add --empty` and delete the old one.

#### Multiple packages example:

```markdown
---
'@sl-design-system/button': minor
'@sl-design-system/shared': patch
---

Add support for the invoker API in button components
```

Run `yarn oxfmt .changeset` afterwards, so the files match the formatter.

### 7. Confirm with the User

After creating the changesets, show the user, per changeset:

- Its file name
- Which packages are included, with the bump type for each
- The summary text

Prompt if they want to adjust anything (yes/no).
