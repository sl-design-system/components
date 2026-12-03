---
title: Progress bar
description: Communicates the status of an ongoing process.
layout: component
eleventyNavigation:
  key: Progress bar
  parent: Status
---

```html {.example .show-source}
<sl-progress-bar value="60" label="Uploading file">Uploaded 60% of 100%</sl-progress-bar>
```

## Usage

`<sl-progress-bar>` shows the progress of a task. Use it when you can measure how far along
something is (for example an upload). When the duration is unknown, use the `indeterminate` state or
a [spinner](/components/status/spinner) instead.

Use a progress bar for:

- long operations, which take a considerable amount of time, so users stay informed of their status;
- system operations such as uploading and downloading files;
- quantitative information that can be expressed as a percentage, such as how much of their
  assignments students have completed.

Don't use a progress bar:

- while a lot of content is loading; show a [skeleton](/components/status/skeleton) of that content
  instead;
- for short actions that usually finish within 5 seconds; use a
  [spinner](/components/status/spinner) instead.

Set the progress with the `value` attribute (0–100), describe the task with the `label` attribute,
and optionally add helper text, such as the progress as a percentage or fraction, in the default
slot.

### Anatomy

<doc-component-anatomy>
  <sl-progress-bar value="40" label="Low disk space" variant="warning" style="inline-size: 260px">
    <span>40% of 100%</span>
  </sl-progress-bar>
  <doc-component-anatomy-item selector=".label" heading="Label" optional>
    Describes the task that is in progress.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-icon" heading="Status icon" optional>
    Communicates the outcome of the task when a variant is set.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="span" heading="Helper text" optional>
    Gives extra detail, such as how much has been completed as a percentage or fraction.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=".progress" heading="Indicator">
    Fills the track to show how far along the task is.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=".container" heading="Track">
    Shows the full length of the task, as a fixed reference for the indicator.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Basic

```html {.example .show-source .vertical}
<sl-progress-bar value="60" label="Uploading file">Uploaded 60% of 100%</sl-progress-bar>
```

### Variants

The `variant` attribute communicates the outcome of the task: `success`, `warning` or `error`.

```html {.example .show-source .vertical}
<sl-progress-bar value="100" label="Upload complete" variant="success">File uploaded</sl-progress-bar>
<sl-progress-bar value="40" label="Low disk space" variant="warning">40% of 100%</sl-progress-bar>
<sl-progress-bar value="50" label="Upload failed" variant="error">50% of 100%</sl-progress-bar>
```

### Colors

Use the `color` attribute for a decorative, non-semantic color such as `blue`, `green`, `orange`,
`purple`, `red`, `teal` or `yellow`.

```html {.example .show-source .vertical}
<sl-progress-bar value="60" label="Color blue" color="blue"></sl-progress-bar>
<sl-progress-bar value="60" label="Color purple" color="purple"></sl-progress-bar>
<sl-progress-bar value="60" label="Color teal" color="teal"></sl-progress-bar>
```

### Without a visible label

When the context already makes clear what the progress bar is for, you can leave out `label`. Give it
an `aria-label` instead; see [accessibility](#accessibility).

```html {.example .show-source .vertical}
<sl-progress-bar value="30" aria-label="Uploading file">30% of 100%</sl-progress-bar>
```

### Indeterminate

When you can't measure progress, add the `indeterminate` attribute to show continuous activity.

```html {.example .show-source .vertical}
<sl-progress-bar indeterminate label="Generating report">This may take a few minutes</sl-progress-bar>
```

## Accessibility

The progress bar has the `progressbar` role, with its value from 0 to 100; an indeterminate progress
bar has no value. The helper text and the current state (active, or the variant, such as success or
error) are its description, so the state isn't conveyed by the color and icon alone.

Always give the progress bar an accessible name: use `label`, or `aria-label` when there is no
visible label.

Screen readers announce the value as it changes, at most once every 1.5 seconds, and announce it
immediately when it reaches 100%, together with the state. An indeterminate progress bar has nothing
to announce, so tell users when the task is done.

If the task fails and will never reach 100%, tell screen reader users what happened and what they can
do about it, for example with an [inline message](/components/status/inline-message) or the
[announcer](/components/utilities/announcer).
