import '@sl-design-system/combobox/register.js';
import '@sl-design-system/listbox/register.js';
import '@sl-design-system/select/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { type LitElement, type TemplateResult, html } from 'lit';
import { spy } from 'sinon';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type FormControl } from './form-control-mixin.js';

const OPTIONS = ['1', '2', '3'].map(
  value => html`<sl-option value=${value}>Option ${value}</sl-option>`
);

const CONTROLS: Record<string, TemplateResult> = {
  'sl-combobox': html`
    <sl-combobox aria-disabled="true" value="2"><sl-listbox>${OPTIONS}</sl-listbox></sl-combobox>
  `,
  'sl-combobox multiple': html`
    <sl-combobox aria-disabled="true" multiple .value=${['2']}>
      <sl-listbox>${OPTIONS}</sl-listbox>
    </sl-combobox>
  `,
  'sl-combobox select-only': html`
    <sl-combobox aria-disabled="true" select-only value="2">
      <sl-listbox>${OPTIONS}</sl-listbox>
    </sl-combobox>
  `,
  'sl-select': html` <sl-select aria-disabled="true" clearable value="2">${OPTIONS}</sl-select> `
};

Object.entries(CONTROLS).forEach(([name, template]) => {
  describe(`aria-disabled="true" on ${name}`, () => {
    let control: LitElement & FormControl, target: HTMLElement;

    const settle = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 100));

    const isOpen = (): boolean => !!control.renderRoot.querySelector(':popover-open');

    beforeEach(async () => {
      control = await fixture(template);
      target = control.querySelector('input, sl-select-button')!;
      await settle();
    });

    it('should look and be announced as disabled', () => {
      const field = control.renderRoot.querySelector('sl-text-field') ?? target;

      expect(control.matches(':state(disabled)')).to.be.true;
      expect(target).to.have.attribute('aria-disabled', 'true');
      expect(target.matches('[disabled]')).to.be.false;
      expect(field.matches(':state(disabled), [aria-disabled="true"]')).to.be.true;
    });

    it('should be focusable, but not change or open', async () => {
      const onChange = spy(),
        value = JSON.stringify(control.formValue);

      control.addEventListener('sl-change', onChange);

      await userEvent.keyboard('{Tab}');
      expect(document.activeElement).to.equal(target);

      for (const key of ['1', ' ', '{ArrowDown}', '{End}', '{Enter}', '{Backspace}', '{Delete}']) {
        await userEvent.keyboard(key);
        await settle();
        expect(isOpen(), key).to.be.false;
      }

      await userEvent.click(target, { force: true });
      await settle();
      expect(isOpen()).to.be.false;

      control.renderRoot.querySelectorAll('button').forEach(button => button.click());
      await settle();
      expect(isOpen()).to.be.false;

      expect(onChange).not.to.have.been.called;
      expect(JSON.stringify(control.formValue)).to.equal(value);
    });

    it('should allow the user to tab to the next element', async () => {
      const button = document.createElement('button');
      control.after(button);

      await userEvent.keyboard('{Tab}{Tab}');

      expect(document.activeElement).to.equal(button);
      button.remove();
    });

    it('should open again after removing the attribute', async () => {
      control.removeAttribute('aria-disabled');
      await settle();
      expect(control.matches(':state(disabled)')).to.be.false;

      target.click();
      await expect.poll(isOpen).toBe(true);
    });

    it('should close and keep the focus when the attribute is set', async () => {
      control.removeAttribute('aria-disabled');
      await settle();
      await userEvent.click(target);
      await expect.poll(isOpen).toBe(true);

      control.setAttribute('aria-disabled', 'true');
      await expect.poll(isOpen).toBe(false);
      await settle();
      expect(document.activeElement).to.equal(target);
    });
  });
});

describe('aria-disabled="true" on sl-combobox with tags', () => {
  it('should not allow the user to remove a tag', async () => {
    const combobox = await fixture<LitElement>(CONTROLS['sl-combobox multiple']);
    await new Promise(resolve => setTimeout(resolve, 100));

    const tag = combobox.renderRoot.querySelector('sl-tag');
    expect(tag).to.exist;
    expect(tag).to.have.attribute('disabled');
    expect(tag).not.to.have.attribute('removable');
  });
});
