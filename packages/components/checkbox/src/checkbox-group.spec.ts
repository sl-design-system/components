import { type SlFormControlEvent } from '@sl-design-system/form';
import '@sl-design-system/form/register.js';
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

    it('should have a group role', () => {
      expect(el.elementInternals.role).to.equal('group');
    });

    it('should not let the focusgroup infer a role for the wrapper', () => {
      const wrapper = el.renderRoot.querySelector('[part="wrapper"]');

      expect(wrapper).to.have.attribute('focusgroup');
      expect(wrapper).to.have.attribute('role', 'none');
    });

    it('should not be disabled', () => {
      expect(el.disabled).to.not.be.true;
      expect(el).not.to.have.attribute('disabled');
    });

    it('should reflect the disabled property', async () => {
      el.disabled = true;
      await el.updateComplete;

      expect(el).to.have.attribute('disabled');
    });

    it('should reflect the required property', async () => {
      el.required = true;
      await el.updateComplete;

      expect(el).to.have.attribute('required');
      expect(el.elementInternals.ariaRequired).to.equal('true');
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

      expect(boxes[0]).to.match(':state(checked)');
      expect(boxes[1]).to.match(':state(checked)');
      expect(boxes[2]).not.to.match(':state(checked)');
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
      checkbox?.blur();

      expect(el.touched).to.be.true;
    });

    it('should emit an sl-update-state event after the checkbox loses focus', () => {
      const checkbox = el.querySelector('sl-checkbox'),
        onUpdateState = spy();

      el.addEventListener('sl-update-state', onUpdateState);

      checkbox?.focus();
      checkbox?.blur();

      expect(onUpdateState).to.have.been.calledTwice;
    });

    it('should not emit sl-blur or become touched when focus moves between checkboxes within the group', () => {
      const checkboxes = el.querySelectorAll('sl-checkbox'),
        onBlur = spy();

      el.addEventListener('sl-blur', onBlur);

      checkboxes[0]?.focus();

      checkboxes[1]?.focus();

      expect(el.touched).not.to.be.true;
      expect(onBlur).not.to.have.been.called;

      checkboxes[1]?.blur();

      expect(el.touched).to.be.true;
      expect(onBlur).to.have.been.calledOnce;
    });

    it('should focus the first checkbox after calling focus()', () => {
      el.focus();

      expect(document.activeElement).to.equal(el.querySelector('sl-checkbox'));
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
      expect(el.boxes?.at(0)).not.to.match(':state(checked)');
      expect(el.boxes?.at(1)).not.to.match(':state(checked)');

      el.boxes?.at(0)?.focus();
      await userEvent.keyboard('{Space}');

      expect(el.boxes?.at(0)).to.match(':state(checked)');
      expect(el.boxes?.at(1)).not.to.match(':state(checked)');

      await userEvent.keyboard('{ArrowDown}');

      expect(document.activeElement).to.equal(el.boxes?.at(1));

      await userEvent.keyboard('{Enter}');

      expect(el.boxes?.at(0)).to.match(':state(checked)');
      expect(el.boxes?.at(1)).to.match(':state(checked)');
    });

    it('should expose the group as a single tab stop', async () => {
      // Test the behavior rather than the tabindex values: a native focusgroup does not touch them,
      // only the polyfill does.
      const container = await fixture(html`
        <div>
          <button>Before</button>
          <sl-checkbox-group>
            <sl-checkbox value="0">Option 1</sl-checkbox>
            <sl-checkbox value="1">Option 2</sl-checkbox>
            <sl-checkbox value="2">Option 3</sl-checkbox>
          </sl-checkbox-group>
          <button>After</button>
        </div>
      `);

      const [before, after] = Array.from(container.querySelectorAll('button')),
        boxes = Array.from(container.querySelectorAll('sl-checkbox'));

      before.focus();
      await userEvent.keyboard('{Tab}');

      expect(document.activeElement).to.equal(boxes[0]);

      await userEvent.keyboard('{Tab}');

      expect(document.activeElement).to.equal(after);

      await userEvent.keyboard('{Shift>}{Tab}{/Shift}');

      expect(document.activeElement).to.equal(boxes[0]);
    });

    it('should navigate checkbox -> infotip -> next checkbox', async () => {
      el = await fixture(html`
        <sl-checkbox-group>
          <sl-checkbox value="0"
            >Option 1<sl-infotip slot="infotip">More info option 1</sl-infotip></sl-checkbox
          >
          <sl-checkbox value="1">Option 2</sl-checkbox>
        </sl-checkbox-group>
      `);

      const firstCheckbox = el.querySelectorAll('sl-checkbox')[0],
        firstInfotip = el.querySelectorAll('sl-infotip')[0],
        secondCheckbox = el.querySelectorAll('sl-checkbox')[1];

      // Give the focusgroup (polyfill) time to pick up the slotted infotips
      await new Promise(resolve => requestAnimationFrame(resolve));

      el.focus();
      expect(document.activeElement).to.equal(firstCheckbox);

      await userEvent.keyboard('{ArrowDown}');
      expect(document.activeElement).to.equal(firstInfotip);

      await userEvent.keyboard('{ArrowDown}');
      expect(document.activeElement).to.equal(secondCheckbox);
    });

    it('should skip a disabled checkbox when calling focus()', async () => {
      el = await fixture(html`
        <sl-checkbox-group>
          <sl-checkbox disabled value="0">Option 1</sl-checkbox>
          <sl-checkbox value="1">Option 2</sl-checkbox>
        </sl-checkbox-group>
      `);

      el.focus();

      expect(document.activeElement).to.equal(el.querySelectorAll('sl-checkbox')[1]);
    });

    it('should skip infotips of disabled checkboxes during roving navigation', async () => {
      el = await fixture(html`
        <sl-checkbox-group>
          <sl-checkbox value="0"
            >Option 1<sl-infotip slot="infotip">More info option 1</sl-infotip></sl-checkbox
          >
          <sl-checkbox disabled value="1"
            >Option 2<sl-infotip slot="infotip">More info option 2</sl-infotip></sl-checkbox
          >
          <sl-checkbox value="2">Option 3</sl-checkbox>
        </sl-checkbox-group>
      `);

      const firstCheckbox = el.querySelectorAll('sl-checkbox')[0],
        firstInfotip = el.querySelectorAll('sl-infotip')[0],
        secondInfotip = el.querySelectorAll('sl-infotip')[1],
        thirdCheckbox = el.querySelectorAll('sl-checkbox')[2];

      // Give the focusgroup (polyfill) time to pick up the slotted infotips
      await new Promise(resolve => requestAnimationFrame(resolve));

      firstCheckbox.focus();
      expect(document.activeElement).to.equal(firstCheckbox);

      await userEvent.keyboard('{ArrowDown}');
      expect(document.activeElement).to.equal(firstInfotip);

      await userEvent.keyboard('{ArrowDown}');
      expect(document.activeElement).to.equal(thirdCheckbox);
      expect(document.activeElement).not.to.equal(secondInfotip);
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

    it('should focus the first checkbox when the label is clicked', async () => {
      const checkbox = fitc.renderRoot.querySelector('sl-checkbox'),
        label = fitc.renderRoot.querySelector('label');

      label?.click();
      await fitc.updateComplete;

      expect(fitc.shadowRoot!.activeElement).to.equal(checkbox);
    });
  });
});
