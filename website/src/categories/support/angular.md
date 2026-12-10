---
title: Angular
description: Set up Angular wrappers, bind values and events, and integrate SLDS with Angular forms.
layout: categories/getting-started.njk
eleventyNavigation:
  parent: Support
  key: Angular
---

<section>

## Set up Angular

Install the Angular wrappers and the component packages used in the examples. Then set up your application's theme. [Theme setup](/categories/getting-started/developers/#setup-a-theme)

```sh
npm install lit @sl-design-system/angular @sl-design-system/announcer @sl-design-system/icon \
  @sl-design-system/button @sl-design-system/form @sl-design-system/inline-message \
  @sl-design-system/listbox @sl-design-system/select @sl-design-system/text-field
```

Load the SLDS polyfills before importing the wrappers, including the scoped custom element registry polyfill. [Polyfill setup](/categories/getting-started/developers/#add-polyfills)

Import each wrapper from `@sl-design-system/angular/<component>`. The wrapper registers the web component and lets Angular recognize it in templates. For each control bound with `formControlName`, `[formControl]`, or `[(ngModel)]`, also import its matching directive from `@sl-design-system/angular/forms`. For example, `<sl-text-field>` uses both `TextFieldComponent` and `TextFieldDirective`. The directive connects the control's value, touched state, and disabled state to Angular Forms. A missing directive can cause Angular's “Missing value accessor” error.

The examples use standalone Angular components. In an application using NgModules, put the same wrappers and directives in the module's `imports`, and export them if other modules consume them. Importing a wrapper already registers its web component; an additional `register.js` import is unnecessary for that template.

For deployment and version changes, see [upgrading SLDS](/categories/support/upgrading/). For unit and browser tests, see [Angular testing](/categories/support/angular-testing/).

</section>

<section>

## First component

After loading your theme and calling its `setup()`, this component displays a button with an icon included in the theme. It does not need Angular Forms or `CUSTOM_ELEMENTS_SCHEMA`.

```ts
import { Component, signal } from '@angular/core';
import { ButtonComponent } from '@sl-design-system/angular/button';
import { IconComponent } from '@sl-design-system/angular/icon';

@Component({
  selector: 'app-details-toggle',
  imports: [ButtonComponent, IconComponent],
  template: `
    <sl-button [attr.aria-expanded]="expanded()" (click)="expanded.set(!expanded())">
      <sl-icon name="face-smile"></sl-icon>
      Toggle details
    </sl-button>
    @if (expanded()) {
      <p>Project details are visible.</p>
    }
  `
})
export class DetailsToggleComponent {
  readonly expanded = signal(false);
}
```

Register additional Font Awesome icons once in a shared application entry point. See [icon registration](/categories/components/icon/code/#using-additional-font-awesome-pro-icons).

</section>

<section>

## Properties, events and references

Use property bindings for booleans, arrays and objects. `[disabled]="false"` enables a control; `disabled="false"` still adds a boolean HTML attribute. Use `[attr.aria-label]` for an accessible label, including controls outside a labelled `sl-form-field`.

| Template element | Wrapper import | Additional import for Angular Forms |
| --- | --- | --- |
| `sl-text-field` | `TextFieldComponent` from `@sl-design-system/angular/text-field` | `TextFieldDirective` |
| `sl-text-area` | `TextAreaComponent` from `@sl-design-system/angular/text-area` | `TextAreaDirective` |
| `sl-select` | `SelectComponent` from `@sl-design-system/angular/select` | `SelectDirective` |
| `sl-option` | `OptionComponent` from `@sl-design-system/angular/listbox` | None |
| `sl-combobox` | `ComboboxComponent` from `@sl-design-system/angular/combobox` | `ComboboxDirective` |
| `sl-checkbox` | `CheckboxComponent` from `@sl-design-system/angular/checkbox` | `CheckboxDirective` |
| `sl-checkbox-group` | `CheckboxGroupComponent` from `@sl-design-system/angular/checkbox` | `CheckboxGroupDirective` |
| `sl-radio-group` | `RadioGroupComponent` from `@sl-design-system/angular/radio-group` | `RadioGroupDirective` |
| `sl-switch` | `SwitchComponent` from `@sl-design-system/angular/switch` | `SwitchDirective` |

{.ds-table .ds-table-align-top}

The value-accessor directives in the last column come from `@sl-design-system/angular/forms`. A standalone checkbox or switch returns its configured value (defaulting to `true`) when checked and `null` when unchecked. Angular's value accessors and `(slChange)` preserve that value; a non-nullable Angular control does not coerce it to `false`. Use a nullable form value or normalize the value explicitly for an application boolean model, for example `detail !== null`. A checkbox group has an array of selected child values. A select or radio group returns the selected option's value, which can be an object when assigned as a property.

The wrappers expose camelCase outputs. For example, the web component's `sl-change` event becomes `(slChange)`; its value remains in `$event.detail`. `(slClear)` and `(slBlur)` follow the same convention on components that expose those events. Subscribe to `control.valueChanges` when a side effect should include programmatic form updates as well as user edits; use `(slChange)` for user-driven actions such as navigation.

{% raw %}
```html
<sl-select [value]="selectedLevel()" (slChange)="selectedLevel.set($event.detail)">
  @for (level of levels(); track level.id) {
    <sl-option [value]="level.id">{{ level.label }}</sl-option>
  }
</sl-select>
```
{% endraw %}

A template reference such as `#field` refers to the Angular wrapper. `field.el` is the underlying web component. Wait for `field.el.updateComplete` before reading rendered internals. Prefer public methods such as `focus()` over querying a shadow root.

For an existing application using raw custom elements, migrate a template by replacing its registration import with the wrapper, using the wrapper's outputs, and adding value-accessor directives where Angular Forms is used. Keep schemas needed by unrelated custom elements; the SLDS wrappers themselves do not require a schema. See [Angular schemas](https://angular.dev/api/core/CUSTOM_ELEMENTS_SCHEMA).

</section>

<section>

## Choose a submit model

Wrap each labelled control in `<sl-form-field>`. Choose one submit entry point for the form:

| Model | Binding | Validation before saving |
| --- | --- | --- |
| Native form with Angular Forms | `<form (ngSubmit)="submit(fields.el)">` containing `<sl-form #fields>` | Call `fields.reportValidity()` and check Angular's `form.valid`. |
| SLDS form without an outer native form | `<sl-form [formGroup]="form" (slSubmit)="save()">` | SLDS `requestSubmit()` reports control validity before emitting; the handler must also check Angular's `form.valid`. |

{.ds-table .ds-table-align-top}

Use `type="submit"` on the save button. Use `type="button"` for add-row, remove-row, cancel and retry actions. Do not bind both `keyup.enter` and submit to save: a single Enter key press can otherwise run the action twice. Guard the handler while a save is in progress, even if the button is disabled.

An Angular `FormGroup` directive on `sl-form` does not turn it into a native form or provide `(ngSubmit)`. The examples below use the native form model. Angular adds `novalidate` to native forms by default, allowing the handler to display SLDS feedback before deciding whether to save.

</section>

<section>

## Reactive forms

Import `ReactiveFormsModule` and set up the controls in TypeScript. This example binds a text field and a select. The `required` inputs tell SLDS to show required-field feedback. The Angular `minLength` validator checks the project name, and `[customValidity]` passes its message to the text field. An empty string clears the custom message when the value is corrected.

```ts
import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ButtonComponent } from '@sl-design-system/angular/button';
import { FormComponent, FormFieldComponent } from '@sl-design-system/angular/form';
import { SelectDirective, TextFieldDirective } from '@sl-design-system/angular/forms';
import { OptionComponent } from '@sl-design-system/angular/listbox';
import { SelectComponent } from '@sl-design-system/angular/select';
import { TextFieldComponent } from '@sl-design-system/angular/text-field';
import type { Form } from '@sl-design-system/form';

@Component({
  selector: 'app-project-form',
  imports: [
    ReactiveFormsModule,
    ButtonComponent,
    FormComponent,
    FormFieldComponent,
    OptionComponent,
    SelectComponent,
    SelectDirective,
    TextFieldComponent,
    TextFieldDirective
  ],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit(fields.el)">
      <sl-form #fields [validateOnBlur]="true">
        <sl-form-field label="Project name">
          <sl-text-field
            formControlName="projectName"
            [required]="true"
            [customValidity]="
              form.controls.projectName.hasError('minlength')
                ? 'Enter at least 3 characters.'
                : ''
            "></sl-text-field>
        </sl-form-field>

        <sl-form-field label="Visibility">
          <sl-select formControlName="visibility" [required]="true">
            <sl-option value="private">Private</sl-option>
            <sl-option value="team">Team</sl-option>
          </sl-select>
        </sl-form-field>

        <sl-button type="submit" variant="primary">Save project</sl-button>
      </sl-form>
    </form>
  `
})
export class ProjectFormComponent {
  readonly form = new FormGroup({
    projectName: new FormControl('', [Validators.required, Validators.minLength(3)]),
    visibility: new FormControl<string | null>(null, Validators.required)
  });

  submit(fields: Form): void {
    const fieldsValid = fields.reportValidity();

    if (!fieldsValid || !this.form.valid) {
      return;
    }

    // Save this.form.value.
  }
}
```

`fields.el` gives you the underlying `<sl-form>` element. Call `reportValidity()` on every submit attempt to show feedback for all SLDS fields, including untouched fields. Check Angular's `form.valid` before saving so errors from Angular validators also block submission. [Angular reactive forms](https://angular.dev/guide/forms/reactive-forms)

</section>

<section>

## Template-driven forms

Import `FormsModule`, add a unique `name` to each control in the form, and use `[(ngModel)]` to bind it to your data. In this example `[required]="true"` configures both Angular and SLDS validation.

```ts
import { Component } from '@angular/core';
import { FormsModule, type NgForm } from '@angular/forms';
import { ButtonComponent } from '@sl-design-system/angular/button';
import { FormComponent, FormFieldComponent } from '@sl-design-system/angular/form';
import { TextFieldDirective } from '@sl-design-system/angular/forms';
import { TextFieldComponent } from '@sl-design-system/angular/text-field';
import type { Form } from '@sl-design-system/form';

@Component({
  selector: 'app-profile-form',
  imports: [
    FormsModule,
    ButtonComponent,
    FormComponent,
    FormFieldComponent,
    TextFieldComponent,
    TextFieldDirective
  ],
  template: `
    <form #form="ngForm" (ngSubmit)="submit(form, fields.el)">
      <sl-form #fields>
        <sl-form-field label="Display name">
          <sl-text-field name="displayName" [(ngModel)]="displayName" [required]="true"></sl-text-field>
        </sl-form-field>

        <sl-button type="submit" variant="primary">Save profile</sl-button>
      </sl-form>
    </form>
  `
})
export class ProfileFormComponent {
  displayName = '';

  submit(form: NgForm, fields: Form): void {
    const fieldsValid = fields.reportValidity();

    if (!fieldsValid || !form.valid) {
      return;
    }

    // Save this.displayName.
  }
}
```

See also [Angular template-driven forms](https://angular.dev/guide/forms/template-driven-forms).

</section>

<section>

## Validation and error feedback

Angular tracks `dirty` and `touched` and runs its configured validators. SLDS controls expose their own validity and show field messages when validity is reported. The form directives expose supported SLDS validation errors to Angular. For an Angular-only validator, use `[customValidity]` to give SLDS a field message, as shown in the reactive example. [Angular form validation](https://angular.dev/guide/forms/form-validation)

By default, SLDS shows field errors after a call to `reportValidity()`. Set `[validateOnBlur]="true"` on `<sl-form>` to report errors when users leave a field. For example, tabbing through an empty required text field leaves it quiet. Typing, clearing the value, then leaving the field shows the error. Once a field has reported its validity, its feedback updates as the value changes. [SLDS validation triggers by control](/categories/components/form/code/#validate-on-blur)

Use a field message for an error the user can resolve in a specific control. Use an inline message near the top of the form for an error that applies to the whole form, such as a failed save. Import `InlineMessageComponent` from `@sl-design-system/angular/inline-message`. In this example, `saveError` is a `signal<string | null>` that you clear before each save attempt and set to an actionable message if the save fails.

{% raw %}
```html
@if (saveError(); as message) {
  <sl-inline-message variant="danger" [indismissible]="true">{{ message }}</sl-inline-message>
}
```
{% endraw %}

For screen reader announcements, import `AnnouncerComponent` from `@sl-design-system/angular/announcer` and include one `<sl-announcer>` in your app shell. If you also provide an error summary that repeats field messages, set `[announceErrors]="false"` on `<sl-form>` so screen readers hear the summary once. [SLDS form accessibility](/categories/components/form/accessibility/)

</section>

<section>

## Signal Forms

Signal Forms use a different control contract from `ControlValueAccessor`. The classic directives from `@sl-design-system/angular/forms` remain the integration for reactive and template-driven forms. Do not assume that binding `[formField]` directly to a generated wrapper maps every Signal Forms state correctly. For example, Signal Forms can provide `pattern` as an array of regular expressions, while the SLDS text field expects a string. See [Angular custom controls](https://angular.dev/guide/forms/signals/custom-controls).

An application-owned adapter can expose a `FormValueControl<string>` and translate only the states it supports. This Angular 22 example wraps a text field and maps value, disabled, readonly, touched and error messages. It deliberately does not import `TextFieldDirective` or provide `NG_VALUE_ACCESSOR`: the outer adapter connects through its value model. The adapter's `errors` input receives Signal Forms errors, and `customValidity` gives SLDS their text. After Angular has applied the bindings, the adapter waits for the text field's Lit update before reporting validity. SLDS then generates the visible error and announces it through the application's announcer. Once the form field has rendered its error, the adapter also links that error directly from the native input. Changing `showValidity` or rendering an error alone does not establish an accessible description.

{% raw %}
```ts
import { Component, afterRenderEffect, computed, input, model, output, signal, viewChild } from '@angular/core';
import { FormField, form, required, type FormValueControl, type ValidationError } from '@angular/forms/signals';
import { ButtonComponent } from '@sl-design-system/angular/button';
import { FormFieldComponent } from '@sl-design-system/angular/form';
import { TextFieldComponent } from '@sl-design-system/angular/text-field';

@Component({
  selector: 'app-signal-text',
  imports: [FormFieldComponent, TextFieldComponent],
  template: `
    <sl-form-field [label]="label()">
      <sl-text-field
        [value]="value()"
        [disabled]="disabled()"
        [readonly]="readonly()"
        [customValidity]="errorMessage()"
        (slChange)="value.set($event.detail ?? '')"
        (slBlur)="touch.emit()"
      ></sl-text-field>
    </sl-form-field>
  `
})
export class SignalTextComponent implements FormValueControl<string> {
  readonly value = model('');
  readonly label = input('');
  readonly disabled = input(false);
  readonly readonly = input(false);
  readonly touched = input(false);
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  readonly touch = output<void>();
  readonly errorMessage = computed(() =>
    this.errors().map(error => error.message).filter(Boolean).join(' ')
  );
  private readonly textField = viewChild.required(TextFieldComponent);
  private readonly formField = viewChild.required(FormFieldComponent);

  constructor() {
    afterRenderEffect(onCleanup => {
      const field = this.textField().el;
      const container = this.formField().el;
      const touched = this.touched();
      const value = this.value();
      // Re-report changed errors even when the touched state stays true.
      this.errorMessage();
      let current = true;
      onCleanup(() => { current = false; });

      void field.updateComplete.then(async () => {
        if (!current || !field.isConnected) return;
        if (touched) {
          field.reportValidity();
        } else {
          field.reset(value);
        }

        await container.updateComplete;
        if (!current || !container.isConnected) return;
        const error = container.querySelector('sl-error');
        if (error) {
          error.id ||= `${field.id}-error`;
          const descriptions = new Set(
            (field.input.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean)
          );
          descriptions.add(error.id);
          field.input.setAttribute('aria-describedby', [...descriptions].join(' '));
        }
      });
    });
  }
}

@Component({
  selector: 'app-signal-profile',
  imports: [FormField, SignalTextComponent, ButtonComponent],
  template: `
    <form novalidate (submit)="submit($event)">
      <app-signal-text label="Display name" [formField]="profile.name" />
      <sl-button type="submit">Save profile</sl-button>
    </form>
  `
})
export class SignalProfileComponent {
  readonly data = signal({ name: '' });
  readonly profile = form(this.data, fields => {
    required(fields.name, { message: 'Enter a display name.' });
  });

  submit(event: Event): void {
    event.preventDefault();
    this.profile.name().markAsTouched();
    if (this.profile().invalid() || this.profile().pending()) return;
    // Save this.data().
  }
}
```
{% endraw %}

Keep one `sl-announcer` in the application shell, as described in [validation and error feedback](#validation-and-error-feedback). The generated SLDS error supplies both the visible feedback and the accessible description. The adapter adds its id to `aria-describedby` on `field.input`, preserving other description ids and avoiding duplicates when focus returns to the field. Setting this attribute only on the `sl-text-field` host does not associate the error with its native input. SLDS removes the error reference when validation clears. Before the field is touched, `reset(value)` clears SLDS feedback without changing the model value. Cleanup prevents an obsolete update callback from changing the feedback after the state changes or the control is destroyed.

This adapter does not replace every native text-field constraint. Add mappings and browser tests when introducing constraints such as `minLength`, or a control with a different value type. A checkbox-style adapter uses `FormCheckboxControl` and a `checked` model instead. Keep value-accessor support on existing application controls until the forms consuming them have migrated.

</section>

<section>

## Lifecycle and troubleshooting

If a field is not recognized, check the wrapper import first. If Angular reports a missing value accessor, check the matching forms directive. Replacing the wrapper with `CUSTOM_ELEMENTS_SCHEMA` does not provide a value accessor.

A custom element being registered is different from its first Lit render being complete. For code that needs a rendered element, obtain the wrapper after view initialization and await its `el.updateComplete`. Keep asynchronous options and values as Angular property bindings; do not clone projected option nodes or mutate the component's shadow DOM to synchronize a form.

Some applications on older combinations of Angular wrappers and component packages defer rendering controls until `afterNextRender`, or defer select values while projected options connect. These are version-specific workarounds, not required setup for every application. Before retaining one, reproduce a cold direct page load and a route transition with the installed versions, and check the corresponding release notes. Known reports include [form control connection timing](https://github.com/sl-design-system/components/issues/3599) and [select option projection](https://github.com/sl-design-system/components/pull/3460). Record the affected versions and a removal condition alongside any workaround.

For disabling a reactive control, call `control.disable()` or `control.enable()` so Angular and the component share the same state. Use `{ emitEvent: false }` when synchronizing external state without triggering a value-change loop. If a checkbox group must disable only some options, bind `disabled` on those children separately and test it after both user selection and `patchValue()`.

See [Angular patterns](/categories/support/angular-patterns/) for dynamic forms and async actions, [tooltip integration](/categories/components/tooltip/code/#angular), [Angular dialogs](/categories/components/dialog/code/#angular-service), [combobox options](/categories/components/combobox/code/#angular-and-dependent-options) and [grid renderers](/categories/components/grid/code/#angular-and-lit-renderers).

</section>
