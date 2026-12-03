---
name: component-docs
description: 'Writes or rewrites a component page on the SL Design System documentation website (docs/website/src/content/components). Covers which category a component belongs in, the front matter, and the fixed page structure: a brief description and a live example with code, a Usage section with Anatomy, an Examples section, an Accessibility section, and the Installation section the layout adds. Use it whenever someone asks to document a component, add or update a component page, or bring an existing page in line with the structure.'
argument-hint: '[component name, such as: switch]'
---

# Component documentation

Component pages live in `docs/website/src/content/components/<category>/<component>.md`.
They are Markdown files rendered by Eleventy with the `component` layout (`docs/website/src/layouts/component.njk`).

Before writing, read:

- the component's source in `packages/components/<name>/src/` (attributes, slots, parts, states, events);
- its stories in `packages/components/<name>/src/*.stories.ts`, the best source for realistic examples;
- one finished page as a reference, such as `actions/button.md` or `form/checkbox.md`.

## 1. Pick the category

Every component belongs to exactly one category.
The category is a folder under `content/components/`, with an index page of the same name (`form/form.md`, `layout: category`) that sets its navigation order and icon.
The category is the `eleventyNavigation.parent` of the component page, and the components overview groups its cards by it.

| Category   | What belongs in it                                                                             | Examples                                                             |
| ---------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Form       | Controls that let users enter or choose data, and work with `<sl-form>` and `<sl-form-field>`. | text field, checkbox, select, combobox, date field                   |
| Actions    | Controls that trigger an operation or make an immediate choice.                                | button, button bar, menu button, toggle button, toggle group, switch |
| Layout     | Containers that structure and group content.                                                   | accordion, card, panel, callout                                      |
| Navigation | Components that move users through the application or show where they are.                     | breadcrumbs, tabs, tree, paginator                                   |
| Overlay    | Content shown on top of the page.                                                              | dialog, drawer, popover, tooltip, menu                               |
| Status     | Components that communicate state, progress or classification.                                 | badge, tag, spinner, progress bar, skeleton, inline message          |
| Utilities  | Small, single-purpose helpers, often combined with your own markup.                            | icon, format date, format number, ellipsize text, virtual list       |

Choose by the component's main job for the user, not by how it is built.
A component too large for one page (such as Grid) is a top-level entry instead: `parent: Components` with its own `order` and `icon`, a page per topic underneath, and every topic page follows the structure below.
Do not create a new category without asking; it needs its own index page, order and icon.

## 2. Front matter

```yaml
---
title: Checkbox
description: Lets the user select one or more options, or toggle a single option.
layout: component
storybook: form-checkbox--basic # optional: the Storybook story id
figma: https://www.figma.com/... # optional
eleventyNavigation:
  key: Checkbox
  parent: Form
---
```

- `title`: the component's name in sentence case.
- `description`: one sentence, starting with a verb, on what the component does for the user.
  It is shown on the component's card in the overview and in search results, so the page needs it to be listed.
- The page finds its component in the custom elements manifest by `sl-` plus the file name.
  Set `tagName` when the file name differs from the tag, and `componentPackage` plus `tagName` when the main element is not in the manifest (as with `<sl-grid>`).
- `storybook` and `figma` add links to the page header, next to the API reference, changelog and GitHub links the layout always adds.

### Components and custom elements

A component is one package (`@sl-design-system/<name>`), and a package can define one or more custom elements.
So one component page may cover several custom elements, while the API reference has a page for every custom element.

| Component (package, docs page) | Custom elements (API reference pages)                                     |
| ------------------------------ | ------------------------------------------------------------------------- |
| Button                         | `<sl-button>`                                                             |
| Tabs                           | `<sl-tab-group>`, `<sl-tab>`, `<sl-tab-panel>`                            |
| Radio group                    | `<sl-radio-group>`, `<sl-radio>`                                          |
| Menu                           | `<sl-menu>`, `<sl-menu-item>`, `<sl-menu-item-group>`, `<sl-menu-button>` |

- The API reference is generated from each package's `custom-elements.json`, at `/api-reference/<tag-name>`.
  Each of those pages says which component it is part of and links back to the component page, found through the package name.
- The component page is tied to its **main element**: the element users place in their markup, which holds the others.
  By default that is `sl-` plus the file name; set `tagName` when the main element has another name (`tabs.md` sets `tagName: sl-tab-group`).
  The page header's API reference link goes to the main element.
- Document the child elements on the same component page, not on pages of their own: say in Usage how they fit together, show them in the Anatomy and in the examples, and name each by its tag in backticks.
  Link to a child element's reference (`/api-reference/sl-tab`) inline where readers need it, never in a list or table of API details.
- Look for the elements of a package in its `src/register.ts` or `custom-elements.json` before you write, so none is left out.
- Rarely, one package has more than one component page, such as the menu package with Menu and Menu button.
  Each page sets its own main element; the API reference links back to only one of them, so cross-link the pages from Usage.

## 3. Page structure

The page always has these parts, in this order, and nothing else at the top level:

1. Brief description and example (no heading)
2. `## Usage`, with `### Anatomy`
3. `## Examples`
4. `## Accessibility`
5. Installation (added by the layout; do not write it)

There is no API section: no `## API`, no attribute, property, event or slot tables, and no link to the API reference at the end of the page.
The API reference is generated from the code and linked in the page header.
Do not add other top-level sections, such as `## Options` or `## Events`.
Put that content in Usage when it applies to the component as a whole, or under the example it belongs to.

### Brief description and example

Start the body with one or two sentences that say what the component is and when to use it, then a live example with its code:

````markdown
`<sl-checkbox>` is a single on/off choice, for example to accept terms or toggle an option.

```html {.example .show-source}
<sl-checkbox>I agree to the terms</sl-checkbox>
```
````

- The example shows the component in its most common, default form, with realistic content (no "Lorem ipsum", no "Foo").
- Always use `{.example .show-source}` here, so readers see both the result and the code.
- If the component needs data from JavaScript, put a `<script type="module">` in the same block; it runs in the example.
  A script in a live example can only import packages that the import map in `docs/website/src/includes/base.njk` lists (they are re-exported from `docs/website/src/js/main.js`); add both when you need another one.
  Make the block code-only when that isn't worth it, such as for an example that needs `lit`.
- Live examples and anatomies can only use components registered in `main.js`, and icons registered there or in the theme.

### Usage

`## Usage` explains when and how to use the component, in plain language for both designers and developers:

- what problem it solves, and when to choose a related component instead (link to it);
- how content goes in (slots, a data source) when that is not obvious;
- guidance and pitfalls, with `::: info` … `:::` for an important note (rendered as an `<sl-callout>`).

Accessibility guidance and keyboard interactions do not go in Usage; they have their own section after Examples.

End Usage with `### Anatomy`, which labels the visible parts of the component on a live instance:

```html
<doc-component-anatomy>
  <sl-checkbox checked>Email me about product updates</sl-checkbox>
  <doc-component-anatomy-item selector="::part(svg)" heading="Check mark">
    Shows that the option is selected.
  </doc-component-anatomy-item>
  <doc-component-anatomy-item selector="::part(label)" heading="Label">
    Describes the option the checkbox turns on or off.
  </doc-component-anatomy-item>
</doc-component-anatomy>
```

- Render one instance that shows every part, including optional ones (an icon, a hint).
- Add a `<doc-component-anatomy-item>` per part: `selector` finds it inside the instance (a light DOM selector such as `sl-icon`, or `::part(name)` for a shadow part); `heading` names it; mark parts that can be left out with `optional`.
- The text says what the part does for the user in one sentence, not how it is implemented.
- Name parts the way the design team does (Container, Label, Icon, Hint), not by their CSS part names.

### Examples

`## Examples` has a `###` subsection per variation or feature, ordered from most to least common: variants, fill, size, states (disabled, required, invalid), then special features.

Each subsection has a short explanation, naming the attribute that controls it in backticks, followed by an example:

````markdown
### Size

Use the `size` attribute to change the size. Use `sm` in compact UIs and `lg` for prominent actions.

```html {.example .show-source .horizontal}
<sl-button size="sm">Small</sl-button>
<sl-button size="md">Medium</sl-button>
<sl-button size="lg">Large</sl-button>
```
````

- When the values need explaining, use a definition list (`Term` on one line, `: explanation` on the next).
- Classes on the code block:
  - `.example`: render the code as a live example (without it, the block is code only);
  - `.show-source`: show the code under the example;
  - `.horizontal` / `.vertical`: lay out several instances in a row or column;
  - `.inverted`: a dark background, for inverted variants;
  - `.justify-<value>`: align the instances, such as `.justify-center`.
- Give elements in examples unique `id`s across the page, since all examples share one document.
- Keep each example to the minimum that shows the point.
- A code-only block (` ```js `) is fine for setup code that has nothing to show, such as configuring a data source.
- When an example needs something for accessibility (an icon-only button needs a name), say so in one sentence there and link to `#accessibility` for the details.

### Accessibility

`## Accessibility` comes after Examples and covers everything about using the component accessibly, for designers and developers:

- what the component does for you, in a sentence or two: its role, the ARIA states it sets, how it manages focus, what it announces to screen readers;
- what you have to do: give it an accessible name (a label, `aria-label`, `aria-labelledby`), describe it (`aria-describedby`, a hint), choose between `disabled` and `aria-disabled`, keep text in a slot meaningful;
- pitfalls, such as content that screen readers skip, or a combination of components to avoid;
- for a component with more than Tab and Enter/Space to operate it, a `### Keyboard interactions` subsection with a table of keys and what they do.

Write it as guidance in plain language, not a list of every ARIA attribute.
Every component page has the section; when the component needs nothing from the developer, say what it handles for them.
On a topic page of a large component (such as Grid), add the section only when the topic has accessibility needs of its own, such as announcing a sort or selecting rows.
The legacy website's `accessibility.md` for the component (`website/src/categories/components/<name>/`) is a good source; check what it says against the source code.

### Installation

The `component` layout adds the Installation section after the content: the `npm add` command and the `register.js` import, from the component's package.
So the Markdown ends with the Accessibility section, and you never write an Installation section by hand.

## 4. Check

- Run the website and open the page: every example renders and works, the anatomy highlights the right parts, and Installation shows the right package.
  - In a fresh checkout or git worktree, run `yarn` in the repository root first.
    A worktree has no `node_modules` of its own, so without the install the dev server cannot start (Eleventy, `cem` and the component packages are missing).
    Run it again after switching to a branch that changes dependencies.
  - Then start the dev server with the `docs-website` configuration in `.claude/launch.json` (the preview tools start it by name), or by hand from the repository root:
    `yarn workspace @sl-design-system/website-v2 start -- --port=8081`, then open http://localhost:8081.
  - The first start is slow: it builds all component packages and generates the custom elements manifests before Eleventy serves the site. Later starts reuse the build.
- The table of contents shows only Usage, Anatomy, Examples with its subsections, Accessibility (with Keyboard interactions when there are any), and Installation.
- The component appears on the components overview under its category.
