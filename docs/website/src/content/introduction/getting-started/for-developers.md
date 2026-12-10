---
title: For developers
layout: docs
eleventyNavigation:
  key: For developers
  parent: Getting started
  order: 1
---

The design system provides framework-agnostic web components and matching themes. Because they are built on web standards, they work in any modern framework, or with no framework at all. This guide takes you from access to your first component on screen. {.summary}

## Access to packages

The packages are published to a private registry, so you need access before you can install anything. Which channel you use depends on where you work:

<div class="tiles">
<div class="tile tile-stacked"><span class="tile-heading"><span class="tile-icon"><sl-icon name="far-server"></sl-icon></span><span class="tile-text"><strong>Nexus server</strong><span>Sanoma Learning product teams</span></span></span><p>The packages are mirrored internally. Contact TechOps for the access details and registry configuration.</p></div>
<div class="tile tile-stacked"><span class="tile-heading"><span class="tile-icon"><sl-icon name="fab-github"></sl-icon></span><span class="tile-text"><strong>GitHub Packages</strong><span>Everyone else</span></span></span><p>The team adds your account to the organization. Ask in <a href="https://sanoma.slack.com/archives/C03SA9HUUA3">Slack</a> or email <a href="mailto:designsystem@sanoma.com">designsystem@sanoma.com</a> with your company email and the product you work on.</p></div>
</div>

Once approved, create a personal access token with the `read_packages` permission, and add it to your `~/.npmrc` together with the registry for the `@sl-design-system` scope:

```ini {data-label="~/.npmrc"}
//npm.pkg.github.com/:_authToken=<your_token>
@sl-design-system:registry=https://npm.pkg.github.com
```

## Installation

1. ### Install the components and a theme

   Each component has its own package, so you only install what you use. The theme supplies the design tokens and icons the components rely on.

   ```bash {data-label="Terminal"}
   npm add @sl-design-system/button @sl-design-system/sanoma-learning
   ```

2. ### Import the theme stylesheet

   This loads the CSS custom properties that give the components their look.

   ```html {data-label="HTML"}
   <link href="./node_modules/@sl-design-system/sanoma-learning/light.css" rel="stylesheet">
   ```

3. ### Initialize the theme

   Calling `setup()` registers the theme and the icon set. Icons won’t render without it.

   ```javascript {data-label="JavaScript"}
   import { setup } from '@sl-design-system/sanoma-learning';

   setup();
   ```

4. ### Install the polyfills

   The components use scoped custom element registries and the invoker commands API, which aren’t available in every browser yet.

   ```bash {data-label="Terminal"}
   npm add @webcomponents/scoped-custom-element-registry invokers-polyfill
   ```

5. ### Import the polyfills

   Import them before any component, so the features are in place when the components load.

   ```javascript {data-label="JavaScript"}
   import '@webcomponents/scoped-custom-element-registry/scoped-custom-element-registry.min.js';
   import 'invokers-polyfill';
   ```

6. ### Register the components

   Importing a component’s `register.js` defines its custom element.

   ```javascript {data-label="JavaScript"}
   import '@sl-design-system/button/register.js';
   ```

7. ### Use them in your markup

   Like any other HTML element.

   ```html {data-label="HTML"}
   <sl-button>Hello world!</sl-button>
   ```

{.steps}

## Configuration notes

Peer dependencies
: Not installed automatically. Check the warnings npm prints during installation to see what each package expects.

Fonts
: Not bundled. Load them the way your application normally loads fonts, with the same names as in the theme tokens.

Dark mode
: Load `dark.css` alongside the base styles, or control theme switching yourself with the SCSS mixins.

Angular
: If templates report validation errors for the custom elements, add `CUSTOM_ELEMENTS_SCHEMA` to the module or component.

Deprecated tokens
: `light-deprecated.css` and `dark-deprecated.css` keep deprecated tokens available while you migrate.
{.notes}

## Browser and framework support

<div class="tiles">
<div class="tile tile-stacked"><span class="tile-icon"><sl-icon name="far-globe"></sl-icon></span><span class="tile-text"><strong>Browsers</strong><span>The latest 2 versions of Chrome, Edge, Firefox and Safari.</span></span></div>
<div class="tile tile-stacked"><span class="tile-icon"><sl-icon name="fab-angular"></sl-icon></span><span class="tile-text"><strong>Angular</strong><span>The latest 2 supported versions. Use the wrappers in <code>@sl-design-system/angular</code>: they wrap the web components in Angular components and directives, including form integration, so they work the way Angular developers expect.</span></span></div>
</div>

Server-side rendering (SSR) of the web components is not supported at the moment.

## Resources

See a complete integration in one of the example apps:

<div class="tiles">
<a class="tile" href="https://github.com/sl-design-system/angular-demo"><span class="tile-icon"><sl-icon name="fab-angular"></sl-icon></span><span class="tile-text"><strong>Angular example</strong><span>sl-design-system/angular-demo</span></span><sl-icon class="tile-external" name="far-arrow-up-right-from-square"></sl-icon></a>
<a class="tile" href="https://github.com/sl-design-system/example-design-system-lit-app"><span class="tile-icon"><sl-icon name="far-code"></sl-icon></span><span class="tile-text"><strong>Lit example</strong><span>sl-design-system/example-design-system-lit-app</span></span><sl-icon class="tile-external" name="far-arrow-up-right-from-square"></sl-icon></a>
</div>
