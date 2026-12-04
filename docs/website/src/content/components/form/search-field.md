---
title: Search field
description: A text field for entering search terms.
layout: component
eleventyNavigation:
  key: Search field
  parent: Form
---

```html {.example .show-source}
<sl-search-field aria-label="Search" placeholder="Search…"></sl-search-field>
```

## Usage

`<sl-search-field>` is a text input tailored for searching. It shows a magnifying-glass icon and a
clear button, and emits a debounced `sl-search` event as the user types (and immediately on Enter).

Use a search field to let users find items in a large or changing set of content within a section
of the page, such as filtering a data grid, a list or a set of cards, without leaving the current
context. Avoid it when the content is small or simple enough to take in at a glance: a search
field then adds complexity without helping.

Listen for `sl-search` to run the search: the search term is in `event.detail`. When the user
clears the field, it emits an empty `sl-search` and an `sl-clear` event.

### Anatomy

<doc-component-anatomy>
  <sl-search-field aria-label="Search" value="Design system" style="inline-size: 320px"></sl-search-field>
  <doc-component-anatomy-item selector="slot[name='prefix'] sl-icon" heading="Search icon">
    Shows at a glance that the field is for searching.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="input" heading="Input">
    The search text users type, or the placeholder while it is empty.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="button" heading="Clear button">
    Clears the search text in one click; it only appears when there is a value.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=":host" heading="Container">
    Gives the field its border, background and clickable area.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Basic

Type to see the clear button appear; clearing emits an `sl-clear` event.

```html {.example .show-source}
<sl-search-field aria-label="Search" placeholder="Search…"></sl-search-field>
```

### With a value

```html {.example .show-source}
<sl-search-field aria-label="Search" value="Design system"></sl-search-field>
```

### Custom icon

Override the default icon through the `prefix` slot.

```html {.example .show-source}
<sl-search-field aria-label="Search">
  <sl-icon slot="prefix" name="far-magnifying-glass"></sl-icon>
</sl-search-field>
```

### Disabled

```html {.example .show-source}
<sl-search-field aria-label="Search" placeholder="Search…" disabled></sl-search-field>
```

## Accessibility

The search field is a native text `<input>`, with a search icon that screen readers skip and a clear
button labelled "Clear text". The clear button is in the tab order while the field has a value, so
keyboard and screen reader users have a visible alternative to pressing Escape. After clearing,
focus moves back to the input.

Always give the field an accessible name with `aria-label`, or with a label via
[`<sl-form-field>`](/components/form/form-field/#accessibility). Name what is searched, such as
"Search courses", rather than just "Search". When you use the search field on its own, outside a
form, wrap it in a [`<search>`](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/search)
element so assistive technologies announce it as a search region.

```html
<search>
  <sl-search-field aria-label="Search courses"></sl-search-field>
</search>
```

- The search field does not tell screen reader users what happened after a search. Announce the
  result, such as "12 courses found" or "No results", with the
  [announcer](/components/utilities/announcer).
- Do not move focus to the results while users type; let them keep typing and decide when to go to
  the results.

### Keyboard interactions

| Key                              | Action                                                                    |
| -------------------------------- | ------------------------------------------------------------------------- |
| Tab                              | Moves focus to the input, then to the clear button when there is a value. |
| Enter                            | In the input, searches immediately instead of waiting for the debounce.   |
| Escape                           | Clears the search term, and moves focus back to the input if needed.      |
| Enter or Space (on clear button) | Clears the search term and moves focus back to the input.                 |
