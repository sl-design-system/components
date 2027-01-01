import { type SlFormControlEvent } from '@sl-design-system/form';
import '@sl-design-system/form/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { type SlChangeEvent } from '@sl-design-system/shared/events.js';
import { LitElement, type TemplateResult, html } from 'lit';
import { spy } from 'sinon';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { supportsCustomizableSelect } from './define-select.js';
import { ModernSelect } from './modern-select.js';

customElements.define('sl-modern-select', ModernSelect);

/** Wait for the mutation observers and the update of the select. */
const settled = async (el: ModernSelect): Promise<void> => {
  await new Promise(resolve => setTimeout(resolve));
  await el.updateComplete;
};

/** Wait until the picker is open, positioned and no longer animating. */
const opened = async (el: ModernSelect): Promise<void> => {
  await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve)));
  await Promise.all(document.getAnimations().map(animation => animation.finished));

  expect(el.select.matches(':open')).to.be.true;
};

const middle = (element: Element): number => {
  const { height, y } = element.getBoundingClientRect();

  return y + height / 2;
};

describe('sl-modern-select', () => {
  let el: ModernSelect;

  const labels = (): string[] =>
    Array.from(el.select.options)
      .filter(option => !option.hidden)
      .map(option => option.textContent?.trim() ?? '');

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-modern-select aria-label="Select an option">
          <option value="1">Option 1</option>
          <option value="2">Option 2</option>
          <option value="3">Option 3</option>
        </sl-modern-select>
      `);
    });

    it('should have a native select in the light DOM', () => {
      expect(el.select).to.be.an.instanceof(HTMLSelectElement);
      expect(el.select.parentElement).to.equal(el);
    });

    it('should have all options inside the native select', () => {
      expect(labels()).to.deep.equal(['Option 1', 'Option 2', 'Option 3']);
    });

    it('should not have a value', () => {
      expect(el.value).to.be.undefined;
      expect(el.selectedOption).to.be.undefined;
      expect(el.select.value).to.equal('');
    });

    it('should not be disabled', () => {
      expect(el).not.to.have.attribute('disabled');
      expect(el.select.disabled).to.be.false;
    });

    it('should be disabled when set', async () => {
      el.disabled = true;
      await el.updateComplete;

      expect(el).to.have.attribute('disabled');
      expect(el.select.disabled).to.be.true;
    });

    it('should not be required', () => {
      expect(el.select.required).to.be.false;
      expect(el.valid).to.be.true;
    });

    it('should show the placeholder', async () => {
      el.placeholder = 'Placeholder';
      await el.updateComplete;

      expect(el.select.selectedOptions[0]).to.have.text('Placeholder');
    });

    it('should proxy the ARIA attributes to the native select', async () => {
      await new Promise(resolve => requestAnimationFrame(resolve));

      expect(el).not.to.have.attribute('aria-label');
      expect(el.select).to.have.attribute('aria-label', 'Select an option');
    });

    it('should select an option after setting a value', async () => {
      el.value = '2';
      await el.updateComplete;

      expect(el.select.value).to.equal('2');
      expect(el.selectedOption).to.equal(el.querySelector(':scope > option[value="2"]'));
    });

    it('should show the placeholder after removing the value', async () => {
      el.value = '2';
      await el.updateComplete;
      el.value = undefined;
      await el.updateComplete;

      expect(el.select.value).to.equal('');
    });

    it('should select the option when it is added after the value has been set', async () => {
      const option = document.createElement('option');

      el.value = '4';
      await el.updateComplete;

      option.value = '4';
      option.textContent = 'Option 4';
      el.append(option);
      await settled(el);

      expect(el.value).to.equal('4');
      expect(el.select.value).to.equal('4');
    });

    it('should be wide enough for the widest option', async () => {
      const { width } = el.getBoundingClientRect();

      el.querySelector(':scope > option')!.textContent = 'An option with a much longer label';
      await settled(el);

      expect(el.getBoundingClientRect().width).to.be.greaterThan(width + 50);
    });

    it('should delegate the focus to the native select', () => {
      el.focus();

      expect(document.activeElement).to.equal(el.select);
    });

    it('should emit sl-focus and sl-blur once', () => {
      const onBlur = spy(),
        onFocus = spy();

      el.addEventListener('sl-blur', onBlur);
      el.addEventListener('sl-focus', onFocus);

      el.focus();
      expect(onFocus).to.have.been.calledOnce;

      el.select.blur();
      expect(onBlur).to.have.been.calledOnce;
      expect(el.touched).to.be.true;
    });

    it('should change the value using the keyboard, without opening the picker', async () => {
      const onChange = spy((event: SlChangeEvent<string>) => event.detail);

      el.querySelector(':scope > option')!.textContent = 'Zebra';
      await settled(el);

      el.addEventListener('sl-change', onChange);
      el.focus();
      await userEvent.keyboard('z');

      expect(el.select.matches(':open')).to.be.false;
      expect(onChange).to.have.been.calledOnce;
      expect(onChange).to.have.returned('1');
      expect(el.value).to.equal('1');
      expect(el.dirty).to.be.true;
    });
  });

  describe('options', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-modern-select aria-label="Select an option">
          <optgroup label="Group">
            <option>A</option>
            <option selected>B</option>
          </optgroup>
          <hr />
          <option disabled>C</option>
        </sl-modern-select>
      `);
    });

    it('should have the value of the selected option', () => {
      expect(el.value).to.equal('B');
    });

    it('should copy groups, separators and the disabled state', () => {
      expect(el.select.querySelector('optgroup')).to.have.property('label', 'Group');
      expect(el.select.querySelector('hr')).to.exist;
      expect(Array.from(el.select.options, option => option.disabled)).to.deep.equal([
        false,
        false,
        false,
        true
      ]);
    });

    it('should reuse the options when something changes', async () => {
      const [, a] = el.select.options,
        option = document.createElement('option');

      option.textContent = 'D';
      el.append(option);
      await settled(el);

      expect(labels()).to.deep.equal(['A', 'B', 'C', 'D']);
      expect(el.select.options[1]).to.equal(a);

      el.querySelector(':scope > option')!.remove();
      await settled(el);

      expect(labels()).to.deep.equal(['A', 'B', 'D']);
      expect(el.value).to.equal('B');
    });

    it('should follow the value of the selected option', async () => {
      el.querySelector(':scope > optgroup > option[selected]')!.textContent = 'Changed';
      await settled(el);

      expect(el.value).to.equal('Changed');
      expect(el.select.value).to.equal('Changed');
    });

    it('should keep the value when it moves to another option', async () => {
      const [a, b] = el.querySelectorAll(':scope > optgroup > option');

      a.textContent = 'B';
      b.textContent = 'X';
      await settled(el);

      expect(el.value).to.equal('B');
      expect(el.selectedOption).to.equal(a);
    });

    it('should not preselect the option again after the user has cleared it', async () => {
      el.clearable = true;
      await el.updateComplete;

      el.focus();
      await userEvent.keyboard('{Backspace}');
      el.append(document.createElement('option'));
      await settled(el);

      expect(el.value).to.be.undefined;
    });
  });

  describe('sl-option', () => {
    const value = { id: 2 };

    beforeEach(async () => {
      el = await fixture(html`
        <sl-modern-select aria-label="Select an option" .value=${value}>
          <sl-option-group label="Group">
            <sl-option .value=${{ id: 1 }}>Option 1</sl-option>
            <sl-option .value=${value}>Option 2</sl-option>
          </sl-option-group>
          <sl-option value="3">Option 3</sl-option>
          <sl-option>Option 4</sl-option>
        </sl-modern-select>
      `);
    });

    it('should have the same options', () => {
      expect(labels()).to.deep.equal(['Option 1', 'Option 2', 'Option 3', 'Option 4']);
      expect(el.select.querySelector('optgroup')).to.have.property('label', 'Group');
    });

    it('should support values that are not a string', () => {
      expect(el.value).to.equal(value);
      expect(el.select.selectedOptions[0]).to.have.trimmed.text('Option 2');
    });

    it('should use the value attribute or the text of the option', () => {
      expect(Array.from(el.select.options, o => o.value).slice(-2)).to.deep.equal([
        '3',
        'Option 4'
      ]);
    });
  });

  describe('clearable', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-modern-select aria-label="Select an option" clearable value="1">
          <option value="1">Option 1</option>
          <option value="2">Option 2</option>
        </sl-modern-select>
      `);
    });

    it('should have a clear button', () => {
      expect(el.renderRoot.querySelector('button')).to.have.attribute(
        'aria-label',
        'Clear selection'
      );
      expect(el.select).to.have.attribute('aria-keyshortcuts', 'Delete Backspace');
    });

    it('should not have a clear button without a value or when disabled', async () => {
      el.disabled = true;
      await el.updateComplete;
      expect(el.renderRoot.querySelector('button')).not.to.exist;

      el.disabled = false;
      el.value = undefined;
      await el.updateComplete;
      expect(el.renderRoot.querySelector('button')).not.to.exist;
      expect(el.select).not.to.have.attribute('aria-keyshortcuts');
    });

    it('should clear the value when clicking the button', async () => {
      const onChange = spy(),
        onClear = spy();

      el.addEventListener('sl-change', onChange);
      el.addEventListener('sl-clear', onClear);

      await userEvent.click(el.renderRoot.querySelector('button')!);

      expect(el.value).to.be.undefined;
      expect(onChange).to.have.been.calledOnce;
      expect(onClear).to.have.been.calledOnce;
      expect(onClear).to.have.been.calledAfter(onChange);
      expect(el.select.matches(':open')).to.be.false;
      expect(document.activeElement).to.equal(el.select);
    });

    it('should clear the value when pressing Backspace or Delete', async () => {
      el.focus();
      await userEvent.keyboard('{Backspace}');
      expect(el.value).to.be.undefined;

      el.value = '1';
      await el.updateComplete;
      await userEvent.keyboard('{Delete}');
      expect(el.value).to.be.undefined;
    });
  });

  describe('form integration', () => {
    let form: HTMLFormElement;

    beforeEach(async () => {
      form = await fixture(html`
        <form>
          <sl-label for="select">Label</sl-label>
          <sl-modern-select id="select" name="select" required>
            <option value="1">Option 1</option>
            <option value="2">Option 2</option>
          </sl-modern-select>
        </form>
      `);
      el = form.querySelector('sl-modern-select')!;
    });

    it('should be invalid without a value', () => {
      expect(el.valid).to.be.false;
      expect(el.getLocalizedValidationMessage()).to.equal('Please choose an option from the list.');
      expect(form.checkValidity()).to.be.false;
    });

    it('should be valid with a value', async () => {
      el.value = '1';
      await el.updateComplete;

      expect(el.valid).to.be.true;
      expect(form.checkValidity()).to.be.true;
    });

    it('should show the validity when reported', async () => {
      el.reportValidity();
      await el.updateComplete;

      expect(el).to.have.attribute('show-validity', 'invalid');
    });

    it('should support custom validity', async () => {
      el.value = '1';
      await el.updateComplete;
      el.setCustomValidity('Custom');

      expect(el.valid).to.be.false;
      expect(el.validationMessage).to.equal('Custom');
    });

    it('should submit the value', async () => {
      el.value = '2';
      await el.updateComplete;

      expect(Array.from(new FormData(form))).to.deep.equal([['select', '2']]);
    });

    it('should focus the select when clicking the label', async () => {
      await userEvent.click(form.querySelector('label')!);

      // Chrome opens the picker as well, which moves the focus to an option
      expect(el.select.contains(document.activeElement)).to.be.true;
    });

    it('should go back to the initial value on reset', async () => {
      const onChange = spy();

      el.value = '2';
      await el.updateComplete;

      el.addEventListener('sl-change', onChange);
      form.reset();
      await settled(el);

      expect(el.value).to.be.undefined;
      expect(el.select.value).to.equal('');
      expect(onChange).to.have.been.calledOnce;
    });

    it('should not reset when it has been prevented', async () => {
      form.addEventListener('reset', event => event.preventDefault());

      el.value = '2';
      await el.updateComplete;
      form.reset();
      await settled(el);

      expect(el.value).to.equal('2');
    });
  });

  it('should go back to the selected option on reset', async () => {
    const form = await fixture<HTMLFormElement>(html`
      <form>
        <sl-modern-select aria-label="Select an option" name="select">
          <option>A</option>
          <option selected>B</option>
        </sl-modern-select>
      </form>
    `);
    el = form.querySelector('sl-modern-select')!;

    el.value = 'A';
    await el.updateComplete;
    form.reset();
    await settled(el);

    expect(el.value).to.equal('B');
    expect(new FormData(form).get('select')).to.equal('B');
  });

  it('should emit an sl-form-control event and work with <sl-form-field>', async () => {
    const onFormControl = spy((event: Event) => (event as SlFormControlEvent).target),
      wrapper = await fixture<HTMLElement>(html`
        <div @sl-form-control=${onFormControl}>
          <sl-form-field label="Label">
            <sl-modern-select>
              <option>A</option>
            </sl-modern-select>
          </sl-form-field>
        </div>
      `);

    await new Promise(resolve => setTimeout(resolve, 50));
    el = wrapper.querySelector('sl-modern-select')!;

    expect(onFormControl).to.have.been.called;
    expect(Array.from(el.select.labels, label => label.textContent?.trim())).to.deep.equal([
      'Label'
    ]);
  });

  it('should support options that are passed on through a slot', async () => {
    class Wrapper extends LitElement {
      override render(): TemplateResult {
        return html`<sl-modern-select aria-label="Wrapped"><slot></slot></sl-modern-select>`;
      }
    }

    customElements.define('modern-select-wrapper', Wrapper);

    const wrapper = await fixture<Wrapper>(html`
      <modern-select-wrapper>
        <option>A</option>
        <option>B</option>
      </modern-select-wrapper>
    `);

    el = wrapper.renderRoot.querySelector('sl-modern-select')!;
    await settled(el);

    expect(labels()).to.deep.equal(['A', 'B']);
  });

  it('should keep working after it has been moved', async () => {
    el = await fixture(html`
      <sl-modern-select aria-label="Select an option" value="1">
        <option value="1">Option 1</option>
      </sl-modern-select>
    `);
    const parent = el.parentElement!,
      option = document.createElement('option');

    el.remove();
    option.textContent = 'Added';
    el.append(option);
    parent.append(el);
    await settled(el);

    expect(el.querySelectorAll('select')).to.have.length(1);
    expect(labels()).to.deep.equal(['Option 1', 'Added']);
    expect(el.select.value).to.equal('1');
  });

  // Everything that requires a browser with support for `appearance: base-select`
  describe.runIf(supportsCustomizableSelect())('picker', () => {
    const selectedContent = (): HTMLElement => el.select.querySelector('selectedcontent')!;

    beforeEach(async () => {
      const wrapper = await fixture<HTMLElement>(html`
        <div style="display: grid; block-size: 90dvb; place-content: center">
          <sl-modern-select aria-label="Select an option" value="20">
            ${Array.from(
              { length: 40 },
              (_, index) => html`<option value=${index + 1}>Option ${index + 1}</option>`
            )}
          </sl-modern-select>
        </div>
      `);
      el = wrapper.querySelector('sl-modern-select')!;
      await document.fonts.ready;
    });

    it('should align the selected option with the button', async () => {
      await userEvent.click(el.select);
      await opened(el);

      expect(middle(el.select.selectedOptions[0])).to.be.closeTo(middle(selectedContent()), 0.5);
    });

    it('should align the label of the selected option with the one in the button', async () => {
      await userEvent.click(el.select);
      await opened(el);

      const option = document.createRange(),
        content = document.createRange();

      option.selectNodeContents(el.select.selectedOptions[0]);
      content.selectNodeContents(selectedContent());

      expect(option.getBoundingClientRect().x).to.be.closeTo(
        content.getBoundingClientRect().x,
        0.5
      );
    });

    it('should stay inside the viewport', async () => {
      el.parentElement!.style.placeContent = 'start';
      await userEvent.click(el.select);
      await opened(el);

      const { bottom, left, top } = el.select
        .querySelector('.sl-select-list')!
        .getBoundingClientRect();

      expect(left).to.be.at.least(0);
      expect(top).to.be.at.least(0);
      expect(bottom).to.be.at.most(innerHeight);
    });

    it('should select an option by clicking it', async () => {
      const onChange = spy();

      el.addEventListener('sl-change', onChange);
      await userEvent.click(el.select);
      await opened(el);
      await userEvent.click(el.select.selectedOptions[0].nextElementSibling!);

      expect(onChange).to.have.been.calledOnce;
      expect(el.value).to.equal('21');
      expect(el.select.matches(':open')).to.be.false;
      expect(selectedContent()).to.have.trimmed.text('Option 21');
    });

    it('should select an option using the keyboard', async () => {
      el.focus();
      await userEvent.keyboard(' ');
      await opened(el);
      expect(document.activeElement).to.equal(el.select.selectedOptions[0]);

      await userEvent.keyboard('{ArrowDown}{Enter}');

      expect(el.value).to.equal('21');
      expect(el.select.matches(':open')).to.be.false;
      expect(document.activeElement).to.equal(el.select);
    });

    it('should not emit sl-blur or sl-focus when moving the focus to the options', async () => {
      const onBlur = spy(),
        onFocus = spy();

      el.addEventListener('sl-blur', onBlur);
      el.addEventListener('sl-focus', onFocus);

      el.focus();
      await userEvent.keyboard(' ');
      await opened(el);
      await userEvent.keyboard('{Escape}');

      expect(onFocus).to.have.been.calledOnce;
      expect(onBlur).not.to.have.been.called;
    });

    it('should have an open state', async () => {
      el.focus();
      await userEvent.keyboard(' ');
      await opened(el);
      expect(el.matches(':state(open)')).to.be.true;

      await userEvent.keyboard('{Escape}');
      expect(el.matches(':state(open)')).to.be.false;
    });

    it('should update the button when the contents of the selected option changes', async () => {
      el.querySelector(':scope > option[value="20"]')!.innerHTML = '<strong>Changed</strong>';
      await settled(el);

      expect(selectedContent().querySelector('strong')).to.have.text('Changed');
    });

    it('should show the placeholder in the button', async () => {
      el.placeholder = 'Placeholder';
      el.value = undefined;
      await el.updateComplete;

      expect(selectedContent()).to.have.text('Placeholder');
    });
  });

  // Without support, options can't be a descendant of anything else than the select or a group
  describe.skipIf(supportsCustomizableSelect())('without support', () => {
    it('should have the options as children of the select', async () => {
      el = await fixture(html`
        <sl-modern-select aria-label="Select an option">
          <option>A</option>
        </sl-modern-select>
      `);

      expect(Array.from(el.select.children, child => child.localName)).to.deep.equal([
        'option',
        'option'
      ]);
    });
  });
});
