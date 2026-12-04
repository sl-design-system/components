---
title: Emoji browser
description: Lets the user browse and pick an emoji.
layout: component
eleventyNavigation:
  key: Emoji browser
  parent: Utilities
---

```html {.example .show-source}
<sl-emoji-browser base-url="/emoji" locale="en" style="height: 400px"></sl-emoji-browser>
```

## Usage

`<sl-emoji-browser>` is a searchable emoji picker. It shows emojis grouped by category, supports
searching by name, and can highlight a set of frequently used emojis at the top.

The emoji data is loaded at runtime, so you must tell the component where to find it through the
`base-url` attribute, and which language to use through `locale`. The browser doesn't follow the
page's language yet, and without `locale` it shows no emojis.

Serve the emoji data from the URL you pass to `base-url`: the `compact.json` and `messages.json`
files of each locale you use, from the `emojibase-data` package (`<base-url>/en/compact.json`).

## Examples

### Frequently used

Pass a space-separated list of emojis to `frequently-used` to show them in a dedicated section at
the top.

```html
<sl-emoji-browser base-url="/emoji" locale="en" frequently-used="😀 😂 😎 🤔 🤷‍♂️" style="height: 400px"></sl-emoji-browser>
```

### Initial search query

Use the `query` attribute to open the browser with a search already applied.

```html
<sl-emoji-browser base-url="/emoji" locale="en" query="point" style="height: 400px"></sl-emoji-browser>
```

### Locale

Use the `locale` attribute to localize the emoji names used for searching and labelling.

```html
<sl-emoji-browser base-url="/emoji" locale="en" locale="nl" style="height: 400px"></sl-emoji-browser>
```

## Accessibility

Every emoji is a button with the emoji's name as its accessible name, so screen readers announce
"grinning face" rather than the character itself. The names come from the emoji data for the
`locale`. Activating an emoji fires `sl-select`; the browser does not move focus or close itself, so
decide where focus goes next, for example back to the field the emoji was inserted into.

Give the emoji browser a context with a name, such as a labelled popover or dialog ("Pick an
emoji"); the component has no accessible name of its own. Put it where users open it on purpose, not
in the normal tab order of a form: every emoji is its own Tab stop, so getting past the list with the
keyboard takes many key presses.

Be aware of its limits: the category tabs show only an icon and have no accessible name, the search
field has only its placeholder as a label, and the category titles are not headings. Screen reader
users find an emoji most easily by searching.

### Keyboard interactions

| Key                | Action                                                                  |
| ------------------ | ----------------------------------------------------------------------- |
| Tab                | Moves focus from the category tabs to the search field and the emojis.  |
| Left / Right arrow | Moves focus between the category tabs.                                  |
| Enter / Space      | On an emoji, selects it.                                                |

## API

See the [API reference](/api-reference/sl-emoji-browser) for all attributes, properties and events.
