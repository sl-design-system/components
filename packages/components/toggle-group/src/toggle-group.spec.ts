import '@sl-design-system/icon/register.js';
import { ToggleButton } from '@sl-design-system/toggle-button';
import '@sl-design-system/toggle-button/register.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import './register.js';
import { ToggleGroup } from './toggle-group.js';

describe('sl-toggle-group', () => {
  let el: ToggleGroup;

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-toggle-group>
          <sl-toggle-button>
            <sl-icon name="check" slot="default"></sl-icon>
            <sl-icon name="check-solid" slot="pressed"></sl-icon>
          </sl-toggle-button>
          <sl-toggle-button>
            <sl-icon name="check" slot="default"></sl-icon>
            <sl-icon name="check-solid" slot="pressed"></sl-icon>
          </sl-toggle-button>
          <sl-toggle-button>
            <sl-icon name="check" slot="default"></sl-icon>
            <sl-icon name="check-solid" slot="pressed"></sl-icon>
          </sl-toggle-button>
        </sl-toggle-group>
      `);
    });

    it('should not support multiple pressed buttons at the same time', () => {
      expect(el.multiple).not.to.be.true;
    });

    it('should not be disabled', () => {
      expect(el).not.to.have.attribute('disabled');
      expect(el.disabled).not.to.be.true;
    });

    it('should not use chips by default', () => {
      expect(el).not.to.have.attribute('chips');
      expect(el.chips).not.to.be.true;
    });

    it('should be disabled when set', async () => {
      el.disabled = true;
      await el.updateComplete;

      expect(el).to.have.attribute('disabled');
    });

    it('should enable chips when set', async () => {
      el.chips = true;
      await el.updateComplete;

      expect(el).to.have.attribute('chips');
    });

    it('should not have a size', () => {
      expect(el).not.to.have.attribute('size');
      expect(el.size).to.be.undefined;
    });

    it('should have group semantics', () => {
      expect(el).not.to.have.attribute('role');
      expect(el.internals.role).to.equal('group');
    });

    it('should describe single selection with aria-description', () => {
      expect(el.internals.ariaDescription).to.equal('Select one');
    });

    it('should not override an explicit role', async () => {
      el = await fixture(html`<sl-toggle-group role="toolbar"></sl-toggle-group>`);

      expect(el).to.have.attribute('role', 'toolbar');
      expect(el.internals.role).to.equal('group');
    });

    it('should restore the default semantics when an explicit role is removed', async () => {
      el = await fixture(html`<sl-toggle-group role="toolbar"></sl-toggle-group>`);

      el.removeAttribute('role');
      await el.updateComplete;

      expect(el).not.to.have.attribute('role');
      expect(el.internals.role).to.equal('group');
    });

    it('should not override an explicit aria-description attribute', async () => {
      el = await fixture(
        html`<sl-toggle-group aria-description="Custom description"></sl-toggle-group>`
      );

      expect(el).to.have.attribute('aria-description', 'Custom description');
      expect(el.internals.ariaDescription).to.equal('Select one');
    });

    it('should preserve explicit aria-description when properties change', async () => {
      el = await fixture(
        html`<sl-toggle-group aria-description="Custom description"></sl-toggle-group>`
      );

      el.multiple = true;
      await el.updateComplete;

      expect(el).to.have.attribute('aria-description', 'Custom description');
      expect(el.internals.ariaDescription).to.equal('Select one or more');
    });

    it('should propagate disabled to the buttons', async () => {
      const buttons = Array.from(el.children).filter(
        (button): button is ToggleButton => button instanceof ToggleButton
      );

      el.disabled = true;
      await el.updateComplete;

      expect(buttons.every(b => b.disabled)).to.be.true;
    });

    it('should have a size when set', async () => {
      el.size = 'lg';
      await el.updateComplete;

      expect(el).to.have.attribute('size', 'lg');
    });

    it('should propagate size to the buttons', async () => {
      const buttons = Array.from(el.children).filter(
        (button): button is ToggleButton => button instanceof ToggleButton
      );

      el.size = 'lg';
      await el.updateComplete;

      expect(buttons.map(b => b.size)).to.deep.equal(['lg', 'lg', 'lg']);
    });

    it('should only allow one button to be pressed at a time', async () => {
      const buttons = Array.from(el.children).filter(
        (button): button is ToggleButton => button instanceof ToggleButton
      );

      await userEvent.click(buttons[0]);
      await el.updateComplete;

      expect(buttons[0]).to.have.attribute('pressed');
      expect(buttons[1]).not.to.have.attribute('pressed');
      expect(buttons[2]).not.to.have.attribute('pressed');

      await userEvent.click(buttons[1]);
      await el.updateComplete;

      expect(buttons[0]).not.to.have.attribute('pressed');
      expect(buttons[1]).to.have.attribute('pressed');
      expect(buttons[2]).not.to.have.attribute('pressed');
    });
  });

  describe('multiple', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-toggle-group multiple>
          <sl-toggle-button>
            <sl-icon name="check" slot="default"></sl-icon>
            <sl-icon name="check-solid" slot="pressed"></sl-icon>
          </sl-toggle-button>
          <sl-toggle-button>
            <sl-icon name="check" slot="default"></sl-icon>
            <sl-icon name="check-solid" slot="pressed"></sl-icon>
          </sl-toggle-button>
          <sl-toggle-button>
            <sl-icon name="check" slot="default"></sl-icon>
            <sl-icon name="check-solid" slot="pressed"></sl-icon>
          </sl-toggle-button>
        </sl-toggle-group>
      `);
    });

    it('should be set to multiple', () => {
      expect(el.multiple).to.be.true;
    });

    it('should describe multiple selection with aria-description', () => {
      expect(el.internals.ariaDescription).to.equal('Select one or more');
    });

    it('should allow multiple buttons to be pressed at the same time', async () => {
      const buttons = Array.from(el.children).filter(
        (button): button is ToggleButton => button instanceof ToggleButton
      );

      await userEvent.click(buttons[0]);
      await el.updateComplete;

      expect(buttons[0]).to.have.attribute('pressed');
      expect(buttons[1]).not.to.have.attribute('pressed');
      expect(buttons[2]).not.to.have.attribute('pressed');

      await userEvent.click(buttons[1]);
      await el.updateComplete;

      expect(buttons[0]).to.have.attribute('pressed');
      expect(buttons[1]).to.have.attribute('pressed');
      expect(buttons[2]).not.to.have.attribute('pressed');
    });
  });

  describe('inverted', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <sl-toggle-group>
          <sl-toggle-button>Easy</sl-toggle-button>
          <sl-toggle-button>Hard</sl-toggle-button>
        </sl-toggle-group>
      `);
    });

    it('should not be inverted by default', () => {
      expect(el).not.to.have.attribute('inverted');
      expect(el.querySelector('sl-toggle-button[inverted]')).not.to.exist;
    });

    it('should invert the buttons', async () => {
      el.inverted = true;
      await el.updateComplete;

      expect(el).to.have.attribute('inverted');
      expect(el.querySelectorAll('sl-toggle-button[inverted]')).to.have.length(2);

      el.inverted = false;
      await el.updateComplete;

      expect(el.querySelector('sl-toggle-button[inverted]')).not.to.exist;
    });

    it('should invert a button that is added later', async () => {
      el.inverted = true;
      await el.updateComplete;

      const button = document.createElement('sl-toggle-button');
      button.textContent = 'Expert';
      el.append(button);
      await new Promise(resolve => setTimeout(resolve));

      expect(button.inverted).to.be.true;
    });
  });
});
