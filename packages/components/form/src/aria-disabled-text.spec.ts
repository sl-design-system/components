import '@sl-design-system/number-field/register.js';
import '@sl-design-system/search-field/register.js';
import '@sl-design-system/text-area/register.js';
import { type TextArea } from '@sl-design-system/text-area';
import '@sl-design-system/text-field/register.js';
import { type TextField } from '@sl-design-system/text-field';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { type TemplateResult, html } from 'lit';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';

const CONTROLS: Record<string, TemplateResult> = {
  'sl-number-field': html`
    <sl-number-field aria-disabled="true" step-buttons="end" value="1"></sl-number-field>
  `,
  'sl-search-field': html` <sl-search-field aria-disabled="true" value="1"></sl-search-field> `,
  'sl-text-area': html`<sl-text-area aria-disabled="true" value="1"></sl-text-area>`,
  'sl-text-field': html`<sl-text-field aria-disabled="true" value="1"></sl-text-field>`
};

Object.entries(CONTROLS).forEach(([tag, template]) => {
  describe(`aria-disabled="true" on ${tag}`, () => {
    let control: TextArea | TextField, input: HTMLInputElement | HTMLTextAreaElement;

    const settle = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 50));

    beforeEach(async () => {
      control = await fixture(template);
      await settle();
      input = control.formControlElement as typeof input;
    });

    it('should look disabled', () => {
      expect(control.matches(':state(disabled)')).to.be.true;
      expect(getComputedStyle(input).cursor).to.equal('default');
    });

    it('should be focusable using the keyboard and by clicking', async () => {
      await userEvent.keyboard('{Tab}');
      expect(document.activeElement).to.equal(input);

      input.blur();
      // Playwright refuses to click elements with `aria-disabled` otherwise
      await userEvent.click(input, { force: true });
      expect(document.activeElement).to.equal(input);
    });

    it('should not change the value', async () => {
      input.focus();
      await userEvent.keyboard('2{ArrowUp}{Backspace}{Escape}');

      control.renderRoot
        .querySelectorAll<HTMLElement>('sl-field-button, button')
        .forEach(button => button.click());
      await settle();

      expect(input.value).to.equal('1');
      expect(control.formValue?.toString()).to.equal('1');
    });

    it('should be editable after removing the attribute', async () => {
      control.removeAttribute('aria-disabled');
      await settle();

      expect(control.matches(':state(disabled)')).to.be.false;
      await userEvent.click(input);
      await userEvent.keyboard('{End}2');

      expect(input.value).to.equal('12');
    });

    it('should not be validated', async () => {
      control.required = true;
      control.value = '';
      await settle();
      expect(control.valid).to.be.true;

      control.removeAttribute('aria-disabled');
      await settle();
      expect(control.valid).to.be.false;
    });
  });
});

describe('aria-disabled="true" inside a form', () => {
  ['sl-number-field', 'sl-text-field'].forEach(tag => {
    it(`should not submit when pressing Enter in ${tag}`, async () => {
      const onSubmit = vi.fn<(event: Event) => void>(event => event.preventDefault()),
        form = await fixture<HTMLFormElement>(html` <form>${CONTROLS[tag]}</form> `);

      form.addEventListener('submit', onSubmit);
      await new Promise(resolve => setTimeout(resolve, 50));
      form.querySelector<HTMLElement>(tag)!.focus();
      await userEvent.keyboard('{Enter}');

      expect(onSubmit).not.toHaveBeenCalled();
    });
  });
});
