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

The button renders a native `<button>` element in its shadow DOM, so it is focusable and users activate it with Enter or Space.
After activation, move the focus to where the user continues: into a dialog the button opens, back to the button that opened a dialog when it closes, or to the start of the next step in a wizard. When the action does not change the context, such as "Apply", the focus stays on the button.

Give the button an accessible name when it has no visible text, see [Icon](#icon). You can also use these ARIA attributes on `<sl-button>`:

- `aria-label`: the name of an icon-only button, when you do not use a tooltip.
- `aria-labelledby`: the `id` of another element that serves as the label.
- `aria-describedby`: the `id` of an element with extra explanation. A label should be concise, where a description gives more information, such as "Items in the trash will be permanently removed after 30 days." for a "Move to trash" button.
- `aria-disabled`: announces the button as disabled while keeping it focusable, see [Disabled](#disabled).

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

You can either use the `disabled` attribute to disable a button or set the `aria-disabled="true"` attribute for accessibility. Both will not trigger any events. The former will prevent the button from being focusable, while the latter will keep the button focusable but will indicate to assistive technologies that the action is unavailable.

```html {.example .horizontal}
<sl-button disabled>Disabled</sl-button> <sl-button aria-disabled="true">Aria Disabled</sl-button>
```

The `aria-disabled="true"` attribute should not be used as a one-for-one replacement for the `disabled` attribute because they have different functionalities.

Both:

- visually dim the button
- prevent actions (click, enter/space) on the button
- announce the button as 'dimmed' or 'disabled' in a screenreader

However, there are some differences:

- `disabled` takes the button out of the tab-focus sequence, `aria-disabled` does not
- `disabled` disables all pointer events, `aria-disabled` does not

The difference can be useful when you want to combine a disabled button with a tooltip. In that case you want the button to be focusable (so you can hover or tab to it) but you also want it to be dimmed and not clickable. In that case you would use `aria-disabled` instead of `disabled`.

When `disabled` is added to a button there is no need to also add `aria-disabled`; everything `aria-disabled` does, `disabled` does as well.

You can read more on the difference and in which scenarios which option might be preferable on the [MDN page about aria-disabled](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-disabled).

### Icon

Icon buttons are used for actions that can be represented by an icon, such as "close" or "edit". An icon-only button has no visible text, so always give it an accessible name. Use the `tooltip` attribute: on an icon-only button the tooltip becomes the button's label, on a button with text it becomes its description. Alternatively, use `aria-label`.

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
