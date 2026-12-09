import {
  type ScopedElementsMap,
  ScopedElementsMixin
} from '@open-wc/scoped-elements/lit-element.js';
import { type SlFormControlEvent } from '@sl-design-system/form';
import '@sl-design-system/form/register.js';
import { Icon } from '@sl-design-system/icon';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { LitElement, type TemplateResult, html } from 'lit';
import { spy } from 'sinon';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import './register.js';
import { SelectButton } from './select-button.js';
import { Select } from './select.js';
import { Listbox, Option, OptionGroup } from './index.js';

describe('sl-select', () => {
  it('should export and register listbox option components', () => {
    expect(Listbox).to.exist;
    expect(Option).to.exist;
    expect(OptionGroup).to.exist;

    expect(customElements.get('sl-listbox')).to.equal(Listbox);
    expect(customElements.get('sl-option')).to.equal(Option);
    expect(customElements.get('sl-option-group')).to.equal(OptionGroup);
  });

  let el: Select, button: SelectButton;

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-select aria-label="Select an option">
          <sl-option value="1">Option 1</sl-option>
          <sl-option value="2">Option 2</sl-option>
          <sl-option value="3">Option 3</sl-option>
        </sl-select>
      `);

      button = el.querySelector('sl-select-button')!;
    });

    it('should have a button', () => {
      expect(button).to.exist;
    });

    it('should have a tabindex of 0', () => {
      expect(button).to.have.attribute('tabindex', '0');
    });

    it('should not be disabled', () => {
      expect(el).not.to.have.attribute('disabled');
      expect(el.disabled).not.to.be.true;
      expect(button).not.to.have.attribute('disabled');
      expect(button).to.have.attribute('tabindex', '0');
    });

    it('should be disabled when set', async () => {
      el.disabled = true;
      await el.updateComplete;

      expect(el).to.have.attribute('disabled');
      expect(el.disabled).to.be.true;
      expect(button).to.have.attribute('disabled');
      expect(button).to.have.attribute('tabindex', '-1');
    });

    it('should have a placeholder when set', async () => {
      el.placeholder = 'Placeholder';
      await el.updateComplete;

      expect(button.renderRoot).to.have.trimmed.text('Placeholder');
    });

    it('should pass fill="ghost" to the button and reflect it as an attribute', async () => {
      el.fill = 'ghost';
      await el.updateComplete;

      expect(button.fill).to.equal('ghost');
      expect(button).to.have.attribute('fill', 'ghost');
    });

    it('should not have an explicit shape', () => {
      expect(el).not.to.have.attribute('shape');
      expect(el.shape).to.be.undefined;
    });

    it('should pass shape="pill" to the button and reflect it as an attribute', async () => {
      el.shape = 'pill';
      await el.updateComplete;

      expect(el).to.have.attribute('shape', 'pill');
      expect(button.shape).to.equal('pill');
      expect(button).to.have.attribute('shape', 'pill');
    });

    it('should not be required', () => {
      expect(el).not.to.have.attribute('required');
      expect(el.required).not.to.be.true;
      expect(el.elementInternals.ariaRequired).not.to.equal('true');
      expect(button).not.to.have.attribute('aria-required');
    });

    it('should be required when set', async () => {
      el.required = true;
      await new Promise(resolve => setTimeout(resolve));

      expect(el).to.have.attribute('required');
      expect(el.elementInternals.ariaRequired).to.equal('true');
      expect(button).to.have.attribute('aria-required', 'true');
    });

    it('should be valid by default', () => {
      expect(el.valid).to.be.true;
    });

    it('should be invalid when required', async () => {
      el.required = true;
      await el.updateComplete;

      expect(el.valid).to.be.false;
      expect(el.validity.valueMissing).to.be.true;
    });

    it('should have a listbox part', () => {
      expect(el.renderRoot.querySelector('[role="listbox"]')).to.have.attribute('part', 'listbox');
    });

    it('should not have a value', () => {
      expect(el.value).to.be.undefined;
    });

    it('should proxy the aria-describedby attribute to the button element', async () => {
      el.setAttribute('aria-describedby', 'id');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el).to.not.have.attribute('aria-describedby');
      expect(el.button).to.have.attribute('aria-describedby', 'id');
    });

    it('should proxy the aria-label attribute to the button element', async () => {
      el.setAttribute('aria-label', 'Label');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el).to.not.have.attribute('aria-label');
      expect(el.button).to.have.attribute('aria-label', 'Label');
    });

    it('should proxy the aria-labelledby attribute to the button element', async () => {
      el.setAttribute('aria-labelledby', 'id');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(el).to.not.have.attribute('aria-labelledby');
      expect(el.button).to.have.attribute('aria-labelledby', 'id');
    });

    it('should set ariaControlsElements on the button pointing to the listbox', async () => {
      await new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));

      expect(el.button.elementInternals.ariaControlsElements).to.deep.equal([el.listbox]);
    });

    it('should have set aria-selected to false on all options', () => {
      const allNotSelected = Array.from(el.querySelectorAll('sl-option')).every(
        option => option.getAttribute('aria-selected') === 'false'
      );

      expect(allNotSelected).to.be.true;
    });

    it('should have a selected option after setting a value', async () => {
      el.value = '2';
      await el.updateComplete;

      expect(el.querySelector('sl-option[value="2"]')).to.have.attribute('aria-selected', 'true');
    });

    it('should have a value after selection', async () => {
      const button = el.querySelector('sl-select-button') as SelectButton;

      button?.click();
      await el.updateComplete;

      el.querySelector('sl-option')?.click();
      await el.updateComplete;

      expect(el.value).to.equal('1');
    });

    it('should be pristine', () => {
      expect(el.dirty).not.to.be.true;
    });

    it('should be dirty after clicking an option', async () => {
      el.querySelector<SelectButton>('sl-select-button')?.click();
      await el.updateComplete;

      el.querySelector('sl-option')?.click();
      await el.updateComplete;

      expect(el.dirty).to.be.true;
    });

    it('should emit an sl-update-state event after clicking an option', async () => {
      const onUpdateState = spy();

      el.addEventListener('sl-update-state', onUpdateState);

      el.querySelector<SelectButton>('sl-select-button')?.click();
      await el.updateComplete;

      el.querySelector('sl-option')?.click();
      await el.updateComplete;

      expect(onUpdateState).to.have.been.calledOnce;
    });

    it('should be untouched', () => {
      expect(el.touched).not.to.be.true;
    });

    it('should be touched after losing focus', () => {
      el.focus();
      el.dispatchEvent(new Event('focusout'));

      expect(el.touched).to.be.true;
    });

    it('should emit an sl-update-state event after losing focus', () => {
      const onUpdateState = spy();

      el.addEventListener('sl-update-state', onUpdateState);
      el.focus();
      el.dispatchEvent(new Event('focusout'));

      expect(onUpdateState).to.have.been.calledOnce;
    });

    it('should emit an sl-change event when selecting an option', async () => {
      const onChange = spy();

      el.addEventListener('sl-change', onChange);

      el.querySelector<SelectButton>('sl-select-button')?.click();
      await el.updateComplete;

      el.querySelector('sl-option')?.click();
      await el.updateComplete;

      expect(onChange).to.have.been.calledOnce;
    });

    it('should delegate focus to the button when focusing the select', () => {
      el.focus();

      expect(document.activeElement).to.equal(el.querySelector('sl-select-button'));
    });

    it('should emit an sl-focus event when focusing the select', async () => {
      const onFocus = spy();

      el.addEventListener('sl-focus', onFocus);
      el.focus();
      await el.updateComplete;

      expect(onFocus).to.have.been.calledOnce;
    });

    it('should emit an sl-blur event when blurring the select', () => {
      const onBlur = spy(),
        otherButton = document.createElement('button');

      el.after(otherButton);
      el.addEventListener('sl-blur', onBlur);
      el.focus();
      otherButton.focus();

      expect(onBlur).to.have.been.calledOnce;

      otherButton.remove();
    });

    it('should emit sl-blur when outside pointerdown happens on non-focusable content', async () => {
      const onBlur = spy(),
        outside = document.createElement('div');

      el.after(outside);
      el.addEventListener('sl-blur', onBlur);
      el.focus();

      outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
      await new Promise(resolve => setTimeout(resolve));

      expect(onBlur).to.have.been.calledOnce;

      outside.remove();
    });

    it('should not emit sl-blur twice when outside pointer happens before later focusout', async () => {
      const onBlur = spy(),
        outside = document.createElement('div'),
        otherButton = document.createElement('button');

      el.after(outside, otherButton);
      el.addEventListener('sl-blur', onBlur);

      // Focus starts the focus session and installs the outside pointer listener.
      el.focus();

      // Click-like pointer interaction on non-focusable outside content triggers the outside
      // pointer path without moving focus away from the select button.
      outside.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
      await new Promise(resolve => setTimeout(resolve));

      // Later, an actual focus transition out should not emit a second blur.
      otherButton.focus();

      expect(onBlur).to.have.been.calledOnce;

      outside.remove();
      otherButton.remove();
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
      el.querySelector('sl-option')?.click();
      await new Promise(resolve => setTimeout(resolve));

      expect(onValidate).to.have.been.calledOnce;
    });

    it('should mark an option as selected if it has the same value', async () => {
      el.value = '2';
      await el.updateComplete;

      expect(el.querySelector('sl-option[value="2"]')).to.have.attribute('selected');
    });

    it('should not remove a custom validity error when updating validation', async () => {
      el.setCustomValidity('Custom error message');

      expect(el.validationMessage).to.equal('Custom error message');
      expect(el.validity.customError).to.be.true;

      el.required = true; // This triggers an update of the validation state
      await el.updateComplete;

      expect(el.validationMessage).to.equal('Custom error message');
      expect(el.validity.customError).to.be.true;
    });

    it('should not have aria-keyshortcuts when not clearable', () => {
      expect(button).not.to.have.attribute('aria-keyshortcuts');
    });

    it('should restore tabindex to 0 when disabled is toggled back to false', async () => {
      el.disabled = true;
      await el.updateComplete;

      expect(button).to.have.attribute('tabindex', '-1');

      el.disabled = false;
      await el.updateComplete;

      expect(button).to.have.attribute('tabindex', '0');
    });
  });

  describe('groups', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-select aria-label="Select an option">
          <sl-option-group label="Group 1">
            <sl-option value="1">Option 1</sl-option>
            <sl-option value="2">Option 2</sl-option>
            <sl-option value="3">Option 3</sl-option>
          </sl-option-group>
          <sl-option-group label="Group 2">
            <sl-option value="4">Option 4</sl-option>
          </sl-option-group>
        </sl-select>
      `);

      button = el.querySelector('sl-select-button')!;
    });

    it('should handle keyboard navigation across all nested options', async () => {
      button.focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;

      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      expect(el.value).to.equal('4');
    });

    it('should be able to navigate options that were added later', async () => {
      button.focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;

      const option = document.createElement('sl-option');
      option.innerText = 'Option 5';
      option.value = '5';

      el.querySelector<HTMLElement>('sl-option-group:last-of-type')!.appendChild(option);

      // Give the MutationObserver time to fire
      await new Promise(resolve => setTimeout(resolve, 50));

      await userEvent.keyboard('{ArrowUp}');
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      expect(el.value).to.equal('5');
    });

    it('should not have role="group" on option-group elements', () => {
      const groups = el.querySelectorAll('sl-option-group');

      groups.forEach(group => {
        expect(group).not.to.have.attribute('role', 'group');
      });
    });

    it('should have aria-hidden="true" on group headers', () => {
      const groups = el.querySelectorAll('sl-option-group');

      groups.forEach(group => {
        const header = group.shadowRoot?.querySelector('sl-option-group-header');
        expect(header).to.have.attribute('aria-hidden', 'true');
      });
    });

    it('should have flattened aria-posinset and aria-setsize across all options', () => {
      const options = el.options;

      expect(options).to.have.lengthOf(4);

      options.forEach((option, index) => {
        expect(option).to.have.attribute('aria-posinset', (index + 1).toString());
        expect(option).to.have.attribute('aria-setsize', '4');
      });
    });

    it('should include group context in option accessible names', () => {
      const options = el.options;

      expect(options[0]).to.have.attribute('aria-label', 'Option 1 (Group 1)');
      expect(options[1]).to.have.attribute('aria-label', 'Option 2 (Group 1)');
      expect(options[2]).to.have.attribute('aria-label', 'Option 3 (Group 1)');
      expect(options[3]).to.have.attribute('aria-label', 'Option 4 (Group 2)');
    });

    it('should have aria-selected="false" on all unselected options', () => {
      const options = el.options;

      options.forEach(option => {
        expect(option).to.have.attribute('aria-selected', 'false');
      });
    });

    it('should have aria-selected="true" only on the selected option', async () => {
      button.focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;

      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      const options = el.options;

      expect(options[0]).to.have.attribute('aria-selected', 'true');
      expect(options[1]).to.have.attribute('aria-selected', 'false');
      expect(options[2]).to.have.attribute('aria-selected', 'false');
      expect(options[3]).to.have.attribute('aria-selected', 'false');
    });
  });

  describe('disabled', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-select aria-label="Select an option" disabled>
          <sl-option>Option 1</sl-option>
          <sl-option>Option 2</sl-option>
          <sl-option>Option 3</sl-option>
        </sl-select>
      `);
    });

    it('should be marked as disabled', () => {
      expect(el.disabled).to.be.true;
    });

    it('should have a tabindex of -1', () => {
      expect(el.querySelector('sl-select-button')).to.have.attribute('tabindex', '-1');
    });

    it('should not toggle the expanded state when clicked', async () => {
      const button = el.querySelector<SelectButton>('sl-select-button');

      button?.click();
      await el.updateComplete;

      expect(button).to.have.attribute('aria-expanded', 'false');
    });

    it('should not toggle the expanded state on enter', async () => {
      const button = el.querySelector<SelectButton>('sl-select-button');

      button?.focus();
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      expect(button).to.have.attribute('aria-expanded', 'false');
    });
  });

  describe('required', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-select aria-label="Select an option" required>
          <sl-option value="1">Option 1</sl-option>
          <sl-option value="2">Option 2</sl-option>
          <sl-option value="3">Option 3</sl-option>
        </sl-select>
      `);
    });

    it('should be invalid', () => {
      expect(el.valid).to.be.false;
    });

    it('should be valid when an option is selected', async () => {
      el.querySelector<SelectButton>('sl-select-button')?.click();
      await el.updateComplete;

      el.querySelector('sl-option')?.click();
      await el.updateComplete;

      expect(el.valid).to.be.true;
    });

    it('should be valid after setting a value', async () => {
      el.value = '2';
      await el.updateComplete;

      expect(el.valid).to.be.true;
    });

    it('should have a validation message', () => {
      expect(el.validationMessage).to.equal('Please choose an option from the list.');
    });

    it('should have an invalid show-validity attribute when reported', async () => {
      el.reportValidity();
      await el.updateComplete;

      expect(el).to.have.attribute('show-validity', 'invalid');
    });

    it('should emit an update-validity event when reported', async () => {
      const onUpdateValidity = spy();

      el.addEventListener('sl-update-validity', onUpdateValidity);
      el.reportValidity();
      await el.updateComplete;

      expect(onUpdateValidity).to.have.been.calledOnce;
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

      el.querySelector<SelectButton>('sl-select-button')?.click();
      await el.updateComplete;

      el.querySelector('sl-option')?.click();
      await el.updateComplete;

      expect(el.validationMessage).to.equal('Custom validation message');
    });
  });

  describe('form reset', () => {
    let form: HTMLFormElement;

    describe('selected', () => {
      beforeEach(async () => {
        form = await fixture(html`
          <form>
            <sl-select aria-label="Select an option" value="2">
              <sl-option value="1">Option 1</sl-option>
              <sl-option value="2">Option 2</sl-option>
              <sl-option value="3">Option 3</sl-option>
            </sl-select>
          </form>
        `);

        el = form.firstElementChild as Select;
      });

      it('should revert back to the initial state', async () => {
        el.querySelector<SelectButton>('sl-select-button')?.click();
        await el.updateComplete;

        el.querySelector('sl-option')?.click();
        await el.updateComplete;

        expect(el.value).to.equal('1');

        form.reset();

        expect(el.value).to.equal('2');
      });

      it('should emit an sl-change event', async () => {
        const onChange = spy();

        el.querySelector<SelectButton>('sl-select-button')?.click();
        await el.updateComplete;

        el.querySelector('sl-option')?.click();
        await el.updateComplete;

        el.addEventListener('sl-change', onChange);
        form.reset();

        expect(onChange).to.have.been.calledOnce;
      });
    });

    describe('unselected', () => {
      beforeEach(async () => {
        form = await fixture(html`
          <form>
            <sl-select aria-label="Select an option">
              <sl-option value="1">Option 1</sl-option>
              <sl-option value="2">Option 2</sl-option>
              <sl-option value="3">Option 3</sl-option>
            </sl-select>
          </form>
        `);

        el = form.firstElementChild as Select;
      });

      it('should revert back to the correct initial state when the form is reset', async () => {
        el.querySelector<SelectButton>('sl-select-button')?.click();
        await el.updateComplete;

        el.querySelector('sl-option')?.click();
        await el.updateComplete;

        expect(el.value).to.equal('1');

        form.reset();

        expect(el.value).to.be.undefined;
      });

      it('should emit an sl-change event', async () => {
        const onChange = spy();

        el.querySelector<SelectButton>('sl-select-button')?.click();
        await el.updateComplete;

        el.querySelector('sl-option')?.click();
        await el.updateComplete;

        el.addEventListener('sl-change', onChange);
        form.reset();

        expect(onChange).to.have.been.calledOnce;
      });
    });
  });

  describe('form integration', () => {
    let el: FormIntegrationTestComponent;

    class FormIntegrationTestComponent extends LitElement {
      onFormControl: (event: SlFormControlEvent) => void = spy();

      override render(): TemplateResult {
        return html`
          <sl-form-field label="Label">
            <sl-select @sl-form-control=${this.onFormControl}>
              <sl-option>Option 1</sl-option>
              <sl-option>Option 2</sl-option>
              <sl-option>Option 3</sl-option>
            </sl-select>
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

      el = await fixture(html`<form-integration-test-component></form-integration-test-component>`);
    });

    it('should emit an sl-form-control event after first render', () => {
      expect(el.onFormControl).to.have.been.calledOnce;
    });

    it('should focus the button when the label is clicked', async () => {
      const button = el.renderRoot.querySelector('sl-select-button'),
        label = el.renderRoot.querySelector('label');

      label?.click();
      await el.updateComplete;

      expect(el.shadowRoot!.activeElement).to.equal(button);
    });

    it('should set ariaLabelledByElements on the select button from associated labels', async () => {
      const select = el.renderRoot.querySelector('sl-select') as Select,
        button = select.querySelector('sl-select-button') as SelectButton,
        labels = Array.from(select.elementInternals.labels) as Element[];

      await new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));

      expect(labels.length).to.equal(1);
      expect(button.ariaLabelledByElements).to.deep.equal(labels);
    });

    it('should set ariaLabelledByElements on the listbox from associated labels', async () => {
      const select = el.renderRoot.querySelector('sl-select') as Select,
        labels = Array.from(select.elementInternals.labels) as Element[];

      await new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));

      expect(labels.length).to.equal(1);
      expect(select.listbox?.ariaLabelledByElements).to.deep.equal(labels);
    });
  });

  describe('keyboard interactions', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-select aria-label="Select an option">
          <sl-option value="1">Option 1</sl-option>
          <sl-option value="2">Option 2</sl-option>
          <sl-option value="3">Option 3</sl-option>
        </sl-select>
      `);

      button = el.querySelector('sl-select-button')!;
    });

    it('should open the popover on ArrowDown key', async () => {
      button.focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;

      expect(button).to.have.attribute('aria-expanded', 'true');
    });

    it('should close the popover on Escape key', async () => {
      button.focus();
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      await userEvent.keyboard('{Escape}');
      await el.updateComplete;

      expect(button).to.have.attribute('aria-expanded', 'false');
    });

    it('should close the popover when focus leaves the select', async () => {
      const listbox = el.renderRoot.querySelector('sl-listbox'),
        otherButton = document.createElement('button');

      el.after(otherButton);

      button.focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;

      expect(listbox).to.match(':popover-open');

      otherButton.focus();
      await el.updateComplete;

      expect(listbox).not.to.match(':popover-open');

      otherButton.remove();
    });

    it('should prevent default on listbox mousedown when the listbox itself is the target', async () => {
      const listbox = el.renderRoot.querySelector('sl-listbox')!;

      button.focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;

      const event = new MouseEvent('mousedown', {
        bubbles: true,
        cancelable: true,
        composed: true
      });

      listbox.dispatchEvent(event);
      await el.updateComplete;

      expect(event.defaultPrevented).to.be.true;
      expect(listbox).to.match(':popover-open');
    });

    it('should not prevent default on listbox mousedown when an option is the target', async () => {
      const option = el.querySelector<Option>('sl-option')!;

      button.focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;

      const event = new MouseEvent('mousedown', {
        bubbles: true,
        cancelable: true,
        composed: true
      });

      option.dispatchEvent(event);
      await el.updateComplete;

      expect(event.defaultPrevented).to.be.false;
    });

    it('should focus the button after the popover closes', async () => {
      button.focus();

      // Open popover
      await userEvent.keyboard('{ArrowDown}');

      // Select the first option
      await userEvent.keyboard('{Enter}');

      expect(document.activeElement).to.equal(button);
    });

    it('should navigate options with ArrowDown key', async () => {
      button.focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;

      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      const selectedOption = el.querySelectorAll('sl-option')[1];

      expect(selectedOption).to.have.attribute('selected');
      expect(selectedOption).to.have.attribute('aria-selected', 'true');
    });

    it('should be able to navigate options that were added later', async () => {
      button.focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;

      el.appendChild(document.createElement('sl-option')).innerText = 'Option 4';

      // Give the MutationObserver time to fire
      await new Promise(resolve => setTimeout(resolve, 50));

      await userEvent.keyboard('{ArrowUp}');
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      const selectedOption = el.querySelectorAll('sl-option')[3];

      expect(selectedOption).to.have.attribute('selected');
      expect(selectedOption).to.have.attribute('aria-selected', 'true');
    });

    it('should focus a select-button when clicking an option', async () => {
      button.focus();

      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;

      const option = el.querySelector<Option>('sl-option')!;

      option.click();
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve));

      expect(document.activeElement).to.equal(button);
    });

    it('should focus a select-button when selecting an option with Enter key', async () => {
      button.focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;

      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      await new Promise(resolve => setTimeout(resolve));

      expect(document.activeElement).to.equal(button);
    });

    it('should focus a select-button when selecting an option with Space key', async () => {
      button.focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;

      await userEvent.keyboard(' ');
      await el.updateComplete;

      await new Promise(resolve => setTimeout(resolve));

      expect(document.activeElement).to.equal(button);
    });

    it('should stop Escape key propagation when the listbox is open', async () => {
      const onKeydown = spy();

      el.parentElement!.addEventListener('keydown', onKeydown);

      button.focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;

      await userEvent.keyboard('{Escape}');
      await el.updateComplete;

      const escapeEvents = onKeydown
        .getCalls()
        .filter(call => (call.args[0] as KeyboardEvent).key === 'Escape');

      expect(escapeEvents).to.have.length(0);

      el.parentElement!.removeEventListener('keydown', onKeydown);
    });
  });

  describe('automatic sizing', () => {
    async function expectPreviousClearableWidth(size: 'md' | 'lg', rich: boolean): Promise<void> {
      const container = await fixture<HTMLDivElement>(html`
        <div style="display: inline-block; font-size: 16px; line-height: 20px">
          <sl-select aria-label="Select an option" clearable size=${size} value="1">
            <sl-option value="1">${rich ? html`<span>Option 1</span>` : 'Option 1'}</sl-option>
            <sl-option value="2">A longer option</sl-option>
          </sl-select>
        </div>
      `);

      el = container.querySelector('sl-select')!;
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve));
      button = el.querySelector('sl-select-button')!;
      await button.updateComplete;

      const width = el.getBoundingClientRect().width,
        root = button.shadowRoot!,
        legacyStyles = new CSSStyleSheet();

      container.style.inlineSize = '100px';
      const constrainedWidth = el.getBoundingClientRect().width;
      container.style.inlineSize = '';
      expect(constrainedWidth).to.be.closeTo(100, 0.1);

      legacyStyles.replaceSync(`
          :host(:state(clearable):state(has-selection)),
          :host(:state(clearable):state(has-selection)[size='lg']) {
            --_clearable-width-adjustment: 0px;
          }
          :host(:state(clearable):state(has-selection)) .wrapper {
            padding-inline-end: calc(1lh + (var(--sl-size-100) - var(--sl-size-borderWidth-default)) * 2);
          }
          :host(:state(clearable):state(has-selection)) .wrapper::after {
            content: none;
          }
          :host(:state(clearable):state(has-selection)) .status {
            border-inline-start: var(--sl-size-borderWidth-default) solid;
            padding-inline-start: calc(var(--sl-size-100) - var(--sl-size-borderWidth-default));
          }
          :host(:state(clearable):state(has-selection)[size='lg']) .wrapper {
            padding-inline-end: calc(1lh + (var(--sl-size-175) - var(--sl-size-borderWidth-default)) * 2);
          }
        `);
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, legacyStyles];

      expect(width).to.be.closeTo(el.getBoundingClientRect().width, 0.1);
      container.style.inlineSize = '100px';
      expect(el.getBoundingClientRect().width).to.be.closeTo(constrainedWidth, 0.1);
    }

    it('should retain the previous intrinsic width for a medium clearable select', async () => {
      await expectPreviousClearableWidth('md', false);
    });

    it('should retain the previous intrinsic width for a large clearable select', async () => {
      await expectPreviousClearableWidth('lg', false);
    });

    it('should retain the previous intrinsic width for a medium clearable select with rich options', async () => {
      await expectPreviousClearableWidth('md', true);
    });

    it('should retain the previous intrinsic width for a large clearable select with rich options', async () => {
      await expectPreviousClearableWidth('lg', true);
    });

    it('should not use the full available width if options are smaller', async () => {
      el = await fixture(html`
        <div style="inline-size: 800px; inset: 0 auto auto 0; position: fixed">
          <sl-select aria-label="Select an option">
            <sl-option value="short">Short</sl-option>
            <sl-option value="medium-length">Medium length option</sl-option>
            <sl-option value="longer">This is a longer option text.</sl-option>
          </sl-select>
        </div>
      `);

      await new Promise(resolve => setTimeout(resolve));

      button = el.querySelector('sl-select-button')!;
      expect(button.getBoundingClientRect().width).to.be.lessThan(800);
    });

    it('should respect parent max-width when option text is wider', async () => {
      el = await fixture(html`
        <div style="max-inline-size: 400px; inset: 0 auto auto 0; position: fixed">
          <sl-select aria-label="Select an option">
            <sl-option value="short">Short</sl-option>
            <sl-option value="medium-length">Medium length option</sl-option>
            <sl-option value="very-long"
              >This is an extremely long option text that should be much wider than the parent
              max-width constraint</sl-option
            >
          </sl-select>
        </div>
      `);

      await new Promise(resolve => setTimeout(resolve));

      button = el.querySelector('sl-select-button')!;
      expect(button.getBoundingClientRect().width).to.equal(400);
    });

    it('should set the listbox width custom property to the button width when opening', async () => {
      el = await fixture(html`
        <sl-select aria-label="Select an option">
          <sl-option value="1">Option 1</sl-option>
          <sl-option value="2">Option 2</sl-option>
          <sl-option value="3">Option 3</sl-option>
        </sl-select>
      `);

      button = el.querySelector('sl-select-button')!;

      expect(el.listbox!.style.getPropertyValue('--_select-listbox-width')).to.equal('');

      button.click();
      await el.updateComplete;

      expect(el.listbox!.style.getPropertyValue('--_select-listbox-width')).to.equal(
        `${button.getBoundingClientRect().width}px`
      );
    });
  });

  describe('selected content rendering', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-select aria-label="Select an option">
          <sl-option value="1">Option 1</sl-option>
          <sl-option value="2">Option 2</sl-option>
          <sl-option value="3">Option 3</sl-option>
        </sl-select>
      `);

      button = el.querySelector('sl-select-button')!;
    });

    it('should not have selected content container when no option is selected', () => {
      const container = button.querySelector('[slot="selected-content"]');

      expect(container).to.be.null;
    });

    it('should create selected content container when option is selected', async () => {
      el.value = '1';
      await el.updateComplete;

      const container = button.querySelector('[slot="selected-content"]');

      expect(container).to.exist;
      expect(container).to.have.attribute('slot', 'selected-content');
    });

    it('should correctly clone text content from selected option', async () => {
      el.value = '1';
      await el.updateComplete;

      const container = button.querySelector('[slot="selected-content"]');
      expect(container).to.have.trimmed.text('Option 1');
    });

    it('should update content when different option is selected', async () => {
      el.value = '1';
      await el.updateComplete;

      let container = button.querySelector('[slot="selected-content"]');

      expect(container).to.have.trimmed.text('Option 1');

      el.value = '2';
      await el.updateComplete;

      container = button.querySelector('[slot="selected-content"]');

      expect(container).to.have.trimmed.text('Option 2');
    });

    it('should not re-render when the same option is selected again', async () => {
      el.value = '1';
      await el.updateComplete;

      const containerRef = button.querySelector('[slot="selected-content"]');

      el.value = '1';
      await el.updateComplete;

      const containerAfter = button.querySelector('[slot="selected-content"]');

      expect(containerAfter).to.equal(containerRef);
      expect(containerAfter).to.have.trimmed.text('Option 1');
    });

    it('should remove selected content container when an option is deselected', async () => {
      el.value = '1';
      await el.updateComplete;

      let container = button.querySelector('[slot="selected-content"]');
      expect(container).to.exist;

      el.value = undefined;
      await el.updateComplete;

      container = button.querySelector('[slot="selected-content"]');
      expect(container).to.be.null;
    });

    it('should update selected content when the selected option text is mutated', async () => {
      el.value = '1';
      await el.updateComplete;

      const container = button.querySelector('[slot="selected-content"]');
      expect(container).to.have.trimmed.text('Option 1');

      const option = el.querySelector('sl-option[value="1"]')!;
      option.textContent = 'Updated Option 1';

      // Wait for MutationObserver callback to fire
      await new Promise(resolve => setTimeout(resolve, 0));

      expect(container).to.have.trimmed.text('Updated Option 1');
    });

    it('should keep observing selected option content after detach/attach with unchanged value', async () => {
      el.value = '1';
      await el.updateComplete;

      const container = button.querySelector('[slot="selected-content"]');
      expect(container).to.have.trimmed.text('Option 1');

      const parent = el.parentElement!;
      parent.removeChild(el);
      parent.appendChild(el);
      await el.updateComplete;

      const option = el.querySelector('sl-option[value="1"]')!;
      option.textContent = 'Updated After Reattach';

      // Wait for MutationObserver callback to fire
      await new Promise(resolve => setTimeout(resolve, 0));

      expect(container).to.have.trimmed.text('Updated After Reattach');
    });

    it('should refresh selected content after reconnect when selected option changed while detached', async () => {
      el.value = '1';
      await el.updateComplete;

      const container = button.querySelector('[slot="selected-content"]');
      expect(container).to.have.trimmed.text('Option 1');

      const parent = el.parentElement!;
      parent.removeChild(el);

      const option = el.querySelector('sl-option[value="1"]')!;
      option.textContent = 'Updated While Detached';

      parent.appendChild(el);
      await el.updateComplete;

      expect(container).to.have.trimmed.text('Updated While Detached');
    });

    it('should batch largest option width recalculation while a frame is pending', async () => {
      el.value = '1';
      await el.updateComplete;

      const optionSizeDescriptor = Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(button),
        'optionSize'
      );
      if (!optionSizeDescriptor?.get || !optionSizeDescriptor.set) {
        throw new Error('Expected optionSize accessor descriptor on SelectButton prototype');
      }

      const originalRequestAnimationFrame = window.requestAnimationFrame;
      const frameCallbacks: FrameRequestCallback[] = [];
      let optionSizeSetCalls = 0;
      const getOptionSize = optionSizeDescriptor.get.bind(button) as () => number | undefined;
      const setOptionSize = optionSizeDescriptor.set.bind(button) as (
        value: number | undefined
      ) => void;
      try {
        Object.defineProperty(button, 'optionSize', {
          configurable: true,
          get() {
            return getOptionSize();
          },
          set(value: number | undefined) {
            optionSizeSetCalls += 1;
            setOptionSize(value);
          }
        });

        window.requestAnimationFrame = (callback: FrameRequestCallback) => {
          frameCallbacks.push(callback);

          return frameCallbacks.length;
        };

        const option = el.querySelector('sl-option[value="1"]')!;
        option.textContent = 'Update 1';
        await new Promise(resolve => setTimeout(resolve, 0));

        option.textContent = 'Update 2';
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(optionSizeSetCalls).to.equal(0);

        frameCallbacks.forEach(callback => callback(performance.now()));
        expect(optionSizeSetCalls).to.equal(1);
      } finally {
        delete (button as SelectButton & { optionSize?: number }).optionSize;
        window.requestAnimationFrame = originalRequestAnimationFrame;
      }
    });

    it('should sync value and form value when selected option implicit value changes', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <sl-select aria-label="Select fruit" name="fruit">
            <sl-option>Apple</sl-option>
            <sl-option>Banana</sl-option>
          </sl-select>
        </form>
      `);

      el = form.querySelector<Select>('sl-select')!;
      button = el.querySelector('sl-select-button')!;

      el.value = 'Apple';
      await el.updateComplete;

      const onChange = spy();
      el.addEventListener('sl-change', onChange);

      const container = button.querySelector('[slot="selected-content"]');
      expect(container).to.have.trimmed.text('Apple');

      const option = el.querySelector('sl-option')!;
      option.textContent = 'Green Apple';

      // Wait for MutationObserver callback to fire
      await new Promise(resolve => setTimeout(resolve, 0));
      await el.updateComplete;

      expect(container).to.have.trimmed.text('Green Apple');
      expect(el.value).to.equal('Green Apple');
      expect(onChange).not.to.have.been.called;
      expect(new FormData(form).get('fruit')).to.equal('Green Apple');
    });

    it('should sync value when selected option value attribute changes', async () => {
      const form = await fixture<HTMLFormElement>(html`
        <form>
          <sl-select aria-label="Select fruit" name="fruit">
            <sl-option value="apple">Apple</sl-option>
            <sl-option value="banana">Banana</sl-option>
          </sl-select>
        </form>
      `);

      el = form.querySelector<Select>('sl-select')!;
      button = el.querySelector('sl-select-button')!;

      el.value = 'apple';
      await el.updateComplete;

      const onChange = spy();
      el.addEventListener('sl-change', onChange);

      const option = el.querySelector('sl-option[value="apple"]')!;
      option.setAttribute('value', 'green-apple');

      // Wait for MutationObserver callback to fire
      await new Promise(resolve => setTimeout(resolve, 0));
      await el.updateComplete;

      expect(el.value).to.equal('green-apple');
      expect(onChange).not.to.have.been.called;
      expect(new FormData(form).get('fruit')).to.equal('green-apple');
    });

    it('should not recalculate width when only selected option value attribute changes', async () => {
      el = await fixture(html`
        <sl-select aria-label="Select an option">
          <sl-option value="apple">Apple</sl-option>
          <sl-option value="banana">Banana</sl-option>
        </sl-select>
      `);

      button = el.querySelector('sl-select-button')!;
      el.value = 'apple';
      await el.updateComplete;

      const optionSizeDescriptor = Object.getOwnPropertyDescriptor(
        Object.getPrototypeOf(button),
        'optionSize'
      );
      if (!optionSizeDescriptor?.get || !optionSizeDescriptor.set) {
        throw new Error('Expected optionSize accessor descriptor on SelectButton prototype');
      }

      const originalRequestAnimationFrame = window.requestAnimationFrame;
      const frameCallbacks: FrameRequestCallback[] = [];
      let optionSizeSetCalls = 0;
      const getOptionSize = optionSizeDescriptor.get.bind(button) as () => number | undefined;
      const setOptionSize = optionSizeDescriptor.set.bind(button) as (
        value: number | undefined
      ) => void;
      try {
        Object.defineProperty(button, 'optionSize', {
          configurable: true,
          get() {
            return getOptionSize();
          },
          set(value: number | undefined) {
            optionSizeSetCalls += 1;
            setOptionSize(value);
          }
        });

        window.requestAnimationFrame = (callback: FrameRequestCallback) => {
          frameCallbacks.push(callback);

          return frameCallbacks.length;
        };

        const option = el.querySelector('sl-option[value="apple"]')!;
        option.setAttribute('value', 'green-apple');
        await new Promise(resolve => setTimeout(resolve, 0));

        frameCallbacks.forEach(callback => callback(performance.now()));
        expect(optionSizeSetCalls).to.equal(0);
      } finally {
        delete (button as SelectButton & { optionSize?: number }).optionSize;
        window.requestAnimationFrame = originalRequestAnimationFrame;
      }
    });

    it('should handle options with slotted element content', async () => {
      el = await fixture(html`
        <sl-select aria-label="Select an option">
          <sl-option value="1"> <strong>Bold</strong> text </sl-option>
          <sl-option value="2">Normal text</sl-option>
        </sl-select>
      `);

      button = el.querySelector('sl-select-button')!;

      el.value = '1';
      await el.updateComplete;

      const container = button.querySelector('[slot="selected-content"]');

      expect(container).to.exist;

      const boldText = container!.querySelector('strong');

      expect(boldText).to.exist;
      expect(boldText).to.have.text('Bold');
      expect(container).to.have.trimmed.text('Bold text');
    });

    it('should render selected content when a slotted node root is not a document', async () => {
      el = await fixture(html`
        <sl-select aria-label="Select an option">
          <sl-option value="1"><span>Option 1</span></sl-option>
          <sl-option value="2">Option 2</sl-option>
        </sl-select>
      `);

      button = el.querySelector('sl-select-button')!;

      const node = el.querySelector('sl-option[value="1"] span')!;
      Object.defineProperty(node, 'getRootNode', {
        configurable: true,
        value: () => document.createDocumentFragment()
      });

      el.value = '1';
      await el.updateComplete;

      const container = button.querySelector('[slot="selected-content"]');

      expect(container).to.exist;
      expect(container).to.have.trimmed.text('Option 1');
    });

    it('should handle options with multiple slotted nodes', async () => {
      el = await fixture(html`
        <sl-select aria-label="Select an option">
          <sl-option value="1">
            <span>First</span>
            <span>Second</span>
            <span>Third</span>
          </sl-option>
        </sl-select>
      `);

      button = el.querySelector('sl-select-button')!;

      el.value = '1';
      await el.updateComplete;

      const container = button.querySelector('[slot="selected-content"]');

      expect(container).to.exist;

      const spans = container!.querySelectorAll('span');

      expect(spans).to.have.length(3);
      expect(spans[0]).to.have.text('First');
      expect(spans[1]).to.have.text('Second');
      expect(spans[2]).to.have.text('Third');
    });

    it('should clone slotted nodes deeply', async () => {
      el = await fixture(html`
        <sl-select aria-label="Select an option">
          <sl-option value="1">
            <div>
              <span class="nested"> <strong>Deep</strong> content </span>
            </div>
          </sl-option>
        </sl-select>
      `);

      button = el.querySelector('sl-select-button')!;

      el.value = '1';
      await el.updateComplete;

      const container = button.querySelector('[slot="selected-content"]');

      expect(container).to.exist;

      const div = container!.querySelector('div'),
        span = container!.querySelector('.nested'),
        boldText = container!.querySelector('strong');

      expect(div).to.exist;
      expect(span).to.exist;
      expect(boldText).to.exist;
      expect(boldText).to.have.text('Deep');
    });

    it('should handle empty option text', async () => {
      el = await fixture(html`
        <sl-select aria-label="Select an option">
          <sl-option value="empty"></sl-option>
          <sl-option value="filled">Has text</sl-option>
        </sl-select>
      `);

      button = el.querySelector('sl-select-button')!;

      el.value = 'empty';

      await el.updateComplete;

      const container = button.querySelector('[slot="selected-content"]');
      expect(container).to.exist;
      expect(container).to.have.text('');
    });

    it('should update content when option content changes', async () => {
      el = await fixture(html`
        <sl-select aria-label="Select an option">
          <sl-option value="1">Initial</sl-option>
        </sl-select>
      `);

      button = el.querySelector('sl-select-button')!;

      el.value = '1';
      await el.updateComplete;

      let container = button.querySelector('[slot="selected-content"]');
      expect(container).to.have.trimmed.text('Initial');

      const option = el.querySelector('sl-option')!;

      option.textContent = 'Updated';
      await el.updateComplete;

      el.value = undefined;
      await el.updateComplete;
      el.value = '1';
      await el.updateComplete;

      container = button.querySelector('[slot="selected-content"]');
      expect(container).to.have.trimmed.text('Updated');
    });

    it('should upgrade any cloned custom elements of the selected option', async () => {
      class ScopedSelectWrapper extends ScopedElementsMixin(LitElement) {
        static override get scopedElements(): ScopedElementsMap {
          return {
            'sl-icon': Icon,
            'sl-option': Option,
            'sl-select': Select
          };
        }

        override render(): TemplateResult {
          return html`
            <sl-select aria-label="Select an option">
              <sl-option value="1" label="Option 1">
                <sl-icon name="far-star"></sl-icon>
                Option 1
              </sl-option>
              <sl-option value="2" label="Option 2">Option 2</sl-option>
            </sl-select>
          `;
        }
      }

      try {
        customElements.define('scoped-select-wrapper', ScopedSelectWrapper);
      } catch {
        // empty
      }

      // Ensure the test is set up correctly and the icon is not registered globally
      expect(window.customElements.get('sl-icon')).to.be.undefined;

      const wrapper = await fixture<ScopedSelectWrapper>(
        html`<scoped-select-wrapper></scoped-select-wrapper>`
      );

      el = wrapper.renderRoot.querySelector('sl-select')!;
      button = el.querySelector('sl-select-button')!;

      el.value = '1';
      await el.updateComplete;

      const container = button.querySelector('[slot="selected-content"]');
      expect(container).to.exist;

      const icon = container!.querySelector('sl-icon');
      expect(icon).to.exist;
      expect(icon?.shadowRoot).not.to.be.null;
    });
  });

  describe('focus management', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-select aria-label="Select an option">
          <sl-option value="1">Option 1</sl-option>
          <sl-option value="2">Option 2</sl-option>
          <sl-option value="3">Option 3</sl-option>
        </sl-select>
      `);

      button = el.querySelector('sl-select-button')!;
    });

    it('should move focus away from select-button when tabbing out of an open select', async () => {
      button.focus();

      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;

      await userEvent.keyboard('{Tab}');
      await el.updateComplete;

      await new Promise(resolve => setTimeout(resolve));

      expect(document.activeElement).not.to.equal(button);
    });

    it('should focus a select-button when pressing Escape', async () => {
      button.focus();

      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;

      await userEvent.keyboard('{Escape}');
      await el.updateComplete;

      await new Promise(resolve => setTimeout(resolve));

      expect(document.activeElement).to.equal(button);
    });
  });

  describe('clearable', () => {
    let clearButton: HTMLButtonElement;

    beforeEach(async () => {
      el = await fixture(html`
        <sl-select aria-label="Select an option" clearable value="1">
          <sl-option value="1">Option 1</sl-option>
          <sl-option value="2">Option 2</sl-option>
          <sl-option value="3">Option 3</sl-option>
        </sl-select>
      `);

      button = el.querySelector('sl-select-button')!;
      clearButton = el.renderRoot.querySelector('button')!;
    });

    it('should have a clear button', () => {
      expect(clearButton).to.exist;
    });

    it('should size the separator according to the select size', async () => {
      el.style.setProperty('--sl-size-300', '24px');
      el.style.setProperty('--sl-size-400', '32px');

      const status = button.renderRoot.querySelector('.status')!;

      expect(getComputedStyle(status, '::before').blockSize).to.equal('24px');

      el.size = 'lg';
      await el.updateComplete;
      await button.updateComplete;

      expect(getComputedStyle(status, '::before').blockSize).to.equal('32px');
    });

    it.each([
      ['md', 'rect'],
      ['md', 'pill'],
      ['lg', 'rect'],
      ['lg', 'pill']
    ] as const)(
      'should show a 32 by 32 clear-button focus ring for a %s %s select',
      async (size, shape) => {
        el.size = size;
        el.shape = shape;
        el.style.setProperty('--sl-size-100', '8px');
        el.style.setProperty('--sl-size-200', '16px');
        el.style.setProperty('--sl-size-400', '32px');
        el.style.setProperty('--sl-size-borderWidth-focusRing', '2px');
        el.style.setProperty('--sl-size-borderRadius-default', '4px');
        el.style.setProperty('--sl-size-borderRadius-lg', '8px');
        el.style.setProperty('--sl-size-borderRadius-full', '800px');
        el.style.setProperty('--sl-color-border-focused', 'rgb(1, 2, 3)');
        await el.updateComplete;
        await button.updateComplete;

        button.focus();
        await userEvent.keyboard('{Tab}');

        const focusRing = getComputedStyle(clearButton, '::after'),
          outset = parseFloat(focusRing.outlineOffset) + parseFloat(focusRing.outlineWidth),
          clearRect = clearButton.getBoundingClientRect(),
          iconRect = clearButton.querySelector('sl-icon')!.getBoundingClientRect();

        expect(clearButton.matches(':focus-visible')).to.be.true;
        expect(focusRing.outlineColor).to.equal('rgb(1, 2, 3)');
        expect(parseFloat(focusRing.inlineSize) + 2 * outset).to.equal(32);
        expect(parseFloat(focusRing.blockSize) + 2 * outset).to.equal(32);
        expect(focusRing.borderTopLeftRadius).to.equal(shape === 'pill' ? '800px' : '8px');
        expect(clearRect.left + parseFloat(focusRing.insetInlineStart) + 16).to.be.closeTo(
          iconRect.left + iconRect.width / 2,
          0.1
        );

        clearButton.blur();
        expect(getComputedStyle(clearButton, '::after').outlineColor).not.to.equal('rgb(1, 2, 3)');
      }
    );

    async function expectClearButtonFocusRingInsidePill(size: 'md' | 'lg'): Promise<void> {
      el.shape = 'pill';
      el.size = size;
      el.style.fontSize = '16px';
      el.style.lineHeight = '20px';
      el.style.setProperty('--sl-size-100', '8px');
      el.style.setProperty('--sl-size-200', '16px');
      el.style.setProperty('--sl-size-050', '4px');
      el.style.setProperty('--sl-size-borderWidth-default', '1px');
      el.style.setProperty('--sl-size-borderWidth-focusRing', '2px');
      await el.updateComplete;
      await button.updateComplete;

      button.focus();
      await userEvent.keyboard('{Tab}');

      const ring = getComputedStyle(clearButton, '::after'),
        outset = parseFloat(ring.outlineOffset) + parseFloat(ring.outlineWidth),
        iconRect = clearButton.querySelector('sl-icon')!.getBoundingClientRect(),
        selectRect = button.getBoundingClientRect(),
        center = iconRect.top + iconRect.height / 2,
        radius = parseFloat(ring.blockSize) / 2 + outset;

      expect(center - radius).to.be.greaterThan(selectRect.top + 1);
      expect(center + radius).to.be.lessThan(selectRect.bottom - 1);
    }

    it('should keep the clear-button focus ring inside a medium pill', async () => {
      await expectClearButtonFocusRingInsidePill('md');
    });

    it('should keep the clear-button focus ring inside a large pill', async () => {
      await expectClearButtonFocusRingInsidePill('lg');
    });

    async function expectClearButtonAlignment(
      size: 'md' | 'lg',
      shape: 'rect' | 'pill',
      direction: 'ltr' | 'rtl',
      fontSize: string
    ): Promise<void> {
      el.style.setProperty('--sl-size-100', '8px');
      el.style.setProperty('--sl-size-200', '16px');
      el.style.setProperty('--sl-space-new-xs', '4px');
      el.style.setProperty('--sl-size-borderWidth-default', '1px');
      el.style.fontSize = fontSize;
      el.dir = direction;
      el.size = size;
      el.shape = shape;
      await el.updateComplete;
      await button.updateComplete;

      const style = getComputedStyle(clearButton),
        clearRect = clearButton.getBoundingClientRect(),
        wrapperRect = button.renderRoot.querySelector('.wrapper')!.getBoundingClientRect(),
        statusRect = button.renderRoot.querySelector('.status')!.getBoundingClientRect();

      expect(style.paddingInlineStart).to.equal('8px');
      expect(style.paddingInlineEnd).to.equal('11px');
      if (direction === 'ltr') {
        expect(clearRect.right).to.be.closeTo(statusRect.left, 0.1);
        expect(clearRect.left).to.be.closeTo(wrapperRect.right - 35, 0.1);
      } else {
        expect(clearRect.left).to.be.closeTo(statusRect.right, 0.1);
        expect(clearRect.right).to.be.closeTo(wrapperRect.left + 35, 0.1);
      }
    }

    it('should pad and align the clear button for a medium select', async () => {
      await expectClearButtonAlignment('md', 'rect', 'ltr', '16px');
    });

    it('should pad and align the clear button for a large select', async () => {
      await expectClearButtonAlignment('lg', 'rect', 'ltr', '16px');
    });

    it('should pad and align the clear button for a large pill', async () => {
      await expectClearButtonAlignment('lg', 'pill', 'ltr', '16px');
    });

    it('should pad and align the clear button in right-to-left layouts', async () => {
      await expectClearButtonAlignment('md', 'rect', 'rtl', '16px');
    });

    it('should pad and align the clear button with a large font', async () => {
      await expectClearButtonAlignment('md', 'rect', 'ltr', '48px');
    });

    it('should have aria-keyshortcuts on the button when select is clearable with a selected value', () => {
      expect(button).to.have.attribute('aria-keyshortcuts', 'Delete Backspace');
    });

    it('should not have aria-keyshortcuts after clearing the value', async () => {
      clearButton.focus();
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      expect(button).not.to.have.attribute('aria-keyshortcuts');
    });

    it('should not have aria-keyshortcuts when disabled', async () => {
      el.disabled = true;
      await el.updateComplete;

      expect(button).not.to.have.attribute('aria-keyshortcuts');
    });

    it('should have an aria-label on the clear button', () => {
      expect(clearButton).to.have.attribute('aria-label', 'Clear selection');
    });

    it('should set clear-focused state when clear button receives focus', async () => {
      clearButton.focus();
      await el.updateComplete;

      expect(button).to.match(':state(clear-focused)');
    });

    it('should remove clear-focused state when clear button loses focus', async () => {
      clearButton.focus();
      await el.updateComplete;

      expect(button).to.match(':state(clear-focused)');

      clearButton.blur();
      await el.updateComplete;

      expect(button).not.to.match(':state(clear-focused)');
    });

    it('should clear selection when pressing Enter on the focused clear button', async () => {
      clearButton.focus();
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      expect(el.value).to.be.undefined;
    });

    it('should clear selection when pressing Space on the focused clear button', async () => {
      clearButton.focus();
      await userEvent.keyboard(' ');
      await el.updateComplete;

      expect(el.value).to.be.undefined;
    });

    it('should close the popover when pressing Enter on clear button while popover is open', async () => {
      button.focus();
      await userEvent.keyboard('{ArrowDown}');
      await el.updateComplete;

      expect(button).to.have.attribute('aria-expanded', 'true');

      clearButton.focus();
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve));

      expect(button).to.have.attribute('aria-expanded', 'false');
    });

    it('should focus the select button after clearing with Enter', async () => {
      clearButton.focus();
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve));

      expect(document.activeElement).to.equal(button);
    });

    it('should focus the select button after clearing with Space', async () => {
      clearButton.focus();
      await userEvent.keyboard(' ');
      await el.updateComplete;
      await new Promise(resolve => setTimeout(resolve));

      expect(document.activeElement).to.equal(button);
    });

    it('should clear selection when pressing Backspace on the select button', async () => {
      button.focus();
      await userEvent.keyboard('{Backspace}');
      await el.updateComplete;

      expect(el.value).to.be.undefined;
    });

    it('should clear selection when pressing Delete on the select button', async () => {
      button.focus();
      await userEvent.keyboard('{Delete}');
      await el.updateComplete;

      expect(el.value).to.be.undefined;
    });

    it('should emit sl-clear when clearing via keyboard', async () => {
      const onClear = spy();

      el.addEventListener('sl-clear', onClear);
      button.focus();
      await userEvent.keyboard('{Backspace}');
      await el.updateComplete;

      expect(onClear).to.have.been.calledOnce;
    });

    it('should emit sl-clear when clearing via the clear button', async () => {
      const onClear = spy();

      el.addEventListener('sl-clear', onClear);
      clearButton.focus();
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      expect(onClear).to.have.been.calledOnce;
    });

    it('should emit sl-change before sl-clear when clearing via keyboard', async () => {
      const onChange = spy(),
        onClear = spy();

      el.addEventListener('sl-change', onChange);
      el.addEventListener('sl-clear', onClear);
      button.focus();
      await userEvent.keyboard('{Backspace}');
      await el.updateComplete;

      expect(onChange).to.have.been.calledOnce;
      expect(onClear).to.have.been.calledOnce;
      expect(onChange).to.have.been.calledBefore(onClear);
    });

    it('should emit sl-change before sl-clear when clearing via the clear button', async () => {
      const onChange = spy(),
        onClear = spy();

      el.addEventListener('sl-change', onChange);
      el.addEventListener('sl-clear', onClear);
      clearButton.focus();
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      expect(onChange).to.have.been.calledOnce;
      expect(onClear).to.have.been.calledOnce;
      expect(onChange).to.have.been.calledBefore(onClear);
    });
  });

  describe('explicit aria-label/aria-labelledby handling', () => {
    it('should not override explicit aria-label on the button with associated labels', async () => {
      const wrapper = await fixture(html`
        <sl-form-field label="Associated label">
          <sl-select aria-label="Explicit label">
            <sl-option>Option 1</sl-option>
            <sl-option>Option 2</sl-option>
          </sl-select>
        </sl-form-field>
      `);

      const select = wrapper.querySelector('sl-select') as Select,
        button = select.querySelector('sl-select-button') as SelectButton;

      await new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));

      expect(button).to.have.attribute('aria-label', 'Explicit label');
      expect(button.ariaLabelledByElements ?? []).to.have.length(0);
      expect(select.listbox).to.have.attribute('aria-label', 'Explicit label');
      expect(select.listbox?.ariaLabelledByElements ?? []).to.have.length(0);
    });

    it('should propagate explicit aria-labelledby to the listbox via ariaLabelledByElements', async () => {
      const wrapper = await fixture(html`
        <div>
          <span id="explicit-label">Explicit label</span>
          <sl-form-field label="Associated label">
            <sl-select aria-labelledby="explicit-label">
              <sl-option>Option 1</sl-option>
              <sl-option>Option 2</sl-option>
            </sl-select>
          </sl-form-field>
        </div>
      `);
      const select = wrapper.querySelector('sl-select') as Select,
        explicitLabel = wrapper.querySelector('#explicit-label') as HTMLElement;
      await new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));

      select.setAttribute('aria-labelledby', 'explicit-label');

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(select.listbox?.ariaLabelledByElements).to.deep.equal([explicitLabel]);
    });

    it('should keep listbox aria-label in sync after later aria-label changes', async () => {
      const wrapper = await fixture(html`
        <sl-form-field label="Associated label">
          <sl-select aria-label="Initial label">
            <sl-option>Option 1</sl-option>
            <sl-option>Option 2</sl-option>
          </sl-select>
        </sl-form-field>
      `);

      const select = wrapper.querySelector('sl-select') as Select;

      await new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));

      select.setAttribute('aria-label', 'Updated label');

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(select.button).to.have.attribute('aria-label', 'Updated label');
      expect(select.listbox).to.have.attribute('aria-label', 'Updated label');
      expect(select.listbox?.ariaLabelledByElements ?? []).to.have.length(0);
    });

    it('should keep listbox aria-labelledby in sync after later aria-labelledby changes', async () => {
      const wrapper = await fixture(html`
        <div>
          <span id="label-1">Label 1</span>
          <span id="label-2">Label 2</span>
          <sl-form-field label="Associated label">
            <sl-select aria-labelledby="label-1">
              <sl-option>Option 1</sl-option>
              <sl-option>Option 2</sl-option>
            </sl-select>
          </sl-form-field>
        </div>
      `);

      const select = wrapper.querySelector('sl-select') as Select,
        label1 = wrapper.querySelector('#label-1') as HTMLElement,
        label2 = wrapper.querySelector('#label-2') as HTMLElement;

      await new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));

      select.setAttribute('aria-labelledby', 'label-1');

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(select.listbox?.ariaLabelledByElements).to.deep.equal([label1]);
      expect(select.button.ariaLabelledByElements).to.deep.equal([label1]);

      select.setAttribute('aria-labelledby', 'label-2');

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(select.listbox?.ariaLabelledByElements).to.deep.equal([label2]);
      expect(select.button.ariaLabelledByElements).to.deep.equal([label2]);
    });

    it('should switch from associated labels to explicit aria-label', async () => {
      const wrapper = await fixture(html`
        <sl-form-field label="Associated label">
          <sl-select>
            <sl-option>Option 1</sl-option>
            <sl-option>Option 2</sl-option>
          </sl-select>
        </sl-form-field>
      `);

      const select = wrapper.querySelector('sl-select') as Select,
        labels = Array.from(select.elementInternals.labels) as Element[];

      await new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));

      expect(select.listbox?.ariaLabelledByElements).to.deep.equal(labels);
      expect(select.listbox).not.to.have.attribute('aria-label');

      select.setAttribute('aria-label', 'New explicit label');

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(select.listbox).to.have.attribute('aria-label', 'New explicit label');
      expect(select.listbox?.ariaLabelledByElements ?? []).to.have.length(0);
    });

    it('should handle multiple aria-labelledby IDs separated by spaces', async () => {
      const wrapper = await fixture(html`
        <div>
          <span id="label-a">Label A</span>
          <span id="label-b">Label B</span>
          <sl-form-field label="Associated label">
            <sl-select aria-labelledby="label-a label-b">
              <sl-option>Option 1</sl-option>
              <sl-option>Option 2</sl-option>
            </sl-select>
          </sl-form-field>
        </div>
      `);

      const select = wrapper.querySelector('sl-select') as Select,
        labelA = wrapper.querySelector('#label-a') as HTMLElement,
        labelB = wrapper.querySelector('#label-b') as HTMLElement;

      await new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));

      select.setAttribute('aria-labelledby', 'label-a label-b');

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(select.listbox?.ariaLabelledByElements).to.deep.equal([labelA, labelB]);
    });

    it('should filter out non existing aria-labelledby IDs', async () => {
      const wrapper = await fixture(html`
        <div>
          <span id="label-exists">Label</span>
          <sl-form-field label="Associated label">
            <sl-select aria-labelledby="label-exists non-existent-id">
              <sl-option>Option 1</sl-option>
              <sl-option>Option 2</sl-option>
            </sl-select>
          </sl-form-field>
        </div>
      `);

      const select = wrapper.querySelector('sl-select') as Select,
        labelExists = wrapper.querySelector('#label-exists') as HTMLElement;

      await new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));

      select.setAttribute('aria-labelledby', 'label-exists non-existent-id');

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(select.listbox?.ariaLabelledByElements).to.deep.equal([labelExists]);
    });

    it('should use button aria-label when host aria-label is not set', async () => {
      const wrapper = await fixture(html`
        <sl-form-field label="Associated label">
          <sl-select>
            <sl-option>Option 1</sl-option>
            <sl-option>Option 2</sl-option>
          </sl-select>
        </sl-form-field>
      `);

      const select = wrapper.querySelector('sl-select') as Select;

      await new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));

      select.button.setAttribute('aria-label', 'Button label');

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(select.listbox).to.have.attribute('aria-label', 'Button label');
    });

    it('should reflect later button aria-label changes after proxying from host', async () => {
      const wrapper = await fixture(html`
        <sl-form-field label="Associated label">
          <sl-select aria-label="Host label">
            <sl-option>Option 1</sl-option>
            <sl-option>Option 2</sl-option>
          </sl-select>
        </sl-form-field>
      `);

      const select = wrapper.querySelector('sl-select') as Select;

      await new Promise(resolve => requestAnimationFrame(() => resolve(undefined)));

      select.button.setAttribute('aria-label', 'Button label');

      await new Promise(resolve => setTimeout(resolve, 50));

      expect(select.listbox).to.have.attribute('aria-label', 'Button label');
    });
  });
});
