---
title: Breadcrumbs
description: Shows a trail of links to where the user is in the hierarchy.
layout: component
eleventyNavigation:
  key: Breadcrumbs
  parent: Navigation
---

```html {.example .show-source}
<sl-breadcrumbs>
  <a href="/products">Products</a>
  <a href="/products/books">Books</a>
  <a href="/products/books/123">The Great Gatsby</a>
</sl-breadcrumbs>
```

## Usage

`<sl-breadcrumbs>` shows the path to the current page and lets the user navigate back up the
hierarchy. By default it prepends a link to the home page.

Provide the trail as plain `<a>` elements in the default slot; the component adds the separators and,
on small screens, collapses the middle of the trail to save space.

### Anatomy

<doc-component-anatomy>
  <sl-breadcrumbs>
    <a href="javascript:void(0)">Products</a>
    <a href="javascript:void(0)">Books</a>
    <a href="javascript:void(0)">Fiction</a>
    <a href="javascript:void(0)">Fantasy</a>
    <a href="javascript:void(0)">The Hobbit</a>
  </sl-breadcrumbs>
  <doc-component-anatomy-item selector=".home" heading="Home link" optional>
    Takes the user to the home page; can be left out with <code>no-home</code>.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-icon[name=breadcrumb-separator]" heading="Separator">
    Divides the levels of the trail.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=".more-menu sl-button" heading="Overflow menu" optional>
    Collects the levels that don't fit when the trail is long; opens a menu with those links.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="a:nth-last-of-type(2)" heading="Link">
    Takes the user to a parent level of the current page.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="a:last-of-type" heading="Current page">
    Shows where the user is in the hierarchy.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Basic

A home link is shown first, followed by the breadcrumbs you provide.

```html {.example .show-source}
<sl-breadcrumbs>
  <a href="javascript:void(0)">Lorem</a>
  <a href="javascript:void(0)">Ipsum</a>
  <a href="javascript:void(0)">Dolor</a>
</sl-breadcrumbs>
```

### Without the home link

Add `no-home` to omit the automatic home link.

```html {.example .show-source}
<sl-breadcrumbs no-home>
  <a href="javascript:void(0)">Lorem</a>
  <a href="javascript:void(0)">Ipsum</a>
</sl-breadcrumbs>
```

### Hide the home label

Add `hide-home-label` to show only the home icon, without the "Home" text.

```html {.example .show-source}
<sl-breadcrumbs hide-home-label>
  <a href="javascript:void(0)">Lorem</a>
  <a href="javascript:void(0)">Ipsum</a>
</sl-breadcrumbs>
```

### Collapsing

When the trail is too long to fit, the middle items collapse behind a menu so the first and last
remain visible.

```html {.example .show-source}
<sl-breadcrumbs>
  <a href="javascript:void(0)">Lorem</a>
  <a href="javascript:void(0)">Ipsum</a>
  <a href="javascript:void(0)">Dolor</a>
  <a href="javascript:void(0)">Sit</a>
  <a href="javascript:void(0)">Amet</a>
  <a href="javascript:void(0)">Consectetur</a>
</sl-breadcrumbs>
```

### Inverted

Use the `inverted` attribute on dark backgrounds.

```html {.example .show-source}
<div style="background: var(--sl-color-palette-grey-900); padding: var(--sl-size-200);">
  <sl-breadcrumbs inverted>
    <a href="javascript:void(0)">Lorem</a>
    <a href="javascript:void(0)">Ipsum</a>
  </sl-breadcrumbs>
</div>
```

## API

See the [API reference](/api-reference/sl-breadcrumbs) for all attributes and properties.
