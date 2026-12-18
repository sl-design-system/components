---
title: Developers
description: This guide will walk you through the process of gaining access to the private GitHub NPM repository, installing the SL Design System packages and using them in your application.
layout: "categories/getting-started.njk"
eleventyNavigation:
  parent: Getting Started
  key: Developers
---
<section>

## Steps

Please follow the steps below when first getting started:
1. [Make sure you have access](#make-sure-you-have-access)
2. [Installing the SL Design System package(s)](#installing-the-sl-design-system-package(s))
3. [Setup a theme](#setup-a-theme)
4. [Add polyfills](#add-polyfills)
5. [Start using components](#start-using-components)

</section>

<section>

## Make sure you have access

Even though the SL Design System is open source, the packages are not publicly available. That is why you need to get access to the npm packages in order to install them locally.
For use in a Sanoma Learning product it is possible to load the SLDS packages (and Font Awesome), via the company provided Nexus server. If you don't have access to that it is also possible to access the packages via GitHub.

### Nexus

A lot of products are getting their packages from nexus already, so you can check your team's documentation for the url and how to set up access. For technical questions about access to nexus you can contact TechOps. If you have access to the correct server but encounter a problem specific to the Design System packages you can contact us of course.

### GitHub

First the SL Design System team needs to add you to the list of users who can access the packages. To be added, you need to provide your @sanoma.com (or other company) email address to us in [our Slack channel](https://sanoma.slack.com/archives/C03SA9HUUA3) or you can <a href="mailto:designsystem@sanoma.com">send us an email</a>. Please mention which product you are working on so we can put you in the right team. For our admin it's also really helpful if you have a recognizable username, or use your actual name, so we can trace an account back to you if we ever need to contact you.
You don't have to create a new, separate GitHub account with your Sanoma Learning email address if you have an existing GitHub account and want to use that. Just add your @sanoma.com email address to the list of email addresses in GitHub.

Once you are added you need to [create a *classic* personal access token on GitHub](https://docs.GitHub.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens#creating-a-personal-access-token-classic). Make sure that this token has at least the `read_packages` privilege. This newly created token needs to be added to the `.npmrc` file in your home directory, along with a reference to where the `@sl-design-system` packages can be found:

<div class="ds-code">

  ```txt
  //npm.pkg.github.com/:_authToken=<token you just generated>

  @sl-design-system:registry=https://npm.pkg.github.com
  ```

</div>

Make sure you add the token to `~/.npmrc`, the file in your home directory, not in a project folder. That way you don't run the risk of accidentally committing and pushing your secret token.

</section>
<section>

## Installing the SL Design System package(s)

To get started using the SL Design System, you can install it via npm. Each component and theme has its own package.

Some packages have 3rd party dependencies that need to be installed as well. Some of these dependencies may already be used in your own application. To make sure that those dependencies are not installed twice, they are marked as `peerDependencies` in the `package.json` of the SLDS packages. This means that you need to install them yourself. For example, the `@sl-design-system/badge` package has `lit` as a peer dependency. If you are using `lit` in your application, you don't need to install it again. If you are not using `lit` yet, you need to install it. Your package manager will warn you if you haven't installed these peer dependencies yet.

So if you want to use a `button` component with the Sanoma Learning theme, you do:

<div class="ds-code">

  ```bash
  npm add @sl-design-system/button
  ```

</div>

Or if you use `yarn`:

<div class="ds-code">

  ```bash
  yarn add @sl-design-system/button
  ```

</div>

</section>

<section>

## Setup a theme

To start using the SL Design System, you need to setup a theme for your application. The theme determines how your application looks. There is a theme for every major product within Sanoma Learning.

Please note that the (web)fonts of your application are not a part of the theme. There are different ways of loading the fonts an application uses. It is up to you to load the (web)fonts in your application.

You can install a theme as by installing the NPM package, in this example we use the `sanoma-learning` theme.

<div class="ds-code">

  ```bash
  npm add @sl-design-system/sanoma-learning
  ```

</div>

Or if you use `yarn`:

<div class="ds-code">

  ```bash
  yarn add @sl-design-system/sanoma-learning
  ```

</div>

After installing the theme, you need to import the theme in your application. How you do this depends on the framework you are using.

The simplest way to include the theme is by including the theme stylesheet in your HTML:

<div class="ds-code">

```html
<link href="./node_modules/@sl-design-system/sanoma-learning/theme.css" rel="stylesheet">
```

</div>

The theme packages also support package exports, meaning you can import the stylesheet directly from the package (if your build system supports it):

<div class="ds-code">

```scss
@import '@sl-design-system/sanoma-learning/theme.css';
```

</div>

In an Angular application, add the theme stylesheet to the build target's `styles` configuration in `angular.json` (or `project.json` in an Nx workspace). See [Angular workspace configuration](https://angular.dev/reference/configs/workspace-config#styles-and-scripts-configuration).

To initialize the theme you need to run theme's `setup` function in a global JS file:

<div class="ds-code">

  ```js
  import { setup } from '@sl-design-system/sanoma-learning';

  setup();
  ```

</div>

When you're using Angular this can be done in `main.ts` in the root folder of your application for example.

### Dark mode
If your theme has a dark mode version both the tokens for light and dark mode are in the theme.css file. You can set `style="--color-scheme: light;"` or `style="--color-scheme: dark;"` on the HTML tag of your page to force a certain color mode.

<div class="ds-code">

```html
<html style="--color-scheme: dark;">

```

</div>

If you want the theme in your application to follow the user preference, simply add this in your global style sheet:

<div class="ds-code">

```css
@media (prefers-color-scheme: dark) {
  :root {
    --color-scheme: dark;
    color-scheme: dark;
  }
}
```

</div>

This can also be used in addition to setting the `--color-scheme` on the root, for example if you want your page to follow the user preference by default but still want to offer them the option to change the mode in your application.


### Deprecated tokens

Sometimes new insights or techniques cause us to no longer use a certain token. To keep things clean and maintainable we will remove this after a deprecation period of at least a year. The latest version of a component is, at the time of release, always compatible with the (at that time) latest version of a theme.

If one of the tokens we deprecated is still being used, either directly in your application or in a component you cannot update yet, you can find the deprecated tokens in separate files; `light-deprecated.css` and `dark-deprecated.css` (or `*.scss`). You can include these in the same places and way as the original (s)css files.

</section>

<section>

## Add polyfills

The SL Design System tries to use modern web standards as much as possible. This means that some of the components might not work in older browsers. To make sure the components work in older browsers you need to add polyfills.

Make sure you include the polyfills before you include the SLDS components. This is because the polyfills need to be loaded before the components are loaded.

The following web standards require polyfills at this time:
- [Scoped Custom Element Registry](https://github.com/WICG/webcomponents/blob/gh-pages/proposals/Scoped-Custom-Element-Registries.md)
- [Invoker Commands API](https://developer.mozilla.org/en-US/docs/Web/API/Invoker_Commands_API)
- [CSS Anchor Positioning](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_anchor_positioning)
- [`closedby` on `<dialog>`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/closedBy), used by the dialog to let the user cancel it by clicking outside it

To use these polyfills, you need to install the following packages:
- `@webcomponents/scoped-custom-element-registry`
- `invokers-polyfill` (version >= 1.0.2, earlier versions do not work properly with custom elements)
- `@oddbird/css-anchor-positioning`
- `dialog-closedby-polyfill`

Once installed you need to import the polyfills in your application. You can do this by importing the polyfills in your main JS file:

```js
import '@webcomponents/scoped-custom-element-registry/scoped-custom-element-registry.min.js';
import 'invokers-polyfill';
import 'dialog-closedby-polyfill';
```

Another option is to include them in your HTML:

```html
<script src="./node_modules/@webcomponents/scoped-custom-element-registry/scoped-custom-element-registry.min.js"></script>
<script src="./node_modules/invokers-polyfill/invokers-polyfill.min.js"></script>
<script type="module" src="./node_modules/dialog-closedby-polyfill/index.js"></script>
```

### CSS Anchor Positioning

Components such as the tooltip position themselves using [CSS Anchor Positioning](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_anchor_positioning). Browsers without support for it need the [CSS Anchor Positioning polyfill](https://anchor-positioning.oddbird.net/), otherwise those components end up in the wrong place on the screen.

This polyfill needs a little more setup than the other two. Our components style their shadow DOM with constructed stylesheets, which the polyfill only picks up after `patchAndPolyfillConstructedStylesheets()` has patched `CSSStyleSheet` and `ShadowRoot`. So instead of importing the package directly, import its `/fn` entrypoint and apply it yourself:

```js
if (!('anchorName' in document.documentElement.style)) {
  window.ANCHOR_POSITIONING_POLYFILL_OPTIONS = { positionAreaContainingBlock: false };

  const { default: polyfill, patchAndPolyfillConstructedStylesheets } = await import(
    '@oddbird/css-anchor-positioning/fn'
  );

  patchAndPolyfillConstructedStylesheets();

  await polyfill();
}
```

A couple of notes about this snippet:
- The `anchorName` check makes sure the polyfill is only downloaded and applied in browsers that need it.
- `patchAndPolyfillConstructedStylesheets()` has to run before the first component is upgraded, so run this before importing any `register.js`. The `polyfill()` call after it takes care of anchor positioning in the light DOM.
- `positionAreaContainingBlock: false` tells the polyfill not to wrap positioned elements in an extra element. That wrapper breaks CSS that relies on the DOM structure of our components. This is the same configuration we use in our own Storybook.

### Bootstrap after asynchronous patches

If setup includes an asynchronous patch, finish it before importing the application code that registers components. This also applies to Angular wrappers, which register components when imported. For example, keep your Angular platform bootstrap and root-component imports in `bootstrap.ts`, and use this browser entry point:

```js
// main.ts or another browser entry point
import '@webcomponents/scoped-custom-element-registry/scoped-custom-element-registry.min.js';
import 'invokers-polyfill';

async function start() {
  if (!('anchorName' in document.documentElement.style)) {
    window.ANCHOR_POSITIONING_POLYFILL_OPTIONS = { positionAreaContainingBlock: false };
    const { default: polyfill, patchAndPolyfillConstructedStylesheets } = await import(
      '@oddbird/css-anchor-positioning/fn'
    );
    patchAndPolyfillConstructedStylesheets();
    await polyfill();
  }
  await import('./bootstrap');
}

void start().catch(error => console.error('Application startup failed', error));
```

This is a bootstrap-order example; keep your framework's platform setup and error reporting in the corresponding modules. In TypeScript, declare the polyfill option on `Window` using the installed package's types or an application declaration. Do not statically import `bootstrap.ts` as well: static imports run before this asynchronous function completes. Keep a single owner for each polyfill to avoid loading it both in a framework polyfills entry and in the application entry.

### No longer needed

The following polyfills were previously required but are no longer needed since all major browsers now support these features:
- [Element Internals](https://caniuse.com/mdn-api_elementinternals)

</section>

<section>

## Start using components

To start using the button in our example, you need to import the button component in your application. You can do this by importing the button component in your main JS file:

```js
import '@sl-design-system/button/register.js';
```

This will load the button component and register it as `<sl-button>`. After that you can start using the button in your application:

```html
<sl-button>Hello world!</sl-button>
```

In Angular applications, import the SLDS Angular wrappers to use the components in your templates. For setup and examples, see [Angular](/categories/support/angular/).

</section>

<section>

## Example project

To serve as an inspiration (or just something to copy-paste from) we've made some example projects that uses several Design System components so you can study how they interact or have something to compare your code to if something doesn't work as expected.

You can find the [Angular example project repository on GitHub](https://GitHub.com/sl-design-system/angular-demo)

You can find the [Lit example project repository on GitHub](https://GitHub.com/sl-design-system/example-design-system-lit-app)

</section>

<section>

## Troubleshooting and FAQ

### The font in the components doesn't match the rest of my application.

Make sure the font you use in the application has the exact same name as the font used in the theme tokens. We took a survey on which themes use which font, so in theory it should work out of the box. If that is not the case change the name of your font family name in your app.
Because the font name in the token needs to match the name of the font used in Figma we are a little less flexible.
If the names match but the font still doesn't load check if the font is actually loaded. The components use the font available in the app, so if you need to add fonts do this like you normally would.
When you still encounter problems with the loading and using of your fonts you can reach out to us.

### The icons in my components are broken.

Please make sure you have added the `setup()` method as described in the [Setup a theme](#setup-a-theme) section. This method also initializes the icon set.


### How do I setup my Bitbucket pipeline to work with the SLDS packages?

For the Sanoma Learning Bitbucket pipelines, there is a common token that you can use to authenticate with the GitHub NPM registry. For your projects' `.npmrc` you can use the following line to authenticate with the GitHub NPM registry:

```
//npm.pkg.github.com/:_authToken=${SLDESIGNSYSTEMS_GITHUB_NPM_AUTH_TOKEN}
```

### Which browsers are supported?

We support the 2 latest versions of the major browsers Chrome, Edge, Firefox and Safari. For example if the latest version is Chrome 100, we support Chrome 100 and 99.

### Which versions of Angular are supported?

We support the 2 latest versions of Angular. Check [Angular release support](https://angular.dev/reference/releases#actively-supported-versions) and the Angular wrapper's installed package requirements when upgrading. See [Upgrading SLDS](/categories/support/upgrading/) for package alignment, polyfills and token migration.

### Do you support SSR?

Server-side rendered web components is a hard problem and the web standards related to this continue to evolve. At the moment we do not support this, but we may look at this again in the future.

</section>
