import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { NavGroup } from './nav-group.js';
import { NavItem } from './nav-item.js';
import { SiteNav } from './site-nav.js';

try {
  customElements.define('doc-site-nav', SiteNav);
  customElements.define('doc-nav-group', NavGroup);
  customElements.define('doc-nav-item', NavItem);
} catch {
  /* empty */
}

describe('doc-site-nav', () => {
  let el: SiteNav;

  beforeEach(async () => {
    el = await fixture(html`<doc-site-nav></doc-site-nav>`);
  });

  it('should render', () => {
    expect(el).to.exist;
    expect(el).to.be.instanceOf(SiteNav);
  });

  it('should render a nav element', () => {
    const nav = el.renderRoot.querySelector('nav');

    expect(nav).to.exist;
  });

  it('should have an aria-label on the nav', () => {
    const nav = el.renderRoot.querySelector('nav');

    expect(nav).to.have.attribute('aria-label', 'Site navigation');
  });

  it('should keep the navigation role of the nav', () => {
    const nav = el.renderRoot.querySelector('nav');

    expect(nav).not.to.have.attribute('role');
  });

  it('should render a slot for children', () => {
    const slot = el.renderRoot.querySelector('slot');

    expect(slot).to.exist;
  });

  describe('skip link', () => {
    let link: HTMLAnchorElement, main: HTMLElement;

    beforeEach(() => {
      link = el.renderRoot.querySelector('a.skip-link')!;

      main = document.createElement('main');
      main.id = 'main-content';
      document.body.append(main);
    });

    afterEach(() => {
      main.remove();
    });

    it('should render a skip link before the slot', () => {
      expect(link).to.exist;
      expect(link).to.have.trimmed.text('Skip to main content');
      expect(link).to.have.attribute('href', '#main-content');
      expect(link.nextElementSibling).to.match('slot');
    });

    it('should focus the main content when clicked', () => {
      link.click();

      expect(main).to.have.attribute('tabindex', '-1');
      expect(document.activeElement).to.equal(main);
    });

    it('should focus the main content on Enter', async () => {
      link.focus();
      await userEvent.keyboard('{Enter}');

      expect(document.activeElement).to.equal(main);
    });

    it('should focus the main content on Space without scrolling', async () => {
      const keydown = vi.fn<(event: KeyboardEvent) => boolean>(event => event.defaultPrevented);

      link.focus();
      link.addEventListener('keydown', keydown);
      await userEvent.keyboard(' ');

      expect(document.activeElement).to.equal(main);
      expect(keydown).toHaveReturnedWith(true);
    });

    it('should not change the URL when clicked', () => {
      const url = location.href;

      link.click();

      expect(location.href).to.equal(url);
    });

    it('should keep an existing tabindex on the main content', () => {
      main.tabIndex = 0;

      link.click();

      expect(main).to.have.attribute('tabindex', '0');
    });

    it('should close the dialog it is in when clicked', async () => {
      const dialog = document.createElement('dialog');
      document.body.append(dialog);
      dialog.append(el);
      dialog.showModal();
      await el.updateComplete;

      link.click();

      expect(dialog.open).to.be.false;
      expect(document.activeElement).to.equal(main);

      dialog.remove();
    });

    it('should close the dialog it is slotted into when clicked', async () => {
      // Like the sidebar, which slots the site-nav into its full-screen menu
      const host = document.createElement('div');
      host.attachShadow({ mode: 'open' }).innerHTML = '<dialog><slot></slot></dialog>';
      document.body.append(host);
      host.append(el);

      const dialog = host.shadowRoot!.querySelector('dialog')!;
      dialog.showModal();
      await el.updateComplete;

      link.click();

      expect(dialog.open).to.be.false;
      expect(document.activeElement).to.equal(main);

      host.remove();
    });
  });

  it('should slot nav-group children', async () => {
    el = await fixture(html`
      <doc-site-nav>
        <doc-nav-group heading="Section">
          <doc-nav-item heading="Page" href="/page/"></doc-nav-item>
        </doc-nav-group>
      </doc-site-nav>
    `);

    const slot = el.renderRoot.querySelector('slot') as HTMLSlotElement,
      assigned = slot.assignedElements({ flatten: true });

    expect(assigned).to.have.length(1);
    expect(assigned[0].localName).to.equal('doc-nav-group');
  });

  describe('navigating', () => {
    let main: HTMLElement, title: string, url: string;

    beforeEach(() => {
      title = document.title;
      url = location.href;

      main = document.createElement('main');
      main.className = 'content';
      main.innerHTML = '<p>Old page</p>';
      document.body.append(main);

      vi.spyOn(window, 'fetch').mockResolvedValue(
        new Response('<title>New page</title><main class="content"><p>New page</p></main>', {
          headers: { 'content-type': 'text/html' }
        })
      );
    });

    afterEach(() => {
      // Stop intercepting before the URL is put back
      el.remove();
      main.remove();
      history.replaceState(null, '', url);
      document.title = title;
      vi.restoreAllMocks();
    });

    it('should swap in the content of the new page', async () => {
      await navigation.navigate('/doc-site-nav-test/').finished;

      expect(main.textContent?.trim()).to.equal('New page');
      expect(document.title).to.equal('New page');
    });

    it('should run the scripts in the new content', async () => {
      vi.mocked(window.fetch).mockResolvedValue(
        new Response(
          '<main class="content"><script>document.currentScript.dataset.ran = "";</script></main>',
          { headers: { 'content-type': 'text/html' } }
        )
      );

      await navigation.navigate('/doc-site-nav-test/').finished;

      expect(main.querySelector('script')).to.have.attribute('data-ran');
    });

    it('should emit a doc-content-change event from the new content', async () => {
      const onContentChange = vi.fn<(event: Event) => string | null>(
        (event: Event) => (event.target as HTMLElement).textContent
      );
      document.addEventListener('doc-content-change', onContentChange);

      await navigation.navigate('/doc-site-nav-test/').finished;

      document.removeEventListener('doc-content-change', onContentChange);

      expect(onContentChange).toHaveBeenCalledOnce();
      expect(onContentChange.mock.calls[0][0].target).to.equal(main);
      expect(onContentChange.mock.results[0].value).to.equal('New page');
    });

    describe('with linked group headings', () => {
      let tokens: NavGroup, components: NavGroup, color: NavItem;

      beforeEach(async () => {
        el.remove();
        el = await fixture(html`
          <doc-site-nav>
            <doc-nav-group
              heading="Design tokens"
              href="/doc-site-nav-test/tokens/"
              collapsible
              active>
              <doc-nav-item heading="Color" href="/doc-site-nav-test/tokens/color/"></doc-nav-item>
            </doc-nav-group>
            <doc-nav-group heading="Components" href="/doc-site-nav-test/components/">
              <doc-nav-item
                heading="Button"
                href="/doc-site-nav-test/components/button/"></doc-nav-item>
            </doc-nav-group>
          </doc-site-nav>
        `);

        [tokens, components] = Array.from(el.querySelectorAll<NavGroup>('doc-nav-group'));
        color = el.querySelector<NavItem>('doc-nav-item')!;
      });

      it('should make the group of the destination page active', async () => {
        await navigation.navigate('/doc-site-nav-test/components/').finished;

        expect(components).to.have.attribute('active');
        expect(tokens).not.to.have.attribute('active');
      });

      it('should collapse the old active group when leaving it', async () => {
        await navigation.navigate('/doc-site-nav-test/components/').finished;

        expect(tokens.collapsed).to.be.true;
      });

      it('should keep the old active group open when navigating to one of its pages', async () => {
        await navigation.navigate('/doc-site-nav-test/tokens/color/').finished;

        expect(color).to.have.attribute('active');
        expect(tokens).not.to.have.attribute('active');
        expect(tokens.collapsed).to.not.be.ok;
      });

      it('should make a group active when navigating to it from one of its items', async () => {
        tokens.removeAttribute('active');
        color.setAttribute('active', '');

        await navigation.navigate('/doc-site-nav-test/tokens/').finished;

        expect(tokens).to.have.attribute('active');
        expect(color).not.to.have.attribute('active');
      });
    });
  });
});
