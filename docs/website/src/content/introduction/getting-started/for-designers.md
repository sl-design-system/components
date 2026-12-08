---
title: For designers
layout: docs
eleventyNavigation:
  key: For designers
  parent: Getting started
  order: 0
---

This guide shows you how to add the component library to your Figma workflow, use its components, understand how they are built, and make the most of the light and dark modes. {.summary}

<sl-callout>
<span slot="title">Before you start</span>
You need an editor seat in the Sanoma Learning Figma organization. Ask the team in <a href="https://sanoma.slack.com/archives/C03SA9HUUA3">Slack</a> if you can’t find the library.
</sl-callout>

## Add the library to Figma

1. ### Open your file

   Start a new file or open an existing one where you want to use the components.

2. ### Open the libraries

   In the left sidebar, go to the **Assets** tab and click the book icon to open **Libraries**.

3. ### Find your product’s library

   Search for the name of your product, and select its library from the results.

4. ### Add it to your file

   Click **Add to file**. The components are now available in the Assets tab.

{.steps}

## Use components

1. ### Find a component

   In the **Assets** tab, browse or search the library for the component you need.

2. ### Drag it onto the canvas

   Drop the component where you need it, then change its text and properties to fit your design.

3. ### Swap instances

   To replace a component with another one, select it and choose **Swap instance** in the right panel. Overrides such as text are kept where possible.

{.steps}

## Component structure

Components are organised so you can find the right variant quickly:

<div class="tiles">
<div class="tile"><span class="tile-text"><strong>Variants and states</strong><span>Each component has variants (for example primary and secondary) and states such as hover and disabled, nested in one component set.</span></span></div>
<div class="tile"><span class="tile-text"><strong>Properties</strong><span>Use the properties in the right panel to change size, icons and text, instead of detaching the component.</span></span></div>
</div>

<sl-callout>
<span slot="title">Don’t detach components</span>
A detached component no longer receives updates from the library. If a component doesn’t do what you need, let the team know so it can be improved for everyone.
</sl-callout>

## Light and dark modes

The library supports light and dark modes through Figma variables. To switch a frame to the other mode:

1. ### Select a frame

   Select the frame or section you want to change.

2. ### Change the mode

   In the right panel, open the variable mode options and choose **Light** or **Dark** for the theme collection. Every component inside the frame follows.

{.steps}

## Next steps

<div class="tiles">
<a class="tile" href="/components/"><span class="tile-icon"><sl-icon name="far-shapes"></sl-icon></span><span class="tile-text"><strong>Browse the components</strong><span>Usage guidance and do’s and don’ts for each component.</span></span></a>
<a class="tile" href="/design-tokens/"><span class="tile-icon"><sl-icon name="far-palette"></sl-icon></span><span class="tile-text"><strong>Explore the design tokens</strong><span>The colors, type and spacing behind every component.</span></span></a>
</div>
