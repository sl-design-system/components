---
title: Tag list
description: Groups several tags, optionally collapsing the ones that don't fit behind a counter.
layout: component
eleventyNavigation:
  key: Tag list
  parent: Status
---

```html {.example .show-source}
<sl-tag-list aria-label="Subjects">
  <sl-tag>Mathematics</sl-tag>
  <sl-tag>History</sl-tag>
  <sl-tag>Biology</sl-tag>
</sl-tag-list>
```

## Usage

`<sl-tag-list>` displays a collection of [tags](/components/status/tag) together, for example the
subjects of a course or the options selected in a filter. Place `<sl-tag>` elements in the default
slot. By default the tags wrap onto multiple lines; with `stacked`, tags that don't fit are collapsed
behind a counter.

Keep a list consistent: use either static tags or removable tags in one list, never a mix of both.

### Anatomy

<doc-component-anatomy>
  <sl-tag-list stacked style="inline-size: 280px">
    <sl-tag>Design</sl-tag>
    <sl-tag>Development</sl-tag>
    <sl-tag>Research</sl-tag>
    <sl-tag>Accessibility</sl-tag>
    <sl-tag>Testing</sl-tag>
  </sl-tag-list>
  <doc-component-anatomy-item selector=".stack" heading="Counter" optional>
    Shows how many tags are hidden because they don't fit; its tooltip lists them.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-tag:last-child" heading="Tag">
    One of the tags in the list.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Variants and sizes

The `variant` (`neutral` or `info`) and `size` (`md` or `lg`) attributes apply to all tags in the
list.

```html {.example .show-source .vertical}
<sl-tag-list variant="info">
  <sl-tag>Info 1</sl-tag>
  <sl-tag>Info 2</sl-tag>
  <sl-tag>Info 3</sl-tag>
</sl-tag-list>
<sl-tag-list size="lg">
  <sl-tag>Large 1</sl-tag>
  <sl-tag>Large 2</sl-tag>
  <sl-tag>Large 3</sl-tag>
</sl-tag-list>
```

### Removable

Add `removable` to each tag to let users remove them, for example to clear selected filters. Use the
arrow keys to move between the remove buttons.

```html {.example .show-source}
<sl-tag-list aria-label="Selected subjects">
  <sl-tag removable>Mathematics</sl-tag>
  <sl-tag removable>History</sl-tag>
  <sl-tag removable>Biology</sl-tag>
</sl-tag-list>
```

### Disabled

Add the `disabled` attribute to the list to disable all removable tags in it.

```html {.example .show-source}
<sl-tag-list aria-label="Selected subjects" disabled>
  <sl-tag removable>Mathematics</sl-tag>
  <sl-tag removable>History</sl-tag>
  <sl-tag removable>Biology</sl-tag>
</sl-tag-list>
```

### Stacked

Add the `stacked` attribute to keep the tags on a single line. Tags that don't fit are hidden behind
a counter that shows how many there are; its tooltip lists the hidden tags, and screen readers
announce them.

```html {.example .show-source}
<sl-tag-list aria-label="Selected subjects" stacked style="inline-size: 400px">
  <sl-tag removable>Mathematics</sl-tag>
  <sl-tag removable>Geography</sl-tag>
  <sl-tag removable>Physics</sl-tag>
  <sl-tag removable>Biology</sl-tag>
  <sl-tag removable>Chemistry</sl-tag>
  <sl-tag removable>Computer Science</sl-tag>
  <sl-tag removable>English</sl-tag>
</sl-tag-list>
```

## Accessibility

The tag list has the `list` role and gives each tag the `listitem` role. Label the list with
`aria-label`, or with `aria-labelledby` when a heading on the page describes it, so users know what
the tags stand for, such as "Selected subjects".

Each remove button already has a name that includes the tag's label, and a description that tells
screen reader users to move between the tags with the arrow keys. In a stacked list, the counter
describes the hidden tags, so screen reader users hear which tags don't fit.

### Keyboard interactions

In a list of removable tags, only one remove button is in the tab order at a time. In a stacked list,
the counter is part of the navigation too, and only visible tags can be reached.

| Key                        | Action                                                                          |
| -------------------------- | ------------------------------------------------------------------------------- |
| `Tab`                      | Moves the focus to the first remove button in the list.                         |
| `Arrow Right`/`Arrow Left` | Moves the focus to the next or previous remove button, looping at either end.   |
| `Home`/`End`               | Moves the focus to the first or last remove button.                             |
| `Enter`/`Space`            | Removes the tag whose remove button has focus.                                  |
| `Delete`/`Backspace`       | Removes the tag whose remove button has focus.                                  |

After a tag is removed, the focus moves to the previous tag in the list (or the next one, when the
first tag was removed).
