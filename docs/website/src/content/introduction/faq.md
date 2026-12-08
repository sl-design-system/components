---
title: FAQ
layout: docs
eleventyNavigation:
  key: FAQ
  parent: Introduction
  order: 1
  icon: circle-question
---

Answers to the questions we hear most often. Can’t find yours? Ask the team. {.summary}

## Setup and installation

<sl-accordion class="faq" icon-type="chevron">
<sl-accordion-item summary="The icons in my components are broken." open>

Make sure you call the `setup()` method, as described in [Initialize the theme](/introduction/getting-started/for-developers/#installation). It also initializes the icon set, so icons won’t render without it.

```javascript {data-label="JavaScript"}
import { setup } from '@sl-design-system/sanoma-learning';

setup();
```

</sl-accordion-item>
<sl-accordion-item summary="How do I set up my Bitbucket pipeline to work with the packages?">

For the Sanoma Learning Bitbucket pipelines there is a common token you can use to authenticate with the GitHub NPM registry: `${SLDESIGNSYSTEMS_GITHUB_NPM_AUTH_TOKEN}`.

</sl-accordion-item>
</sl-accordion>

## Styling and theming

<sl-accordion class="faq" icon-type="chevron">
<sl-accordion-item summary="The font in the components doesn’t match the rest of my application." open>

Make sure the font in your application has exactly the same name as the font in the theme tokens. If the names match but the font still doesn’t show, check that it actually loads: the components use the fonts available on the page, so load them as you normally would. Contact the team if the problem persists.

</sl-accordion-item>
<sl-accordion-item summary="How do I use the dark mode of the theme?" open>

For themes that support dark mode, there are three options:

- Include `all.css`: it loads both modes and switches automatically based on the system preference.
- Load `light.css` or `dark.css` yourself, based on your own conditions. Include `base.css` as well.
- Use the SCSS mixins `sl-theme-base`, `sl-theme-light` and `sl-theme-dark` to wrap the tokens in your own theme-switching selectors.

</sl-accordion-item>
</sl-accordion>

## Support and compatibility

<sl-accordion class="faq" icon-type="chevron">
<sl-accordion-item summary="Which browsers are supported?">

We support the 2 latest versions of the major browsers: Chrome, Edge, Firefox and Safari.

</sl-accordion-item>
<sl-accordion-item summary="Which versions of Angular are supported?">

We support the 2 latest versions of Angular. Check the Angular documentation for the currently supported versions.

</sl-accordion-item>
<sl-accordion-item summary="Do you support SSR?">

Server-side rendering of web components is a hard problem, and the related web standards continue to evolve. At the moment we do not support this, but we may look at it again in the future.

</sl-accordion-item>
</sl-accordion>

<section class="help-panel" aria-labelledby="still-have-a-question">
<h2 id="still-have-a-question" class="help-panel-title">Still have a question?</h2>
<p>The team is happy to help.</p>
<div class="help-panel-actions">
<a class="cta cta-primary" href="https://sanoma.slack.com/archives/C03SA9HUUA3"><sl-icon name="fab-slack"></sl-icon>Ask in Slack</a>
<a class="cta" href="mailto:designsystem@sanoma.com"><sl-icon name="far-envelope"></sl-icon>Email the team</a>
</div>
</section>
