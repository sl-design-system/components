---
title: Spinner
description: Lets the user know that data or part of the page is loading.
layout: component
eleventyNavigation:
  key: Spinner
  parent: Status
---

```html {.example .show-source}
<sl-spinner></sl-spinner>
```

## Usage

`<sl-spinner>` indicates that something is loading when you don't know how long it will take. For
tasks where you can measure progress, use a [progress bar](/components/status/progress-bar) instead.

Use a spinner:

- when there is a delay in the response, to reassure users that their action is being processed;
- for asynchronous actions, such as submitting a form, so the system doesn't appear frozen while
  users wait.

Don't use a spinner:

- for very short, predictable delays (less than a second), or for actions with an immediately
  visible result, such as a toggle; there a spinner only distracts;
- while content is loaded or refreshed; show a [skeleton](/components/status/skeleton) of that
  content instead. A spinner does fit while a search runs, to show right away that it is processing.

Place the spinner in the part of the page that is being updated. If that isn't clear, place it where
you want the user's attention to be once loading is complete.

The spinner uses `currentColor`, so it takes the text color of its container — which makes it easy
to use inside buttons and other colored surfaces.

### Anatomy

<doc-component-anatomy>
  <sl-spinner size="4xl"></sl-spinner>
  <doc-component-anatomy-item selector=".fill" heading="Spin line">
    Rotates around the ring to show that something is being processed.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector=".track" heading="Track">
    The ring the spin line moves along.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Sizes

Use the `size` attribute to choose from `sm`, `md`, `lg`, `xl`, `2xl`, `3xl` and `4xl`.

```html {.example .show-source .horizontal}
<sl-spinner size="sm"></sl-spinner>
<sl-spinner size="md"></sl-spinner>
<sl-spinner size="lg"></sl-spinner>
<sl-spinner size="xl"></sl-spinner>
<sl-spinner size="2xl"></sl-spinner>
```

To give several spinners the same size, set the `--sl-spinner-size` custom property on them in your
CSS, instead of a `size` attribute on each.

```html {.example .show-source .horizontal}
<style>
  .spinner-row sl-spinner {
    --sl-spinner-size: 2.5rem;
  }
</style>
<div class="spinner-row">
  <sl-spinner></sl-spinner>
  <sl-spinner></sl-spinner>
</div>
```

### In a button

Because the spinner inherits the current text color, it sits naturally inside a button to indicate a
pending action.

```html {.example .show-source .horizontal}
<sl-button variant="primary">
  <sl-spinner></sl-spinner>
  Sending
</sl-button>
<sl-button fill="outline">
  <sl-spinner></sl-spinner>
  Sending
</sl-button>
```

## Accessibility

The spinner has no meaning for screen readers and is hidden from them (with `role="presentation"`
and `aria-hidden="true"`), so it can't tell users that something is loading or that loading is done.
Put that in text instead, such as the "Sending" label of the button above.

Set `aria-busy="true"` on the container whose content is loading. Use a live region (or the
[announcer](/components/utilities/announcer)) only when the user is waiting for feedback on their own
action, or for an error or warning that affects them.

When the user asks for reduced motion, the spinner turns slowly instead of stopping, so it doesn't
seem as if the process has stopped.
