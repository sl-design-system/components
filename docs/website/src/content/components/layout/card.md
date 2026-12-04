---
title: Card
description: Displays media and text in a compact, appealing way.
layout: component
eleventyNavigation:
  key: Card
  parent: Layout
---

`<sl-card>` is a flexible container for a single piece of content, such as an article, product or
result.

```html {.example .show-source}
<sl-card style="max-inline-size: 480px;">
  <img slot="media" src="https://images.unsplash.com/photo-1586622992874-27d98f198139?q=80&w=400&auto=format&fit=crop" alt="" />
  Captivating Nyhavn Moments
  <span slot="body">Immerse yourself in the vibrant hues of Nyhavn, Copenhagen's iconic waterfront.</span>
</sl-card>
```

## Usage

Use cards to group content about one specific thing, so users can scan a set of them and quickly
spot what matters. They are modular, so the same card can be reused across your application. Keep
cards for simple content; avoid them for complex layouts or intricate interactions.

Content goes in slots:

default
: The title of the card. Put a link here to make the whole card clickable.

`media`
: An image (or other media) for the card.

`header`
: A subtitle or badges shown near the title.

`menu-button`
: A button for secondary actions, such as an `<sl-menu-button>` or `<sl-toggle-button>`, shown next to
the title.

`body`
: The body text of the card.

`actions`
: Actions shown at the bottom: a single button or a button bar.

### Anatomy

<doc-component-anatomy>
  <sl-card orientation="vertical" style="inline-size: 280px;">
    <img slot="media" src="https://images.unsplash.com/photo-1499689496495-5bdf4421b725?q=80&w=400&auto=format&fit=crop" alt="" />
    <span>Enchanting Copenhagen</span>
    <span slot="header">Travel</span>
    <sl-menu-button slot="menu-button" aria-label="More actions">
      <sl-icon name="far-ellipsis" slot="button"></sl-icon>
      <sl-menu-item>Share</sl-menu-item>
      <sl-menu-item>Save for later</sl-menu-item>
    </sl-menu-button>
    <span slot="body">Discover the allure of Copenhagen's waterfront gem.</span>
    <sl-button slot="actions" variant="primary">Read more</sl-button>
  </sl-card>
  <doc-component-anatomy-item selector="[slot=media]" heading="Media" optional>
    An image or other media that illustrates the content.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="span:not([slot])" heading="Title">
    Names the content of the card.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="[slot=header]" heading="Subtitle" optional>
    Extra information about the content, such as a category or badge.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="[slot=menu-button]" heading="More button" optional>
    Gives access to secondary actions related to the content.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="[slot=body]" heading="Body" optional>
    A short description of the content.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="[slot=actions]" heading="Actions" optional>
    A button or button bar at the bottom of the card.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="" heading="Container">
    Groups the media and content into a single unit.
  </doc-component-anatomy-item>
</doc-component-anatomy>

## Examples

### Basic

By default the card is laid out horizontally, with the media beside the content.

```html {.example .show-source}
<sl-card style="max-inline-size: 480px;">
  <img slot="media" src="https://images.unsplash.com/photo-1586622992874-27d98f198139?q=80&w=400&auto=format&fit=crop" alt="" />
  Captivating Nyhavn Moments
  <span slot="header">Travel</span>
  <span slot="body">
    Immerse yourself in the vibrant hues of Nyhavn, Copenhagen's iconic waterfront.
  </span>
</sl-card>
```

### Vertical

Set `orientation="vertical"` to stack the media above the content — useful in grids.

```html {.example .show-source}
<sl-card orientation="vertical" style="max-inline-size: 280px;">
  <img slot="media" src="https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?q=80&w=400&auto=format&fit=crop" alt="" />
  Architectural Elegance
  <span slot="header"><sl-badge color="blue">New</sl-badge></span>
  <span slot="body">Copenhagen's skyline blends historic landmarks with contemporary design.</span>
</sl-card>
```

A horizontal card switches to the vertical layout when it is narrower than the
`--sl-card-horizontal-breakpoint` custom property, such as `500px`. Use `--sl-card-media-size` to set
the size of the media.

### With actions

Use the `actions` slot for buttons at the bottom of the card.

```html {.example .show-source}
<sl-card orientation="vertical" style="max-inline-size: 280px;">
  <img slot="media" src="https://images.unsplash.com/photo-1499689496495-5bdf4421b725?q=80&w=400&auto=format&fit=crop" alt="" />
  Enchanting Copenhagen
  <span slot="body">Discover the allure of Copenhagen's waterfront gem.</span>
  <sl-button slot="actions" variant="primary">Read more</sl-button>
</sl-card>
```

### Link

Put a link in the title to make the whole card clickable. Clicks on the menu button or actions still
go to those controls.

```html {.example .show-source}
<sl-card style="max-inline-size: 480px;">
  <img slot="media" src="https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?q=80&w=400&auto=format&fit=crop" alt="" />
  <a href="#card-link">Architectural Elegance</a>
  <sl-menu-button slot="menu-button" aria-label="More actions">
    <sl-icon name="far-ellipsis" slot="button"></sl-icon>
    <sl-menu-item>Share</sl-menu-item>
    <sl-menu-item>Save for later</sl-menu-item>
  </sl-menu-button>
  <span slot="body">Copenhagen's skyline blends historic landmarks with contemporary design.</span>
</sl-card>
```

### Media options

By default the image is cropped to fill the media area. Add `fit-image` to show the whole image
instead; the space around it gets a background you can change with `--sl-card-image-backdrop`. Add
`image-backdrop` as well to fill that space with a blurred copy of the image. Use `media-margin` to put
some space around the media.

```html {.example .show-source .vertical}
<sl-card fit-image image-backdrop style="max-inline-size: 480px;">
  <img slot="media" src="https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?q=80&w=400&auto=format&fit=crop" alt="" />
  Fit image with backdrop
  <span slot="body">The whole image is visible.</span>
</sl-card>
<sl-card media-margin style="max-inline-size: 480px;">
  <img slot="media" src="https://images.unsplash.com/photo-1586622992874-27d98f198139?q=80&w=400&auto=format&fit=crop" alt="" />
  Media margin
  <span slot="body">There is space around the image.</span>
</sl-card>
```

### Subgrid

Add `subgrid` to every card in a CSS grid to give them the same inner layout, so titles, body text and
actions line up across cards. The grid defines the columns and rows. For two columns of horizontal
cards, each with a 200px image:

```html {.example .show-source}
<div style="display: grid; gap: 16px; grid-template-columns: repeat(2, 200px 1fr); grid-auto-rows: max-content 5lh max-content;">
  <sl-card subgrid>
    <img slot="media" src="https://images.unsplash.com/photo-1586622992874-27d98f198139?q=80&w=400&auto=format&fit=crop" alt="" />
    Captivating Nyhavn Moments
    <span slot="body">Immerse yourself in the vibrant hues of Nyhavn, Copenhagen's iconic waterfront.</span>
    <sl-button slot="actions">Read more</sl-button>
  </sl-card>
  <sl-card subgrid>
    <img slot="media" src="https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?q=80&w=400&auto=format&fit=crop" alt="" />
    Architectural Elegance
    <span slot="body">Copenhagen's skyline blends historic landmarks with contemporary design.</span>
    <sl-button slot="actions">Read more</sl-button>
  </sl-card>
</div>
```

`200px 1fr` makes each image 200px wide and stretches the content to fill the rest, and
`repeat(2, …)` makes two columns of cards. The row sizes `max-content 5lh max-content` repeat for as
long as there is content: the header and actions are as tall as they need to be, and the body text is
five lines high.

## Accessibility

A card has no role of its own; screen readers read its content in order. When the title holds a link,
a click anywhere on the card (outside other interactive elements) follows that link, and the whole card
shows the focus ring when the link has keyboard focus. Keyboard and screen reader users reach the
card through that one link.

When you show several cards together:

- Wrap them in a list (`<ul>`, with an `<li>` per card), and give the list a heading or an
  `aria-label` when the cards form a specific group.
- Use a heading element for each title, with the same level for all cards, and pick a level that fits
  the structure of the page. The heading level only changes the semantics, not how the title looks.

To keep the number of tab stops low:

- Don't add two links to the same URL in one card, such as one in the title and another in the
  actions.
- Don't wrap the whole card in a link. Put the link in the title instead.
- Don't nest interactive elements, such as a button inside a link.

The title link is the first tab stop in the card, followed by the menu button and then the actions.
Give an icon-only menu button an `aria-label`, such as "More actions".

If the image is not decorative, give it `alt` text that differs from the card title. Otherwise use an
empty `alt=""`, so screen readers skip it.
