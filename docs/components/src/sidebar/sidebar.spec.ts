import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { beforeEach, describe, expect, it } from 'vitest';

// Use dynamic import from dist to avoid CSS module resolution issues in browser tests
const { Sidebar } = await import('@sl-design-system/doc-components/sidebar/sidebar.js');

try {
  customElements.define('doc-sidebar', Sidebar);
} catch {
  /* empty */
}

describe('doc-sidebar', () => {
  let el: InstanceType<typeof Sidebar>;

  beforeEach(async () => {
    el = await fixture(html`<doc-sidebar></doc-sidebar>`);
  });

  describe('structure', () => {
    it('should render a header with a link', () => {
      const link = el.renderRoot.querySelector('header a');

      expect(link).to.exist;
      expect(link).to.have.attribute('href', '/');
      expect(link).to.have.attribute('aria-label', 'SL Design System');
    });

    it('should render logo images in the header', () => {
      const lightLogo = el.renderRoot.querySelector('header img.logo-light');
      const darkLogo = el.renderRoot.querySelector('header img.logo-dark');

      expect(lightLogo).to.exist;
      expect(lightLogo).to.have.attribute('src', '/assets/logo-black.svg');
      expect(darkLogo).to.exist;
      expect(darkLogo).to.have.attribute('src', '/assets/logo.svg');
    });

    it('should render a site-nav', () => {
      const siteNav = el.renderRoot.querySelector('doc-site-nav');

      expect(siteNav).to.exist;
    });

    it('should render a slot inside the site-nav', () => {
      const slot = el.renderRoot.querySelector('doc-site-nav slot');

      expect(slot).to.exist;
    });

    it('should render a footer', () => {
      const footer = el.renderRoot.querySelector('footer');

      expect(footer).to.exist;
    });

    it('should render a GitHub link in the footer', () => {
      const link = el.renderRoot.querySelector('footer a');

      expect(link).to.exist;
      expect(link).to.have.attribute('href', 'https://github.com/sl-design-system/components');
      expect(link).to.have.attribute('target', '_blank');
      expect(link).to.have.attribute('rel', 'noopener noreferrer');
    });

    it('should render a GitHub icon in the footer link', () => {
      const icon = el.renderRoot.querySelector('footer a sl-icon');

      expect(icon).to.exist;
      expect(icon).to.have.attribute('name', 'fab-github');
    });

    it('should render a theme switch in the footer', () => {
      const themeSwitch = el.renderRoot.querySelector('footer doc-theme-switch');

      expect(themeSwitch).to.exist;
    });
  });

  describe('slotted content', () => {
    beforeEach(async () => {
      el = await fixture(html`
        <doc-sidebar>
          <span class="test-content">Navigation content</span>
        </doc-sidebar>
      `);
    });

    it('should slot content into the site-nav', () => {
      const slot = el.renderRoot.querySelector('doc-site-nav slot') as HTMLSlotElement;
      const assignedNodes = slot?.assignedNodes({ flatten: true });

      expect(assignedNodes?.length).to.be.greaterThan(0);
    });
  });

  describe('mobile', () => {
    beforeEach(async () => {
      (el as InstanceType<typeof Sidebar> & { mobile: boolean }).mobile = true;
      await el.updateComplete;
    });

    it('should render a compact search and a menu button in the header', () => {
      expect(el.renderRoot.querySelector('header doc-search[compact]')).to.exist;
      expect(el.renderRoot.querySelector('header button[aria-label="Open menu"]')).to.exist;
    });

    it('should render the navigation inside a closed menu dialog', () => {
      const dialog = el.renderRoot.querySelector('dialog');

      expect(dialog).to.exist;
      expect(dialog?.open).to.be.false;
      expect(dialog?.querySelector('doc-site-nav slot')).to.exist;
    });

    it('should open and close the menu', () => {
      const dialog = el.renderRoot.querySelector('dialog')!;

      el.renderRoot.querySelector<HTMLButtonElement>('button[aria-label="Open menu"]')!.click();
      expect(dialog.open).to.be.true;

      dialog.querySelector<HTMLButtonElement>('button[aria-label="Close menu"]')!.click();
      expect(dialog.open).to.be.false;
    });

    it('should close the menu after an in-app navigation', async () => {
      const dialog = el.renderRoot.querySelector('dialog')!,
        closed = new Promise(resolve => dialog.addEventListener('close', resolve, { once: true }));

      el.renderRoot.querySelector<HTMLButtonElement>('button[aria-label="Open menu"]')!.click();
      navigation.dispatchEvent(new Event('navigatesuccess'));
      await closed;

      expect(dialog.open).to.be.false;
      expect(document.documentElement.style.overflow).to.equal('');
    });

    it('should label the GitHub link with visible text', () => {
      const link = el.renderRoot.querySelector('dialog footer a');

      expect(link).not.to.have.attribute('aria-label');
      expect(link?.textContent?.trim()).to.equal('GitHub');
    });
  });
});
