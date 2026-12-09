---
title: Angular patterns
description: Compose SLDS controls into dynamic forms, asynchronous actions and multi-step workflows.
layout: categories/getting-started.njk
eleventyNavigation:
  parent: Support
  key: Angular patterns
---

<section>

## Dynamic forms and duplicate values

Use Angular Forms as the owner of the data and SLDS to render field labels and validation feedback. This example adds and removes rows, rejects duplicate names, and displays a save failure without discarding the user's input. Pass `saveProjects` from a parent component as a function returning a promise.

Install the packages used here and follow [Angular setup](/categories/support/angular/). The example needs `@sl-design-system/angular`, `button`, `form`, `inline-message` and `text-field`.

{% raw %}
```ts
import { Component, input, signal } from '@angular/core';
import {
  FormArray, FormControl, FormGroup, ReactiveFormsModule, Validators,
  type ValidatorFn
} from '@angular/forms';
import { ButtonComponent } from '@sl-design-system/angular/button';
import { FormComponent, FormFieldComponent } from '@sl-design-system/angular/form';
import { TextFieldDirective } from '@sl-design-system/angular/forms';
import { InlineMessageComponent } from '@sl-design-system/angular/inline-message';
import { TextFieldComponent } from '@sl-design-system/angular/text-field';
import type { Form } from '@sl-design-system/form';

const nonBlankName: ValidatorFn = control =>
  typeof control.value === 'string' && control.value.length > 0 && !control.value.trim()
    ? { whitespace: true }
    : null;

const uniqueNames: ValidatorFn = control => {
  const rows = control.getRawValue() as Array<{ name: string }>;
  const names = rows.map(row => row.name.trim().toLocaleLowerCase()).filter(Boolean);
  return new Set(names).size === names.length ? null : { duplicateNames: true };
};

@Component({
  selector: 'app-projects-form',
  imports: [
    ReactiveFormsModule, ButtonComponent, FormComponent, FormFieldComponent,
    TextFieldDirective, TextFieldComponent, InlineMessageComponent
  ],
  template: `
    <form [formGroup]="form" (ngSubmit)="submit(fields.el)">
      <sl-form #fields [validateOnBlur]="true" [attr.aria-busy]="saving()">
        @if (saveError(); as message) {
          <sl-inline-message variant="danger" [indismissible]="true">
            {{ message }}
          </sl-inline-message>
        }
        <div formArrayName="projects">
          @for (row of projects.controls; track row; let index = $index) {
            <div [formGroupName]="index">
              <sl-form-field [label]="'Project ' + (index + 1)">
                <sl-text-field
                  formControlName="name"
                  [required]="true"
                  [maxLength]="40"
                  [customValidity]="nameMessage(index)"
                ></sl-text-field>
              </sl-form-field>
              <sl-button
                type="button"
                [disabled]="saving() || projects.length === 1"
                [attr.aria-label]="'Remove project ' + (index + 1)"
                (click)="projects.removeAt(index)">
                Remove
              </sl-button>
            </div>
          }
        </div>
        <sl-button type="button" [disabled]="saving()" (click)="addRow()">Add project</sl-button>
        <sl-button type="button" [disabled]="saving()" (click)="reset(fields.el)">Reset</sl-button>
        <sl-button type="submit" variant="primary" [disabled]="saving()">
          {{ saving() ? 'Saving projects...' : 'Save projects' }}
        </sl-button>
      </sl-form>
    </form>
  `
})
export class ProjectsFormComponent {
  readonly saveProjects = input.required<(names: string[]) => Promise<void>>();
  readonly projects = new FormArray([this.newRow()], { validators: uniqueNames });
  readonly form = new FormGroup({ projects: this.projects });
  readonly saving = signal(false);
  readonly saveError = signal<string | null>(null);

  addRow(): void {
    this.projects.push(this.newRow());
  }

  nameMessage(index: number): string {
    const name = this.projects.at(index).controls.name.value.trim().toLocaleLowerCase();
    if (!name) return 'Enter a project name.';
    return this.projects.controls.some((row, other) =>
      other !== index && row.controls.name.value.trim().toLocaleLowerCase() === name
    ) ? 'Use a different project name.' : '';
  }

  async submit(fields: Form): Promise<void> {
    if (this.saving()) return;
    this.form.markAllAsTouched();
    const fieldsValid = fields.reportValidity();
    if (!fieldsValid || !this.form.valid) return;

    this.saving.set(true);
    this.saveError.set(null);
    this.form.disable({ emitEvent: false });
    try {
      await this.saveProjects()(this.projects.getRawValue().map(row => row.name.trim()));
    } catch {
      this.saveError.set('Projects could not be saved. Your changes are kept. Try again.');
    } finally {
      this.form.enable({ emitEvent: false });
      this.saving.set(false);
    }
  }

  reset(fields: Form): void {
    this.form.reset({ projects: this.projects.controls.map(() => ({ name: '' })) });
    this.saveError.set(null);
    // Angular owns the values; clear the SLDS interaction/feedback state using those values.
    fields.controls.forEach(control => control.reset(control.formValue));
  }

  private newRow() {
    return new FormGroup({
      name: new FormControl('', {
        nonNullable: true,
        validators: [Validators.required, nonBlankName, Validators.maxLength(40)]
      })
    });
  }
}
```
{% endraw %}

`Validators.required` does not reject a string containing only spaces. The `nonBlankName` validator rejects that value before submission, and `nameMessage()` supplies the field message. This keeps validation consistent with the trimmed names sent to the save callback.

Track rows by their control instance so removing a row keeps the other controls attached to the right data. After adding or removing a row, move focus to a useful remaining control or the new field. Wait for Angular to render and for the field's `updateComplete` before focusing it. Announce a row removal when its effect is not otherwise apparent.

A cross-field validator must participate in Angular's validity, as `uniqueNames` does here. Setting `showValidity="invalid"` only controls presentation; it does not add an Angular validation error or an actionable field message. A message supplied through `customValidity` must be cleared when its cause is corrected.

</section>

<section>

## Server errors and reset

Map a server response to a field only when that field can resolve the error, such as a name already in use. Keep the error in application state, merge a `server` key into the Angular control's errors, and bind its user-facing text to the field's `customValidity`. Clear only that server error and message when the user edits the relevant value; preserve errors from other validators. Angular's next validation run can overwrite errors set with `setErrors`, so keep the server message independently until it is cleared or revalidated.

Use an inline message for errors that apply to the whole operation, such as a connection failure. Keep the form data available for retry. An accessible error summary should link to the fields that need attention; avoid announcing both the summary and every duplicated field message. See [form accessibility](/categories/components/form/accessibility/).

An Angular form reset and an SLDS reset serve different owners. Reset the Angular model first, then clear any custom messages and SLDS interaction state, as in the example. Test reset after a failed submit as well as after a successful edit. Do not independently reset SLDS to an older initial snapshot while Angular holds new values.

</section>

<section>

## Asynchronous action buttons

Use a loading label, an optional spinner, a disabled button and a handler guard together. The button communicates progress; the guard prevents duplicate requests from other submit paths. This reusable component takes an application callback and keeps failed actions available for retry. Install `@sl-design-system/spinner` in addition to the button and inline-message packages.

{% raw %}
```ts
import { Component, input, signal } from '@angular/core';
import { ButtonComponent } from '@sl-design-system/angular/button';
import { InlineMessageComponent } from '@sl-design-system/angular/inline-message';
import { SpinnerComponent } from '@sl-design-system/angular/spinner';

@Component({
  selector: 'app-save-action',
  imports: [ButtonComponent, InlineMessageComponent, SpinnerComponent],
  template: `
    <sl-button
      type="button"
      variant="primary"
      [disabled]="saving()"
      [attr.aria-busy]="saving()"
      (click)="run()">
      @if (saving()) {
        <sl-spinner size="sm" aria-hidden="true"></sl-spinner>
      }
      {{ saving() ? 'Saving changes...' : 'Save changes' }}
    </sl-button>
    <span role="status">{{ saved() ? 'Changes saved.' : '' }}</span>
    @if (error(); as message) {
      <sl-inline-message variant="danger" [indismissible]="true">
        {{ message }}
      </sl-inline-message>
    }
  `
})
export class SaveActionComponent {
  readonly save = input.required<() => Promise<void>>();
  readonly saving = signal(false);
  readonly saved = signal(false);
  readonly error = signal<string | null>(null);

  async run(): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true);
    this.saved.set(false);
    this.error.set(null);
    try {
      await this.save()();
      this.saved.set(true);
    } catch {
      this.error.set('Changes could not be saved. Try again.');
    } finally {
      this.saving.set(false);
    }
  }
}
```
{% endraw %}

For an icon-only action, retain a stable accessible name while replacing the icon with a spinner. Prefer an inline error for a persistent failure; a tooltip is not an error notification. If a custom error popover is needed, keep a unique trigger/description relationship per instance and provide a keyboard-accessible way to read and dismiss it.

</section>

<section>

## Background jobs and progress

A background calculation has more states than a loading button: idle, pending, running, completed and failed. Keep its job id and state in the application so revisiting the page can resume observing the same job. The progress bar does not start, poll or retry the job itself.

Use [progress-bar composition](/categories/components/progress-bar/code/#background-jobs) for a percentage, processed-item count, background-running message and retry action. Use an indeterminate bar when total work is unknown. A failed operation must not look complete simply because the bar has reached 100%.

</section>

<section>

## Review before a bulk update

Compose a two-step workflow from form controls, a review area, inline messages and a button bar. Keep selected item ids and proposed changes in application state. Show the affected-item count and the proposed changes before confirmation. Disable Next while required selections or data are missing.

On confirmation, guard the save handler and temporarily disable actions that could lose or duplicate the request. If closing is blocked during a short save, communicate that state and restore cancellation on failure. For longer jobs, prefer a background operation that the user can leave safely. After an error, keep the choices and review available for retry. After success, return focus to a meaningful updated item or the action that opened the workflow.

This composition works in an SLDS dialog or in an existing application overlay. For a `DialogService` dialog, put title and actions in the documented slots and follow [dialog content and focus guidance](/categories/components/dialog/code/#content-lifecycle-and-focus). When mixing overlay libraries, review [top-layer migration](/categories/guidelines/overlays/#migration) before moving popups or dropdowns between containers.

</section>
