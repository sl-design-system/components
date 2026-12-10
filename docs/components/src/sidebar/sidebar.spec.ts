import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// Use dynamic import from dist to avoid CSS module resolution issues in browser tests
const { Sidebar } = await import('./sidebar.js');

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

    it('should not render a site-nav of its own', () => {
      // The site-nav is slotted in, so rendering one here would nest two navigations
      expect(el.renderRoot.querySelector('doc-site-nav')).not.to.exist;
    });

    it('should render a slot inside the nav container', () => {
      const slot = el.renderRoot.querySelector('.nav slot');

      expect(slot).to.exist;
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

    it('should slot content into the nav container', () => {
      const slot = el.renderRoot.querySelector('.nav slot') as HTMLSlotElement;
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
      expect(dialog?.querySelector('.nav slot')).to.exist;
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
  });

  describe('on a small screen', () => {
    beforeEach(() => {
      vi.spyOn(window, 'matchMedia').mockReturnValue({
        addEventListener: () => {},
        matches: true,
        removeEventListener: () => {}
      } as unknown as MediaQueryList);
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should show a top bar with a menu', async () => {
      el = await fixture(html`<doc-sidebar></doc-sidebar>`);

      expect(el.renderRoot.querySelector('header button[aria-label="Open menu"]')).to.exist;
      expect(el.renderRoot.querySelector('dialog')).to.exist;
      expect(el.matches(':state(mobile)')).to.be.true;
    });

    it('should show the full navigation when it is in a menu dialog itself', async () => {
      const dialog: HTMLDialogElement = await fixture(html`
        <dialog><doc-sidebar></doc-sidebar></dialog>
      `);

      el = dialog.querySelector('doc-sidebar')!;
      await el.updateComplete;

      expect(el.renderRoot.querySelector('button[aria-label="Open menu"]')).to.not.exist;
      expect(el.renderRoot.querySelector('dialog')).to.not.exist;
      expect(el.renderRoot.querySelector('.nav slot')).to.exist;
      expect(el.matches(':state(mobile)')).to.be.false;
    });
  });
});
