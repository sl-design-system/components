---
title: Select code
tags: code
APIdescription: {
  sl-select: "Select component has a range of properties, attributes etc. to define the experience in different use cases, and it can be used as the replacement of the HTML native select element.",
  sl-option: "Option represents a single option in a list of options, used internally by components like Select (and Listbox).",
}
eleventyNavigation:
  parent: Select
  key: SelectCode
---
<section>

<div class="ds-example">
  <div class="ds-example__examples-wrapper">
  <sl-select style="inline-size: 30rem;" aria-label="List of available subjects">
    <sl-option-group label="Languages">
      <sl-option>English</sl-option>
      <sl-option>German</sl-option>
      <sl-option>French</sl-option>
      <sl-option>Spanish</sl-option>
      <sl-option>Chinese</sl-option>
    </sl-option-group>
    <sl-option>Music</sl-option>
    <sl-option-group label="Science">
      <sl-option>Biology</sl-option>
      <sl-option>Chemistry</sl-option>
      <sl-option>Physics</sl-option>
      <sl-option>Computer Science</sl-option>
    </sl-option-group>
  </sl-select>
  </div>
</div>

<div class="ds-code">

  ```html
  <sl-select aria-label="List of available subjects">
    <sl-option-group label="Languages">
      <sl-option>English</sl-option>
      <sl-option>German</sl-option>
      ...
    </sl-option-group>
    <sl-option>Music</sl-option>
    <sl-option-group label="Science">
      <sl-option>Biology</sl-option>
      <sl-option>Chemistry</sl-option>
      ...
    </sl-option-group>
  </sl-select>
  ```

</div>

</section>
<ds-install-info link-in-navigation package="select"></ds-install-info>
<section>

## Listbox

Listbox is a reusable container component for a list of options, used internally by Select component
(and a few other components that need to present a selectable list).

The listbox component can be used standalone or as part of other components like Select.

</section>
<section>

## Context selectors outside a form

A select used to change the current chapter, level or filter still needs an accessible label. A `name` or a placeholder is not a substitute for one. In Angular, use a labelled `sl-form-field`, or provide `[attr.aria-label]` when the layout has no visible label.

{% raw %}
```html
<sl-select aria-label="Current chapter" [value]="chapterId()" (slChange)="changeChapter($event.detail)">
  @for (chapter of chapters(); track chapter.id) {
    <sl-option [value]="chapter.id">{{ chapter.title }}</sl-option>
  }
</sl-select>
```
{% endraw %}

For a reactive control synchronized from the URL, use `setValue(value, { emitEvent: false })` when updating the displayed selection without repeating a navigation side effect. Disable or enable it through the Angular control when Forms owns the value. Re-test a value set before asynchronously loaded options, and clearing or changing the available options. See [Angular events and forms](/categories/support/angular/).

</section>

{% include "../component-table.njk" %}
