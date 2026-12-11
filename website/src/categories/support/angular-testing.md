---
title: Angular testing
description: Test Angular application logic with control stubs and verify real SLDS behavior in a browser.
layout: categories/getting-started.njk
eleventyNavigation:
  parent: Support
  key: Angular testing
---

<section>

## Choose the test boundary

Use unit tests to check the application's values, validation decisions and service interactions. Use browser tests to check the real controls, keyboard behavior, focus, popovers and accessible names. A passing test with a stub or a mocked `ElementInternals` does not verify SLDS rendering or constraint validation.

| Test | Use |
| --- | --- |
| Form enables save after a valid edit | Angular test with a control value-accessor stub |
| Failed save keeps data and enables retry | Angular component/service test |
| Enter submits once; Escape clears search before closing a dialog | Browser integration test |
| A tooltip labels an icon-only action and closes with Escape | Browser integration test |
| An asynchronous select value, dynamic row or reset updates the real field | Browser integration test |

{.ds-table .ds-table-align-top}

</section>

<section>

## Unit tests with value-accessor stubs

For Jest in a CommonJS project, follow the configuration for your installed `jest-preset-angular` version. Keep mocks narrow so they do not accidentally replace a real integration under test. For example, map these entries to an application-owned file:

```js
// Add to the Jest configuration alongside your Angular preset and path aliases.
moduleNameMapper: {
  '^@sl-design-system/angular/button$': '<rootDir>/test/slds-controls.stub.ts',
  '^@sl-design-system/angular/text-field$': '<rootDir>/test/slds-controls.stub.ts',
  '^@sl-design-system/angular/forms$': '<rootDir>/test/slds-controls.stub.ts'
}
```

This minimal file supplies the exports used by a form with a text field and a button. Add other exports only when the component under test imports them. Match the input and output names the application actually binds.

```ts
// test/slds-controls.stub.ts
import { Component, Directive, forwardRef } from '@angular/core';
import { NG_VALUE_ACCESSOR, type ControlValueAccessor } from '@angular/forms';

@Component({
  selector: 'sl-button',
  template: '<ng-content />',
  inputs: ['disabled', 'variant', 'fill', 'type']
})
export class ButtonComponent {}

@Component({
  selector: 'sl-text-field',
  template: '',
  inputs: ['required', 'customValidity', 'maxLength', 'readonly', 'value']
})
export class TextFieldComponent {}

@Directive({
  selector: 'sl-text-field',
  providers: [{
    provide: NG_VALUE_ACCESSOR,
    useExisting: forwardRef(() => TextFieldDirective),
    multi: true
  }]
})
export class TextFieldDirective implements ControlValueAccessor {
  value: string | null = null;
  disabled = false;
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | null): void { this.value = value; }
  setDisabledState(disabled: boolean): void { this.disabled = disabled; }
  registerOnChange(fn: (value: string) => void): void { this.onChange = fn; }
  registerOnTouched(fn: () => void): void { this.onTouched = fn; }

  userEdit(value: string): void {
    if (this.disabled) return;
    this.value = value;
    this.onChange(value);
  }

  blur(): void { this.onTouched(); }
}
```

From the test, obtain `TextFieldDirective` through `fixture.debugElement` and Angular's `By.directive`, then call `userEdit()` or `blur()` to exercise the form connection. For example:

```ts
const field = fixture.debugElement.query(By.directive(TextFieldDirective))
  .injector.get(TextFieldDirective);
field.userEdit('New project');
field.blur();
fixture.detectChanges();
expect(component.form.controls.projectName.value).toBe('New project');
expect(component.form.controls.projectName.touched).toBe(true);
```

Import `By` from `@angular/platform-browser`. The example assumes `component` and `fixture` refer to the reactive-form example in the [Angular guide](/categories/support/angular/#reactive-forms), with stubs for all its imported wrappers. A missing export is a missing test double, not a reason to suppress template errors with a schema. This value-accessor stub does not simulate browser validation; test Angular validators here and real SLDS validity in a browser.

</section>

<section>

## Running real packages in Jest

If a test deliberately imports real SLDS packages, use an environment that can load ESM and provide the browser APIs it needs. CommonJS projects may need to transform the SLDS, Lit and Open WC packages in `transformIgnorePatterns`. With pnpm, account for the `.pnpm` directory as well as a flat `node_modules` layout.

Older versions of `@sl-design-system/shared` expose entry points under the `import` condition. When a resolver cannot find one, inspect the installed package's `exports` and configure that resolver condition for the affected package. Do not force all components onto one `shared` version to bypass the error: different component versions can require different entry points.

An `import.meta` parsing error means the test pipeline is treating ESM as CommonJS. Prefer the ESM/test configuration supported by your runner. An application-specific textual replacement of `import.meta` can change package behavior and must not be used as evidence that the actual package works.

JSDOM does not reproduce the browser's rendering, focus and custom-element internals. Stubs for `attachInternals`, constructed stylesheets or validity can make imports possible, but returning `valid: true` for every field hides validation defects. Keep such setup local to tests that need it and cover the real behavior in the browser.

</section>

<section>

## Browser smoke tests

Create an application fixture route that loads its production theme, polyfills and real SLDS packages. The following Playwright example assumes that `/test-fixtures/project-form` renders the reactive-form example and that a save handler updates an initially empty `role="status"` element. Replace the route and save result with your application's fixture.

```ts
import { test, expect } from '@playwright/test';

test('validates and saves a project with the keyboard', async ({ page }) => {
  await page.goto('/test-fixtures/project-form');
  await page.getByRole('button', { name: 'Save project', exact: true }).click();
  await expect(page.locator('sl-text-field')).toHaveJSProperty('valid', false);
  await expect(page.getByRole('status')).toBeEmpty();

  await page.getByRole('textbox', { name: 'Project name' }).fill('New project');
  await page.getByRole('combobox', { name: 'Visibility' }).click();
  await page.getByRole('option', { name: 'Team', exact: true }).click();
  await page.getByRole('textbox', { name: 'Project name' }).press('Enter');
  await expect(page.getByRole('status')).toHaveText('Project saved');
});
```

Playwright's role locators can reach controls in open shadow roots. Assert on user-facing behavior rather than private shadow selectors. Add an assertion on the application's fake backend or request count when verifying that Enter sends exactly one save.

Cover a cold direct load and in-app navigation; delayed options and programmatic `patchValue`; disable/enable and reset after an error; add/remove rows; and keyboard traversal through dialog content and footer. For tooltips, verify both an icon-only accessible name and a description on a visibly labelled action. Repeat relevant overlay tests in the browsers your application supports.

</section>
