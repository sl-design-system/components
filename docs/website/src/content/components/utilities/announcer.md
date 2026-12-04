---
title: Announcer
description: Announces live messages to screen readers.
layout: component
eleventyNavigation:
  key: Announcer
  parent: Utilities
---

```html
<sl-announcer></sl-announcer>
```

The announcer sends messages to assistive technology (such as screen readers) through an ARIA
[live region](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/ARIA_Live_Regions).
Use it to communicate things that happen visually but would otherwise go unnoticed by screen reader
users — for example "5 results found", "Item added to cart" or "Changes saved".

There should be a single `<sl-announcer>` instance on the page (typically in your app shell). All
components and code share that one instance, so you never create it more than once.

## Sending messages

### With the `announce` function

The simplest way to announce something is the `announce` helper. The second argument is the urgency:
`polite` (the default) waits until the user is idle, while `assertive` interrupts immediately.

```js
import { announce } from '@sl-design-system/announcer';

announce('Your changes have been saved.');
announce('Error: could not save your changes.', 'assertive');
```

### With an event

You can also announce a message by emitting the `sl-announce` event on `document.body`. This is
handy when you don't want a direct dependency on the announcer in your code.

```js
document.body.dispatchEvent(
  new CustomEvent('sl-announce', {
    detail: { message: 'Your changes have been saved.' }
  })
);
```

## Accessibility

The announcer renders two visually hidden live regions, one `polite` and one `assertive`, and adds
each message to the one that matches its urgency. A message stays in the region for 500 ms and is
then removed, so screen readers announce it once and it never piles up. The announcer has no visible
output and nothing to focus.

What you have to do:

- Add the `<sl-announcer>` to the page before the first message is sent; without it, messages go
  nowhere.
- Keep messages short and self-contained, and send them in the user's language.
- Use `polite` for almost everything. Keep `assertive` for errors and other messages that must
  interrupt the user.
- Only announce what screen reader users would otherwise miss. Don't repeat what is already read
  out, such as the text of the element that has focus.

::: info
Avoid sending messages too quickly after one another — screen readers may skip messages that arrive
in rapid succession.
:::

The same message is ignored while it is still in the live region, so a double announcement is not
read twice. To repeat a message on purpose, for example when the user triggers the same action
again, pass `true` as the third argument of `announce`, or `force: true` in the event's `detail`.

## API

See the [API reference](/api-reference/sl-announcer) for all attributes, properties and events.
