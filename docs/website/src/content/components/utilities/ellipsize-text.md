---
title: Ellipsize text
description: Adds an ellipsis to text that overflows its container.
layout: component
eleventyNavigation:
  key: Ellipsize text
  parent: Utilities
---

```html {.example .show-source}
<sl-ellipsize-text style="width: 200px">
  This is a long text that should be truncated
</sl-ellipsize-text>
```

## Usage

`<sl-ellipsize-text>` truncates text that overflows its container with an ellipsis (…) and, when the
text is truncated, shows the full text in a tooltip on hover and focus. It watches its container for
size changes, so the truncation stays correct when the layout changes.

Use it wherever you have a fixed-width area that may contain text of unpredictable length, such as
table cells, list items or cards.

The component truncates based on the width of its container, so give it (or a parent) a constrained
width.

## Examples

### Basic

The first line is truncated and the full text is available in a tooltip. The second example has
plenty of room, so no ellipsis or tooltip is added.

```html {.example .show-source}
<sl-ellipsize-text style="width: 200px">
  This is a long text that should be truncated
</sl-ellipsize-text>
<sl-ellipsize-text style="width: 200px">Short text</sl-ellipsize-text>
```

## Accessibility

The truncation is visual only: the full text stays in the page, so screen readers always read all of
it, whether or not the ellipsis shows. The tooltip is a visual aid for sighted users and adds nothing
for screen reader users.

`<sl-ellipsize-text>` is not focusable itself, so the tooltip appears on focus only when the text
contains something focusable, such as a link. Keyboard users and users who cannot hover cannot read
truncated text otherwise. Don't truncate text people need to read in full to complete a task, and
offer another way to see it, such as a details view, where the text matters.

## API

See the [API reference](/api-reference/sl-ellipsize-text) for all attributes and properties.
