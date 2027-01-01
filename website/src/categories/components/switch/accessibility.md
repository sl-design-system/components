---
title: Switch accessibility
tags: accessibility
eleventyNavigation:
  parent: Switch
  key: SwitchAccessibility
---
<section>

When designed with accessibility in mind, switches can be useful for users with disabilities, as they offer a clear and easily distinguishable way to change settings.

</section>

<section>

## Keyboard interactions

Navigating and using switch components with a keyboard is a seamless experience, ensuring accessibility for all users. Here's a breakdown of the keyboard interactions:

<div class="ds-table-wrapper">

|Command|Description|
|-|-|
|Tab|Pressing the 'Tab' key allows users to move focus to the switch. Once focused, they can activate the switch using the 'Space' key.|
|Space/Enter|When the switch is in focus, hitting the 'Enter' or 'Space' key toggles it between the 'on' and 'off' states. This intuitive action ensures that users can easily control the switch without the need for a mouse.|

{.ds-table .ds-table-align-top}

</div>

These keyboard interactions make switch components not only accessible but also user-friendly, catering to a diverse range of user needs and preferences.

</section>

<section> 

## WAI-ARIA

{{ 'aria-attributes' | recurringText }}

<div class="ds-table-wrapper">

|Attribute|Value|Description|
|-|-|-|
|`aria-label`|string|Can be added when the switch doesn't have a label text or label component connected with.|yes|
|`aria-disabled`|boolean|Announces the switch component as disabled with a screen reader. See [Note 1] below.|yes|
|`aria-labelledby`|string|When multiple switches are used to connect with single header that describes those switches.|yes|

{.ds-table .ds-table-align-top}

</div>

**Notes:**
1. The `aria-disabled` should not be used as a one-for-one replacement for the `disabled` attribute because they have different functionalities:

- `disabled` dims the switch visually, takes it out of the tab-focus sequence, prevents actions (click, enter) on it and announces it as 'dimmed' or 'disabled' in a screen reader.
- `aria-disabled` looks the same and also prevents all interactions, but keeps the switch in the tab-focus sequence. Use it when users need to be able to find the switch with the keyboard, for example to read why it is disabled.

When `disabled` is added to a switch component there is no need to also add `aria-disabled`. Everything `aria-disabled` does, `disabled` does as well. You can read more on the difference and in which scenarios which option might be preferable on the [MDN page about aria-disabled](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Attributes/aria-disabled).
</section>
