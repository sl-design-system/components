---
title: Inline message
description: Displays a message within the content of the page.
layout: component
eleventyNavigation:
  key: Inline message
  parent: Status
---

```html {.example .show-source}
<sl-inline-message variant="info">
  <h2 slot="title">Heads up</h2>
  The main content of the message.
</sl-inline-message>
```

## Usage

`<sl-inline-message>` is a prominent, in-page message that informs the user about the result of an
action or the state of a part of the interface. Unlike a toast, it stays in the layout next to the
content it relates to.

Use an inline message to:

- give additional context or supporting information about a particular part of the interface;
- give real-time feedback about what is going to happen, or what has just happened.

Don't use an inline message for:

- **Critical, system-level messages**, such as an error that causes a loss of functionality. These
  need immediate attention and shouldn't be buried in the flow of the page; use a component that
  interrupts the user, such as a [dialog](/components/overlay/dialog), instead.
- **Context for a single input**, such as a text field. An inline message there clutters the
  interface; use the hint of a [form field](/components/form/form-field) instead.
- **Interactive content**. An inline message only informs; putting buttons or links in it is
  confusing and causes accessibility problems. Use a [callout](/components/layout/callout) when you
  need interactive elements.

Put the main content in the default slot, and an optional heading in the `title` slot.

### Anatomy

<doc-component-anatomy>
  <sl-inline-message variant="info" style="inline-size: 420px">
    <span slot="title">Heads up</span>
    The main content of the message.
  </sl-inline-message>
  <doc-component-anatomy-item selector="::part(icon)" heading="Icon">
    Shows the tone of the message at a glance.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(title)" heading="Title" optional>
    A short heading that summarizes the message.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-button" heading="Close button" optional>
    Lets users dismiss the message.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(content)" heading="Content">
    The main body of the message.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="" heading="Container">
    Holds the message in the layout and colors it to match its variant.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Variants

The `variant` attribute sets the tone and icon.

Info
: General information (the default).

Success
: The successful completion of an action.

Warning
: A potential problem that needs attention.

Danger
: An error or issue that needs to be fixed.

```html {.example .show-source .vertical}
<sl-inline-message variant="info">An informational message.</sl-inline-message>
<sl-inline-message variant="success">Your changes have been saved.</sl-inline-message>
<sl-inline-message variant="warning">Your subscription expires soon.</sl-inline-message>
<sl-inline-message variant="danger">Something went wrong.</sl-inline-message>
```

### With a title and details

Use the `title` slot for a heading and the default slot for richer content.

```html {.example .show-source}
<sl-inline-message variant="danger">
  <h2 slot="title">Could not save your changes</h2>
  Please fix the following errors:
  <ul style="margin: 0.25rem 0 0; padding-inline-start: 1.25rem;">
    <li>Title is required</li>
    <li>End date must be after the start date</li>
  </ul>
</sl-inline-message>
```

### Indismissible

By default the message has a close button. Add `indismissible` to remove it for messages that should
stay visible.

```html {.example .show-source}
<sl-inline-message variant="info" indismissible>This message cannot be dismissed.</sl-inline-message>
```

### Size

By default (`size="auto"`) the message picks its size from its content: `lg` when it has a title or
its content spans more than two lines, `md` otherwise. Use the `size` attribute to set `sm`, `md` or
`lg` yourself; `sm` and `md` are not meant for a message with a title.

```html {.example .show-source .vertical}
<sl-inline-message size="sm">A small message.</sl-inline-message>
<sl-inline-message size="md">A medium message.</sl-inline-message>
```

### Custom icon

Use the `icon` slot to override the default variant icon.

```html {.example .show-source}
<sl-inline-message variant="info">
  <sl-icon slot="icon" name="far-circle-question"></sl-icon>
  This example shows a custom icon.
</sl-inline-message>
```

## Accessibility

When an inline message is added to the page, or its title or content changes, it announces the title
and content to screen reader users through the [announcer](/components/utilities/announcer):
politely, or assertively for the `danger` variant. You don't have to announce it yourself, and the
same text is not announced twice.

Use a heading element (such as `<h2>`) for the title, so screen readers announce it as a heading and
users can find out quickly what the message is about.

The variant icon is not announced, so make sure the text itself says what kind of message it is,
such as an error or a warning; don't rely on the color and icon alone.

The close button is labelled "Close". When the user dismisses the message, it emits an `sl-dismiss`
event and removes itself, which takes the focus away with it. Listen to that event and move the
keyboard focus to a logical place, such as the element that triggered the message.
