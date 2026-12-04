---
title: Infotip
description: An info button that opens a popover with extra information.
layout: component
eleventyNavigation:
  key: Infotip
  parent: Utilities
---

`<sl-infotip>` is an info icon button that reveals additional information in a popover, most often
next to the label of a form field.

```html {.example .show-source}
<sl-form-field>
  <sl-label>
    Username
    <sl-infotip slot="infotip">This field requires a unique identifier used for account login.</sl-infotip>
  </sl-label>
  <sl-text-field placeholder="Username"></sl-text-field>
</sl-form-field>
```

## Usage

Use an infotip to offer optional, supporting context next to a label or piece of content, without
cluttering the interface. Information that every user needs belongs in the interface itself, for
example as the hint of a form field.

The infotip is designed for the `infotip` slot of `<sl-label>`, where it sits next to the label
text.

The content of the popover goes in the default slot, so it can be plain text or richer markup. The
popover does not block the rest of the page: users can keep working while it is open, and it closes
when they click outside it.

### Anatomy

<doc-component-anatomy>
  <sl-infotip size="lg">Your username is used to sign in.</sl-infotip>
  <doc-component-anatomy-item selector="::part(button)" heading="Trigger button">
    Opens and closes the popover with the extra information.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-icon" heading="Icon">
    Shows that more information is available; an info icon unless you provide your own.
  </doc-component-anatomy-item>
</doc-component-anatomy>

When opened, the infotip shows its content in a popover above the trigger button.

## Examples

### Size

Use the `size` attribute to change the size of the trigger button: `sm`, `md` (default) or `lg`.

```html {.example .show-source .horizontal}
<sl-infotip size="sm">A small infotip.</sl-infotip>
<sl-infotip size="md">A medium infotip.</sl-infotip>
<sl-infotip size="lg">A large infotip.</sl-infotip>
```

### Describes

Use the `describes` attribute to name what the infotip is about in the accessible name of its
button, when it is not part of a form field label; see [Accessibility](#accessibility).

```html {.example .show-source}
<span>Opening hours</span>
<sl-infotip describes="opening hours">The office is closed on public holidays.</sl-infotip>
```

### Custom icon

Use the `icon` slot to replace the default info icon.

```html {.example .show-source}
<sl-infotip>
  <sl-icon name="far-circle-question" slot="icon"></sl-icon>
  You can change the trigger icon through the icon slot.
</sl-infotip>
```

### Rich content

The default slot accepts any markup, not just text.

```html {.example .show-source}
<sl-infotip>
  <strong>Password requirements</strong>
  <ul style="margin: 0.25rem 0 0; padding-inline-start: 1.25rem;">
    <li>At least 8 characters</li>
    <li>One uppercase letter</li>
    <li>One number or special character</li>
  </ul>
</sl-infotip>
```

## Accessibility

The trigger is a button with the accessible name "More information". Focus stays on the button when
the popover opens; the content follows the button in the reading order, so screen reader users read
on to reach it, and Tab moves into any links or buttons in it. Escape or a click outside closes the
popover.

In the `infotip` slot of `<sl-label>`, the form field also makes the content the description of its
form control, so screen readers announce it when the control gets focus, without opening the
infotip. Keep the content short, since users hear it every time they reach the control.

What you need to do:

- When the infotip is not inside a form field label, set `describes` to what it is about, so the
  name becomes "More information about …" and users can tell several infotips apart.
- Place an infotip outside a form field directly after the content it explains, since nothing else
  links the two for screen readers.

### Keyboard interactions

| Key               | Action                                  |
| ----------------- | --------------------------------------- |
| `Tab`             | Moves focus to the trigger button.      |
| `Enter` / `Space` | Opens or closes the popover.            |
| `Escape`          | Closes the popover.                     |

