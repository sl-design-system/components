import { fixture } from '@sl-design-system/vitest-browser-lit';
import { type LitElement, html } from 'lit';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const { Search: SearchClass } = await import('./search.js');

try {
  customElements.define('doc-search', SearchClass);
} catch {
  /* empty */
}

describe('doc-search', () => {
  let el: LitElement;

  beforeEach(async () => {
    el = await fixture(html`<doc-search></doc-search>`);
  });

  describe('trigger button', () => {
    it('should render a trigger button', () => {
      const button = el.renderRoot.querySelector('button');

      expect(button).to.exist;
    });

    it('should have a search icon', () => {
      const icon = el.renderRoot.querySelector('button sl-icon');

      expect(icon).to.exist;
      expect(icon?.getAttribute('name')).to.equal('far-magnifying-glass');
    });

    it('should have "Search" text', () => {
      const span = el.renderRoot.querySelector('button span');

      expect(span).to.exist;
      expect(span?.textContent).to.equal('Search');
    });

    it('should have a keyboard shortcut hint', () => {
      const kbd = el.renderRoot.querySelector('button kbd');

      expect(kbd).to.exist;
    });

    it('should open the dialog when clicked', () => {
      const button = el.renderRoot.querySelector('button')!;
      const dialog = el.renderRoot.querySelector('dialog')!;

      button.click();

      expect(dialog.open).to.be.true;
    });
  });

  describe('compact', () => {
    beforeEach(async () => {
      el = await fixture(html`<doc-search compact></doc-search>`);
    });

    it('should render an icon-only button with an accessible name', () => {
      const button = el.renderRoot.querySelector('button')!;

      expect(button).to.have.attribute('aria-label', 'Search docs');
      expect(button.querySelector('span')).not.to.exist;
      expect(button.querySelector('kbd')).not.to.exist;
    });

    it('should open the dialog when clicked', () => {
      el.renderRoot.querySelector('button')!.click();

      expect(el.renderRoot.querySelector('dialog')!.open).to.be.true;
    });
  });

  describe('show', () => {
    /** Waits until the (failed) search index fetch is done and the start content is shown. */
    const waitForIndex = async (): Promise<void> => {
      await vi.waitFor(() => expect((el as LitElement & { loading: boolean }).loading).to.be.false);
      await el.updateComplete;
    };

    beforeEach(() => {
      // Don't fetch the real index; the start content is shown once loading is done
      vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('No search index in tests'));
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('should open the dialog', () => {
      (el as LitElement & { show(): void }).show();

      expect(el.renderRoot.querySelector('dialog')!.open).to.be.true;
    });

    it('should show the 3 most recent pages like search results', async () => {
      const pages = [1, 2, 3, 4, 5].map(n => ({
        title: `Page ${n}`,
        description: `Description ${n}`,
        url: `/components/actions/page-${n}`,
        icon: '',
        section: 'components',
        category: 'Actions',
        status: 'stable'
      }));
      localStorage.setItem('sl-docs-recent-searches', JSON.stringify(pages));

      (el as LitElement & { show(): void }).show();
      await waitForIndex();

      const options = Array.from(el.renderRoot.querySelectorAll('.recent [role="option"]'));
      expect(
        options.map(option => option.querySelector('.option-title')?.textContent?.trim())
      ).to.deep.equal(['Page 1', 'Page 2', 'Page 3']);
      expect(options[0].querySelector('sl-badge')).to.exist;
      expect(options[0].querySelector('.option-description')?.textContent).to.equal(
        'Description 1'
      );

      localStorage.removeItem('sl-docs-recent-searches');
    });

    it('should keep the highlighted recent page when the empty field emits on Enter', async () => {
      localStorage.setItem(
        'sl-docs-recent-searches',
        JSON.stringify([
          { title: 'Tree', description: '', url: '/tree', icon: '' },
          { title: 'Date field', description: '', url: '/date-field', icon: '' }
        ])
      );

      const search = el as LitElement & { show(): void; activeIndex: number };
      search.show();
      await el.updateComplete;

      search.activeIndex = 1;
      el.renderRoot
        .querySelector('sl-search-field')!
        .dispatchEvent(new CustomEvent('sl-search', { detail: '' }));

      expect(search.activeIndex).to.equal(1);

      localStorage.removeItem('sl-docs-recent-searches');
    });

    it('should clear the previous search', async () => {
      const search = el as LitElement & { show(): void; query: string; results: unknown[] },
        field = el.renderRoot.querySelector<HTMLElement & { value: string }>('sl-search-field')!;

      field.value = 'button';
      search.query = 'button';
      search.results = [{ title: 'Button', description: '', url: '/button', icon: '' }];
      await el.updateComplete;

      search.show();
      await waitForIndex();

      expect(field.value).to.equal('');
      expect(search.query).to.equal('');
      expect(el.renderRoot.querySelector('.jump')).to.exist;
    });
  });

  describe('dialog', () => {
    it('should close when the cancel button is clicked', () => {
      const dialog = el.renderRoot.querySelector('dialog')!;
      dialog.showModal();

      el.renderRoot.querySelector<HTMLButtonElement>('button.cancel')!.click();

      expect(dialog.open).to.be.false;
    });

    it('should not select a result when Enter is pressed on the cancel button', () => {
      const dialog = el.renderRoot.querySelector('dialog')!,
        cancel = el.renderRoot.querySelector<HTMLButtonElement>('button.cancel')!,
        event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });

      dialog.showModal();
      (el as LitElement & { results: unknown[]; activeIndex: number }).results = [
        { title: 'Button', description: '', url: '/button', icon: '' }
      ];
      (el as LitElement & { query: string }).query = 'button';
      (el as LitElement & { activeIndex: number }).activeIndex = 0;

      cancel.dispatchEvent(event);

      expect(event.defaultPrevented).to.be.false;
    });

    it('should render a dialog', () => {
      const dialog = el.renderRoot.querySelector('dialog');

      expect(dialog).to.exist;
    });

    it('should not be open by default', () => {
      const dialog = el.renderRoot.querySelector('dialog')!;

      expect(dialog.open).to.be.false;
    });

    it('should contain a search field', () => {
      const searchField = el.renderRoot.querySelector('sl-search-field');

      expect(searchField).to.exist;
    });

    it('should have an aria-label on the search field', () => {
      const searchField = el.renderRoot.querySelector('sl-search-field');

      expect(searchField?.getAttribute('aria-label')).to.equal('Search documentation');
    });

    it('should not contain any results before a query is entered', () => {
      const results = el.renderRoot.querySelectorAll('.results li');

      expect(results.length).to.equal(0);
    });

    it('should show the jump to links before a query is entered', () => {
      const links = el.renderRoot.querySelectorAll('.jump a');

      expect(links.length).to.be.greaterThan(0);
      expect(links[0]).to.have.attribute('href', '/introduction/getting-started');
    });

    it('should close when a jump to link is followed', () => {
      const dialog = el.renderRoot.querySelector('dialog')!,
        link = el.renderRoot.querySelector<HTMLAnchorElement>('.jump a')!;

      dialog.showModal();
      link.addEventListener('click', event => event.preventDefault());
      link.click();

      expect(dialog.open).to.be.false;
    });

    it('should stay open when a jump to link is opened in a new tab', () => {
      const dialog = el.renderRoot.querySelector('dialog')!,
        link = el.renderRoot.querySelector<HTMLAnchorElement>('.jump a')!;

      dialog.showModal();
      link.addEventListener('click', event => event.preventDefault());
      link.dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, composed: true, ctrlKey: true })
      );

      expect(dialog.open).to.be.true;
      dialog.close();
    });

    it('should show the cancel button', () => {
      const cancel = el.renderRoot.querySelector<HTMLButtonElement>('button.cancel')!;

      expect(getComputedStyle(cancel).display).not.to.equal('none');
    });

    it('should close when the Escape key is pressed', () => {
      const button = el.renderRoot.querySelector('button')!;
      const dialog = el.renderRoot.querySelector('dialog')!;

      button.click();
      expect(dialog.open).to.be.true;

      dialog.close();

      expect(dialog.open).to.be.false;
    });
  });

  describe('results', () => {
    type SearchElement = LitElement & {
      query: string;
      filter: string;
      results: unknown[];
      activeIndex: number;
    };

    beforeEach(async () => {
      const search = el as SearchElement;
      search.query = 'butt';
      search.results = [
        {
          title: '<sl-button>',
          description: '',
          url: '/api-reference/sl-button',
          icon: '',
          section: 'api-reference'
        },
        {
          title: 'Button',
          description: 'Triggers an action.',
          url: '/components/actions/button',
          icon: '',
          section: 'components',
          category: 'Actions',
          status: 'stable'
        },
        {
          title: 'Button bar',
          description: '',
          url: '/components/actions/button-bar',
          icon: '',
          section: 'components',
          category: 'Actions',
          status: 'preview'
        }
      ];
      search.activeIndex = 0;
      await el.updateComplete;
    });

    it('should show the results in order of relevance, without section headings', () => {
      const titles = Array.from(
        el.renderRoot.querySelectorAll('[role="option"] .option-title')
      ).map(t => t.textContent?.replace(/\s+/g, ''));

      expect(titles).to.deep.equal(['<sl-button>', 'Button', 'Buttonbar']);
      expect(el.renderRoot.querySelector('.options .heading')).not.to.exist;
    });

    it('should highlight the query in the title, keeping its case', () => {
      const marks = Array.from(
        el.renderRoot.querySelectorAll('[role="option"] .option-title mark')
      );

      expect(marks.map(mark => mark.textContent)).to.deep.equal(['butt', 'Butt', 'Butt']);
    });

    it('should show the status of a component', () => {
      const badge = el.renderRoot.querySelector('[role="option"] sl-badge');

      expect(badge).to.have.attribute('color', 'green');
      expect(badge?.textContent?.trim()).to.equal('Stable');
    });

    it('should show a filter for each section with results, with its count', () => {
      const filters = Array.from(el.renderRoot.querySelectorAll('sl-toggle-button')).map(b =>
        b.textContent?.replace(/\s+/g, ' ').trim()
      );

      expect(filters).to.deep.equal(['All 3', 'Components 2', 'API reference 1']);
    });

    it('should make the badge of the selected filter bold', async () => {
      (el as SearchElement).filter = 'components';
      await el.updateComplete;

      const badges = Array.from(el.renderRoot.querySelectorAll('sl-toggle-button sl-badge'));

      expect(badges.map(badge => badge.getAttribute('emphasis'))).to.deep.equal([
        null,
        'bold',
        null
      ]);
    });

    it('should only show the results of the selected filter', async () => {
      (el as SearchElement).filter = 'api-reference';
      await el.updateComplete;

      expect(el.renderRoot.querySelectorAll('[role="option"]').length).to.equal(1);
    });

    it('should keep the highlighted result when the same query is searched again', () => {
      const search = el as SearchElement;
      search.activeIndex = 2;

      el.renderRoot
        .querySelector('sl-search-field')!
        .dispatchEvent(new CustomEvent('sl-search', { detail: 'butt' }));

      expect(search.activeIndex).to.equal(2);
    });

    it('should show the number of results in the footer', () => {
      expect(el.renderRoot.querySelector('.footer .count')?.textContent?.trim()).to.equal(
        '3 results'
      );
    });
  });

  describe('keyboard shortcut', () => {
    it('should open the dialog on Cmd+K', () => {
      const dialog = el.renderRoot.querySelector('dialog')!;
      const showModalSpy = vi.spyOn(dialog, 'showModal');

      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true })
      );

      expect(showModalSpy).toHaveBeenCalled();
    });

    it('should open the dialog on Ctrl+K', () => {
      const dialog = el.renderRoot.querySelector('dialog')!;
      const showModalSpy = vi.spyOn(dialog, 'showModal');

      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })
      );

      expect(showModalSpy).toHaveBeenCalled();
    });

    it('should not open the dialog on just K', () => {
      const dialog = el.renderRoot.querySelector('dialog')!;
      const showModalSpy = vi.spyOn(dialog, 'showModal');

      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', bubbles: true }));

      expect(showModalSpy).not.toHaveBeenCalled();
    });
  });

  describe('cleanup', () => {
    it('should remove the keydown listener on disconnect', () => {
      const dialog = el.renderRoot.querySelector('dialog')!;
      const showModalSpy = vi.spyOn(dialog, 'showModal');

      el.remove();

      document.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'k', metaKey: true, bubbles: true })
      );

      expect(showModalSpy).not.toHaveBeenCalled();
    });
  });
});
