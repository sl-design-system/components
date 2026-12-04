---
title: Breadcrumbs
description: Shows a trail of links to where the user is in the hierarchy.
layout: component
eleventyNavigation:
  key: Breadcrumbs
  parent: Navigation
---

`<sl-breadcrumbs>` shows where the current page sits in the hierarchy of your application, and lets
the user navigate back up to a parent level.

```html {.example .show-source}
<sl-breadcrumbs>
  <a href="javascript:void(0)">Courses</a>
  <a href="javascript:void(0)">Mathematics</a>
  <a href="javascript:void(0)">Fractions</a>
</sl-breadcrumbs>
```

## Usage

Use breadcrumbs to show the structure of a product with several levels of hierarchy, usually at the
top of the page. Each link is a level in the hierarchy. Don't use them:

- when the product has only one or two levels; users find their way without breadcrumbs, and the
  trail only adds clutter;
- to show the path the user took during their session. Users jump between sections, search or follow
  external links; breadcrumbs show the hierarchy, not the history.

Provide the trail as plain `<a>` elements in the default slot, from the top level down to the current
page. The component prepends a link to the home page, adds the separators and marks the last link as
the current page.

When there are more than three links, only the last three are shown and the others move into a menu
behind a "More breadcrumbs" button. On screens of 600px or narrower, only the last two links are shown
and the home link shows only its icon. A link that is too long for the available space is truncated
and gets a tooltip with the full text.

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

### Without the home link

Add `no-home` to omit the automatic home link.

```html {.example .show-source}
<sl-breadcrumbs no-home>
  <a href="javascript:void(0)">Courses</a>
  <a href="javascript:void(0)">Mathematics</a>
</sl-breadcrumbs>
```

### Hide the home label

Add `hide-home-label` to show only the home icon, without the "Home" text.

```html {.example .show-source}
<sl-breadcrumbs hide-home-label>
  <a href="javascript:void(0)">Courses</a>
  <a href="javascript:void(0)">Mathematics</a>
</sl-breadcrumbs>
```

### Home URL

The home link goes to `/` by default. Use `home-url` to change it, or put your own link in the `home`
slot.

```html {.example .show-source .vertical}
<sl-breadcrumbs home-url="/dashboard">
  <a href="javascript:void(0)">Courses</a>
  <a href="javascript:void(0)">Mathematics</a>
</sl-breadcrumbs>
<sl-breadcrumbs>
  <a href="javascript:void(0)" slot="home"><sl-icon name="home-blank"></sl-icon> My school</a>
  <a href="javascript:void(0)">Courses</a>
  <a href="javascript:void(0)">Mathematics</a>
</sl-breadcrumbs>
```

### Collapsing

When there are more than three links, the first ones collapse into a menu so the last three remain
visible.

```html {.example .show-source}
<sl-breadcrumbs>
  <a href="javascript:void(0)">Courses</a>
  <a href="javascript:void(0)">Mathematics</a>
  <a href="javascript:void(0)">Year 7</a>
  <a href="javascript:void(0)">Numbers</a>
  <a href="javascript:void(0)">Fractions</a>
  <a href="javascript:void(0)">Adding fractions</a>
</sl-breadcrumbs>
```

### Inverted

Use the `inverted` attribute on dark backgrounds.

```html {.example .show-source .inverted}
<sl-breadcrumbs inverted>
  <a href="javascript:void(0)">Courses</a>
  <a href="javascript:void(0)">Mathematics</a>
</sl-breadcrumbs>
```

## Accessibility

The component has the `navigation` role and the accessible name "Breadcrumb trail", and renders the
links as a list, so screen readers announce how many levels there are. The last link gets
`aria-current="page"`. The separators are hidden from screen readers and can't be clicked. The
"More breadcrumbs" button and the home link have accessible names, also when the home link shows only
its icon.

When a page has more than one set of breadcrumbs, give each a distinct `aria-label`. When you put
your own link in the `home` slot and it shows only an icon, give it an `aria-label` too.

Users move through the links with `Tab` and `Shift+Tab`, and follow a link with `Enter`. A truncated
link shows its full text in a tooltip when it gets focus.
