import '@sl-design-system/checkbox/register.js';
import '@sl-design-system/radio-group/register.js';
import '@sl-design-system/text-field/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { type LitElement, type TemplateResult, html } from 'lit';
import { beforeEach, describe, expect, it } from 'vitest';
import './register.js';

type Parent = LitElement & { disabled?: boolean };

const PARENTS: Record<string, TemplateResult> = {
  'sl-checkbox-group': html`
    <sl-checkbox-group>
      <sl-checkbox class="first" value="1">One</sl-checkbox>
      <sl-checkbox class="second" disabled value="2">Two</sl-checkbox>
    </sl-checkbox-group>
  `,
  'sl-form': html`
    <sl-form>
      <sl-text-field class="first"></sl-text-field>
      <sl-text-field class="second" disabled></sl-text-field>
    </sl-form>
  `,
  'sl-radio-group': html`
    <sl-radio-group>
      <sl-radio class="first" value="1">One</sl-radio>
      <sl-radio class="second" disabled value="2">Two</sl-radio>
    </sl-radio-group>
  `
};

Object.entries(PARENTS).forEach(([tag, template]) => {
  describe(`children of ${tag}`, () => {
    let first: Parent, parent: Parent, second: Parent;

    const setDisabled = async (disabled: boolean): Promise<void> => {
      parent.disabled = disabled;
      await new Promise(resolve => setTimeout(resolve, 50));
    };

    beforeEach(async () => {
      parent = await fixture(template);
      first = parent.querySelector('.first')!;
      second = parent.querySelector('.second')!;
      await new Promise(resolve => setTimeout(resolve, 50));
    });

    it('should stay disabled when the parent is explicitly not disabled', async () => {
      await setDisabled(false);

      expect(first.disabled).not.to.be.true;
      expect(second.disabled).to.be.true;
    });

    it('should only be enabled again when the parent disabled them', async () => {
      await setDisabled(true);
      expect(first.disabled).to.be.true;
      expect(second.disabled).to.be.true;

      await setDisabled(false);
      expect(first.disabled).to.be.false;
      expect(second.disabled).to.be.true;
    });

    it('should be disabled when they are added to a disabled parent', async () => {
      await setDisabled(true);

      const added = first.cloneNode(true) as Parent;
      added.disabled = false;
      parent.append(added);
      await new Promise(resolve => setTimeout(resolve, 50));
      expect(added.disabled).to.be.true;

      await setDisabled(false);
      expect(added.disabled).to.be.false;
    });
  });
});
