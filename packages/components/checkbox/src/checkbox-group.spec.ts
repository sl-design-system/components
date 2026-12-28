import { type SlFormControlEvent } from '@sl-design-system/form';
import '@sl-design-system/form/register.js';
import { type Infotip } from '@sl-design-system/infotip';
import '@sl-design-system/infotip/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { LitElement, type TemplateResult, html } from 'lit';
import { spy } from 'sinon';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { CheckboxGroup } from './checkbox-group.js';
import './register.js';

describe('sl-checkbox-group', () => {
  let el: CheckboxGroup;

  describe('initialization before connection', () => {
    it('should support synchronous form validation before being connected', async () => {
      el = document.createElement('sl-checkbox-group');
      el.name = 'options';
      el.formValue = ['1'];

      // Angular reactive forms can validate immediately after writing the initial value.
      expect(el.isConnected).to.be.false;
      expect(el.valid).to.be.true;
      expect(el.validationMessage).to.equal('');
      expect(el.formControlElement).to.equal(el);

      el.innerHTML = `
        <sl-checkbox value="0">Option 1</sl-checkbox>
        <sl-checkbox value="1">Option 2</sl-checkbox>
      `;
      await fixture(el);

      expect(el.formValue).to.deep.equal(['1']);
      await expect.poll(() => el.boxes?.map(box => box.checked)).toEqual([false, true]);
      expect(el.boxes?.every(box => box.name === 'options')).to.be.true;
      expect(el.valid).to.be.true;
    });
  });

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-checkbox-group>
          <sl-checkbox value="0">Option 1</sl-checkbox>
          <sl-checkbox value="1">Option 2</sl-checkbox>
          <sl-checkbox value="2">Option 3</sl-checkbox>
        </sl-checkbox-group>
      `);
    });

    it('should not be disabled', () => {
      expect(el.disabled).to.not.be.true;
      expect(el).not.to.have.attribute('disabled');
    });

    it('should be disabled if set', async () => {
      el.disabled = true;
      await el.updateComplete;

      expect(el).to.have.attribute('disabled');
    });

    it('should disable all checkboxes if set', async () => {
      el.disabled = true;
      await el.updateComplete;

      const allDisabled = Array.from(el.querySelectorAll('sl-checkbox')).every(c => c.disabled);

      expect(allDisabled).to.be.true;
    });

    it('should be valid', () => {
      expect(el.valid).to.be.true;
    });

    it('should be invalid when required', async () => {
      el.required = true;
      await el.updateComplete;

      expect(el.valid).to.be.false;
      expect(el.validity.valueMissing).to.be.true;
    });

    it('should be valid when required and checked', async () => {
      el.required = true;
      await el.updateComplete;

      el.querySelector('sl-checkbox')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(el.valid).to.be.true;
      expect(el.validity.valueMissing).to.be.false;
    });

    it('should not have a show-validity attribute when reported', async () => {
      el.reportValidity();
      await el.updateComplete;

      expect(el).not.to.have.attribute('show-validity');
    });

    it('should have an invalid show-validity attribute when required and reported', async () => {
      el.required = true;
      await el.updateComplete;

      el.reportValidity();
      await el.updateComplete;

      expect(el).to.have.attribute('show-validity', 'invalid');
    });

    it('should check the boxes when setting the value', async () => {
      el.value = ['0', '1'];
      await el.updateComplete;

      const boxes = el.querySelectorAll('sl-checkbox');

      expect(boxes[0]).to.have.attribute('checked');
      expect(boxes[1]).to.have.attribute('checked');
      expect(boxes[2]).not.to.have.attribute('checked');
    });

    it('should set the value after clicking on a checkbox', async () => {
      el.querySelector('sl-checkbox')?.click();
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(el.value).to.deep.equal(['0', null, null]);
    });

    it('should filter out the null values in the formValue', async () => {
      el.querySelector('sl-checkbox')?.click();
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(el.formValue).to.deep.equal(['0']);
    });

    it('should be pristine', () => {
      expect(el.dirty).not.to.be.true;
    });

    it('should be dirty after clicking on a checkbox', async () => {
      el.querySelector('sl-checkbox')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(el.dirty).to.be.true;
    });

    it('should be untouched', () => {
      expect(el.touched).not.to.be.true;
    });

    it('should emit an sl-update-state event after clicking the checkbox', async () => {
      const onUpdateState = spy();

      el.addEventListener('sl-update-state', onUpdateState);

      el.querySelector('sl-checkbox')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(onUpdateState).to.have.been.calledTwice;
    });

    it('should be touched after the checkbox loses focus', () => {
      const checkbox = el.querySelector('sl-checkbox');

      checkbox?.focus();
      checkbox?.querySelector('input')?.blur();

      expect(el.touched).to.be.true;
    });

    it('should emit an sl-update-state event after the checkbox loses focus', () => {
      const checkbox = el.querySelector('sl-checkbox'),
        onUpdateState = spy();

      el.addEventListener('sl-update-state', onUpdateState);

      checkbox?.focus();
      checkbox?.querySelector('input')?.blur();

      expect(onUpdateState).to.have.been.calledTwice;
    });

    it('should not emit sl-blur or become touched when focus moves between checkboxes within the group', () => {
      const checkboxes = el.querySelectorAll('sl-checkbox'),
        input1 = checkboxes[0]?.querySelector('input'),
        input2 = checkboxes[1]?.querySelector('input'),
        onBlur = spy();

      el.addEventListener('sl-blur', onBlur);

      input1?.focus();

      input2?.focus();

      expect(el.touched).not.to.be.true;
      expect(onBlur).not.to.have.been.called;

      input2?.blur();

      expect(el.touched).to.be.true;
      expect(onBlur).to.have.been.calledOnce;
    });

    it('should focus the first checkbox after calling focus()', () => {
      el.focus();

      expect(document.activeElement).to.equal(el.querySelector('sl-checkbox input'));
    });

    it('should emit an sl-update-validity event when calling reportValidity', async () => {
      const onUpdateValidity = spy();

      el.addEventListener('sl-update-validity', onUpdateValidity);
      el.reportValidity();
      await el.updateComplete;

      expect(onUpdateValidity).to.have.been.callCount(4);
    });

    it('should emit an sl-validate event when calling reportValidity', () => {
      const onValidate = spy();

      el.addEventListener('sl-validate', onValidate);
      el.reportValidity();

      expect(onValidate).to.have.been.calledOnce;
    });

    it('should emit an sl-validate event when selecting an option', async () => {
      const onValidate = spy();

      el.addEventListener('sl-validate', onValidate);
      el.querySelector('sl-checkbox')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(onValidate).to.have.been.calledOnce;
    });

    it('should not have a validation message', () => {
      expect(el.validationMessage).to.equal('');
    });

    it('should have a validation message when required and no option is checked', async () => {
      el.required = true;
      await el.updateComplete;

      expect(el.validationMessage).to.equal('Please check at least one option.');
    });

    it('should have a custom validation message when it has a custom-validity attribute', async () => {
      el.setAttribute('custom-validity', 'Custom validation message');
      await el.updateComplete;

      expect(el.validationMessage).to.equal('Custom validation message');
    });

    it('should have a custom validation message after calling setCustomValidity', async () => {
      el.setCustomValidity('Custom validation message');
      await el.updateComplete;

      expect(el.validationMessage).to.equal('Custom validation message');
    });

    it('should have a custom validation message when calling setCustomValidity on validate', async () => {
      el.addEventListener('sl-validate', () => el.setCustomValidity('Custom validation message'));

      el.required = true;
      await el.updateComplete;

      el.querySelector('sl-checkbox')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(el.validationMessage).to.equal('Custom validation message');
    });

    it('should propagate the group size to the checkboxes', async () => {
      el.size = 'lg';
      await el.updateComplete;

      const allLarge = Array.from(el.querySelectorAll('sl-checkbox')).every(c => c.size === 'lg');

      expect(allLarge).to.be.true;
    });

    it('should handle navigating between options correctly', async () => {
      expect(el.boxes?.[0].checked).not.to.be.true;
      expect(el.boxes?.[0].tabIndex).to.equal(0);
      expect(el.boxes?.[1].checked).not.to.be.true;
      expect(el.boxes?.[1].tabIndex).to.equal(-1);

      el.boxes?.[0]?.focus();
      await userEvent.keyboard('{Space}');

      expect(el.boxes?.[0].checked).to.be.true;
      expect(el.boxes?.[1].checked).not.to.be.true;

      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('{Enter}');

      expect(el.boxes?.[0].checked).to.be.true;
      expect(el.boxes?.[1].checked).to.be.true;
    });
  });

  describe('with infotips', () => {
    let inputs: HTMLInputElement[], infotips: Infotip[];

    beforeEach(async () => {
      const container = await fixture(html`
        <div>
          <button>Before</button>
          <sl-checkbox-group>
            <sl-checkbox value="0">
              Option 1
              <sl-infotip slot="infotip">More info option 1</sl-infotip>
            </sl-checkbox>
            <sl-checkbox disabled value="1">
              Option 2
              <sl-infotip slot="infotip">More info option 2</sl-infotip>
            </sl-checkbox>
            <sl-checkbox value="2">Option 3</sl-checkbox>
            <sl-checkbox value="3">
              Option 4
              <sl-infotip slot="infotip">More info option 4</sl-infotip>
            </sl-checkbox>
          </sl-checkbox-group>
          <button>After</button>
        </div>
      `);

      el = container.querySelector('sl-checkbox-group')!;
      inputs = Array.from(el.querySelectorAll('input'));
      infotips = Array.from(el.querySelectorAll('sl-infotip'));

      // Wait for the roving tabindex to be applied
      await new Promise(resolve => requestAnimationFrame(resolve));
    });

    it('should only focus the checkboxes when pressing the down arrow key', async () => {
      el.focus();
      expect(document.activeElement).to.equal(inputs[0]);

      await userEvent.keyboard('{ArrowDown}');
      expect(document.activeElement).to.equal(inputs[2]);

      await userEvent.keyboard('{ArrowDown}');
      expect(document.activeElement).to.equal(inputs[3]);

      await userEvent.keyboard('{ArrowDown}');
      expect(document.activeElement).to.equal(inputs[0]);
    });

    it('should only focus the checkboxes when pressing the up arrow key', async () => {
      el.focus();

      await userEvent.keyboard('{ArrowUp}');
      expect(document.activeElement).to.equal(inputs[3]);

      await userEvent.keyboard('{ArrowUp}');
      expect(document.activeElement).to.equal(inputs[2]);

      await userEvent.keyboard('{ArrowUp}');
      expect(document.activeElement).to.equal(inputs[0]);
    });

    it('should focus the infotip of the focused checkbox when pressing Tab', async () => {
      el.focus();

      await userEvent.tab();
      expect(document.activeElement).to.equal(infotips[0]);

      await userEvent.tab({ shift: true });
      expect(document.activeElement).to.equal(inputs[0]);

      await userEvent.keyboard('{ArrowUp}');
      await userEvent.tab();
      expect(document.activeElement).to.equal(infotips[2]);
    });

    it('should leave the group when pressing Tab on an infotip', async () => {
      el.focus();

      await userEvent.tab();
      await userEvent.tab();

      expect(document.activeElement).to.have.text('After');
    });

    it('should leave the group when pressing Tab on a checkbox without an infotip', async () => {
      inputs[2].focus();

      await userEvent.tab();

      expect(document.activeElement).to.have.text('After');
    });

    it('should not move focus when pressing the arrow keys in the popover of an infotip', async () => {
      const popover = infotips[0].renderRoot.querySelector('sl-popover')!;

      infotips[0].querySelector('div')!.style.blockSize = '200dvh';
      infotips[0].focus();

      await userEvent.keyboard('{Enter}');
      await expect.poll(() => popover.renderRoot.querySelector('[tabindex="0"]')).not.toBeNull();

      await userEvent.tab();
      expect(popover.matches(':focus-within')).to.be.true;

      await userEvent.keyboard('{ArrowDown}');
      expect(popover.matches(':focus-within')).to.be.true;
    });

    it('should focus the next checkbox when pressing the down arrow key on an infotip', async () => {
      infotips[0].focus();

      await userEvent.keyboard('{ArrowDown}');

      expect(document.activeElement).to.equal(inputs[2]);
    });
  });

  describe('implicit value', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-checkbox-group>
          <sl-checkbox checked value="0">Option 1</sl-checkbox>
          <sl-checkbox checked value="1">Option 2</sl-checkbox>
          <sl-checkbox value="2">Option 3</sl-checkbox>
        </sl-checkbox-group>
      `);
    });

    it('should have a value of the checked boxes', () => {
      expect(el.value).to.deep.equal(['0', '1', null]);
    });
  });

  describe('required', () => {
    it('should be invalid when no initial value is set', async () => {
      el = await fixture(html`
        <sl-checkbox-group required>
          <sl-checkbox value="0">Option 1</sl-checkbox>
          <sl-checkbox value="1">Option 2</sl-checkbox>
          <sl-checkbox value="2">Option 3</sl-checkbox>
        </sl-checkbox-group>
      `);

      await new Promise(resolve => setTimeout(resolve));

      expect(el.valid).not.to.be.true;
    });

    it('should be valid when an implicit initial value is set', async () => {
      el = await fixture(html`
        <sl-checkbox-group required>
          <sl-checkbox checked value="0">Option 1</sl-checkbox>
          <sl-checkbox value="1">Option 2</sl-checkbox>
          <sl-checkbox value="2">Option 3</sl-checkbox>
        </sl-checkbox-group>
      `);

      await new Promise(resolve => setTimeout(resolve));

      expect(el.valid).to.be.true;
    });

    it('should be valid when the initial value matches one of the options', async () => {
      el = await fixture(html`
        <sl-checkbox-group required value="[1]">
          <sl-checkbox value="0">Option 1</sl-checkbox>
          <sl-checkbox value="1">Option 2</sl-checkbox>
          <sl-checkbox value="2">Option 3</sl-checkbox>
        </sl-checkbox-group>
      `);

      await new Promise(resolve => setTimeout(resolve));

      expect(el.valid).to.be.true;
    });

    it('should show invalid on blur after mouse unchecking the last checkbox in a validate-on-blur form', async () => {
      const form = await fixture(html`
        <sl-form validate-on-blur>
          <sl-checkbox-group required>
            <sl-checkbox value="0">Option 1</sl-checkbox>
            <sl-checkbox value="1">Option 2</sl-checkbox>
          </sl-checkbox-group>
        </sl-form>
      `);

      const group = form.querySelector<CheckboxGroup>('sl-checkbox-group')!,
        checkbox = group.querySelector('sl-checkbox')!;

      await userEvent.click(checkbox);
      await group.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 100));
      expect(group.validity.valid).to.be.true;
      expect(group).not.to.have.attribute('show-validity');

      await userEvent.click(checkbox);
      await group.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(group.validity.valid).to.be.false;
      expect(group).not.to.have.attribute('show-validity');

      await userEvent.click(document.body);
      await new Promise(resolve => requestAnimationFrame(resolve));
      await group.updateComplete;

      expect(group).to.have.attribute('show-validity', 'invalid');
    });

    it('should not force invalid state immediately outside a validate-on-blur form', async () => {
      const standaloneGroup = await fixture<CheckboxGroup>(html`
        <sl-checkbox-group required>
          <sl-checkbox value="0">Option 1</sl-checkbox>
          <sl-checkbox value="1">Option 2</sl-checkbox>
        </sl-checkbox-group>
      `);

      const checkbox = standaloneGroup.querySelector('sl-checkbox')!;

      await userEvent.click(checkbox);
      await standaloneGroup.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 100));
      expect(standaloneGroup.valid).to.be.true;

      await userEvent.click(checkbox);
      await standaloneGroup.updateComplete;
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(standaloneGroup.valid).to.be.false;
      expect(standaloneGroup).not.to.have.attribute('show-validity');
    });

    it('should be invalid when the initial value does not match any of the options', async () => {
      el = await fixture(html`
        <sl-checkbox-group required value="[3]">
          <sl-checkbox value="0">Option 1</sl-checkbox>
          <sl-checkbox value="1">Option 2</sl-checkbox>
          <sl-checkbox value="2">Option 3</sl-checkbox>
        </sl-checkbox-group>
      `);

      await new Promise(resolve => setTimeout(resolve));

      expect(el.valid).not.to.be.true;
    });
  });

  describe('without values', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-checkbox-group>
          <sl-checkbox>Option 1</sl-checkbox>
          <sl-checkbox>Option 2</sl-checkbox>
          <sl-checkbox>Option 3</sl-checkbox>
        </sl-checkbox-group>
      `);
    });

    it('should have a value of all nulls', () => {
      expect(el.value).to.deep.equal([null, null, null]);
    });

    it('should have a value of true when checked', async () => {
      el.querySelector('sl-checkbox')?.click();
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(el.value).to.deep.equal([true, null, null]);
    });

    it('should filter out the null values in the formValue', async () => {
      expect(el.formValue).to.deep.equal([]);

      el.querySelector('sl-checkbox')?.click();
      await new Promise(resolve => setTimeout(resolve, 100));

      expect(el.formValue).to.deep.equal([true]);
    });
  });

  describe('null/undefined values', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-checkbox-group>
          <sl-checkbox .value=${null}>Option 1</sl-checkbox>
          <sl-checkbox .value=${undefined}>Option 2</sl-checkbox>
        </sl-checkbox-group>
      `);
    });

    it('should have proper values', () => {
      expect(el.querySelectorAll('sl-checkbox')[0].value).to.equal(null);
      expect(el.querySelectorAll('sl-checkbox')[1].value).to.equal(undefined);
    });

    it('should have a value of true when the checkbox with null value is checked', async () => {
      el.querySelector('sl-checkbox')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(el.value).to.deep.equal([true, null]);
    });

    it('should have a value of true when the checkbox with undefined value is checked', async () => {
      el.querySelectorAll('sl-checkbox')[1]?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(el.value).to.deep.equal([null, true]);
    });
  });

  describe('form integration', () => {
    let fitc: FormIntegrationTestComponent;

    class FormIntegrationTestComponent extends LitElement {
      onFormControl: (event: SlFormControlEvent) => void = spy();

      override render(): TemplateResult {
        return html`
          <sl-form-field label="Label">
            <sl-checkbox-group @sl-form-control=${this.onFormControl}>
              <sl-checkbox>Option 1</sl-checkbox>
              <sl-checkbox>Option 2</sl-checkbox>
              <sl-checkbox>Option 3</sl-checkbox>
            </sl-checkbox-group>
          </sl-form-field>
        `;
      }
    }

    beforeEach(async () => {
      try {
        customElements.define('form-integration-test-component', FormIntegrationTestComponent);
      } catch {
        // empty
      }

      fitc = await fixture(
        html`<form-integration-test-component></form-integration-test-component>`
      );
    });

    it('should emit an sl-form-control event after first render', () => {
      expect(fitc.onFormControl).to.have.been.calledOnce;
    });

    it('should focus the input of the first checkbox when the label is clicked', async () => {
      const input = fitc.renderRoot.querySelector('input'),
        label = fitc.renderRoot.querySelector('label');

      label?.click();
      await fitc.updateComplete;

      expect(fitc.shadowRoot!.activeElement).to.equal(input);
    });
  });
});
