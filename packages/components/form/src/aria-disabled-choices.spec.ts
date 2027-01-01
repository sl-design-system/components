import '@sl-design-system/checkbox/register.js';
import { type Checkbox } from '@sl-design-system/checkbox';
import '@sl-design-system/radio-group/register.js';
import { type Radio, type RadioGroup } from '@sl-design-system/radio-group';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { type LitElement, html } from 'lit';
import { type SinonSpy, spy } from 'sinon';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type FormControl } from './form-control-mixin.js';

const settle = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 50));

describe('aria-disabled="true" on sl-checkbox', () => {
  let checkbox: Checkbox, input: HTMLInputElement;

  beforeEach(async () => {
    checkbox = await fixture(html`<sl-checkbox aria-disabled="true">Option</sl-checkbox>`);
    input = checkbox.querySelector('input')!;
    await settle();
  });

  it('should look and be announced as disabled', () => {
    expect(checkbox.matches(':state(disabled)')).to.be.true;
    expect(input).to.have.attribute('aria-disabled', 'true');
    expect(input.disabled).to.be.false;
  });

  it('should be focusable, but not change', async () => {
    const onChange = spy();
    checkbox.addEventListener('sl-change', onChange);

    await userEvent.keyboard('{Tab}');
    expect(document.activeElement).to.equal(input);

    await userEvent.keyboard(' {Enter}');
    await userEvent.click(checkbox, { force: true });
    input.click();
    checkbox.querySelector('label')!.click();
    await settle();

    expect(onChange).not.to.have.been.called;
    expect(!!checkbox.checked).to.be.false;
    expect(input.checked).to.be.false;
  });

  it('should change again after removing the attribute', async () => {
    checkbox.removeAttribute('aria-disabled');
    await settle();
    input.click();

    expect(checkbox.matches(':state(disabled)')).to.be.false;
    expect(checkbox.checked).to.be.true;
    expect(input.checked).to.be.true;
  });
});

['sl-checkbox-group', 'sl-radio-group'].forEach(tag => {
  describe(`aria-disabled="true" on ${tag}`, () => {
    type Option = Checkbox | Radio;

    let group: LitElement & FormControl, options: Option[], onChange: SinonSpy;

    const states = (): boolean[] => options.map(option => option.matches(':state(disabled)'));

    beforeEach(async () => {
      group = await fixture(
        tag === 'sl-radio-group'
          ? html`
              <sl-radio-group aria-disabled="true" value="2">
                <sl-radio value="1">1</sl-radio>
                <sl-radio value="2">2</sl-radio>
                <sl-radio aria-disabled="true" value="3">3</sl-radio>
              </sl-radio-group>
            `
          : html`
              <sl-checkbox-group aria-disabled="true" .value=${['2']}>
                <sl-checkbox value="1">1</sl-checkbox>
                <sl-checkbox value="2">2</sl-checkbox>
                <sl-checkbox aria-disabled="true" value="3">3</sl-checkbox>
              </sl-checkbox-group>
            `
      );
      options = [...group.querySelectorAll<Option>('sl-checkbox, sl-radio')];
      onChange = spy();
      group.addEventListener('sl-change', onChange);
      await settle();
    });

    it('should make all options look disabled', () => {
      expect(states()).to.deep.equal([true, true, true]);
    });

    it('should be focusable, but not change', async () => {
      const value = JSON.stringify(group.formValue);

      await userEvent.keyboard('{Tab}');
      expect(group.matches(':focus-within')).to.be.true;

      await userEvent.keyboard(' {ArrowDown} {ArrowDown} {ArrowUp}{Enter}');
      for (const option of options) {
        await userEvent.click(option, { force: true });
      }
      await settle();

      expect(onChange).not.to.have.been.called;
      expect(JSON.stringify(group.formValue)).to.equal(value);
      expect(options.map(option => !!option.checked)).to.deep.equal([false, true, false]);
    });

    it('should only restore the options that were not aria-disabled by themselves', async () => {
      group.removeAttribute('aria-disabled');
      await settle();
      expect(states()).to.deep.equal([false, false, true]);

      options[0].click();
      await expect.poll(() => onChange.callCount).toBe(1);
    });

    it('should apply to options added later on', async () => {
      const option = document.createElement(
        tag === 'sl-radio-group' ? 'sl-radio' : 'sl-checkbox'
      ) as Option;
      option.textContent = '4';
      group.append(option);
      await settle();

      expect(option.matches(':state(disabled)')).to.be.true;
    });

    it('should stay aria-disabled after enabling a disabled group', async () => {
      group.disabled = true;
      await settle();
      group.disabled = false;
      await settle();

      expect(states()).to.deep.equal([true, true, true]);
      expect(options[0].disabled).not.to.be.true;
    });
  });
});

describe('aria-disabled="true" on a single sl-radio', () => {
  it('should be focusable using the arrow keys, but not be selected', async () => {
    const group = await fixture<RadioGroup>(html`
      <sl-radio-group value="1">
        <sl-radio value="1">1</sl-radio>
        <sl-radio aria-disabled="true" value="2">2</sl-radio>
        <sl-radio value="3">3</sl-radio>
      </sl-radio-group>
    `);
    await settle();

    await userEvent.keyboard('{Tab}{ArrowDown}');
    expect(document.activeElement).to.equal(group.querySelector('[value="2"]'));
    expect(group.value).to.equal('1');

    await userEvent.keyboard('{ArrowDown}');
    expect(group.value).to.equal('3');
  });
});
