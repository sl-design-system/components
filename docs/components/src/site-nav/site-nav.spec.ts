import { fixture } from '@sl-design-system/vitest-browser-lit';
import { html } from 'lit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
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
  });
});
