---
title: Badge
description: Displays a small amount of information, such as a status or a count.
layout: component
eleventyNavigation:
  key: Badge
  parent: Status
---

```html {.example .show-source}
<sl-badge>Status</sl-badge>
```

## Usage

`<sl-badge>` is a small label used to highlight a status, category or count next to other content.
It draws attention to a short piece of information without taking up much space, such as a new
notification, important content or a change in status.

Badges are visual cues, not controls: don't make them interactive. Pair each badge with a single
item, so it is clear which content it belongs to.

::: info
The `variant` attribute is deprecated. Use the `color` attribute instead — existing variants are
mapped to the matching color.
:::

### Anatomy

<doc-component-anatomy>
  <sl-badge color="green" emphasis="bold" size="lg">
    <sl-icon name="check"></sl-icon>
    <span>Approved</span>
  </sl-badge>
  <doc-component-anatomy-item selector="sl-icon" heading="Icon" optional>
    A visual cue that reinforces the status.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="span" heading="Label" optional>
    The short status, category or count the badge highlights.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="" heading="Container">
    Gives the badge its compact shape and color.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Colors

Use the `color` attribute to convey meaning. Available colors are `blue`, `green`, `grey`,
`orange`, `purple`, `red`, `teal` and `yellow`.

```html {.example .show-source .horizontal}
<sl-badge color="blue">Blue</sl-badge>
<sl-badge color="green">Green</sl-badge>
<sl-badge color="grey">Grey</sl-badge>
<sl-badge color="orange">Orange</sl-badge>
<sl-badge color="purple">Purple</sl-badge>
<sl-badge color="red">Red</sl-badge>
<sl-badge color="teal">Teal</sl-badge>
<sl-badge color="yellow">Yellow</sl-badge>
```

### Emphasis

The `emphasis` attribute switches between a `subtle` (default) and a `bold` appearance.

Subtle
: Information that is important but not critical, such as supplementary details, status indicators
or minor distinctions.

Bold
: Information that is crucial or needs immediate attention, such as urgent notifications, critical
alerts or high-priority indicators.

```html {.example .show-source .horizontal}
<sl-badge color="green" emphasis="subtle">Subtle</sl-badge>
<sl-badge color="green" emphasis="bold">Bold</sl-badge>
```

### Sizes

Use the `size` attribute to pick `sm`, `md` (default) or `lg`. The small size is only meant for a
badge on an [avatar](/components/status/avatar); don't use it elsewhere.

```html {.example .show-source .horizontal}
<sl-badge color="blue" size="sm"></sl-badge>
<sl-badge color="blue" size="md">Medium</sl-badge>
<sl-badge color="blue" size="lg">Large</sl-badge>
```

### Count and icon

A badge can also hold a number or a single icon, which makes it useful as a counter.

```html {.example .show-source .horizontal}
<sl-badge color="red" emphasis="bold">8</sl-badge>
<sl-badge color="green" emphasis="bold">
  <sl-icon name="check"></sl-icon>
</sl-badge>
<sl-badge color="blue" emphasis="bold">100</sl-badge>
```

## Accessibility

A badge has no role of its own: screen readers read its text as part of the surrounding content.
Place it right next to the item it belongs to, so that text makes sense in context.

Don't use color alone to convey meaning, since some users can't tell colors apart or use a screen
reader. Make sure the label says what the badge means. A count or an icon on its own often doesn't,
so add visually hidden text; for an empty badge, put the full description in that text.

```html
<sl-badge color="red" emphasis="bold">
  8
  <span class="visually-hidden">new messages</span>
</sl-badge>
```

When the badge content updates while the user is on the page, such as a count of new messages, give
it `role="status"` so screen readers announce the change.
