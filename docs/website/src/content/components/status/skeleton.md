---
title: Skeleton
description: A placeholder shown while content is loading.
layout: component
eleventyNavigation:
  key: Skeleton
  parent: Status
---

```html {.example .show-source}
<sl-skeleton style="width: 200px; height: 1rem;"></sl-skeleton>
```

## Usage

`<sl-skeleton>` is a placeholder that mimics the shape of content while it is loading. Showing the
rough layout up front reduces the perceived loading time and avoids large layout shifts when the
real content arrives.

Use a skeleton:

- while data is being fetched, for example a skeleton list before the actual items load;
- during page transitions or navigation, to show that content is on its way;
- as a placeholder for images that take time to load.

Don't use a skeleton when it might mislead users, such as for content or a feature that won't load.
For a short wait that doesn't replace content, use a [spinner](/components/status/spinner); when
you can measure the progress of a task, use a [progress bar](/components/status/progress-bar).

A skeleton is a block element, so it takes the full width of its container. Size it with regular CSS
(`width`/`height` or `inline-size`/`block-size`) so it matches the content it stands in for.

### Anatomy

<doc-component-anatomy>
  <sl-skeleton style="width: 240px; height: 1rem;"></sl-skeleton>
  <doc-component-anatomy-item selector="" heading="Placeholder">
    Takes the shape and size of the content that is loading, and animates to show that it is on its
    way.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Effects

The `effect` attribute controls the loading animation: `shimmer` (default), `sheen`, `pulse` or
`none`.

```html {.example .show-source .vertical}
<sl-skeleton effect="none" style="width: 80%; height: 1rem;"></sl-skeleton>
<sl-skeleton effect="shimmer" style="width: 80%; height: 1rem;"></sl-skeleton>
<sl-skeleton effect="sheen" style="width: 80%; height: 1rem;"></sl-skeleton>
<sl-skeleton effect="pulse" style="width: 80%; height: 1rem;"></sl-skeleton>
```

### Shapes

Use `variant="circle"` for avatars and other round content. By default the skeleton is rectangular.

```html {.example .show-source .horizontal}
<sl-skeleton variant="circle" style="width: 2.5rem; height: 2.5rem;"></sl-skeleton>
<sl-skeleton style="width: 200px; height: 1rem;"></sl-skeleton>
```

### Composing a placeholder

Combine several skeletons to mirror the layout of the content that is loading, and label the group
with `aria-label` on the wrapping element (see [accessibility](#accessibility)).

```html {.example .show-source}
<section aria-label="Loading profile" style="display: grid; grid-template-columns: auto 1fr; align-items: center; gap: 0.5rem 0.75rem; width: 60%;">
  <sl-skeleton variant="circle" style="width: 2.5rem; height: 2.5rem;"></sl-skeleton>
  <sl-skeleton style="height: 1.25rem;"></sl-skeleton>
  <sl-skeleton style="grid-column: 1 / -1; height: 1rem;"></sl-skeleton>
  <sl-skeleton style="grid-column: 1 / -1; width: 80%; height: 1rem;"></sl-skeleton>
  <sl-skeleton style="grid-column: 1 / -1; width: 60%; height: 1rem;"></sl-skeleton>
</section>
```

## Accessibility

A skeleton sets `aria-busy="true"` on itself, but it has no text, so on its own it tells screen
reader users nothing. It has no role that can carry a name, so an `aria-label` on the skeleton
itself is not reliably announced. Wrap the skeletons in an element that can be named and say what is
loading there, such as `<section aria-label="Loading subjects">`.

A skeleton doesn't announce when the content has loaded. When the user is waiting for that content,
for example after a search, let them know it has arrived, for example with the
[announcer](/components/utilities/announcer).

The loading animation only plays when the user has not asked for reduced motion.
