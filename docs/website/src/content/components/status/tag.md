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

Use tags to:

- categorize and label content, so it is easier to find and filter, for example on a page, within a
  component or in search results; for instance lessons tagged with "Mathematics", "Science" or
  "History";
- let users create and manage their own labels, such as "Exam prep", "Homework" or "To review" on
  their notes or assignments.

Don't use a tag to show the status of a task or item, such as "In progress", "Completed" or
"Pending"; use a [badge](/components/status/badge) instead.

The tag's text goes in the default slot. When the text doesn't fit, it is truncated and the full text
is shown in a tooltip.

### Anatomy

<doc-component-anatomy>
  <sl-tag removable size="lg">Design</sl-tag>
  <doc-component-anatomy-item selector="::part(label)" heading="Label">
    The keyword, filter or selection the tag represents.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(button)" heading="Remove button" optional>
    Lets users clear the tag; the only interactive part of the tag.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="" heading="Container">
    Gives the tag its compact shape and background.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Variants

The `variant` attribute switches between the `neutral` (default) and `info` appearance.

```html {.example .show-source .horizontal}
<sl-tag>Neutral</sl-tag>
<sl-tag variant="info">Info</sl-tag>
```

### Sizes

Use the `size` attribute to choose `md` (default) or `lg`.

```html {.example .show-source .horizontal}
<sl-tag size="md">Medium</sl-tag>
<sl-tag size="lg">Large</sl-tag>
```

### Removable

Add the `removable` attribute to show a remove button. When the user removes the tag, it emits an
`sl-remove` event and then removes itself from the page.

```html {.example .show-source .horizontal}
<sl-tag removable>Removable</sl-tag>
```

### Disabled

Add the `disabled` attribute to make a removable tag non-interactive. Only disable a tag that is
removable; a tag without a remove button has nothing to disable.

```html {.example .show-source .horizontal}
<sl-tag disabled removable>Disabled</sl-tag>
```

### Tooltip

When the label is truncated, the tag shows the full label in a tooltip. Set the `tooltip` attribute
to show a tooltip with your own text instead.

```html {.example .show-source .horizontal}
<sl-tag style="max-inline-size: 200px">This is a very long label which overflows</sl-tag>
<sl-tag tooltip="Added by your teacher">Exam prep</sl-tag>
```

## Accessibility

A removable tag has a remove button, which is its only interactive part. The button's accessible
name includes the tag's label, such as "Remove tag 'History'", so you don't have to label it. A
disabled tag marks its remove button with `aria-disabled`, so it stays focusable and screen reader
users can still find it.

A tag with a tooltip can receive focus, so keyboard users can see the tooltip too; screen readers
read the tooltip text as the description of the tag.

When the tag is removed, the focus goes with it. Inside a [tag list](/components/status/tag-list)
the list moves the focus to a neighboring tag; for a removable tag on its own, listen to the
`sl-remove` event and move the focus to a logical place yourself.

To show several tags together, put them in a [tag list](/components/status/tag-list), which gives
them list semantics and arrow-key navigation.

### Keyboard interactions

| Key                  | Action                                              |
| -------------------- | --------------------------------------------------- |
| `Enter`/`Space`      | Removes the tag when the remove button has focus.   |
| `Delete`/`Backspace` | Removes the tag when the remove button has focus.   |
