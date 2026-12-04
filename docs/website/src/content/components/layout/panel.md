---
title: Panel
description: A container that can be collapsed and expanded.
layout: component
eleventyNavigation:
  key: Panel
  parent: Layout
---

`<sl-panel>` is a container with a heading and an area for actions, used to group related content into
a labelled section that can optionally be collapsed.

```html {.example .show-source}
<sl-panel heading="Panel heading">
  <sl-button fill="ghost" slot="actions" aria-label="Remove">
    <sl-icon name="far-trash"></sl-icon>
  </sl-button>
  Panel content goes here.
</sl-panel>
```

## Usage

Use a panel to:

- wrap a part of the page, such as the tools for "Lesson details", so the header acts as a clear
  anchor. Panels can be nested to group subtopics and local controls inside a parent section; each
  keeps its own header and state;
- progressively reveal controls (filters, advanced settings, long forms) or dense supporting details
  (explanations, specs, logs) that don't need to be visible all the time. Keep them collapsed by
  default and let users expand them on demand.

Don't use a panel:

- for simple, short, non-interactive information; use a plain section or a
  [card](/components/layout/card) to avoid unnecessary chrome;
- to hide error messages or critical information in a collapsed panel; keep those visible;
- to switch between sections of an app or page. A panel doesn't manage the URL, deep links or
  history. It can contain links, but should not drive routing.

To let users expand and collapse a stack of sections, consider an
[accordion](/components/layout/accordion).

Set the heading with the `heading` attribute (or the `heading` slot for richer content), put the
content in the default slot, and place buttons in the `actions` slot. They are shown in a tool bar,
which moves actions into a menu when there is not enough space. Use `fill` to switch the actions
between `ghost` (default) and `outline`. To show something else than the tool bar, such as a badge,
use the `aside` slot instead.

### Anatomy

<doc-component-anatomy>
  <sl-panel heading="Panel heading" collapsible style="inline-size: 400px;">
    <sl-icon slot="prefix" name="far-rocket"></sl-icon>
    <sl-badge slot="suffix" color="green">Active</sl-badge>
    <sl-button fill="ghost" slot="actions" aria-label="Settings">
      <sl-icon name="far-gear"></sl-icon>
    </sl-button>
    Panel content goes here.
  </sl-panel>
  <doc-component-anatomy-item selector="sl-button.toggle" heading="Toggle" optional>
    Expands and collapses the panel when it is collapsible.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="[slot=prefix]" heading="Prefix" optional>
    An icon before the heading that gives quick context.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(titles)" heading="Heading">
    Names the content and sets the hierarchy for scanning.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="[slot=suffix]" heading="Suffix" optional>
    A badge after the heading for a count, status or short label.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="[slot=actions]" heading="Actions" optional>
    Tools related to this section, such as edit, add or a menu. Keep them few and contextual.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(header)" heading="Header">
    Frames the heading and actions; holds the toggle when the panel is collapsible.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(content)" heading="Content">
    The information and controls of the section, hidden when the panel is collapsed.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="" heading="Container">
    Holds the header and content together as one section.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Basic

```html {.example .show-source}
<sl-panel heading="Panel heading">
  <sl-button fill="ghost" slot="actions" aria-label="Settings">
    <sl-icon name="far-gear"></sl-icon>
  </sl-button>
  Panel content goes here.
</sl-panel>
```

### Collapsible

Add `collapsible` to let the user expand and collapse the panel, and `collapsed` to have it start
collapsed.

```html {.example .show-source .vertical}
<sl-panel heading="Collapsible panel" collapsible>
  Use the button next to the heading to collapse this panel.
</sl-panel>
<sl-panel heading="Collapsed panel" collapsible collapsed>
  This panel starts collapsed.
</sl-panel>
```

Use `toggle-placement="end"` to put the toggle after the heading instead of before it.

```html {.example .show-source}
<sl-panel heading="Toggle at the end" collapsible toggle-placement="end">
  The toggle is placed at the end of the header.
</sl-panel>
```

### Prefix and suffix

Use the `prefix` slot for a small icon that conveys the purpose of the section, and the `suffix` slot
for a compact status or count, such as "3", "Beta" or "New". Use them sparingly to keep headings
short and readable.

```html {.example .show-source}
<sl-panel heading="With a prefix and suffix">
  <sl-icon slot="prefix" name="far-rocket"></sl-icon>
  <sl-badge slot="suffix" color="green">Active</sl-badge>
  Panel content goes here.
</sl-panel>
```

### Density

Use the `density` attribute to tune the spacing. Choose it per layout context and keep it consistent
within a section.

Default
: Compact spacing for data-heavy views, dashboards, or several panels in a column; reduces scrolling.

Relaxed
: More padding for readability in content-first screens, forms, or panels with mixed media.

```html {.example .show-source .vertical}
<sl-panel heading="Default density">Panel content goes here.</sl-panel>
<sl-panel heading="Relaxed density" density="relaxed">Panel content goes here.</sl-panel>
```

### Elevation

Use the `elevation` attribute to signal layering and emphasis relative to the page background.

None
: A flat surface (default), for inline sections that blend with the page.

Raised
: Separates the panel from busy backgrounds, or gives grouped controls visual priority.

Sunken
: An inset surface, for a panel that must stand apart from the elements around it.

```html {.example .show-source .vertical}
<sl-panel heading="No elevation">Panel content goes here.</sl-panel>
<sl-panel heading="Raised" elevation="raised">Panel content goes here.</sl-panel>
<sl-panel heading="Sunken" elevation="sunken">Panel content goes here.</sl-panel>
```

### Border and divider

Add `divider` to draw a line between the header and the content; it is only visible when the panel is
expanded. Add `no-border` to remove the border around the panel.

```html {.example .show-source .vertical}
<sl-panel heading="With a divider" divider collapsible>Panel content goes here.</sl-panel>
<sl-panel heading="Without a border" no-border>Panel content goes here.</sl-panel>
```

### Content without padding

Set the `--sl-panel-content-padding` custom property to `0` for content that should run edge to edge,
such as a table.

```html {.example .show-source}
<sl-panel heading="Edge to edge" style="--sl-panel-content-padding: 0;">
  <img src="https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?q=80&w=800&auto=format&fit=crop" alt="" style="display: block; inline-size: 100%;" />
</sl-panel>
```

## Accessibility

A collapsible panel has a toggle button with `aria-expanded`, labelled "Expand panel" or "Collapse
panel". The content becomes a region labelled by the heading, and while collapsed it is hidden from
screen readers and can't be focused. A panel that is not collapsible adds no roles.

The `heading` attribute shows text, not a heading element, so screen readers don't list it when users
navigate by headings. When the panel marks a section of the page, put a heading element with a level
that fits the page in the `heading` slot:

```html
<sl-panel collapsible>
  <h2 slot="heading">Lesson details</h2>
  Panel content goes here.
</sl-panel>
```

Give icon-only buttons in the `actions` slot an `aria-label`, as in the examples on this page.

All interactive elements in the header, including the toggle and the actions, are reachable with
`Tab` and operated with `Enter` or `Space`. The toggle is the first focusable element of a
collapsible panel.

::: info
When you collapse or expand a panel from outside (for example with a button that sets `collapsed`),
screen readers don't announce the change. Use the `announce()` function from
`@sl-design-system/announcer` to tell users the panel was expanded or collapsed.
:::
