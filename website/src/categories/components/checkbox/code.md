---
title: Checkbox code
tags: code
APIdescription: {
  sl-checkbox: "Checkbox component has a range of properties, attributes etc. to define the experience in different use cases, and it can be used as the replacement of the HTML native checkbox.",
  sl-checkbox-group: "Checkbox group component provides properties to define the experience in different use cases, and it is a kind of wrapper for multiple checkboxes."
}
eleventyNavigation:
  parent: Checkbox
  key: CheckboxCode
---

<section>

<div class="ds-example">

<form id="checkboxes-example" class="ds-example__code-wrapper">
  <sl-checkbox value="yes">Checkbox</sl-checkbox>
  <sl-checkbox disabled value="yes">Disabled</sl-checkbox>
  <sl-checkbox checked disabled value="yes" >Disabled checked</sl-checkbox>
  <sl-checkbox show-validity="valid" checked valid value="yes">Valid</sl-checkbox>
  <sl-checkbox show-validity="invalid" checked invalid required value="yes">Invalid</sl-checkbox>
</form>

</div>

<div class="ds-code">

  ```html
  <form>
    <sl-checkbox value="yes">
      Checkbox
    </sl-checkbox>
    <sl-checkbox disabled value="yes" >
      Disabled
    </sl-checkbox>
    <sl-checkbox checked disabled value="yes">
      Disabled checked
    </sl-checkbox>
    <sl-checkbox show-validity="valid" checked valid value="yes">
      Valid
    </sl-checkbox>
    <sl-checkbox show-validity="invalid" checked invalid required value="yes">
      Invalid
    </sl-checkbox>
  </form>
  ```

</div>

</section>
<ds-install-info link-in-navigation package="checkbox"></ds-install-info>
<section>

## Row selection and accessible labels

A selection checkbox in a table often has no visible text inside it. Give it a label identifying the row, not just “Select”. The header checkbox also needs its own label and an indeterminate state when only some rows are selected. This Angular fragment assumes `rows()`, `selectedIds()`, `toggleRow()` and `toggleAll()` come from the application's selection state.

{% raw %}
```html
<sl-checkbox
  aria-label="Select all students"
  [checked]="rows().length > 0 && selectedIds().size === rows().length"
  [indeterminate]="selectedIds().size > 0 && selectedIds().size < rows().length"
  [disabled]="rows().length === 0"
  (slChange)="toggleAll($event.detail !== null)"
></sl-checkbox>
@for (row of rows(); track row.id) {
  <sl-checkbox
    [attr.aria-label]="'Select ' + row.name"
    [checked]="selectedIds().has(row.id)"
    (slChange)="toggleRow(row.id, $event.detail !== null)"
  ></sl-checkbox>
}
```
{% endraw %}

With Angular wrappers, `(slChange)` contains the checkbox's configured value (defaulting to `true`) when checked and `null` when unchecked. The example uses `detail !== null` to pass a boolean checked state to the application's selection handlers, including when a configured value is `false`, `0` or an empty string. A raw web component uses the `sl-change` event. An adjacent table cell does not automatically label the checkbox. Use `aria-labelledby` instead when referring to visible row text by its unique id.

`selectedIds()` in this example contains selections from `rows()` only. If selections persist across filters or pages, calculate the header's checked and indeterminate state from selected visible rows, rather than the total size of the selection.

Use a standalone checkbox with `[checked]` and explicit value normalization for each row when the application owns boolean selection state. For Angular Forms, keep the configured-value-or-null contract in the model, or provide an adapter that maps it to a boolean. Use `sl-checkbox-group` with an array of selected child values when the whole selection is represented by one Angular form control. See [Angular property and value bindings](/categories/support/angular/#properties-events-and-references).

</section>

{% include "../component-table.njk" %}

<script>
  setTimeout(() => document.querySelector('#checkboxes-example')?.reportValidity(), 100);
</script>
