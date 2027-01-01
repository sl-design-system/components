import '@sl-design-system/date-field/register.js';
import '@sl-design-system/date-range-field/register.js';
import '@sl-design-system/time-field/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { type LitElement, type TemplateResult, html } from 'lit';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { type FormControl } from './form-control-mixin.js';

type Control = LitElement & FormControl & { showPicker(): void };

const CONTROLS: Record<string, TemplateResult> = {
  'sl-date-field': html`<sl-date-field aria-disabled="true" value="2025-06-01"></sl-date-field>`,
  'sl-date-range-field': html`
    <sl-date-range-field aria-disabled="true" value="2025-06-01/2025-06-07"></sl-date-range-field>
  `,
  'sl-time-field': html`<sl-time-field aria-disabled="true" value="12:00"></sl-time-field>`
};

Object.entries(CONTROLS).forEach(([tag, template]) => {
  describe(`aria-disabled="true" on ${tag}`, () => {
    let control: Control, segments: HTMLElement[], value: unknown;

    const settle = (): Promise<void> => new Promise(resolve => setTimeout(resolve, 100));

    const isOpen = (): boolean =>
      !!control.renderRoot.querySelector('dialog[open], dialog:popover-open');

    const getSegments = (root: ParentNode): HTMLElement[] =>
      [...root.querySelectorAll<HTMLElement>('*')].flatMap(el => [
        ...(el.matches('span[role="spinbutton"]') ? [el] : []),
        ...(el.localName === 'sl-date-input' ? getSegments(el.shadowRoot!) : [])
      ]);

    beforeEach(async () => {
      control = await fixture(template);
      await settle();
      segments = getSegments(control.renderRoot);
      value = JSON.stringify(control.formValue);
    });

    it('should look and be announced as disabled', () => {
      expect(segments).not.to.be.empty;
      expect(control.matches(':state(disabled)')).to.be.true;
      segments.forEach(segment => expect(segment).to.have.attribute('aria-disabled', 'true'));
      expect(control.renderRoot.querySelector('sl-field-button')).to.have.attribute('disabled');
    });

    it('should be focusable', async () => {
      await userEvent.keyboard('{Tab}');

      expect(control.matches(':focus-within')).to.be.true;
    });

    it('should not change the value', async () => {
      for (const segment of segments) {
        segment.focus();
        await userEvent.keyboard('1{ArrowUp}{ArrowDown}{ArrowDown}{Backspace}{Delete}');
      }

      // Also try to clear the value after selecting everything
      segments[0].focus();
      await userEvent.keyboard('{ControlOrMeta>}a{/ControlOrMeta}');
      await settle();
      await userEvent.keyboard('{Backspace}');
      await settle();

      expect(JSON.stringify(control.formValue)).to.equal(value);
    });

    it('should not open the picker', async () => {
      control.showPicker();
      await settle();
      expect(isOpen()).to.be.false;

      control.renderRoot.querySelector<HTMLElement>('sl-field-button')!.click();
      await settle();
      expect(isOpen()).to.be.false;
    });

    it('should be editable after removing the attribute', async () => {
      control.removeAttribute('aria-disabled');
      await settle();

      expect(control.matches(':state(disabled)')).to.be.false;

      segments = getSegments(control.renderRoot);
      segments[0].focus();
      await userEvent.keyboard('{ArrowUp}');
      expect(JSON.stringify(control.formValue)).not.to.equal(value);

      control.showPicker();
      await expect.poll(isOpen).toBe(true);
    });

    it('should close the picker when the attribute is set', async () => {
      control.removeAttribute('aria-disabled');
      await settle();
      control.showPicker();
      await expect.poll(isOpen).toBe(true);

      control.setAttribute('aria-disabled', 'true');
      await expect.poll(isOpen).toBe(false);
    });
  });
});
