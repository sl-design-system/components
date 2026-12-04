import { JsonPipe } from '@angular/common';
import {
  Component,
  type ElementRef,
  ViewChild,
  type WritableSignal,
  input,
  signal
} from '@angular/core';
import {
  type AbstractControl,
  FormControl,
  FormGroup,
  FormsModule,
  ReactiveFormsModule,
  type ValidationErrors,
  Validators
} from '@angular/forms';
import { ButtonComponent } from '@sl-design-system/angular/button';
import { ButtonBarComponent } from '@sl-design-system/angular/button-bar';
import { CheckboxComponent, CheckboxGroupComponent } from '@sl-design-system/angular/checkbox';
import { ComboboxComponent } from '@sl-design-system/angular/combobox';
import { DateFieldComponent } from '@sl-design-system/angular/date-field';
import { FormComponent, FormFieldComponent } from '@sl-design-system/angular/form';
import {
  CheckboxDirective,
  CheckboxGroupDirective,
  ComboboxDirective,
  NumberFieldDirective,
  RadioGroupDirective,
  SelectDirective,
  SwitchDirective,
  TextAreaDirective,
  TextFieldDirective,
  TimeFieldDirective
} from '@sl-design-system/angular/forms';
import { InlineMessageComponent } from '@sl-design-system/angular/inline-message';
import { OptionComponent } from '@sl-design-system/angular/listbox';
import { NumberFieldComponent } from '@sl-design-system/angular/number-field';
import { RadioComponent, RadioGroupComponent } from '@sl-design-system/angular/radio-group';
import { SelectComponent } from '@sl-design-system/angular/select';
import { SwitchComponent } from '@sl-design-system/angular/switch';
import { TextAreaComponent } from '@sl-design-system/angular/text-area';
import { TextFieldComponent } from '@sl-design-system/angular/text-field';
import { TimeFieldComponent } from '@sl-design-system/angular/time-field';
import { Form } from '@sl-design-system/form';
import { type Meta, type StoryFn, moduleMetadata } from '@storybook/angular-vite';
import { DateFieldDirective } from '../src/forms/date-field.directive';

const formOptions = [
  { label: 'Option 1', value: '1' },
  { label: 'Option 2', value: '2' },
  { label: 'Option 3', value: '3' }
];

const createInitialValues = () => ({
  checkboxGroup: ['1'],
  comboboxMultiple: ['Option 1', 'Option 2'],
  comboboxSingle: 'Option 1',
  dateField: '2026-01-01',
  numberField: 10,
  radioGroup: '2',
  select: '1',
  textArea: 'Text area',
  textField: 'Text field',
  timeField: '13:45'
});

@Component({
  selector: 'sla-all-form-controls-reactive',
  template: `
    <sl-form [formGroup]="formGroup">
      <sl-form-field label="Text field">
        <sl-text-field formControlName="textField" autofocus></sl-text-field>
      </sl-form-field>

      <sl-form-field label="Number field">
        <sl-number-field formControlName="numberField"></sl-number-field>
      </sl-form-field>

      <sl-form-field label="Date field">
        <sl-date-field formControlName="dateField"></sl-date-field>
      </sl-form-field>

      <sl-form-field label="Time field">
        <sl-time-field formControlName="timeField"></sl-time-field>
      </sl-form-field>

      <sl-form-field label="Textarea">
        <sl-text-area formControlName="textArea"></sl-text-area>
      </sl-form-field>

      <sl-form-field label="Checkbox">
        <sl-checkbox formControlName="checkbox" value="checked">Checkbox</sl-checkbox>
      </sl-form-field>

      <sl-form-field label="Select">
        <sl-select formControlName="select">
          @for (option of options(); track option.value) {
            <sl-option [value]="option.value">{{ option.label }}</sl-option>
          }
        </sl-select>
      </sl-form-field>

      <sl-form-field label="Combobox - single select">
        <sl-combobox
          formControlName="comboboxSingle"
          placeholder="Select an option"
          style="max-width: 500px">
          <sl-listbox>
            @for (option of options(); track option.value) {
              <sl-option>{{ option.label }}</sl-option>
            }
          </sl-listbox>
        </sl-combobox>
      </sl-form-field>

      <sl-form-field label="Combobox - multiple select">
        <sl-combobox
          formControlName="comboboxMultiple"
          multiple
          placeholder="Select one or more options"
          style="max-width: 500px">
          <sl-listbox>
            @for (option of options(); track option.value) {
              <sl-option>{{ option.label }}</sl-option>
            }
          </sl-listbox>
        </sl-combobox>
      </sl-form-field>

      <sl-form-field label="Switch">
        <sl-switch formControlName="switch" reverse value="toggled">Toggle me</sl-switch>
      </sl-form-field>

      <sl-form-field label="Checkbox group">
        <sl-checkbox-group formControlName="checkboxGroup" [required]="withInitialValues()">
          <sl-checkbox value="0">One</sl-checkbox>
          <sl-checkbox value="1">Two</sl-checkbox>
          <sl-checkbox value="2">Three</sl-checkbox>
        </sl-checkbox-group>
      </sl-form-field>

      <sl-form-field label="Radio group">
        <sl-radio-group formControlName="radioGroup" [required]="withInitialValues()">
          <sl-radio value="1">One</sl-radio>
          <sl-radio value="2">Two</sl-radio>
          <sl-radio value="3">Three</sl-radio>
        </sl-radio-group>
      </sl-form-field>

      @if (withInitialValues()) {
        <sl-button-bar align="end">
          <sl-button (click)="resetToInitialValues()">Reset</sl-button>
        </sl-button-bar>
      }
    </sl-form>

    <pre>{{ formGroup.value | json }}</pre>
    @if (withInitialValues()) {
      <p>Form status: {{ formGroup.status }}</p>
    }
  `,
  imports: [
    JsonPipe,
    ReactiveFormsModule,
    ButtonComponent,
    ButtonBarComponent,
    CheckboxDirective,
    CheckboxGroupDirective,
    ComboboxDirective,
    DateFieldDirective,
    NumberFieldDirective,
    RadioGroupDirective,
    SelectDirective,
    SwitchDirective,
    TextAreaDirective,
    TextFieldDirective,
    TimeFieldDirective
  ]
})
export class AllFormControlsReactiveComponent {
  withInitialValues = input(false);

  formGroup = new FormGroup({
    checkbox: new FormControl('checked'),
    checkboxGroup: new FormControl(['2', '1', '0']),
    comboboxSingle: new FormControl(''),
    comboboxMultiple: new FormControl<string | string[]>(''),
    dateField: new FormControl<Date | string>(new Date(2026, 0, 1)),
    numberField: new FormControl(10),
    radioGroup: new FormControl('1'),
    select: new FormControl('1'),
    switch: new FormControl('toggled'),
    textArea: new FormControl('Text area'),
    textField: new FormControl('Text field'),
    timeField: new FormControl('13:45')
  });

  options: WritableSignal<Array<{ label: string; value: string }>> = signal([]);

  ngOnInit(): void {
    if (this.withInitialValues()) {
      this.options.set(formOptions);
      this.resetToInitialValues();
    }
  }

  ngAfterViewInit(): void {
    if (!this.withInitialValues()) {
      setTimeout(() => this.options.set(formOptions), 500);
    }
  }

  resetToInitialValues(): void {
    this.formGroup.reset({ ...createInitialValues(), checkbox: 'checked', switch: 'toggled' });
  }
}

@Component({
  selector: 'sla-all-form-controls-empty-reactive',
  template: `
    <sl-form #form [formGroup]="formGroup">
      <sl-form-field label="Text field">
        <sl-text-field formControlName="textField" required autofocus></sl-text-field>
      </sl-form-field>

      <sl-form-field label="Number field">
        <sl-number-field formControlName="numberField" required></sl-number-field>
      </sl-form-field>

      <sl-form-field label="Date field">
        <sl-date-field formControlName="dateField" required></sl-date-field>
      </sl-form-field>

      <sl-form-field label="Time field">
        <sl-time-field formControlName="timeField" required></sl-time-field>
      </sl-form-field>

      <sl-form-field label="Text area">
        <sl-text-area formControlName="textArea" required></sl-text-area>
      </sl-form-field>

      <sl-form-field label="Checkbox">
        <sl-checkbox formControlName="checkbox" required>Checkbox</sl-checkbox>
      </sl-form-field>

      <sl-form-field label="Select">
        <sl-select formControlName="select" required>
          @for (option of options(); track option.value) {
            <sl-option [value]="option.value">{{ option.label }}</sl-option>
          }
        </sl-select>
      </sl-form-field>

      <sl-form-field label="Combobox - single select">
        <sl-combobox formControlName="comboboxSingle" required style="max-width: 500px">
          <sl-listbox>
            @for (option of options(); track option.value) {
              <sl-option>{{ option.label }}</sl-option>
            }
          </sl-listbox>
        </sl-combobox>
      </sl-form-field>

      <sl-form-field label="Combobox - multiple select">
        <sl-combobox formControlName="comboboxMultiple" multiple required style="max-width: 500px">
          <sl-listbox>
            @for (option of options(); track option.value) {
              <sl-option>{{ option.label }}</sl-option>
            }
          </sl-listbox>
        </sl-combobox>
      </sl-form-field>

      <sl-form-field label="Switch">
        <sl-switch formControlName="switch" reverse>Toggle me</sl-switch>
      </sl-form-field>

      <sl-form-field label="Checkbox group">
        <sl-checkbox-group formControlName="checkboxGroup" required>
          <sl-checkbox value="0">One</sl-checkbox>
          <sl-checkbox value="1">Two</sl-checkbox>
          <sl-checkbox value="2">Three</sl-checkbox>
        </sl-checkbox-group>
      </sl-form-field>

      <sl-form-field label="Radio group">
        <sl-radio-group formControlName="radioGroup" required>
          <sl-radio value="1">One</sl-radio>
          <sl-radio value="2">Two</sl-radio>
          <sl-radio value="3">Three</sl-radio>
        </sl-radio-group>
      </sl-form-field>

      <sl-button-bar align="end">
        <sl-button (click)="onClick()" variant="primary">Report validity</sl-button>
      </sl-button-bar>
    </sl-form>

    <pre>{{ formGroup.value | json }}</pre>
  `,
  imports: [
    JsonPipe,
    ReactiveFormsModule,
    ButtonComponent,
    ButtonBarComponent,
    CheckboxDirective,
    CheckboxGroupDirective,
    ComboboxDirective,
    DateFieldDirective,
    NumberFieldDirective,
    RadioGroupDirective,
    SelectDirective,
    SwitchDirective,
    TextAreaDirective,
    TextFieldDirective,
    TimeFieldDirective
  ]
})
export class AllFormControlsEmptyReactiveComponent {
  @ViewChild('form') form!: ElementRef<Form>;

  formGroup = new FormGroup({
    checkbox: new FormControl(false),
    checkboxGroup: new FormControl([]),
    comboboxSingle: new FormControl(''),
    comboboxMultiple: new FormControl(''),
    dateField: new FormControl(''),
    numberField: new FormControl(),
    radioGroup: new FormControl(''),
    select: new FormControl(''),
    switch: new FormControl(false),
    textArea: new FormControl(''),
    textField: new FormControl(''),
    timeField: new FormControl('')
  });

  options: WritableSignal<Array<{ label: string; value: string }>> = signal([]);

  ngAfterViewInit(): void {
    setTimeout(() => {
      this.options.set([
        { label: 'Option 1', value: '1' },
        { label: 'Option 2', value: '2' },
        { label: 'Option 3', value: '3' }
      ]);
    }, 500);
  }

  onClick(): void {
    this.form.nativeElement.reportValidity();
  }
}

@Component({
  selector: 'sla-all-form-controls-template',
  template: `
    <sl-form>
      <sl-form-field label="Text field">
        <sl-text-field [(ngModel)]="formGroup.textField" autofocus></sl-text-field>
      </sl-form-field>

      <sl-form-field label="Number field">
        <sl-number-field [(ngModel)]="formGroup.numberField"></sl-number-field>
      </sl-form-field>

      <sl-form-field label="Date field">
        <sl-date-field [(ngModel)]="formGroup.dateField"></sl-date-field>
      </sl-form-field>

      <sl-form-field label="Time field">
        <sl-time-field [(ngModel)]="formGroup.timeField"></sl-time-field>
      </sl-form-field>

      <sl-form-field label="Text area">
        <sl-text-area [(ngModel)]="formGroup.textArea"></sl-text-area>
      </sl-form-field>

      <sl-form-field label="Checkbox">
        <sl-checkbox [(ngModel)]="formGroup.checkbox" value="checked">Checkbox</sl-checkbox>
      </sl-form-field>

      <sl-form-field label="Select">
        <sl-select [(ngModel)]="formGroup.select">
          <sl-option value="1">Option 1</sl-option>
          <sl-option value="2">Option 2</sl-option>
          <sl-option value="3">Option 3</sl-option>
        </sl-select>
      </sl-form-field>

      <sl-form-field label="Combobox - single select">
        <sl-combobox [(ngModel)]="formGroup.comboboxSingle" style="max-width: 500px">
          <sl-listbox>
            <sl-option>Option 1</sl-option>
            <sl-option>Option 2</sl-option>
            <sl-option>Option 3</sl-option>
          </sl-listbox>
        </sl-combobox>
      </sl-form-field>

      <sl-form-field label="Combobox - multiple select">
        <sl-combobox [(ngModel)]="formGroup.comboboxMultiple" multiple style="max-width: 500px">
          <sl-listbox>
            <sl-option>Option 1</sl-option>
            <sl-option>Option 2</sl-option>
            <sl-option>Option 3</sl-option>
          </sl-listbox>
        </sl-combobox>
      </sl-form-field>

      <sl-form-field label="Switch">
        <sl-switch [(ngModel)]="formGroup.switch" reverse value="toggled">Toggle me</sl-switch>
      </sl-form-field>

      <sl-form-field label="Checkbox group">
        <sl-checkbox-group [(ngModel)]="formGroup.checkboxGroup">
          <sl-checkbox value="0">Check me</sl-checkbox>
          <sl-checkbox value="1">No me</sl-checkbox>
          <sl-checkbox value="2">I was here first</sl-checkbox>
        </sl-checkbox-group>
      </sl-form-field>

      <sl-form-field label="Radio group">
        <sl-radio-group [(ngModel)]="formGroup.radioGroup">
          <sl-radio value="1">One</sl-radio>
          <sl-radio value="2">Two</sl-radio>
          <sl-radio value="3">Three</sl-radio>
        </sl-radio-group>
      </sl-form-field>
    </sl-form>

    <pre>{{ formGroup | json }}</pre>
  `,
  imports: [
    JsonPipe,
    FormsModule,
    CheckboxDirective,
    CheckboxGroupDirective,
    ComboboxDirective,
    DateFieldDirective,
    NumberFieldDirective,
    RadioGroupDirective,
    SelectDirective,
    SwitchDirective,
    TextAreaDirective,
    TextFieldDirective,
    TimeFieldDirective
  ]
})
export class AllFormControlsTemplateComponent {
  withInitialValues = input(false);

  formGroup = {
    checkbox: 'checked',
    checkboxGroup: ['2', '1', '0'],
    comboboxMultiple: ['Option 1', 'Option 2'],
    comboboxSingle: 'Option 1',
    dateField: '01/01/2026',
    numberField: 10,
    radioGroup: '1',
    select: '1',
    switch: 'toggled',
    textArea: 'Text area',
    textField: 'Text field',
    timeField: '13:45'
  };

  ngOnInit(): void {
    if (this.withInitialValues()) {
      this.formGroup = { ...createInitialValues(), checkbox: 'checked', switch: 'toggled' };
    }
  }
}

@Component({
  selector: 'sla-all-form-controls-template-driven-on-blur',
  template: `
    <sl-form #form validate-on-blur>
      <sl-form-field label="Text field">
        <sl-text-field [(ngModel)]="formGroup.textField" required></sl-text-field>
      </sl-form-field>

      <sl-form-field label="Number field">
        <sl-number-field [(ngModel)]="formGroup.numberField" required></sl-number-field>
      </sl-form-field>

      <sl-form-field label="Date field">
        <sl-date-field [(ngModel)]="formGroup.dateField" required></sl-date-field>
      </sl-form-field>

      <sl-form-field label="Time field">
        <sl-time-field [(ngModel)]="formGroup.timeField" required></sl-time-field>
      </sl-form-field>

      <sl-form-field label="Text area">
        <sl-text-area [(ngModel)]="formGroup.textArea" required></sl-text-area>
      </sl-form-field>

      <sl-form-field label="Checkbox">
        <sl-checkbox [(ngModel)]="formGroup.checkbox" required>Checkbox</sl-checkbox>
      </sl-form-field>

      <sl-form-field label="Select">
        <sl-select [(ngModel)]="formGroup.select" required>
          <sl-option value="1">Option 1</sl-option>
          <sl-option value="2">Option 2</sl-option>
          <sl-option value="3">Option 3</sl-option>
        </sl-select>
      </sl-form-field>

      <sl-form-field label="Combobox - single select">
        <sl-combobox [(ngModel)]="formGroup.comboboxSingle" required>
          <sl-listbox>
            <sl-option>Option 1</sl-option>
            <sl-option>Option 2</sl-option>
            <sl-option>Option 3</sl-option>
          </sl-listbox>
        </sl-combobox>
      </sl-form-field>

      <sl-form-field label="Combobox - multiple select">
        <sl-combobox [(ngModel)]="formGroup.comboboxMultiple" multiple required>
          <sl-listbox>
            <sl-option>Option 1</sl-option>
            <sl-option>Option 2</sl-option>
            <sl-option>Option 3</sl-option>
          </sl-listbox>
        </sl-combobox>
      </sl-form-field>

      <sl-form-field label="Switch">
        <sl-switch [(ngModel)]="formGroup.switch" reverse>Toggle me</sl-switch>
      </sl-form-field>

      <sl-form-field label="Checkbox group">
        <sl-checkbox-group [(ngModel)]="formGroup.checkboxGroup" required>
          <sl-checkbox value="0">Check me</sl-checkbox>
          <sl-checkbox value="1">No me</sl-checkbox>
          <sl-checkbox value="2">I was here first</sl-checkbox>
        </sl-checkbox-group>
      </sl-form-field>

      <sl-form-field label="Radio group">
        <sl-radio-group [(ngModel)]="formGroup.radioGroup" required>
          <sl-radio value="1">One</sl-radio>
          <sl-radio value="2">Two</sl-radio>
          <sl-radio value="3">Three</sl-radio>
        </sl-radio-group>
      </sl-form-field>

      <sl-button-bar align="end">
        <sl-button (click)="onClick()" variant="primary">Report validity</sl-button>
      </sl-button-bar>
    </sl-form>

    <pre>{{ formGroup | json }}</pre>
  `,
  imports: [
    JsonPipe,
    FormsModule,
    ButtonComponent,
    ButtonBarComponent,
    CheckboxDirective,
    CheckboxGroupDirective,
    ComboboxDirective,
    DateFieldDirective,
    NumberFieldDirective,
    RadioGroupDirective,
    SelectDirective,
    SwitchDirective,
    TextAreaDirective,
    TextFieldDirective,
    TimeFieldDirective
  ]
})
export class AllFormControlsTemplateDrivenBlurComponent {
  @ViewChild('form') form!: ElementRef<Form>;

  withInitialValues = input(false);

  formGroup = {
    checkbox: false,
    checkboxGroup: [] as string[],
    comboboxMultiple: [] as string[],
    comboboxSingle: '',
    dateField: '',
    numberField: '' as string | number,
    radioGroup: null as string | null,
    select: '',
    switch: false,
    textArea: '',
    textField: '',
    timeField: ''
  };

  ngOnInit(): void {
    if (this.withInitialValues()) {
      this.formGroup = { ...createInitialValues(), checkbox: true, switch: true };
    }
  }

  onClick(): void {
    this.form.nativeElement.reportValidity();
  }
}

@Component({
  selector: 'sla-all-form-controls-empty-template',
  template: `
    <sl-form #form>
      <sl-form-field label="Text field">
        <sl-text-field [(ngModel)]="formGroup.textField" required autofocus></sl-text-field>
      </sl-form-field>

      <sl-form-field label="Number field">
        <sl-number-field
          [(ngModel)]="formGroup.numberField"
          min="5"
          max="15"
          required></sl-number-field>
      </sl-form-field>

      <sl-form-field label="Date field">
        <sl-date-field [(ngModel)]="formGroup.dateField" required></sl-date-field>
      </sl-form-field>

      <sl-form-field label="Time field">
        <sl-time-field [(ngModel)]="formGroup.timeField" required></sl-time-field>
      </sl-form-field>

      <sl-form-field label="Text area">
        <sl-text-area [(ngModel)]="formGroup.textArea" required></sl-text-area>
      </sl-form-field>

      <sl-form-field label="Checkbox">
        <sl-checkbox [(ngModel)]="formGroup.checkbox" required>Checkbox</sl-checkbox>
      </sl-form-field>

      <sl-form-field label="Select">
        <sl-select [(ngModel)]="formGroup.select" required>
          <sl-option value="1">Option 1</sl-option>
          <sl-option value="2">Option 2</sl-option>
          <sl-option value="3">Option 3</sl-option>
        </sl-select>
      </sl-form-field>

      <sl-form-field label="Combobox - single select">
        <sl-combobox [(ngModel)]="formGroup.comboboxSingle" required style="max-width: 500px">
          <sl-listbox>
            <sl-option>Option 1</sl-option>
            <sl-option>Option 2</sl-option>
            <sl-option>Option 3</sl-option>
          </sl-listbox>
        </sl-combobox>
      </sl-form-field>

      <sl-form-field label="Combobox - multiple select">
        <sl-combobox
          [(ngModel)]="formGroup.comboboxMultiple"
          multiple
          required
          style="max-width: 500px">
          <sl-listbox>
            <sl-option>Option 1</sl-option>
            <sl-option>Option 2</sl-option>
            <sl-option>Option 3</sl-option>
          </sl-listbox>
        </sl-combobox>
      </sl-form-field>

      <sl-form-field label="Switch">
        <sl-switch [(ngModel)]="formGroup.switch" reverse>Toggle me</sl-switch>
      </sl-form-field>

      <sl-form-field label="Checkbox group">
        <sl-checkbox-group [(ngModel)]="formGroup.checkboxGroup" required>
          <sl-checkbox value="0">Check me</sl-checkbox>
          <sl-checkbox value="1">No me</sl-checkbox>
          <sl-checkbox value="2">I was here first</sl-checkbox>
        </sl-checkbox-group>
      </sl-form-field>

      <sl-form-field label="Radio group">
        <sl-radio-group [(ngModel)]="formGroup.radioGroup" required>
          <sl-radio value="1">One</sl-radio>
          <sl-radio value="2">Two</sl-radio>
          <sl-radio value="3">Three</sl-radio>
        </sl-radio-group>
      </sl-form-field>

      <sl-button-bar align="end">
        <sl-button (click)="onClick()" variant="primary">Report validity</sl-button>
      </sl-button-bar>
    </sl-form>

    <pre>{{ formGroup | json }}</pre>
  `,
  imports: [
    JsonPipe,
    FormsModule,
    ButtonComponent,
    ButtonBarComponent,
    CheckboxDirective,
    CheckboxGroupDirective,
    ComboboxDirective,
    DateFieldDirective,
    NumberFieldDirective,
    RadioGroupDirective,
    SelectDirective,
    SwitchDirective,
    TextAreaDirective,
    TextFieldDirective,
    TimeFieldDirective
  ]
})
export class AllFormControlsEmptyTemplateComponent {
  @ViewChild('form') form!: ElementRef<Form>;

  formGroup = {
    checkbox: false,
    checkboxGroup: [],
    comboboxMultiple: [],
    comboboxSingle: '',
    dateField: '',
    numberField: '',
    radioGroup: null,
    select: '',
    switch: false,
    textArea: '',
    textField: '',
    timeField: ''
  };

  onClick(): void {
    this.form.nativeElement.reportValidity();
  }
}

@Component({
  selector: 'sla-login-form',
  template: `
    <sl-form #form announce-errors="false" [formGroup]="formGroup">
      @if (showValidity && formGroup.errors?.['invalidCredentials']) {
        <sl-inline-message variant="danger"
          >Please enter admin/admin to gain access.</sl-inline-message
        >
      }

      <sl-form-field label="Username">
        <sl-text-field
          formControlName="username"
          placeholder="Enter your username or email address here"
          required
          [customValidity]="
            showValidity && formGroup.controls.username.errors?.['invalidUsername']
              ? 'Invalid username, enter admin.'
              : ''
          "></sl-text-field>
      </sl-form-field>

      <sl-form-field label="Password">
        <sl-text-field formControlName="password" type="password" required></sl-text-field>
      </sl-form-field>

      <sl-form-field>
        <sl-checkbox formControlName="remember">Remember me</sl-checkbox>
      </sl-form-field>

      <sl-button-bar align="space-between">
        <sl-button fill="link">Forgot password?</sl-button>
        <sl-button (click)="onSubmit()" variant="primary">Log in</sl-button>
      </sl-button-bar>
    </sl-form>
  `,
  imports: [
    ReactiveFormsModule,
    ButtonComponent,
    ButtonBarComponent,
    CheckboxDirective,
    InlineMessageComponent,
    TextFieldDirective
  ]
})
export class LoginFormComponent {
  @ViewChild('form') form!: ElementRef<Form>;

  showValidity = false;

  customUsernameValidator = (control: AbstractControl): ValidationErrors | null => {
    return control.touched && control.value !== 'admin' ? { invalidUsername: true } : null;
  };

  formGroup = new FormGroup(
    {
      username: new FormControl('', this.customUsernameValidator),
      password: new FormControl(''),
      remember: new FormControl(false)
    },
    (control: AbstractControl): ValidationErrors | null => {
      const username = control.get('username'),
        password = control.get('password');

      if (username?.errors || password?.errors) {
        return null;
      } else if (username?.value !== 'admin' || password?.value !== 'admin') {
        return { invalidCredentials: true };
      }

      return null;
    }
  );

  onSubmit(): void {
    if (this.formGroup.invalid) {
      this.form.nativeElement.reportValidity();
      this.showValidity = this.form.nativeElement.showValidity;
    }

    console.log('onSubmit', this.formGroup.valid, this.formGroup.value, this.formGroup);
  }
}

@Component({
  selector: 'sla-all-form-controls-reactive-on-blur',
  template: `
    <sl-form #form validate-on-blur [formGroup]="formGroup">
      <sl-form-field label="Text field">
        <sl-text-field formControlName="textField" required></sl-text-field>
      </sl-form-field>

      <sl-form-field label="Number field">
        <sl-number-field formControlName="numberField" required></sl-number-field>
      </sl-form-field>

      <sl-form-field label="Date field">
        <sl-date-field formControlName="dateField" required></sl-date-field>
      </sl-form-field>

      <sl-form-field label="Time field">
        <sl-time-field formControlName="timeField" required></sl-time-field>
      </sl-form-field>

      <sl-form-field label="Text area">
        <sl-text-area formControlName="textArea" required></sl-text-area>
      </sl-form-field>

      <sl-form-field label="Checkbox">
        <sl-checkbox formControlName="checkbox" required>Checkbox</sl-checkbox>
      </sl-form-field>

      <sl-form-field label="Select">
        <sl-select formControlName="select" required>
          @for (option of options(); track option.value) {
            <sl-option [value]="option.value">{{ option.label }}</sl-option>
          }
        </sl-select>
      </sl-form-field>

      <sl-form-field label="Combobox - single select">
        <sl-combobox formControlName="comboboxSingle" required>
          <sl-listbox>
            @for (option of options(); track option.value) {
              <sl-option>{{ option.label }}</sl-option>
            }
          </sl-listbox>
        </sl-combobox>
      </sl-form-field>

      <sl-form-field label="Combobox - multiple select">
        <sl-combobox formControlName="comboboxMultiple" multiple required>
          <sl-listbox>
            @for (option of options(); track option.value) {
              <sl-option>{{ option.label }}</sl-option>
            }
          </sl-listbox>
        </sl-combobox>
      </sl-form-field>

      <sl-form-field label="Switch">
        <sl-switch formControlName="switch" reverse>Toggle me</sl-switch>
      </sl-form-field>

      <sl-form-field label="Checkbox group">
        <sl-checkbox-group formControlName="checkboxGroup" required>
          <sl-checkbox value="0">One</sl-checkbox>
          <sl-checkbox value="1">Two</sl-checkbox>
          <sl-checkbox value="2">Three</sl-checkbox>
        </sl-checkbox-group>
      </sl-form-field>

      <sl-form-field label="Radio group">
        <sl-radio-group formControlName="radioGroup" required>
          <sl-radio value="1">One</sl-radio>
          <sl-radio value="2">Two</sl-radio>
          <sl-radio value="3">Three</sl-radio>
        </sl-radio-group>
      </sl-form-field>

      <sl-button-bar align="end">
        <sl-button (click)="onClick()" variant="primary">Report validity</sl-button>
      </sl-button-bar>
    </sl-form>

    <pre>{{ formGroup.value | json }}</pre>
  `,
  imports: [
    JsonPipe,
    ReactiveFormsModule,
    ButtonComponent,
    ButtonBarComponent,
    CheckboxDirective,
    CheckboxGroupDirective,
    ComboboxDirective,
    DateFieldDirective,
    NumberFieldDirective,
    RadioGroupDirective,
    SelectDirective,
    SwitchDirective,
    TextAreaDirective,
    TextFieldDirective,
    TimeFieldDirective
  ]
})
export class AllFormControlsReactiveBlurComponent {
  @ViewChild('form') form!: ElementRef<Form>;

  withInitialValues = input(false);

  formGroup = new FormGroup({
    checkbox: new FormControl(false, Validators.requiredTrue),
    checkboxGroup: new FormControl<string[]>([], Validators.required),
    comboboxSingle: new FormControl('', Validators.required),
    comboboxMultiple: new FormControl<string | string[]>('', Validators.required),
    dateField: new FormControl('', Validators.required),
    numberField: new FormControl<number | null>(null, Validators.required),
    radioGroup: new FormControl('', Validators.required),
    select: new FormControl('', Validators.required),
    switch: new FormControl(false),
    textArea: new FormControl('', Validators.required),
    textField: new FormControl('', Validators.required),
    timeField: new FormControl('', Validators.required)
  });

  options: WritableSignal<Array<{ label: string; value: string }>> = signal([]);

  ngOnInit(): void {
    if (this.withInitialValues()) {
      this.options.set(formOptions);
      this.formGroup.setValue({ ...createInitialValues(), checkbox: true, switch: true });
    }
  }

  ngAfterViewInit(): void {
    if (!this.withInitialValues()) {
      setTimeout(() => this.options.set(formOptions), 500);
    }
  }

  onClick(): void {
    this.form.nativeElement.reportValidity();
  }
}

export default {
  title: 'Components/Forms',
  decorators: [
    moduleMetadata({
      imports: [
        AllFormControlsReactiveComponent,
        AllFormControlsEmptyReactiveComponent,
        AllFormControlsReactiveBlurComponent,
        AllFormControlsTemplateComponent,
        AllFormControlsTemplateDrivenBlurComponent,
        AllFormControlsEmptyTemplateComponent,
        LoginFormComponent,
        CheckboxComponent,
        CheckboxGroupComponent,
        ComboboxComponent,
        DateFieldComponent,
        FormComponent,
        FormFieldComponent,
        NumberFieldComponent,
        OptionComponent,
        RadioComponent,
        RadioGroupComponent,
        SelectComponent,
        SwitchComponent,
        TextAreaComponent,
        TextFieldComponent,
        TimeFieldComponent
      ]
    })
  ],
  args: {}
} as Meta;

export const AllReactive: StoryFn = () => ({
  description: 'An example form that includes all form controls using reactive forms.',
  template: '<sla-all-form-controls-reactive></sla-all-form-controls-reactive>'
});

export const AllEmptyReactive: StoryFn = () => ({
  description:
    'An example form that includes all form controls using reactive forms with empty initial values.',
  template: '<sla-all-form-controls-empty-reactive></sla-all-form-controls-empty-reactive>'
});

export const AllReactiveOnBlur: StoryFn = () => ({
  description:
    'Reactive forms example with `validate-on-blur` on `<sl-form>`. SLDS validates controls when they emit `sl-blur` (focus leaves the field), so errors are shown after interaction instead of during typing.',
  template: '<sla-all-form-controls-reactive-on-blur></sla-all-form-controls-reactive-on-blur>'
});

export const AllReactiveInitialValues: StoryFn = () => ({
  description:
    'Reactive form with all controls populated during initialization. Open the story directly or reload it to check the initial values and validity.',
  template:
    '<sla-all-form-controls-reactive [withInitialValues]="true"></sla-all-form-controls-reactive>'
});

export const AllReactiveOnBlurInitialValues: StoryFn = () => ({
  description: 'Reactive form with initial values and SLDS validation feedback on blur.',
  template:
    '<sla-all-form-controls-reactive-on-blur [withInitialValues]="true"></sla-all-form-controls-reactive-on-blur>'
});

export const AllTemplate: StoryFn = () => ({
  description: 'An example form that includes all form controls using template-driven forms.',
  template: '<sla-all-form-controls-template></sla-all-form-controls-template>'
});

export const AllTemplateDrivenOnBlur: StoryFn = () => ({
  description:
    'Template-driven forms example with `validate-on-blur` on `<sl-form>`. Works with `[(ngModel)]` fields and shows validation feedback after blur.',
  template:
    '<sla-all-form-controls-template-driven-on-blur></sla-all-form-controls-template-driven-on-blur>'
});

export const AllTemplateDrivenInitialValues: StoryFn = () => ({
  description: 'Template-driven form with initial values bound through ngModel.',
  template:
    '<sla-all-form-controls-template [withInitialValues]="true"></sla-all-form-controls-template>'
});

export const AllTemplateDrivenOnBlurInitialValues: StoryFn = () => ({
  description: 'Template-driven form with initial values and SLDS validation feedback on blur.',
  template:
    '<sla-all-form-controls-template-driven-on-blur [withInitialValues]="true"></sla-all-form-controls-template-driven-on-blur>'
});

export const AllEmptyTemplate: StoryFn = () => ({
  description:
    'An example form that includes all form controls using template-driven forms with empty initial values.',
  template: '<sla-all-form-controls-empty-template></sla-all-form-controls-empty-template>'
});

export const Login: StoryFn = () => ({
  description: 'A simple login form example using reactive forms with custom validation.',
  template: '<sla-login-form></sla-login-form>'
});
