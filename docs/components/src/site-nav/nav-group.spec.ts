import { type Button } from '@sl-design-system/button';
import {
  getForwardedAriaAttribute,
  getForwardedAriaProperty
} from '@sl-design-system/shared/helpers/forward-aria.js';
import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { beforeEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

const { NavGroup } = await import('./nav-group.js');

try {
  customElements.define('doc-nav-group', NavGroup);
} catch {
  /* empty */
}

describe('doc-nav-group', () => {
  let el: InstanceType<typeof NavGroup>;

  describe('defaults', () => {
    beforeEach(async () => {
      el = await fixture(html`<doc-nav-group></doc-nav-group>`);
    });

    it('should render', () => {
      expect(el).to.exist;
      expect(el).to.be.instanceOf(NavGroup);
    });

    it('should not have a heading property', () => {
      expect(el.heading).to.be.undefined;
    });

    it('should not be collapsible by default', () => {
      expect(el.collapsible).to.not.be.ok;
    });

    it('should not be collapsed by default', () => {
      expect(el.collapsed).to.not.be.ok;
    });

    it('should not render a heading element when none is set', () => {
      const h2 = el.renderRoot.querySelector('h2');

      expect(h2).to.not.exist;
    });

    it('should render a slot for child items', () => {
      const slot = el.renderRoot.querySelector('slot');

      expect(slot).to.exist;
    });
  });

  describe('with heading', () => {
    beforeEach(async () => {
      el = await fixture(html`<doc-nav-group heading="Getting Started"></doc-nav-group>`);
    });

    it('should have the heading property set', () => {
      expect(el.heading).to.equal('Getting Started');
    });

    it('should render an h2 element', () => {
      const h2 = el.renderRoot.querySelector('h2');

      expect(h2).to.exist;
    });

    it('should display the heading text', () => {
      const h2 = el.renderRoot.querySelector('h2');

      expect(h2?.textContent?.trim()).to.equal('Getting Started');
    });

    it('should still render a slot', () => {
      const slot = el.renderRoot.querySelector('slot');

      expect(slot).to.exist;
    });
  });

  describe('updating heading', () => {
    beforeEach(async () => {
      el = await fixture(html`<doc-nav-group heading="Initial"></doc-nav-group>`);
    });

    it('should update the heading when the property changes', async () => {
      el.heading = 'Updated';
      await el.updateComplete;

      const h2 = el.renderRoot.querySelector('h2');

      expect(h2?.textContent?.trim()).to.equal('Updated');
    });

    it('should remove the heading when set to undefined', async () => {
      el.heading = undefined;
      await el.updateComplete;

      const h2 = el.renderRoot.querySelector('h2');

      expect(h2).to.not.exist;
    });
  });

  describe('with slotted content', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <doc-nav-group heading="Section">
          <span class="test-child">Child content</span>
        </doc-nav-group>
      `);
    });

    it('should slot the child content', () => {
      const slot = el.renderRoot.querySelector('slot') as HTMLSlotElement,
        assigned = slot.assignedElements({ flatten: true });

      expect(assigned).to.have.length(1);
      expect(assigned[0]).to.have.class('test-child');
    });
  });

  describe('collapsible', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <doc-nav-group heading="Section" collapsible>
          <span class="test-child">Child content</span>
        </doc-nav-group>
      `);
    });

    it('should have the collapsible attribute', () => {
      expect(el).to.have.attribute('collapsible');
    });

    it('should render a chevron icon', () => {
      const chevron = el.renderRoot.querySelector('.chevron');

      expect(chevron).to.exist;
    });

    it('should not be collapsed by default', () => {
      expect(el.collapsed).to.not.be.ok;
    });

    it('should toggle collapsed when heading is clicked', async () => {
      const h2 = el.renderRoot.querySelector('h2')!;

      h2.click();
      await el.updateComplete;

      expect(el.collapsed).to.be.true;
      expect(el).to.have.attribute('collapsed');

      h2.click();
      await el.updateComplete;

      expect(el.collapsed).to.be.false;
      expect(el).to.not.have.attribute('collapsed');
    });

    it('should not render a chevron when not collapsible', async () => {
      el.collapsible = false;
      await el.updateComplete;

      const chevron = el.renderRoot.querySelector('.chevron');

      expect(chevron).to.not.exist;
    });
  });

  describe('collapsed', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <doc-nav-group heading="Section" collapsible collapsed>
          <span class="test-child">Child content</span>
        </doc-nav-group>
      `);
    });

    it('should have the collapsed attribute', () => {
      expect(el).to.have.attribute('collapsed');
    });

    it('should expand when heading is clicked', async () => {
      const h2 = el.renderRoot.querySelector('h2')!;

      h2.click();
      await el.updateComplete;

      expect(el.collapsed).to.be.false;
      expect(el).to.not.have.attribute('collapsed');
    });
  });

  describe('with href', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <doc-nav-group heading="Section" href="/section/" collapsible>
          <span class="test-child">Child content</span>
        </doc-nav-group>
      `);
    });

    it('should render the heading as a link', () => {
      const link = el.renderRoot.querySelector('h2 a');

      expect(link).to.have.attribute('href', '/section/');
      expect(link).to.have.text('Section');
    });

    it('should not have aria-current when not active', () => {
      const link = el.renderRoot.querySelector('h2 a');

      expect(link).to.not.have.attribute('aria-current');
    });

    it('should set aria-current="page" on the link when active', async () => {
      el.active = true;
      await el.updateComplete;

      const link = el.renderRoot.querySelector('h2 a');

      expect(el).to.have.attribute('active');
      expect(link).to.have.attribute('aria-current', 'page');
    });

    it('should not collapse when the link is clicked', async () => {
      const link = el.renderRoot.querySelector<HTMLAnchorElement>('h2 a')!;

      link.addEventListener('click', event => event.preventDefault());
      link.click();
      await el.updateComplete;

      expect(el.collapsed).to.not.be.ok;
    });

    it('should follow the link when Space is pressed', async () => {
      const link = el.renderRoot.querySelector<HTMLAnchorElement>('h2 a')!;
      let clicked = false;

      link.addEventListener('click', event => {
        event.preventDefault();
        clicked = true;
      });
      link.focus();

      await userEvent.keyboard(' ');

      expect(clicked).to.be.true;
    });

    it('should not collapse when the heading is clicked', async () => {
      el.renderRoot.querySelector('h2')!.click();
      await el.updateComplete;

      expect(el.collapsed).to.not.be.ok;
    });

    it('should render a toggle button with the chevron', () => {
      const button = el.renderRoot.querySelector<Button>('h2 sl-button.toggle')!,
        chevron = button.querySelector('.chevron');

      expect(button).to.exist;
      expect(getForwardedAriaAttribute(button, 'aria-label')).to.equal('Section group');
      expect(getForwardedAriaProperty(button, 'ariaControlsElements')).to.deep.equal([
        el.renderRoot.querySelector('slot')
      ]);
      expect(chevron).to.have.attribute('aria-hidden', 'true');
    });

    it('should collapse and expand when the toggle button is clicked', async () => {
      const button = el.renderRoot.querySelector<Button>('sl-button.toggle')!;

      expect(getForwardedAriaAttribute(button, 'aria-expanded')).to.equal('true');

      button.click();
      await el.updateComplete;

      expect(el.collapsed).to.be.true;
      expect(getForwardedAriaAttribute(button, 'aria-expanded')).to.equal('false');

      button.click();
      await el.updateComplete;

      expect(el.collapsed).to.be.false;
      expect(getForwardedAriaAttribute(button, 'aria-expanded')).to.equal('true');
    });

    it('should not render a toggle button when not collapsible', async () => {
      el.collapsible = false;
      await el.updateComplete;

      expect(el.renderRoot.querySelector('sl-button')).to.not.exist;
    });
  });
});
