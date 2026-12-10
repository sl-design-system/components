---
title: Button
description: Buttons are used to trigger an action or event.
layout: component
issueNumber: 2315
storybook: actions-button--basic
eleventyNavigation:
  key: Button
  parent: Actions
---

`<sl-button>` gives users a clear way to trigger an action, such as saving changes or submitting a form.

```html {.example .show-source}
<sl-button>Button</sl-button>
```

## Usage

Use a button when users need a clear and actionable way to start an operation in the interface.
For example, a "Submit" button in a form sends the user's input to a server, and a "Save" button saves changes in an application.

Do not use buttons for the items of a navigation or dropdown menu: buttons make menus look bulky. Use a [menu](/components/overlay/menu) or links instead.

::: info
Do not disable a button by default and leave it up to the user to figure out why the action is unavailable. Instead, provide an explanation using a tooltip or by including helper text next to the button.
:::

The `variant` says what kind of action it is, and the `fill` how essential it is.
Use a primary, solid button only once per section, for the main call to action; other combinations can appear more often. For example, on a page where the user confirms the participants of an activity:

- "Confirm participants" is primary and solid: it is the next step in the user flow and the reason the user is on the page.
- "Back" or "Cancel" is primary and outline: part of the main flow, but a secondary action.
- "Upload CSV" is secondary and outline: not part of the main flow, but it needs some emphasis.
- "Remove" is danger and outline: a destructive action outside the main flow.

When writing the label:

- Keep it short: ideally one or two words, at most four words and fewer than 20 characters.
- Start with a verb that describes the action, and make the result clear, using the same wording as elsewhere in the experience.
- Use sentence case, and leave out punctuation, exclamation points and emojis.

### Anatomy

<doc-component-anatomy>
  <sl-button size="lg" variant="primary">
    <sl-icon name="far-floppy-disk"></sl-icon>
    <span>Save changes</span>
  </sl-button>
  <doc-component-anatomy-item selector="span" heading="Text label" optional>
    Tells users what happens when they click or tap the button.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(button)" heading="Container">
    Gives the button its shape, fill and clickable area.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-icon" heading="Icon" optional>
    A visual cue that adds context to the label.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Variants

Use the `variant` attribute to indicate the urgency or sentiment of the action.

Primary
: The most important action on the page; the next step in the main user flow.

Secondary
: Secondary flows, or when there is no clear hierarchy (e.g. dashboards).

Success
: Confirming a successful or completed operation.

Info
: Neutral actions that provide additional context or information.

Warning
: Actions requiring caution or extra user confirmation.

Danger
: Irreversible or potentially destructive actions.

```html {.example .horizontal}
<sl-button variant="primary">Primary</sl-button>
<sl-button variant="secondary">Secondary</sl-button>
<sl-button variant="success">Success</sl-button>
<sl-button variant="info">Info</sl-button>
<sl-button variant="warning">Warning</sl-button>
<sl-button variant="danger">Danger</sl-button>
```

There is an additional `inverted` variant that is designed for use on dark backgrounds.

```html {.example .inverted}
<sl-button variant="inverted">Inverted</sl-button>
```

### Fill

Use the `fill` attribute to indicate how essential the action is.

Solid
: Essential actions that move the user forward in the flow.

Outline
: Important but optional; draws attention without blocking progress.

Ghost
: Suggestive or secondary actions that shouldn't distract from the main flow.

Link
: Informational actions, such as "Read more" or "View details".

```html {.example .horizontal}
<sl-button>Solid</sl-button>
<sl-button fill="outline">Outline</sl-button>
<sl-button fill="ghost">Ghost</sl-button>
<sl-button fill="link">Link</sl-button>
```

### Shape

Use the `shape` attribute to change the button's shape.

```html {.example .horizontal}
<sl-button>Square</sl-button>
<sl-button shape="pill">Pill</sl-button>
<sl-button aria-label="Smile" shape="pill">
  <sl-icon name="face-smile"></sl-icon>
</sl-button>
```

### Size

Buttons are available in three sizes:

- `sm` — Small, for compact UIs
- `md` — Medium, the default
- `lg` — Large, for prominent actions

```html {.example .horizontal}
<sl-button size="sm">Small</sl-button>
<sl-button size="md">Medium</sl-button>
<sl-button size="lg">Large</sl-button>
```

### Disabled

Use the `disabled` attribute to disable a button, or `aria-disabled="true"` to keep it focusable while the action is unavailable. See [Accessibility](#accessibility) for when to use which.

```html {.example .horizontal}
<sl-button disabled>Disabled</sl-button> <sl-button aria-disabled="true">Aria Disabled</sl-button>
```

### Icon

Icon buttons are used for actions that can be represented by an icon, such as "close" or "edit". An icon-only button has no visible text, so give it a name with the `tooltip` attribute or `aria-label`, see [Accessibility](#accessibility).

```html {.example .show-source .horizontal}
<sl-button tooltip="Edit">
  <sl-icon name="far-pen"></sl-icon>
</sl-button>
<sl-button fill="outline" tooltip="Edit">
  <sl-icon name="far-pen"></sl-icon>
</sl-button>
<sl-button fill="ghost" tooltip="Edit">
  <sl-icon name="far-pen"></sl-icon>
</sl-button>
```

### Command

The button component supports the [Invoker Commands API](https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API). This allows you to declaratively connect a button to another element and invoke a command on it, without needing any JavaScript.

Use the `command` attribute to specify the command to invoke, and the `commandfor` attribute to reference the `id` of the target element. The `id` must be in the same DOM scope as the button (i.e. the same document or shadow root). If you already have a JavaScript reference to the target element, you can set the `commandForElement` property directly instead.

::: info
Note that not all browsers support the Invoker Commands API yet. When in doubt, use the [invokers-polyfill](https://github.com/keithamus/invokers-polyfill) to ensure compatibility.
:::

Custom elements cannot use the same commands as native elements, but they can define their own custom commands. For example, the `<sl-dialog>` component defines a `--show-modal` command to open the dialog and a `--close` command to close it.

```html {.example}
<sl-button command="--show-modal" commandfor="invoker-dialog" variant="primary"> Open dialog </sl-button>
<sl-dialog id="invoker-dialog">
  <h1 slot="title">Commands Example</h1>
  <p>This dialog was opened without any JavaScript.</p>
  <sl-button command="--close" commandfor="invoker-dialog" slot="primary-actions"> Close </sl-button>
</sl-dialog>
```

## Accessibility

The button renders a native `<button>` element in its shadow DOM, so it is focusable and users activate it with Enter or Space.
ARIA attributes you set on `<sl-button>`, such as `aria-label`, `aria-labelledby`, `aria-describedby` and `aria-disabled`, are moved to that inner button, so assistive technologies read them.

The text of the button is its accessible name. An icon-only button has no visible text, so always give it a name:

- `tooltip`: on an icon-only button the tooltip becomes the button's label; on a button with text it becomes its description.
- `aria-label`: when you do not want a tooltip.
- `aria-labelledby`: the `id` of another element that serves as the label.

```html
<sl-button aria-label="Edit" fill="ghost">
  <sl-icon name="far-pen"></sl-icon>
</sl-button>
```

Keep the label concise and use `aria-describedby` for extra explanation. For example, a "Move to trash" button can point to a description such as "Items in the trash will be permanently removed after 30 days."

`disabled` and `aria-disabled="true"` both dim the button, block clicks and Enter/Space, and make screen readers announce the button as disabled. The difference:

- `disabled` takes the button out of the tab order and ignores all pointer events.
- `aria-disabled` keeps the button focusable and hoverable.

Use `aria-disabled` when users need to reach the button, for example to read a tooltip that explains why the action is unavailable. There is no need to set both; `disabled` already does everything `aria-disabled` does. Read more on the [MDN page about aria-disabled](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-disabled).

After activation, move the focus to where the user continues: into a dialog the button opens, back to the button that opened a dialog when it closes, or to the start of the next step in a wizard. When the action does not change the context, such as "Apply", the focus stays on the button.

For a button that switches between on and off, use a [toggle button](/components/actions/toggle-button) instead of adding `aria-pressed` yourself.
