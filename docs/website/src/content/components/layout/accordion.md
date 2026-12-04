---
title: Accordion
description: A vertically stacked set of sections that can be expanded and collapsed.
layout: component
eleventyNavigation:
  key: Accordion
  parent: Layout
---

`<sl-accordion>` is a stack of collapsible sections, to organise related content and keep long pages
manageable.

```html {.example .show-source}
<sl-accordion>
  <sl-accordion-item summary="Section 1">Content of the first section.</sl-accordion-item>
  <sl-accordion-item summary="Section 2">Content of the second section.</sl-accordion-item>
</sl-accordion>
```

## Usage

Each section is an `<sl-accordion-item>` with a `summary` (the clickable header) and its content in
the default slot. For a header with more than plain text, use the `summary` slot instead of the
attribute.

Use an accordion to chunk a large amount of content and reduce clutter: show the headers first and
let users open the sections they need. Don't use it when users need to open most of the sections
anyway; then show all content upfront instead of hiding it.

### Anatomy

<doc-component-anatomy>
  <sl-accordion-item summary="What is a design system?" open style="inline-size: 400px;">
    A collection of reusable components and guidelines.
  </sl-accordion-item>
  <doc-component-anatomy-item selector="::part(icon)" heading="Indicator">
    Shows whether the section is expanded or collapsed.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(summary)" heading="Header">
    Shows the summary of the section and toggles it when clicked.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(panel)" heading="Content">
    Holds the content that is revealed when the section is expanded.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Basic

Add the `open` attribute to an item to have it expanded initially.

```html {.example .show-source}
<sl-accordion>
  <sl-accordion-item summary="What is a design system?" open>
    A design system is a collection of reusable components and guidelines that help teams build
    consistent products.
  </sl-accordion-item>
  <sl-accordion-item summary="Why use one?">
    It improves consistency, speeds up development and makes products easier to maintain.
  </sl-accordion-item>
  <sl-accordion-item summary="How do I get started?">
    Install the packages, import a theme, and start using the components.
  </sl-accordion-item>
</sl-accordion>
```

### Single

Add the `single` attribute so that opening one section automatically closes the others.

```html {.example .show-source}
<sl-accordion single>
  <sl-accordion-item summary="Section 1" open>Only one section can be open at a time.</sl-accordion-item>
  <sl-accordion-item summary="Section 2">Opening this one closes the others.</sl-accordion-item>
  <sl-accordion-item summary="Section 3">And so on.</sl-accordion-item>
</sl-accordion>
```

### Disabled

Add `disabled` to an item to prevent it from being opened or closed. A disabled header is skipped
when moving focus.

```html {.example .show-source}
<sl-accordion>
  <sl-accordion-item summary="Available section">This section can be opened.</sl-accordion-item>
  <sl-accordion-item summary="Disabled section" disabled>This section can't be opened.</sl-accordion-item>
</sl-accordion>
```

### Icon type

Use the `icon-type` attribute to switch the expand/collapse indicator between `plusminus` (default)
and `chevron`.

```html {.example .show-source}
<sl-accordion icon-type="chevron">
  <sl-accordion-item summary="Section 1" open>Uses a chevron indicator.</sl-accordion-item>
  <sl-accordion-item summary="Section 2">Uses a chevron indicator.</sl-accordion-item>
</sl-accordion>
```

### Summary extras

Use the `summary-extras` slot to add something after the summary, such as a status icon.

```html {.example .show-source}
<sl-accordion>
  <sl-accordion-item summary="Chapter 1: Fractions">
    <sl-icon name="circle-check-solid" slot="summary-extras"></sl-icon>
    You completed all exercises in this chapter.
  </sl-accordion-item>
  <sl-accordion-item summary="Chapter 2: Decimals">
    <sl-icon name="triangle-exclamation-solid" slot="summary-extras"></sl-icon>
    Three exercises left in this chapter.
  </sl-accordion-item>
</sl-accordion>
```

## Accessibility

Each header is a native `<summary>` with `aria-expanded`, so screen readers announce whether the
section is expanded or collapsed. The content is a region labelled by its header. A disabled item
gets `aria-disabled` and is removed from the tab order.

The expand/collapse indicator sits at the start of the header, so it stays close to the title for
users who zoom in or have low vision.

Keep the summary short and descriptive: it is the name of the section and of its region. An icon in
the `summary-extras` slot is hidden from screen readers by default; when it carries meaning, such as
a completed status, give it a `label` so screen reader users get that information too.

::: info
When you open or close an item from outside the accordion (for example with a button that sets
`open`), screen readers don't announce the change. Use the `announce()` function from
`@sl-design-system/announcer` to tell users the section was expanded or collapsed.
:::

### Keyboard interactions

Every header is a tab stop, and interactive elements inside an expanded section join the tab order.

| Key                         | Action                                      |
| --------------------------- | ------------------------------------------- |
| `Tab`                       | Moves focus to the next header.             |
| `Enter` / `Space`           | Expands or collapses the focused section.   |
| `Arrow Down` / `Arrow Up`   | Moves focus to the next or previous header. |
| `Home` / `End`              | Moves focus to the first or last header.    |
