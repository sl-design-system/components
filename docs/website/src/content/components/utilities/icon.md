---
title: Icon
description: Shows an icon from Font Awesome or a custom set.
layout: component
eleventyNavigation:
  key: Icon
  parent: Utilities
---

```html {.example .show-source}
<sl-icon name="far-gear"></sl-icon>
```

## Usage

`<sl-icon>` renders a single icon, either from Font Awesome or a custom icon coming from Figma.
Icons use `currentColor` by default, so they take the text color of their container.

Use icons to help users understand content and actions at a glance: a good icon communicates a
message quickly and in little space. Few icons are understood by everyone without text, so combine an
icon with a visible label where you can; the label also makes the clickable area larger. Only very
common icons, such as save or close, work on their own when there is no room for a label.

::: info
Do not use icons purely as decoration. Icons that add nothing to the clarity or function of the
interface only add visual clutter.
:::

### Available icons

The `name` attribute refers to an icon in the registry. The icons that design system components use,
and the custom icons made by the designers, come with the theme and are registered automatically;
use them by name without any setup. Prefer Font Awesome icons; if your application really needs a
custom icon, contact the design system team.

You can use any other Font Awesome Pro icon by installing the package of its style and registering
the icon with `Icon.register()`. The Font Awesome Pro packages need a license token, locally and in
your build environment; ask the design system team for it.

```bash
npm install @fortawesome/pro-regular-svg-icons
```

```js
import { faTruckFast } from '@fortawesome/pro-regular-svg-icons';
import { Icon } from '@sl-design-system/icon';

Icon.register(faTruckFast); // You can pass several icons at once
```

The name of a registered icon starts with the prefix of its
[Font Awesome style](https://docs.fontawesome.com/web/dig-deeper/kit-package-api/#prefix), so the
icon above is `<sl-icon name="far-truck-fast">`.
Register icons in the highest shared parent of the places that use them: a widely used icon next to
the `setup()` of your theme, an icon used only in a dashboard in the dashboard module.

### Anatomy

<doc-component-anatomy>
  <sl-icon name="far-gear" size="4xl"></sl-icon>
  <doc-component-anatomy-item selector=":host" heading="Container">
    A square area of the icon's size, which keeps icons aligned with text and each other.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="svg" heading="Glyph">
    The symbol itself, drawn in the current text color.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Size

Use the `size` attribute to choose from `2xs`, `xs`, `sm`, `md` (default), `lg`, `xl`, `2xl`, `3xl`
and `4xl`.

```html {.example .show-source .horizontal}
<sl-icon name="far-gear" size="sm"></sl-icon>
<sl-icon name="far-gear" size="md"></sl-icon>
<sl-icon name="far-gear" size="lg"></sl-icon>
<sl-icon name="far-gear" size="xl"></sl-icon>
<sl-icon name="far-gear" size="2xl"></sl-icon>
```

The size is a minimum: the icon grows to the cap height of the current font when that is larger, for
example in a large heading or when the user zooms text. Without a `size`, the minimum is that of `md`.

### Color

Icons inherit the current text color, so you can style them with the `color` CSS property or the
`--sl-icon-fill-default` custom property. Duotone icons use `--sl-icon-fill-accent` for their second
color.

```html {.example .show-source .horizontal}
<sl-icon name="far-rocket" style="color: var(--sl-color-foreground-accent-blue-bold)"></sl-icon>
<sl-icon name="far-trash" style="color: var(--sl-color-foreground-error-bold)"></sl-icon>
<sl-icon name="far-pen" style="color: var(--sl-color-foreground-success-bold)"></sl-icon>
```

### Styles

Many icons are available in multiple Font Awesome styles, selected through the name prefix — for
example `far-` (regular) and `fas-` (solid).

```html {.example .show-source .horizontal}
<sl-icon name="far-gear" size="xl"></sl-icon>
<sl-icon name="fas-gear" size="xl"></sl-icon>
```

### Label

Give an icon that conveys meaning on its own a `label`, so it is announced; see
[Accessibility](#accessibility).

```html {.example .show-source .horizontal}
<sl-icon name="far-trash" label="Delete"></sl-icon>
```

## Accessibility

An icon without a `label` is purely presentational: it gets `aria-hidden="true"` and assistive
technologies skip it. Set `label` only when the icon has no accompanying text, or in the rare case it
adds information to that text. The icon then gets `role="img"` and the label as its `aria-label`.
Screen readers read both the label and any text next to the icon, so a label on an icon that repeats
its text is announced twice.

Use `label` rather than setting `aria-label` yourself: the component sets `role`, `aria-label` and
`aria-hidden` together, and overwrites them when the label changes. An icon is never focusable or
interactive; to make an icon do something, put it in a button and make sure that button has an
accessible name, for example through the icon's `label`.
