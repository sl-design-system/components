import '@sl-design-system/form/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { spy } from 'sinon';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import './register.js';
import { Select } from './select.js';

/** Waits for the next animation frame, after which the labels have been synchronized. */
const nextFrame = (): Promise<void> =>
  new Promise(resolve => requestAnimationFrame(() => resolve()));

/** The native option elements. */
const nativeOptions = (el: Select): HTMLOptionElement[] =>
  Array.from(el.renderRoot.querySelectorAll<HTMLOptionElement>('option'));

describe('sl-select (native)', () => {
  let el: Select, select: HTMLSelectElement;

  it('should be supported by the test browser', () => {
    expect(Select.native).to.be.true;
  });

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-select aria-label="Select an option" placeholder="Placeholder">
          <sl-option value="1">Option 1</sl-option>
          <sl-option value="2">Option 2</sl-option>
          <sl-option value="3">Option 3</sl-option>
        </sl-select>
      `);

      select = el.nativeSelect!;
    });

    it('should have a native state', () => {
      expect(el.matches(':state(native)')).to.be.true;
    });

    it('should render a native select', () => {
      expect(select).to.exist;
      expect(select).to.have.attribute('part', 'select');
      expect(getComputedStyle(select).appearance).to.equal('base-select');
    });

    it('should not have a select button', () => {
      expect(el.button).to.be.undefined;
      expect(el.querySelector('sl-select-button')).not.to.exist;
    });

    it('should slot every option into a native option', () => {
      const options = nativeOptions(el);

      expect(options).to.have.length(3);
      options.forEach((option, index) => {
        expect(option.querySelector('slot')?.assignedElements()).to.deep.equal([el.options[index]]);
      });
    });

    it('should not expose the slotted options as options', () => {
      el.options.forEach(option => expect(option).to.have.attribute('role', 'none'));
    });

    it('should not set a tabindex on the slotted options', () => {
      el.options.forEach(option => expect(option).not.to.have.attribute('tabindex'));
    });

    it('should not select a native option when there is no value', () => {
      expect(select.selectedIndex).to.equal(-1);
    });

    it('should show the placeholder', () => {
      expect(select.querySelector('[part="placeholder"]')).to.have.trimmed.text('Placeholder');
    });

    it('should move the aria-label to the native select', async () => {
      await nextFrame();

      expect(el).not.to.have.attribute('aria-label');
      expect(el.ariaLabel).to.equal('Select an option');
      expect(select).to.have.attribute('aria-label', 'Select an option');
    });

    it('should focus the native select', () => {
      el.focus();

      expect(el.shadowRoot!.activeElement).to.equal(select);
    });

    it('should not be disabled', () => {
      expect(select.disabled).to.be.false;
    });

    it('should disable the native select when disabled', async () => {
      el.disabled = true;
      await el.updateComplete;

      expect(select.disabled).to.be.true;
    });

    it('should disable the native option of a disabled option', async () => {
      el.options[1].disabled = true;
      await new Promise(resolve => setTimeout(resolve));
      await el.updateComplete;

      expect(nativeOptions(el)[1].disabled).to.be.true;
    });

    it('should copy the aria-label of an option to the native option', async () => {
      el.options[0].setAttribute('aria-label', 'First option');
      await new Promise(resolve => setTimeout(resolve));
      await el.updateComplete;

      expect(nativeOptions(el)[0]).to.have.attribute('aria-label', 'First option');
    });
  });

  describe('selection', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-select>
          <sl-option value="1">Option 1</sl-option>
          <sl-option value="2">Option 2</sl-option>
          <sl-option value="3">Option 3</sl-option>
        </sl-select>
      `);

      select = el.nativeSelect!;
    });

    it('should select the native option when the value is set', async () => {
      el.value = '2';
      await el.updateComplete;

      expect(select.selectedOptions[0]).to.equal(nativeOptions(el)[1]);
      expect(el.selectedOption).to.equal(el.options[1]);
      expect(el.options[1].selected).to.be.true;
    });

    it('should show the selected option in the button', async () => {
      el.value = '2';
      await el.updateComplete;

      const slot = select.querySelector<HTMLSlotElement>('slot[name="selected-content"]')!;

      expect(slot.assignedElements()).to.have.length(1);
      expect(slot.assignedElements()[0]).to.have.trimmed.text('Option 2');
    });

    it('should update the value when the native selection changes', async () => {
      const onChange = spy();
      el.addEventListener('sl-change', onChange);

      nativeOptions(el)[2].selected = true;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      await el.updateComplete;

      expect(el.value).to.equal('3');
      expect(onChange).to.have.been.calledOnce;
      expect(onChange).to.have.been.calledWithMatch({ detail: '3' });
    });

    it('should keep the original value type of the option', async () => {
      el.options[1].value = 2;

      nativeOptions(el)[1].selected = true;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      await el.updateComplete;

      expect(el.value).to.equal(2);
    });

    it('should select an option using the keyboard', async () => {
      el.focus();

      await userEvent.keyboard('{ArrowDown}');
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(select.matches(':open')).to.be.true;
      expect(el.options[0]).to.have.attribute('current');

      await userEvent.keyboard('{ArrowDown}');
      await userEvent.keyboard('{Enter}');
      await el.updateComplete;

      expect(select.matches(':open')).to.be.false;
      expect(el.value).to.equal('2');
    });

    it('should select an option using the mouse', async () => {
      await userEvent.click(select);
      await new Promise(resolve => setTimeout(resolve, 50));

      expect(select.matches(':open')).to.be.true;

      await userEvent.click(el.options[2]);
      await el.updateComplete;

      expect(select.matches(':open')).to.be.false;
      expect(el.value).to.equal('3');
    });

    it('should select an option when it is clicked programmatically', async () => {
      const onChange = spy();
      el.addEventListener('sl-change', onChange);

      el.options[1].click();
      await el.updateComplete;

      expect(el.value).to.equal('2');
      expect(onChange).to.have.been.calledOnce;
      expect(select.selectedOptions[0]).to.equal(nativeOptions(el)[1]);
    });

    it('should not select a disabled option when it is clicked programmatically', async () => {
      el.options[1].disabled = true;
      el.options[1].click();
      await el.updateComplete;

      expect(el.value).to.be.undefined;
    });

    it('should not propagate Escape when the picker is open', async () => {
      const onKeydown = spy();
      document.addEventListener('keydown', onKeydown);

      el.focus();
      await userEvent.keyboard('{ArrowDown}');
      await new Promise(resolve => setTimeout(resolve, 50));
      await userEvent.keyboard('{Escape}');

      document.removeEventListener('keydown', onKeydown);

      expect(onKeydown).not.to.have.been.calledWithMatch({ key: 'Escape' });
      expect(select.matches(':open')).to.be.false;
    });

    it('should render options that are added later', async () => {
      const option = document.createElement('sl-option');
      option.value = '4';
      option.textContent = 'Option 4';
      el.append(option);

      await new Promise(resolve => setTimeout(resolve));
      await el.updateComplete;

      expect(nativeOptions(el)).to.have.length(4);
      expect(nativeOptions(el)[3].querySelector('slot')?.assignedElements()).to.deep.equal([
        option
      ]);
    });

    it('should no longer render options that are removed', async () => {
      el.options[0].remove();

      await new Promise(resolve => setTimeout(resolve));
      await el.updateComplete;

      expect(nativeOptions(el)).to.have.length(2);
      expect(nativeOptions(el)[0].querySelector('slot')?.assignedElements()).to.deep.equal([
        el.options[0]
      ]);
    });
  });

  describe('clearable', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-select clearable value="2">
          <sl-option value="1">Option 1</sl-option>
          <sl-option value="2">Option 2</sl-option>
        </sl-select>
      `);

      select = el.nativeSelect!;
    });

    it('should have the has-selection state', () => {
      expect(el.matches(':state(has-selection)')).to.be.true;
    });

    it('should render a clear button', () => {
      expect(el.clearButton).to.exist;
    });

    it('should announce the keyboard shortcut', () => {
      expect(select).to.have.attribute('aria-keyshortcuts', 'Delete Backspace');
    });

    it('should clear the selection when clicking the clear button', async () => {
      const onClear = spy();
      el.addEventListener('sl-clear', onClear);

      el.clearButton!.click();
      await el.updateComplete;

      expect(el.value).to.be.undefined;
      expect(onClear).to.have.been.calledOnce;
      expect(select.selectedIndex).to.equal(-1);
      expect(el.matches(':state(has-selection)')).to.be.false;
    });

    it('should clear the selection when pressing Backspace', async () => {
      el.focus();
      await userEvent.keyboard('{Backspace}');
      await el.updateComplete;

      expect(el.value).to.be.undefined;
      expect(el.clearButton).not.to.exist;
    });
  });

  describe('validation', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-select required>
          <sl-option value="1">Option 1</sl-option>
          <sl-option value="2">Option 2</sl-option>
        </sl-select>
      `);

      select = el.nativeSelect!;
    });

    it('should be invalid without a value', () => {
      expect(el.valid).to.be.false;
      expect(el.validity.valueMissing).to.be.true;
    });

    it('should be valid after selecting an option', async () => {
      nativeOptions(el)[0].selected = true;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      await el.updateComplete;

      expect(el.valid).to.be.true;
    });

    it('should mark the native select as required', () => {
      expect(select.required).to.be.true;
    });
  });

  describe('form integration', () => {
    it('should submit and reset the value', async () => {
      const form: HTMLFormElement = await fixture(html`
        <form>
          <sl-select name="choice" value="1">
            <sl-option value="1">Option 1</sl-option>
            <sl-option value="2">Option 2</sl-option>
          </sl-select>
        </form>
      `);

      el = form.querySelector('sl-select')!;
      select = el.nativeSelect!;

      nativeOptions(el)[1].selected = true;
      select.dispatchEvent(new Event('change', { bubbles: true }));
      await el.updateComplete;

      expect(new FormData(form).get('choice')).to.equal('2');

      form.reset();
      await el.updateComplete;

      expect(el.value).to.equal('1');
      expect(select.selectedOptions[0]).to.equal(nativeOptions(el)[0]);
    });
  });

  describe('labels', () => {
    it('should label the native select with the form field label', async () => {
      const field = await fixture(html`
        <sl-form-field label="Label" hint="Hint">
          <sl-select>
            <sl-option value="1">Option 1</sl-option>
          </sl-select>
        </sl-form-field>
      `);

      el = field.querySelector('sl-select')!;
      await nextFrame();

      const label = field.querySelector('label'),
        hint = field.querySelector('sl-hint');

      expect(el.nativeSelect!.ariaLabelledByElements).to.deep.equal([label]);
      expect(el.nativeSelect!.ariaDescribedByElements).to.deep.equal([hint]);
    });

    it('should label the native select with aria-labelledby', async () => {
      const wrapper = await fixture(html`
        <div>
          <span id="label">Explicit label</span>
          <sl-select aria-labelledby="label">
            <sl-option value="1">Option 1</sl-option>
          </sl-select>
        </div>
      `);

      el = wrapper.querySelector('sl-select')!;
      await nextFrame();

      expect(el).not.to.have.attribute('aria-labelledby');
      expect(el.nativeSelect!.ariaLabelledByElements).to.deep.equal([
        wrapper.querySelector('span')
      ]);
    });
  });

  describe('events', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-select>
          <sl-option value="1">Option 1</sl-option>
        </sl-select>
      `);

      select = el.nativeSelect!;
    });

    it('should emit sl-focus when focused', () => {
      const onFocus = spy();
      el.addEventListener('sl-focus', onFocus);

      el.focus();

      expect(onFocus).to.have.been.calledOnce;
    });

    it('should emit sl-blur and become touched when losing focus', async () => {
      const onBlur = spy();
      el.addEventListener('sl-blur', onBlur);

      el.focus();
      el.nativeSelect!.blur();
      await el.updateComplete;

      expect(onBlur).to.have.been.calledOnce;
      expect(el.touched).to.be.true;
    });
  });

  describe('option groups', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-select>
          <sl-option-group label="Group">
            <sl-option value="1">Option 1</sl-option>
          </sl-option-group>
        </sl-select>
      `);
    });

    it('should use the fallback', () => {
      expect(el.matches(':state(native)')).to.be.false;
      expect(el.nativeSelect).not.to.exist;
      expect(el.button).to.exist;
    });
  });
});
