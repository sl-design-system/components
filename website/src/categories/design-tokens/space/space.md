---
title: Space
eleventyNavigation:
  parent: Design Tokens
  key: Space
  order: 4
---

<header class="ds-tokens__main-heading">
<div class="ds-tokens__heading-wrapper">
  <h1 class="ds-heading-1">Design Tokens</h1>
  <p class="ds-tokens__heading-description">
  Design tokens are named entities that store visual and functional information. They take the place of hardcoded values, such as hex values for color or pixel values for spacing.
  </p>
</div>
</header>

<section class="ds-subpage-section ds-tokens__wrapper">
{% include "./space-tokens-table.njk" %}

For existing applications, see [deprecated token migration](/categories/support/upgrading/#migrate-deprecated-tokens). Match tokens by resolved size; legacy `--sl-space-sm` (8px) maps to `--sl-space-100`.
</section>