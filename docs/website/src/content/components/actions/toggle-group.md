---
title: Toggle group
description: Visually groups toggle buttons together.
layout: component
issueNumber: 2315
storybook: actions-toggle-group--basic
eleventyNavigation:
  key: Toggle group
  parent: Actions
---

`<sl-toggle-group>` connects a few related toggle buttons into one control, from which users pick one or more options, such as the text alignment in an editor.

```html {.example .show-source}
<sl-toggle-group aria-label="Text alignment">
  <sl-toggle-button aria-label="Align left">
    <sl-icon name="far-align-left" slot="default"></sl-icon>
    <sl-icon name="fas-align-left" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Justify">
    <sl-icon name="far-align-justify" slot="default"></sl-icon>
    <sl-icon name="fas-align-justify" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Align right">
    <sl-icon name="far-align-right" slot="default"></sl-icon>
    <sl-icon name="fas-align-right" slot="pressed"></sl-icon>
  </sl-toggle-button>
</sl-toggle-group>
```

## Usage

Use a toggle group to present a set of related options as a row of connected buttons, with clear feedback on which option is active. Common use cases include text alignment controls, view-mode selectors (such as list, table or chart), and filter options.

By default, only one button in the group can be active at a time. The group automatically deactivates the other buttons when a new one is pressed. Use the `multiple` attribute when users should be able to select more than one option at the same time, such as text formatting controls (bold, italic, underline).

Toggle groups are best suited for immediate, in-page state changes, where the interface reflects each change right away. If the selection needs to persist across sessions or navigation, use checkboxes, radio buttons, or a settings menu instead.

Avoid using toggle groups for unrelated actions. If the buttons perform actions that aren't directly related or affect different parts of the interface, users may think they are connected; use a [button bar](/components/actions/button-bar) or individual buttons instead.

Buttons can show an icon, a text label, or both. Icon-only buttons are compact and work well for familiar actions; text labels are clearer; combine both for important or less familiar options. Unpressed buttons show an outline icon and pressed buttons a filled one, and a text-only button shows a check mark when it is pressed.

A pre-selected option should reflect a recommended choice or the user's earlier selection.

### Anatomy

<doc-component-anatomy>
  <sl-toggle-group>
    <sl-toggle-button>Easy</sl-toggle-button>
    <sl-toggle-button pressed>Medium</sl-toggle-button>
    <sl-toggle-button>Hard</sl-toggle-button>
  </sl-toggle-group>
  <doc-component-anatomy-item selector="sl-toggle-button:not([pressed])" heading="Option">
    A toggle button for one of the choices in the group.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-toggle-button[pressed]" heading="Selected option">
    The active choice, filled in and marked with a check.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="" heading="Container">
    Connects the buttons into a single row with a shared border.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Fill

Use the `fill` attribute to control the visual style of all buttons in the group.

Outline
: A bordered style that draws attention without dominating the layout.

Solid
: A filled style that gives stronger visual weight to the selected state.

```html {.example .horizontal}
<sl-toggle-group fill="outline">
  <sl-toggle-button aria-label="Align left">
    <sl-icon name="far-align-left" slot="default"></sl-icon>
    <sl-icon name="fas-align-left" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Justify">
    <sl-icon name="far-align-justify" slot="default"></sl-icon>
    <sl-icon name="fas-align-justify" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Align right">
    <sl-icon name="far-align-right" slot="default"></sl-icon>
    <sl-icon name="fas-align-right" slot="pressed"></sl-icon>
  </sl-toggle-button>
</sl-toggle-group>

<sl-toggle-group fill="solid">
  <sl-toggle-button aria-label="Align left">
    <sl-icon name="far-align-left" slot="default"></sl-icon>
    <sl-icon name="fas-align-left" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Justify">
    <sl-icon name="far-align-justify" slot="default"></sl-icon>
    <sl-icon name="fas-align-justify" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Align right">
    <sl-icon name="far-align-right" slot="default"></sl-icon>
    <sl-icon name="fas-align-right" slot="pressed"></sl-icon>
  </sl-toggle-button>
</sl-toggle-group>
```

### Shape

Use the `shape` attribute to change the border radius of the group.

```html {.example .horizontal}
<sl-toggle-group>
  <sl-toggle-button aria-label="Align left">
    <sl-icon name="far-align-left" slot="default"></sl-icon>
    <sl-icon name="fas-align-left" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Justify">
    <sl-icon name="far-align-justify" slot="default"></sl-icon>
    <sl-icon name="fas-align-justify" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Align right">
    <sl-icon name="far-align-right" slot="default"></sl-icon>
    <sl-icon name="fas-align-right" slot="pressed"></sl-icon>
  </sl-toggle-button>
</sl-toggle-group>

<sl-toggle-group shape="pill">
  <sl-toggle-button aria-label="Align left">
    <sl-icon name="far-align-left" slot="default"></sl-icon>
    <sl-icon name="fas-align-left" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Justify">
    <sl-icon name="far-align-justify" slot="default"></sl-icon>
    <sl-icon name="fas-align-justify" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Align right">
    <sl-icon name="far-align-right" slot="default"></sl-icon>
    <sl-icon name="fas-align-right" slot="pressed"></sl-icon>
  </sl-toggle-button>
</sl-toggle-group>
```

### Size

Toggle groups are available in three sizes:

- `sm` — Small, for compact UIs
- `md` — Medium, the default
- `lg` — Large, for prominent controls

```html {.example .vertical}
<sl-toggle-group size="sm">
  <sl-toggle-button aria-label="Align left">
    <sl-icon name="far-align-left" slot="default"></sl-icon>
    <sl-icon name="fas-align-left" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Justify">
    <sl-icon name="far-align-justify" slot="default"></sl-icon>
    <sl-icon name="fas-align-justify" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Align right">
    <sl-icon name="far-align-right" slot="default"></sl-icon>
    <sl-icon name="fas-align-right" slot="pressed"></sl-icon>
  </sl-toggle-button>
</sl-toggle-group>

<sl-toggle-group size="md">
  <sl-toggle-button aria-label="Align left">
    <sl-icon name="far-align-left" slot="default"></sl-icon>
    <sl-icon name="fas-align-left" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Justify">
    <sl-icon name="far-align-justify" slot="default"></sl-icon>
    <sl-icon name="fas-align-justify" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Align right">
    <sl-icon name="far-align-right" slot="default"></sl-icon>
    <sl-icon name="fas-align-right" slot="pressed"></sl-icon>
  </sl-toggle-button>
</sl-toggle-group>

<sl-toggle-group size="lg">
  <sl-toggle-button aria-label="Align left">
    <sl-icon name="far-align-left" slot="default"></sl-icon>
    <sl-icon name="fas-align-left" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Justify">
    <sl-icon name="far-align-justify" slot="default"></sl-icon>
    <sl-icon name="fas-align-justify" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Align right">
    <sl-icon name="far-align-right" slot="default"></sl-icon>
    <sl-icon name="fas-align-right" slot="pressed"></sl-icon>
  </sl-toggle-button>
</sl-toggle-group>
```

### Multiple selection

By default, only one button can be active at a time (single-select). Use the `multiple` attribute to allow multiple buttons to be active simultaneously. In this mode, the group does not manage button state — toggling is handled independently by each button.

```html {.example}
<sl-toggle-group multiple>
  <sl-toggle-button aria-label="Bold">
    <sl-icon name="far-bold" slot="default"></sl-icon>
    <sl-icon name="fas-bold" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Italic">
    <sl-icon name="far-italic" slot="default"></sl-icon>
    <sl-icon name="fas-italic" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Underline">
    <sl-icon name="far-underline" slot="default"></sl-icon>
    <sl-icon name="fas-underline" slot="pressed"></sl-icon>
  </sl-toggle-button>
</sl-toggle-group>
```

### Text buttons

Toggle buttons inside a group can contain text instead of icons. This is useful for option selectors where the label needs to be explicit.

```html {.example}
<sl-toggle-group>
  <sl-toggle-button>Easy</sl-toggle-button>
  <sl-toggle-button>Medium</sl-toggle-button>
  <sl-toggle-button>Hard</sl-toggle-button>
</sl-toggle-group>
```

### Text with icons

Combine an icon and a text label within each button to provide both visual recognition and a clear textual description.

```html {.example}
<sl-toggle-group>
  <sl-toggle-button>
    <sl-icon name="far-align-left" slot="default"></sl-icon>
    <sl-icon name="fas-align-left" slot="pressed"></sl-icon>
    Left
  </sl-toggle-button>
  <sl-toggle-button>
    <sl-icon name="far-align-justify" slot="default"></sl-icon>
    <sl-icon name="fas-align-justify" slot="pressed"></sl-icon>
    Justify
  </sl-toggle-button>
  <sl-toggle-button>
    <sl-icon name="far-align-right" slot="default"></sl-icon>
    <sl-icon name="fas-align-right" slot="pressed"></sl-icon>
    Right
  </sl-toggle-button>
</sl-toggle-group>
```

### Chips

Use the `chips` attribute to render the buttons with space between them instead of as one connected row. Combine it with `shape="pill"` and `multiple` for a set of filter chips.

```html {.example}
<sl-toggle-group aria-label="Subjects" chips multiple shape="pill">
  <sl-toggle-button>Science</sl-toggle-button>
  <sl-toggle-button pressed>Math</sl-toggle-button>
  <sl-toggle-button>History</sl-toggle-button>
</sl-toggle-group>
```

### Disabled

Use the `disabled` attribute to disable the entire group and all of its buttons at once.

```html {.example}
<sl-toggle-group disabled>
  <sl-toggle-button aria-label="Align left">
    <sl-icon name="far-align-left" slot="default"></sl-icon>
    <sl-icon name="fas-align-left" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Justify">
    <sl-icon name="far-align-justify" slot="default"></sl-icon>
    <sl-icon name="fas-align-justify" slot="pressed"></sl-icon>
  </sl-toggle-button>
  <sl-toggle-button aria-label="Align right">
    <sl-icon name="far-align-right" slot="default"></sl-icon>
    <sl-icon name="fas-align-right" slot="pressed"></sl-icon>
  </sl-toggle-button>
</sl-toggle-group>
```

## Accessibility

The toggle group has the `group` role, and tells assistive technologies whether users can select one option or more: it adds the description "Select one" or, with `multiple`, "Select one or more". Each button announces whether it is pressed. Give the group a name with `aria-label`, or with `aria-labelledby` when a heading on the page already describes it.

Each `<sl-toggle-button>` needs its own accessible name. For icon-only buttons, use the `tooltip` attribute or `aria-label` on the button. See the [toggle button](/components/actions/toggle-button) for more on labeling.

### Keyboard interactions

Only one button in the group is in the tab sequence at a time. Users move between the buttons with the arrow keys.

| Key                       | Action                                                                                                     |
| ------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Tab                       | Moves the focus into the group, or out of it to the next focusable element.                                |
| Arrow Right / Arrow Left  | Moves the focus to the next or previous button. From the last button, the focus wraps to the first.        |
| Home / End                | Moves the focus to the first or last button.                                                               |
| Space / Enter             | Presses or releases the focused button. Without `multiple`, pressing it releases the other buttons.        |

Disabled buttons are skipped. When the whole group is `disabled`, it is left out of the tab order.
