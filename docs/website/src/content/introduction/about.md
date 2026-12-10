---
title: About
layout: docs
eleventyNavigation:
  key: About
  parent: Introduction
  order: 0
  icon: book
---

The **SL Design System** is a collection of reusable web components built with [Lit](https://lit.dev/). It provides a consistent, accessible and themeable set of building blocks for Sanoma Learning applications. {.summary}

## Why a design system?

A shared design system helps teams:

<div class="tiles">
<div class="tile tile-stacked"><span class="tile-icon"><sl-icon name="far-bolt"></sl-icon></span><span class="tile-text"><strong>Move faster</strong><span>Use pre-built, tested components instead of building from scratch.</span></span></div>
<div class="tile tile-stacked"><span class="tile-icon"><sl-icon name="far-layer-group"></sl-icon></span><span class="tile-text"><strong>Stay consistent</strong><span>Every application looks and feels the same.</span></span></div>
<div class="tile tile-stacked"><span class="tile-icon"><sl-icon name="far-universal-access"></sl-icon></span><span class="tile-text"><strong>Improve accessibility</strong><span>Components follow the WCAG guidelines out of the box.</span></span></div>
<div class="tile tile-stacked"><span class="tile-icon"><sl-icon name="far-wrench"></sl-icon></span><span class="tile-text"><strong>Reduce maintenance</strong><span>Fix a bug once, and every application benefits.</span></span></div>
</div>

## What’s included

The design system ships several kinds of packages:

<ul class="package-list">
<li><span class="tile-icon"><sl-icon name="far-cube"></sl-icon></span><span class="tile-text"><strong>Components</strong><span>Lit-based web components, one package per component.</span></span></li>
<li><span class="tile-icon"><sl-icon name="fab-angular"></sl-icon></span><span class="tile-text"><strong>Wrappers</strong><span>Angular components and directives around the web components, including form integration.</span></span></li>
<li><span class="tile-icon"><sl-icon name="far-palette"></sl-icon></span><span class="tile-text"><strong>Themes</strong><span>CSS design tokens for each brand and application.</span></span></li>
<li><span class="tile-icon"><sl-icon name="far-language"></sl-icon></span><span class="tile-text"><strong>Locales</strong><span>Translations for the text inside the components.</span></span></li>
<li><span class="tile-icon"><sl-icon name="far-screwdriver-wrench"></sl-icon></span><span class="tile-text"><strong>Tools</strong><span>ESLint and Stylelint configs for your project, and a VS Code extension that checks your theme tokens.</span></span></li>
</ul>

## Getting help

Questions, or something not working? Reach out to the team.

{% include "help-tiles.njk" %}
