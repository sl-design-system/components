---
title: Callout
description: Displays additional information, optionally with actions.
layout: component
eleventyNavigation:
  key: Callout
  parent: Layout
---

`<sl-callout>` is a prominent, in-page message that draws attention to information that should stay
visible, such as a tip or an important note.

```html {.example .justify-stretch .show-source}
<sl-callout variant="info">
  <h2 slot="title">Good to know</h2>
  The main content of the callout.
</sl-callout>
```

## Usage

Use a callout when guidance should stay visible because it remains relevant while the user keeps
working: a policy reminder or setup requirement, or a caution such as offline mode, unsaved changes or
incomplete setup. Place it at page level or within the section it relates to. Unlike an
[inline message](/components/status/inline-message), a callout is not dismissible, and it can hold an
action that resolves the situation or moves the task forward, such as a button to save or upload, or a
link to a settings page.

Don't use a callout:

- for short-lived feedback on a user or system action that users can safely ignore; use an
  [inline message](/components/status/inline-message) instead;
- when the user must complete several steps, compare options or follow a decision path; give that
  guidance its own page;
- when the situation is critical and must be resolved before continuing; use a
  [dialog](/components/overlay/dialog) to interrupt the flow.

Put the main content in the default slot and an optional heading in the `title` slot.

Keep the copy short: a brief statement and, if needed, one sentence about the consequence. Choose an
icon that reinforces the intent. Keep interactions simple: prefer a single button, use links only to
navigate to a related destination, and avoid competing actions.

::: info
The callout can't style links nested inside other elements in its content. If your application has
global link styles, or you nest links in `<p>` or `<div>` elements, include the `global.css` file from
your theme package so links always look right.
:::

### Anatomy

<doc-component-anatomy>
  <sl-callout variant="info" style="inline-size: 400px;">
    <span slot="title">Good to know</span>
    You can combine a title with body content for more detailed callouts.
  </sl-callout>
  <doc-component-anatomy-item selector="::part(icon)" heading="Icon">
    Reflects the variant; can be replaced through the <code>icon</code> slot.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(title)" heading="Title" optional>
    A short heading that summarises the message.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(content)" heading="Content">
    The main message of the callout.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="" heading="Container">
    Gives the callout its background and tone, based on the variant.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Variants

The `variant` attribute sets the tone and icon, to match the intent of the message.

Info
: Persistent guidance or contextual notes. This is the default.

Success
: A state or outcome that remains relevant in the layout.

Warning
: A risk, incomplete setup, or a condition that may affect outcomes.

Danger
: A problem that may block progress or needs attention.

```html {.example .justify-stretch .show-source .vertical}
<sl-callout variant="info">An informational callout.</sl-callout>
<sl-callout variant="success">Everything is working as expected.</sl-callout>
<sl-callout variant="warning">Be careful with this setting.</sl-callout>
<sl-callout variant="danger">This action has serious consequences.</sl-callout>
```

### With a title

```html {.example .justify-stretch .show-source}
<sl-callout variant="info">
  <h2 slot="title">Good to know</h2>
  You can combine a title with body content for more detailed callouts.
</sl-callout>
```

### Density

Use the `density` attribute to match the spacing to the content and the surrounding layout. Use
`default` on most pages, and `relaxed` for long text, less visual noise or touch-friendly layouts.

```html {.example .justify-stretch .show-source .vertical}
<sl-callout variant="info" density="default">A default-density callout.</sl-callout>
<sl-callout variant="info" density="relaxed">A relaxed callout with more spacing.</sl-callout>
```

### Custom icon

Use the `icon` slot to override the default variant icon.

```html {.example .justify-stretch .show-source}
<sl-callout variant="info">
  <sl-icon slot="icon" name="far-rocket"></sl-icon>
  This callout uses a custom icon.
</sl-callout>
```

### With actions

Put a button or link in the content when it resolves the situation or moves the task forward.

```html {.example .justify-stretch .show-source}
<sl-callout density="relaxed" variant="warning">
  <h2 slot="title">New learning module available</h2>
  <div style="display: flex; flex-direction: column; align-items: start; gap: 8px;">
    Your teacher has added a new module. Complete it before the end of the week to stay on track.
    <sl-button fill="outline" variant="warning">Start module</sl-button>
  </div>
</sl-callout>
```

## Accessibility

A callout is part of the static page layout, so it has no `alert` or `status` role and is not announced
when it appears. For messages that appear in response to user actions, use an
[inline message](/components/status/inline-message), which is announced to screen readers.

Use a heading element (such as `<h2>`) for the title, so screen readers announce it as a heading and
users can find the callout when navigating by headings. Pick a level that fits the structure of the
page.

The variant icon is decorative and hidden from screen readers, so the colour and icon alone don't tell
them it is a warning or an error. Make the intent clear in the title or text, for example "Unsaved
changes" rather than only "Note".
