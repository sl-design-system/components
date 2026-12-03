---
title: Switch
description: Lets the user turn a single setting on or off.
layout: component
eleventyNavigation:
  key: Switch
  parent: Actions
---

`<sl-switch>` turns a single setting on or off, with the change taking effect immediately.

```html {.example .show-source}
<sl-switch>Enable notifications</sl-switch>
```

## Usage

Use a switch for a binary setting that users can control effortlessly, and that takes effect as soon as it is toggled, such as enabling a feature. Users see the result of the change right away.

When the choice is part of a form that is submitted later, a [checkbox](/components/form/checkbox) is usually more appropriate. To show or hide part of the interface, such as expanding a drawer or showing a menu, use a [toggle button](/components/actions/toggle-button) instead.

The label goes in the default slot. Keep it short; put a longer explanation of what happens when the setting is turned on or off in the `description` slot.

### Anatomy

<doc-component-anatomy>
  <sl-switch checked size="lg">
    Dyslexia-friendly font
    <span slot="description">Shows all text in a typeface that makes letters easier to tell apart.</span>
  </sl-switch>
  <doc-component-anatomy-item selector="::part(label)" heading="Label">
    Describes the setting that the switch turns on or off.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(description)" heading="Description" optional>
    Explains what happens when the setting is turned on or off.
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

### Size

Use the `size` attribute to change the size: `sm`, `md` (the default) or `lg`. The small switch has no icon in its handle.

```html {.example .show-source .vertical}
<sl-switch size="sm">Small</sl-switch>
<sl-switch size="md">Medium</sl-switch>
<sl-switch size="lg">Large</sl-switch>
```

### Description

Put extra information in the `description` slot, below the label. Use it instead of a label that spans several lines.

```html {.example .show-source}
<sl-switch>
  Personalized practice suggestions
  <span slot="description">We look at which exercises you find difficult to suggest what to practice next.</span>
</sl-switch>
```

### Infotip

Put an `<sl-infotip>` in the `infotip` slot to give more background on the setting, next to the label.

```html {.example .show-source}
<sl-switch>
  Personalized practice suggestions
  <sl-infotip slot="infotip">Your answers stay within your school, and are kept for the length of the school year.</sl-infotip>
</sl-switch>
```

### Reverse

By default the label comes before the toggle. Add `reverse` to show the toggle before the label. It is not meant for regular use, but is available for specific designs, such as inside a form field.

```html {.example .show-source}
<sl-switch reverse>Toggle before the label</sl-switch>
```

### Disabled

Use the `disabled` attribute to disable a switch: it is dimmed, cannot be toggled and is taken out of the tab order.

```html {.example .show-source .vertical}
<sl-switch disabled>Off</sl-switch>
<sl-switch disabled checked>On</sl-switch>
```

Use `aria-disabled="true"` instead when the switch should stay focusable, for example to explain with a tooltip why it is disabled. See [Accessibility](#accessibility).

```html {.example .show-source}
<sl-switch aria-disabled="true" tooltip="Only your teacher can change this setting.">Share my results</sl-switch>
```

### Custom icons

Use the `icon-on` and `icon-off` attributes to show an icon inside the toggle for each state.

```html {.example .show-source}
<sl-switch icon-on="fas-moon-stars" icon-off="fas-sun-bright" aria-label="Dark mode"></sl-switch>
```

## Accessibility

The switch renders a native checkbox with the `switch` role, so screen readers announce it as a switch that is on or off. The text in the default slot is its label, and the `description` slot is read as its description. Users move the focus to the switch with Tab, and toggle it with Space or Enter.

A switch without a visible label needs an accessible name: use `aria-label`, or the `tooltip` attribute, which labels the switch when nothing else does. When the switch already has a name, the tooltip becomes its description. When several switches share one heading, you can point `aria-labelledby` to it.

`disabled` dims the switch, blocks toggling and takes it out of the tab order. `aria-disabled="true"` also dims it, blocks toggling and makes screen readers announce it as disabled, but keeps it focusable, so users can still reach a tooltip that explains why. When you use `disabled` there is no need to also add `aria-disabled`.
