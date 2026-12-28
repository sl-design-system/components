---
title: Inline message accessibility
tags: accessibility
eleventyNavigation:
  parent: Inline message
  key: InlineMessageAccessibility
---

<section>

## Announcements
When an inline message is added to the page, for example after a form is not filled in correctly or when the connection is lost, it automatically announces its title and content to screen reader users. Do not announce the message yourself, because screen reader users would then hear it twice.

The component does not announce that it has been closed. Make sure the keyboard focus lands on a logical place after the message is closed, or use [`document.ariaNotify()`](https://developer.mozilla.org/en-US/docs/Web/API/Document/ariaNotify) to inform users. When the message is closed with its close button, you can do this in an event handler that listens to the `sl-dismiss` event on the inline message.

Here you can find [an example of a dynamically added inline message](https://storybook.sanomalearning.design/?path=/story/feedback-status-inline-message--dynamic).

</section>

<section>

## Inline message title

We recommend using a heading element (e.g. `<h2>`) for the Inline message title.
This way, screen readers announce it as a heading, making it easier to find and understand what the inline message is about.

</section>

<section>

## WAI-ARIA

{{ 'aria-attributes-no-list' | recurringText }}

</section>
