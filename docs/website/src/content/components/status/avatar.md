---
title: Avatar
description: Shows a picture, initials or an icon to recognize a person or object.
layout: component
eleventyNavigation:
  key: Avatar
  parent: Status
---

```html {.example .show-source}
<sl-avatar display-name="Lynn Smith"></sl-avatar>
```

## Usage

`<sl-avatar>` shows a picture, initials or icon to give a quickly recognizable representation of a
user. When no picture is available it falls back to the initials, which are derived automatically
from the display name.

Set a picture with the `picture-url` attribute. While the image loads, or if it fails, the avatar
shows the initials instead.

```html
<sl-avatar
  display-name="Lynn Smith"
  picture-url="https://sanomalearning.design/avatars/lynn.png"></sl-avatar>
```

Use an avatar to:

- show a user's profile picture, which puts a face to a name and gives users a sense of ownership
  when they see their own;
- represent people in a list, such as contacts, students or teachers, so users can recognize an
  entry at a glance.

Keep avatars in support of the content: they should help users recognize people, not distract from
the essential information on the page.

::: info
Only link an avatar (with `href`) to navigate to another page, such as the user's profile. Users
expect a clickable avatar to take them somewhere, so don't use it to trigger an action.
:::

### Anatomy

<doc-component-anatomy>
  <sl-avatar display-name="Lynn Smith" size="lg">
    <sl-badge slot="badge" color="green" emphasis="bold" size="sm"></sl-badge>
    <span>Teacher</span>
  </sl-avatar>
  <doc-component-anatomy-item selector="::part(picture)" heading="Picture">
    Shows the user's photo, initials or an icon.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="sl-badge" heading="Badge" optional>
    Shows the status of the user.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(name)" heading="Name" optional>
    The display name of the user; it can link to another page.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="span" heading="Subheading" optional>
    Adds essential information about the user in the context of the page, such as their role.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Sizes

Use the `size` attribute to choose from `sm`, `md` (default), `lg`, `xl`, `2xl`, `3xl` and `4xl`.

```html {.example .show-source .horizontal}
<sl-avatar display-name="Lynn Smith" size="sm" image-only></sl-avatar>
<sl-avatar display-name="Lynn Smith" size="md" image-only></sl-avatar>
<sl-avatar display-name="Lynn Smith" size="lg" image-only></sl-avatar>
<sl-avatar display-name="Lynn Smith" size="xl" image-only></sl-avatar>
<sl-avatar display-name="Lynn Smith" size="2xl" image-only></sl-avatar>
```

### Shape

The `shape` attribute switches between a `circle` (default) and a `square` avatar.

```html {.example .show-source .horizontal}
<sl-avatar display-name="Lynn Smith" shape="circle" image-only></sl-avatar>
<sl-avatar display-name="Lynn Smith" shape="square" image-only></sl-avatar>
```

### Color and emphasis

When showing initials, use the `color` attribute to pick the background color and `emphasis` to
switch between a `subtle` (default) and a `bold` appearance. Available colors are `blue`, `green`,
`grey`, `orange`, `purple`, `red`, `teal` and `yellow`.

```html {.example .show-source .horizontal}
<sl-avatar display-name="Lynn Smith" color="blue" emphasis="subtle" image-only></sl-avatar>
<sl-avatar display-name="Robin Fox" color="green" emphasis="bold" image-only></sl-avatar>
<sl-avatar display-name="Sam Reed" color="purple" emphasis="bold" image-only></sl-avatar>
```

### Initials and name

By default the name is shown next to the avatar. Set `image-only` to hide it, or use the
`display-initials` attribute to override the automatically derived initials.

```html {.example .show-source}
<sl-avatar display-name="Lynn Smith"></sl-avatar>
<sl-avatar display-name="Lynn Smith" display-initials="LS"></sl-avatar>
<sl-avatar display-name="Lynn Smith" image-only></sl-avatar>
```

### Subheading

Put extra information about the user, such as their role or class, in the default slot. It is
shown below the name.

```html {.example .show-source}
<sl-avatar display-name="Lynn Smith" size="lg">Class 1B</sl-avatar>
```

### Vertical

Set `vertical` to place the name below the avatar instead of beside it.

```html {.example .show-source .horizontal}
<sl-avatar display-name="Lynn Smith" vertical></sl-avatar>
```

### Fallback icon

When an avatar represents something other than a person, such as a library or a school, use the
`fallback` slot to show an icon instead of the initials.

```html {.example .show-source}
<sl-avatar display-name="City Library" size="xl">
  <sl-icon slot="fallback" name="far-book"></sl-icon>
  1432 books
</sl-avatar>
```

### Link

Set `href` to turn the name into a link, for example to the user's profile page.

```html {.example .show-source}
<sl-avatar display-name="Lynn Smith" href="#link" size="lg">Teacher</sl-avatar>
```

### Badge

Use the `badge` slot to overlay a status indicator, such as a [badge](/components/status/badge), on
the avatar.

```html {.example .show-source .horizontal}
<sl-avatar display-name="Lynn Smith" image-only>
  <sl-badge slot="badge" color="green" emphasis="bold" size="sm"></sl-badge>
</sl-avatar>
```

A badge on its own doesn't tell screen reader users what it means; see
[accessibility](#accessibility) for how to describe it.

## Accessibility

Always set `display-name`. It is the visible name next to the avatar, and when the avatar is
`image-only` it becomes the alternative text of the picture. When the name is visible, the picture
has no alternative text, so screen readers don't announce the name twice. Without a picture, an
`image-only` avatar shows the initials, and that is what screen readers read; show the name when
users need to hear it.

Screen readers read a slotted badge before the name, and the subheading after it.

A badge needs text that says what it means. When the badge shows information that doesn't change
while the user is on the page, put visually hidden text in the badge, and don't give the badge an
`aria-label` or a role. If the badge has no visible text, such as a small dot or an icon, put the
full description in the hidden text.

```html
<sl-avatar display-name="Rose Nylund">
  <sl-badge slot="badge">
    2
    <span class="visually-hidden">unread messages</span>
  </sl-badge>
</sl-avatar>

<sl-avatar display-name="Rose Nylund">
  <sl-badge slot="badge">
    <sl-icon name="far-star"></sl-icon>
    <span class="visually-hidden">admin</span>
  </sl-badge>
</sl-avatar>
```

When the badge updates while the user is on the page, such as an unread message count, add a
visually hidden element with `role="status"` next to the badge in the same slot, so screen readers
announce the change. When the count changes, update the badge, then clear the status text and set it
again, so every browser announces the full text.

```html
<sl-avatar display-name="Rose Nylund">
  <sl-badge slot="badge">2</sl-badge>
  <span class="visually-hidden" role="status" slot="badge">2 unread messages</span>
</sl-avatar>
```

Don't rely on the badge color alone to convey a status, such as online or away; say it in the hidden
text.
