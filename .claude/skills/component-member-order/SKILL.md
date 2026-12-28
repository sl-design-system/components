---
name: component-member-order
description: 'Orders the members of a component class in packages/components: static members, private fields, public fields, the Lit lifecycle, public methods, event handlers and private methods, in that order. Use it when writing a new component, when adding members to one, or when asked to put the members of a component (or a whole package) in order.'
argument-hint: '[component name or file, such as: emoji]'
---

# Component member order

Members of a component class go in these groups, in this order:

1. Static fields and methods, sorted alphabetically.
2. The static initialization block (`static { … }`).
3. Private fields (`#name`), sorted alphabetically. Only fields: private methods go in group 7 or 8.
4. Public fields, sorted alphabetically.
5. The web component API, in this order: `connectedCallback`, `disconnectedCallback`, `firstUpdated`, `willUpdate`, `updated`, `render`.
6. Public methods, sorted alphabetically.
7. Private event handlers (`#onXxx`), sorted alphabetically.
8. Private methods. These don't have to be sorted; group methods that belong together when that reads better.

```ts
export class Example extends LitElement {
  static override shadowRootOptions = { ...LitElement.shadowRootOptions, delegatesFocus: true };
  static override styles: CSSResultGroup = styles;

  static {
    // …
  }

  #observer = new ResizeObserver(() => this.#onResize());
  #timer?: ReturnType<typeof setTimeout>;

  @property({ type: Boolean, reflect: true }) disabled?: boolean;
  @event({ name: 'sl-select' }) selectEvent!: EventEmitter<SlSelectEvent<string>>;
  @property() value?: string;

  override connectedCallback(): void { … }
  override disconnectedCallback(): void { … }
  override firstUpdated(changes: PropertyValues<this>): void { … }
  override willUpdate(changes: PropertyValues<this>): void { … }
  override updated(changes: PropertyValues<this>): void { … }
  override render(): TemplateResult { … }

  override focus(): void { … }
  renderItem(item: string): TemplateResult { … }

  #onClick(): void { … }
  #onKeydown(event: KeyboardEvent): void { … }
  #onResize(): void { … }

  #select(value: string): void { … }
}
```

## Details

- **Sorting.** Sort case-insensitively and ignore the `#`, so `#onKeydown` comes before `#onResize`, and `getEmojiMessages` before `getEmojis`.
- **Public fields** include decorated fields (`@property`, `@state`, `@query`, `@event`), plain fields such as a service, and fields marked `@internal`.
  Getters and setters go with the public fields under their own name; the getter comes before the setter.
- **Private fields** include arrow functions assigned to a `#field`, such as a bound listener, unless they are event handlers.
  A handler stored in a field (`#onResize = () => …`) goes with the event handlers in group 7.
- **The constructor** goes after the fields, right before `connectedCallback`.
- **Other lifecycle methods** go in group 5, in the order the browser or Lit calls them: `attributeChangedCallback` and the form association callbacks (`formAssociatedCallback`, `formResetCallback`) after `disconnectedCallback`, and `shouldUpdate` before `willUpdate`.
- **Render helpers** such as `renderHeader()` are public methods (group 6), sorted with the others, so they come after `render`.
- **Classes that aren't components**, such as a service or a data source, follow the same order without group 5.

## Exceptions

- **Initialization order.** Field initializers run in source order. When one field's initializer uses another field (`#controller = new Controller(this.#options)`), keep the field it uses first, even if that breaks the alphabetical order, and add a short comment saying why.
- **Unrelated files.** Reordering produces a large diff. Don't reorder the members of files you aren't otherwise changing, unless you were asked to.

## Check

- The diff only moves members: no code inside a member changes.
- The package's tests and lint still pass:
  `npx vitest run --project=unit packages/components/<name>` and
  `npx eslint --config packages/components/eslint.config.mjs 'packages/components/<name>/src/*.ts'`.
