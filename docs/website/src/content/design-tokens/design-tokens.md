---
title: Design tokens
layout: design-tokens-overview
# The individual category pages are generated from tokens.njk; this page links to each of them.
eleventyNavigation:
  key: Design tokens
  order: 1
  # Show this page as a link in the navigation, with the category pages below it
  linked: true
---

Design tokens are named values for color, type, space and more. They replace hardcoded values such
as hex colors and pixel sizes, so every product stays consistent and a theme can change the look in
one place.

Use a token through its CSS custom property. Each category page lists every token with its name,
CSS property and value for the SL Ecosystem theme (light mode, desktop).

```css
background: var(--sl-color-background-primary-bold);
padding: var(--sl-space-200);
```
