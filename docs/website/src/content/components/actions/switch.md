---
title: Switch
description: Lets the user turn a single setting on or off.
layout: component
eleventyNavigation:
  key: Switch
  parent: Actions
---

```html {.example .show-source}
<sl-switch>Enable notifications</sl-switch>
```

## Usage

`<sl-switch>` is a single on/off toggle. Use it for settings that take effect immediately, such as
enabling a feature. When the choice is part of a form that is submitted later, a
[checkbox](/components/form/checkbox) is usually more appropriate.

The label goes in the default slot.

### Anatomy

<doc-component-anatomy>
  <sl-switch checked size="lg">Enable notifications</sl-switch>
  <doc-component-anatomy-item selector="label" heading="Label">
    Describes the setting that the switch turns on or off.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(track)" heading="Track">
    Shows whether the setting is on or off through its position and color.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(handle)" heading="Handle">
    Slides from one end of the track to the other when the switch is toggled.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-icon" heading="Icon" optional>
    Reinforces the current state with a check or a cross.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Basic

```html {.example .show-source}
<sl-switch>Toggle me</sl-switch>
```

### Checked

```html {.example .show-source}
<sl-switch checked>On by default</sl-switch>
```

### Reverse

Add `reverse` to place the label before the toggle (for example to align it with other controls).

```html {.example .show-source}
<sl-switch reverse>Label on the left</sl-switch>
```

### Disabled

```html {.example .show-source .vertical}
<sl-switch disabled>Off</sl-switch>
<sl-switch disabled checked>On</sl-switch>
```

### Custom icons

Use the `icon-on` and `icon-off` attributes to show an icon inside the toggle for each state.

```html {.example .show-source}
<sl-switch icon-on="fas-moon-stars" icon-off="fas-sun-bright" aria-label="Dark mode"></sl-switch>
```

## API

See the [API reference](/api-reference/sl-switch) for all attributes and properties.
