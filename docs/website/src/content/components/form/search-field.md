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

Always give the field an accessible name with `aria-label` (or a label via
[`<sl-form-field>`](/components/form/form-field)).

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

## Events

`sl-search`
: Emitted (debounced) as the user types, and immediately when Enter is pressed. The query string is
  in `event.detail`.

`sl-clear`
: Emitted when the field is cleared.

## API

See the [API reference](/api-reference/sl-search-field) for all attributes, properties and events.
