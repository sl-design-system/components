---
title: Tag
description: A compact label, for example for a keyword or a selection.
layout: component
eleventyNavigation:
  key: Tag
  parent: Status
---

```html {.example .show-source}
<sl-tag>Tag label</sl-tag>
```

## Usage

`<sl-tag>` is a compact label that represents a keyword, filter or selection. Tags are often
removable, so users can clear individual selections. To show several tags together, use the
[tag list](/components/status/tag-list).

The tag's text goes in the default slot.

### Anatomy

<doc-component-anatomy>
  <sl-tag removable size="lg">Design</sl-tag>
  <doc-component-anatomy-item selector="::part(label)" heading="Label">
    The keyword, filter or selection the tag represents.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(button)" heading="Remove button" optional>
    Lets users clear the tag.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="" heading="Container">
    Gives the tag its compact shape and background.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Variants

The `variant` attribute switches between the `default` and `info` appearance.

```html {.example .show-source .horizontal}
<sl-tag>Default</sl-tag>
<sl-tag variant="info">Info</sl-tag>
```

### Sizes

Use the `size` attribute to choose `md` (default) or `lg`.

```html {.example .show-source .horizontal}
<sl-tag size="md">Medium</sl-tag>
<sl-tag size="lg">Large</sl-tag>
```

### Removable

Add the `removable` attribute to show a remove button. The tag emits an event when the user removes
it.

```html {.example .show-source .horizontal}
<sl-tag removable>Removable</sl-tag>
```

### Disabled

Add the `disabled` attribute to make a tag non-interactive.

```html {.example .show-source .horizontal}
<sl-tag disabled>Disabled</sl-tag>
<sl-tag disabled removable>Disabled</sl-tag>
```

## API

See the [API reference](/api-reference/sl-tag) for all attributes, properties and events.
