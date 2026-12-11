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

## Native select

In browsers that support [customizable selects](https://developer.mozilla.org/en-US/docs/Learn_web_development/Extensions/Forms/Customizable_select), the select renders a native `<select>` element. The browser then handles the dropdown, keyboard navigation and accessibility. Every `sl-option` is placed inside a native option, so options look and behave the same. Other browsers get a custom button and listbox that look the same.

A select that contains `sl-option-group` elements always uses the custom implementation, because the native select needs the options to be direct children of `sl-select`. Use `sl-select:state(native)` to check which implementation is used.

To style the native select, use `sl-select::part(select)`, and `sl-select::part(select)::picker(select)` for its dropdown. The `selected-option`, `selected` and `placeholder` parts work with both implementations.

</section>
<section>

## Listbox

Listbox is a reusable container component for a list of options, used internally by Select component
(and a few other components that need to present a selectable list).

The listbox component can be used standalone or as part of other components like Select.

</section>
{% include "../component-table.njk" %}
