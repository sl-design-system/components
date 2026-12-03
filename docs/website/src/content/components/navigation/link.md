---
title: Standalone link
description: Takes the user to another page, view or resource, with a link styled as a button.
layout: component
eleventyNavigation:
  key: Standalone link
  parent: Navigation
---

`<sl-link>` is a standalone link: it navigates to another page, view or resource, and looks like a
button. Wrap a single `<a>` element in it.

```html {.example .show-source}
<sl-link>
  <a href="/components/">Components overview</a>
</sl-link>
```

## Usage

Use a standalone link to:

- navigate to content within the application or website;
- link to supporting information, such as documentation, FAQs, help articles or policy pages;
- send users to external websites or third-party resources.

Don't use a standalone link:

- to perform an action rather than navigate, even when the action opens a dialog; use a
  [button](/components/actions/button) instead;
- for links within running text or paragraphs; use the global text link styles instead.

Put a single `<a>` element in the default slot. The component looks at its `href` and `target` to
decide what kind of link it is, and shows the matching icon after the label:

| Link                                                    | Icon                            |
| ------------------------------------------------------- | ------------------------------- |
| Internal, in the same tab                               | Arrow right, or none            |
| Internal, going back a step in a process                | Arrow left, before the label    |
| Internal, in a new tab (`target="_blank"`)              | Square with an arrow            |
| External (another origin)                               | Arrow out of a square           |
| Email (`mailto:`)                                       | Envelope                        |
| Telephone (`tel:`)                                      | Mobile phone                    |

External links always open in a new tab, and email and telephone links never do. When a link opens
in a new tab, the component adds `rel="noopener noreferrer"` (unless you set `rel`).

Write labels that make the destination clear, ideally matching the title of the page they lead to:

- keep them short: one or two words, at most four words and fewer than 20 characters;
- start with a verb where it helps, and use sentence case;
- avoid generic labels such as "Click here" or "Read more" without context;
- give links with the same text the same destination, and make the text of links to different
  destinations distinct;
- leave out punctuation, such as periods and exclamation points, and emoji.

### Anatomy

<doc-component-anatomy>
  <sl-link size="lg">
    <a href="/components/">Components overview</a>
  </sl-link>
  <doc-component-anatomy-item selector="a" heading="Text label">
    Tells users where the link takes them.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(icon)" heading="Icon" optional>
    Shows the kind of destination, or the direction of the step in a process.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="" heading="Container">
    Gives the link its shape and fill, and defines the clickable area.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Internal links

An internal link opens in the same tab. Add `no-icon` to the default internal link to leave out the
icon. Show the arrow on the right to add emphasis or to move forward in a process, and use
`icon-position="start"` to show an arrow on the left when going back a step. Add `target="_blank"` to
the anchor when users need to keep their current context, such as supporting information during a
workflow.

```html {.example .show-source .vertical}
<sl-link no-icon>
  <a href="/components/">Internal link</a>
</sl-link>
<sl-link>
  <a href="/components/">Next step</a>
</sl-link>
<sl-link icon-position="start">
  <a href="/components/">Previous step</a>
</sl-link>
<sl-link>
  <a href="/components/" target="_blank">Opens in a new tab</a>
</sl-link>
```

### External, email and telephone links

```html {.example .show-source .vertical}
<sl-link>
  <a href="https://sanomalearning.design">External link</a>
</sl-link>
<sl-link>
  <a href="mailto:team@example.com">Email us</a>
</sl-link>
<sl-link>
  <a href="tel:+31201234567">Call us</a>
</sl-link>
```

### Link type

Set the `type` attribute to override the inferred link type: `internal`, `internal-new-tab`,
`external`, `email` or `tel`. For example, to treat a link on another domain of your own product as
internal.

```html {.example .show-source}
<sl-link type="external">
  <a href="/components/">Treated as external</a>
</sl-link>
```

### Variants

Use the `variant` attribute for the semantic meaning of the link; the theme decides the matching
color.

Primary
: Primary navigation, with high emphasis.

Secondary
: Secondary navigation, with regular emphasis. This is the default.

Info
: An informative link, for example in an informative inline message.

Success
: A positive link, for example in a success inline message.

Warning
: A cautionary link, for example in a warning inline message.

Danger
: A negative link, for example in a danger inline message.

```html {.example .show-source .horizontal}
<sl-link variant="primary"><a href="/components/">Primary</a></sl-link>
<sl-link variant="secondary"><a href="/components/">Secondary</a></sl-link>
<sl-link variant="info"><a href="/components/">Info</a></sl-link>
<sl-link variant="success"><a href="/components/">Success</a></sl-link>
<sl-link variant="warning"><a href="/components/">Warning</a></sl-link>
<sl-link variant="danger"><a href="/components/">Danger</a></sl-link>
```

There is an additional `inverted` variant for dark backgrounds.

```html {.example .show-source .inverted}
<sl-link variant="inverted"><a href="/components/">Inverted</a></sl-link>
```

### Fill

Use the `fill` attribute to change the fill: `solid` (default) for a filled background, `outline` for a
border on a transparent background, and `ghost` for text only. Every fill works with every variant.

```html {.example .show-source .horizontal}
<sl-link fill="solid" variant="primary"><a href="/components/">Solid</a></sl-link>
<sl-link fill="outline" variant="primary"><a href="/components/">Outline</a></sl-link>
<sl-link fill="ghost" variant="primary"><a href="/components/">Ghost</a></sl-link>
```

### Shape

Use the `shape` attribute to change the shape, and match the shape of the buttons on the same screen.

Rect
: The default. For information-dense products, dashboards and data workflows for teachers and
  administrators.

Pill
: For student and parent products, and for login and authentication screens for all users, to create
  a friendly entry experience.

```html {.example .show-source .horizontal}
<sl-link shape="rect"><a href="/components/">Rectangular</a></sl-link>
<sl-link shape="pill"><a href="/components/">Pill</a></sl-link>
```

### Size

Use the `size` attribute to change the size.

Small
: For tight spaces, such as data-dense tables, grids and compact components.

Medium
: The default, for everyday navigation and standard content.

Large
: For prominent entry points, such as login screens, empty states or main calls to action.

```html {.example .show-source .horizontal}
<sl-link size="sm"><a href="/components/">Small</a></sl-link>
<sl-link size="md"><a href="/components/">Medium</a></sl-link>
<sl-link size="lg"><a href="/components/">Large</a></sl-link>
```

## Accessibility

The `<a>` you put in the slot stays a native link, so screen readers announce it as a link and its
text is its accessible name. The icon is decorative and hidden from screen readers. When the link
opens in a new tab, the component adds visually hidden text to the anchor, so screen readers announce
"(opens in a new tab)".

What you have to do:

- Give the anchor an `href`; without one, it is not a link and can't be focused.
- Use a link only to navigate. Assistive technology users expect a link to take them somewhere and a
  button to do something on the current page.
- Make the text describe the destination on its own. Screen reader users often browse a list of all
  links on the page, without the text around them.
- The icon for an email, telephone or external link is not announced. When that matters, say it in
  the text, such as "Email the team".

The link is operated like any link: `Tab` and `Shift+Tab` move focus, and `Enter` follows it.
