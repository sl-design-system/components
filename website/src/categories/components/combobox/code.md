---
title: Combobox code
tags: code
APIdescription: {
  sl-combobox: "The Combobox streamlines single and multiple selections in large datasets of over 15 options. Its autocomplete feature filters options as users type, improving speed and usability. For multiple selections, it displays choices as tags in a tag list, enabling easy management and clear visibility of selected items."
}
eleventyNavigation:
  parent: Combobox
  key: ComboboxCode
---

<section>

<div class="ds-example">

<sl-combobox aria-label="Subjects" multiple style="inline-size: min(100%, 500px)" value='["0","3"]'>
  <sl-listbox>
    <sl-option-group label="Math">
      <sl-option value="0">Algebra</sl-option>
      <sl-option value="1">Geometry</sl-option>
      <sl-option value="2">Calculus</sl-option>
    </sl-option-group>
    <sl-option-group label="Languages">
      <sl-option value="3">English</sl-option>
      <sl-option value="4">German</sl-option>
      <sl-option value="5">French</sl-option>
      <sl-option value="6">Spanish</sl-option>
      <sl-option value="7">Chinese</sl-option>
    </sl-option-group>
  </sl-listbox>
</sl-combobox>

</div>

<div class="ds-code">

  ```html
  <sl-combobox aria-label="Subjects" multiple value='["0","3"]'>
    <sl-listbox>
      <sl-option-group label="Math">
        <sl-option value="0">Algebra</sl-option>
        <sl-option value="1">Geometry</sl-option>
        <sl-option value="2">Calculus</sl-option>
      </sl-option-group>
      <sl-option-group label="Languages">
        <sl-option value="3">English</sl-option>
        <sl-option value="4">German</sl-option>
        <sl-option value="5">French</sl-option>
        <sl-option value="6">Spanish</sl-option>
        <sl-option value="7">Chinese</sl-option>
      </sl-option-group>
    </sl-listbox>
  </sl-combobox>
  ```

</div>

</section>

<ds-install-info link-in-navigation package="combobox"></ds-install-info>

<section>

## Listbox

Unlike the native `<select>` element, you have to wrap the options in an `sl-listbox` element. This is because the listbox needs to be associated with the `<input>` element of the embedded text field for accessibility purposes (`aria-controls`, `aria-expanded` and `aria-haspopup`). That can only be done if the listbox is in the same shadow root as the input.

If you are not rendering the options yourself (see below), the combobox component will automatically wrap the options in an `sl-listbox` element for you.

</section>

<section>

## Options

There are two ways you can define the options for the combobox:
1. By using the `sl-option` element inside the `sl-listbox` element yourself
2. By using the `options` property on the `sl-combobox` element

There is no difference in behavior of the combobox between the two methods.

### Using `sl-option` elements

Use this method if you have a small to medium number of options and you want to define them directly in your HTML.

```html
<sl-combobox aria-label="Subjects">
  <sl-listbox>
    <sl-option value="0">Mathematics</sl-option>
    <sl-option value="1">Geography</sl-option>
    <sl-option value="2">Physics</sl-option>
    <sl-option value="3">History</sl-option>
  </sl-listbox>
</sl-combobox>
```

This is usually the simpler method, but it can become a performance issue if you have a large number of options (more than 100 options).

### Using the `options` property

Use this method if you have a large number of options. This method is more performant because it only renders the options that are currently visible. This method can be used with *thousands* of options, without any degradation in performance (this does not mean you should use the combobox component if you have thousands of options, but there are cases where the amount of options is determined by outside factors).

```js
const options = [
  { value: "0", label: "Mathematics" },
  { value: "1", label: "Geography" },
  { value: "2", label: "Physics" },
  { value: "3", label: "History" }
];
```

```html
<sl-combobox
  aria-label="Subjects"
  .options=${options}
  option-label-path="label"
  option-value-path="value"
></sl-combobox>
```

By using the `option-disabled-path`, `option-group-path`, `option-label-path`, `option-selected-path` and `option-value-path` properties, you can specify which properties on the option objects should be used to render the options.

If you only specify a string array as the `options` property, the combobox will use the strings as both the label and value.

</section>

<section>

## Grouping options

You can group options using the `sl-option-group` element. This element can contain `sl-option` elements. It is not recommended to have nested `sl-option-group` elements.

```html
<sl-combobox aria-label="Subjects">
  <sl-listbox>
    <sl-option-group label="Math">
      <sl-option value="0">Algebra</sl-option>
      <sl-option value="1">Geometry</sl-option>
      <sl-option value="2">Calculus</sl-option>
   </sl-option-group>
    <sl-option-group label="Languages">
      <sl-option value="3">English</sl-option>
      <sl-option value="4">German</sl-option>
      <sl-option value="5">French</sl-option>
      <sl-option value="6">Spanish</sl-option>
      <sl-option value="7">Chinese</sl-option>
    </sl-option-group>
  </sl-listbox>
</sl-combobox>
```

If you are using the `options` property, you can group options by setting the `option-group-path` property. The component will automatically group options based on the value of the specified property. The value of the group property will be used to label the group.

```js
const options = [
  { value: "0", label: "Algebra", group: "Math" },
  { value: "1", label: "Geometry", group: "Math" },
  { value: "2", label: "Calculus", group: "Math" },
  { value: "3", label: "English", group: "Languages" },
  { value: "4", label: "German", group: "Languages" },
  { value: "5", label: "French", group: "Languages" },
  { value: "6", label: "Spanish", group: "Languages" },
  { value: "7", label: "Chinese", group: "Languages" }
];
```

```html
<sl-combobox
  aria-label="Subjects"
  .options=${options}
  option-group-path="group"
  option-label-path="label"
  option-value-path="value"
></sl-combobox>
```

</section>

<section>

## Selected

The combobox component is in single selection mode by default. If you want to enable multiple selection, you can set the `multiple` property on the `sl-combobox` element. The `value` property is, depending on the selection mode, either a single value or an array of values.

There are two ways you can set the selected options for the combobox:
1. By using the `value` property on the `sl-combobox` element
2. By using the `selected` property on the `sl-option` elements

It is sometimes easier to set the `selected` property since you are already rendering the options yourself. If you are not rendering the options yourself, you can specify the `group-selected-path` property instead.

In both cases you could also use the `value` property on the `sl-combobox` element to set the selected options.

Do not use both methods at the same time.

</section>

<section>

## Angular and dependent options

For Angular Forms, import `ComboboxComponent` from `@sl-design-system/angular/combobox` and `ComboboxDirective` from `@sl-design-system/angular/forms`. Bind an array to `options` as a property. Set `optionLabelPath` to the display text and `optionValuePath` to a stable id. A multiple-selection control uses an array value; keep the form's type aligned with the option value type.

This example loads topics for an input subject id. The parent supplies `loadTopics`, a function returning a promise of `{ id, label }` objects. A new subject clears the previous selection and ignores responses from an older request. Install the combobox, form and inline-message packages alongside the Angular wrappers.

{% raw %}
```ts
import { Component, effect, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { ButtonComponent } from '@sl-design-system/angular/button';
import { ComboboxComponent } from '@sl-design-system/angular/combobox';
import { FormFieldComponent } from '@sl-design-system/angular/form';
import { ComboboxDirective } from '@sl-design-system/angular/forms';
import { InlineMessageComponent } from '@sl-design-system/angular/inline-message';

interface Topic { id: string; label: string; }

@Component({
  selector: 'app-topic-picker',
  imports: [ReactiveFormsModule, ButtonComponent, ComboboxComponent, ComboboxDirective, FormFieldComponent, InlineMessageComponent],
  template: `
    <sl-form-field label="Topics">
      <sl-combobox
        [formControl]="topics"
        [options]="options()"
        optionLabelPath="label"
        optionValuePath="id"
        [multiple]="true"
        [filterResults]="true"
      ></sl-combobox>
    </sl-form-field>
    <span role="status">{{ loading() ? 'Loading topics...' : '' }}</span>
    @if (failed()) {
      <sl-inline-message variant="danger" [indismissible]="true">
        Topics could not be loaded. Try again.
      </sl-inline-message>
      <sl-button type="button" (click)="retry()">Retry loading topics</sl-button>
    }
  `
})
export class TopicPickerComponent {
  readonly subjectId = input('');
  readonly loadTopics = input.required<(subjectId: string) => Promise<Topic[]>>();
  readonly topics = new FormControl<string[]>([], { nonNullable: true });
  readonly options = signal<Topic[]>([]);
  readonly loading = signal(false);
  readonly failed = signal(false);
  private readonly reload = signal(0);

  constructor() {
    effect(onCleanup => {
      this.reload();
      const subject = this.subjectId();
      const load = this.loadTopics();
      let current = true;
      onCleanup(() => { current = false; });
      this.topics.reset([]);
      this.topics.disable({ emitEvent: false });
      this.options.set([]);
      this.failed.set(false);
      this.loading.set(!!subject);
      if (!subject) return;

      void load(subject).then(options => {
        if (!current) return;
        this.options.set(options);
        this.topics.enable({ emitEvent: false });
      }).catch(() => {
        if (current) this.failed.set(true);
      }).finally(() => {
        if (current) this.loading.set(false);
      });
    });
  }

  retry(): void { this.reload.update(value => value + 1); }
}
```
{% endraw %}

For an HTTP observable, cancel obsolete requests with the application's resource or `switchMap` pattern. The promise example ignores obsolete results but does not cancel the underlying request. Keep lookup loading, an empty option list and a failed lookup distinguishable. Offer an explicit retry when reselecting a parent is not practical.

When migrating from `ng-select`, map `bindLabel`/`bindValue` to `optionLabelPath`/`optionValuePath`, and `items` to `options`. Compare single-value versus array-value semantics, clearing a selection, filtering, focus and rendering inside a modal. Do not copy `appendTo="body"`: combobox manages its own overlay. For object-valued radio/select options, preserve the identity strategy expected by the installed control; ids are often simpler for data reloaded from a server.

</section>

{% include "../component-table.njk" %}
