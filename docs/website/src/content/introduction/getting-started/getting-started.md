---
title: Getting started
layout: landing
eleventyNavigation:
  key: Getting started
  parent: Introduction
  order: 2
  icon: rocket
  open: true
---

Pick the guide that matches your work. Designers start in Figma with the component library; developers install the packages and add a theme. Both lead to the same components, so what you design is what gets built. {.summary}

<div class="guide-cards">
<article class="guide-card">
<div class="guide-card-heading"><span class="tile-icon"><sl-icon name="fab-figma"></sl-icon></span><h2>For designers</h2></div>
<p>Add the Figma library to your file, use the components and switch between light and dark modes.</p>
<ul class="guide-card-links">
<li><a href="/introduction/getting-started/for-designers/#add-the-library-to-figma">Add the library to Figma<sl-icon name="far-arrow-right"></sl-icon></a></li>
<li><a href="/introduction/getting-started/for-designers/#use-components">Use components from the library<sl-icon name="far-arrow-right"></sl-icon></a></li>
<li><a href="/introduction/getting-started/for-designers/#component-structure">Understand the component structure<sl-icon name="far-arrow-right"></sl-icon></a></li>
<li><a href="/introduction/getting-started/for-designers/#light-and-dark-modes">Work with light and dark modes<sl-icon name="far-arrow-right"></sl-icon></a></li>
</ul>
<sl-link variant="primary"><a href="/introduction/getting-started/for-designers/">Start designing</a></sl-link>
</article>
<article class="guide-card">
<div class="guide-card-heading"><span class="tile-icon"><sl-icon name="far-code"></sl-icon></span><h2>For developers</h2></div>
<p>Get access to the packages, install a theme and render your first component in any framework.</p>
<ul class="guide-card-links">
<li><a href="/introduction/getting-started/for-developers/#access-to-packages">Get access to the packages<sl-icon name="far-arrow-right"></sl-icon></a></li>
<li><a href="/introduction/getting-started/for-developers/#installation">Install the components and a theme<sl-icon name="far-arrow-right"></sl-icon></a></li>
<li><a href="/introduction/getting-started/for-developers/#installation">Add the polyfills<sl-icon name="far-arrow-right"></sl-icon></a></li>
<li><a href="/introduction/getting-started/for-developers/#installation">Register and use components<sl-icon name="far-arrow-right"></sl-icon></a></li>
</ul>
<sl-link variant="primary"><a href="/introduction/getting-started/for-developers/">Start developing</a></sl-link>
</article>
</div>

## Before you start

Two things are good to know, whichever guide you follow.

<div class="tiles">
<div class="tile"><span class="tile-icon"><sl-icon name="far-palette"></sl-icon></span><span class="tile-text"><strong>Every product has its own theme</strong><span>The components are the same everywhere; the theme gives them your product’s colors, type and icons. Ask the team which theme to use.</span></span></div>
<div class="tile"><span class="tile-icon"><sl-icon name="far-universal-access"></sl-icon></span><span class="tile-text"><strong>Accessibility is built in</strong><span>Keyboard support, screen reader labels and contrast are part of every component. Keep them intact when you design and build.</span></span></div>
</div>

## Need help?

{% set helpTilesColumns = 3 %}
{% include "help-tiles.njk" %}
